import 'package:flutter_tts/flutter_tts.dart';

import '../models/app_settings.dart';

/// Minimal port over the platform TTS engine so tests can run headlessly.
abstract class TtsPort {
  Future<dynamic> setLanguage(String language);
  Future<dynamic> setSpeechRate(double rate);
  Future<dynamic> setPitch(double pitch);
  Future<dynamic> setVolume(double volume);
  Future<dynamic> speak(String text);
  Future<dynamic> stop();
}

/// FlutterTts-backed adapter.
class FlutterTtsPort implements TtsPort {
  FlutterTtsPort([FlutterTts? tts]) : _tts = tts ?? FlutterTts();

  final FlutterTts _tts;

  @override
  Future<dynamic> setLanguage(String language) => _tts.setLanguage(language);

  @override
  Future<dynamic> setSpeechRate(double rate) => _tts.setSpeechRate(rate);

  @override
  Future<dynamic> setPitch(double pitch) => _tts.setPitch(pitch);

  @override
  Future<dynamic> setVolume(double volume) => _tts.setVolume(volume);

  @override
  Future<dynamic> speak(String text) => _tts.speak(text);

  @override
  Future<dynamic> stop() => _tts.stop();
}

/// Spoken guidance using the device text-to-speech engine.
/// Never claims to read product labels; only speaks remembered cues.
class AudioCueService {
  AudioCueService({TtsPort? tts}) : _tts = tts ?? FlutterTtsPort();

  final TtsPort _tts;
  bool _configured = false;
  String? _lastSpoken;

  String? get lastSpoken => _lastSpoken;

  static const Duration _ttsTimeout = Duration(seconds: 1);

  Future<void> configure(AppSettings settings) async {
    try {
      await _tts.setLanguage('en-US').timeout(_ttsTimeout);
      await _tts.setSpeechRate(settings.speechRate).timeout(_ttsTimeout);
      await _tts.setPitch(settings.speechPitch).timeout(_ttsTimeout);
      await _tts.setVolume(1.0).timeout(_ttsTimeout);
      _configured = true;
    } catch (_) {
      // Speech synthesis can be unavailable or slow to bind; visual cues remain.
      _configured = false;
    }
  }

  Future<bool> speak(String text, AppSettings settings) async {
    if (text.trim().isEmpty) return false;
    _lastSpoken = text;
    if (!_configured) await configure(settings);
    try {
      await _tts.setSpeechRate(settings.speechRate).timeout(_ttsTimeout);
      await _tts.setPitch(settings.speechPitch).timeout(_ttsTimeout);
      final result = await _tts.speak(text).timeout(_ttsTimeout);
      return result == 1;
    } catch (_) {
      return false;
    }
  }

  Future<void> stop() async {
    try {
      await _tts.stop();
    } catch (_) {
      // Ignore when TTS is unavailable.
    }
  }
}
