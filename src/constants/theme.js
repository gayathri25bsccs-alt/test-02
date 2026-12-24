// Avoid importing react-native here so pure theme helpers can run in Node tests.
let platformOS = 'android';
try {
  platformOS = require('react-native').Platform.OS;
} catch {
  platformOS = 'android';
}

/**
 * ShopSense design system.
 * Built for high contrast, large touch targets and low-vision readability.
 */
export const COLORS = {
  // Standard accessible palette: deep blue primary, warm orange accent,
  // soft off-white background, strong WCAG AA/AAA contrast throughout.
  primary: '#0A3D7A',
  primaryDark: '#062A56',
  primaryLight: '#E6EFF9',
  accent: '#B44700',
  accentDark: '#8A3500',
  accentLight: '#FFF1E4',
  background: '#F8F6F1',
  surface: '#FFFFFF',
  surfaceAlt: '#E8EEF6',
  text: '#0B1623',
  textMuted: '#3C4D60',
  border: '#8EA5C0',
  success: '#0B6B3A',
  successBg: '#E2F5EA',
  warning: '#8A4B00',
  warningBg: '#FFF2DC',
  danger: '#A8201A',
  dangerBg: '#FDE8E7',
  info: '#0A3D7A',
  infoBg: '#E6EFF9',
  black: '#000000',
  white: '#FFFFFF',
  focus: '#FFBF00',
};

export const HIGH_CONTRAST_COLORS = {
  ...COLORS,
  primary: '#0000EE',
  primaryDark: '#0000AA',
  primaryLight: '#FFFF00',
  accent: '#FFFF00',
  accentDark: '#FFFF00',
  accentLight: '#222200',
  background: '#000000',
  surface: '#000000',
  surfaceAlt: '#111111',
  text: '#FFFFFF',
  textMuted: '#F2F2F2',
  border: '#FFFFFF',
  success: '#00FF66',
  successBg: '#003311',
  warning: '#FFFF00',
  warningBg: '#332900',
  danger: '#FF5555',
  dangerBg: '#440000',
  info: '#FFFF00',
  infoBg: '#222200',
  focus: '#FFFF00',
};

export const DARK_COLORS = {
  ...COLORS,
  primary: '#66B2FF',
  primaryDark: '#3385D6',
  primaryLight: '#102B47',
  accent: '#FFB066',
  accentDark: '#E08A3C',
  accentLight: '#3A230F',
  background: '#0B1623',
  surface: '#152436',
  surfaceAlt: '#1E334B',
  text: '#FFFFFF',
  textMuted: '#D7E2EE',
  border: '#7E9AB8',
  success: '#4ADE80',
  successBg: '#0D3320',
  warning: '#FBBF24',
  warningBg: '#3A2A08',
  danger: '#FF7B72',
  dangerBg: '#3E1412',
  info: '#66B2FF',
  infoBg: '#102B47',
};

export const getColors = (highContrast, darkMode = false) =>
  highContrast ? HIGH_CONTRAST_COLORS : darkMode ? DARK_COLORS : COLORS;

export const FONT = {
  family: platformOS === 'ios' ? 'System' : 'sans-serif',
  familyBold: platformOS === 'ios' ? 'System' : 'sans-serif-bold',
};

export const getTypography = (largeText) => {
  const scale = largeText ? 1.3 : 1;
  return {
    display: { fontSize: Math.round(32 * scale), fontWeight: '800', lineHeight: Math.round(40 * scale) },
    title: { fontSize: Math.round(26 * scale), fontWeight: '800', lineHeight: Math.round(34 * scale) },
    heading: { fontSize: Math.round(21 * scale), fontWeight: '700', lineHeight: Math.round(28 * scale) },
    body: { fontSize: Math.round(18 * scale), fontWeight: '500', lineHeight: Math.round(26 * scale) },
    label: { fontSize: Math.round(16 * scale), fontWeight: '700', lineHeight: Math.round(22 * scale) },
    caption: { fontSize: Math.round(14 * scale), fontWeight: '500', lineHeight: Math.round(20 * scale) },
    button: { fontSize: Math.round(20 * scale), fontWeight: '800', lineHeight: Math.round(26 * scale) },
    smallButton: { fontSize: Math.round(17 * scale), fontWeight: '700', lineHeight: Math.round(23 * scale) },
  };
};

export const SPACING = {
  xs: 6,
  sm: 10,
  md: 16,
  lg: 22,
  xl: 30,
};

/** Minimum accessible touch target (Android Materialguideline: 48dp; we use 60dp+). */
export const MIN_TOUCH_TARGET = 60;
export const RADIUS = 18;
export const RADIUS_LG = 24;

/** Choose the higher-contrast foreground for a solid color (light vs dark text). */
export function contrastText(background, light = '#FFFFFF', dark = '#0B1623') {
  const luminance = (value) => {
    const channels = String(value).replace('#', '').match(/../g).map((part) => {
      const channel = parseInt(part, 16) / 255;
      return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
  };
  const bg = luminance(background);
  return (bg + 0.05) / (luminance(dark) + 0.05) > 1.05 / (bg + 0.05) ? dark : light;
}

/** Soft elevation for cards; also renders as a subtle box-shadow on web. */
export const CARD_SHADOW = {
  shadowColor: '#0A2540',
  shadowOffset: { width: 0, height: 4 },
  shadowOpacity: 0.12,
  shadowRadius: 10,
  elevation: 4,
};

/** Distinct high-contrast tile colours for the Home dashboard grid. */
export const TILE_COLORS = [
  '#0A3D7A', // deep blue
  '#00695C', // teal
  '#5B2C8F', // violet
  '#B44700', // warm orange
  '#8E2458', // berry
  '#075985', // ocean blue
  '#0B6B3A', // forest green
];

export const DARK_TILE_COLORS = [
  '#66B2FF', '#4DD0C7', '#C792EA', '#FFB066', '#F48FB1', '#7DC4F5', '#4ADE80',
];

export const HIGH_CONTRAST_TILE_COLORS = [
  '#FFFF00', '#00FFFF', '#FF80FF', '#FFB066', '#00FF66', '#66B2FF', '#FF5555',
];

export const getTileColors = (highContrast, darkMode = false) =>
  highContrast ? HIGH_CONTRAST_TILE_COLORS : darkMode ? DARK_TILE_COLORS : TILE_COLORS;

export const makeStyles = (colors, typography) => ({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  container: {
    flex: 1,
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.md,
    paddingBottom: SPACING.xl,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: RADIUS,
    borderWidth: 2,
    borderColor: colors.border,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
