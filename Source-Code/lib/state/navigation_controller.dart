import 'dart:async';

import 'package:flutter/foundation.dart';

import '../core/constants/app_constants.dart';
import '../core/utils/cue_formatter.dart';
import '../core/utils/route_optimizer.dart';
import '../models/app_settings.dart';
import '../models/navigation_state.dart';
import '../models/shopping_item.dart';
import '../models/store_layout.dart';
import '../services/audio_cue_service.dart';
import '../services/beep_engine.dart';
import 'shopping_list_controller.dart';

/// Drives the simulated guided-navigation loop and audio/beep cues.
class NavigationController {
  NavigationController({
    required this.listController,
    required this.audioCue,
    this.beepEngine,
    this.onChange,
  });

  final ShoppingListController listController;
  final AudioCueService audioCue;
  final BeepEngine? beepEngine;
  final VoidCallback? onChange;

  NavigationState _state = const NavigationState();
  NavigationState get state => _state;

  ShoppingItem? get activeItem {
    final id = _state.activeItemId;
    if (id == null) return null;
    for (final item in listController.items) {
      if (item.id == id && !item.isPickedUp) return item;
    }
    return null;
  }

  List<ShoppingItem> upcomingItems(StoreLayout? store) =>
      RouteOptimizer.optimize(listController.items, store);

  void syncStore(String? storeId) {
    if (_state.activeStoreId == storeId) return;
    _state = _state.copyWith(activeStoreId: storeId);
    _refreshActiveItem();
  }

  /// Selects the next pending item in optimized aisle order.
  Future<String?> startNext({
    required StoreLayout? store,
    required AppSettings settings,
    ShoppingItem? explicitItem,
  }) async {
    final queue = upcomingItems(store);
    final target = explicitItem ?? (queue.isEmpty ? null : queue.first);
    if (target == null) {
      stop();
      _state = NavigationState(activeStoreId: store?.id);
      onChange?.call();
      return null;
    }
    _state = NavigationState(
      activeStoreId: store?.id,
      activeItemId: target.id,
      distanceMeters: AppConstants.initialDistanceMeters,
      headingCue: 'Head toward ${target.aisleLabel.isNotEmpty ? target.aisleLabel : 'the aisle'}',
      isArrived: false,
      beepingActive: settings.beepsEnabled,
    );
    _startBeepsIfEnabled(settings);
    onChange?.call();
    await announceCurrent(store: store, settings: settings);
    return target.id;
  }

  Future<void> announceCurrent({
    required StoreLayout? store,
    required AppSettings settings,
  }) async {
    final item = activeItem;
    if (item == null) return;
    final aisle = store?.aisles.firstWhere(
      (a) => a.id == item.aisleId,
      orElse: () => store.aisles.first,
    );
    final cue = CueFormatter.spokenNavigationCue(
      item: item,
      distanceMeters: _state.distanceMeters,
      isArrived: _state.isArrived,
      store: store,
      aisle: aisle,
    );
    await audioCue.speak(cue, settings);
  }

  /// Advances the simulated position by one step (manual/nudge control).
  Future<void> advanceStep({
    required double meters,
    required StoreLayout? store,
    required AppSettings settings,
  }) async {
    if (activeItem == null) return;
    final nextDistance = (_state.distanceMeters - meters).clamp(
      0.0,
      AppConstants.initialDistanceMeters,
    );
    final arrived = nextDistance <= AppConstants.arrivalThresholdMeters;
    _state = _state.copyWith(
      distanceMeters: nextDistance,
      isArrived: arrived,
      stepCount: _state.stepCount + 1,
    );
    beepEngine?.updateDistance(nextDistance);
    onChange?.call();
    if (arrived) {
      await announceCurrent(store: store, settings: settings);
    }
  }

  Future<void> repeatCue({
    required StoreLayout? store,
    required AppSettings settings,
  }) =>
      announceCurrent(store: store, settings: settings);

  void setBeeping(bool enabled, AppSettings settings) {
    _state = _state.copyWith(beepingActive: enabled);
    if (enabled && activeItem != null && settings.beepsEnabled) {
      _startBeepsIfEnabled(settings);
    } else {
      beepEngine?.stop();
    }
    onChange?.call();
  }

  /// Marks the active item picked up only after explicit shopper confirmation,
  /// then moves to the next pending item.
  Future<void> confirmPickup({
    required StoreLayout? store,
    required AppSettings settings,
  }) async {
    final item = activeItem;
    if (item == null) return;
    await listController.setPickedUp(item.id, true);
    await startNext(store: store, settings: settings);
  }

  void stop() {
    beepEngine?.stop();
    _state = _state.copyWith(
      isArrived: false,
      beepingActive: false,
      headingCue: '',
    );
    onChange?.call();
  }

  void _startBeepsIfEnabled(AppSettings settings) {
    if (!settings.beepsEnabled || !_state.beepingActive) {
      beepEngine?.stop();
      return;
    }
    beepEngine?.start(
      distanceMeters: _state.distanceMeters,
      volume: settings.beepVolume,
    );
  }

  void _refreshActiveItem() {
    final active = activeItem;
    if (active == null) {
      _state = _state.copyWith(clearActiveItem: true, isArrived: false);
      beepEngine?.stop();
    }
  }
}
