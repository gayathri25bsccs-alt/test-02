/**
 * Saved store layouts are remembered offline, but shelves change in real stores.
 * Warn shoppers when a layout has not been reviewed recently.
 */
export const LAYOUT_MAX_AGE_DAYS = 30;

export function layoutAgeDays(updatedAt, now = new Date()) {
  const timestamp = Date.parse(String(updatedAt || ''));
  if (!Number.isFinite(timestamp)) return null;
  const nowMs = now instanceof Date ? now.getTime() : Date.parse(String(now));
  if (!Number.isFinite(nowMs)) return null;
  return Math.max(0, Math.floor((nowMs - timestamp) / 86400000));
}

export function isLayoutOutdated(updatedAt, now = new Date(), maxAgeDays = LAYOUT_MAX_AGE_DAYS) {
  const days = layoutAgeDays(updatedAt, now);
  return days != null && days > maxAgeDays;
}

export function layoutFreshnessWarning(updatedAt, now = new Date(), maxAgeDays = LAYOUT_MAX_AGE_DAYS) {
  const days = layoutAgeDays(updatedAt, now);
  if (days == null || days <= maxAgeDays) return null;
  return (
    `Caution: this saved layout was last updated ${days} days ago, more than ${maxAgeDays} days ago. ` +
    'Store shelves may have changed. Check with store staff or update the layout before relying on these directions.'
  );
}
