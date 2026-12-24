/** Convert BLE RSSI (dBm) to distance in metres using log-distance path loss. */
export function rssiToDistance(rssi, txPower = -59, pathLossExponent = 2.2) {
  if (!Number.isFinite(rssi) || rssi >= 0) return null;
  const distance = Math.pow(10, (txPower - rssi) / (10 * pathLossExponent));
  return Math.min(50, Math.max(0.2, distance));
}

/** Least-squares trilateration from 3+ beacon distance estimates. */
export function trilaterate(beaconsWithDistances) {
  const usable = beaconsWithDistances.filter((b) => b.distance != null && b.distance > 0);
  if (usable.length < 3) return null;
  const [ref] = usable;
  let sumXX = 0;
  let sumXY = 0;
  let sumYY = 0;
  let sumXB = 0;
  let sumYB = 0;
  for (let i = 1; i < usable.length; i += 1) {
    const b = usable[i];
    const a = 2 * (b.x - ref.x);
    const c = 2 * (b.y - ref.y);
    const rhs =
      ref.distance * ref.distance -
      b.distance * b.distance +
      b.x * b.x -
      ref.x * ref.x +
      b.y * b.y -
      ref.y * ref.y;
    sumXX += a * a;
    sumXY += a * c;
    sumYY += c * c;
    sumXB += a * rhs;
    sumYB += c * rhs;
  }
  const det = sumXX * sumYY - sumXY * sumXY;
  if (Math.abs(det) < 1e-6) return null;
  const x = (sumXB * sumYY - sumYB * sumXY) / det;
  const y = (sumXX * sumYB - sumXY * sumXB) / det;
  if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
  return { x, y, source: 'beacon', confidence: 'real', beaconCount: usable.length };
}

export function nearestNode(nodes, x, y) {
  let best = null;
  let bestDist = Infinity;
  for (const node of nodes) {
    const d = Math.hypot(node.x - x, node.y - y);
    if (d < bestDist) {
      bestDist = d;
      best = node;
    }
  }
  return best ? { node: best, offsetMeters: bestDist } : null;
}
