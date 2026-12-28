import 'dart:async';

import 'package:flutter/foundation.dart';

import '../core/utils/route_optimizer.dart';
import '../services/audio_cue_service.dart';
import '../services/beep_engine.dart';
import '../services/storage_service.dart';
import '../services/voice_input_service.dart';
import 'navigation_controller.dart';
import 'settings_controller.dart';
import 'shopping_list_controller.dart';
import 'store_controller.dart';

/// Single notifier exposed to the widget tree via [AppScope].
class AppState extends ChangeNotifier {
  AppState({
    required this.storage,
    AudioCueService? audioCue,
    this.beepEngine,
    VoiceInputService? voiceInput,
    this.onError,
  })  : audioCue = audioCue ?? AudioCueService(),
        voiceInput = voiceInput ?? PlaceholderVoiceInputService() {
    store = StoreController(storage, onChange: notifyListeners);
    list = ShoppingListController(storage, onChange: notifyListeners);
    settings = SettingsController(storage, onChange: notifyListeners);
    navigation = NavigationController(
      listController: list,
      audioCue: this.audioCue,
      beepEngine: beepEngine,
      onChange: notifyListeners,
    );
  }

  final StorageService storage;
  final void Function(Object error, StackTrace stack)? onError;

  final AudioCueService audioCue;
  final BeepEngine? beepEngine;
  final VoiceInputService voiceInput;

  late final StoreController store;
  late final ShoppingListController list;
  late final SettingsController settings;
  late final NavigationController navigation;

  bool _initialized = false;
  bool get initialized => _initialized;

  Future<void> initialize() async {
    if (_initialized) return;
    try {
      await store.load();
      await list.load(store.stores);
      await settings.load();
      await audioCue.configure(settings.settings);
      navigation.syncStore(store.activeStore?.id);
      beepEngine?.setVolume(settings.settings.beepVolume);
      _initialized = true;
      notifyListeners();
    } catch (error, stack) {
      onError?.call(error, stack);
      rethrow;
    }
  }

  Future<void> selectStore(String id) async {
    await store.setActiveStore(id);
    await list.rematchToStore(store.activeStore);
    navigation.syncStore(store.activeStore?.id);
    notifyListeners();
  }

  Future<void> resetSampleData() async {
    await store.resetToSampleData();
    await list.resetToSampleData(store.stores);
    await settings.resetToDefaults();
    navigation.stop();
    navigation.syncStore(store.activeStore?.id);
    notifyListeners();
  }

  List<dynamic> get optimizedQueue =>
      RouteOptimizer.optimize(list.items, store.activeStore);

  @override
  void dispose() {
    navigation.stop();
    beepEngine?.dispose();
    audioCue.stop();
    super.dispose();
  }
}
