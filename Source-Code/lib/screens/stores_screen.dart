import 'package:material_ui/material_ui.dart';

import '../state/app_scope.dart';
import '../widgets/empty_state_view.dart';
import '../widgets/store_card.dart';

/// Remembered store layouts library with active-store switching.
class StoresScreen extends StatelessWidget {
  const StoresScreen({super.key, required this.onOpenStore});

  final void Function(String storeId) onOpenStore;

  Future<void> _addStore(BuildContext context) async {
    final state = AppScope.of(context);
    final nameController = TextEditingController();
    final addressController = TextEditingController();
    final created = await showDialog<bool>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        title: const Text('Add remembered store'),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            TextField(
              controller: nameController,
              decoration: const InputDecoration(labelText: 'Store name'),
            ),
            const SizedBox(height: 12),
            TextField(
              controller: addressController,
              decoration: const InputDecoration(labelText: 'Location hint (optional)'),
            ),
          ],
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(dialogContext).pop(false),
            child: const Text('Cancel'),
          ),
          FilledButton(
            onPressed: () {
              if (nameController.text.trim().isEmpty) return;
              Navigator.of(dialogContext).pop(true);
            },
            child: const Text('Add Store'),
          ),
        ],
      ),
    );
    if (created == true && context.mounted) {
      await state.store.addStore(
        name: nameController.text,
        addressHint: addressController.text,
      );
    }
    nameController.dispose();
    addressController.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final state = AppScope.of(context);
    final stores = state.store.stores;
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Text('Remembered Stores', style: Theme.of(context).textTheme.headlineMedium),
        const SizedBox(height: 6),
        Text(
          'Switch stores and edit remembered aisle layouts for faster repeat visits.',
          style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                color: Theme.of(context).colorScheme.onSurfaceVariant,
              ),
        ),
        const SizedBox(height: 14),
        FilledButton.icon(
          onPressed: () => _addStore(context),
          icon: const Icon(Icons.add_business),
          label: const Text('Add Store'),
        ),
        const SizedBox(height: 10),
        if (stores.isEmpty)
          const EmptyStateView(
            icon: Icons.storefront_outlined,
            title: 'No remembered stores',
            message: 'Add a store to start building an aisle layout.',
          )
        else
          ...stores.map(
            (store) => StoreCard(
              store: store,
              isActive: store.id == state.store.activeStoreId,
              canDelete: stores.length > 1,
              onSelect: () => state.selectStore(store.id),
              onOpenEditor: () => onOpenStore(store.id),
              onDelete: () => state.store.deleteStore(store.id),
            ),
          ),
      ],
    );
  }
}
