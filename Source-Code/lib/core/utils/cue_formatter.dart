import '../../models/aisle.dart';
import '../../models/shopping_item.dart';
import '../../models/store_layout.dart';

/// Pure helpers for spoken and on-screen guidance text.
class CueFormatter {
  static String distanceMeters(double meters) {
    if (meters <= 0) return '0 metres';
    if (meters < 10 && meters != meters.roundToDouble()) {
      return '${meters.toStringAsFixed(1)} metres';
    }
    return '${meters.round()} metres';
  }

  static String spokenNavigationCue({
    required ShoppingItem item,
    required double distanceMeters,
    required bool isArrived,
    StoreLayout? store,
    Aisle? aisle,
  }) {
    final location = item.aisleLabel.isEmpty
        ? 'Aisle not matched yet'
        : '${item.aisleLabel}, ${item.shelf.label} shelf';
    if (isArrived) {
      return 'Arrived at $location for ${item.name}. '
          'Confirm you have the item in hand before marking it picked up.';
    }
    final storeName = store == null ? '' : ' in ${store.name}';
    return '${CueFormatter.distanceMeters(distanceMeters)} to $location for ${item.name}$storeName. '
        '${item.quantity > 1 ? 'Quantity ${item.quantity}. ' : ''}'
        'Simulated guidance only. Watch your step.';
  }

  static String spokenListReadback(Iterable<ShoppingItem> items) {
    final pending = items.where((i) => !i.isPickedUp).toList();
    if (pending.isEmpty) return 'Your shopping list is empty. All items are picked up or nothing has been added.';
    final lines = pending.asMap().entries.map((entry) {
      final item = entry.value;
      return '${entry.key + 1}. ${item.name}, ${item.locationSummary}';
    });
    return '${pending.length} items to pick up. ${lines.join('. ')}';
  }

  static String cadenceLabel(double meters) {
    if (meters <= 1.5) return 'Arrival tone';
    if (meters <= 6) return 'Fast beeps';
    if (meters <= 12) return 'Medium beeps';
    return 'Slow beeps';
  }
}
