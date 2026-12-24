import test from 'node:test';
import assert from 'node:assert/strict';
import { STORE_LAYOUTS } from '../src/constants/stores.js';
import { rssiToDistance, trilaterate, nearestNode } from '../src/utils/positioningMath.js';

test('rssiToDistance is monotonic and clamped to sane indoor bounds', () => {
  const near = rssiToDistance(-45, -59);
  const far = rssiToDistance(-75, -59);
  assert.ok(near > 0 && far > near);
  assert.equal(rssiToDistance(0), null);
  assert.equal(rssiToDistance(NaN), null);
  assert.ok(rssiToDistance(-20, -59) >= 0.2);
  assert.ok(rssiToDistance(-140, -59) <= 50);
});

test('trilateration solves exact beacon circle geometry', () => {
  // True point (4, 3) is exactly 5 metres from all three beacons.
  const beacons = [
    { id: 'b1', x: 0, y: 0, distance: 5 },
    { id: 'b2', x: 8, y: 0, distance: 5 },
    { id: 'b3', x: 4, y: 8, distance: 5 },
  ];
  const result = trilaterate(beacons);
  assert.ok(result);
  assert.ok(Math.abs(result.x - 4) < 1e-6);
  assert.ok(Math.abs(result.y - 3) < 1e-6);
  assert.equal(result.beaconCount, 3);
});

test('trilateration refuses fewer than 3 beacons or degenerate geometry', () => {
  assert.equal(trilaterate([{ x: 0, y: 0, distance: 2 }, { x: 4, y: 0, distance: 3 }]), null);
  assert.equal(
    trilaterate([
      { x: 0, y: 0, distance: 2 },
      { x: 2, y: 0, distance: 2 },
      { x: 4, y: 0, distance: 2 },
    ]),
    null
  );
});

test('nearestNode snaps to exact saved map coordinates', () => {
  const { nodes } = STORE_LAYOUTS[0];
  const snapped = nearestNode(nodes, 0.2, 0.1);
  assert.equal(snapped.node.id, 'entrance');
  assert.ok(snapped.offsetMeters < 0.3);
});
