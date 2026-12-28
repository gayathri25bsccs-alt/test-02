import 'package:material_ui/material_ui.dart';

import '../core/utils/cue_formatter.dart';
import '../models/app_settings.dart';
import '../models/shopping_item.dart';
import '../state/app_scope.dart';
import '../state/shopping_list_controller.dart';
import '../widgets/empty_state_view.dart';
import '../widgets/item_tile.dart';
import '../widgets/quick_add_bar.dart';

/// Spoken/manual shopping list with pending and picked-up filters.
class ShoppingListScreen extends StatefulWidget {
  const ShoppingListScreen({super.key, required this.onStartNavigation});

  final VoidCallback onStartNavigation;

  @override
  State<ShoppingListScreen> createState() => _ShoppingListScreenState();
}

class _ShoppingListScreenState extends State<ShoppingListScreen> {
  Future<void> _editItem(ShoppingItem item) async {
    final state = AppScope.of(context);
    final nameController = TextEditingController(text: item.name);
    final edited = await showDialog<ShoppingItem>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        title: const Text('Edit item'),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            TextField(
              controller: nameController,
              decoration: const InputDecoration(labelText: 'Item name'),
            ),
            const SizedBox(height: 12),
            DropdownButtonFormField<String>(
              initialValue: item.aisleId,
              decoration: const InputDecoration(labelText: 'Remembered aisle'),
              items: [
                const DropdownMenuItem<String>(value: null, child: Text('Not matched')),
                ...state.store.activeStore?.orderedAisles.map(
                      (a) => DropdownMenuItem<String>(
                        value: a.id,
                        child: Text('${a.displayName} — ${a.label}'),
                      ),
                    ) ??
                    [],
              ],
              onChanged: (_) {},
            ),
          ],
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(dialogContext).pop(),
            child: const Text('Cancel'),
          ),
          FilledButton(
            onPressed: () {
              final name = nameController.text.trim();
              if (name.isEmpty) return;
              Navigator.of(dialogContext).pop(item.copyWith(name: name));
            },
            child: const Text('Save'),
          ),
        ],
      ),
    );
    nameController.dispose();
    if (edited != null && context.mounted) {
      await state.list.updateItem(edited);
    }
  }

  Future<void> _readListAloud(AppSettings settings) async {
    final state = AppScope.of(context);
    final text = CueFormatter.spokenListReadback(state.list.items);
    await state.audioCue.speak(text, settings);
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text(text)),
    );
  }

  @override
  Widget build(BuildContext context) {
    final state = AppScope.of(context);
    final items = state.list.visibleItems;
    final scheme = Theme.of(context).colorScheme;

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Text('Shopping List', style: Theme.of(context).textTheme.headlineMedium),
        const SizedBox(height: 6),
        Text(
          '${state.list.pendingCount} pending · ${state.list.pickedUpCount} picked up',
          style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                color: scheme.onSurfaceVariant,
              ),
        ),
        const SizedBox(height: 14),
        QuickAddBar(
          voiceInput: state.voiceInput,
          onAdd: (name) async {
            final added = await state.list.addItem(name, state.store.activeStore);
            if (!context.mounted) return;
            ScaffoldMessenger.of(context).showSnackBar(
              SnackBar(content: Text('Added $name to ${added.locationSummary}')),
            );
          },
        ),
        const SizedBox(height: 14),
        Wrap(
          spacing: 8,
          children: [
            FilterChip(
              label: const Text('Pending'),
              selected: state.list.filter == ListFilter.pending,
              onSelected: (_) => state.list.setFilter(ListFilter.pending),
            ),
            FilterChip(
              label: const Text('Picked Up'),
              selected: state.list.filter == ListFilter.pickedUp,
              onSelected: (_) => state.list.setFilter(ListFilter.pickedUp),
            ),
            FilterChip(
              label: const Text('All'),
              selected: state.list.filter == ListFilter.all,
              onSelected: (_) => state.list.setFilter(ListFilter.all),
            ),
          ],
        ),
        const SizedBox(height: 12),
        Row(
          children: [
            Expanded(
              child: FilledButton.icon(
                onPressed: state.list.pendingCount == 0
                    ? null
                    : () {
                        widget.onStartNavigation();
                        state.navigation.startNext(
                          store: state.store.activeStore,
                          settings: state.settings.settings,
                        );
                      },
                icon: const Icon(Icons.navigation),
                label: const Text('Navigate'),
              ),
            ),
          ],
        ),
        const SizedBox(height: 8),
        Row(
          children: [
            Expanded(
              child: OutlinedButton.icon(
                onPressed: () => _readListAloud(state.settings.settings),
                icon: const Icon(Icons.record_voice_over),
                label: const Text('Read List Aloud'),
              ),
            ),
          ],
        ),
        const SizedBox(height: 14),
        if (items.isEmpty)
          EmptyStateView(
            icon: Icons.playlist_add,
            title: 'No items in this view',
            message: 'Add an item above or switch filters to see other items.',
          )
        else
          ...items.map(
            (item) => ItemTile(
              item: item,
              onTogglePickedUp: (value) async {
                await state.list.setPickedUp(item.id, value);
                state.navigation.syncStore(state.store.activeStore?.id);
              },
              onEdit: () => _editItem(item),
              onDelete: () => state.list.deleteItem(item.id),
            ),
          ),
      ],
    );
  }
}
