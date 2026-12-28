import 'dart:convert';

import 'package:flutter/foundation.dart';

import '../core/constants/app_constants.dart';
import '../models/shopping_item.dart';
import '../models/store_layout.dart';
import '../services/seed_data.dart';
import '../services/storage_service.dart';

enum ListFilter { pending, pickedUp, all }

/// Persisted shopping list with remembered aisle/shelf auto-matching.
class ShoppingListController {
  ShoppingListController(this._storage, {this.onChange});

  final StorageService _storage;
  final VoidCallback? onChange;

  List<ShoppingItem> _items = <ShoppingItem>[];
  ListFilter _filter = ListFilter.pending;

  List<ShoppingItem> get items => List.unmodifiable(_items);
  ListFilter get filter => _filter;

  List<ShoppingItem> get visibleItems {
    switch (_filter) {
      case ListFilter.pending:
        return _items.where((i) => !i.isPickedUp).toList();
      case ListFilter.pickedUp:
        return _items.where((i) => i.isPickedUp).toList();
      case ListFilter.all:
        return _items;
    }
  }

  int get pendingCount => _items.where((i) => !i.isPickedUp).length;
  int get pickedUpCount => _items.where((i) => i.isPickedUp).length;

  Future<void> load(List<StoreLayout> stores) async {
    final raw = await _storage.read(AppConstants.listKey);
    if (raw != null && raw.isNotEmpty) {
      try {
        final decoded = jsonDecode(raw) as List<dynamic>;
        _items = decoded
            .map((e) => ShoppingItem.fromJson(e as Map<String, dynamic>))
            .toList();
      } catch (_) {
        _items = SeedData.shoppingList(stores);
      }
    } else {
      _items = SeedData.shoppingList(stores);
      await _save();
    }
    onChange?.call();
  }

  Future<void> resetToSampleData(List<StoreLayout> stores) async {
    _items = SeedData.shoppingList(stores);
    await _save();
    onChange?.call();
  }

  void setFilter(ListFilter filter) {
    _filter = filter;
    onChange?.call();
  }

  /// Adds an item, matching its name to a remembered aisle in [store].
  Future<ShoppingItem> addItem(String rawName, StoreLayout? store) async {
    final name = rawName.trim();
    final item = ShoppingItem(
      id: 'item-${DateTime.now().microsecondsSinceEpoch}',
      name: name,
      createdAt: DateTime.now(),
    );
    return addExistingItem(item, store);
  }

  Future<ShoppingItem> addExistingItem(
    ShoppingItem item,
    StoreLayout? store,
  ) async {
    final aisle = store?.findAisleFor(item.name);
    final matched = aisle == null
        ? item
        : item.copyWith(aisleId: aisle.id, aisleLabel: aisle.displayName);
    _items = [..._items, matched];
    await _save();
    onChange?.call();
    return matched;
  }

  Future<void> updateItem(ShoppingItem updated) async {
    _items = _items.map((i) => i.id == updated.id ? updated : i).toList();
    await _save();
    onChange?.call();
  }

  Future<void> deleteItem(String id) async {
    _items = _items.where((i) => i.id != id).toList();
    await _save();
    onChange?.call();
  }

  /// Explicit confirmation is required: navigation calls this only after
  /// the shopper presses "Picked Up" or confirms by voice.
  Future<void> setPickedUp(String id, bool pickedUp) async {
    _items = _items.map((i) {
      if (i.id != id) return i;
      return i.copyWith(
        isPickedUp: pickedUp,
        pickedUpAt: pickedUp ? DateTime.now() : null,
      );
    }).toList();
    await _save();
    onChange?.call();
  }

  /// Refreshes aisle matches when the active store or its layout changes.
  Future<void> rematchToStore(StoreLayout? store) async {
    if (store == null) return;
    _items = _items.map((item) {
      if (item.isPickedUp) return item;
      final aisle = store.findAisleFor(item.name);
      if (aisle == null) {
        return item.copyWith(clearAisle: true);
      }
      return item.copyWith(aisleId: aisle.id, aisleLabel: aisle.displayName);
    }).toList();
    await _save();
    onChange?.call();
  }

  Future<void> _save() async {
    await _storage.write(
      AppConstants.listKey,
      jsonEncode(_items.map((i) => i.toJson()).toList()),
    );
  }
}
