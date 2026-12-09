'use client';

import { useEffect, useRef, useState } from 'react';
import type { StorageLocation } from '@/types/database';
import type { Wine } from '@/types/wine';
import { shelfWines } from '@/lib/shelf-order';
import { styleFamily } from '@/utils/cellar';

const MAX_ICONS = 12;
type Drop = { label: string; index: number };
type Drag = { id: string; pointer: number; startX: number; startY: number; active: boolean };

/**
 * One fridge's levels. Each wine is a group of bottle icons: hover, focus or tap shows its name;
 * drag (mouse or touch) moves it within a level or to another level; arrow keys do the same.
 */
export default function FridgeShelves({ levels, wines, pt, disabled, onMove }: {
  levels: StorageLocation[]; wines: Wine[]; pt: boolean; disabled?: boolean;
  onMove: (wineId: string, toLabel: string, index: number) => void;
}) {
  const [selected, setSelected] = useState<string | null>(null);
  const [dragging, setDragging] = useState<string | null>(null);
  const [drop, setDrop] = useState<Drop | null>(null);
  const [ghost, setGhost] = useState<{ x: number; y: number } | null>(null);
  const drag = useRef<Drag | null>(null);
  const dropRef = useRef<Drop | null>(null);
  const refocus = useRef<string | null>(null);
  const container = useRef<HTMLDivElement>(null);
  const shelves = levels.map(level => ({ level, wines: shelfWines(wines, level.label) }));

  useEffect(() => {
    if (!selected) return;
    const close = (event: PointerEvent) => { if (!(event.target as Element)?.closest?.('.shelf-wine')) setSelected(null); };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, [selected]);

  // Keyboard moves can remount the button on another level; keep focus on it.
  useEffect(() => {
    if (!refocus.current) return;
    container.current?.querySelector<HTMLElement>(`[data-wine-id="${CSS.escape(refocus.current)}"]`)?.focus();
    refocus.current = null;
  }, [wines]);

  // Where would the dragged wine land for this pointer position?
  function dropAt(x: number, y: number): Drop | null {
    const row = document.elementFromPoint(x, y)?.closest<HTMLElement>('.fridge-shelf[data-label]');
    if (!row || !container.current?.contains(row)) return null;
    const items = Array.from(row.querySelectorAll<HTMLElement>('.shelf-wine'));
    let index = 0;
    for (const item of items) {
      const rect = item.getBoundingClientRect();
      const before = y < rect.top || (y <= rect.bottom && x < rect.left + rect.width / 2);
      if (before) break;
      index += 1;
    }
    return { label: row.dataset.label!, index };
  }

  function finish(commit: boolean) {
    const current = drag.current;
    drag.current = null;
    const target = dropRef.current;
    dropRef.current = null;
    if (current?.active && commit && target) onMove(current.id, target.label, target.index);
    setDragging(null); setDrop(null); setGhost(null);
  }

  function keyMove(event: React.KeyboardEvent, wine: Wine, shelfIndex: number, position: number) {
    const keys: Record<string, [number, number]> = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] };
    const step = keys[event.key];
    if (!step || disabled) return;
    event.preventDefault();
    refocus.current = wine.id;
    const [levelStep, positionStep] = step;
    if (levelStep) {
      const target = shelves[shelfIndex + levelStep];
      if (target) onMove(wine.id, target.level.label, Math.min(position, target.wines.length));
    } else {
      const next = position + positionStep;
      if (next >= 0 && next < shelves[shelfIndex].wines.length) onMove(wine.id, wine.location, positionStep > 0 ? next + 1 : next);
    }
    setSelected(wine.id);
  }

  const draggedWine = dragging ? wines.find(wine => wine.id === dragging) : undefined;
  return <div ref={container} className={`fridge-shelves ${dragging ? 'is-dragging' : ''}`}>
    {shelves.map(({ level, wines: onShelf }, shelfIndex) => {
      const count = onShelf.reduce((sum, wine) => sum + wine.quantity, 0);
      const marker = drop?.label === level.label ? drop.index : -1;
      return <div className={`fridge-shelf ${marker !== -1 ? 'is-drop-target' : ''}`} data-label={level.label} key={level.label}>
        <strong>L{level.level}</strong>
        <div className="shelf-bottles" role="list" aria-label={`L${level.level}`}>
          {onShelf.map((wine, position) => <div role="listitem" key={wine.id} className="shelf-slot">
            {marker === position && <span className="shelf-drop-marker" aria-hidden="true" />}
            <button type="button" className={`shelf-wine style-${styleFamily(wine.style)} ${selected === wine.id ? 'is-selected' : ''} ${dragging === wine.id ? 'is-dragged' : ''}`}
              disabled={disabled} data-wine-id={wine.id}
              aria-label={`${wine.bottle}${wine.vintage ? ` ${wine.vintage}` : ''}, ${wine.quantity} ${pt ? (wine.quantity === 1 ? 'garrafa' : 'garrafas') : (wine.quantity === 1 ? 'bottle' : 'bottles')}. ${pt ? 'Arraste ou use as setas para mover.' : 'Drag or use the arrow keys to move.'}`}
              onFocus={() => setSelected(wine.id)}
              onKeyDown={event => keyMove(event, wine, shelfIndex, position)}
              onPointerDown={event => {
                if (disabled || !event.isPrimary || event.button !== 0) return;
                drag.current = { id: wine.id, pointer: event.pointerId, startX: event.clientX, startY: event.clientY, active: false };
                event.currentTarget.setPointerCapture(event.pointerId);
              }}
              onPointerMove={event => {
                const current = drag.current;
                if (!current || current.pointer !== event.pointerId) return;
                if (!current.active) {
                  if (Math.hypot(event.clientX - current.startX, event.clientY - current.startY) < 6) return;
                  current.active = true; setDragging(current.id); setSelected(null);
                }
                setGhost({ x: event.clientX, y: event.clientY });
                dropRef.current = dropAt(event.clientX, event.clientY);
                setDrop(dropRef.current);
              }}
              onPointerUp={event => {
                const current = drag.current;
                if (!current || current.pointer !== event.pointerId) return;
                if (!current.active) setSelected(wine.id);
                finish(true);
              }}
              onPointerCancel={() => finish(false)}>
              {Array.from({ length: Math.min(wine.quantity, MAX_ICONS) }, (_, i) => <i key={i} />)}
              {wine.quantity > MAX_ICONS && <small>+{wine.quantity - MAX_ICONS}</small>}
              <span className="shelf-tip" role="tooltip"><b>{wine.bottle}</b>{[wine.vintage || 'NV', `${wine.quantity} ${pt ? (wine.quantity === 1 ? 'garrafa' : 'garrafas') : (wine.quantity === 1 ? 'bottle' : 'bottles')}`].join(' · ')}</span>
            </button>
          </div>)}
          {marker === onShelf.length && <span className="shelf-drop-marker" aria-hidden="true" />}
          {!onShelf.length && marker === -1 && <span className="shelf-empty">{pt ? 'Vazio' : 'Empty'}</span>}
        </div>
        <span className="shelf-count">{count} {pt ? (count === 1 ? 'garrafa' : 'garrafas') : (count === 1 ? 'bottle' : 'bottles')}</span>
      </div>;
    })}
    {draggedWine && ghost && <div className="shelf-ghost" style={{ left: ghost.x, top: ghost.y }} aria-hidden="true">{draggedWine.bottle}</div>}
  </div>;
}
