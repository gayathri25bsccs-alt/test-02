import 'package:material_ui/material_ui.dart';

import '../models/store_layout.dart';
import 'aisle_badge.dart';

/// Card showing a remembered store and its visit statistics.
class StoreCard extends StatelessWidget {
  const StoreCard({
    super.key,
    required this.store,
    required this.isActive,
    required this.onSelect,
    required this.onOpenEditor,
    required this.onDelete,
    required this.canDelete,
  });

  final StoreLayout store;
  final bool isActive;
  final VoidCallback onSelect;
  final VoidCallback onOpenEditor;
  final VoidCallback onDelete;
  final bool canDelete;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final lastVisit = store.lastVisitedAt == null
        ? 'Not visited yet'
        : 'Last visited ${_formatDate(store.lastVisitedAt!)}';
    return Card(
      child: Semantics(
        label: '${store.name}, ${store.aisles.length} aisles, '
            'visited ${store.visitCount} times, $lastVisit, '
            '${isActive ? 'currently active' : 'not active'}',
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Icon(Icons.storefront, color: scheme.primary, size: 28),
                  const SizedBox(width: 10),
                  Expanded(
                    child: Text(
                      store.name,
                      style: Theme.of(context).textTheme.titleLarge,
                    ),
                  ),
                  if (isActive)
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                      decoration: BoxDecoration(
                        color: scheme.primary,
                        borderRadius: BorderRadius.circular(999),
                      ),
                      child: Text(
                        'Active',
                        style: TextStyle(
                          color: scheme.onPrimary,
                          fontWeight: FontWeight.w700,
                          fontSize: 13,
                        ),
                      ),
                    ),
                ],
              ),
              if (store.addressHint.isNotEmpty) ...[
                const SizedBox(height: 6),
                Text(store.addressHint, style: Theme.of(context).textTheme.bodyMedium),
              ],
              const SizedBox(height: 10),
              Wrap(
                spacing: 8,
                runSpacing: 8,
                children: store.orderedAisles
                    .take(4)
                    .map((a) => AisleBadge(number: a.number, label: a.label, compact: true))
                    .toList(),
              ),
              const SizedBox(height: 10),
              Text(
                '${store.aisles.length} aisles · Visited ${store.visitCount} times · $lastVisit',
                style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                      color: scheme.onSurfaceVariant,
                    ),
              ),
              const SizedBox(height: 12),
              Row(
                children: [
                  Expanded(
                    child: isActive
                        ? OutlinedButton.icon(
                            onPressed: null,
                            icon: const Icon(Icons.check_circle_outline),
                            label: const Text('Selected'),
                          )
                        : FilledButton.icon(
                            onPressed: onSelect,
                            icon: const Icon(Icons.check),
                            label: const Text('Use Store'),
                          ),
                  ),
                ],
              ),
              const SizedBox(height: 8),
              Row(
                children: [
                  Expanded(
                    child: OutlinedButton.icon(
                      onPressed: onOpenEditor,
                      icon: const Icon(Icons.edit_location_alt),
                      label: const Text('Edit Layout'),
                    ),
                  ),
                  const SizedBox(width: 8),
                  if (canDelete)
                    SizedBox(
                      width: 56,
                      child: OutlinedButton(
                        onPressed: onDelete,
                        style: OutlinedButton.styleFrom(
                          padding: EdgeInsets.zero,
                          minimumSize: const Size(56, 56),
                        ),
                        child: const Icon(Icons.delete_outline),
                      ),
                    ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }

  static String _formatDate(DateTime date) {
    return '${date.day}/${date.month}/${date.year}';
  }
}
