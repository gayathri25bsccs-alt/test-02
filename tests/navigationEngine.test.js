import test from 'node:test';
import assert from 'node:assert/strict';
import { STORE_LAYOUTS } from '../src/constants/stores.js';
import {
  distanceBetween,
  headingBetween,
  turnInstruction,
  shortestPath,
  pathDistance,
  buildInstructions,
  instructionFromPosition,
  nearestNodeId,
} from '../src/services/navigationEngine.js';

const { nodes, edges } = STORE_LAYOUTS[0]; // FreshMart Central
const findNode = (id) => nodes.find((n) => n.id === id);

test('distanceBetween and headingBetween use exact map coordinates', () => {
  assert.equal(distanceBetween({ x: 0, y: 0 }, { x: 3, y: 4 }), 5);
  assert.equal(headingBetween({ x: 0, y: 0 }, { x: 0, y: 4 }), 0); // north
  assert.equal(headingBetween({ x: 0, y: 0 }, { x: 4, y: 0 }), 90); // east
});

test('turnInstruction derives geometric turns', () => {
  assert.equal(turnInstruction(0, 0), 'Move forward');
  assert.equal(turnInstruction(0, 90), 'Turn right');
  assert.equal(turnInstruction(0, -90), 'Turn left');
  assert.equal(turnInstruction(0, 180), 'Turn around');
});

test('shortestPath walks the saved graph and computes exact path distance', () => {
  const path = shortestPath(nodes, edges, 'entrance', 'S4-1');
  assert.ok(path);
  assert.equal(path[0].id, 'entrance');
  assert.equal(path[path.length - 1].id, 'S4-1');
  const expected =
    distanceBetween(findNode('entrance'), findNode('information-desk')) +
    distanceBetween(findNode('information-desk'), findNode('main-1')) +
    distanceBetween(findNode('main-1'), findNode('main-2')) +
    distanceBetween(findNode('main-2'), findNode('main-3')) +
    distanceBetween(findNode('main-3'), findNode('main-4')) +
    distanceBetween(findNode('main-4'), findNode('S4-1'));
  assert.ok(Math.abs(pathDistance(path) - expected) < 1e-9);
});

test('shortestPath returns null for unknown nodes', () => {
  assert.equal(shortestPath(nodes, edges, 'entrance', 'does-not-exist'), null);
});

test('buildInstructions emits deterministic spoken steps with real distances', () => {
  const plan = buildInstructions(nodes, edges, 'entrance', 'S1-2');
  assert.ok(plan);
  assert.equal(plan.arrived, false);
  assert.equal(plan.steps.length, 4); // entrance -> information-desk -> main-1 -> A1-1 -> S1-2
  assert.ok(plan.steps.every((s) => Number.isFinite(s.segmentMeters) && s.segmentMeters > 0));
  assert.ok(Math.abs(plan.totalDistanceMeters - pathDistance(plan.path)) < 1e-9);
  assert.match(plan.steps[plan.steps.length - 1].spoken, /Destination ahead/);
  assert.ok(plan.steps.some((s) => s.direction === 'Turn right'));
});

test('buildInstructions reports arrival when start equals destination', () => {
  const plan = buildInstructions(nodes, edges, 'S1-2', 'S1-2');
  assert.equal(plan.arrived, true);
  assert.equal(plan.steps.length, 0);
  assert.equal(plan.totalDistanceMeters, 0);
});

test('instructionFromPosition computes exact distance from current coordinates', () => {
  const pos = { available: true, mode: 'demo', x: 0, y: 0, nodeId: 'entrance' };
  const result = instructionFromPosition(nodes, edges, pos, 'S1-2', 0);
  assert.ok(result);
  assert.equal(result.arrived, false);
  const expected = distanceBetween(pos, findNode('information-desk'));
  assert.ok(Math.abs(result.distanceMeters - expected) < 1e-9);
  assert.match(result.spoken, /Move forward/);
});

test('instructionFromPosition reports arrival at destination node', () => {
  const shelf = findNode('S1-2');
  const pos = { available: true, mode: 'demo', x: shelf.x, y: shelf.y, nodeId: shelf.id };
  const result = instructionFromPosition(nodes, edges, pos, shelf.id, 0);
  assert.equal(result.arrived, true);
  assert.equal(result.distanceMeters, 0);
  assert.match(result.spoken, /arrived/);
});

test('instructionFromPosition refuses unavailable positions', () => {
  assert.equal(instructionFromPosition(nodes, edges, { available: false }, 'S1-2'), null);
});

test('nearestNodeId snaps coordinates to the closest mapped waypoint', () => {
  assert.equal(nearestNodeId(nodes, 0.1, 0.1).id, 'entrance');
  assert.equal(nearestNodeId(nodes, 4, 5.4).id, 'S1-2');
});
