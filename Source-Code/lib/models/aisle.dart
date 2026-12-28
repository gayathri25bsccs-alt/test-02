import 'shelf_level.dart';

enum AisleSide {
  left,
  right,
  center;

  static AisleSide fromKey(String? key) {
    for (final side in AisleSide.values) {
      if (side.key == key) return side;
    }
    return AisleSide.center;
  }
}

extension AisleSideX on AisleSide {
  String get label {
    switch (this) {
      case AisleSide.left:
        return 'Left';
      case AisleSide.right:
        return 'Right';
      case AisleSide.center:
        return 'Center';
    }
  }

  String get key => name;

  String get audioDescription {
    switch (this) {
      case AisleSide.left:
        return 'on your left';
      case AisleSide.right:
        return 'on your right';
      case AisleSide.center:
        return 'in the center';
    }
  }

}

/// A remembered aisle in a store layout.
class Aisle {
  const Aisle({
    required this.id,
    required this.number,
    required this.label,
    this.side = AisleSide.center,
    this.shelves = ShelfLevel.values,
    this.keywords = const <String>[],
    this.orderIndex = 0,
  });

  final String id;
  final String number;
  final String label;
  final AisleSide side;
  final List<ShelfLevel> shelves;
  final List<String> keywords;
  final int orderIndex;

  String get displayName => 'Aisle $number';

  String get audioLabel => '$displayName, $label, ${side.audioDescription}';

  bool matches(String query) {
    final q = query.trim().toLowerCase();
    if (q.isEmpty) return false;
    if (number.toLowerCase().contains(q) || label.toLowerCase().contains(q)) {
      return true;
    }
    return keywords.any((k) => k.toLowerCase().contains(q) || q.contains(k.toLowerCase()));
  }

  Aisle copyWith({
    String? id,
    String? number,
    String? label,
    AisleSide? side,
    List<ShelfLevel>? shelves,
    List<String>? keywords,
    int? orderIndex,
  }) {
    return Aisle(
      id: id ?? this.id,
      number: number ?? this.number,
      label: label ?? this.label,
      side: side ?? this.side,
      shelves: shelves ?? this.shelves,
      keywords: keywords ?? this.keywords,
      orderIndex: orderIndex ?? this.orderIndex,
    );
  }

  Map<String, dynamic> toJson() => {
        'id': id,
        'number': number,
        'label': label,
        'side': side.key,
        'shelves': shelves.map((s) => s.key).toList(),
        'keywords': keywords,
        'orderIndex': orderIndex,
      };

  factory Aisle.fromJson(Map<String, dynamic> json) => Aisle(
        id: json['id'] as String? ?? '',
        number: json['number'] as String? ?? '1',
        label: json['label'] as String? ?? '',
        side: AisleSide.fromKey(json['side'] as String?),
        shelves: (json['shelves'] as List<dynamic>? ?? [])
            .map((e) => ShelfLevel.fromKey(e as String?))
            .toList(),
        keywords: (json['keywords'] as List<dynamic>? ?? [])
            .map((e) => e.toString())
            .toList(),
        orderIndex: (json['orderIndex'] as num?)?.toInt() ?? 0,
      );
}
