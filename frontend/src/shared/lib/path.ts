/** Measuring and walking a road path. */
import type { Leg, Position } from '@/shared/api/contract';
import { METRES_PER_UNIT, toPoint, toPosition, type Point } from './city-plan';

export type Path = { points: Point[]; lengths: number[]; total: number };

export function makePath(points: Point[]): Path {
  const lengths = [0];
  for (let i = 1; i < points.length; i++) {
    lengths.push(
      lengths[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]),
    );
  }
  return { points, lengths, total: lengths[lengths.length - 1] };
}

export const pathOf = (positions: Position[]) => makePath(positions.map(toPoint));

/** Point, compass heading in degrees and the index of the next vertex, `d` units along. */
export function along(path: Path, d: number) {
  const { points, lengths, total } = path;
  const at = Math.max(0, Math.min(total, d));
  let i = 1;
  while (i < points.length - 1 && lengths[i] < at) i++;
  const a = points[Math.max(0, i - 1)];
  const b = points[Math.min(points.length - 1, i)];
  const t = (at - lengths[i - 1]) / (lengths[i] - lengths[i - 1] || 1) || 0;
  const point: Point = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const heading = ((Math.atan2(b[0] - a[0], -(b[1] - a[1])) * 180) / Math.PI + 360) % 360;
  return { point, heading, next: i };
}

/** Routes end on the street, which can be half a block from a pin. */
export const NEAR_METRES = 300;

/** Share of a leg already driven at time `now`, from 0 to 1. */
export const legProgress = (leg: Leg, now: number) =>
  Math.max(0, Math.min(1, (now - leg.startedAt) / Math.max(1, leg.duration)));

export function legPosition(leg: Leg, now: number) {
  const path = pathOf(leg.points);
  const { point, heading } = along(path, legProgress(leg, now) * path.total);
  return { position: toPosition(point), heading };
}

/** The speed every demo drive assumes: 30 km/h. */
export const METRES_PER_SECOND = 30 / 3.6;

/** Road seconds still to drive at time `now`, worked out from the saved start time. */
export const etaSeconds = (leg: Leg, now: number) =>
  ((1 - legProgress(leg, now)) * pathOf(leg.points).total * METRES_PER_UNIT) / METRES_PER_SECOND;

export const metresBetween = (a: Position, b: Position) => {
  const p = toPoint(a);
  const q = toPoint(b);
  return Math.hypot(p[0] - q[0], p[1] - q[1]) * METRES_PER_UNIT;
};

/** The next real turn ahead, for the driver's turn box. */
export function nextTurn(path: Path, travelled: number) {
  const { points, lengths } = path;
  const dir = (i: number): Point => {
    const l = lengths[i] - lengths[i - 1] || 1;
    return [(points[i][0] - points[i - 1][0]) / l, (points[i][1] - points[i - 1][1]) / l];
  };
  for (let i = 1; i < points.length - 1; i++) {
    if (lengths[i] <= travelled + 0.3) continue;
    let j = i + 1;
    while (j < points.length - 1 && lengths[j] - lengths[i] < 3.2) j++;
    const a = dir(i);
    const b = dir(j);
    const cross = a[0] * b[1] - a[1] * b[0];
    if (Math.abs(cross) > 0.6) {
      return {
        side: cross < 0 ? ('left' as const) : ('right' as const),
        metres: (lengths[i] - travelled) * METRES_PER_UNIT,
      };
    }
  }
  return { side: 'ahead' as const, metres: (path.total - travelled) * METRES_PER_UNIT };
}
