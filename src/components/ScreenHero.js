import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { CARD_SHADOW, RADIUS, RADIUS_LG, SPACING, contrastText } from '../constants/theme';

/** Shared deep-blue header used on every screen for a consistent look. */
export default function ScreenHero({ title, subtitle, icon }) {
  const { colors, typography } = useApp();
  const heroFg = contrastText(colors.primary, colors.white, colors.background);
  const accentFg = contrastText(colors.accent, colors.white, colors.background);

  return (
    <View
      accessible
      style={[styles.hero, { backgroundColor: colors.primary, borderColor: colors.primaryDark }, CARD_SHADOW]}
    >
      <View style={[styles.stripe, { backgroundColor: colors.accent }]} />
      {icon ? (
        <View style={[styles.iconBadge, { backgroundColor: colors.accent, borderColor: colors.accentDark }]}>
          <MaterialCommunityIcons name={icon} size={30} color={accentFg} />
        </View>
      ) : null}
      <Text style={[typography.title, { color: heroFg }]}>{title}</Text>
      {subtitle ? <Text style={[typography.body, { color: heroFg, marginTop: SPACING.xs }]}>{subtitle}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  hero: {
    borderRadius: RADIUS_LG,
    borderWidth: 2,
    padding: SPACING.lg,
    marginBottom: SPACING.md,
    overflow: 'hidden',
  },
  stripe: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 8,
  },
  iconBadge: {
    alignSelf: 'flex-start',
    borderRadius: RADIUS,
    borderWidth: 2,
    padding: SPACING.sm,
    marginBottom: SPACING.sm,
  },
});
