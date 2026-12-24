import React from 'react';
import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import AccessibleButton from '../components/AccessibleButton';
import { useApp } from '../context/AppContext';
import { useScreenAnnouncement } from '../hooks/useScreenAnnouncement';
import { CARD_SHADOW, RADIUS, RADIUS_LG, SPACING, contrastText } from '../constants/theme';

export const WELCOME_MESSAGE =
  'Welcome to ShopSense, your accessible in-store navigation assistant. ' +
  'ShopSense helps you build spoken shopping lists, find aisles and shelves using saved store maps, remember store layouts across visits, and confirm items as you pick them up. ' +
  'It never reads product labels. Tap Get Started to continue.';

export default function WelcomeScreen() {
  const { colors, typography, navigate, finishOnboarding, prefs } = useApp();
  const { repeat } = useScreenAnnouncement(WELCOME_MESSAGE, { delay: 350 });
  const heroFg = contrastText(colors.primary, colors.white, colors.background);

  return (
    <ScrollView contentContainerStyle={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.logoCard, { backgroundColor: colors.primary, borderColor: colors.primaryDark }, CARD_SHADOW]}>
        <View style={[styles.stripe, { backgroundColor: colors.accent }]} />
        <Image source={require('../../assets/icon.png')} style={styles.logo} accessibilityLabel="ShopSense logo" />
        <Text style={[typography.display, { color: heroFg, marginTop: SPACING.md, textAlign: 'center' }]}>ShopSense</Text>
        <Text style={[typography.body, { color: heroFg, marginTop: SPACING.xs, textAlign: 'center' }]}>
          Independent, accessible shopping with spoken guidance.
        </Text>
      </View>

      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }, CARD_SHADOW]}>
        <Feature icon="microphone" color={colors.primary} title="Voice shopping lists" text="Speak items to add them. Hear your remaining items at any time." typography={typography} colors={colors} />
        <Feature icon="map-marker-path" color={colors.success} title="Aisle and shelf directions" text="Find products in saved store layouts with spoken turn-by-turn guidance and distance-based beeps." typography={typography} colors={colors} />
        <Feature icon="hand-okay" color={colors.accent} title="Reliable pickup confirmation" text="Only items you explicitly confirm are marked as collected." typography={typography} colors={colors} />
        <Feature icon="map-outline" color={colors.primary} title="Store layout memory" text="Your saved aisles, shelves, landmarks and accessible pathways stay on this device for every visit." typography={typography} colors={colors} />
      </View>

      <AccessibleButton
        label="Get Started"
        icon="arrow-right"
        hint="Go to onboarding instructions"
        onPress={() => navigate('Onboarding')}
      />
      <AccessibleButton
        label="Repeat Welcome Message"
        icon="account-voice"
        variant="secondary"
        hint="Hear the introduction again"
        onPress={repeat}
      />
      {prefs.onboardingComplete ? (
        <AccessibleButton
          label="Skip to Dashboard"
          icon="home"
          variant="secondary"
          onPress={finishOnboarding}
        />
      ) : null}
      <Text style={[typography.caption, { color: colors.textMuted, textAlign: 'center', marginTop: SPACING.md }]}>
        Designed for blind and low-vision shoppers. No product label reading or OCR.
      </Text>
    </ScrollView>
  );
}

function Feature({ icon, color, title, text, typography, colors }) {
  return (
    <View style={styles.feature}>
      <MaterialCommunityIcons name={icon} size={32} color={color} />
      <View style={styles.featureText}>
        <Text style={[typography.heading, { color: colors.text }]}>{title}</Text>
        <Text style={[typography.body, { color: colors.textMuted }]}>{text}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, justifyContent: 'center', padding: SPACING.lg },
  logoCard: {
    borderRadius: RADIUS_LG,
    borderWidth: 2,
    padding: SPACING.xl,
    alignItems: 'center',
    marginBottom: SPACING.lg,
    overflow: 'hidden',
  },
  stripe: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 8,
  },
  logo: { width: 112, height: 112, borderRadius: 26 },
  card: { borderRadius: RADIUS, borderWidth: 2, padding: SPACING.md, marginBottom: SPACING.lg },
  feature: { flexDirection: 'row', gap: SPACING.md, marginBottom: SPACING.md },
  featureText: { flex: 1 },
});
