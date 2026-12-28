import 'package:flutter_test/flutter_test.dart';
import 'package:shopsense/core/constants/app_constants.dart';
import 'package:shopsense/core/utils/cue_formatter.dart';
import 'package:shopsense/core/utils/route_optimizer.dart';
import 'package:shopsense/models/aisle.dart';
import 'package:shopsense/models/app_settings.dart';
import 'package:shopsense/models/shopping_item.dart';
import 'package:shopsense/models/shelf_level.dart';
import 'package:shopsense/models/store_layout.dart';
import 'package:shopsense/services/beep_engine.dart';
import 'package:shopsense/services/seed_data.dart';

void main() {
  group('Models and JSON round-trips', () {
    test('Aisle matches by number, label and keywords', () {
      final aisle = Aisle(
        id: 'a1',
        number: '3',
        label: 'Pantry',
        keywords: const ['rice', 'pasta'],
      );
      expect(aisle.matches('3'), isTrue);
      expect(aisle.matches('pantry'), isTrue);
      expect(aisle.matches('RICE'), isTrue);
      expect(aisle.matches('soap'), isFalse);
      expect(aisle.matches('  '), isFalse);
    });

    test('Aisle JSON round-trip preserves side and shelves', () {
      final aisle = Aisle(
        id: 'a1',
        number: '2',
        label: 'Dairy',
        side: AisleSide.left,
        shelves: const [ShelfLevel.bottom, ShelfLevel.top],
        keywords: const ['milk'],
        orderIndex: 4,
      );
      final decoded = Aisle.fromJson(aisle.toJson());
      expect(decoded.id, 'a1');
      expect(decoded.side, AisleSide.left);
      expect(decoded.shelves, [ShelfLevel.bottom, ShelfLevel.top]);
      expect(decoded.orderIndex, 4);
    });

    test('StoreLayout finds the best matching aisle', () {
      final store = SeedData.stores().first;
      expect(store.findAisleFor('Milk')?.displayName, 'Aisle 2');
      expect(store.findAisleFor('Rice')?.displayName, 'Aisle 3');
      expect(store.findAisleFor('Unknown thing'), isNull);
    });

    test('StoreLayout JSON round-trip preserves visit stats', () {
      final store = SeedData.stores().first;
      final decoded = StoreLayout.fromJson(store.toJson());
      expect(decoded.name, store.name);
      expect(decoded.aisles.length, store.aisles.length);
      expect(decoded.visitCount, store.visitCount);
      expect(decoded.isDefault, isTrue);
    });

    test('ShoppingItem JSON round-trip preserves pickup state', () {
      final item = ShoppingItem(
        id: 'i1',
        name: 'Milk',
        aisleId: 'fm-2',
        aisleLabel: 'Aisle 2',
        shelf: ShelfLevel.top,
        quantity: 2,
        isPickedUp: true,
        createdAt: DateTime(2026, 12, 26),
        pickedUpAt: DateTime(2026, 12, 26, 1),
      );
      final decoded = ShoppingItem.fromJson(item.toJson());
      expect(decoded.name, 'Milk');
      expect(decoded.shelf, ShelfLevel.top);
      expect(decoded.isPickedUp, isTrue);
      expect(decoded.pickedUpAt, DateTime(2026, 12, 26, 1));
    });

    test('AppSettings JSON round-trip preserves accessibility prefs', () {
      final settings = const AppSettings(
        speechRate: 1.2,
        speechPitch: 0.8,
        beepVolume: 0.3,
        beepsEnabled: false,
        highContrast: true,
        themeMode: ThemeModeChoice.dark,
      );
      final decoded = AppSettings.fromJson(settings.toJson());
      expect(decoded.speechRate, 1.2);
      expect(decoded.highContrast, isTrue);
      expect(decoded.beepsEnabled, isFalse);
      expect(decoded.themeMode, ThemeModeChoice.dark);
    });
  });

  group('Cue formatting', () {
    test('Distance is rounded and spoken clearly', () {
      expect(CueFormatter.distanceMeters(0), '0 metres');
      expect(CueFormatter.distanceMeters(3.4), '3.4 metres');
      expect(CueFormatter.distanceMeters(18), '18 metres');
    });

    test('Navigation cue never claims to read labels', () {
      final store = SeedData.stores().first;
      final item = SeedData.shoppingList([store]).first;
      final cue = CueFormatter.spokenNavigationCue(
        item: item,
        distanceMeters: 9,
        isArrived: false,
        store: store,
      );
      expect(cue, contains('9 metres'));
      expect(cue, contains('Milk'));
      expect(cue, contains('Simulated guidance only'));
    });

    test('Arrival cue asks for physical confirmation', () {
      final store = SeedData.stores().first;
      final item = SeedData.shoppingList([store]).first;
      final cue = CueFormatter.spokenNavigationCue(
        item: item,
        distanceMeters: 0.5,
        isArrived: true,
        store: store,
      );
      expect(cue, contains('Arrived'));
      expect(cue, contains('Confirm you have the item in hand'));
    });

    test('Spoken list readback skips picked-up items', () {
      final store = SeedData.stores().first;
      final readback =
          CueFormatter.spokenListReadback(SeedData.shoppingList([store]));
      expect(readback, contains('3 items to pick up'));
      expect(readback, isNot(contains('Soap')));
    });

    test('Beep cadence label changes with distance', () {
      expect(CueFormatter.cadenceLabel(1.0), 'Arrival tone');
      expect(CueFormatter.cadenceLabel(4.0), 'Fast beeps');
      expect(CueFormatter.cadenceLabel(9.0), 'Medium beeps');
      expect(CueFormatter.cadenceLabel(18.0), 'Slow beeps');
    });
  });

  group('Beep cadence', () {
    test('Closer distance means shorter interval', () {
      expect(beepIntervalMs(2), lessThan(beepIntervalMs(10)));
      expect(beepIntervalMs(10), lessThan(beepIntervalMs(18)));
      expect(beepIntervalMs(18), AppConstants.maxBeepIntervalMs);
      expect(beepIntervalMs(0), AppConstants.minBeepIntervalMs);
      expect(beepIntervalMs(double.nan), 0);
    });
  });

  group('Route optimization', () {
    test('Orders pending items by remembered aisle and bottom-to-top shelf', () {
      final store = SeedData.stores().first;
      final now = DateTime(2026, 12, 26);
      final items = [
        ShoppingItem(id: 'a', name: 'Soap', aisleId: 'fm-4', createdAt: now),
        ShoppingItem(
          id: 'b',
          name: 'Milk top',
          aisleId: 'fm-2',
          shelf: ShelfLevel.top,
          createdAt: now,
        ),
        ShoppingItem(
          id: 'c',
          name: 'Milk bottom',
          aisleId: 'fm-2',
          shelf: ShelfLevel.bottom,
          createdAt: now,
        ),
        ShoppingItem(
          id: 'd',
          name: 'Done',
          aisleId: 'fm-1',
          isPickedUp: true,
          createdAt: now,
        ),
      ];
      final optimized = RouteOptimizer.optimize(items, store).map((i) => i.id).toList();
      expect(optimized, ['c', 'b', 'a']);
      expect(RouteOptimizer.aisleRouteFor(items, store).map((a) => a.number).toList(),
          ['2', '4']);
    });
  });
}
