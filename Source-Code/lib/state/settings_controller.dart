import 'dart:convert';

import 'package:flutter/foundation.dart';

import '../core/constants/app_constants.dart';
import '../models/app_settings.dart';
import '../services/seed_data.dart';
import '../services/storage_service.dart';

/// Persisted accessibility and audio settings.
class SettingsController {
  SettingsController(this._storage, {this.onChange});

  final StorageService _storage;
  final VoidCallback? onChange;

  AppSettings _settings = SeedData.settings();

  AppSettings get settings => _settings;

  Future<void> load() async {
    final raw = await _storage.read(AppConstants.settingsKey);
    if (raw != null && raw.isNotEmpty) {
      try {
        _settings = AppSettings.fromJson(jsonDecode(raw) as Map<String, dynamic>);
      } catch (_) {
        _settings = SeedData.settings();
      }
    }
    onChange?.call();
  }

  Future<void> resetToDefaults() async {
    _settings = SeedData.settings();
    await _save();
    onChange?.call();
  }

  Future<void> update(AppSettings next) async {
    _settings = next;
    await _save();
    onChange?.call();
  }

  Future<void> _save() async {
    await _storage.write(AppConstants.settingsKey, jsonEncode(_settings.toJson()));
  }
}
