/** The road being driven. When it changes, the old one fades and the new one draws from the ambulance. */
import type { Leg } from '@/shared/api/contract';
import type { Point } from '@/shared/lib/city-plan';
import { along, legProgress, pathOf } from '@/shared/lib/path';

const DRAW_MS = 400;
const keyOf = (leg: Leg | null) => (leg ? JSON.stringify([leg.points[0], leg.points.at(-1)]) : '');

export function createRoad() {
  let now: Leg | null = null;
  let old: Leg | null = null;
  let since = 0;

  return function draw(
    k: CanvasRenderingContext2D,
    route: Leg | null,
    to: (p: Point) => Point,
    style: { colour: string; width: number; calm: boolean },
    time: number,
  ) {
    if (keyOf(route) !== keyOf(now)) {
      old = now;
      since = time;
    }
    now = route;
    const f = style.calm ? 1 : Math.min(1, (time - since) / DRAW_MS);
    const line = (leg: Leg, alpha: number, share: number) => {
      const path = pathOf(leg.points);
      const from = legProgress(leg, Date.now()) * path.total;
      const end = from + (path.total - from) * share;
      const start = along(path, from);
      const stop = along(path, end);
      k.globalAlpha = alpha;
      k.beginPath();
      k.moveTo(...to(start.point));
      for (let i = start.next; i < path.points.length && path.lengths[i] < end; i++)
        k.lineTo(...to(path.points[i]));
      k.lineTo(...to(stop.point));
      k.stroke();
      k.globalAlpha = 1;
    };
    k.strokeStyle = style.colour;
    k.lineWidth = style.width;
    k.lineJoin = k.lineCap = 'round';
    if (now) {
      // the part already driven stays, faded
      const path = pathOf(now.points);
      const gone = legProgress(now, Date.now()) * path.total;
      const here = along(path, gone);
      k.globalAlpha = 0.25;
      k.beginPath();
      k.moveTo(...to(path.points[0]));
      for (let i = 1; i < here.next; i++) k.lineTo(...to(path.points[i]));
      k.lineTo(...to(here.point));
      k.stroke();
      k.globalAlpha = 1;
    }
    if (old && f < 1) line(old, 1 - f, 1);
    if (now) line(now, 1, f);
  };
}
