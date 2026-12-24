import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { MIN_TOUCH_TARGET, RADIUS, SPACING } from '../constants/theme';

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
    primary: { bg: colors.primary, fg: colors.white, border: colors.primaryDark },
    secondary: { bg: colors.surfaceAlt, fg: colors.text, border: colors.border },
    success: { bg: colors.success, fg: colors.white, border: colors.success },
    danger: { bg: colors.danger, fg: colors.white, border: colors.danger },
    warning: { bg: colors.warning, fg: colors.white, border: colors.warning },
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
