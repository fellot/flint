'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { useSommelierAvatar } from './SommelierAvatarContext';

type Position = { x: number; y: number };
// Matches the CSS: a large figure on wider screens, a 60px round button on phones.
const fullSize = { width: 96, height: 128 };
const phoneSize = { width: 60, height: 60 };
const petSize = () => window.matchMedia('(max-width: 760px)').matches ? phoneSize : fullSize;
const margin = 12;
const storageKey = 'flint.sommelier-pet.position.v1';

function bounds() {
  const size = petSize();
  return { x: Math.max(margin, document.documentElement.clientWidth - size.width - margin), y: Math.max(margin, document.documentElement.clientHeight - size.height - margin) };
}
function clamp(position: Position): Position {
  const max = bounds();
  return { x: Math.max(margin, Math.min(position.x, max.x)), y: Math.max(margin, Math.min(position.y, max.y)) };
}
function remember(position: Position) {
  const max = bounds();
  try { localStorage.setItem(storageKey, JSON.stringify({ x: (position.x - margin) / Math.max(1, max.x - margin), y: (position.y - margin) / Math.max(1, max.y - margin) })); } catch { /* Placement still works when storage is unavailable. */ }
}

export default function SommelierPet({ open, onOpen, locale = 'en' }: { open: boolean; onOpen: () => void; locale?: 'en' | 'pt' }) {
  const pt = locale === 'pt';
  const { avatar } = useSommelierAvatar();
  const hintId = useId();
  const button = useRef<HTMLButtonElement>(null);
  const [position, setPosition] = useState<Position | null>(null);
  const [dragging, setDragging] = useState(false);
  const drag = useRef<{ pointer: number; start: Position; origin: Position; moved: boolean } | null>(null);
  const suppressClick = useRef(false);
  const wasOpen = useRef(open);

  useEffect(() => {
    const restore = () => {
      const max = bounds();
      let next = { x: max.x - 8, y: max.y - 8 };
      try {
        const saved = JSON.parse(localStorage.getItem(storageKey) || 'null');
        if (saved && Number.isFinite(saved.x) && Number.isFinite(saved.y)) next = { x: margin + saved.x * (max.x - margin), y: margin + saved.y * (max.y - margin) };
      } catch { /* Ignore a stale or unavailable preference. */ }
      setPosition(clamp(next));
    };
    restore();
    window.addEventListener('resize', restore);
    return () => window.removeEventListener('resize', restore);
  }, []);

  useEffect(() => {
    if (wasOpen.current && !open) button.current?.focus({ preventScroll: true });
    wasOpen.current = open;
  }, [open]);

  return <>
    <button ref={button} type="button" className={`sommelier-pet ${dragging ? 'is-dragging' : ''}`}
      style={{ ...(position ? { left: position.x, top: position.y, right: 'auto', bottom: 'auto' } : {}), visibility: open ? 'hidden' : 'visible' }}
      aria-label={pt ? 'Conversar com o sommelier' : 'Chat with your sommelier'} aria-describedby={hintId} aria-haspopup="dialog"
      onPointerDown={event => {
        if (!event.isPrimary || event.button !== 0) return;
        const rect = event.currentTarget.getBoundingClientRect();
        drag.current = { pointer: event.pointerId, start: { x: event.clientX, y: event.clientY }, origin: { x: rect.left, y: rect.top }, moved: false };
        suppressClick.current = false;
        event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerMove={event => {
        const current = drag.current;
        if (!current || current.pointer !== event.pointerId) return;
        const dx = event.clientX - current.start.x, dy = event.clientY - current.start.y;
        if (!current.moved && Math.hypot(dx, dy) < 6) return;
        current.moved = true; suppressClick.current = true; setDragging(true);
        setPosition(clamp({ x: current.origin.x + dx, y: current.origin.y + dy }));
      }}
      onPointerUp={event => {
        const current = drag.current;
        if (!current || current.pointer !== event.pointerId) return;
        if (current.moved) {
          const next = clamp({ x: current.origin.x + event.clientX - current.start.x, y: current.origin.y + event.clientY - current.start.y });
          setPosition(next); remember(next);
        }
        drag.current = null; setDragging(false);
        event.currentTarget.releasePointerCapture(event.pointerId);
      }}
      onPointerCancel={() => { if (drag.current) setPosition(clamp(drag.current.origin)); drag.current = null; suppressClick.current = true; setDragging(false); }}
      onLostPointerCapture={() => { drag.current = null; setDragging(false); }}
      onClick={() => { if (!suppressClick.current) onOpen(); suppressClick.current = false; }}
      onKeyDown={event => {
        if (event.key === 'Enter' || event.key === ' ') suppressClick.current = false;
        if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) return;
        event.preventDefault();
        const rect = event.currentTarget.getBoundingClientRect();
        const step = event.shiftKey ? 40 : 16;
        const next = clamp({ x: rect.left + (event.key === 'ArrowLeft' ? -step : event.key === 'ArrowRight' ? step : 0), y: rect.top + (event.key === 'ArrowUp' ? -step : event.key === 'ArrowDown' ? step : 0) });
        setPosition(next); remember(next);
      }}>
      <span className="sommelier-pet-bubble" aria-hidden="true">{pt ? 'Uma boa garrafa?' : 'Something good?'}</span>
      <img className="sommelier-pet-character" src={avatar.image} width={96} height={112} alt="" draggable={false} aria-hidden="true" />
      <span className="sommelier-pet-label">Sommelier</span>
    </button>
    <span id={hintId} className="sr-only">{pt ? 'Arraste para mover, ou use as setas quando selecionado. Enter abre a conversa.' : 'Drag to move, or use arrow keys while focused. Press Enter to open the chat.'}</span>
  </>;
}
