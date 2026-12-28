import 'package:material_ui/material_ui.dart';

import '../models/aisle.dart';
import '../models/shelf_level.dart';
import '../state/app_scope.dart';
import '../widgets/aisle_badge.dart';

/// Store layout editor: add, edit, reorder, and remove remembered aisles.
class StoreDetailScreen extends StatefulWidget {
  const StoreDetailScreen({super.key, required this.storeId});

  final String storeId;

  @override
  State<StoreDetailScreen> createState() => _StoreDetailScreenState();
}

class _StoreDetailScreenState extends State<StoreDetailScreen> {
  Future<void> _editAisle(BuildContext context, Aisle? existing, int index) async {
    final state = AppScope.of(context);
    final store = state.store.stores.firstWhere(
      (s) => s.id == widget.storeId,
      orElse: () => state.store.stores.first,
    );
    final numberController = TextEditingController(text: existing?.number ?? '');
    final labelController = TextEditingController(text: existing?.label ?? '');
    final keywordController =
        TextEditingController(text: existing?.keywords.join(', ') ?? '');
    AisleSide side = existing?.side ?? AisleSide.center;
    List<ShelfLevel> shelves = existing?.shelves ?? ShelfLevel.values.toList();

    final saved = await showDialog<bool>(
      context: context,
      builder: (dialogContext) => StatefulBuilder(
        builder: (builderContext, setDialogState) => AlertDialog(
          title: Text(existing == null ? 'Add aisle' : 'Edit aisle'),
          content: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                TextField(
                  controller: numberController,
                  decoration: const InputDecoration(labelText: 'Aisle number'),
                  keyboardType: TextInputType.number,
                ),
                const SizedBox(height: 10),
                TextField(
                  controller: labelController,
                  decoration: const InputDecoration(labelText: 'Aisle label'),
                ),
                const SizedBox(height: 10),
                TextField(
                  controller: keywordController,
                  decoration: const InputDecoration(
                    labelText: 'Item keywords (comma separated)',
                  ),
                ),
                const SizedBox(height: 10),
                DropdownButtonFormField<AisleSide>(
                  initialValue: side,
                  decoration: const InputDecoration(labelText: 'Side'),
                  items: AisleSide.values
                      .map((s) => DropdownMenuItem(value: s, child: Text(s.label)))
                      .toList(),
                  onChanged: (value) =>
                      setDialogState(() => side = value ?? AisleSide.center),
                ),
                const SizedBox(height: 10),
                Text('Shelves', style: Theme.of(builderContext).textTheme.titleMedium),
                ...ShelfLevel.values.map(
                  (level) => CheckboxListTile(
                    value: shelves.contains(level),
                    title: Text(level.label),
                    onChanged: (checked) => setDialogState(() {
                      if (checked == true) {
                        shelves = [...shelves, level];
                      } else {
                        shelves = shelves.where((s) => s != level).toList();
                      }
                    }),
                  ),
                ),
              ],
            ),
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.of(dialogContext).pop(false),
              child: const Text('Cancel'),
            ),
            FilledButton(
              onPressed: () {
                if (numberController.text.trim().isEmpty) return;
                Navigator.of(dialogContext).pop(true);
              },
              child: const Text('Save Aisle'),
            ),
          ],
        ),
      ),
    );
    if (saved != true || !context.mounted) return;

    final keywords = keywordController.text
        .split(',')
        .map((k) => k.trim().toLowerCase())
        .where((k) => k.isNotEmpty)
        .toList();
    final aisle = Aisle(
      id: existing?.id ?? 'aisle-${DateTime.now().microsecondsSinceEpoch}',
      number: numberController.text.trim(),
      label: labelController.text.trim(),
      side: side,
      shelves: shelves.isEmpty ? ShelfLevel.values.toList() : shelves,
      keywords: keywords,
      orderIndex: index,
    );
    final aisles = List<Aisle>.from(store.aisles);
    if (existing == null) {
      aisles.add(aisle);
    } else {
      final at = aisles.indexWhere((a) => a.id == existing.id);
      if (at >= 0) aisles[at] = aisle;
    }
    await state.store.saveAisles(store.id, aisles);
    await state.list.rematchToStore(state.store.activeStore);
  }

  @override
  Widget build(BuildContext context) {
    final state = AppScope.of(context);
    final store = state.store.stores.firstWhere(
      (s) => s.id == widget.storeId,
      orElse: () => state.store.stores.first,
    );
    final aisles = store.orderedAisles;

    return Scaffold(
      appBar: AppBar(title: Text('${store.name} Layout')),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Text(
            'Remembered aisles',
            style: Theme.of(context).textTheme.headlineMedium,
          ),
          const SizedBox(height: 6),
          Text(
            'Aisles are used to match items and build your route. '
            'This layout is remembered on this device only.',
            style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                  color: Theme.of(context).colorScheme.onSurfaceVariant,
                ),
          ),
          const SizedBox(height: 14),
          FilledButton.icon(
            onPressed: () => _editAisle(context, null, aisles.length),
            icon: const Icon(Icons.add),
            label: const Text('Add Aisle'),
          ),
          const SizedBox(height: 12),
          if (aisles.isEmpty)
            const Padding(
              padding: EdgeInsets.all(24),
              child: Text('No aisles remembered yet. Add your first aisle above.'),
            )
          else
            ...aisles.asMap().entries.map(
                  (entry) => Card(
                    child: Padding(
                      padding: const EdgeInsets.all(14),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            children: [
                              AisleBadge(
                                number: entry.value.number,
                                label: entry.value.label,
                                side: entry.value.side,
                              ),
                            ],
                          ),
                          const SizedBox(height: 8),
                          Text(
                            'Shelves: ${entry.value.shelves.map((s) => s.label).join(', ')}',
                            style: Theme.of(context).textTheme.bodyMedium,
                          ),
                          Text(
                            'Keywords: ${entry.value.keywords.isEmpty ? 'none' : entry.value.keywords.join(', ')}',
                            style: Theme.of(context).textTheme.bodyMedium,
                          ),
                          const SizedBox(height: 8),
                          Row(
                            children: [
                              Expanded(
                                child: OutlinedButton.icon(
                                  onPressed: entry.key == 0
                                      ? null
                                      : () => _move(entry.key, -1, store.id),
                                  icon: const Icon(Icons.arrow_upward),
                                  label: const Text('Up'),
                                ),
                              ),
                              const SizedBox(width: 8),
                              Expanded(
                                child: OutlinedButton.icon(
                                  onPressed: entry.key == aisles.length - 1
                                      ? null
                                      : () => _move(entry.key, 1, store.id),
                                  icon: const Icon(Icons.arrow_downward),
                                  label: const Text('Down'),
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(height: 8),
                          Row(
                            children: [
                              Expanded(
                                child: OutlinedButton.icon(
                                  onPressed: () => _editAisle(context, entry.value, entry.key),
                                  icon: const Icon(Icons.edit),
                                  label: const Text('Edit'),
                                ),
                              ),
                              const SizedBox(width: 8),
                              Expanded(
                                child: OutlinedButton.icon(
                                  onPressed: () => _remove(entry.value.id, store.id),
                                  icon: const Icon(Icons.delete_outline),
                                  label: const Text('Remove'),
                                ),
                              ),
                            ],
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
        ],
      ),
    );
  }

  Future<void> _move(int index, int delta, String storeId) async {
    final state = AppScope.of(context);
    final store = state.store.stores.firstWhere((s) => s.id == storeId);
    final aisles = store.orderedAisles;
    final target = index + delta;
    if (target < 0 || target >= aisles.length) return;
    final reordered = List<Aisle>.from(aisles);
    final item = reordered.removeAt(index);
    reordered.insert(target, item);
    await state.store.saveAisles(storeId, reordered);
  }

  Future<void> _remove(String aisleId, String storeId) async {
    final state = AppScope.of(context);
    final store = state.store.stores.firstWhere((s) => s.id == storeId);
    final aisles = store.aisles.where((a) => a.id != aisleId).toList();
    await state.store.saveAisles(storeId, aisles);
    await state.list.rematchToStore(state.store.activeStore);
  }
}
