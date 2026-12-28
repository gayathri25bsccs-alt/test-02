import 'shelf_level.dart';

/// One item on the shopping list, with its remembered aisle and shelf.
class ShoppingItem {
  const ShoppingItem({
    required this.id,
    required this.name,
    this.aisleId,
    this.aisleLabel = '',
    this.shelf = ShelfLevel.middle,
    this.quantity = 1,
    this.isPickedUp = false,
    this.notes,
    required this.createdAt,
    this.pickedUpAt,
  });

  final String id;
  final String name;
  final String? aisleId;
  final String aisleLabel;
  final ShelfLevel shelf;
  final int quantity;
  final bool isPickedUp;
  final String? notes;
  final DateTime createdAt;
  final DateTime? pickedUpAt;

  String get locationSummary {
    if (aisleLabel.isEmpty) return 'Aisle not matched yet';
    return '$aisleLabel, ${shelf.label} shelf';
  }

  ShoppingItem copyWith({
    String? id,
    String? name,
    String? aisleId,
    String? aisleLabel,
    ShelfLevel? shelf,
    int? quantity,
    bool? isPickedUp,
    String? notes,
    DateTime? createdAt,
    DateTime? pickedUpAt,
    bool clearAisle = false,
    bool clearNotes = false,
  }) {
    return ShoppingItem(
      id: id ?? this.id,
      name: name ?? this.name,
      aisleId: clearAisle ? null : (aisleId ?? this.aisleId),
      aisleLabel: clearAisle ? '' : (aisleLabel ?? this.aisleLabel),
      shelf: shelf ?? this.shelf,
      quantity: quantity ?? this.quantity,
      isPickedUp: isPickedUp ?? this.isPickedUp,
      notes: clearNotes ? null : (notes ?? this.notes),
      createdAt: createdAt ?? this.createdAt,
      pickedUpAt: pickedUpAt ?? this.pickedUpAt,
    );
  }

  Map<String, dynamic> toJson() => {
        'id': id,
        'name': name,
        'aisleId': aisleId,
        'aisleLabel': aisleLabel,
        'shelf': shelf.key,
        'quantity': quantity,
        'isPickedUp': isPickedUp,
        'notes': notes,
        'createdAt': createdAt.toIso8601String(),
        'pickedUpAt': pickedUpAt?.toIso8601String(),
      };

  factory ShoppingItem.fromJson(Map<String, dynamic> json) => ShoppingItem(
        id: json['id'] as String? ?? '',
        name: json['name'] as String? ?? '',
        aisleId: json['aisleId'] as String?,
        aisleLabel: json['aisleLabel'] as String? ?? '',
        shelf: ShelfLevel.fromKey(json['shelf'] as String?),
        quantity: (json['quantity'] as num?)?.toInt() ?? 1,
        isPickedUp: json['isPickedUp'] as bool? ?? false,
        notes: json['notes'] as String?,
        createdAt: DateTime.tryParse(json['createdAt'] as String? ?? '') ??
            DateTime.now(),
        pickedUpAt: json['pickedUpAt'] == null
            ? null
            : DateTime.tryParse(json['pickedUpAt'] as String),
      );
}
