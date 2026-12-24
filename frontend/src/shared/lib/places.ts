/** Made-up street names for the model city, used for addresses and for typing a place. */
import type { Position } from '@/shared/api/contract';
import { AVENUE, coast, METRES_PER_UNIT, toPoint, toPosition, XS, ZS } from './city-plan';

const ordinal = (n: number) =>
  `${n}${['th', 'st', 'nd', 'rd'][n % 10 > 3 || Math.floor(n / 10) === 1 ? 0 : n % 10]}`;
export const crossName = (zi: number) => `${ordinal(zi + 1)} Cross`;
export const streetName = (xi: number) => `${ordinal(xi + 10)} Street`;
const name = (xi: number, zi: number) => `${crossName(zi)}, near ${streetName(xi)}`;
const nearest = (list: number[], v: number) =>
  list.reduce((best, q, i) => (Math.abs(q - v) < Math.abs(list[best] - v) ? i : best), 0);

export const MAIN_ROAD = 'Harbour Avenue';

/** The wide road across the city, and how far off it a place is. */
export function mainRoad(p: Position) {
  const [x, z] = toPoint(p);
  const [[ax, az], [bx, bz]] = AVENUE;
  const [dx, dz] = [bx - ax, bz - az];
  const share = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
  const metres = Math.hypot(x - ax - share * dx, z - az - share * dz) * METRES_PER_UNIT;
  return { name: MAIN_ROAD, metres: Math.round(metres / 20) * 20 };
}

export function addressFor(p: Position) {
  const [x, z] = toPoint(p);
  return name(nearest(XS, x), nearest(ZS, z));
}

export const PLACES = XS.flatMap((x, xi) =>
  ZS.filter((z) => x < coast(z) - 4).map((z) => ({
    name: name(xi, ZS.indexOf(z)),
    position: toPosition([x, z]),
  })),
);

export const findPlace = (typed: string) => {
  const q = typed.trim().toLowerCase();
  if (q.length < 3) return undefined;
  const matches = PLACES.filter((p) => p.name.toLowerCase().startsWith(q));
  return matches.find((p) => p.name.toLowerCase() === q) ?? (matches.length === 1 ? matches[0] : undefined);
};
