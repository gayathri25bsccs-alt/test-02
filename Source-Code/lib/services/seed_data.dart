import '../core/utils/route_optimizer.dart';
import '../models/aisle.dart';
import '../models/app_settings.dart';
import '../models/shopping_item.dart';
import '../models/store_layout.dart';

/// First-launch sample store layouts and starter shopping list.
class SeedData {
  static List<StoreLayout> stores() {
    final now = DateTime.now();
    return [
      StoreLayout(
        id: 'freshmart-neighborhood',
        name: 'FreshMart Neighborhood',
        addressHint: 'Corner of 4th Street and Maple Avenue',
        visitCount: 3,
        lastVisitedAt: now.subtract(const Duration(days: 4)),
        isDefault: true,
        aisles: [
          Aisle(
            id: 'fm-1',
            number: '1',
            label: 'Produce',
            side: AisleSide.left,
            keywords: ['apple', 'banana', 'lettuce', 'tomato', 'carrot'],
            orderIndex: 0,
          ),
          Aisle(
            id: 'fm-2',
            number: '2',
            label: 'Bakery & Dairy',
            side: AisleSide.center,
            keywords: ['bread', 'cheese', 'yogurt', 'butter', 'eggs', 'milk'],
            orderIndex: 1,
          ),
          Aisle(
            id: 'fm-3',
            number: '3',
            label: 'Pantry',
            side: AisleSide.right,
            keywords: ['rice', 'pasta', 'beans', 'cereal', 'flour', 'coffee', 'tea'],
            orderIndex: 2,
          ),
          Aisle(
            id: 'fm-4',
            number: '4',
            label: 'Household',
            side: AisleSide.left,
            keywords: ['soap', 'detergent', 'paper', 'towel', 'battery'],
            orderIndex: 3,
          ),
        ],
      ),
      StoreLayout(
        id: 'greenvalley-market',
        name: 'GreenValley Market',
        addressHint: 'GreenValley Shopping Centre, Ground Floor',
        visitCount: 1,
        lastVisitedAt: now.subtract(const Duration(days: 12)),
        aisles: [
          Aisle(
            id: 'gv-1',
            number: '1',
            label: 'Fresh Produce',
            side: AisleSide.right,
            keywords: ['apple', 'banana', 'carrot', 'lettuce', 'tomato'],
            orderIndex: 0,
          ),
          Aisle(
            id: 'gv-2',
            number: '2',
            label: 'Dairy & Eggs',
            side: AisleSide.left,
            keywords: ['milk', 'cheese', 'yogurt', 'butter', 'eggs'],
            orderIndex: 1,
          ),
          Aisle(
            id: 'gv-3',
            number: '3',
            label: 'Grains & Snacks',
            side: AisleSide.center,
            keywords: ['rice', 'pasta', 'bread', 'cereal', 'coffee'],
            orderIndex: 2,
          ),
        ],
      ),
    ];
  }

  static List<ShoppingItem> shoppingList(List<StoreLayout> stores) {
    final now = DateTime.now();
    return [
      ShoppingItem(
        id: 'seed-milk',
        name: 'Milk',
        aisleId: 'fm-2',
        aisleLabel: 'Aisle 2',
        quantity: 2,
        createdAt: now.subtract(const Duration(minutes: 20)),
      ),
      ShoppingItem(
        id: 'seed-bread',
        name: 'Bread',
        aisleId: 'fm-2',
        aisleLabel: 'Aisle 2',
        createdAt: now.subtract(const Duration(minutes: 15)),
      ),
      ShoppingItem(
        id: 'seed-rice',
        name: 'Rice',
        aisleId: 'fm-3',
        aisleLabel: 'Aisle 3',
        createdAt: now.subtract(const Duration(minutes: 10)),
      ),
      ShoppingItem(
        id: 'seed-soap',
        name: 'Soap',
        aisleId: 'fm-4',
        aisleLabel: 'Aisle 4',
        isPickedUp: true,
        createdAt: now.subtract(const Duration(minutes: 30)),
        pickedUpAt: now.subtract(const Duration(minutes: 5)),
      ),
    ];
  }

  static AppSettings settings() => const AppSettings();

  static List<ShoppingItem> optimizedStarterList(List<StoreLayout> stores) =>
      RouteOptimizer.optimize(shoppingList(stores), stores.isNotEmpty ? stores.first : null);
}
