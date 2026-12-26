/**
 * Picks a product using weighted random selection based on `popupPriority` (0–10).
 * - Products with priority 0 are excluded.
 * - Missing/null priority defaults to 5.
 * - Returns null when the list is empty or all products have priority 0.
 */
export function pickWeightedProduct<T extends { popupPriority?: number | null }>(
  items: T[],
  rng: () => number = Math.random
): T | null {
  if (items.length === 0) return null;

  const weights = items.map((item) => {
    const raw = item.popupPriority ?? 5;
    if (!Number.isFinite(raw)) return 5;
    return Math.max(0, Math.min(10, Math.floor(raw)));
  });

  const totalWeight = weights.reduce((sum, w) => sum + w, 0);
  if (totalWeight <= 0) return null;

  let threshold = rng() * totalWeight;
  for (let i = 0; i < items.length; i++) {
    threshold -= weights[i];
    if (threshold < 0) {
      return items[i];
    }
  }

  for (let i = items.length - 1; i >= 0; i--) {
    if (weights[i] > 0) return items[i];
  }
  return null;
}
