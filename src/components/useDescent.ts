'use client';

import { useCallback, useEffect, useRef, type RefObject } from 'react';

/** Wheel or finger travel, in px, from the hilltop to the camera. */
const TRAVEL = 2600;
const TOUCH_GAIN = 2.6;
/** The whole camera is in view from here, so the rest of the way finishes itself. */
const COMMIT = 0.7;

export interface Descent {
  /** Where the visitor has scrolled to, 0–1. The view eases after it. */
  target: number;
  /** Where the view is now, 0–1. */
  at: number;
}

/**
 * Scrolling as a flight path. The page itself never scrolls: wheel, touch and
 * keys move `target`, and once the camera is reached (`active` goes false) they
 * stop meaning anything, so there is no way to scroll back out.
 */
export function useDescent(active: boolean): { descent: RefObject<Descent>; land: () => void } {
  const descent = useRef<Descent>({ target: 0, at: 0 });
  const land = useCallback(() => void (descent.current.target = 1), []);

  useEffect(() => {
    if (!active) return;
    const move = (px: number) => {
      const d = descent.current;
      if (d.target >= 1) return;
      const next = Math.min(1, Math.max(0, d.target + px / TRAVEL));
      d.target = next > COMMIT ? 1 : next;
    };
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey) return; // pinch-zoom
      move(e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1));
    };
    let y: number | null = null;
    const onTouchStart = (e: TouchEvent) => void (y = e.touches.length === 1 ? e.touches[0].clientY : null);
    const onTouchMove = (e: TouchEvent) => {
      if (y === null || e.touches.length !== 1) return;
      const now = e.touches[0].clientY;
      move((y - now) * TOUCH_GAIN);
      y = now;
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if ((e.key === ' ' || e.key === 'Enter') && (e.target as HTMLElement).closest?.('button, a')) return;
      if (e.key === 'ArrowDown') move(TRAVEL / 6);
      else if (e.key === 'ArrowUp' || e.key === 'PageUp') move(-TRAVEL / 6);
      else if ([' ', 'Enter', 'PageDown', 'End', 'Escape'].includes(e.key)) land();
      else return;
      e.preventDefault();
    };
    window.addEventListener('wheel', onWheel, { passive: true });
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('keydown', onKey);
    };
  }, [active, land]);

  return { descent, land };
}
