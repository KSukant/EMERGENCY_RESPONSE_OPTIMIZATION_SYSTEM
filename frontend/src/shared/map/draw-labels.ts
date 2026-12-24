/** Flags and hospital names. A word that would cover another word or a mark is moved, or left out. */
import type { Position } from '@/shared/api/contract';
import type { Point } from '@/shared/lib/city-plan';
import type { MapScene } from './city-map';
import type { Palette } from './draw-city';
import { drawFlag } from './draw-marks';

type Box = { x: number; y: number; w: number; h: number };
const touches = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const around = ([x, y]: Point, w: number, h: number, above: number): Box => ({ x: x - w / 2, y: y - above, w, h });

export function drawLabels(
  k: CanvasRenderingContext2D,
  c: Palette,
  scene: MapScene,
  at: (p: Position) => Point,
  view: { size: number; vans: Point[]; width: number; height: number },
) {
  const { size, width, height } = view;
  const taken: Box[] = [
    ...scene.hospitals.map((h) => around(at(h.position), size, size, size / 2)),
    ...[scene.pin, ...(scene.pins ?? [])].flatMap((p) => (p ? [around(at(p), 28, 28, 14)] : [])),
  ];
  const free = (b: Box) =>
    b.x >= 0 && b.y >= 0 && b.x + b.w <= width && b.y + b.h <= height && !taken.some((t) => touches(t, b));
  k.font = '600 15px "Archivo Variable",Arial';
  const room = (text: string) => k.measureText(text).width + 18;

  for (const l of scene.labels) {
    const [X, Y] = at(l.position);
    const flag = { x: X + size / 2 + 4, y: Y - 30, w: room(l.text), h: 28 };
    if (!free(flag)) continue;
    taken.push(flag);
    const bg = l.tone === 'ready' ? c.ready : l.tone === 'busy' ? c.pad : c.vanGlass;
    drawFlag(k, flag.x, Y - 16, l.text, bg, l.tone === 'ready' ? c.edge : l.tone === 'busy' ? c.ready : c.vanWhite);
  }

  if (size < 26 || width < 420) return;
  taken.push(...view.vans.map((p) => around(p, 36, 36, 18)));
  for (const h of scene.hospitals) {
    if (!h.name || scene.labels.some((l) => l.text === h.name)) continue;
    k.font = '700 15px "Archivo Variable",Arial';
    const w = room(h.name);
    const [X, Y] = at(h.position);
    const spot = [
      { x: X - w / 2, y: Y + size / 2 + 5 },
      { x: X - w / 2, y: Y - size / 2 - 33 },
      { x: X - w - size / 2 - 6, y: Y - 14 },
      { x: X + size / 2 + 6, y: Y + 2 },
    ]
      .map((p) => ({ ...p, w, h: 28 }))
      .find(free);
    if (!spot) continue;
    taken.push(spot);
    drawFlag(k, spot.x, spot.y + 14, h.name, c.edge, c.name);
  }
}
