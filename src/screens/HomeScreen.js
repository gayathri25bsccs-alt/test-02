import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import AccessibleButton from '../components/AccessibleButton';
import StatusBanner from '../components/StatusBanner';
import { useApp } from '../context/AppContext';
import { useScreenAnnouncement } from '../hooks/useScreenAnnouncement';
import { useVoiceToggle } from '../hooks/useVoiceToggle';
import {
  CARD_SHADOW, RADIUS, RADIUS_LG, SPACING, contrastText, getTileColors,
} from '../constants/theme';

export default function HomeScreen() {
  const {
    colors, typography, activeStore, remainingItems, completedItems, prefs,
    navigate, announce, vibrate,
  } = useApp();
  const voice = useVoiceToggle();
  const largeText = !!prefs.largeText;
  const tileColors = getTileColors(!!prefs.highContrast, !!prefs.darkMode);

  useScreenAnnouncement(
    `Home dashboard. ${activeStore ? `Preferred store: ${activeStore.name}.` : 'No store selected.'} ` +
    `${remainingItems.length} items remaining on your shopping list. ` +
    `Choose Start Shopping, My Shopping List, Find a Store, Saved Store Layouts, Voice Assistant, Shopping History, Accessibility Settings, or Help and Support.`,
    { delay: 300 }
  );

  const tiles = [
    { label: 'Start Shopping', icon: 'cart-arrow-right', hint: 'Open the shopping list and begin collecting items', onPress: () => { navigate('ShoppingList'); announce(`Starting shopping. ${remainingItems.length} items remaining.`, { interrupt: true }); } },
    { label: 'My Shopping List', icon: 'format-list-checks', hint: 'View, add, edit and hear your shopping list', onPress: () => navigate('ShoppingList') },
    { label: 'Find a Store', icon: 'store-search', hint: 'Choose a supermarket and see its aisles', onPress: () => navigate('StoreSelection') },
    { label: 'Saved Store Layouts', icon: 'map-outline', hint: 'Browse and update saved aisle and shelf maps', onPress: () => navigate('StoreLayout') },
    { label: 'Voice Assistant', icon: 'microphone', hint: 'Speak or tap voice commands with manual alternatives', onPress: () => navigate('VoiceAssistant') },
    { label: 'Shopping History', icon: 'history', hint: 'Review completed shopping trips and recent activity', onPress: () => navigate('History') },
    { label: 'Accessibility Settings', icon: 'cog', hint: 'Adjust voice, speed, volume, dark mode, high contrast, text size and vibration', onPress: () => navigate('Settings') },
    { label: 'Help and Support', icon: 'help-circle', hint: 'Voice commands, positioning requirements and troubleshooting', onPress: () => navigate('Help') },
  ];

  const heroFg = contrastText(colors.primary, colors.white, colors.background);
  const accentFg = contrastText(colors.accent, colors.white, colors.background);
  const successFg = contrastText(colors.success, colors.white, colors.background);
  const gridTiles = tiles.slice(1);

  return (
    <ScrollView contentContainerStyle={[styles.container, { backgroundColor: colors.background }]}>
      <View
        accessible
        style={[styles.hero, { backgroundColor: colors.primary, borderColor: colors.primaryDark }, CARD_SHADOW]}
      >
        <View style={[styles.heroStripe, { backgroundColor: colors.accent }]} />
        <Text style={[typography.title, { color: heroFg }]}>Welcome to ShopSense</Text>
        <Text style={[typography.body, { color: heroFg, marginTop: SPACING.sm }]}>
          {activeStore ? `Store: ${activeStore.name}` : 'No store selected'}
        </Text>
        <View style={styles.summaryRow}>
          <View style={[styles.summaryChip, { backgroundColor: colors.accent, borderColor: colors.accentDark }]}>
            <Text style={[typography.label, { color: accentFg }]}>
              {remainingItems.length} remaining
            </Text>
          </View>
          <View style={[styles.summaryChip, { backgroundColor: colors.success }]}>
            <Text style={[typography.label, { color: successFg }]}>
              {completedItems.length} collected
            </Text>
          </View>
        </View>
        <View accessible={false} pointerEvents="none" style={styles.ribbon}>
          {[colors.accent, tileColors[1], colors.success, tileColors[2]].map((c, i) => (
            <View key={i} style={[styles.ribbonSegment, { backgroundColor: c }]} />
          ))}
        </View>
      </View>

      {prefs.positioningMode === 'demo' ? (
        <StatusBanner tone="warning" title="Demo Mode is active">
          Simulated position for practice only. Real store navigation needs BLE beacons and a native scanner.
        </StatusBanner>
      ) : null}

      <AccessibleButton
        label={tiles[0].label}
        icon={tiles[0].icon}
        variant="accent"
        hint={tiles[0].hint}
        onPress={tiles[0].onPress}
        style={[styles.startButton, CARD_SHADOW]}
      />

      <View style={styles.grid}>
        {gridTiles.map((tile, index) => {
          const fullWidth = largeText || index === gridTiles.length - 1;
          const tileColor = tileColors[index % tileColors.length];
          const iconFg = contrastText(tileColor, colors.white, colors.background);
          return (
            <Pressable
              key={tile.label}
              accessibilityRole="button"
              accessibilityLabel={tile.label}
              accessibilityHint={tile.hint}
              onPress={() => {
                vibrate('selection');
                tile.onPress();
              }}
              style={({ pressed }) => [
                styles.gridCard,
                largeText ? styles.gridCardLarge : styles.gridCardCompact,
                {
                  flexBasis: fullWidth ? '100%' : '47%',
                  backgroundColor: colors.surface,
                  borderColor: tileColor,
                  opacity: pressed ? 0.85 : 1,
                },
                CARD_SHADOW,
              ]}
            >
              <View
                style={[
                  styles.iconBadge,
                  { backgroundColor: tileColor, borderColor: tileColor },
                ]}
              >
                <MaterialCommunityIcons
                  name={tile.icon}
                  size={largeText ? 52 : 46}
                  color={iconFg}
                />
              </View>
              <Text style={[typography.label, { color: colors.text, flexShrink: 1 }]}>
                {tile.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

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
  hero: {
    borderRadius: RADIUS_LG,
    borderWidth: 2,
    padding: SPACING.lg,
    marginBottom: SPACING.md,
    overflow: 'hidden',
  },
  heroStripe: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 8,
  },
  summaryRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
    marginTop: SPACING.md,
  },
  summaryChip: {
    borderRadius: RADIUS,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderWidth: 2,
  },
  ribbon: {
    flexDirection: 'row',
    marginHorizontal: -SPACING.lg,
    marginBottom: -SPACING.lg,
    marginTop: SPACING.md,
    height: 10,
  },
  ribbonSegment: { flex: 1 },
  startButton: {
    minHeight: 96,
    borderRadius: RADIUS_LG,
    marginBottom: SPACING.lg,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.md,
    marginBottom: SPACING.md,
  },
  gridCard: {
    minHeight: 72,
    borderRadius: RADIUS,
    borderWidth: 3,
    padding: SPACING.md,
    justifyContent: 'center',
  },
  gridCardCompact: {
    minHeight: 178,
    gap: SPACING.sm,
  },
  gridCardLarge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  iconBadge: {
    alignSelf: 'flex-start',
    borderRadius: RADIUS,
    borderWidth: 2,
    padding: SPACING.sm + 4,
  },
});
