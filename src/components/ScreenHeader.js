import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useApp } from '../context/AppContext';
import { SPACING } from '../constants/theme';

export default function ScreenHeader({ title, subtitle, showBack = true, rightAction }) {
  const { colors, typography, goBack, canGoBack, vibrate } = useApp();

  return (
    <View style={[styles.wrapper, { borderBottomColor: colors.border }]} accessible={false}>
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
            { backgroundColor: colors.surfaceAlt, borderColor: colors.border, opacity: pressed ? 0.8 : 1 },
          ]}
        >
          <MaterialCommunityIcons name="arrow-left" size={28} color={colors.text} />
        </Pressable>
      ) : null}
      <View style={styles.titles}>
        <Text style={[typography.title, { color: colors.text }]}>{title}</Text>
        {subtitle ? <Text style={[typography.caption, { color: colors.textMuted, marginTop: 4 }]}>{subtitle}</Text> : null}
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
    paddingBottom: SPACING.md,
    marginBottom: SPACING.md,
    borderBottomWidth: 2,
  },
  backButton: {
    width: 58,
    height: 58,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titles: { flex: 1 },
});
