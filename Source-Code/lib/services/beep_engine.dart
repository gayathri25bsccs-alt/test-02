import 'dart:async';

import 'package:audioplayers/audioplayers.dart';
import 'package:flutter/foundation.dart';

import '../core/constants/app_constants.dart';

/// Pure cadence calculation: beeps get faster as distance decreases.
double beepIntervalMs(double distanceMeters) {
  if (distanceMeters < 0 || distanceMeters.isNaN || distanceMeters.isInfinite) {
    return 0;
  }
  const minD = AppConstants.arrivalThresholdMeters;
  const maxD = AppConstants.initialDistanceMeters;
  if (distanceMeters <= minD) return AppConstants.minBeepIntervalMs;
  if (distanceMeters >= maxD) return AppConstants.maxBeepIntervalMs;
  final ratio = (distanceMeters - minD) / (maxD - minD);
  return AppConstants.minBeepIntervalMs +
      ratio * (AppConstants.maxBeepIntervalMs - AppConstants.minBeepIntervalMs);
}

/// Plays proximity beeps from a bundled WAV asset and exposes pulse timing.
class BeepEngine {
  BeepEngine({AudioPlayer? player, this.onPulse})
      : _player = player ?? AudioPlayer();

  final AudioPlayer _player;
  VoidCallback? onPulse;
  Timer? _timer;
  double _distanceMeters = AppConstants.initialDistanceMeters;
  double _volume = 0.7;
  bool _running = false;

  bool get isRunning => _running;
  double get distanceMeters => _distanceMeters;

  void start({required double distanceMeters, required double volume}) {
    _distanceMeters = distanceMeters;
    _volume = volume.clamp(0.0, 1.0);
    if (_running) return;
    _running = true;
    _schedule();
  }

  void updateDistance(double distanceMeters) {
    _distanceMeters = distanceMeters;
    if (_running) {
      _timer?.cancel();
      _schedule();
    }
  }

  void setVolume(double volume) {
    _volume = volume.clamp(0.0, 1.0);
  }

  void stop() {
    _running = false;
    _timer?.cancel();
    _timer = null;
  }

  Future<void> dispose() async {
    stop();
    await _player.dispose();
  }

  void _schedule() {
    final interval = beepIntervalMs(_distanceMeters);
    if (interval <= 0) return;
    _timer = Timer(Duration(milliseconds: interval.round()), () {
      if (!_running) return;
      onPulse?.call();
      _playTone();
      _schedule();
    });
  }

  Future<void> _playTone() async {
    try {
      await _player.setVolume(_volume);
      await _player.play(AssetSource('audio/beep.wav'));
    } catch (_) {
      // On platforms without audio output, the visual pulse still works.
    }
  }
}
