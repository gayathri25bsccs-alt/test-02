export const normalizeWords = (value) =>
  String(value || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const CONFIRM_KEYWORDS = ['confirm', 'picked up', 'collected', 'i have it', 'got it', 'i have', 'done'];

/**
 * Verifies an explicit spoken pickup confirmation.
 * A mere mention of an item name, "yes" alone, or stray speech is NEVER accepted.
 */
export function verifySpokenPickup(transcript, expectedItemName) {
  const text = normalizeWords(transcript);
  if (!text) return { confirmed: false, reason: 'empty' };
  const hasKeyword = CONFIRM_KEYWORDS.some((kw) => text.includes(kw));
  if (!hasKeyword) return { confirmed: false, reason: 'no_explicit_confirmation' };

  if (expectedItemName) {
    const item = normalizeWords(expectedItemName);
    const nameWords = item.split(' ').filter(Boolean);
    const mentionsItem = text.includes(item) || nameWords.every((w) => text.includes(w));
    const explicitGeneric =
      /^confirm pickup$|^yes confirm pickup$|^i have it$|^got it$|^mark (?:the )?(?:current |next )?item as picked up$/.test(text);
    if (!mentionsItem && !explicitGeneric) {
      return { confirmed: false, reason: 'item_mismatch' };
    }
  }
  return { confirmed: true };
}
