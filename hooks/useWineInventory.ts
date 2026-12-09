'use client';

import { useCallback, useEffect, useState } from 'react';
import type { Person, TastingInput, CellarStorage, FridgeInput } from '@/types/database';
import type { Wine, WineFormData } from '@/types/wine';
import { readResponse } from '@/lib/client-api';
import { sanitizeWinePayload } from '@/utils/sanitizeWine';
import { applyShelfLevels, type ShelfLevel } from '@/lib/shelf-order';

// Last loaded cellar per data source. Pages that switch with client-side navigation show this
// at once and refresh it quietly in the background. Sign-out and cellar switches reload the page,
// which clears it.
type InventorySnapshot = { wines: Wine[]; people: Person[]; storage: CellarStorage; isOwner: boolean };
const inventoryCache = new Map<string, InventorySnapshot>();

export function useWineInventory(dataSource: string) {
  const cached = inventoryCache.get(dataSource);
  const [wines, setWines] = useState<Wine[]>(cached?.wines ?? []);
  const [people, setPeople] = useState<Person[]>(cached?.people ?? []);
  const [storage, setStorage] = useState<CellarStorage>(cached?.storage ?? { fridges: [], locations: [] });
  const [isOwner, setIsOwner] = useState(cached?.isOwner ?? false);
  const [loading, setLoading] = useState(!cached);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    let disposed = false;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    const quiet = inventoryCache.has(dataSource) && revision === 0;
    if (!quiet) setLoading(true);
    setError('');
    Promise.all([
      fetch(`/api/wines?dataSource=${encodeURIComponent(dataSource)}`, { signal: controller.signal, cache: 'no-store' }).then(response => readResponse<Wine[]>(response)),
      fetch(`/api/cellar/people?dataSource=${encodeURIComponent(dataSource)}`, { signal: controller.signal, cache: 'no-store' }).then(response => readResponse<{ people: Person[]; isOwner: boolean }>(response)),
      fetch(`/api/cellar/storage?dataSource=${encodeURIComponent(dataSource)}`, { signal: controller.signal, cache: 'no-store' }).then(response => readResponse<CellarStorage>(response)),
    ]).then(([data, roster, storageData]) => { if (!disposed) { setWines(data); setPeople(roster.people); setIsOwner(roster.isOwner); setStorage(storageData); } })
      .catch(error => { if (quiet) return; if (!controller.signal.aborted) setError(error.message || 'Unable to load your wines.'); else if (!disposed) setError('Loading took too long. Please try again.'); })
      .finally(() => { clearTimeout(timeout); if (!disposed) setLoading(false); });
    return () => { disposed = true; clearTimeout(timeout); controller.abort(); };
  }, [dataSource, revision]);
  useEffect(() => {
    if (!loading && !error) inventoryCache.set(dataSource, { wines, people, storage, isOwner });
  }, [dataSource, loading, error, wines, people, storage, isOwner]);
  const endpoint = useCallback((id: string, suffix = '') => `/api/wines/${encodeURIComponent(id)}${suffix}?dataSource=${encodeURIComponent(dataSource)}`, [dataSource]);
  const onAdd = async (wine: WineFormData) => {
    const response = await fetch('/api/wines', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...sanitizeWinePayload(wine), dataSource }) });
    const saved = await readResponse<Wine>(response);
    setWines(previous => [saved, ...previous]);
  };
  const onUpdate = async (wine: Wine) => {
    const response = await fetch(endpoint(wine.id), { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...sanitizeWinePayload(wine), bottle_image: wine.bottle_image || null }) });
    const saved = await readResponse<Wine>(response);
    setWines(previous => previous.map(item => item.id === saved.id ? saved : item));
  };
  const onDelete = async (id: string) => {
    // Drop it from the cache first: the delete may finish after this page has unmounted.
    const snapshot = inventoryCache.get(dataSource);
    if (snapshot) inventoryCache.set(dataSource, { ...snapshot, wines: snapshot.wines.filter(item => item.id !== id) });
    // keepalive lets a delete committed while the page is closing still reach the server.
    await readResponse(await fetch(endpoint(id), { method: 'DELETE', keepalive: true }));
    setWines(previous => previous.filter(item => item.id !== id));
  };
  const onConsume = async (wine: Wine, input: TastingInput) => {
    const response = await fetch(endpoint(wine.id, '/consume'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input) });
    const changed = await readResponse<Wine[]>(response);
    setWines(previous => {
      const byId = new Map(previous.map(item => [item.id, item]));
      changed.forEach(item => byId.set(item.id, item));
      return Array.from(byId.values());
    });
  };
  const onReview = async (id: string, rating: number | null, comment: string) => {
    const response = await fetch(endpoint(id, '/review'), { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ rating, comment }) });
    const saved = await readResponse<{ myRating: number | null; myComment: string }>(response);
    setWines(previous => previous.map(wine => wine.id === id ? { ...wine, ...saved } : wine));
  };
  const onAddParticipants = async (id: string, personIds: string[]) => {
    const response = await fetch(endpoint(id, '/participants'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ personIds }) });
    const saved = await readResponse<Wine>(response);
    setWines(previous => previous.map(wine => wine.id === id ? saved : wine));
  };
  const onAddPerson = async (name: string, email: string) => {
    const response = await fetch(`/api/cellar/people?dataSource=${encodeURIComponent(dataSource)}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, email }) });
    const result = await readResponse<{ people: Person[]; isOwner: boolean; invitationSent: boolean; warning: string }>(response);
    setPeople(result.people); setIsOwner(result.isOwner);
    return result;
  };
  const mutateFridge = async (method: 'POST' | 'DELETE', input: FridgeInput | { id: string }) => {
    const response = await fetch(`/api/cellar/storage?dataSource=${encodeURIComponent(dataSource)}`, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input) });
    const result = await readResponse<CellarStorage & { wines: Wine[] }>(response);
    setStorage({ fridges: result.fridges, locations: result.locations });
    setWines(result.wines);
  };
  const onArrange = async (levels: ShelfLevel[]) => {
    const previous = wines;
    setWines(current => applyShelfLevels(current, levels));
    try {
      const response = await fetch(`/api/cellar/storage/arrangement?dataSource=${encodeURIComponent(dataSource)}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ levels }) });
      setWines((await readResponse<{ wines: Wine[] }>(response)).wines);
    } catch (error) { setWines(previous); throw error; }
  };
  return { wines, people, storage, onArrange, onSaveFridge: (input: FridgeInput) => mutateFridge('POST', input), onDeleteFridge: (id: string) => mutateFridge('DELETE', { id }), isOwner, onReview, onAddParticipants, onAddPerson, loading, error, onRetry: () => setRevision(value => value + 1), onAdd, onUpdate, onDelete, onConsume };
}
