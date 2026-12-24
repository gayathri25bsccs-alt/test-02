import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import AccessibleButton from '../components/AccessibleButton';
import StatusBanner from '../components/StatusBanner';
import ScreenHero from '../components/ScreenHero';
import { useApp } from '../context/AppContext';
import { CARD_SHADOW, RADIUS, SPACING } from '../constants/theme';

export default function PickupConfirmationScreen({ route }) {
  const {
    colors, typography, items, remainingItems, completedItems, pendingPickupItem,
    confirmPickup, announce, announceRemainingList, focusItemByDelta, navigate,
    startListening, stopListening, listening,
  } = useApp();

  const target =
    remainingItems.find((i) => i.id === route?.params?.itemId || i.id === pendingPickupItem?.id) ||
    remainingItems[0] ||
    null;
  const [armedForId, setArmedForId] = useState(null);
  const armed = !!target && armedForId === target.id;

  useEffect(() => {
    if (target) {
      announce(
        `Pickup confirmation for ${target.name}, quantity ${target.quantity}. ` +
        `Say "Confirm ${target.name} picked up", or press "I Have This Item" to confirm. ` +
        'Nothing is marked collected until you explicitly confirm.',
        { interrupt: true }
      );
    } else {
      announce('No remaining items to confirm.', { interrupt: true });
    }
  }, [target, announce]);

  const progress = items.length ? Math.round((completedItems.length / items.length) * 100) : 0;

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <ScreenHero
        title="Pickup Confirmation"
        subtitle={`Progress: ${completedItems.length} of ${items.length} collected (${progress}%)`}
        icon="hand-okay"
      />

      {!target ? (
        <StatusBanner tone="success" title="Shopping complete">
          All items on your list have been confirmed as collected.
        </StatusBanner>
      ) : (
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.primary, borderWidth: 4 }]} accessible>
          <Text style={[typography.display, { color: colors.text }]}>{target.name}</Text>
          <Text style={[typography.body, { color: colors.textMuted, marginTop: SPACING.xs }]}>
            Quantity: {target.quantity}
            {target.aisle_number ? ` | Aisle ${target.aisle_number}, Shelf ${target.shelf_number}` : ''}
          </Text>

          {!armed ? (
            <AccessibleButton
              label={`I Have ${target.name}`}
              icon="hand-okay"
              variant="primary"
              hint="First step: press this if you are holding the item"
              onPress={() => {
                setArmedForId(target.id);
                announce(`Are you sure you have ${target.name}? Press Confirm Pickup to mark it collected.`, { interrupt: true });
              }}
              style={styles.topSpacing}
            />
          ) : (
            <View>
              <StatusBanner tone="warning" title="Confirm collection">
                Press Confirm Pickup only if {target.name} is in your basket.
              </StatusBanner>
              <AccessibleButton
                label={`Confirm ${target.name} Picked Up`}
                icon="check-decagram"
                variant="success"
                onPress={() => confirmPickup(target.id, 'manual')}
              />
              <AccessibleButton
                label="No, I Do Not Have It"
                icon="close"
                variant="secondary"
                onPress={() => {
                  setArmedForId(null);
                  announce('Pickup not confirmed.', { interrupt: true });
                }}
              />
            </View>
          )}

          <AccessibleButton
            label={listening ? 'Listening... Tap to Stop' : 'Confirm by Voice'}
            icon="microphone"
            variant="secondary"
            hint={`Say: Confirm ${target.name} picked up`}
            onPress={() => (listening ? stopListening() : startListening([target.name, `confirm ${target.name} picked up`]))}
          />
          <Text style={[typography.caption, { color: colors.textMuted }]}>
            Voice phrase: &ldquo;Confirm {target.name} picked up&rdquo;
          </Text>
        </View>
      )}

      <AccessibleButton label="Hear Remaining Items" icon="account-voice" variant="secondary" onPress={announceRemainingList} />
      <AccessibleButton
        label="Next Uncollected Item"
        icon="skip-next"
        variant="secondary"
        onPress={() => focusItemByDelta(1)}
      />
      <AccessibleButton label="Back to Shopping List" icon="format-list-checks" variant="outline" onPress={() => navigate('ShoppingList')} />

      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[typography.heading, { color: colors.text, marginBottom: SPACING.sm }]}>Remaining ({remainingItems.length})</Text>
        {remainingItems.map((item) => (
          <Text key={item.id} style={[typography.body, { color: colors.text, marginBottom: SPACING.xs }]}>
            - {item.name} (x{item.quantity})
          </Text>
        ))}
        <Text style={[typography.heading, { color: colors.success, marginTop: SPACING.md }]}>Collected ({completedItems.length})</Text>
        {completedItems.map((item) => (
          <Text key={item.id} style={[typography.body, { color: colors.success, marginBottom: SPACING.xs }]}>
            [x] {item.name}
          </Text>
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, padding: SPACING.md },
  card: { borderRadius: RADIUS, borderWidth: 2, padding: SPACING.md, marginVertical: SPACING.md, ...CARD_SHADOW },
  topSpacing: { marginTop: SPACING.md },
});
