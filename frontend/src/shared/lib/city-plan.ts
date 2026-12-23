/**
 * The model city, in plan units (x east, z south). Same plan as the approved designs.
 * One unit is 40 m. Positions cross the API as latitude and longitude.
 */
import type { Position } from '@/shared/api/contract';

export type Point = [number, number];

export const METRES_PER_UNIT = 40;
const ORIGIN = { lat: 13.05, lng: 80.25 };
const LAT_M = 111_320;
const LNG_M = LAT_M * Math.cos((ORIGIN.lat * Math.PI) / 180);

export const XS = [-52, -40, -28, -15, -4, 8, 19, 31];
export const ZS = [-34, -23, -11, 1, 12, 24, 35];
export const XX = [-100, -88, -76, -64];
export const ZZ = [-57, -46, 46, 57];
export const AVENUE: [Point, Point] = [
  [-120, 88],
  [90, -87],
];
export const RIVER: Point[] = [
  [-61, -21],
  [-46, -19],
  [-32, -15.5],
  [-18, -17],
  [-6, -17.5],
  [3, -11],
  [13, -4.5],
  [25, -2.5],
  [35, 2],
  [44, 4],
];
export const coast = (z: number) => {
  const c = Math.max(-43, Math.min(43, z));
  return 41 + 2.6 * Math.sin(c * 0.075 + 0.6) + 1.1 * Math.sin(c * 0.21);
};
export const AREA = { minX: -100, maxX: 37, minZ: -57, maxZ: 57 };

export const toPosition = ([x, z]: Point): Position => ({
  lat: ORIGIN.lat - (z * METRES_PER_UNIT) / LAT_M,
  lng: ORIGIN.lng + (x * METRES_PER_UNIT) / LNG_M,
});

export const toPoint = (p: Position): Point => [
  ((p.lng - ORIGIN.lng) * LNG_M) / METRES_PER_UNIT,
  ((ORIGIN.lat - p.lat) * LAT_M) / METRES_PER_UNIT,
];

export const inArea = (p: Position) => {
  const [x, z] = toPoint(p);
  return x >= AREA.minX && x <= Math.min(AREA.maxX, coast(z) - 3) && z >= AREA.minZ && z <= AREA.maxZ;
};
