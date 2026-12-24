export const normalizeWords = (value) =>
  String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const parsedAliases = (product) =>
  Array.isArray(product.aliases)
    ? product.aliases
    : (() => {
        try {
          return JSON.parse(product.aliases || '[]');
        } catch {
          return [];
        }
      })();

/**
 * Resolve a spoken/typed query against saved store inventory.
 * Returns 'ambiguous' when more than one product matches so the app asks
 * for clarification rather than guessing a shelf location.
 */
export function matchProducts(products = [], query) {
  const q = normalizeWords(query);
  if (!q) return { status: 'not_found', product: null, candidates: [] };

  const exact = products.find((p) => normalizeWords(p.name) === q);
  if (exact) return { status: 'found', product: exact, candidates: [exact] };

  const aliasExact = products.find((p) =>
    parsedAliases(p).some((a) => normalizeWords(a) === q)
  );
  if (aliasExact) return { status: 'found', product: aliasExact, candidates: [aliasExact] };

  const scored = [];
  for (const product of products) {
    const names = [product.name, ...parsedAliases(product)].map(normalizeWords).filter(Boolean);
    let best = 0;
    for (const name of names) {
      if (name === q) best = 100;
      else if (name.startsWith(q)) best = Math.max(best, 80);
      else if (name.includes(q)) best = Math.max(best, 60);
      else if (q.includes(name) && name.length >= 3) best = Math.max(best, 50);
      else {
        const qWords = q.split(' ');
        const nameWords = name.split(' ');
        const overlap = qWords.filter((w) => nameWords.includes(w)).length;
        if (overlap > 0 && overlap === qWords.length) best = Math.max(best, 40);
      }
    }
    if (best > 0) scored.push({ product, score: best });
  }
  scored.sort((a, b) => b.score - a.score || a.product.name.localeCompare(b.product.name));
  const candidates = scored.map((s) => s.product);
  if (candidates.length === 0) return { status: 'not_found', product: null, candidates: [] };
  if (candidates.length > 1 && scored[0].score === scored[1].score) {
    return { status: 'ambiguous', product: null, candidates };
  }
  return { status: 'found', product: candidates[0], candidates };
}

/** Sort items by priority, then aisle/shelf order; unmapped items go last. */
export function compareByStoreLayout(a, b) {
  const priorityA = Number(a.priority ?? 2);
  const priorityB = Number(b.priority ?? 2);
  if (priorityA !== priorityB) return priorityA - priorityB;
  const aisleA = a.aisle_number == null ? Infinity : Number(a.aisle_number);
  const aisleB = b.aisle_number == null ? Infinity : Number(b.aisle_number);
  if (aisleA !== aisleB) return aisleA - aisleB;
  const shelfA = a.shelf_number == null ? Infinity : Number(a.shelf_number);
  const shelfB = b.shelf_number == null ? Infinity : Number(b.shelf_number);
  if (shelfA !== shelfB) return shelfA - shelfB;
  return String(a.name || '').localeCompare(String(b.name || ''));
}

/** Group items by their category (or 'Uncategorised') preserving input order. */
export function groupByCategory(items = []) {
  const groups = new Map();
  for (const item of items) {
    const key = item.category || 'Uncategorised';
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(item);
  }
  return Array.from(groups, ([category, entries]) => ({ category, items: entries }));
}
