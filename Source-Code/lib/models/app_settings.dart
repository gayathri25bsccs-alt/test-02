enum ThemeModeChoice {
  system,
  light,
  dark;

  static ThemeModeChoice fromKey(String? key) {
    for (final choice in ThemeModeChoice.values) {
      if (choice.key == key) return choice;
    }
    return ThemeModeChoice.system;
  }
}

extension ThemeModeChoiceX on ThemeModeChoice {
  String get label {
    switch (this) {
      case ThemeModeChoice.system:
        return 'System';
      case ThemeModeChoice.light:
        return 'Light';
      case ThemeModeChoice.dark:
        return 'Dark';
    }
  }

  String get key => name;

}

/// Persisted accessibility and audio preferences.
class AppSettings {
  const AppSettings({
    this.speechRate = 0.9,
    this.speechPitch = 1.0,
    this.beepVolume = 0.7,
    this.beepsEnabled = true,
    this.hapticsEnabled = true,
    this.highContrast = false,
    this.themeMode = ThemeModeChoice.system,
  });

  final double speechRate;
  final double speechPitch;
  final double beepVolume;
  final bool beepsEnabled;
  final bool hapticsEnabled;
  final bool highContrast;
  final ThemeModeChoice themeMode;

  AppSettings copyWith({
    double? speechRate,
    double? speechPitch,
    double? beepVolume,
    bool? beepsEnabled,
    bool? hapticsEnabled,
    bool? highContrast,
    ThemeModeChoice? themeMode,
  }) {
    return AppSettings(
      speechRate: speechRate ?? this.speechRate,
      speechPitch: speechPitch ?? this.speechPitch,
      beepVolume: beepVolume ?? this.beepVolume,
      beepsEnabled: beepsEnabled ?? this.beepsEnabled,
      hapticsEnabled: hapticsEnabled ?? this.hapticsEnabled,
      highContrast: highContrast ?? this.highContrast,
      themeMode: themeMode ?? this.themeMode,
    );
  }

  Map<String, dynamic> toJson() => {
        'speechRate': speechRate,
        'speechPitch': speechPitch,
        'beepVolume': beepVolume,
        'beepsEnabled': beepsEnabled,
        'hapticsEnabled': hapticsEnabled,
        'highContrast': highContrast,
        'themeMode': themeMode.key,
      };

  factory AppSettings.fromJson(Map<String, dynamic> json) => AppSettings(
        speechRate: (json['speechRate'] as num?)?.toDouble() ?? 0.9,
        speechPitch: (json['speechPitch'] as num?)?.toDouble() ?? 1.0,
        beepVolume: (json['beepVolume'] as num?)?.toDouble() ?? 0.7,
        beepsEnabled: json['beepsEnabled'] as bool? ?? true,
        hapticsEnabled: json['hapticsEnabled'] as bool? ?? true,
        highContrast: json['highContrast'] as bool? ?? false,
        themeMode: ThemeModeChoice.fromKey(json['themeMode'] as String?),
      );
}
