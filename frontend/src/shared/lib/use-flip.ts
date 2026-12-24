import { useLayoutEffect, useRef } from 'react';

const EASE = 'cubic-bezier(0.3, 0.7, 0.2, 1)';

/**
 * Rows glide to their new place when a list changes order, and a new row slides in.
 * Put the ref on the list and `data-flip={id}` on each row. `order` is the ids joined.
 */
export function useFlip<T extends HTMLElement>(order: string) {
  const box = useRef<T>(null);
  const last = useRef<Map<string, number> | null>(null);
  useLayoutEffect(() => {
    const before = last.current;
    const now = new Map<string, number>();
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    for (const row of box.current?.querySelectorAll<HTMLElement>('[data-flip]') ?? []) {
      const id = row.dataset.flip!;
      const was = before?.get(id);
      now.set(id, row.offsetTop);
      if (calm || !before) continue;
      if (was === undefined)
        row.animate(
          { transform: ['translateY(-16px)', 'none'], opacity: [0, 1] },
          { duration: 320, easing: EASE },
        );
      else if (was !== row.offsetTop)
        row.animate(
          { transform: [`translateY(${was - row.offsetTop}px)`, 'none'] },
          { duration: 320, easing: EASE },
        );
    }
    last.current = now;
  }, [order]);
  return box;
}
