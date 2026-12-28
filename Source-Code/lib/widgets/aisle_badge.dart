import 'package:material_ui/material_ui.dart';

import '../models/aisle.dart';

/// High-contrast aisle badge with semantic label.
class AisleBadge extends StatelessWidget {
  const AisleBadge({
    super.key,
    required this.number,
    this.label,
    this.side,
    this.compact = false,
  });

  final String number;
  final String? label;
  final AisleSide? side;
  final bool compact;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final text = label == null
        ? 'Aisle $number'
        : 'Aisle $number, $label${side == null ? '' : ', ${side!.audioDescription}'}';
    return Semantics(
      label: text,
      child: Container(
        padding: EdgeInsets.symmetric(
          horizontal: compact ? 12 : 16,
          vertical: compact ? 8 : 10,
        ),
        decoration: BoxDecoration(
          color: scheme.primaryContainer,
          borderRadius: BorderRadius.circular(12),
          border: Border.all(color: scheme.outline, width: 1),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(Icons.place_outlined, size: compact ? 18 : 20, color: scheme.onPrimaryContainer),
            const SizedBox(width: 8),
            Text(
              'Aisle $number',
              style: TextStyle(
                color: scheme.onPrimaryContainer,
                fontWeight: FontWeight.w800,
                fontSize: compact ? 15 : 17,
              ),
            ),
            if (!compact && label != null && label!.isNotEmpty) ...[
              const SizedBox(width: 8),
              Text(
                '· $label',
                style: TextStyle(color: scheme.onPrimaryContainer, fontSize: 15),
              ),
            ],
          ],
        ),
      ),
    );
  }
}
