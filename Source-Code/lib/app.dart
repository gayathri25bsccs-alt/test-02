import 'package:material_ui/material_ui.dart';

import 'core/constants/app_constants.dart';
import 'core/theme/app_theme.dart';
import 'models/app_settings.dart';
import 'screens/home_shell.dart';
import 'services/audio_cue_service.dart';
import 'services/beep_engine.dart';
import 'services/storage_service.dart';
import 'services/voice_input_service.dart';
import 'state/app_scope.dart';
import 'state/app_state.dart';

/// Root widget: builds the Material 3 theme and hosts the offline app state.
class ShopSenseApp extends StatefulWidget {
  const ShopSenseApp({
    super.key,
    required this.storage,
    this.audioCue,
    this.beepEngine,
    this.voiceInput,
  });

  final StorageService storage;
  final AudioCueService? audioCue;
  final BeepEngine? beepEngine;
  final VoiceInputService? voiceInput;

  @override
  State<ShopSenseApp> createState() => _ShopSenseAppState();
}

class _ShopSenseAppState extends State<ShopSenseApp> {
  late final AppState _state;
  Object? _loadError;

  @override
  void initState() {
    super.initState();
    _state = AppState(
      storage: widget.storage,
      audioCue: widget.audioCue,
      beepEngine: widget.beepEngine,
      voiceInput: widget.voiceInput,
      onError: (error, stack) {
        _loadError = error;
      },
    );
    _state.initialize().catchError((Object error, StackTrace stack) {
      _loadError = error;
    });
  }

  @override
  void dispose() {
    _state.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: _state,
      builder: (context, _) {
        final prefs = _state.settings.settings;
        return MaterialApp(
          title: AppConstants.appName,
          debugShowCheckedModeBanner: false,
          theme: AppTheme.build(ThemeModeChoice.light, prefs.highContrast),
          darkTheme: AppTheme.build(ThemeModeChoice.dark, prefs.highContrast),
          themeMode: _toThemeMode(prefs.themeMode),
          home: AppScope(
            state: _state,
            child: !_state.initialized
                ? _LoadingView(error: _loadError)
                : const HomeShell(),
          ),
        );
      },
    );
  }

  static ThemeMode _toThemeMode(ThemeModeChoice choice) {
    switch (choice) {
      case ThemeModeChoice.system:
        return ThemeMode.system;
      case ThemeModeChoice.light:
        return ThemeMode.light;
      case ThemeModeChoice.dark:
        return ThemeMode.dark;
    }
  }
}

class _LoadingView extends StatelessWidget {
  const _LoadingView({this.error});

  final Object? error;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Center(
        child: error == null
            ? Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  const Icon(Icons.shopping_bag, size: 64),
                  const SizedBox(height: 16),
                  Text(
                    AppConstants.appName,
                    style: Theme.of(context).textTheme.headlineMedium,
                  ),
                  const SizedBox(height: 20),
                  const CircularProgressIndicator(),
                ],
              )
            : Padding(
                padding: const EdgeInsets.all(24),
                child: Text('Could not load local data: $error'),
              ),
      ),
    );
  }
}
