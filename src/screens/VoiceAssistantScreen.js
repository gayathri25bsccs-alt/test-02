import React, { useEffect } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import AccessibleButton from '../components/AccessibleButton';
import StatusBanner from '../components/StatusBanner';
import ScreenHero from '../components/ScreenHero';
import { useApp } from '../context/AppContext';
import { useItemFocus } from '../hooks/useItemFocus';
import { ALL_COMMAND_EXAMPLES, parseVoiceCommand } from '../services/voiceCommandParser';
import { CARD_SHADOW, RADIUS, SPACING } from '../constants/theme';

export default function VoiceAssistantScreen() {
  const {
    colors, typography, a11y, listening, lastTranscript, lastCommand, statusMessage,
    startListening, stopListening, handleCommand, announce, nav, prefs,
    announceRemainingList, announceWhereAmI, repeatInstruction,
    stopNavigation, pauseNavigation, resumeNavigation, goBack, navigate,
    findNearestAisle, announceNearestItem, announceCompletionSummary,
    sortListByLayout,
  } = useApp();
  const itemFocus = useItemFocus();

  useEffect(() => {
    announce('Voice assistant. Tap the large microphone button and speak a command, or use one of the command buttons below.', { interrupt: true });
  }, [announce]);

  const manualActions = [
    { label: 'Start Shopping', icon: 'cart-arrow-right', onPress: () => { navigate('ShoppingList'); announceRemainingList(); } },
    { label: 'Read My List', icon: 'account-voice', onPress: announceRemainingList },
    { label: 'Next Item', icon: 'skip-next', onPress: itemFocus.next },
    { label: 'Previous Item', icon: 'skip-previous', onPress: itemFocus.previous },
    { label: 'Repeat Item Name', icon: 'repeat', onPress: itemFocus.repeat },
    { label: 'Sort List by Store Layout', icon: 'sort', onPress: sortListByLayout },
    { label: 'Read Shopping Summary', icon: 'chart-box', onPress: announceCompletionSummary },
    { label: 'Find the Nearest Aisle', icon: 'crosshairs', onPress: findNearestAisle },
    { label: 'Announce Closest Item', icon: 'map-marker-distance', onPress: announceNearestItem },
    { label: 'Where Am I?', icon: 'map-marker-question', onPress: announceWhereAmI },
    { label: 'Repeat Instructions', icon: 'repeat', disabled: prefs.repeatInstructions === false, onPress: repeatInstruction },
    { label: 'Start Navigation', icon: 'navigation', onPress: () => handleCommand({ intent: 'START_NAVIGATION', raw: 'Start navigation' }) },
    { label: 'Pause Navigation', icon: 'pause-circle', onPress: pauseNavigation },
    { label: 'Resume Navigation', icon: 'play-circle', onPress: resumeNavigation },
    { label: 'Stop Navigation', icon: 'stop-circle', onPress: stopNavigation },
    { label: 'Open Accessibility Settings', icon: 'cog', onPress: () => navigate('Settings') },
    { label: 'Open Shopping History', icon: 'history', onPress: () => navigate('History') },
    { label: 'Open Store Layout', icon: 'map-outline', onPress: () => navigate('StoreLayout') },
    { label: 'Go Back', icon: 'arrow-left', onPress: goBack },
  ];

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <ScreenHero
        title="Voice Assistant"
        subtitle="Speak a command or use the large microphone and manual buttons."
        icon="account-voice"
      />

      <StatusBanner tone={listening ? 'success' : prefs.voiceAssistance ? 'info' : 'warning'} title={listening ? 'Listening now' : prefs.voiceAssistance ? 'Voice assistant ready' : 'Voice assistance is turned off'}>
        {listening ? 'Speak one of the commands below.' : prefs.voiceAssistance ? 'Tap the microphone to speak, or press any command button.' : 'Enable Voice Assistance in Accessibility Settings to use speech.'}
      </StatusBanner>

      <AccessibleButton
        label={listening ? 'Listening... Tap to Stop' : 'Tap to Speak'}
        icon={listening ? 'microphone' : 'microphone-outline'}
        variant={listening ? 'warning' : 'primary'}
        accessibilityHint={prefs.voiceAssistance === false ? 'Voice Assistance is turned off in Accessibility Settings' : 'Starts speech recognition for ShopSense voice commands'}
        onPress={() => (listening ? stopListening() : startListening())}
        style={styles.mic}
      />

      <View style={[styles.panel, { backgroundColor: colors.surface, borderColor: colors.border }]} {...a11y.liveRegionProps}>
        <Text style={[typography.label, { color: colors.text }]}>Last heard</Text>
        <Text style={[typography.body, { color: colors.text, marginTop: 6 }]}>
          {lastTranscript ? `"${lastTranscript}"` : 'Nothing heard yet.'}
        </Text>
        {lastCommand ? (
          <Text style={[typography.caption, { color: colors.primary, marginTop: 6 }]}>
            Command: {lastCommand.intent.replace(/_/g, ' ')}
          </Text>
        ) : null}
        {statusMessage ? (
          <Text style={[typography.caption, { color: colors.textMuted, marginTop: 6 }]}>{statusMessage}</Text>
        ) : null}
        {nav.error ? <Text style={[typography.label, { color: colors.danger, marginTop: 6 }]}>{nav.error}</Text> : null}
      </View>

      <Text style={[typography.heading, { color: colors.text, marginBottom: SPACING.sm }]}>Manual Controls</Text>
      <View>
        {manualActions.map((action) => (
          <AccessibleButton
            key={action.label}
            label={action.label}
            icon={action.icon}
            variant="secondary"
            compact
            disabled={action.disabled}
            onPress={action.onPress}
          />
        ))}
      </View>

      <Text style={[typography.heading, { color: colors.text, marginVertical: SPACING.sm }]}>Try a Voice Command</Text>
      {ALL_COMMAND_EXAMPLES.map((example) => (
        <AccessibleButton
          key={example}
          label={example}
          icon="comment-text"
          variant="outline"
          compact
          hint={`Run the spoken command: ${example}`}
          onPress={() => handleCommand(parseVoiceCommand(example))}
        />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, padding: SPACING.md },
  mic: { minHeight: 96, marginVertical: SPACING.md },
  panel: { borderRadius: RADIUS, borderWidth: 2, padding: SPACING.md, marginBottom: SPACING.md, ...CARD_SHADOW },
  grid: { marginBottom: SPACING.md },
});
