import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { CARD_SHADOW, RADIUS, RADIUS_LG, SPACING, contrastText } from '../constants/theme';

export default function ScreenHeader({ title, subtitle, showBack = true, rightAction }) {
  const { colors, typography, goBack, canGoBack, vibrate } = useApp();
  const heroFg = contrastText(colors.primary, colors.white, colors.background);

  return (
    <View style={[styles.wrapper, { backgroundColor: colors.primary, borderColor: colors.primaryDark }, CARD_SHADOW]} accessible={false}>
      <View style={[styles.stripe, { backgroundColor: colors.accent }]} />
      {showBack && canGoBack ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go back"
          accessibilityHint="Returns to the previous screen"
          onPress={() => {
            vibrate('selection');
            goBack();
          }}
          style={({ pressed }) => [
            styles.backButton,
            { backgroundColor: colors.accent, borderColor: colors.accentDark, opacity: pressed ? 0.8 : 1 },
          ]}
        >
          <MaterialCommunityIcons name="arrow-left" size={28} color={contrastText(colors.accent, colors.white, colors.background)} />
        </Pressable>
      ) : null}
      <View style={styles.titles}>
        <Text style={[typography.title, { color: heroFg }]}>{title}</Text>
        {subtitle ? <Text style={[typography.caption, { color: heroFg, marginTop: 4 }]}>{subtitle}</Text> : null}
      </View>
      {rightAction || null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    borderRadius: RADIUS_LG,
    borderWidth: 2,
    padding: SPACING.md,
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
  backButton: {
    width: 58,
    height: 58,
    borderRadius: RADIUS,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 6,
  },
  titles: { flex: 1 },
});
