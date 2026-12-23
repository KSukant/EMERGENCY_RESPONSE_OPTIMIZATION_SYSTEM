/** Road routing on the model city's street grid, driving on the left. */
import type { Position } from '@/shared/api/contract';
import { METRES_PER_UNIT, toPoint, toPosition, XS, XX, ZS, ZZ, type Point } from './city-plan';
import { METRES_PER_SECOND, pathOf } from './path';

const LANE = 0.62;
const CORNER = 1.5;
const VERTICAL = [...XX, ...XS];
const HORIZONTAL = [...ZZ, ...ZS];

const nearest = (list: number[], v: number) =>
  list.reduce((best, q) => (Math.abs(q - v) < Math.abs(best - v) ? q : best));

function snap([x, z]: Point) {
  const vx = nearest(VERTICAL, x);
  const hz = nearest(HORIZONTAL, z);
  return Math.abs(vx - x) <= Math.abs(hz - z)
    ? { vertical: true, point: [vx, z] as Point }
    : { vertical: false, point: [x, hz] as Point };
}

function corners(from: Point, to: Point): Point[] {
  const a = snap(from);
  const b = snap(to);
  const [p, q] = [a.point, b.point];
  let pts: Point[];
  if (a.vertical && b.vertical) {
    const z = nearest(HORIZONTAL, (p[1] + q[1]) / 2);
    pts = p[0] === q[0] ? [p, q] : [p, [p[0], z], [q[0], z], q];
  } else if (!a.vertical && !b.vertical) {
    const x = nearest(VERTICAL, (p[0] + q[0]) / 2);
    pts = p[1] === q[1] ? [p, q] : [p, [x, p[1]], [x, q[1]], q];
  } else {
    pts = a.vertical ? [p, [p[0], q[1]], q] : [p, [q[0], p[1]], q];
  }
  return pts.filter((c, i) => !i || Math.hypot(c[0] - pts[i - 1][0], c[1] - pts[i - 1][1]) > 0.05);
}

const unit = (a: Point, b: Point): Point => {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  return [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
};

/** Shift each vertex into the left lane. Streets meet at right angles, so the two shifts add. */
function keepLeft(pts: Point[]): Point[] {
  return pts.map((p, i) => {
    const before = i > 0 ? unit(pts[i - 1], p) : null;
    const after = i < pts.length - 1 ? unit(p, pts[i + 1]) : null;
    const same = before && after && Math.abs(before[0] - after[0]) + Math.abs(before[1] - after[1]) < 0.01;
    let [x, z] = p;
    for (const d of [before, same ? null : after]) {
      if (d) {
        x += d[1] * LANE;
        z -= d[0] * LANE;
      }
    }
    return [x, z];
  });
}

/** Round the bends so vehicles turn smoothly. */
export function smooth(pts: Point[]): Point[] {
  if (pts.length < 3) return pts;
  const out: Point[] = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) {
    const [a, b, c] = [pts[i - 1], pts[i], pts[i + 1]];
    const la = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1;
    const lc = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1;
    const r = Math.min(CORNER, la / 2.2, lc / 2.2);
    const s: Point = [b[0] + ((a[0] - b[0]) / la) * r, b[1] + ((a[1] - b[1]) / la) * r];
    const e: Point = [b[0] + ((c[0] - b[0]) / lc) * r, b[1] + ((c[1] - b[1]) / lc) * r];
    for (let k = 0; k <= 10; k++) {
      const t = k / 10;
      out.push([
        (1 - t) ** 2 * s[0] + 2 * t * (1 - t) * b[0] + t * t * e[0],
        (1 - t) ** 2 * s[1] + 2 * t * (1 - t) * b[1] + t * t * e[1],
      ]);
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}

export function roadRoute(from: Position, to: Position): Position[] {
  const pts = corners(toPoint(from), toPoint(to));
  const line = pts.length > 1 ? smooth(keepLeft(pts)) : [pts[0], pts[0]];
  return line.map(toPosition);
}

export const roadMetres = (from: Position, to: Position) =>
  pathOf(roadRoute(from, to)).total * METRES_PER_UNIT;

/** Road time in real-world seconds, for choosing and for showing minutes. */
export const roadSeconds = (from: Position, to: Position) => roadMetres(from, to) / METRES_PER_SECOND;
