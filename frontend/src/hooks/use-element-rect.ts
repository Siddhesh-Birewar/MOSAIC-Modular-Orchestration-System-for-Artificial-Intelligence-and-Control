'use client';

import { useEffect, useState } from 'react';

export interface Rect {
  left: number;
  top: number;
  width: number;
  height: number;
}

/**
 * Tracks where a placeholder element sits so the single persistent avatar layer can cover it.
 * `layoutKey` re-measures when the surrounding layout changes without resizing the placeholder.
 */
export function useElementRect(element: HTMLElement | null, layoutKey: string): Rect | null {
  const [rect, setRect] = useState<Rect | null>(null);

  useEffect(() => {
    if (!element) {
      setRect(null);
      return;
    }
    const measure = () => {
      const bounds = element.getBoundingClientRect();
      setRect((current) => {
        if (
          current &&
          current.left === bounds.left &&
          current.top === bounds.top &&
          current.width === bounds.width &&
          current.height === bounds.height
        ) {
          return current;
        }
        return { left: bounds.left, top: bounds.top, width: bounds.width, height: bounds.height };
      });
    };
    let frame = 0;
    const scheduleMeasure = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    };
    measure();
    const observer = new ResizeObserver(scheduleMeasure);
    observer.observe(element);
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, true);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', measure, true);
    };
  }, [element, layoutKey]);

  return rect;
}
