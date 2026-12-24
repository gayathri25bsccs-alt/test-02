import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import AccessibleButton from '../components/AccessibleButton';
import StatusBanner from '../components/StatusBanner';
import { useApp } from '../context/AppContext';
import { clearHistory } from '../database/repository';
import { RADIUS, SPACING } from '../constants/theme';

const EVENT_LABELS = {
  item_added: 'Added item',
  item_removed: 'Removed item',
  item_picked_up: 'Picked up item',
  pickup_undone: 'Undid pickup',
  item_prioritised: 'Prioritised item',
  list_created: 'Created list',
  list_sorted: 'Arranged list by store layout',
  store_selected: 'Visited store',
  store_added: 'Added store',
  store_updated: 'Updated store',
  layout_updated: 'Updated store layout',
};

export default function HistoryScreen() {
  const {
    colors, typography, history, items, activeStore, announce,
    announceCompletionSummary, refreshData, navigate, startListening,
    stopListening, listening,
  } = useApp();
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    const summary = `Shopping history. ${history.length} recorded events. ${items.filter((i) => i.completed).length} items collected on your current list.`;
    announce(summary, { interrupt: true });
  }, [announce, history.length, items]);

  const filtered = filter === 'all'
    ? history
    : history.filter((e) =>
        filter === 'pickups' ? e.event_type === 'item_picked_up'
          : filter === 'stores' ? ['store_selected', 'store_added', 'store_updated'].includes(e.event_type)
          : true
      );

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={[typography.title, { color: colors.text }]}>Shopping History</Text>
      <Text style={[typography.body, { color: colors.textMuted, marginTop: 4, marginBottom: SPACING.md }]}>
        {activeStore ? `Current store: ${activeStore.name}` : 'No store selected'} | Saved on this device
      </Text>

      <StatusBanner tone="info" title="Shopping completion summary">
        {`${items.filter((i) => i.completed).length} of ${items.length} items collected on your current list.`}
      </StatusBanner>
      <AccessibleButton label="Read Shopping Summary Aloud" icon="text-to-speech" onPress={announceCompletionSummary} />

      <Text style={[typography.heading, { color: colors.text }]}>Filter Activity</Text>
      {[
        ['all', 'All Activity'],
        ['pickups', 'Picked-Up Items'],
        ['stores', 'Store Visits & Layouts'],
      ].map(([key, label]) => (
        <AccessibleButton
          key={key}
          label={filter === key ? `[x] ${label}` : label}
          icon="filter-variant"
          variant={filter === key ? 'success' : 'secondary'}
          compact
          onPress={() => setFilter(key)}
        />
      ))}

      <AccessibleButton
        label={listening ? 'Listening... Tap to Stop' : 'Voice Command'}
        icon="microphone"
        variant="success"
        hint="Say: read shopping summary, or open accessibility settings"
        onPress={() => (listening ? stopListening() : startListening())}
      />

      <Text style={[typography.heading, { color: colors.text, marginVertical: SPACING.sm }]}>
        Recent Events ({filtered.length})
      </Text>
      {filtered.length === 0 ? (
        <StatusBanner tone="info">No history recorded for this filter yet.</StatusBanner>
      ) : (
        filtered.slice(0, 60).map((entry) => (
          <View
            key={entry.id}
            accessible
            accessibilityLabel={`${EVENT_LABELS[entry.event_type] || entry.event_type}${entry.item_name ? `, ${entry.item_name}` : ''}${entry.details ? `, ${entry.details}` : ''}`}
            style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}
          >
            <Text style={[typography.heading, { color: colors.primary }]}>
              {EVENT_LABELS[entry.event_type] || entry.event_type.replace(/_/g, ' ')}
            </Text>
            {entry.item_name ? (
              <Text style={[typography.body, { color: colors.text, marginTop: SPACING.xs }]}>{entry.item_name}</Text>
            ) : null}
            {entry.details ? (
              <Text style={[typography.caption, { color: colors.textMuted, marginTop: SPACING.xs }]}>{entry.details}</Text>
            ) : null}
            <Text style={[typography.caption, { color: colors.textMuted, marginTop: SPACING.xs }]}>
              {entry.store_name ? `${entry.store_name} | ` : ''}{new Date(entry.created_at).toLocaleString()}
            </Text>
          </View>
        ))
      )}

      <AccessibleButton
        label="Clear Shopping History"
        icon="delete-sweep"
        variant="danger"
        onPress={async () => {
          await clearHistory();
          await refreshData();
          await announce('Shopping history cleared.', { interrupt: true });
        }}
      />
      <AccessibleButton label="Back to Home" icon="home" variant="outline" onPress={() => navigate('Home')} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, padding: SPACING.md },
  card: { borderRadius: RADIUS, borderWidth: 2, padding: SPACING.md, marginBottom: SPACING.sm },
});
