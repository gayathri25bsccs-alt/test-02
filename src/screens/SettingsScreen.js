import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import AccessibleButton from '../components/AccessibleButton';
import StatusBanner from '../components/StatusBanner';
import ScreenHero from '../components/ScreenHero';
import { useApp } from '../context/AppContext';
import { clearHistory, getHistory } from '../database/repository';
import { CARD_SHADOW, RADIUS, SPACING } from '../constants/theme';

export default function SettingsScreen() {
  const {
    colors, typography, prefs, updatePreference, announce, history, refreshData, navigate, clearAllData,
    account, logout,
  } = useApp();
  const [showHistory, setShowHistory] = useState(false);
  const [localHistory, setLocalHistory] = useState([]);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    announce('Accessibility Settings. Adjust voice assistance, speech speed, volume, silent beeps, beep frequency, dark mode, high contrast, large text, vibration, repeat audio instructions and screen reader support. Changes are saved automatically.', { interrupt: true });
  }, [announce]);

  useEffect(() => {
    if (showHistory) getHistory(80).then(setLocalHistory);
  }, [showHistory, history.length]);

  const toggleRow = (key, label, description) => (
    <View style={[styles.rowCard, styles.toggleCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={styles.rowText}>
        <Text style={[typography.heading, { color: colors.text }]}>{label}</Text>
        <Text style={[typography.caption, { color: colors.textMuted }]}>{description}</Text>
      </View>
      <Switch
        accessibilityLabel={label}
        accessibilityHint={description}
        value={!!prefs[key]}
        onValueChange={async (value) => {
          await updatePreference(key, value);
          announce(`${label} ${value ? 'on' : 'off'}.`, { interrupt: true });
        }}
        trackColor={{ false: colors.border, true: colors.primary }}
        thumbColor={colors.white}
        style={styles.switch}
      />
    </View>
  );

  /** Large accessible +/- steppers replace sliders for reliable TalkBack and touch control. */
  const rangeRow = (key, label, value, min, max, step, format) => {
    const change = async (delta) => {
      const next = Number(Math.min(max, Math.max(min, value + delta)).toFixed(2));
      if (next === value) return;
      await updatePreference(key, next);
      announce(`${label} ${format(next)}.`, { interrupt: true });
    };
    return (
      <View style={[styles.rowCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[typography.heading, { color: colors.text }]}>{label}</Text>
        <Text style={[typography.label, { color: colors.primary, marginTop: 4 }]}>{format(value)}</Text>
        <View style={styles.stepperRow}>
          <AccessibleButton
            label="Decrease"
            icon="minus"
            variant="secondary"
            compact
            disabled={value <= min}
            accessibilityLabel={`Decrease ${label}`}
            onPress={() => change(-step)}
            style={styles.stepper}
          />
          <AccessibleButton
            label="Increase"
            icon="plus"
            variant="secondary"
            compact
            disabled={value >= max}
            accessibilityLabel={`Increase ${label}`}
            onPress={() => change(step)}
            style={styles.stepper}
          />
        </View>
      </View>
    );
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <ScreenHero
        title="Accessibility Settings"
        subtitle="Preferences are saved permanently on this device."
        icon="cog"
      />

      <View style={[styles.rowCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[typography.heading, { color: colors.text }]}>Local Account</Text>
        <Text style={[typography.caption, { color: colors.textMuted, marginTop: 4 }]}>
          Signed in as {account?.name || 'shopper'}. Your PIN is stored only as a salted hash on this device.
        </Text>
        <AccessibleButton
          label="Log Out"
          icon="logout"
          variant="outline"
          hint="Returns to the PIN login screen"
          onPress={logout}
          style={styles.topSpacing}
        />
      </View>

      {toggleRow('voiceAssistance', 'Voice Assistance', 'Turn spoken guidance and announcements on or off. When off, speech recognition is also blocked and all manual buttons remain available.')}
      {toggleRow('darkMode', 'Dark Mode', 'Dark background with bright text for low-light shopping.')}
      {toggleRow('highContrast', 'High-Contrast Mode', 'Black background with bright text and strong borders for low vision.')}
      {toggleRow('largeText', 'Large Text Mode', 'Increase all text sizes across the app by 30 percent.')}
      {toggleRow('vibration', 'Vibration Feedback', 'Haptic feedback on button presses, turns and arrival.')}
      {toggleRow('silentBeeps', 'Silent Beeps', 'Mute approach and alert tones while keeping vibration beep cadence when Vibration Feedback is on.')}
      {toggleRow('repeatInstructions', 'Repeat Audio Instructions', 'Allow repeating the last spoken direction at any time.')}
      {toggleRow('screenReaderSupport', 'Screen-Reader Support', 'TalkBack labels and live announcement regions. Critical warning banners stay labelled even when off.')}

      {rangeRow('speechRate', 'Speech Speed', prefs.speechRate, 0.5, 1.5, 0.05, (v) => `${v.toFixed(2)}x (${v < 0.9 ? 'slower' : v > 1.1 ? 'faster' : 'normal'})`)}
      {rangeRow('volume', 'Speech & Beep Volume', prefs.volume, 0, 1, 0.1, (v) => `${Math.round(v * 100)}%`)}
      {rangeRow('beepRate', 'Beep Frequency', prefs.beepRate ?? 1, 0.5, 1.5, 0.1, (v) => `${v.toFixed(1)}x (${v < 0.9 ? 'slower' : v > 1.1 ? 'faster' : 'normal'})`)}

      <AccessibleButton
        label="Test Voice Announcement"
        icon="account-voice"
        variant="primary"
        onPress={() => announce('ShopSense voice check. Your spoken directions and shopping list announcements are working.', { interrupt: true })}
      />
      <AccessibleButton label="Test Direction Beep" icon="volume-high" variant="secondary" onPress={async () => {
        const { audioBeepService } = await import('../services/audioBeepService');
        await audioBeepService.playApproachBeep(2);
        announce('Direction beep played.', { interrupt: true });
      }} />

      <View style={[styles.rowCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[typography.heading, { color: colors.text }]}>Indoor Positioning Mode</Text>
        <Text style={[typography.caption, { color: colors.textMuted, marginTop: 4 }]}>
          Demo Mode simulates your position using mapped waypoints for practice. Real BLE Beacon mode requires deployed beacons and a native scanner build.
        </Text>
        <AccessibleButton
          label={prefs.positioningMode === 'demo' ? '[x] Demo Mode (Practice)' : 'Switch to Demo Mode'}
          icon="flask"
          variant={prefs.positioningMode === 'demo' ? 'warning' : 'secondary'}
          compact
          onPress={() => updatePreference('positioningMode', 'demo')}
        />
        <AccessibleButton
          label={prefs.positioningMode === 'beacon' ? '[x] Real BLE Beacon Mode' : 'Switch to Real BLE Beacon Mode'}
          icon="bluetooth"
          variant={prefs.positioningMode === 'beacon' ? 'success' : 'secondary'}
          compact
          onPress={() => updatePreference('positioningMode', 'beacon')}
        />
      </View>

      <AccessibleButton
        label="Open Shopping History Screen"
        icon="history"
        variant="primary"
        hint="Review completed trips, pickups and store visits"
        onPress={() => navigate('History')}
      />
      <AccessibleButton
        label={showHistory ? 'Hide Recent Activity' : 'View Recent Activity'}
        icon="format-list-bulleted"
        variant="secondary"
        onPress={() => setShowHistory((s) => !s)}
      />
      {showHistory ? (
        <View style={[styles.rowCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[typography.heading, { color: colors.text }]}>Recent Activity</Text>
          {localHistory.length === 0 ? (
            <Text style={[typography.body, { color: colors.textMuted, marginTop: SPACING.sm }]}>No history yet.</Text>
          ) : (
            localHistory.slice(0, 30).map((entry) => (
              <Text key={entry.id} style={[typography.caption, { color: colors.text, marginTop: SPACING.xs }]}>
                - {entry.event_type.replace(/_/g, ' ')}{entry.item_name ? `: ${entry.item_name}` : ''}
                {entry.details ? ` - ${entry.details}` : ''}
              </Text>
            ))
          )}
          <AccessibleButton
            label="Clear History"
            icon="delete-sweep"
            variant="danger"
            compact
            onPress={async () => {
              await clearHistory();
              setLocalHistory([]);
              await refreshData();
              announce('Shopping history cleared.', { interrupt: true });
            }}
            style={styles.topSpacing}
          />
        </View>
      ) : null}

      <View style={[styles.rowCard, { backgroundColor: colors.dangerBg, borderColor: colors.danger, borderWidth: 3 }]}>
        <Text style={[typography.heading, { color: colors.danger }]}>Clear All Personal Data</Text>
        <Text style={[typography.caption, { color: colors.text, marginTop: 4 }]}>
          Permanently deletes your local account and PIN, all shopping lists, items, history, added stores, layout edits and saved preferences, then restores the three built-in store maps and default settings. You will need to create a new account to continue.
        </Text>
        {confirmReset ? (
          <>
            <AccessibleButton
              label="Yes, Erase All Personal Data"
              icon="alert"
              variant="danger"
              compact
              hint="This cannot be undone"
              onPress={async () => {
                await clearAllData();
                setConfirmReset(false);
                setLocalHistory([]);
              }}
              style={styles.topSpacing}
            />
            <AccessibleButton
              label="Cancel Data Reset"
              icon="close"
              variant="secondary"
              compact
              onPress={() => {
                setConfirmReset(false);
                announce('Data reset cancelled.', { interrupt: true });
              }}
            />
          </>
        ) : (
          <AccessibleButton
            label="Clear All Personal Data"
            icon="delete-forever"
            variant="danger"
            compact
            hint="Asks for a second confirmation before deleting anything"
            onPress={() => {
              setConfirmReset(true);
              announce('Warning. Press Yes, Erase All Personal Data to permanently delete your lists, history, added stores and settings.', { interrupt: true });
            }}
            style={styles.topSpacing}
          />
        )}
      </View>

      <StatusBanner tone="info" title="Data & Privacy">
        All shopping lists, layouts, history and preferences are stored locally in SQLite on this device. No account or cloud upload is required.
      </StatusBanner>
      <AccessibleButton label="Help & Voice Commands" icon="help-circle" variant="outline" onPress={() => navigate('Help')} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, padding: SPACING.md },
  rowCard: { borderRadius: RADIUS, borderWidth: 2, padding: SPACING.md, marginBottom: SPACING.md, ...CARD_SHADOW },
  toggleCard: { flexDirection: 'row', alignItems: 'center' },
  rowText: { flex: 1, paddingRight: SPACING.sm },
  switch: { alignSelf: 'center', transform: [{ scaleX: 1.3 }, { scaleY: 1.3 }] },
  stepperRow: { flexDirection: 'row', gap: SPACING.sm, marginTop: SPACING.sm },
  stepper: { flex: 1, minWidth: 0 },
  topSpacing: { marginTop: SPACING.md },
});
