import * as SQLite from 'expo-sqlite';
import { STORE_LAYOUTS } from '../constants/stores';

export const DATABASE_NAME = 'shopsense.db';
export const LOCAL_USER_ID = 'local';

let dbPromise = null;

const SCHEMA = `
CREATE TABLE IF NOT EXISTS stores (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  address TEXT NOT NULL,
  description TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS aisles (
  id TEXT PRIMARY KEY,
  store_id TEXT NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  number INTEGER NOT NULL,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  x REAL NOT NULL,
  y REAL NOT NULL
);

CREATE TABLE IF NOT EXISTS shelves (
  id TEXT PRIMARY KEY,
  store_id TEXT NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  aisle_number INTEGER NOT NULL,
  shelf_number INTEGER NOT NULL,
  label TEXT NOT NULL,
  node_id TEXT NOT NULL,
  x REAL NOT NULL,
  y REAL NOT NULL
);

CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY,
  store_id TEXT NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  aliases TEXT NOT NULL,
  category TEXT NOT NULL,
  aisle_number INTEGER NOT NULL,
  shelf_number INTEGER NOT NULL,
  node_id TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS map_nodes (
  id TEXT NOT NULL,
  store_id TEXT NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  x REAL NOT NULL,
  y REAL NOT NULL,
  label TEXT NOT NULL,
  type TEXT NOT NULL,
  aisle_number INTEGER,
  shelf_number INTEGER,
  accessible INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (store_id, id)
);

CREATE TABLE IF NOT EXISTS map_edges (
  store_id TEXT NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  from_node TEXT NOT NULL,
  to_node TEXT NOT NULL,
  PRIMARY KEY (store_id, from_node, to_node)
);

CREATE TABLE IF NOT EXISTS shopping_lists (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL DEFAULT 'local',
  name TEXT NOT NULL,
  store_id TEXT REFERENCES stores(id),
  active INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS shopping_items (
  id TEXT PRIMARY KEY,
  list_id TEXT NOT NULL REFERENCES shopping_lists(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  quantity TEXT NOT NULL DEFAULT '1',
  completed INTEGER NOT NULL DEFAULT 0,
  confirmed_by TEXT,
  confirmed_at TEXT,
  aisle_number INTEGER,
  shelf_number INTEGER,
  priority INTEGER NOT NULL DEFAULT 2,
  position INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS preferences (
  user_id TEXT NOT NULL DEFAULT 'local',
  key TEXT NOT NULL,
  value TEXT NOT NULL,
  PRIMARY KEY (user_id, key)
);

CREATE TABLE IF NOT EXISTS local_accounts (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  pin_salt TEXT NOT NULL,
  pin_hash TEXT NOT NULL,
  pin_iterations INTEGER NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id TEXT NOT NULL DEFAULT 'local',
  event_type TEXT NOT NULL,
  store_id TEXT,
  item_name TEXT,
  details TEXT,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_products_store_name ON products(store_id, name);
CREATE INDEX IF NOT EXISTS idx_items_list ON shopping_items(list_id, position);
CREATE INDEX IF NOT EXISTS idx_history_created ON history(created_at DESC);
`;

export const DEFAULT_PREFERENCES = {
  voiceAssistance: true,
  speechRate: 0.95,
  volume: 1.0,
  highContrast: false,
  largeText: true,
  darkMode: false,
  vibration: true,
  silentBeeps: false,
  beepRate: 1.0,
  repeatInstructions: true,
  screenReaderSupport: true,
  onboardingComplete: false,
  positioningMode: 'demo', // 'demo' (explicitly simulated) | 'beacon' (real BLE hardware)
  demoPositionNode: 'entrance',
  activeStoreId: 'freshmart-central',
};

export async function getDatabase() {
  if (!dbPromise) {
    dbPromise = (async () => {
      const db = await SQLite.openDatabaseAsync(DATABASE_NAME);
      await db.execAsync('PRAGMA foreign_keys = ON;');
      await db.execAsync(SCHEMA);
      await migrateSchema(db);
      await seedStoreLayouts(db);
      await upgradeStoreLayouts(db);
      await seedPreferences(db);
      await ensureActiveList(db);
      return db;
    })().catch((error) => {
      dbPromise = null;
      throw error;
    });
  }
  return dbPromise;
}

async function migrateSchema(db) {
  const migrations = [
    'ALTER TABLE shopping_items ADD COLUMN priority INTEGER NOT NULL DEFAULT 2',
    'ALTER TABLE map_nodes ADD COLUMN accessible INTEGER NOT NULL DEFAULT 0',
  ];
  for (const statement of migrations) {
    try {
      await db.execAsync(statement);
    } catch (error) {
      // Column already exists on an up-to-date database.
      if (!/duplicate column name/i.test(String(error?.message || error))) throw error;
    }
  }
}

/** Insert a store layout without overwriting any existing shopper edits. */
export async function insertStoreLayout(db, layout) {
  const { definition, nodes, edges, aisles, shelves, products } = layout;
  const now = new Date().toISOString();
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      'INSERT OR IGNORE INTO stores (id, name, address, description, updated_at) VALUES (?, ?, ?, ?, ?)',
      [definition.id, definition.name, definition.address, definition.description, now]
    );
    for (const a of aisles) {
      await db.runAsync(
        'INSERT OR IGNORE INTO aisles (id, store_id, number, name, category, x, y) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [a.id, a.storeId, a.number, a.name, a.category, a.x, a.y]
      );
    }
    for (const s of shelves) {
      await db.runAsync(
        'INSERT OR IGNORE INTO shelves (id, store_id, aisle_number, shelf_number, label, node_id, x, y) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [s.id, s.storeId, s.aisleNumber, s.shelfNumber, s.label, s.nodeId, s.x, s.y]
      );
    }
    for (const p of products) {
      await db.runAsync(
        'INSERT OR IGNORE INTO products (id, store_id, name, aliases, category, aisle_number, shelf_number, node_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [p.id, p.storeId, p.name, JSON.stringify(p.aliases), p.category, p.aisleNumber, p.shelfNumber, p.nodeId]
      );
    }
    for (const n of nodes) {
      await db.runAsync(
        'INSERT OR IGNORE INTO map_nodes (id, store_id, x, y, label, type, aisle_number, shelf_number, accessible) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [n.id, n.storeId, n.x, n.y, n.label, n.type, n.aisleNumber, n.shelfNumber, n.accessible ?? 0]
      );
      // Keep accessibility metadata up to date on existing nodes.
      await db.runAsync(
        'UPDATE map_nodes SET accessible = ? WHERE store_id = ? AND id = ?',
        [n.accessible ?? 0, n.storeId, n.id]
      );
    }
    for (const e of edges) {
      await db.runAsync(
        'INSERT OR IGNORE INTO map_edges (store_id, from_node, to_node) VALUES (?, ?, ?)',
        [e.storeId, e.from, e.to]
      );
    }
  });
}

async function seedStoreLayouts(db) {
  const existing = await db.getFirstAsync('SELECT COUNT(*) AS count FROM stores');
  if (existing && existing.count > 0) return;
  for (const layout of STORE_LAYOUTS) {
    await insertStoreLayout(db, layout);
  }
}

/** Bring older saved databases up to date with new aisles, shelves, landmarks and products. */
async function upgradeStoreLayouts(db) {
  for (const layout of STORE_LAYOUTS) {
    const exists = await db.getFirstAsync('SELECT id FROM stores WHERE id = ?', [layout.definition.id]);
    if (exists) await insertStoreLayout(db, layout);
  }
}

async function seedPreferences(db) {
  for (const [key, value] of Object.entries(DEFAULT_PREFERENCES)) {
    await db.runAsync(
      'INSERT OR IGNORE INTO preferences (user_id, key, value) VALUES (?, ?, ?)',
      [LOCAL_USER_ID, key, JSON.stringify(value)]
    );
  }
}

async function ensureActiveList(db) {
  const active = await db.getFirstAsync('SELECT id FROM shopping_lists WHERE active = 1 LIMIT 1');
  if (active) return;
  const now = new Date().toISOString();
  await db.runAsync(
    'INSERT INTO shopping_lists (id, user_id, name, store_id, active, created_at, updated_at) VALUES (?, ?, ?, ?, 1, ?, ?)',
    ['list-default', LOCAL_USER_ID, 'My Shopping List', 'freshmart-central', now, now]
  );
}

/**
 * Delete all shopper personal data (local account/PIN hash, lists, items, history,
 * preferences, added stores and layout edits) and restore the seeded default store
 * layouts and preferences.
 * The open database connection is kept intact so React state can reload cleanly.
 */
export async function resetDatabase() {
  const db = await getDatabase();
  await db.withTransactionAsync(async () => {
    for (const table of [
      'local_accounts', 'history', 'shopping_items', 'shopping_lists', 'preferences',
      'map_edges', 'map_nodes', 'products', 'shelves', 'aisles', 'stores',
    ]) {
      await db.runAsync(`DELETE FROM ${table}`);
    }
  });
  for (const layout of STORE_LAYOUTS) {
    await insertStoreLayout(db, layout);
  }
  await seedPreferences(db);
  await ensureActiveList(db);
}
