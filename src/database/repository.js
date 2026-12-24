import { getDatabase, insertStoreLayout, LOCAL_USER_ID, resetDatabase } from './db';
import { buildStoreLayout, createNewStoreDefinition } from '../constants/stores';
import { compareByStoreLayout, matchProducts } from '../utils/productMatching';

const nowIso = () => new Date().toISOString();
const uid = (prefix) => `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

export const normalizeText = (value) =>
  String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

/* ------------------------------ Preferences ------------------------------ */

export async function getPreferences(userId = LOCAL_USER_ID) {
  const db = await getDatabase();
  const rows = await db.getAllAsync('SELECT key, value FROM preferences WHERE user_id = ?', [userId]);
  const result = {};
  for (const row of rows) {
    try {
      result[row.key] = JSON.parse(row.value);
    } catch {
      result[row.key] = row.value;
    }
  }
  return result;
}

export async function setPreference(key, value, userId = LOCAL_USER_ID) {
  const db = await getDatabase();
  await db.runAsync(
    'INSERT INTO preferences (user_id, key, value) VALUES (?, ?, ?) ON CONFLICT(user_id, key) DO UPDATE SET value = excluded.value',
    [userId, key, JSON.stringify(value)]
  );
}

/* -------------------------------- Stores --------------------------------- */

export async function getStores() {
  const db = await getDatabase();
  return db.getAllAsync(
    `SELECT s.*,
       (SELECT COUNT(*) FROM aisles a WHERE a.store_id = s.id) AS aisle_count,
       (SELECT COUNT(*) FROM shelves sh WHERE sh.store_id = s.id) AS shelf_count,
       (SELECT COUNT(*) FROM products p WHERE p.store_id = s.id) AS product_count
     FROM stores s ORDER BY s.name ASC`
  );
}

export async function getStore(storeId) {
  const db = await getDatabase();
  return db.getFirstAsync('SELECT * FROM stores WHERE id = ?', [storeId]);
}

/** Create a new shopper-added store with a complete walkable five-aisle layout. */
export async function createStore({ name, address, description }) {
  const clean = String(name || '').trim();
  if (!clean) throw new Error('Store name cannot be empty.');
  const definition = createNewStoreDefinition({ name: clean, address, description });
  const layout = buildStoreLayout(definition);
  const db = await getDatabase();
  await insertStoreLayout(db, layout);
  await logEvent('store_added', definition.id, null, `Added store ${clean}`);
  return getStore(definition.id);
}

export async function recordStoreVisit(storeId) {
  if (storeId) await logEvent('store_selected', storeId, null, 'Selected store');
}

/** Stores ranked by how often the shopper has selected them, plus saved active store. */
export async function getFrequentlyVisitedStores(userId = LOCAL_USER_ID) {
  const db = await getDatabase();
  const rows = await db.getAllAsync(
    `SELECT store_id, COUNT(*) AS visits FROM history
     WHERE user_id = ? AND event_type = 'store_selected' AND store_id IS NOT NULL
     GROUP BY store_id ORDER BY visits DESC`,
    [userId]
  );
  return rows.map((r) => ({ storeId: r.store_id, visits: r.visits }));
}

export async function updateStoreInfo(storeId, { name, address, description }) {
  const db = await getDatabase();
  await db.runAsync(
    'UPDATE stores SET name = ?, address = ?, description = ?, updated_at = ? WHERE id = ?',
    [name.trim(), address.trim(), description.trim(), nowIso(), storeId]
  );
  await logEvent('store_updated', storeId, null, `Updated store details for ${name.trim()}`);
  return getStore(storeId);
}

export async function getAisles(storeId) {
  const db = await getDatabase();
  return db.getAllAsync('SELECT * FROM aisles WHERE store_id = ? ORDER BY number ASC', [storeId]);
}

export async function getShelves(storeId) {
  const db = await getDatabase();
  return db.getAllAsync(
    'SELECT * FROM shelves WHERE store_id = ? ORDER BY aisle_number ASC, shelf_number ASC',
    [storeId]
  );
}

const safeJsonParse = (text, fallback) => {
  try {
    return JSON.parse(text);
  } catch {
    return fallback;
  }
};

export async function getProducts(storeId) {
  const db = await getDatabase();
  const rows = await db.getAllAsync('SELECT * FROM products WHERE store_id = ? ORDER BY name ASC', [storeId]);
  return rows.map((row) => ({ ...row, aliases: safeJsonParse(row.aliases, []) }));
}

export async function getStoreMap(storeId) {
  const db = await getDatabase();
  const [nodes, edges, shelves] = await Promise.all([
    db.getAllAsync('SELECT * FROM map_nodes WHERE store_id = ?', [storeId]),
    db.getAllAsync('SELECT from_node, to_node FROM map_edges WHERE store_id = ?', [storeId]),
    getShelves(storeId),
  ]);
  return { nodes, edges, shelves };
}

/**
 * Resolve a spoken/typed product name against the stored inventory for a store.
 * Uses stored names and aliases only. Never reads labels or invents locations.
 */
export async function findProductLocation(storeId, query) {
  const result = await resolveProductSearch(storeId, query);
  return result.product;
}

/** Resolve a search with ambiguity detection so similar names require clarification. */
export async function resolveProductSearch(storeId, query) {
  if (!storeId) return { status: 'not_found', product: null, candidates: [] };
  const products = await getProducts(storeId);
  return matchProducts(products, query);
}

export async function getCategories(storeId) {
  const db = await getDatabase();
  const rows = await db.getAllAsync(
    'SELECT DISTINCT category FROM products WHERE store_id = ? ORDER BY category ASC',
    [storeId]
  );
  return rows.map((r) => r.category);
}

export async function getProductsByCategory(storeId, category) {
  const products = await getProducts(storeId);
  return products.filter((p) => normalizeText(p.category) === normalizeText(category));
}

/** Add a mapped product to a shelf in a saved store layout. */
export async function addProductToLayout(storeId, { name, category, aisleNumber, shelfNumber }) {
  const clean = String(name || '').trim();
  if (!clean) throw new Error('Product name cannot be empty.');
  const db = await getDatabase();
  const shelf = await db.getFirstAsync(
    'SELECT * FROM shelves WHERE store_id = ? AND aisle_number = ? AND shelf_number = ?',
    [storeId, Number(aisleNumber), Number(shelfNumber)]
  );
  if (!shelf) throw new Error('That aisle and shelf do not exist in this store layout.');
  const exists = await db.getFirstAsync(
    'SELECT * FROM products WHERE store_id = ? AND name = ? COLLATE NOCASE',
    [storeId, clean]
  );
  if (exists) throw new Error(`${clean} is already in this store layout.`);
  const aisle = await db.getFirstAsync(
    'SELECT * FROM aisles WHERE store_id = ? AND number = ?',
    [storeId, Number(aisleNumber)]
  );
  const id = `${storeId}-${clean.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString(36)}`;
  await db.runAsync(
    'INSERT INTO products (id, store_id, name, aliases, category, aisle_number, shelf_number, node_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    [id, storeId, clean, '[]', category?.trim() || aisle?.category || 'General', Number(aisleNumber), Number(shelfNumber), shelf.nodeId]
  );
  await db.runAsync('UPDATE stores SET updated_at = ? WHERE id = ?', [nowIso(), storeId]);
  await logEvent('layout_updated', storeId, clean, `Added ${clean} to Aisle ${aisleNumber}, Shelf ${shelfNumber}`);
  return db.getFirstAsync('SELECT * FROM products WHERE id = ?', [id]).then((p) => ({ ...p, aliases: [] }));
}

/** Update a product's shelf in a saved store layout using mapped shelf coordinates. */
export async function updateProductLocation(storeId, productId, aisleNumber, shelfNumber) {
  const db = await getDatabase();
  const shelf = await db.getFirstAsync(
    'SELECT * FROM shelves WHERE store_id = ? AND aisle_number = ? AND shelf_number = ?',
    [storeId, aisleNumber, shelfNumber]
  );
  if (!shelf) throw new Error('That aisle and shelf do not exist in this store layout.');
  const product = await db.getFirstAsync('SELECT * FROM products WHERE id = ? AND store_id = ?', [productId, storeId]);
  if (!product) throw new Error('Product not found in this store.');
  await db.runAsync(
    'UPDATE products SET aisle_number = ?, shelf_number = ?, node_id = ? WHERE id = ?',
    [aisleNumber, shelfNumber, shelf.nodeId, productId]
  );
  await db.runAsync('UPDATE stores SET updated_at = ? WHERE id = ?', [nowIso(), storeId]);
  await logEvent(
    'layout_updated',
    storeId,
    product.name,
    `Moved ${product.name} to Aisle ${aisleNumber}, Shelf ${shelfNumber}`
  );
  return { ...product, aisle_number: aisleNumber, shelf_number: shelfNumber, node_id: shelf.nodeId };
}

/* ----------------------------- Shopping lists ----------------------------- */

export async function getLists(userId = LOCAL_USER_ID) {
  const db = await getDatabase();
  return db.getAllAsync(
    `SELECT l.*,
       (SELECT COUNT(*) FROM shopping_items i WHERE i.list_id = l.id) AS total_items,
       (SELECT COUNT(*) FROM shopping_items i WHERE i.list_id = l.id AND i.completed = 1) AS completed_items
     FROM shopping_lists l WHERE l.user_id = ? ORDER BY l.updated_at DESC`,
    [userId]
  );
}

export async function getActiveList(userId = LOCAL_USER_ID) {
  const db = await getDatabase();
  return db.getFirstAsync('SELECT * FROM shopping_lists WHERE user_id = ? AND active = 1 LIMIT 1', [userId]);
}

export async function createList(name, storeId, userId = LOCAL_USER_ID) {
  const db = await getDatabase();
  const id = uid('list');
  const now = nowIso();
  await db.withTransactionAsync(async () => {
    await db.runAsync('UPDATE shopping_lists SET active = 0 WHERE user_id = ?', [userId]);
    await db.runAsync(
      'INSERT INTO shopping_lists (id, user_id, name, store_id, active, created_at, updated_at) VALUES (?, ?, ?, ?, 1, ?, ?)',
      [id, userId, name.trim() || 'My Shopping List', storeId || null, now, now]
    );
  });
  await logEvent('list_created', storeId, null, `Created list ${name.trim() || 'My Shopping List'}`);
  return getListById(id);
}

export async function getListById(id) {
  const db = await getDatabase();
  return db.getFirstAsync('SELECT * FROM shopping_lists WHERE id = ?', [id]);
}

export async function setActiveList(id, userId = LOCAL_USER_ID) {
  const db = await getDatabase();
  await db.withTransactionAsync(async () => {
    await db.runAsync('UPDATE shopping_lists SET active = 0 WHERE user_id = ?', [userId]);
    await db.runAsync('UPDATE shopping_lists SET active = 1, updated_at = ? WHERE id = ? AND user_id = ?', [nowIso(), id, userId]);
  });
  return getListById(id);
}

export async function renameList(id, name) {
  const db = await getDatabase();
  await db.runAsync('UPDATE shopping_lists SET name = ?, updated_at = ? WHERE id = ?', [name.trim(), nowIso(), id]);
  return getListById(id);
}

export async function deleteList(id) {
  const db = await getDatabase();
  const [lists, target] = await Promise.all([getLists(), getListById(id)]);
  if (lists.length <= 1) throw new Error('You need at least one shopping list.');
  await db.runAsync('DELETE FROM shopping_lists WHERE id = ?', [id]);
  if (target && target.active) {
    await setActiveList(lists.find((l) => l.id !== id).id);
  }
}

/* ----------------------------- Shopping items ----------------------------- */

export async function getItems(listId) {
  const db = await getDatabase();
  return db.getAllAsync(
    'SELECT * FROM shopping_items WHERE list_id = ? ORDER BY completed ASC, position ASC, created_at ASC',
    [listId]
  );
}

/**
 * Items enriched with saved store category and shelf location, sorted by
 * priority and store layout order (remaining items first).
 */
export async function getItemsForStore(listId, storeId) {
  const [items, products] = await Promise.all([getItems(listId), storeId ? getProducts(storeId) : Promise.resolve([])]);
  const enriched = items.map((item) => {
    const match = storeId ? matchProducts(products, item.name) : { product: null };
    const product = match.status === 'found' ? match.product : null;
    return {
      ...item,
      priority: item.priority ?? 2,
      category: product?.category || 'Uncategorised',
      aisle_number: item.aisle_number ?? product?.aisle_number ?? null,
      shelf_number: item.shelf_number ?? product?.shelf_number ?? null,
      product_name: product?.name || null,
    };
  });
  enriched.sort((a, b) => Number(a.completed) - Number(b.completed) || compareByStoreLayout(a, b));
  return enriched;
}

export async function setItemPriority(itemId, priority) {
  const db = await getDatabase();
  const level = [1, 2, 3].includes(Number(priority)) ? Number(priority) : 2;
  await db.runAsync('UPDATE shopping_items SET priority = ? WHERE id = ?', [level, itemId]);
  const item = await db.getFirstAsync('SELECT * FROM shopping_items WHERE id = ?', [itemId]);
  if (item) {
    await db.runAsync('UPDATE shopping_lists SET updated_at = ? WHERE id = ?', [nowIso(), item.list_id]);
    if (level === 1) await logEvent('item_prioritised', null, item.name, 'Marked high priority');
  }
  return item;
}

/** Automatically arrange a shopping list in the order of the store's aisles and shelves. */
export async function sortListByStoreLayout(listId, storeId) {
  const items = await getItemsForStore(listId, storeId);
  const db = await getDatabase();
  await db.withTransactionAsync(async () => {
    for (let i = 0; i < items.length; i += 1) {
      await db.runAsync('UPDATE shopping_items SET position = ? WHERE id = ?', [i, items[i].id]);
    }
    await db.runAsync('UPDATE shopping_lists SET updated_at = ? WHERE id = ?', [nowIso(), listId]);
  });
  await logEvent('list_sorted', storeId, null, 'Arranged by store aisle and shelf order');
  return items;
}

export async function addItem(listId, name, quantity = '1', storeId = null) {
  const clean = name.trim();
  if (!clean) throw new Error('Item name cannot be empty.');
  const db = await getDatabase();
  const posRow = await db.getFirstAsync('SELECT COALESCE(MAX(position), -1) + 1 AS nextPos FROM shopping_items WHERE list_id = ?', [listId]);
  const location = storeId ? await findProductLocation(storeId, clean) : null;
  const id = uid('item');
  await db.runAsync(
    `INSERT INTO shopping_items
     (id, list_id, name, quantity, completed, confirmed_by, confirmed_at, aisle_number, shelf_number, position, created_at)
     VALUES (?, ?, ?, ?, 0, NULL, NULL, ?, ?, ?, ?)`,
    [
      id,
      listId,
      clean,
      String(quantity || '1').trim(),
      location ? location.aisle_number : null,
      location ? location.shelf_number : null,
      posRow.nextPos,
      nowIso(),
    ]
  );
  await db.runAsync('UPDATE shopping_lists SET updated_at = ? WHERE id = ?', [nowIso(), listId]);
  await logEvent('item_added', storeId, clean, 'Added to shopping list');
  return db.getFirstAsync('SELECT * FROM shopping_items WHERE id = ?', [id]);
}

export async function updateItem(itemId, { name, quantity }) {
  const db = await getDatabase();
  const existing = await db.getFirstAsync('SELECT * FROM shopping_items WHERE id = ?', [itemId]);
  if (!existing) throw new Error('Item not found.');
  const nextName = name !== undefined ? name.trim() : existing.name;
  if (!nextName) throw new Error('Item name cannot be empty.');
  const nextQuantity = quantity !== undefined ? String(quantity).trim() || '1' : existing.quantity;
  await db.runAsync('UPDATE shopping_items SET name = ?, quantity = ? WHERE id = ?', [nextName, nextQuantity, itemId]);
  await db.runAsync('UPDATE shopping_lists SET updated_at = ? WHERE id = ?', [nowIso(), existing.list_id]);
  return db.getFirstAsync('SELECT * FROM shopping_items WHERE id = ?', [itemId]);
}

export async function deleteItem(itemId) {
  const db = await getDatabase();
  const existing = await db.getFirstAsync('SELECT * FROM shopping_items WHERE id = ?', [itemId]);
  if (!existing) return;
  await db.runAsync('DELETE FROM shopping_items WHERE id = ?', [itemId]);
  await db.runAsync('UPDATE shopping_lists SET updated_at = ? WHERE id = ?', [nowIso(), existing.list_id]);
  await logEvent('item_removed', null, existing.name, 'Removed from shopping list');
}

/**
 * Marks an item collected ONLY when an explicit confirmation method is supplied.
 * 'voice' requires a verified explicit spoken confirmation phrase (see pickupConfirmationService).
 * 'manual' requires the dedicated on-screen confirmation button.
 */
export async function confirmItemPickup(itemId, method, storeId = null) {
  if (method !== 'voice' && method !== 'manual') {
    throw new Error('Explicit pickup confirmation is required.');
  }
  const db = await getDatabase();
  const item = await db.getFirstAsync('SELECT * FROM shopping_items WHERE id = ?', [itemId]);
  if (!item) throw new Error('Item not found.');
  if (item.completed) return item;
  const confirmedAt = nowIso();
  await db.runAsync(
    'UPDATE shopping_items SET completed = 1, confirmed_by = ?, confirmed_at = ? WHERE id = ?',
    [method, confirmedAt, itemId]
  );
  await db.runAsync('UPDATE shopping_lists SET updated_at = ? WHERE id = ?', [confirmedAt, item.list_id]);
  await logEvent('item_picked_up', storeId, item.name, `Confirmed by ${method}`);
  return db.getFirstAsync('SELECT * FROM shopping_items WHERE id = ?', [itemId]);
}

export async function undoItemPickup(itemId) {
  const db = await getDatabase();
  const item = await db.getFirstAsync('SELECT * FROM shopping_items WHERE id = ?', [itemId]);
  if (!item) return;
  await db.runAsync(
    'UPDATE shopping_items SET completed = 0, confirmed_by = NULL, confirmed_at = NULL WHERE id = ?',
    [itemId]
  );
  await logEvent('pickup_undone', null, item.name, 'Marked as remaining');
}

/* -------------------------------- History -------------------------------- */

export async function logEvent(eventType, storeId = null, itemName = null, details = null, userId = LOCAL_USER_ID) {
  const db = await getDatabase();
  await db.runAsync(
    'INSERT INTO history (user_id, event_type, store_id, item_name, details, created_at) VALUES (?, ?, ?, ?, ?, ?)',
    [userId, eventType, storeId, itemName, details, nowIso()]
  );
}

export async function getHistory(limit = 100, userId = LOCAL_USER_ID) {
  const db = await getDatabase();
  return db.getAllAsync(
    `SELECT h.*, s.name AS store_name FROM history h
     LEFT JOIN stores s ON s.id = h.store_id
     WHERE h.user_id = ? ORDER BY h.created_at DESC LIMIT ?`,
    [userId, limit]
  );
}

export async function clearHistory(userId = LOCAL_USER_ID) {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM history WHERE user_id = ?', [userId]);
}

/** Wipe all shopper personal data and restore the built-in store maps and defaults. */
export async function resetAllData() {
  await resetDatabase();
}
