import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { CARD_SHADOW, RADIUS, SPACING } from '../constants/theme';

/** Persistent, unmistakable banner whenever positioning is simulated or unavailable. */
export default function ModeBanner() {
  const { prefs, position, colors, typography } = useApp();
  const isDemo = prefs.positioningMode === 'demo';
  const isUnavailable = position && !position.available;

  if (!isDemo && !isUnavailable) return null;

  const tone = isUnavailable
    ? { bg: colors.dangerBg, fg: colors.danger, icon: 'alert-circle', text: 'POSITIONING UNAVAILABLE - No directions are given until a real position is available.' }
    : { bg: colors.warningBg, fg: colors.warning, icon: 'flask', text: 'DEMO MODE - Simulated position for practice only. This is NOT real indoor navigation.' };

  return (
    <View
      accessible
      accessibilityRole="alert"
      accessibilityLabel={tone.text}
      style={[styles.banner, { backgroundColor: tone.bg, borderColor: tone.fg }]}
    >
      <MaterialCommunityIcons name={tone.icon} size={26} color={tone.fg} />
      <Text style={[typography.label, { color: tone.fg, flex: 1, marginLeft: SPACING.sm }]}>{tone.text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 2,
    borderRadius: RADIUS,
    padding: SPACING.sm,
    marginHorizontal: SPACING.md,
    marginTop: SPACING.sm,
    ...CARD_SHADOW,
  },
});
