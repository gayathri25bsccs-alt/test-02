import 'package:material_ui/material_ui.dart';

import '../core/constants/app_constants.dart';
import '../models/app_settings.dart';
import '../state/app_scope.dart';

/// Accessibility, audio and appearance settings, all persisted offline.
class SettingsScreen extends StatelessWidget {
  const SettingsScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final state = AppScope.of(context);
    final s = state.settings.settings;
    final scheme = Theme.of(context).colorScheme;

    Future<void> update(AppSettings next) async {
      await state.settings.update(next);
      await state.audioCue.configure(next);
      state.beepEngine?.setVolume(next.beepVolume);
      if (!next.beepsEnabled) state.navigation.setBeeping(false, next);
    }

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Text('Accessibility & Audio', style: Theme.of(context).textTheme.headlineMedium),
        const SizedBox(height: 8),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Icon(Icons.info_outline, color: scheme.secondary),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Text(
                        'Scope notice',
                        style: Theme.of(context).textTheme.titleLarge,
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 8),
                Text(AppConstants.scopeNotice),
              ],
            ),
          ),
        ),
        const SizedBox(height: 12),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('Appearance', style: Theme.of(context).textTheme.titleLarge),
                const SizedBox(height: 10),
                SegmentedButton<ThemeModeChoice>(
                  segments: ThemeModeChoice.values
                      .map((m) => ButtonSegment(value: m, label: Text(m.label)))
                      .toList(),
                  selected: {s.themeMode},
                  onSelectionChanged: (values) =>
                      update(s.copyWith(themeMode: values.first)),
                ),
                const SizedBox(height: 8),
                SwitchListTile(
                  title: const Text('High-contrast mode'),
                  subtitle: const Text('Stronger borders and foreground contrast'),
                  value: s.highContrast,
                  onChanged: (v) => update(s.copyWith(highContrast: v)),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 12),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('Spoken cues', style: Theme.of(context).textTheme.titleLarge),
                const SizedBox(height: 10),
                Text('Speech rate: ${s.speechRate.toStringAsFixed(1)}x'),
                Slider(
                  value: s.speechRate,
                  min: 0.5,
                  max: 1.5,
                  divisions: 10,
                  label: '${s.speechRate.toStringAsFixed(1)}x',
                  onChanged: (v) => update(s.copyWith(speechRate: v)),
                ),
                Text('Speech pitch: ${s.speechPitch.toStringAsFixed(1)}'),
                Slider(
                  value: s.speechPitch,
                  min: 0.6,
                  max: 1.4,
                  divisions: 8,
                  label: s.speechPitch.toStringAsFixed(1),
                  onChanged: (v) => update(s.copyWith(speechPitch: v)),
                ),
                FilledButton.icon(
                  onPressed: () => state.audioCue.speak(
                    'ShopSense spoken cue test. You are on the accessibility settings screen.',
                    s,
                  ),
                  icon: const Icon(Icons.record_voice_over),
                  label: const Text('Test Spoken Cue'),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 12),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('Distance beeps & haptics', style: Theme.of(context).textTheme.titleLarge),
                SwitchListTile(
                  title: const Text('Distance beeps'),
                  subtitle: const Text('Beats get faster as simulated distance decreases'),
                  value: s.beepsEnabled,
                  onChanged: (v) => update(s.copyWith(beepsEnabled: v)),
                ),
                Text('Beep volume: ${(s.beepVolume * 100).round()}%'),
                Slider(
                  value: s.beepVolume,
                  min: 0,
                  max: 1,
                  divisions: 10,
                  label: '${(s.beepVolume * 100).round()}%',
                  onChanged: (v) => update(s.copyWith(beepVolume: v)),
                ),
                SwitchListTile(
                  title: const Text('Haptic feedback'),
                  value: s.hapticsEnabled,
                  onChanged: (v) => update(s.copyWith(hapticsEnabled: v)),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 12),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('Local data', style: Theme.of(context).textTheme.titleLarge),
                const SizedBox(height: 8),
                Text(
                  'All stores, shopping lists and settings stay on this device. '
                  'Resetting restores the two sample stores and starter list.',
                ),
                const SizedBox(height: 12),
                OutlinedButton.icon(
                  onPressed: () async {
                    final confirmed = await showDialog<bool>(
                      context: context,
                      builder: (dialogContext) => AlertDialog(
                        title: const Text('Reset sample data?'),
                        content: const Text(
                          'This replaces your saved stores, shopping list and settings '
                          'with the built-in sample data.',
                        ),
                        actions: [
                          TextButton(
                            onPressed: () => Navigator.of(dialogContext).pop(false),
                            child: const Text('Cancel'),
                          ),
                          FilledButton(
                            onPressed: () => Navigator.of(dialogContext).pop(true),
                            child: const Text('Reset Data'),
                          ),
                        ],
                      ),
                    );
                    if (confirmed == true) await state.resetSampleData();
                  },
                  icon: const Icon(Icons.restore),
                  label: const Text('Reset Sample Data'),
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }
}
