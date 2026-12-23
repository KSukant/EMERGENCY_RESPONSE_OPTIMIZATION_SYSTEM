/** Made-up street names for the model city, used for addresses and for typing a place. */
import type { Position } from '@/shared/api/contract';
import { coast, toPoint, toPosition, XS, ZS } from './city-plan';

const ordinal = (n: number) =>
  `${n}${['th', 'st', 'nd', 'rd'][n % 10 > 3 || Math.floor(n / 10) === 1 ? 0 : n % 10]}`;
const name = (xi: number, zi: number) => `${ordinal(zi + 1)} Cross, near ${ordinal(xi + 10)} Street`;
const nearest = (list: number[], v: number) =>
  list.reduce((best, q, i) => (Math.abs(q - v) < Math.abs(list[best] - v) ? i : best), 0);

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
