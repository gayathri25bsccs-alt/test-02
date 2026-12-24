import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import AccessibleButton from './AccessibleButton';
import { useApp } from '../context/AppContext';
import { SPACING } from '../constants/theme';

export default function VoiceCommandBar() {
  const { listening, lastTranscript, startListening, stopListening, colors, typography, prefs, a11y } = useApp();
  if (!prefs.voiceAssistance) return null;

  return (
    <View style={[styles.wrap, { borderTopColor: colors.border, backgroundColor: colors.surface }]}>
      {lastTranscript ? (
        <View {...a11y.liveRegionProps} style={styles.transcript}>
          <Text style={[typography.caption, { color: colors.textMuted }]}>Heard: </Text>
          <Text style={[typography.label, { color: colors.text }]}>&ldquo;{lastTranscript}&rdquo;</Text>
        </View>
      ) : null}
      <AccessibleButton
        label={listening ? 'Listening... Tap to stop' : 'Tap to speak a command'}
        icon={listening ? 'microphone' : 'microphone-outline'}
        variant={listening ? 'warning' : 'primary'}
        compact
        accessibilityHint="Speaks a voice command such as add milk to my list or where is rice"
        onPress={() => (listening ? stopListening() : startListening())}
        style={styles.button}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    borderTopWidth: 2,
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.sm,
    paddingBottom: SPACING.sm,
  },
  transcript: { marginBottom: SPACING.xs },
  button: { marginBottom: 0 },
});
