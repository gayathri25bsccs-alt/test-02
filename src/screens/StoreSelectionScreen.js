import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import AccessibleButton from '../components/AccessibleButton';
import AccessibleTextInput from '../components/AccessibleTextInput';
import StatusBanner from '../components/StatusBanner';
import { useApp } from '../context/AppContext';
import { useVoiceToggle } from '../hooks/useVoiceToggle';
import { checkLocationPermission } from '../services/positioningService';
import { RADIUS, SPACING } from '../constants/theme';

export default function StoreSelectionScreen() {
  const {
    colors, typography, stores, storeVisits, activeStore, selectStore, createStore,
    navigate, announce,
  } = useApp();
  const voice = useVoiceToggle(stores.map((s) => s.name));
  const [permissionInfo, setPermissionInfo] = useState(null);
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    announce('Find a store. Choose a supermarket from the list, or say Select store FreshMart Central. You can also add a new store.', { interrupt: true });
  }, [announce]);

  const visitsFor = (storeId) => storeVisits.find((v) => v.storeId === storeId)?.visits || 0;

  const handleAddStore = async () => {
    if (!name.trim()) {
      setError('Enter a store name first.');
      announce('Enter a store name first.', { interrupt: true });
      return;
    }
    try {
      setError('');
      await createStore({ name, address, description });
      setName('');
      setAddress('');
      setDescription('');
      setShowAdd(false);
    } catch (e) {
      setError(e.message);
      announce(e.message, { interrupt: true });
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={[typography.title, { color: colors.text }]}>Find a Store</Text>
      <Text style={[typography.body, { color: colors.textMuted, marginTop: 4, marginBottom: SPACING.md }]}>
        Each supermarket has its own saved aisle, shelf, checkout and landmark map.
      </Text>

      {activeStore ? (
        <StatusBanner tone="info" title="Preferred store">
          {activeStore.name} - {activeStore.address}
        </StatusBanner>
      ) : null}
      {permissionInfo ? (
        <StatusBanner tone={permissionInfo.ok ? 'success' : 'error'} title="Location Permission Check">
          {permissionInfo.ok ? 'Location permission is granted. Indoor positioning still requires mapped beacons or Demo Mode.' : permissionInfo.message}
        </StatusBanner>
      ) : null}
      {error ? <StatusBanner tone="error">{error}</StatusBanner> : null}

      <AccessibleButton
        label={voice.listening ? 'Listening... Tap to Stop' : 'Select Store by Voice'}
        icon="microphone"
        variant="success"
        hint="Say: Select store FreshMart Central"
        onPress={voice.toggle}
      />

      <AccessibleButton
        label={showAdd ? 'Hide Add New Store' : 'Add New Store'}
        icon="store-plus"
        variant="primary"
        hint="Create a new store with a standard five-aisle accessible layout"
        onPress={() => setShowAdd((s) => !s)}
      />
      {showAdd ? (
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[typography.heading, { color: colors.text }]}>New Store Details</Text>
          <AccessibleTextInput label="Store name" value={name} onChangeText={setName} placeholder="e.g. Northside Market" />
          <AccessibleTextInput label="Address" value={address} onChangeText={setAddress} placeholder="e.g. 20 High Street" />
          <AccessibleTextInput label="Description" value={description} onChangeText={setDescription} placeholder="Optional description" />
          <Text style={[typography.caption, { color: colors.textMuted, marginBottom: SPACING.sm }]}>
            A five-aisle layout is created automatically with dairy, fruits, vegetables, grocery, personal care, entrances, exits, checkouts and landmarks. You can edit it in Saved Store Layouts.
          </Text>
          <AccessibleButton label="Save and Select New Store" icon="content-save" variant="success" onPress={handleAddStore} />
        </View>
      ) : null}

      {stores.map((store) => {
        const active = activeStore?.id === store.id;
        const visits = visitsFor(store.id);
        return (
          <View
            key={store.id}
            style={[
              styles.card,
              {
                backgroundColor: colors.surface,
                borderColor: active ? colors.primary : colors.border,
                borderWidth: active ? 4 : 2,
              },
            ]}
            accessible
            accessibilityLabel={`${store.name}, ${store.address}, ${store.aisle_count} aisles, ${store.shelf_count} shelves, ${store.product_count} mapped products${active ? ', preferred store' : ''}${visits ? `, visited ${visits} times` : ''}`}
          >
            <Text style={[typography.heading, { color: colors.text }]}>{store.name}</Text>
            <Text style={[typography.body, { color: colors.textMuted, marginTop: 4 }]}>{store.address}</Text>
            <Text style={[typography.label, { color: colors.primary, marginTop: SPACING.xs }]}>
              {store.aisle_count} aisles | {store.shelf_count} shelves | {store.product_count} mapped products
            </Text>
            {active || visits > 0 ? (
              <Text style={[typography.caption, { color: colors.success, marginTop: SPACING.xs }]}>
                {active ? 'Preferred store' : ''}{active && visits > 0 ? ' | ' : ''}{visits > 0 ? `Visited ${visits} ${visits === 1 ? 'time' : 'times'}` : ''}
              </Text>
            ) : null}
            <Text style={[typography.caption, { color: colors.textMuted, marginTop: SPACING.xs }]}>{store.description}</Text>
            <AccessibleButton
              label={active ? `${store.name} - Selected` : `Select ${store.name}`}
              icon={active ? 'check-circle' : 'store'}
              variant={active ? 'success' : 'primary'}
              onPress={() => selectStore(store.id)}
            />
            <AccessibleButton
              label={`View ${store.name} Layout`}
              icon="map-outline"
              variant="secondary"
              compact
              onPress={() => navigate('StoreLayout', { storeId: store.id })}
            />
          </View>
        );
      })}

      <AccessibleButton label="Check Location Permission" icon="crosshairs-question" variant="outline" onPress={async () => {
        const result = await checkLocationPermission();
        setPermissionInfo(result);
        announce(result.ok ? 'Location permission is granted.' : result.message, { interrupt: true });
      }} />
      <AccessibleButton label="Open Indoor Navigation" icon="map-marker-path" variant="secondary" onPress={() => navigate('Navigation')} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, padding: SPACING.md },
  card: { borderRadius: RADIUS, padding: SPACING.md, marginBottom: SPACING.md, borderWidth: 2 },
});
