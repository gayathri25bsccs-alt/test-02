/// Live simulated navigation state for the active shopping item.
class NavigationState {
  const NavigationState({
    this.activeStoreId,
    this.activeItemId,
    this.distanceMeters = 0,
    this.headingCue = '',
    this.isArrived = false,
    this.beepingActive = true,
    this.stepCount = 0,
  });

  final String? activeStoreId;
  final String? activeItemId;
  final double distanceMeters;
  final String headingCue;
  final bool isArrived;
  final bool beepingActive;
  final int stepCount;

  NavigationState copyWith({
    String? activeStoreId,
    String? activeItemId,
    double? distanceMeters,
    String? headingCue,
    bool? isArrived,
    bool? beepingActive,
    int? stepCount,
    bool clearActiveItem = false,
  }) {
    return NavigationState(
      activeStoreId: activeStoreId ?? this.activeStoreId,
      activeItemId: clearActiveItem ? null : (activeItemId ?? this.activeItemId),
      distanceMeters: distanceMeters ?? this.distanceMeters,
      headingCue: headingCue ?? this.headingCue,
      isArrived: isArrived ?? this.isArrived,
      beepingActive: beepingActive ?? this.beepingActive,
      stepCount: stepCount ?? this.stepCount,
    );
  }
}
