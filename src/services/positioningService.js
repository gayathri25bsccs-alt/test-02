import * as Location from 'expo-location';
import { getStoreMap } from '../database/repository';
import { rssiToDistance, trilaterate, nearestNode } from '../utils/positioningMath';
export { rssiToDistance, trilaterate, nearestNode };

/**
 * Indoor positioning architecture.
 *
 * Real indoor navigation requires an installed positioning infrastructure:
 *   1. BLE beacons placed at surveyed (x, y) coordinates in the store, and
 *   2. A native BLE scanning module registered with this service (Expo Go does
 *      not include BLE scanning; a development build with react-native-ble-plx
 *      or an equivalent native module is required).
 *
 * When neither is present, this service reports `available: false` and the app
 * refuses to provide directions, spoken or otherwise.
 *
 * DEMO MODE is an explicitly labelled practice mode driven by the user choosing
 * their current mapped waypoint. It uses exact surveyed map coordinates and
 * never invents random distances or pretends to be real positioning.
 */

let bleScanner = null; // { start Scanning }, supplied by a native module in a dev build
let beaconConfig = []; // [{ id, uuid, major, minor, x, y, txPower }]

export function registerBleScanner(scanner, beacons = []) {
  bleScanner = scanner;
  beaconConfig = beacons;
}

export function getBeaconConfig() {
  return beaconConfig;
}

export async function checkLocationPermission() {
  try {
    const perm = await Location.getForegroundPermissionsAsync();
    if (perm?.status === 'granted') return { ok: true };
    const requested = await Location.requestForegroundPermissionsAsync();
    if (requested?.status === 'granted') return { ok: true };
    return {
      ok: false,
      message: 'Location permission is denied. ShopSense does not use GPS for indoor steps, but permission is needed for positioning diagnostics.',
    };
  } catch {
    return { ok: false, message: 'Location services are unavailable on this device.' };
  }
}

export async function getRealBeaconPosition(storeId, storeBeacons = []) {
  const config = storeBeacons.length ? storeBeacons : beaconConfig.filter((b) => b.storeId === storeId);
  if (!bleScanner || typeof bleScanner.scan !== 'function') {
    return {
      available: false,
      reason: 'NO_NATIVE_SCANNER',
      message:
        'Real indoor positioning is not active. It requires deployed BLE beacons and a native BLE scanner installed in a development build. You can use clearly labelled Demo Mode for practice.',
    };
  }
  if (config.length < 3) {
    return {
      available: false,
      reason: 'NO_BEACON_MAP',
      message: 'Fewer than three mapped beacons are configured for this store. Positioning is unavailable.',
    };
  }
  try {
    const readings = await bleScanner.scan({ timeoutMs: 3000 });
    const byId = new Map(readings.map((r) => [String(r.id), r.rssi]));
    const estimates = config
      .map((beacon) => {
        const rssi = byId.get(String(beacon.id));
        return {
          ...beacon,
          distance: rssi == null ? null : rssiToDistance(rssi, beacon.txPower ?? -59),
        };
      })
      .filter((b) => b.distance != null);
    const trilaterated = trilaterate(estimates);
    if (!trilaterated) {
      return {
        available: false,
        reason: 'INSUFFICIENT_BEACONS',
        message: 'Not enough beacon signals to calculate a reliable indoor position. Please move to a more open area.',
      };
    }
    const { nodes } = await getStoreMap(storeId);
    const snapped = nearestNode(nodes, trilaterated.x, trilaterated.y);
    return {
      available: true,
      mode: 'beacon',
      confidence: 'real',
      x: trilaterated.x,
      y: trilaterated.y,
      nodeId: snapped?.node.id || null,
      label: snapped?.node.label || 'Estimated indoor position',
      offsetMeters: snapped?.offsetMeters ?? 0,
      beaconCount: trilaterated.beaconCount,
    };
  } catch (error) {
    return {
      available: false,
      reason: 'SCAN_FAILED',
      message: `Indoor positioning scan failed: ${error?.message || 'unknown error'}. Directions are paused until positioning is restored.`,
    };
  }
}

export async function getDemoPosition(storeId, demoNodeId) {
  const { nodes } = await getStoreMap(storeId);
  const node = nodes.find((n) => n.id === demoNodeId) || nodes.find((n) => n.id === 'entrance');
  if (!node) {
    return { available: false, reason: 'NO_MAP', message: 'No saved store layout is available.' };
  }
  return {
    available: true,
    mode: 'demo',
    confidence: 'simulated',
    x: node.x,
    y: node.y,
    nodeId: node.id,
    label: node.label,
    simulated: true,
    sourceLabel: 'DEMO MODE - SIMULATED POSITION (NOT REAL NAVIGATION)',
  };
}
