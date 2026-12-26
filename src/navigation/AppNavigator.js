import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Slot } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useApp } from '../context/AppContext';
import ModeBanner from '../components/ModeBanner';
import VoiceCommandBar from '../components/VoiceCommandBar';
import AccessibleButton from '../components/AccessibleButton';
import AuthScreen from '../screens/AuthScreen';

const TABS = [
  { name: 'Home', label: 'Home', icon: 'home' },
  { name: 'ShoppingList', label: 'My List', icon: 'format-list-checks' },
  { name: 'VoiceAssistant', label: 'Voice', icon: 'microphone' },
  { name: 'StoreSelection', label: 'Stores', icon: 'store' },
  { name: 'Settings', label: 'Settings', icon: 'cog' },
];

/** Global shell: persistent mode banner, screen area, voice bar and bottom tabs. */
export default function ShopSenseShell() {
  const {
    booting, bootError, retryBoot, authenticated, route, navigate,
    colors, typography, prefs, vibrate, offline,
  } = useApp();

  if (booting) {
    return (
      <SafeAreaView style={[styles.center, { backgroundColor: colors.background }]} edges={['top', 'left', 'right']}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={[typography.heading, { color: colors.text, marginTop: SPACING }]}>Loading ShopSense...</Text>
      </SafeAreaView>
    );
  }

  if (bootError) {
    return (
      <SafeAreaView style={[styles.center, { backgroundColor: colors.background, padding: 24 }]} edges={['top', 'bottom', 'left', 'right']}>
        <Text style={[typography.title, { color: colors.danger }]}>Unable to start ShopSense</Text>
        <Text style={[typography.body, { color: colors.text, marginVertical: 16 }]}>{bootError}</Text>
        <AccessibleButton label="Retry" icon="refresh" onPress={retryBoot} />
      </SafeAreaView>
    );
  }

  // Lock the entire app behind local login; no other screen renders before a valid PIN.
  if (!authenticated) {
    return (
      <SafeAreaView style={[styles.root, { backgroundColor: colors.background }]} edges={['top', 'left', 'right']}>
        <StatusBar style={prefs.highContrast || prefs.darkMode ? 'light' : 'dark'} />
        <AuthScreen />
      </SafeAreaView>
    );
  }

  const showChrome = route.name !== 'Welcome' && route.name !== 'Onboarding';

  return (
    <SafeAreaView style={[styles.root, { backgroundColor: colors.background }]} edges={['top', 'left', 'right']}>
      <StatusBar style={prefs.highContrast || prefs.darkMode ? 'light' : 'dark'} />
      {showChrome ? (
        <>
          <ModeBanner />
          {offline ? (
            <View
              accessible
              accessibilityRole="alert"
              accessibilityLabel="Offline. Shopping lists and saved store layouts still work. Voice recognition may need a network connection."
              style={[styles.offlineBanner, { backgroundColor: colors.warningBg, borderColor: colors.warning }]}
            >
              <MaterialCommunityIcons name="wifi-off" size={24} color={colors.warning} />
              <Text style={[typography.caption, { color: colors.warning, flex: 1, marginLeft: SPACING.sm }]}>
                OFFLINE - Lists and saved maps still work; voice recognition may need a connection.
              </Text>
            </View>
          ) : null}
        </>
      ) : null}
      <View style={styles.scroll}>
        <Slot />
      </View>
      {showChrome ? <VoiceCommandBar /> : null}
      {showChrome ? (
        <View style={[styles.tabBar, { backgroundColor: colors.surface, borderTopColor: colors.border }]}>
          {TABS.map((tab) => {
            const active = route.name === tab.name;
            return (
              <Pressable
                key={tab.name}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                accessibilityLabel={tab.label}
                onPress={() => {
                  vibrate('selection');
                  navigate(tab.name);
                }}
                style={({ pressed }) => [
                  styles.tab,
                  {
                    borderTopColor: active ? colors.primary : 'transparent',
                    backgroundColor: active ? colors.primaryLight : colors.surface,
                    opacity: pressed ? 0.8 : 1,
                  },
                ]}
              >
                <MaterialCommunityIcons
                  name={tab.icon}
                  size={27}
                  color={active ? colors.primary : colors.text}
                />
                <Text
                  style={[
                    typography.caption,
                    { color: active ? colors.primary : colors.text, fontWeight: active ? '800' : '600', marginTop: 2, textAlign: 'center' },
                  ]}
                >
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}
    </SafeAreaView>
  );
}

const SPACING = 12;
const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: SPACING },
  tabBar: { flexDirection: 'row', borderTopWidth: 2 },
  tab: { flex: 1, minHeight: 78, alignItems: 'center', justifyContent: 'center', borderTopWidth: 4, paddingVertical: 6 },
  offlineBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 2,
    borderRadius: 12,
    padding: 8,
    marginHorizontal: SPACING,
    marginTop: SPACING / 2,
  },
});
