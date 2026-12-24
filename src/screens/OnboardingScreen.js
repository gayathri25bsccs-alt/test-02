import React, { useEffect } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import AccessibleButton from '../components/AccessibleButton';
import ScreenHero from '../components/ScreenHero';
import { useApp } from '../context/AppContext';
import { CARD_SHADOW, RADIUS, RADIUS_LG, SPACING } from '../constants/theme';

const STEPS = [
  {
    icon: 'microphone-message',
    title: 'Voice shopping lists',
    body: 'Say "Add milk to my list" or type items manually. Ask "Read my list", "Next item", or "Previous item" to hear what you need. You can also say "Confirm milk picked up" once you have the item in hand.',
  },
  {
    icon: 'map-marker-path',
    title: 'Indoor navigation and distance beeps',
    body: 'Search a product or aisle to hear its exact aisle and shelf from the saved store map. Turn-by-turn spoken directions and beeps that get faster as you get closer guide you along mapped waypoints. Real indoor positioning requires BLE beacons and a native scanner; Demo Mode is clearly labelled practice only and never pretends to be real navigation.',
  },
  {
    icon: 'check-decagram',
    title: 'Pickup confirmation',
    body: 'Nothing is marked collected automatically. You must explicitly confirm each item with a spoken phrase such as "Confirm milk picked up" or the large Confirm button. ShopSense then announces how many items remain.',
  },
  {
    icon: 'map-outline',
    title: 'Store layout memory',
    body: 'Saved store layouts remember entrances, aisles, shelves, checkouts, landmarks and step-free accessible pathways. Your preferred and frequently visited stores, plus unfinished shopping lists, are restored every time you open ShopSense.',
  },
];

export default function OnboardingScreen() {
  const { colors, typography, announce, finishOnboarding, goBack } = useApp();
  const [step, setStep] = React.useState(0);
  const current = STEPS[step];
  const instruction = `${current.title}. ${current.body}`;

  useEffect(() => {
    announce(instruction, { interrupt: true });
  }, [step, instruction, announce]);

  return (
    <ScrollView contentContainerStyle={[styles.container, { backgroundColor: colors.background }]}>
      <ScreenHero title="Getting Started" icon="school" />

      <View style={[styles.progressRow, { backgroundColor: colors.surface, borderColor: colors.border }, CARD_SHADOW]} accessible accessibilityLabel={`Step ${step + 1} of ${STEPS.length}`}>
        <Text style={[typography.label, { color: colors.text }]}>Step {step + 1} of {STEPS.length}</Text>
        <View style={styles.dots}>
          {STEPS.map((_, i) => (
            <View
              key={i}
              style={[
                styles.dot,
                { backgroundColor: i === step ? colors.accent : colors.border },
              ]}
            />
          ))}
        </View>
      </View>

      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }, CARD_SHADOW]}>
        <View style={[styles.iconBadge, { backgroundColor: colors.accentLight, borderColor: colors.accent }]}>
          <MaterialCommunityIcons name={current.icon} size={56} color={colors.accent} />
        </View>
        <Text style={[typography.display, { color: colors.text, marginTop: SPACING.md }]}>{current.title}</Text>
        <Text style={[typography.body, { color: colors.textMuted, marginTop: SPACING.md }]}>{current.body}</Text>
      </View>

      {step < STEPS.length - 1 ? (
        <AccessibleButton label="Continue" icon="arrow-right" onPress={() => setStep((s) => s + 1)} />
      ) : (
        <AccessibleButton label="Start Shopping" icon="check" variant="success" onPress={finishOnboarding} />
      )}

      <AccessibleButton
        label="Repeat Instructions"
        icon="account-voice"
        variant="secondary"
        hint="Hear this onboarding step again"
        onPress={() => announce(instruction, { interrupt: true })}
      />

      <View style={styles.secondaryRow}>
        <AccessibleButton label="Skip" icon="skip-next" variant="secondary" compact onPress={finishOnboarding} style={styles.half} />
        <AccessibleButton label="Back" icon="arrow-left" variant="secondary" compact onPress={() => (step > 0 ? setStep((s) => s - 1) : goBack())} style={styles.half} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, justifyContent: 'center', padding: SPACING.lg },
  progressRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    borderRadius: RADIUS, borderWidth: 2, padding: SPACING.md, marginBottom: SPACING.lg,
  },
  dots: { flexDirection: 'row', gap: SPACING.xs },
  dot: { width: 16, height: 16, borderRadius: 8 },
  card: { borderRadius: RADIUS_LG, borderWidth: 2, padding: SPACING.xl, marginBottom: SPACING.lg },
  iconBadge: { alignSelf: 'flex-start', borderRadius: RADIUS, borderWidth: 2, padding: SPACING.md },
  secondaryRow: { flexDirection: 'row', gap: SPACING.md },
  half: { flex: 1 },
});
