/// Shared constants for ShopSense.
class AppConstants {
  static const String appName = 'ShopSense';
  static const String packageId = 'com.example.shopsense';

  // Versioned local-storage keys (offline-first, no network).
  static const String storesKey = 'shopsense_stores_v1';
  static const String listKey = 'shopsense_list_v1';
  static const String settingsKey = 'shopsense_settings_v1';
  static const String activeStoreKey = 'shopsense_active_store_v1';

  // Simulation parameters: this app never invents a real indoor position.
  static const double initialDistanceMeters = 18.0;
  static const double stepMeters = 3.0;
  static const double arrivalThresholdMeters = 1.5;
  static const double minBeepIntervalMs = 260.0;
  static const double maxBeepIntervalMs = 1400.0;

  // Honest scope notice shown across the app.
  static const String scopeNotice =
      'ShopSense does not read product labels, scan barcodes, or detect obstacles. '
      'Navigation is simulated practice using remembered store layouts.';
}
