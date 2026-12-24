/** Street names, written along the roads like on a printed map. */
import { coast, XS, ZS } from '@/shared/lib/city-plan';
import { crossName, streetName } from '@/shared/lib/places';
import type { View } from './draw-city';

/** Names repeat every `GAP` units, so one is always in view. */
const GAP = 24;

export function drawNames(k: CanvasRenderingContext2D, w: number, h: number, v: View, colour: string) {
  // Too small to read from far away, and a turning map would put them upside down.
  if (v.s < 7 || Math.abs(v.rot) > 0.01) return;
  const size = 15;
  k.save();
  k.font = `600 ${size}px "Archivo Variable",Arial`;
  k.textAlign = 'center';
  k.textBaseline = 'middle';
  k.fillStyle = colour;
  const put = (x: number, z: number, text: string, up: boolean) => {
    const X = v.ax + (x - v.x) * v.s;
    const Y = v.ay + (z - v.z) * v.s;
    if (X < -60 || Y < -60 || X > w + 60 || Y > h + 60) return;
    k.save();
    k.translate(X, Y);
    if (up) k.rotate(-Math.PI / 2);
    k.fillText(text, 0, 0.5);
    k.restore();
  };
  ZS.forEach((z, i) => {
    for (let x = -46; x < coast(z) - 8; x += GAP) put(x, z, crossName(i), false);
  });
  XS.forEach((x, i) => {
    for (let z = -28.5; z < 40; z += GAP) put(x, z, streetName(i), true);
  });
  k.restore();
}
