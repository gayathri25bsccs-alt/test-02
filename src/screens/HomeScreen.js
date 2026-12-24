import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import AccessibleButton from '../components/AccessibleButton';
import StatusBanner from '../components/StatusBanner';
import { useApp } from '../context/AppContext';
import { useScreenAnnouncement } from '../hooks/useScreenAnnouncement';
import { useVoiceToggle } from '../hooks/useVoiceToggle';
import { RADIUS, SPACING } from '../constants/theme';

export default function HomeScreen() {
  const {
    colors, typography, activeStore, remainingItems, completedItems, prefs,
    navigate, announce,
  } = useApp();
  const voice = useVoiceToggle();

  useScreenAnnouncement(
    `Home dashboard. ${activeStore ? `Preferred store: ${activeStore.name}.` : 'No store selected.'} ` +
    `${remainingItems.length} items remaining on your shopping list. ` +
    `Choose Start Shopping, My Shopping List, Find a Store, Saved Store Layouts, Voice Assistant, Shopping History, Accessibility Settings, or Help and Support.`,
    { delay: 300 }
  );

  const tiles = [
    { label: 'Start Shopping', icon: 'cart-arrow-right', hint: 'Open the shopping list and begin collecting items', onPress: () => { navigate('ShoppingList'); announce(`Starting shopping. ${remainingItems.length} items remaining.`, { interrupt: true }); }, variant: 'primary' },
    { label: 'My Shopping List', icon: 'format-list-checks', hint: 'View, add, edit and hear your shopping list', onPress: () => navigate('ShoppingList'), variant: 'primary' },
    { label: 'Find a Store', icon: 'store-search', hint: 'Choose a supermarket and see its aisles', onPress: () => navigate('StoreSelection'), variant: 'secondary' },
    { label: 'Saved Store Layouts', icon: 'map-outline', hint: 'Browse and update saved aisle and shelf maps', onPress: () => navigate('StoreLayout'), variant: 'secondary' },
    { label: 'Voice Assistant', icon: 'microphone', hint: 'Speak or tap voice commands with manual alternatives', onPress: () => navigate('VoiceAssistant'), variant: 'primary' },
    { label: 'Shopping History', icon: 'history', hint: 'Review completed shopping trips and recent activity', onPress: () => navigate('History'), variant: 'secondary' },
    { label: 'Accessibility Settings', icon: 'cog', hint: 'Adjust voice, speed, volume, dark mode, high contrast, text size and vibration', onPress: () => navigate('Settings'), variant: 'secondary' },
    { label: 'Help and Support', icon: 'help-circle', hint: 'Voice commands, positioning requirements and troubleshooting', onPress: () => navigate('Help'), variant: 'secondary' },
  ];

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={[styles.summary, { backgroundColor: colors.surfaceAlt, borderColor: colors.border }]} accessible>
        <Text style={[typography.heading, { color: colors.text }]}>Welcome to ShopSense</Text>
        <Text style={[typography.body, { color: colors.text, marginTop: 6 }]}>
          {activeStore ? `Store: ${activeStore.name}` : 'No store selected'}
        </Text>
        <Text style={[typography.label, { color: colors.primary, marginTop: 6 }]}>
          {remainingItems.length} remaining | {completedItems.length} collected
        </Text>
      </View>

      {prefs.positioningMode === 'demo' ? (
        <StatusBanner tone="warning" title="Demo Mode is active">
          Simulated position for practice only. Real store navigation needs BLE beacons and a native scanner.
        </StatusBanner>
      ) : null}

      {tiles.map((tile) => (
        <AccessibleButton
          key={tile.label}
          label={tile.label}
          icon={tile.icon}
          variant={tile.variant}
          hint={tile.hint}
          onPress={tile.onPress}
        />
      ))}

      <AccessibleButton
        label={voice.listening ? 'Listening... Tap to stop' : 'Speak a Voice Command'}
        icon="microphone"
        variant="success"
        hint={voice.hint}
        onPress={voice.toggle}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, padding: SPACING.md, paddingBottom: SPACING.xl },
  summary: { borderRadius: RADIUS, borderWidth: 2, padding: SPACING.md, marginBottom: SPACING.md },
});
