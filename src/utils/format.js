export const formatDistance = (meters) => {
  if (meters == null || !Number.isFinite(meters)) return 'distance unknown';
  if (meters < 1) return 'less than 1 metre';
  return `${Math.round(meters)} ${Math.round(meters) === 1 ? 'metre' : 'metres'}`;
};

export const formatListSummary = (items = []) => {
  const remaining = items.filter((i) => !i.completed);
  const completed = items.filter((i) => i.completed);
  if (remaining.length === 0) {
    return completed.length === 0
      ? 'Your shopping list is empty. Say Add milk to my list, or use the Add Item button.'
      : `All ${completed.length} items are collected. Shopping complete.`;
  }
  const names = remaining.map((i) => `${i.name}${i.quantity && i.quantity !== '1' ? `, quantity ${i.quantity}` : ''}`);
  return `${remaining.length} ${remaining.length === 1 ? 'item' : 'items'} remaining: ${names.join('; ')}.`;
};

export const formatStoreAnnouncement = (store) =>
  store
    ? `${store.name}, located at ${store.address}. ${store.aisle_count} aisles and ${store.product_count} mapped products available.`
    : 'No store selected.';

export const formatLocation = (item) =>
  item?.aisle_number != null
    ? `Aisle ${item.aisle_number}, Shelf ${item.shelf_number ?? 'not set'}`
    : 'Location not mapped for this store';

export const formatCompletionSummary = (items = [], storeName = '') => {
  const total = items.length;
  const completed = items.filter((i) => i.completed);
  const remaining = items.filter((i) => !i.completed);
  const storePart = storeName ? ` at ${storeName}` : '';
  if (total === 0) return 'Your shopping list is empty.';
  if (remaining.length > 0) {
    return `Shopping progress${storePart}: ${completed.length} of ${total} collected. ${remaining.length} remaining: ${remaining.map((i) => i.name).join(', ')}.`;
  }
  return `Shopping complete${storePart}. All ${total} ${total === 1 ? 'item' : 'items'} collected: ${completed.map((i) => i.name).join(', ')}. Great job.`;
};

export const describeError = (error) => {
  if (!error) return 'Something went wrong. Please try again.';
  if (error.message) return error.message;
  return String(error);
};
