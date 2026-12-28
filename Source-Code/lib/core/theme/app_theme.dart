import 'package:material_ui/material_ui.dart';

import '../../models/app_settings.dart';

/// Material 3 light, dark and high-contrast themes for ShopSense.
class AppTheme {
  static const Color tealLight = Color(0xFF00695C);
  static const Color tealDark = Color(0xFF4DB6AC);
  static const Color amberLight = Color(0xFFD97706);
  static const Color amberDark = Color(0xFFFBBF24);
  static const Color surfaceLight = Color(0xFFF4F8F7);
  static const Color surfaceDark = Color(0xFF0C1413);

  static ThemeData build(ThemeModeChoice mode, bool highContrast) {
    final brightness = mode == ThemeModeChoice.dark
        ? Brightness.dark
        : mode == ThemeModeChoice.light
            ? Brightness.light
            : Brightness.light;
    final isDark = brightness == Brightness.dark;
    final primary = isDark ? tealDark : tealLight;
    final secondary = isDark ? amberDark : amberLight;
    final surface = isDark ? surfaceDark : surfaceLight;
    final onPrimary = isDark ? const Color(0xFF04201D) : Colors.white;
    final borderColor = highContrast
        ? (isDark ? Colors.white : Colors.black)
        : (isDark ? const Color(0xFF35514D) : const Color(0xFFB8D5D0));

    final colorScheme = ColorScheme.fromSeed(
      seedColor: primary,
      brightness: brightness,
      primary: primary,
      secondary: secondary,
      surface: surface,
      onPrimary: onPrimary,
      outline: borderColor,
    ).copyWith(
      outlineVariant: borderColor,
    );

    final base = ThemeData(
      useMaterial3: true,
      colorScheme: colorScheme,
      scaffoldBackgroundColor: surface,
      visualDensity: VisualDensity.comfortable,
      textTheme: _textTheme(brightness),
      appBarTheme: AppBarTheme(
        backgroundColor: surface,
        foregroundColor: colorScheme.onSurface,
        elevation: 0,
        centerTitle: false,
        titleTextStyle: TextStyle(
          fontSize: 24,
          fontWeight: FontWeight.w700,
          color: colorScheme.onSurface,
        ),
      ),
      navigationBarTheme: NavigationBarThemeData(
        backgroundColor: isDark ? const Color(0xFF14221F) : Colors.white,
        indicatorColor: primary.withValues(alpha: 0.18),
        labelTextStyle: WidgetStateProperty.resolveWith((states) => TextStyle(
              fontSize: 13,
              fontWeight:
                  states.contains(WidgetState.selected) ? FontWeight.w700 : FontWeight.w500,
              color: states.contains(WidgetState.selected)
                  ? colorScheme.onSurface
                  : colorScheme.onSurfaceVariant,
            )),
      ),
      cardTheme: CardThemeData(
        color: isDark ? const Color(0xFF14221F) : Colors.white,
        elevation: 0,
        margin: const EdgeInsets.symmetric(vertical: 6),
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(18),
          side: BorderSide(color: borderColor, width: highContrast ? 2 : 1),
        ),
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: isDark ? const Color(0xFF1B2C28) : Colors.white,
        contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(14),
          borderSide: BorderSide(color: borderColor, width: highContrast ? 2 : 1),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(14),
          borderSide: BorderSide(color: borderColor, width: highContrast ? 2 : 1),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(14),
          borderSide: BorderSide(color: primary, width: highContrast ? 3 : 2),
        ),
      ),
      filledButtonTheme: FilledButtonThemeData(
        style: FilledButton.styleFrom(
          minimumSize: const Size.fromHeight(56),
          textStyle: const TextStyle(fontSize: 17, fontWeight: FontWeight.w700),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(16),
            side: highContrast
                ? BorderSide(color: isDark ? Colors.white : Colors.black, width: 2)
                : BorderSide.none,
          ),
        ),
      ),
      outlinedButtonTheme: OutlinedButtonThemeData(
        style: OutlinedButton.styleFrom(
          minimumSize: const Size.fromHeight(56),
          side: BorderSide(color: borderColor, width: highContrast ? 2.5 : 1.5),
          textStyle: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
        ),
      ),
      switchTheme: SwitchThemeData(
        trackOutlineColor: WidgetStateProperty.all(borderColor),
      ),
    );

    if (!highContrast) return base;
    return base.copyWith(
      textTheme: base.textTheme.apply(
        bodyColor: isDark ? Colors.white : Colors.black,
        displayColor: isDark ? Colors.white : Colors.black,
      ),
    );
  }

  static TextTheme _textTheme(Brightness brightness) {
    final color = brightness == Brightness.dark ? Colors.white : const Color(0xFF0F2220);
    return TextTheme(
      displayMedium: TextStyle(fontSize: 38, fontWeight: FontWeight.w800, color: color),
      headlineLarge: TextStyle(fontSize: 30, fontWeight: FontWeight.w800, color: color),
      headlineMedium: TextStyle(fontSize: 24, fontWeight: FontWeight.w700, color: color),
      titleLarge: TextStyle(fontSize: 20, fontWeight: FontWeight.w700, color: color),
      titleMedium: TextStyle(fontSize: 17, fontWeight: FontWeight.w700, color: color),
      bodyLarge: TextStyle(fontSize: 17, height: 1.45, color: color),
      bodyMedium: TextStyle(fontSize: 15, height: 1.4, color: color),
      labelLarge: TextStyle(fontSize: 16, fontWeight: FontWeight.w700, color: color),
    );
  }
}
