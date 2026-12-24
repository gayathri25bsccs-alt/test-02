/**
 * Distance-based beep cadence derived from mapped position distance.
 * Frequency of beeps increases monotonically as distance decreases.
 * `rate` (0.5 - 1.5) is the shopper's beep frequency preference: higher = faster beeps.
 */
const BASE_INTERVALS = [
  { maxDistance: 1, ms: 180 },
  { maxDistance: 2, ms: 300 },
  { maxDistance: 4, ms: 550 },
  { maxDistance: 8, ms: 1000 },
  { maxDistance: Infinity, ms: 1800 },
];

export function beepIntervalForDistance(distanceMeters, { rate = 1 } = {}) {
  if (distanceMeters == null || !Number.isFinite(distanceMeters) || distanceMeters < 0) return null;
  const factor = Number.isFinite(rate) && rate > 0 ? rate : 1;
  const base = BASE_INTERVALS.find((b) => distanceMeters <= b.maxDistance).ms;
  return Math.max(120, Math.round(base / factor));
}

export function beepZoneForDistance(distanceMeters) {
  if (distanceMeters == null || !Number.isFinite(distanceMeters)) return 'unknown';
  if (distanceMeters <= 1) return 'arriving';
  if (distanceMeters <= 4) return 'near';
  return 'far';
}
