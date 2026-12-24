import test from 'node:test';
import assert from 'node:assert/strict';
import {
  matchProducts, compareByStoreLayout, groupByCategory,
} from '../src/utils/productMatching.js';
import { formatCompletionSummary, formatLocation } from '../src/utils/format.js';
import { getColors } from '../src/constants/theme.js';
import { STORE_LAYOUTS, buildStoreLayout, createNewStoreDefinition } from '../src/constants/stores.js';

const products = [
  { id: '1', name: 'Milk', aliases: ['whole milk'], category: 'Dairy', aisle_number: 1, shelf_number: 2 },
  { id: '2', name: 'Almond Milk', aliases: ['almond drink'], category: 'Dairy', aisle_number: 1, shelf_number: 1 },
  { id: '3', name: 'Coconut Milk', aliases: [], category: 'Dairy', aisle_number: 1, shelf_number: 3 },
  { id: '4', name: 'Rice', aliases: ['white rice'], category: 'Grocery', aisle_number: 4, shelf_number: 1 },
];

test('exact and alias matches resolve unambiguously', () => {
  assert.equal(matchProducts(products, 'Milk').status, 'found');
  assert.equal(matchProducts(products, 'Milk').product.id, '1');
  assert.equal(matchProducts(products, 'white rice').product.id, '4');
  assert.equal(matchProducts(products, 'unknown item').status, 'not_found');
});

test('similar product names require clarification instead of guessing', () => {
  const similar = products.filter((p) => p.name !== 'Milk');
  const result = matchProducts(similar, 'milk');
  assert.equal(result.status, 'ambiguous');
  assert.equal(result.product, null);
  assert.ok(result.candidates.length >= 2);
});

test('layout comparator orders by priority then aisle and shelf', () => {
  const items = [
    { name: 'Rice', priority: 2, aisle_number: 4, shelf_number: 1 },
    { name: 'Cheese', priority: 2, aisle_number: 1, shelf_number: 1 },
    { name: 'Milk', priority: 1, aisle_number: 1, shelf_number: 2 },
    { name: 'Unmapped', priority: 2, aisle_number: null, shelf_number: null },
  ];
  const sorted = [...items].sort(compareByStoreLayout);
  assert.deepEqual(sorted.map((i) => i.name), ['Milk', 'Cheese', 'Rice', 'Unmapped']);
});

test('groupByCategory keeps items under their category', () => {
  const groups = groupByCategory([
    { name: 'Milk', category: 'Dairy' },
    { name: 'Rice', category: 'Grocery' },
    { name: 'Cheese', category: 'Dairy' },
  ]);
  assert.deepEqual(groups.map((g) => g.category), ['Dairy', 'Grocery']);
  assert.equal(groups[0].items.length, 2);
});

test('completion summary reports remaining and completed items', () => {
  const items = [
    { name: 'Milk', completed: true },
    { name: 'Rice', completed: false },
  ];
  assert.match(formatCompletionSummary(items, 'FreshMart Central'), /1 of 2 collected/);
  assert.match(formatCompletionSummary(items, 'FreshMart Central'), /1 remaining: Rice/);
  assert.match(formatCompletionSummary([items[0]], 'FreshMart Central'), /Shopping complete/);
  assert.equal(formatLocation({ aisle_number: 1, shelf_number: 2 }), 'Aisle 1, Shelf 2');
  assert.equal(formatLocation({ aisle_number: null }), 'Location not mapped for this store');
});

test('dark and high-contrast themes have distinct accessible palettes', () => {
  const light = getColors(false, false);
  const dark = getColors(false, true);
  const hc = getColors(true, true);
  assert.equal(light.background, '#FFFFFF');
  assert.equal(dark.background, '#0B1623');
  assert.equal(hc.background, '#000000');
  assert.notEqual(dark.text, dark.background);
  assert.notEqual(hc.text, hc.background);
});

test('every seeded store layout includes five aisles, landmarks, checkouts and exit', () => {
  assert.equal(STORE_LAYOUTS.length, 3);
  for (const layout of STORE_LAYOUTS) {
    assert.equal(layout.aisles.length, 5);
    assert.equal(layout.aisles[4].name, 'Personal Care');
    const types = new Set(layout.nodes.map((n) => n.type));
    for (const required of ['entrance', 'aisle', 'shelf', 'exit', 'checkout', 'landmark']) {
      assert.ok(types.has(required), `missing ${required} node type`);
    }
    assert.ok(layout.nodes.some((n) => n.accessible === 1), 'missing accessible pathway');
  }
  const custom = buildStoreLayout(createNewStoreDefinition({ name: 'Test Market', address: '1 Main St' }));
  assert.equal(custom.aisles.length, 5);
  assert.ok(custom.products.some((p) => p.name === 'Shampoo'));
});
