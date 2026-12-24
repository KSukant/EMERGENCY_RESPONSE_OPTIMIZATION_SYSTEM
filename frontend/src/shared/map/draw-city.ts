/** The model city, seen from above. Ported from design/eros-home.html. */
import { AVENUE, coast, RIVER, XS, XX, ZS, ZZ, type Point } from '@/shared/lib/city-plan';

export type Palette = Record<
  | 'road'
  | 'roadEdge'
  | 'lane'
  | 'pad'
  | 'roof'
  | 'side'
  | 'water'
  | 'bank'
  | 'sand'
  | 'park'
  | 'tree'
  | 'name'
  | 'move'
  | 'need'
  | 'ready'
  | 'edge'
  | 'hosp'
  | 'vanShadow'
  | 'vanGlass'
  | 'vanWhite'
  | 'vanLamp'
  | 'vanLabel',
  string
>;

export function readPalette(night: boolean): Palette {
  const css = getComputedStyle(document.documentElement);
  const get = (name: string) => css.getPropertyValue(name).trim();
  const themed = (key: string) => get(`--map-${night ? 'night' : 'day'}-${key}`);
  return {
    road: themed('road'),
    roadEdge: themed('road-edge'),
    lane: themed('lane'),
    pad: themed('pad'),
    roof: themed('roof'),
    side: themed('side'),
    water: themed('water'),
    bank: themed('bank'),
    sand: themed('sand'),
    park: themed('park'),
    tree: themed('tree'),
    name: themed('name'),
    move: themed('move'),
    need: themed('need'),
    ready: themed('ready'),
    edge: themed('edge'),
    hosp: themed('hosp'),
    vanShadow: get('--map-van-shadow'),
    vanGlass: get('--map-van-glass'),
    vanWhite: get('--map-van-white'),
    vanLamp: get('--map-van-lamp'),
    vanLabel: get('--map-van-label'),
  };
}

type Box = [number, number, number, number, number];

function build() {
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const seg = (p: Point, a: Point, b: Point) => {
    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / (dx * dx + dz * dz)));
    return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dz);
  };
  const river: Point[] = [];
  for (let i = 0; i < RIVER.length - 1; i++) {
    const p = (j: number) => RIVER[Math.max(0, Math.min(RIVER.length - 1, j))];
    const [a, b, c, d] = [p(i - 1), p(i), p(i + 1), p(i + 2)];
    for (let q = 0; q < 10; q++) {
      const t = q / 10;
      river.push(
        [0, 1].map(
          (k) =>
            0.5 *
            (2 * b[k] +
              (c[k] - a[k]) * t +
              (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t +
              (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t),
        ) as Point,
      );
    }
  }
  river.push(RIVER[RIVER.length - 1]);
  const nearRiver = (p: Point) => {
    let d = Math.min(seg(p, [-130, -33], [-80, -24]), seg(p, [-80, -24], river[0]));
    for (let i = 1; i < river.length; i++) d = Math.min(d, seg(p, river[i - 1], river[i]));
    return d;
  };
  const homes: Box[] = [];
  const trees: [number, number, number][] = [];
  const pads: [number, number, number, number][] = [];
  const parks: [number, number, number, number][] = [];
  const clear = (x: number, z: number, r: number) =>
    seg([x, z], AVENUE[0], AVENUE[1]) > 2.1 + r && nearRiver([x, z]) > 2.9 + r && x + r < coast(z) - 3.6;
  const lot = (x0: number, x1: number, z0: number, z1: number, depth: number) => {
    const w = x1 - x0;
    const l = z1 - z0;
    if ((w > 3.6 || l > 3.6) && !(w < 5 && l < 5 && rnd() < 0.16)) {
      const k = 0.38 + rnd() * 0.24;
      const gap = depth < 1 ? 0.5 : 0.16;
      if (w > l) {
        const m = x0 + w * k;
        lot(x0, m - gap, z0, z1, depth + 1);
        lot(m + gap, x1, z0, z1, depth + 1);
      } else {
        const m = z0 + l * k;
        lot(x0, x1, z0, m - gap, depth + 1);
        lot(x0, x1, m + gap, z1, depth + 1);
      }
      return;
    }
    const x = (x0 + x1) / 2;
    const z = (z0 + z1) / 2;
    const r = Math.max(w, l) / 2;
    if (!clear(x, z, r * 0.92)) {
      if (clear(x, z, 0.3) && x < coast(z) - 4) trees.push([x, z, 0.5 + rnd() * 0.35]);
      return;
    }
    if (rnd() < 0.09) {
      parks.push([x0, z0, w, l]);
      for (let i = 0; i < 4; i++) trees.push([x0 + rnd() * w, z0 + rnd() * l, 0.45 + rnd() * 0.45]);
      return;
    }
    // three heights of block, so the city reads at a glance
    const tall = rnd();
    homes.push([x0 + 0.1, z0 + 0.1, w - 0.2, l - 0.2, tall < 0.5 ? 0.9 : tall < 0.88 ? 2 : 3.8]);
  };
  const blocks = (gx: number[], gz: number[], skip: (i: number, j: number) => boolean, shore: boolean) => {
    for (let i = 1; i < gx.length; i++)
      for (let j = 1; j < gz.length; j++) {
        if (skip(i, j)) continue;
        const x0 = gx[i - 1] + 1.35;
        const z0 = gz[j - 1] + 1.35;
        const z1 = gz[j] - 1.35;
        const x1 = shore && i === gx.length - 1 ? Math.min(coast(z0), coast(z1)) - 4 : gx[i] - 1.35;
        if (x1 - x0 < 1.5) continue;
        pads.push([x0, z0, x1 - x0, z1 - z0]);
        if (!(gx[i - 1] === 19 && gz[j - 1] === -34)) lot(x0 + 0.3, x1 - 0.3, z0 + 0.3, z1 - 0.3, 0);
      }
  };
  blocks(XS, ZS, () => false, false);
  const gx = [-112, ...XX, ...XS, 46];
  const gz = [-68, ...ZZ.slice(0, 2), ...ZS, ...ZZ.slice(2), 68];
  blocks(gx, gz, (i, j) => gx[i - 1] >= -52 && gx[i] <= 31 && gz[j - 1] >= -34 && gz[j] <= 35, true);
  for (let i = 4; i < river.length - 4; i++)
    for (const s of [-1, 1]) {
      const a = river[i - 1];
      const b = river[i + 1];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const x = river[i][0] + ((s * (b[1] - a[1])) / l) * 2.9;
      const z = river[i][1] - ((s * (b[0] - a[0])) / l) * 2.9;
      if (XS.every((q) => Math.abs(q - x) > 1.9) && ZS.every((q) => Math.abs(q - z) > 1.9))
        trees.push([x, z, 0.5 + rnd() * 0.35]);
    }
  return { homes, trees, pads, parks, river };
}

let cache: ReturnType<typeof build> | null = null;

export type View = { x: number; z: number; rot: number; s: number; ax: number; ay: number };

export function drawCity(k: CanvasRenderingContext2D, w: number, h: number, v: View, c: Palette) {
  const { homes, trees, pads, parks, river } = (cache ??= build());
  const cs = Math.cos(v.rot);
  const sn = Math.sin(v.rot);
  k.fillStyle = c.pad;
  k.fillRect(0, 0, w, h);
  k.save();
  k.translate(v.ax, v.ay);
  k.rotate(v.rot);
  k.scale(v.s, v.s);
  k.translate(-v.x, -v.z);
  const reach = Math.hypot(w, h) / v.s + 8;
  const seen = (x: number, z: number) => Math.abs(x - v.x) < reach && Math.abs(z - v.z) < reach;
  k.fillStyle = c.pad;
  for (const p of pads) if (seen(p[0] + p[2] / 2, p[1] + p[3] / 2)) k.fillRect(...p);
  k.fillStyle = c.park;
  for (const p of parks) if (seen(p[0] + p[2] / 2, p[1] + p[3] / 2)) k.fillRect(...p);
  k.lineCap = 'butt';
  k.lineJoin = 'round';
  const line = (pts: Point[], width: number, colour: string) => {
    k.strokeStyle = colour;
    k.lineWidth = width;
    k.beginPath();
    pts.forEach((p, i) => (i ? k.lineTo(p[0], p[1]) : k.moveTo(p[0], p[1])));
    k.stroke();
  };
  const shore = (offset: number, colour: string) => {
    k.fillStyle = colour;
    k.beginPath();
    k.moveTo(300, -300);
    for (let z = -120; z <= 120; z += 2) k.lineTo(coast(z) + offset, z);
    k.lineTo(300, 300);
    k.fill();
  };
  const water: Point[] = [[-130, -33], [-80, -24], ...river];
  line(water, 4.8, c.bank);
  line(water, 4.2, c.water);
  const streets: Point[][] = [
    ...[...XX, ...XS].map((x): Point[] => [
      [x, -120],
      [x, 120],
    ]),
    ...[...ZZ, ...ZS].map((z): Point[] => [
      [-160, z],
      [coast(z) - 3.4, z],
    ]),
  ];
  // every edge first, then every surface, so crossings stay open
  for (const road of streets) line(road, 2.5, c.roadEdge);
  line(AVENUE, 5, c.roadEdge);
  for (const road of streets) line(road, 2.1, c.road);
  line(AVENUE, 4.5, c.road);
  if (v.s >= 11) {
    k.setLineDash([1.1, 1.1]);
    for (const road of streets) line(road, 0.12, c.lane);
    line(AVENUE, 0.2, c.lane);
    k.setLineDash([]);
  }
  shore(-3.4, c.sand);
  shore(-0.35, c.bank);
  shore(0, c.water);
  k.fillStyle = c.side;
  const ux = cs * 0.3 + sn * 0.16;
  const uz = -sn * 0.3 + cs * 0.16;
  for (const b of homes) {
    if (!seen(b[0], b[1])) continue;
    const q = b[4] * 0.62;
    k.beginPath();
    k.moveTo(b[0], b[1]);
    k.lineTo(b[0] + b[2], b[1]);
    k.lineTo(b[0] + b[2] + ux * q, b[1] + uz * q);
    k.lineTo(b[0] + b[2] + ux * q, b[1] + b[3] + uz * q);
    k.lineTo(b[0] + ux * q, b[1] + b[3] + uz * q);
    k.lineTo(b[0], b[1] + b[3]);
    k.fill();
  }
  k.fillStyle = c.roof;
  for (const b of homes) if (seen(b[0], b[1])) k.fillRect(b[0], b[1], b[2], b[3]);
  k.fillStyle = c.tree;
  for (const t of trees) {
    if (!seen(t[0], t[1])) continue;
    k.beginPath();
    k.arc(t[0], t[1], t[2] * 0.9, 0, 7);
    k.fill();
  }
  k.restore();
}
