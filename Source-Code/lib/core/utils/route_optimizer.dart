import '../../models/aisle.dart';
import '../../models/shopping_item.dart';
import '../../models/store_layout.dart';

/// Orders pending items along remembered aisle order to reduce backtracking.
class RouteOptimizer {
  static List<ShoppingItem> optimize(
    Iterable<ShoppingItem> items,
    StoreLayout? store,
  ) {
    final pending = items.where((i) => !i.isPickedUp).toList();
    if (store == null || store.orderedAisles.isEmpty) return pending;

    final order = <String, int>{
      for (var i = 0; i < store.orderedAisles.length; i += 1)
        store.orderedAisles[i].id: i,
    };
    int rank(ShoppingItem item) {
      final aisleRank = order[item.aisleId];
      if (aisleRank == null) return order.length + 1;
      // Within the same aisle work from bottom to top shelf.
      return aisleRank * 10 + item.shelf.index;
    }

    pending.sort((a, b) {
      final cmp = rank(a).compareTo(rank(b));
      return cmp != 0 ? cmp : a.createdAt.compareTo(b.createdAt);
    });
    return pending;
  }

  static List<Aisle> aisleRouteFor(
    Iterable<ShoppingItem> items,
    StoreLayout store,
  ) {
    final ids = items
        .where((i) => !i.isPickedUp && i.aisleId != null)
        .map((i) => i.aisleId)
        .toSet();
    return store.orderedAisles.where((a) => ids.contains(a.id)).toList();
  }
}
