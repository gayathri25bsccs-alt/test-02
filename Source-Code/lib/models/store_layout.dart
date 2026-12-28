import 'aisle.dart';

/// A remembered store with its aisle layout and visit statistics.
class StoreLayout {
  const StoreLayout({
    required this.id,
    required this.name,
    this.addressHint = '',
    this.aisles = const <Aisle>[],
    this.visitCount = 0,
    this.lastVisitedAt,
    this.isDefault = false,
  });

  final String id;
  final String name;
  final String addressHint;
  final List<Aisle> aisles;
  final int visitCount;
  final DateTime? lastVisitedAt;
  final bool isDefault;

  List<Aisle> get orderedAisles {
    final copy = List<Aisle>.from(aisles);
    copy.sort((a, b) => a.orderIndex.compareTo(b.orderIndex));
    return copy;
  }

  Aisle? findAisleFor(String itemName) {
    final query = itemName.trim().toLowerCase();
    if (query.isEmpty) return null;
    for (final aisle in orderedAisles) {
      if (aisle.matches(query)) return aisle;
    }
    return null;
  }

  StoreLayout copyWith({
    String? id,
    String? name,
    String? addressHint,
    List<Aisle>? aisles,
    int? visitCount,
    DateTime? lastVisitedAt,
    bool? isDefault,
  }) {
    return StoreLayout(
      id: id ?? this.id,
      name: name ?? this.name,
      addressHint: addressHint ?? this.addressHint,
      aisles: aisles ?? this.aisles,
      visitCount: visitCount ?? this.visitCount,
      lastVisitedAt: lastVisitedAt ?? this.lastVisitedAt,
      isDefault: isDefault ?? this.isDefault,
    );
  }

  Map<String, dynamic> toJson() => {
        'id': id,
        'name': name,
        'addressHint': addressHint,
        'aisles': aisles.map((a) => a.toJson()).toList(),
        'visitCount': visitCount,
        'lastVisitedAt': lastVisitedAt?.toIso8601String(),
        'isDefault': isDefault,
      };

  factory StoreLayout.fromJson(Map<String, dynamic> json) => StoreLayout(
        id: json['id'] as String? ?? '',
        name: json['name'] as String? ?? 'Unnamed store',
        addressHint: json['addressHint'] as String? ?? '',
        aisles: (json['aisles'] as List<dynamic>? ?? [])
            .map((e) => Aisle.fromJson(e as Map<String, dynamic>))
            .toList(),
        visitCount: (json['visitCount'] as num?)?.toInt() ?? 0,
        lastVisitedAt: json['lastVisitedAt'] == null
            ? null
            : DateTime.tryParse(json['lastVisitedAt'] as String),
        isDefault: json['isDefault'] as bool? ?? false,
      );
}
