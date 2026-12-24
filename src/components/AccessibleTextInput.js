import React from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { useApp } from '../context/AppContext';
import { CARD_SHADOW, RADIUS, SPACING } from '../constants/theme';

export default function AccessibleTextInput({
  label,
  value,
  onChangeText,
  placeholder,
  onSubmitEditing,
  keyboardType = 'default',
  secureTextEntry = false,
  multiline = false,
  hint,
}) {
  const { colors, typography } = useApp();
  return (
    <View style={styles.wrapper}>
      <Text style={[typography.label, { color: colors.text, marginBottom: SPACING.xs }]}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        accessibilityHint={hint}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.textMuted}
        onSubmitEditing={onSubmitEditing}
        returnKeyType="done"
        keyboardType={keyboardType}
        secureTextEntry={secureTextEntry}
        multiline={multiline}
        style={[
          typography.body,
          styles.input,
          {
            color: colors.text,
            backgroundColor: colors.surface,
            borderColor: colors.border,
            minHeight: 62,
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { marginBottom: SPACING.md },
  input: {
    borderWidth: 2,
    borderRadius: RADIUS,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    ...CARD_SHADOW,
  },
});
