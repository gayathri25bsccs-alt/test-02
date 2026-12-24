import React, { useEffect } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import AccessibleButton from '../components/AccessibleButton';
import StatusBanner from '../components/StatusBanner';
import ScreenHero from '../components/ScreenHero';
import { useApp } from '../context/AppContext';
import { ALL_COMMAND_EXAMPLES, parseVoiceCommand } from '../services/voiceCommandParser';
import { CARD_SHADOW, RADIUS, SPACING } from '../constants/theme';

export default function HelpScreen() {
  const { colors, typography, announce, handleCommand, navigate, screenReaderActive } = useApp();

  useEffect(() => {
    announce('Help and Support. Here you can try every voice command, review development build, offline and positioning hardware requirements, and check error guidance.', { interrupt: true });
  }, [announce]);

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <ScreenHero title="Help and Support" icon="help-circle" />

      <StatusBanner tone="info" title="What ShopSense does">
        ShopSense uses saved store maps and your spoken commands. It never reads product labels, does not use OCR, and never invents distances or directions.
      </StatusBanner>

      <Text style={[typography.heading, { color: colors.text, marginBottom: SPACING.sm }]}>Voice Commands (tap any to try)</Text>
      {ALL_COMMAND_EXAMPLES.map((example) => (
        <AccessibleButton
          key={example}
          label={example}
          icon="comment-text"
          variant="outline"
          compact
          onPress={() => handleCommand(parseVoiceCommand(example))}
        />
      ))}

      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[typography.heading, { color: colors.text }]}>Voice Input Requires a Development Build</Text>
        <Text style={[typography.body, { color: colors.text, marginTop: SPACING.sm }]}>
          expo-speech-recognition is a native module and is not included in Expo Go. To speak commands, install ShopSense as an Expo development build (npx expo run:android or a development build from Expo Build/EAS). If the native module is missing, ShopSense does not crash, announces that spoken input is unavailable, and every function stays available through the on-screen buttons.
        </Text>
        <Text style={[typography.body, { color: colors.text, marginTop: SPACING.sm }]}>
          Offline: the device speech recognizer normally needs an internet connection. It works offline only when an English on-device speech model is installed on the phone. Otherwise ShopSense announces that voice recognition is unavailable offline and keeps all manual controls usable. Shopping lists, saved layouts, directions and beeps work offline.
        </Text>
      </View>

      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[typography.heading, { color: colors.text }]}>TalkBack and App Speech</Text>
        <Text style={[typography.body, { color: colors.text, marginTop: SPACING.sm }]}>
          Every control has a TalkBack label. When TalkBack is on and app voice assistance is on, ShopSense disables duplicate live-region announcements so TalkBack and app speech do not repeat the same status at once; button labels and critical safety alert banners remain labelled for TalkBack.
        </Text>
        <Text style={[typography.body, { color: colors.text, marginTop: SPACING.xs }]}>
          TalkBack status: {screenReaderActive ? 'On' : 'Off'}. Android does not provide an API to detect when TalkBack is actively speaking, so brief overlap is still possible if both speak at the same moment; use the Accessibility Settings toggles to choose your preferred speech channel.
        </Text>
      </View>

      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[typography.heading, { color: colors.text }]}>Real Indoor Positioning Integration</Text>
        <Text style={[typography.body, { color: colors.text, marginTop: SPACING.sm }]}>
          Turn-by-turn real navigation and distance beeps require:
        </Text>
        <Text style={[typography.body, { color: colors.text, marginTop: SPACING.xs }]}>
          1. At least 3 BLE beacons per store installed at surveyed (x, y) coordinates, with their IDs and calibrated transmit power registered in the app. Fewer than 3 beacons cannot produce a position.
        </Text>
        <Text style={[typography.body, { color: colors.text, marginTop: SPACING.xs }]}>
          2. Native BLE scanner code in an Expo development build (not Expo Go) that registers RSSI readings with registerBleScanner in src/services/positioningService.js.
        </Text>
        <Text style={[typography.body, { color: colors.text, marginTop: SPACING.xs }]}>
          ShopSense does not detect obstacles (such as people, spilled items, temporary displays, stairs or blocked aisles) and does not read product labels. Use a white cane or guide dog and check the aisle yourself.
        </Text>
        <Text style={[typography.body, { color: colors.text, marginTop: SPACING.xs }]}>
          Without the beacon hardware and scanner code, positioning is reported unavailable and all directions are blocked. ShopSense never fakes a position or random distance. Demo Mode is clearly labelled on every main screen and lets you practice with shopper-selected mapped waypoints and exact coordinate distances.
        </Text>
      </View>

      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[typography.heading, { color: colors.text }]}>Troubleshooting</Text>
        <Text style={[typography.body, { color: colors.text, marginTop: SPACING.sm }]}>
          Microphone denied: open Android Settings, then Apps, then ShopSense, then Permissions, and allow Microphone.
        </Text>
        <Text style={[typography.body, { color: colors.text, marginTop: SPACING.xs }]}>
          Voice commands require a development build with expo-speech-recognition, the device speech service, microphone permission and usually a network connection (or an installed offline English speech model). Every voice action has an on-screen button.
        </Text>
        <Text style={[typography.body, { color: colors.text, marginTop: SPACING.xs }]}>
          Positioning unavailable: switch to Demo Mode for practice, or check beacon hardware and permissions. ShopSense will never guess your location.
        </Text>
        <Text style={[typography.body, { color: colors.text, marginTop: SPACING.xs }]}>
          Unmapped product: only products in the saved store inventory have locations. Update the store layout in Saved Store Layouts.
        </Text>
      </View>

      <AccessibleButton label="Voice Assistant" icon="microphone" variant="primary" onPress={() => navigate('VoiceAssistant')} />
      <AccessibleButton label="Shopping History" icon="history" variant="secondary" onPress={() => navigate('History')} />
      <AccessibleButton label="Accessibility Settings" icon="cog" variant="secondary" onPress={() => navigate('Settings')} />
      <AccessibleButton label="Indoor Navigation" icon="map-marker-path" variant="secondary" onPress={() => navigate('Navigation')} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, padding: SPACING.md },
  card: { borderRadius: RADIUS, borderWidth: 2, padding: SPACING.md, marginVertical: SPACING.md, ...CARD_SHADOW },
});
