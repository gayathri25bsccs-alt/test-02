import 'package:material_ui/material_ui.dart';

import '../core/utils/cue_formatter.dart';

/// Visual distance indicator that pulses in sync with the beep cadence.
class DistancePulseRing extends StatelessWidget {
  const DistancePulseRing({
    super.key,
    required this.distanceMeters,
    required this.pulseCount,
    required this.isArrived,
  });

  final double distanceMeters;
  final int pulseCount;
  final bool isArrived;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final scale = isArrived ? 1.08 : (pulseCount.isOdd ? 1.04 : 1.0);
    final accent = isArrived ? scheme.secondary : scheme.primary;
    return Semantics(
      label: 'Distance ${CueFormatter.distanceMeters(distanceMeters)}. '
          '${isArrived ? 'Arrived.' : CueFormatter.cadenceLabel(distanceMeters)}.',
      child: AnimatedScale(
        scale: scale,
        duration: const Duration(milliseconds: 180),
        child: Container(
          width: 190,
          height: 190,
          decoration: BoxDecoration(
            shape: BoxShape.circle,
            color: accent.withValues(alpha: 0.12),
            border: Border.all(color: accent, width: 3),
          ),
          alignment: Alignment.center,
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(
                isArrived ? Icons.task_alt : Icons.radar,
                size: 42,
                color: accent,
              ),
              const SizedBox(height: 4),
              Text(
                CueFormatter.distanceMeters(distanceMeters),
                style: Theme.of(context).textTheme.headlineMedium?.copyWith(
                      color: scheme.onSurface,
                      fontWeight: FontWeight.w800,
                    ),
                textAlign: TextAlign.center,
              ),
              const SizedBox(height: 2),
              Text(
                isArrived ? 'Arrived' : CueFormatter.cadenceLabel(distanceMeters),
                style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                      color: scheme.onSurfaceVariant,
                    ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
