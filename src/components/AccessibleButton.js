import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { CARD_SHADOW, MIN_TOUCH_TARGET, RADIUS, SPACING, contrastText } from '../constants/theme';

/**
 * Large, high-contrast accessible button.
 * Minimum height 64dp, clear label, optional hint for TalkBack, haptic feedback.
 */
export default function AccessibleButton({
  label,
  onPress,
  icon,
  variant = 'primary',
  disabled = false,
  hint,
  accessibilityLabel,
  compact = false,
  testID,
  style,
  textStyle,
}) {
  const { colors, typography, vibrate } = useApp();

  const palette = {
    primary: { bg: colors.primary, fg: contrastText(colors.primary, colors.white, colors.background), border: colors.primaryDark },
    accent: { bg: colors.accent, fg: contrastText(colors.accent, colors.white, colors.background), border: colors.accentDark },
    secondary: { bg: colors.surfaceAlt, fg: colors.text, border: colors.border },
    success: { bg: colors.success, fg: contrastText(colors.success, colors.white, colors.background), border: colors.success },
    danger: { bg: colors.danger, fg: contrastText(colors.danger, colors.white, colors.background), border: colors.danger },
    warning: { bg: colors.warning, fg: contrastText(colors.warning, colors.white, colors.background), border: colors.warning },
    outline: { bg: colors.background, fg: colors.text, border: colors.primary },
  };
  const tone = palette[variant] || palette.primary;

  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      accessibilityLabel={accessibilityLabel || label || 'Button'}
      accessibilityHint={hint}
      onPress={() => {
        if (disabled) return;
        vibrate('selection');
        onPress?.();
      }}
      style={({ pressed }) => [
        styles.base,
        {
          minHeight: compact ? MIN_TOUCH_TARGET : 72,
          backgroundColor: disabled ? colors.surfaceAlt : tone.bg,
          borderColor: disabled ? colors.border : tone.border,
          opacity: pressed && !disabled ? 0.85 : 1,
        },
        style,
      ]}
    >
      <View style={styles.content}>
        {icon ? (
          <MaterialCommunityIcons
            name={icon}
            size={compact ? 26 : 30}
            color={disabled ? colors.textMuted : tone.fg}
            style={styles.icon}
          />
        ) : null}
        <Text
          style={[
            compact ? typography.smallButton : typography.button,
            { color: disabled ? colors.textMuted : tone.fg, flexShrink: 1 },
            textStyle,
          ]}
        >
          {label}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderWidth: 2,
    borderRadius: RADIUS,
    justifyContent: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    marginBottom: SPACING.md,
    ...CARD_SHADOW,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  icon: {
    minWidth: 32,
    textAlign: 'center',
  },
});
