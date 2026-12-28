import 'dart:convert';

import 'package:flutter/foundation.dart';

import '../core/constants/app_constants.dart';
import '../models/aisle.dart';
import '../models/store_layout.dart';
import '../services/seed_data.dart';
import '../services/storage_service.dart';

/// Loads, saves and edits remembered store layouts offline.
class StoreController {
  StoreController(this._storage, {this.onChange});

  final StorageService _storage;
  final VoidCallback? onChange;

  List<StoreLayout> _stores = <StoreLayout>[];
  String? _activeStoreId;

  List<StoreLayout> get stores => List.unmodifiable(_stores);
  String? get activeStoreId => _activeStoreId;
  StoreLayout? get activeStore {
    if (_stores.isEmpty) return null;
    for (final store in _stores) {
      if (store.id == _activeStoreId) return store;
    }
    return _stores.first;
  }

  Future<void> load() async {
    final raw = await _storage.read(AppConstants.storesKey);
    if (raw != null && raw.isNotEmpty) {
      try {
        final decoded = jsonDecode(raw) as List<dynamic>;
        _stores = decoded
            .map((e) => StoreLayout.fromJson(e as Map<String, dynamic>))
            .toList();
      } catch (_) {
        _stores = SeedData.stores();
      }
    } else {
      _stores = SeedData.stores();
      await _save();
    }
    if (_stores.isEmpty) {
      _stores = SeedData.stores();
      await _save();
    }
    _activeStoreId = await _storage.read(AppConstants.activeStoreKey);
    if (_activeStoreId == null || activeStore == null) {
      _activeStoreId = (_stores.firstWhere(
        (s) => s.isDefault,
        orElse: () => _stores.first,
      )).id;
      await _storage.write(AppConstants.activeStoreKey, _activeStoreId!);
    }
    onChange?.call();
  }

  Future<void> resetToSampleData() async {
    _stores = SeedData.stores();
    _activeStoreId = _stores.first.id;
    await _save();
    await _storage.write(AppConstants.activeStoreKey, _activeStoreId!);
    onChange?.call();
  }

  Future<void> setActiveStore(String id) async {
    if (!_stores.any((s) => s.id == id)) return;
    _activeStoreId = id;
    await _storage.write(AppConstants.activeStoreKey, id);
    final store = activeStore;
    if (store != null) {
      await updateStore(store.copyWith(
        visitCount: store.visitCount + 1,
        lastVisitedAt: DateTime.now(),
      ));
    }
  }

  Future<void> addStore({
    required String name,
    String addressHint = '',
    List<Aisle>? aisles,
  }) async {
    final trimmed = name.trim();
    if (trimmed.isEmpty) return;
    final store = StoreLayout(
      id: 'store-${DateTime.now().microsecondsSinceEpoch}',
      name: trimmed,
      addressHint: addressHint.trim(),
      aisles: aisles ?? const <Aisle>[],
      visitCount: 0,
    );
    _stores = [..._stores, store];
    await _save();
    onChange?.call();
  }

  Future<void> deleteStore(String id) async {
    if (_stores.length <= 1) return;
    _stores = _stores.where((s) => s.id != id).toList();
    if (_activeStoreId == id) _activeStoreId = _stores.first.id;
    await _save();
    await _storage.write(AppConstants.activeStoreKey, _activeStoreId!);
    onChange?.call();
  }

  Future<void> updateStore(StoreLayout updated) async {
    _stores = _stores.map((s) => s.id == updated.id ? updated : s).toList();
    await _save();
    onChange?.call();
  }

  Future<void> saveAisles(String storeId, List<Aisle> aisles) async {
    final store = _stores.firstWhere(
      (s) => s.id == storeId,
      orElse: () => _stores.first,
    );
    final normalized = <Aisle>[
      for (var i = 0; i < aisles.length; i += 1)
        aisles[i].copyWith(orderIndex: i),
    ];
    await updateStore(store.copyWith(aisles: normalized));
  }

  Future<void> _save() async {
    await _storage.write(
      AppConstants.storesKey,
      jsonEncode(_stores.map((s) => s.toJson()).toList()),
    );
  }
}
