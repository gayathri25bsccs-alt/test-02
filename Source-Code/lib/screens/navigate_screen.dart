import 'package:material_ui/material_ui.dart';

import '../core/constants/app_constants.dart';
import '../core/utils/cue_formatter.dart';
import '../models/shopping_item.dart';
import '../state/app_scope.dart';
import '../state/app_state.dart';
import '../widgets/aisle_badge.dart';
import '../widgets/distance_pulse_ring.dart';
import '../widgets/empty_state_view.dart';

/// Guided navigation screen with simulated distance, beep cadence and explicit pickup.
class NavigateScreen extends StatefulWidget {
  const NavigateScreen({super.key});

  @override
  State<NavigateScreen> createState() => _NavigateScreenState();
}

class _NavigateScreenState extends State<NavigateScreen> {
  int _pulseCount = 0;
  late AppState _state;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _state = AppScope.of(context);
    _state.beepEngine?.onPulse = () {
      if (mounted) setState(() => _pulseCount += 1);
    };
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted) return;
      _state.navigation.syncStore(_state.store.activeStore?.id);
      if (_state.navigation.activeItem == null &&
          _state.navigation.upcomingItems(_state.store.activeStore).isNotEmpty) {
        _state.navigation.startNext(
          store: _state.store.activeStore,
          settings: _state.settings.settings,
        );
      }
    });
  }

  @override
  void dispose() {
    final engine = _state.beepEngine;
    if (engine != null) engine.onPulse = null;
    super.dispose();
  }

  Future<void> _step(double meters) async {
    final state = AppScope.of(context);
    await state.navigation.advanceStep(
      meters: meters,
      store: state.store.activeStore,
      settings: state.settings.settings,
    );
  }

  Future<void> _confirmPickup(ShoppingItem item) async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        title: const Text('Confirm pickup'),
        content: Text(
          'Have you physically picked up "${item.name}" from '
          '${item.locationSummary}? Only you can confirm this.',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(dialogContext).pop(false),
            child: const Text('Not yet'),
          ),
          FilledButton(
            onPressed: () => Navigator.of(dialogContext).pop(true),
            child: const Text('Yes, Picked Up'),
          ),
        ],
      ),
    );
    if (confirmed != true || !mounted) return;
    final state = AppScope.of(context);
    await state.navigation.confirmPickup(
      store: state.store.activeStore,
      settings: state.settings.settings,
    );
  }

  @override
  Widget build(BuildContext context) {
    final state = AppScope.of(context);
    final scheme = Theme.of(context).colorScheme;
    final nav = state.navigation.state;
    final item = state.navigation.activeItem;
    final settings = state.settings.settings;
    final store = state.store.activeStore;
    final queue = state.navigation.upcomingItems(store);

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Text(
          'Guided Navigation',
          style: Theme.of(context).textTheme.headlineMedium,
        ),
        const SizedBox(height: 6),
        Text(
          'Simulated practice using remembered aisles. Not real indoor positioning; '
          'does not detect obstacles.',
          style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                color: scheme.onSurfaceVariant,
              ),
        ),
        const SizedBox(height: 16),
        if (item == null)
          EmptyStateView(
            icon: Icons.check_circle_outline,
            title: 'Nothing left to navigate to',
            message: 'Add items to your shopping list or mark a picked-up item as pending.',
            actionLabel: queue.isEmpty ? null : 'Start Route',
            onAction: queue.isEmpty
                ? null
                : () => state.navigation.startNext(
                      store: store,
                      settings: settings,
                    ),
          )
        else ...[
          Card(
            child: Padding(
              padding: const EdgeInsets.all(20),
              child: Column(
                children: [
                  AisleBadge(
                    number: item.aisleLabel.replaceFirst('Aisle ', ''),
                    label: '${item.shelf.label} shelf',
                  ),
                  const SizedBox(height: 16),
                  Text(
                    item.name,
                    style: Theme.of(context).textTheme.headlineLarge,
                    textAlign: TextAlign.center,
                  ),
                  const SizedBox(height: 16),
                  DistancePulseRing(
                    distanceMeters: nav.distanceMeters,
                    pulseCount: _pulseCount,
                    isArrived: nav.isArrived,
                  ),
                  const SizedBox(height: 12),
                  Semantics(
                    liveRegion: true,
                    label: nav.isArrived
                        ? 'Arrived at ${item.locationSummary}'
                        : '${CueFormatter.distanceMeters(nav.distanceMeters)} to ${item.locationSummary}',
                    child: Text(
                      nav.isArrived
                          ? 'Arrived. Confirm pickup only when you have the item in hand.'
                          : '${CueFormatter.distanceMeters(nav.distanceMeters)} to ${item.locationSummary}',
                      style: Theme.of(context).textTheme.titleMedium,
                      textAlign: TextAlign.center,
                    ),
                  ),
                  const SizedBox(height: 8),
                  Text(
                    '${queue.length} items in route · Step ${nav.stepCount}',
                    style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                          color: scheme.onSurfaceVariant,
                        ),
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(height: 14),
          Row(
            children: [
              Expanded(
                child: FilledButton.icon(
                  onPressed: () => _step(AppConstants.stepMeters),
                  icon: const Icon(Icons.directions_walk),
                  label: const Text('Step 3 m'),
                ),
              ),
            ],
          ),
          const SizedBox(height: 10),
          Row(
            children: [
              Expanded(
                child: OutlinedButton.icon(
                  onPressed: () => state.navigation.repeatCue(
                    store: store,
                    settings: settings,
                  ),
                  icon: const Icon(Icons.record_voice_over),
                  label: const Text('Repeat Cue'),
                ),
              ),
            ],
          ),
          const SizedBox(height: 10),
          Row(
            children: [
              Expanded(
                child: OutlinedButton.icon(
                  onPressed: () => state.navigation.setBeeping(
                    !nav.beepingActive,
                    settings,
                  ),
                  icon: Icon(nav.beepingActive ? Icons.volume_up : Icons.volume_off),
                  label: Text(nav.beepingActive ? 'Pause Beeps' : 'Resume Beeps'),
                ),
              ),
            ],
          ),
          const SizedBox(height: 14),
          FilledButton.icon(
            onPressed: () => _confirmPickup(item),
            icon: const Icon(Icons.task_alt),
            label: Text('Picked Up: ${item.name}'),
            style: FilledButton.styleFrom(
              backgroundColor: nav.isArrived ? scheme.secondary : scheme.primary,
              foregroundColor: nav.isArrived ? scheme.onSecondary : scheme.onPrimary,
            ),
          ),
        ],
        const SizedBox(height: 16),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('Upcoming route', style: Theme.of(context).textTheme.titleLarge),
                const SizedBox(height: 8),
                if (queue.isEmpty)
                  const Text('No pending items.')
                else
                  ...queue.take(5).map(
                        (i) => Padding(
                          padding: const EdgeInsets.symmetric(vertical: 4),
                          child: Text('• ${i.name} — ${i.locationSummary}'),
                        ),
                      ),
              ],
            ),
          ),
        ),
      ],
    );
  }
}
