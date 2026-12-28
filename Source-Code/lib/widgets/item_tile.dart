import 'package:material_ui/material_ui.dart';

import '../models/shopping_item.dart';
import 'aisle_badge.dart';

/// Large, TalkBack-friendly tile for one shopping item.
class ItemTile extends StatelessWidget {
  const ItemTile({
    super.key,
    required this.item,
    required this.onTogglePickedUp,
    required this.onDelete,
    required this.onEdit,
  });

  final ShoppingItem item;
  final ValueChanged<bool> onTogglePickedUp;
  final VoidCallback onDelete;
  final VoidCallback onEdit;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final subtitle = item.locationSummary;
    return Card(
      child: Semantics(
        label: '${item.name}, $subtitle, quantity ${item.quantity}, '
            '${item.isPickedUp ? 'picked up' : 'pending'}',
        child: Padding(
          padding: const EdgeInsets.all(14),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Checkbox(
                    value: item.isPickedUp,
                    onChanged: (value) => onTogglePickedUp(value ?? false),
                    semanticLabel: 'Mark ${item.name} ${item.isPickedUp ? 'pending' : 'picked up'}',
                  ),
                  const SizedBox(width: 4),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          item.name,
                          style: Theme.of(context).textTheme.titleMedium?.copyWith(
                                decoration: item.isPickedUp
                                    ? TextDecoration.lineThrough
                                    : null,
                              ),
                        ),
                        const SizedBox(height: 6),
                        AisleBadge(
                          number: item.aisleLabel.replaceFirst('Aisle ', ''),
                          label: item.aisleLabel.isEmpty
                              ? null
                              : '${item.shelf.label} shelf',
                          compact: true,
                        ),
                        const SizedBox(height: 4),
                        Text(
                          subtitle,
                          style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                                color: scheme.onSurfaceVariant,
                              ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 8),
              Row(
                children: [
                  Expanded(
                    child: OutlinedButton.icon(
                      onPressed: onEdit,
                      icon: const Icon(Icons.tune),
                      label: const Text('Edit'),
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: OutlinedButton.icon(
                      onPressed: onDelete,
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
    );
  }
}
