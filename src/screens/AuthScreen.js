import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import { useApp } from '../context/AppContext';
import AccessibleButton from '../components/AccessibleButton';
import AccessibleTextInput from '../components/AccessibleTextInput';
import ModeBanner from '../components/ModeBanner';
import ScreenHero from '../components/ScreenHero';
import StatusBanner from '../components/StatusBanner';
import { CARD_SHADOW, MIN_TOUCH_TARGET, RADIUS, SPACING, contrastText } from '../constants/theme';
import { PIN_LENGTH } from '../utils/pinHash';

const KEYS = [
  { key: '1', label: 'Digit 1' },
  { key: '2', label: 'Digit 2' },
  { key: '3', label: 'Digit 3' },
  { key: '4', label: 'Digit 4' },
  { key: '5', label: 'Digit 5' },
  { key: '6', label: 'Digit 6' },
  { key: '7', label: 'Digit 7' },
  { key: '8', label: 'Digit 8' },
  { key: '9', label: 'Digit 9' },
  { key: 'clear', label: 'Clear PIN' },
  { key: '0', label: 'Digit 0' },
  { key: 'delete', label: 'Delete last digit' },
];

/**
 * Local account creation / PIN login.
 * PIN digits are shown only as filled/unfilled dots; TalkBack reads the number of
 * digits entered, never the digits themselves, and app speech never speaks a PIN.
 */
export default function AuthScreen() {
  const {
    colors, typography, a11y, vibrate, account, announce,
    createAccount, loginWithPin, forgotPin,
  } = useApp();
  const isCreate = !account;
  const [name, setName] = useState('');
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [showForgot, setShowForgot] = useState(false);

  useEffect(() => {
    if (showForgot) {
      announce(
        'Warning. Resetting your PIN erases all shopping lists, history, saved layouts, preferences and your local account on this device. This cannot be undone.',
        { interrupt: true }
      );
    } else if (isCreate) {
      announce(
        'Create your account. Enter your name and choose a 4-digit PIN using the number keypad. Your PIN is stored only as a salted hash and is never spoken aloud.',
        { interrupt: true }
      );
    } else {
      announce(
        'Log in to ShopSense. Enter your 4-digit PIN using the number keypad. Your PIN is never spoken aloud.',
        { interrupt: true }
      );
    }
  }, [isCreate, showForgot, announce]);

  const pressKey = (key) => {
    if (busy || showForgot) return;
    vibrate('selection');
    setError('');
    if (key === 'clear') {
      setPin('');
    } else if (key === 'delete') {
      setPin((prev) => prev.slice(0, -1));
    } else {
      setPin((prev) => (prev.length < PIN_LENGTH ? prev + key : prev));
    }
  };

  const submit = async () => {
    if (busy || showForgot) return;
    if (isCreate && !name.trim()) {
      const msg = 'Enter your name first.';
      setError(msg);
      announce(msg, { interrupt: true });
      return;
    }
    if (pin.length !== PIN_LENGTH) {
      const msg = `Enter all ${PIN_LENGTH} digits of your PIN.`;
      setError(msg);
      announce(msg, { interrupt: true });
      return;
    }
    setBusy(true);
    try {
      if (isCreate) {
        await createAccount({ name, pin });
      } else {
        const ok = await loginWithPin(pin);
        if (!ok) setError('Incorrect PIN. Please try again.');
      }
    } catch (e) {
      const msg = e?.message || 'Could not save your PIN. Please try again.';
      setError(msg);
      announce(msg, { interrupt: true });
    } finally {
      setBusy(false);
      setPin('');
    }
  };

  const confirmForgot = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await forgotPin();
      setShowForgot(false);
      setName('');
      setPin('');
      setError('');
    } catch (e) {
      const msg = e?.message || 'Could not reset app data. Please try again.';
      setError(msg);
      announce(msg, { interrupt: true });
    } finally {
      setBusy(false);
    }
  };

  const digitFg = contrastText(colors.primary, colors.white, colors.background);

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <ModeBanner />
      <ScreenHero
        title={isCreate ? 'Create Your Account' : 'Welcome Back'}
        subtitle={isCreate
          ? 'A local account keeps your shopping data on this device. Works offline.'
          : `Sign in as ${account?.name || 'shopper'} to continue.`}
        icon={isCreate ? 'account-plus' : 'lock'}
      />

      {showForgot ? (
        <View style={[styles.card, { backgroundColor: colors.dangerBg, borderColor: colors.danger, borderWidth: 3 }]}>
          <Text style={[typography.title, { color: colors.danger }]}>Reset PIN & Erase App Data</Text>
          <Text style={[typography.body, { color: colors.text, marginTop: SPACING.sm }]}>
            Warning: This permanently deletes your PIN, name, shopping lists, history, added stores, saved layout edits and all accessibility settings, then restores the built-in defaults. This cannot be undone.
          </Text>
          <AccessibleButton
            label="Yes, Erase Data and Reset PIN"
            icon="alert"
            variant="danger"
            disabled={busy}
            hint="Permanently erases all local app data and your PIN"
            onPress={confirmForgot}
            style={styles.topSpacing}
          />
          <AccessibleButton
            label="Cancel Reset"
            icon="close"
            variant="secondary"
            disabled={busy}
            onPress={() => {
              setShowForgot(false);
              announce('PIN reset cancelled.', { interrupt: true });
            }}
          />
        </View>
      ) : (
        <>
          {isCreate ? (
            <AccessibleTextInput
              label="Your Name"
              value={name}
              onChangeText={setName}
              placeholder="e.g. Alex"
              hint="Used in spoken greetings. Stored on this device only."
            />
          ) : null}

          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[typography.heading, { color: colors.text }]}>
              {isCreate ? 'Choose a 4-Digit PIN' : 'Enter Your 4-Digit PIN'}
            </Text>
            <Text style={[typography.caption, { color: colors.textMuted, marginTop: SPACING.xs }]}>
              Use the number keypad below. Your PIN is stored only as a salted hash and is never spoken aloud.
            </Text>
            <View
              accessible
              accessibilityRole="text"
              accessibilityLabel={`${pin.length} of ${PIN_LENGTH} PIN digits entered`}
              accessibilityLiveRegion={a11y.suppressDuplicateLiveRegions ? 'none' : 'polite'}
              pointerEvents="none"
              style={styles.dotsRow}
            >
              {Array.from({ length: PIN_LENGTH }, (_, index) => (
                <View
                  key={index}
                  style={[
                    styles.dot,
                    {
                      borderColor: colors.primary,
                      backgroundColor: index < pin.length ? colors.primary : colors.background,
                    },
                  ]}
                />
              ))}
            </View>
          </View>

          {error ? <StatusBanner tone="error" title="PIN Error">{error}</StatusBanner> : null}

          <View style={styles.keypad}>
            {KEYS.map(({ key, label }) => {
              const isDigit = /\d/.test(key);
              const bg = isDigit ? colors.primary : colors.surfaceAlt;
              const fg = isDigit ? digitFg : colors.text;
              const iconName = key === 'delete' ? 'backspace' : key === 'clear' ? 'close' : null;
              return (
                <Pressable
                  key={key}
                  accessibilityRole="button"
                  accessibilityLabel={label}
                  accessibilityState={{ disabled: busy }}
                  onPress={() => pressKey(key)}
                  style={({ pressed }) => [
                    styles.key,
                    {
                      backgroundColor: bg,
                      borderColor: isDigit ? colors.primaryDark : colors.border,
                      opacity: pressed && !busy ? 0.85 : 1,
                    },
                  ]}
                >
                  {iconName ? (
                    <MaterialCommunityIcons name={iconName} size={30} color={fg} />
                  ) : (
                    <Text style={[typography.title, { color: fg }]}>{key}</Text>
                  )}
                </Pressable>
              );
            })}
          </View>

          <AccessibleButton
            label={isCreate ? 'Create Account' : 'Unlock ShopSense'}
            icon={isCreate ? 'account-check' : 'lock-open'}
            variant="success"
            disabled={busy || pin.length !== PIN_LENGTH}
            hint={isCreate ? 'Saves your name and a salted hash of your PIN' : 'Checks your PIN and opens the app'}
            onPress={submit}
          />

          {!isCreate ? (
            <AccessibleButton
              label="Forgot PIN?"
              icon="help-circle"
              variant="outline"
              hint="Shows a warning before erasing all local app data"
              onPress={() => setShowForgot(true)}
            />
          ) : null}
        </>
      )}

      <StatusBanner tone="info" title="Privacy & Offline">
        All accounts, lists, layouts and history stay on this device. No internet connection or cloud account is required.
      </StatusBanner>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, padding: SPACING.md, paddingBottom: SPACING.xl },
  card: { borderRadius: RADIUS, borderWidth: 2, padding: SPACING.md, marginBottom: SPACING.md, ...CARD_SHADOW },
  dotsRow: { flexDirection: 'row', justifyContent: 'center', gap: SPACING.md, marginTop: SPACING.md },
  dot: { width: 22, height: 22, borderRadius: 11, borderWidth: 3 },
  keypad: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm, marginBottom: SPACING.md },
  key: {
    flexBasis: '30%',
    flexGrow: 1,
    minHeight: Math.max(MIN_TOUCH_TARGET, 72),
    borderWidth: 2,
    borderRadius: RADIUS,
    alignItems: 'center',
    justifyContent: 'center',
    ...CARD_SHADOW,
  },
  topSpacing: { marginTop: SPACING.md },
});
