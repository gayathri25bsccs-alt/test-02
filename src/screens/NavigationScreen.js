import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import AccessibleButton from '../components/AccessibleButton';
import StatusBanner from '../components/StatusBanner';
import ScreenHero from '../components/ScreenHero';
import { useApp } from '../context/AppContext';
import { getShelves, getProducts, getStoreMap } from '../database/repository';
import { beepIntervalForDistance, beepZoneForDistance } from '../services/audioBeepService';
import { formatDistance } from '../utils/format';
import { CARD_SHADOW, RADIUS, RADIUS_LG, SPACING, contrastText } from '../constants/theme';

export default function NavigationScreen() {
  const {
    colors, typography, a11y, activeStore, prefs, position, nav, remainingItems,
    startNavigationTo, stopNavigation, pauseNavigation, resumeNavigation, repeatInstruction,
    advanceDemoWaypoint, setDemoNode, announceWhereAmI, findNearestAisle, announce, checkLocationPermission,
    startListening, stopListening, listening, updatePreference, goBack,
  } = useApp();

  const [shelves, setShelves] = useState([]);
  const [products, setProducts] = useState([]);
  const [nodes, setNodes] = useState([]);
  const [landmarks, setLandmarks] = useState([]);
  const [chooserOpen, setChooserOpen] = useState(false);
  const [permissionNote, setPermissionNote] = useState('');

  useEffect(() => {
    if (!activeStore?.id) return;
    Promise.all([getShelves(activeStore.id), getProducts(activeStore.id), getStoreMap(activeStore.id)])
      .then(([sh, p, map]) => {
        setShelves(sh);
        setProducts(p);
        setNodes(map.nodes);
        setLandmarks(map.nodes.filter((n) => ['entrance', 'exit', 'checkout', 'landmark'].includes(n.type)));
      });
  }, [activeStore?.id]);

  useEffect(() => {
    announce(
      'Indoor audio navigation. Choose a destination or an item from your list, then press Start Navigation. ' +
      (prefs.positioningMode === 'demo'
        ? 'Demo Mode is active: simulated position for practice only, not real navigation.'
        : 'Beacon positioning mode: real BLE beacons are required; directions are blocked if position is unavailable.'),
      { interrupt: true }
    );
  }, [announce, prefs.positioningMode]);

  const beepMs = nav.active ? beepIntervalForDistance(nav.distanceMeters, { rate: prefs.beepRate }) : null;
  const zone = beepZoneForDistance(nav.distanceMeters);
  // Visual direction arrow derived from the existing spoken instruction direction.
  const directionIcon =
    nav.instruction?.direction === 'Turn right' ? 'arrow-right-bold'
      : nav.instruction?.direction === 'Turn left' ? 'arrow-left-bold'
        : nav.instruction?.direction === 'Turn around' ? 'arrow-down-bold'
          : 'arrow-up-bold';
  const accentFg = contrastText(colors.accent, colors.white, colors.background);

  const startForItem = async (item) => {
    if (!item.aisle_number) {
      await announce(`${item.name} has no mapped aisle or shelf in this store. Choose a mapped product instead.`, { interrupt: true });
      return;
    }
    const shelf = shelves.find(
      (s) => s.aisle_number === item.aisle_number && s.shelf_number === item.shelf_number
    );
    await startNavigationTo({
      nodeId: shelf?.node_id,
      name: item.name,
      aisleNumber: item.aisle_number,
      shelfNumber: item.shelf_number,
    });
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <ScreenHero
        title="Indoor Navigation"
        subtitle={activeStore ? activeStore.name : 'No store selected'}
        icon="navigation"
      />
      {nav.error ? <StatusBanner tone="error" title="Navigation blocked">{nav.error}</StatusBanner> : null}
      {permissionNote ? <StatusBanner tone="info" title="Location check">{permissionNote}</StatusBanner> : null}

      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[typography.heading, { color: colors.text }]}>Current Position</Text>
        {!position || !position.available ? (
          <Text style={[typography.body, { color: colors.danger, marginTop: 6 }]}>
            Positioning unavailable - no directions will be given.
          </Text>
        ) : (
          <View>
            <Text style={[typography.body, { color: colors.text, marginTop: 6 }]}>
              {position.label}
            </Text>
            <Text style={[typography.caption, { color: colors.textMuted, marginTop: 4 }]}>
              Coordinates: {position.x.toFixed(1)}m east, {position.y.toFixed(1)}m north |
              {' '}{position.mode === 'demo' ? 'SIMULATED (practice only)' : `REAL BLE (${position.beaconCount} beacons)`}
            </Text>
          </View>
        )}
      </View>

      <View style={[styles.card, { backgroundColor: nav.active ? colors.infoBg : colors.surface, borderColor: nav.active ? colors.primary : colors.border, borderWidth: nav.active ? 3 : 2 }]} {...a11y.liveRegionProps}>
        <Text style={[typography.heading, { color: colors.text }]}>
          {nav.target ? `Destination: ${nav.target.label}` : 'No destination selected'}
        </Text>
        {nav.active ? (
          <View style={styles.topSpacing}>
            <View style={[styles.directionBadge, { backgroundColor: colors.accent, borderColor: colors.accentDark }, CARD_SHADOW]}>
              <MaterialCommunityIcons name={directionIcon} size={96} color={accentFg} />
            </View>
            <Text style={[typography.display, { color: colors.text, textAlign: 'center' }]}>
              {nav.instruction?.spoken || 'Calculating direction...'}
            </Text>
            <Text style={[typography.display, { color: colors.accent, marginTop: SPACING.md, textAlign: 'center' }]}>
              Distance to next point: {formatDistance(nav.distanceMeters)}
            </Text>
            <Text style={[typography.body, { color: colors.textMuted, marginTop: 4 }]}>
              Route remaining: {formatDistance(nav.remainingMeters)} | Beep cadence: {beepMs ? `every ${beepMs} ms (${zone})` : 'stopped'}
              {prefs.silentBeeps ? ' | Silent beeps (vibration only)' : ''}
            </Text>
          </View>
        ) : nav.paused ? (
          <Text style={[typography.heading, { color: colors.warning, marginTop: SPACING.sm }]}>
            Navigation paused. Press Resume Navigation to continue.
          </Text>
        ) : nav.arrived ? (
          <Text style={[typography.heading, { color: colors.success, marginTop: SPACING.sm }]}>
            Destination reached.
          </Text>
        ) : (
          <Text style={[typography.body, { color: colors.textMuted, marginTop: SPACING.sm }]}>
            Press Start Navigation after choosing a destination below.
          </Text>
        )}
      </View>

      <AccessibleButton
        label={nav.active ? 'Stop Navigation' : 'Start Navigation'}
        icon={nav.active ? 'stop-circle' : 'navigation'}
        variant={nav.active ? 'danger' : 'primary'}
        hint={nav.active ? 'Stops spoken directions and distance beeps' : 'Begins turn-by-turn spoken guidance to the selected destination'}
        onPress={() => (nav.active ? stopNavigation() : (nav.target ? startNavigationTo(nav.target) : announce('Choose a destination first.', { interrupt: true })))}
      />
      {nav.active ? (
        <AccessibleButton
          label="Pause Navigation"
          icon="pause-circle"
          variant="warning"
          hint="Pauses spoken directions and beeps while keeping your destination"
          onPress={pauseNavigation}
        />
      ) : null}
      <AccessibleButton
        label="Resume Navigation"
        icon="play-circle"
        variant="secondary"
        hint="Resumes guidance to the selected destination from your current position"
        onPress={resumeNavigation}
      />
      <AccessibleButton
        label="Repeat Direction"
        icon="repeat"
        variant="secondary"
        disabled={prefs.repeatInstructions === false}
        hint={prefs.repeatInstructions === false ? 'Enable Repeat Audio Instructions in Accessibility Settings' : 'Repeats the current spoken direction'}
        onPress={repeatInstruction}
      />
      <AccessibleButton label="Find the Nearest Aisle" icon="crosshairs" variant="secondary" onPress={findNearestAisle} />
      <AccessibleButton label="Where Am I?" icon="map-marker-question" variant="secondary" onPress={announceWhereAmI} />
      <AccessibleButton
        label={listening ? 'Listening... Tap to Stop' : 'Voice Navigation Commands'}
        icon="microphone"
        variant="success"
        hint="Say: start navigation, pause navigation, resume navigation, stop navigation, repeat direction, where am I, or go back"
        onPress={() => (listening ? stopListening() : startListening(['start navigation', 'pause navigation', 'resume navigation', 'stop navigation', 'repeat direction', 'where am I', 'go back']))}
      />
      <AccessibleButton label="Go Back" icon="arrow-left" variant="outline" onPress={goBack} />

      <AccessibleButton
        label={chooserOpen ? 'Hide Destination Chooser' : 'Choose a Destination'}
        icon="format-list-bulleted"
        variant="secondary"
        onPress={() => setChooserOpen((o) => !o)}
      />
      {chooserOpen ? (
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[typography.heading, { color: colors.text }]}>From My Shopping List</Text>
          {remainingItems.filter((i) => i.aisle_number).map((item) => (
            <AccessibleButton
              key={item.id}
              label={`${item.name} - Aisle ${item.aisle_number}, Shelf ${item.shelf_number}`}
              icon="cart"
              variant="outline"
              compact
              onPress={() => startForItem(item)}
            />
          ))}
          <Text style={[typography.heading, { color: colors.text, marginTop: SPACING.md }]}>By Shelf</Text>
          {shelves.map((shelf) => {
            const atShelf = products.filter((p) => p.aisle_number === shelf.aisle_number && p.shelf_number === shelf.shelf_number);
            const name = atShelf.length ? atShelf[0].name : shelf.label;
            return (
              <AccessibleButton
                key={shelf.id}
                label={`${name} - Aisle ${shelf.aisle_number}, Shelf ${shelf.shelf_number}`}
                icon="map-marker"
                variant="outline"
                compact
                onPress={() => startNavigationTo({ nodeId: shelf.node_id, name, aisleNumber: shelf.aisle_number, shelfNumber: shelf.shelf_number })}
              />
            );
          })}
          <Text style={[typography.heading, { color: colors.text, marginTop: SPACING.md }]}>Exits, Checkouts & Landmarks</Text>
          {landmarks.map((node) => (
            <AccessibleButton
              key={node.id}
              label={`${node.label}${node.accessible ? ' (step-free)' : ''}`}
              icon="map-marker"
              variant="outline"
              compact
              onPress={() => startNavigationTo({ nodeId: node.id, label: node.label, name: node.label })}
            />
          ))}
        </View>
      ) : null}

      {/* Positioning mode & demo controls */}
      <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[typography.heading, { color: colors.text }]}>Positioning Mode</Text>
        <AccessibleButton
          label={prefs.positioningMode === 'demo' ? '[x] Demo Mode (Simulated Practice)' : 'Use Demo Mode (Simulated Practice)'}
          icon="flask"
          variant={prefs.positioningMode === 'demo' ? 'warning' : 'secondary'}
          compact
          onPress={() => updatePreference('positioningMode', 'demo')}
        />
        <AccessibleButton
          label={prefs.positioningMode === 'beacon' ? '[x] Real BLE Beacon Positioning' : 'Real BLE Beacon Positioning'}
          icon="bluetooth"
          variant={prefs.positioningMode === 'beacon' ? 'success' : 'secondary'}
          compact
          onPress={() => updatePreference('positioningMode', 'beacon')}
        />
        <AccessibleButton
          label="Check Location Permission"
          icon="crosshairs-question"
          variant="outline"
          compact
          onPress={async () => {
            const res = await checkLocationPermission();
            setPermissionNote(res.ok ? 'Location permission granted.' : res.message);
            announce(res.ok ? 'Location permission granted.' : res.message, { interrupt: true });
          }}
        />
        <Text style={[typography.caption, { color: colors.textMuted, marginTop: SPACING.sm }]}>
          Real indoor navigation requires BLE beacons deployed at mapped coordinates and a native BLE scanner app build. Without them, ShopSense blocks directions instead of guessing.
        </Text>
      </View>

      {prefs.positioningMode === 'demo' ? (
        <View style={[styles.card, { backgroundColor: colors.warningBg, borderColor: colors.warning, borderWidth: 3 }]}>
          <Text style={[typography.heading, { color: colors.warning }]}>Demo Position Controls (Practice Only)</Text>
          <Text style={[typography.caption, { color: colors.warning, marginBottom: SPACING.sm }]}>
            Select the mapped waypoint where you are standing in the practice simulation. Distances are computed from real map coordinates, but the position itself is simulated.
          </Text>
          <AccessibleButton
            label="Step to Next Waypoint on Route"
            icon="step-forward"
            variant="warning"
            onPress={advanceDemoWaypoint}
          />
          <Text style={[typography.label, { color: colors.warning }]}>Or set simulated position:</Text>
          {nodes
            .filter((n) => n.type === 'entrance' || n.type === 'aisle')
            .map((node) => (
              <AccessibleButton
                key={node.id}
                label={position?.nodeId === node.id ? `[x] ${node.label}` : node.label}
                icon="map-marker"
                variant={position?.nodeId === node.id ? 'success' : 'secondary'}
                compact
                onPress={() => setDemoNode(node.id)}
              />
            ))}
        </View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, padding: SPACING.md },
  card: { borderRadius: RADIUS, borderWidth: 2, padding: SPACING.md, marginBottom: SPACING.md, ...CARD_SHADOW },
  directionBadge: {
    alignSelf: 'center',
    borderRadius: RADIUS_LG,
    borderWidth: 2,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  topSpacing: { marginTop: SPACING.sm },
});
