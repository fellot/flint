import type { Wine } from '@/types/wine';
import { WineValidationError } from '@/lib/wine-data';

export type ShelfLevel = { label: string; wineIds: string[] };

/** Wines in stock on one fridge level, in shelf order: positioned wines first, then the rest alphabetically. */
export function shelfWines(wines: Wine[], label: string): Wine[] {
  return wines.filter(wine => wine.location === label && wine.status === 'in_cellar' && wine.quantity > 0)
    .sort((a, b) => {
      const pa = a.shelfPosition ?? Number.POSITIVE_INFINITY, pb = b.shelfPosition ?? Number.POSITIVE_INFINITY;
      return pa !== pb ? pa - pb : a.bottle.localeCompare(b.bottle) || a.id.localeCompare(b.id);
    });
}

/**
 * Moves one wine to `index` on `toLabel` and returns only the levels that changed,
 * each with its complete new order. Returns [] when nothing moves.
 */
export function moveOnShelf(wines: Wine[], wineId: string, toLabel: string, index: number): ShelfLevel[] {
  const wine = wines.find(item => item.id === wineId);
  if (!wine) return [];
  const fromLabel = wine.location;
  const source = shelfWines(wines, fromLabel).map(item => item.id);
  const target = fromLabel === toLabel ? source : shelfWines(wines, toLabel).map(item => item.id);
  const from = source.indexOf(wineId);
  const without = target.filter(id => id !== wineId);
  let at = Math.max(0, Math.min(index, target.length));
  if (fromLabel === toLabel && from !== -1 && from < at) at -= 1;
  at = Math.min(at, without.length);
  const next = [...without.slice(0, at), wineId, ...without.slice(at)];
  if (fromLabel === toLabel) return next.join() === source.join() ? [] : [{ label: toLabel, wineIds: next }];
  return [{ label: fromLabel, wineIds: source.filter(id => id !== wineId) }, { label: toLabel, wineIds: next }];
}

/** Applies saved levels to a wine list locally (optimistic update). */
export function applyShelfLevels(wines: Wine[], levels: ShelfLevel[]): Wine[] {
  const placement = new Map<string, { location: string; shelfPosition: number }>();
  levels.forEach(level => level.wineIds.forEach((id, position) => placement.set(id, { location: level.label, shelfPosition: position })));
  return wines.map(wine => placement.has(wine.id) ? { ...wine, ...placement.get(wine.id)! } : wine);
}

export function shelfArrangementInput(body: unknown): ShelfLevel[] {
  const levels = (body as { levels?: unknown } | null)?.levels;
  if (!Array.isArray(levels) || !levels.length || levels.length > 2) throw new WineValidationError('Send the one or two fridge levels that changed.');
  const seen = new Set<string>();
  return levels.map(level => {
    const { label, wineIds } = (level ?? {}) as { label?: unknown; wineIds?: unknown };
    if (typeof label !== 'string' || !label.trim() || label.length > 200) throw new WineValidationError('Choose a valid fridge level.');
    if (!Array.isArray(wineIds) || wineIds.length > 500) throw new WineValidationError('A fridge level can hold up to 500 wines.');
    for (const id of wineIds) {
      if (typeof id !== 'string' || !id || id.length > 100 || seen.has(id)) throw new WineValidationError('Each wine can appear on one level only.');
      seen.add(id);
    }
    return { label, wineIds: wineIds as string[] };
  });
}
