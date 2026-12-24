import React, { Children } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { CARD_SHADOW, RADIUS, SPACING } from '../constants/theme';

export default function StatusBanner({ tone = 'info', title, children }) {
  const { colors, typography, a11y } = useApp();
  const palette = {
    info: { bg: colors.infoBg, fg: colors.info, icon: 'information' },
    success: { bg: colors.successBg, fg: colors.success, icon: 'check-circle' },
    warning: { bg: colors.warningBg, fg: colors.warning, icon: 'alert' },
    error: { bg: colors.dangerBg, fg: colors.danger, icon: 'alert-circle' },
  };
  const t = palette[tone] || palette.info;
  const isPlainText = Children.toArray(children).every(
  (child) => typeof child === 'string' || typeof child === 'number'
);
  return (
    <View
      accessible
      accessibilityRole={tone === 'error' || tone === 'warning' ? 'alert' : 'text'}
      {...(tone === 'error' || tone === 'warning' ? {} : a11y.liveRegionProps)}
      style={[styles.box, { backgroundColor: t.bg, borderColor: t.fg }]}
    >
      <MaterialCommunityIcons name={t.icon} size={24} color={t.fg} style={styles.icon} />
      <View style={styles.body}>
        {title ? <Text style={[typography.label, { color: t.fg }]}>{title}</Text> : null}
        {isPlainText ? (
          <Text style={[typography.body, { color: t.fg }]}>{children}</Text>
        ) : (
          children
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    flexDirection: 'row',
    borderWidth: 2,
    borderRadius: RADIUS,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    ...CARD_SHADOW,
  },
  icon: { marginRight: SPACING.sm },
  body: { flex: 1 },
});
