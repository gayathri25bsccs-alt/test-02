/// Vertical shelf position inside an aisle.
enum ShelfLevel {
  bottom('Bottom', 'bottom shelf, near the floor'),
  middle('Middle', 'middle shelf, at eye level'),
  top('Top', 'top shelf, above eye level');

  const ShelfLevel(this.label, this.audioDescription);

  final String label;
  final String audioDescription;

  String get key => name;

  static ShelfLevel fromKey(String? key) {
    for (final level in ShelfLevel.values) {
      if (level.key == key) return level;
    }
    return ShelfLevel.middle;
  }
}
