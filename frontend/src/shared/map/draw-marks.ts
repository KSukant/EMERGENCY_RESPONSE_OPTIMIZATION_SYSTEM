/** Ambulance, patient pin, hospital and flags, drawn at fixed screen sizes. */
import type { Palette } from './draw-city';

type Ctx = CanvasRenderingContext2D;

export function drawVan(
  k: Ctx,
  c: Palette,
  X: number,
  Y: number,
  angle: number,
  length: number,
  label: string,
  blink: boolean,
) {
  k.save();
  k.translate(X, Y);
  k.rotate(angle);
  k.scale(length / 44, length / 44);
  const box = (x: number, y: number, w: number, h: number, r: number, fill: string) => {
    k.fillStyle = fill;
    k.beginPath();
    k.roundRect(x, y, w, h, r);
    k.fill();
  };
  box(-21, -9, 45, 24, 6, c.vanShadow);
  box(-24, -12.5, 48, 25, 7, c.edge);
  box(-22, -10.5, 44, 21, 5.5, c.move);
  box(9.5, -8.5, 6, 17, 2, c.vanGlass);
  k.fillStyle = blink ? c.vanWhite : c.vanLamp;
  k.fillRect(3.5, -8, 3.5, 7);
  k.fillStyle = blink ? c.vanLamp : c.vanWhite;
  k.fillRect(3.5, 1, 3.5, 7);
  if (label) {
    k.fillStyle = c.vanWhite;
    k.fillRect(-18, -7, 17, 14);
    k.translate(-9.5, 0);
    if (Math.cos(angle) < -0.01) k.rotate(Math.PI);
    k.fillStyle = c.vanLabel;
    k.font = '800 11.5px "Archivo Variable",Arial';
    k.textAlign = 'center';
    k.textBaseline = 'middle';
    k.fillText(label, 0, 0.8);
  }
  k.restore();
}

/** `phase` in 0..1 drives the two rings; null keeps them still. */
export function drawPin(k: Ctx, c: Palette, X: number, Y: number, phase: number) {
  for (const o of [0, 0.5]) {
    const p = (phase + o) % 1;
    k.globalAlpha = 1 - p;
    k.strokeStyle = c.need;
    k.lineWidth = 2.5;
    k.beginPath();
    k.arc(X, Y, 10 + p * 26, 0, 7);
    k.stroke();
  }
  k.globalAlpha = 1;
  for (const [r, fill] of [
    [14, c.edge],
    [11, c.need],
  ] as const) {
    k.fillStyle = fill;
    k.beginPath();
    k.arc(X, Y, r, 0, 7);
    k.fill();
  }
}

/** A hospital fills with green as its bed and doctor get ready. */
export function drawHospital(k: Ctx, c: Palette, X: number, Y: number, fill: number, size: number) {
  const a = size / 2;
  k.save();
  k.translate(X, Y);
  // one side wall, like the blocks around it
  k.fillStyle = c.side;
  k.beginPath();
  k.roundRect(-a + size * 0.22, -a + size * 0.14, size, size, 7);
  k.fill();
  k.fillStyle = c.edge;
  k.beginPath();
  k.roundRect(-a - 3, -a - 3, size + 6, size + 6, 9);
  k.fill();
  k.beginPath();
  k.roundRect(-a, -a, size, size, 7);
  k.clip();
  k.fillStyle = c.hosp;
  k.fillRect(-a, -a, size, size);
  k.fillStyle = c.ready;
  k.fillRect(-a, a - size * fill, size, size * fill);
  k.restore();
  const q = size * 0.15;
  const l = size * 0.3;
  const level = Y + a - size * fill;
  // drawn twice: dark on the filled part, green on the empty part
  const cross = (top: number, height: number, colour: string) => {
    k.save();
    k.beginPath();
    k.rect(X - a, top, size, Math.max(0, height));
    k.clip();
    k.fillStyle = colour;
    k.fillRect(X - q / 1.6, Y - l, q * 1.25, l * 2);
    k.fillRect(X - l, Y - q / 1.6, l * 2, q * 1.25);
    k.restore();
  };
  cross(Y - a, level - (Y - a), c.ready);
  cross(level, Y + a - level, c.edge);
  k.strokeStyle = c.ready;
  k.lineWidth = 2;
  k.beginPath();
  k.roundRect(X - a, Y - a, size, size, 7);
  k.stroke();
}

export function drawLine(k: Ctx, points: [number, number][], colour: string, width: number) {
  k.strokeStyle = colour;
  k.lineWidth = width;
  k.lineJoin = k.lineCap = 'round';
  k.beginPath();
  points.forEach(([x, y], i) => (i ? k.lineTo(x, y) : k.moveTo(x, y)));
  k.stroke();
}

export function drawFlag(k: Ctx, X: number, Y: number, text: string, bg: string, fg: string) {
  k.font = '600 15px "Archivo Variable",Arial';
  k.textAlign = 'left';
  k.textBaseline = 'middle';
  const w = k.measureText(text).width + 18;
  k.fillStyle = bg;
  k.beginPath();
  k.roundRect(X, Y - 14, w, 28, 4);
  k.fill();
  k.fillStyle = fg;
  k.fillText(text, X + 9, Y + 1);
}

/** A curved line from an ambulance to the person it would go to, with its minutes. */
export function drawArc(
  k: Ctx,
  c: Palette,
  [x0, y0]: [number, number],
  [x1, y1]: [number, number],
  text: string,
  tone: 'move' | 'need',
) {
  const lift = Math.min(90, Math.hypot(x1 - x0, y1 - y0) * 0.3);
  const mx = (x0 + x1) / 2;
  const my = (y0 + y1) / 2 - lift;
  k.strokeStyle = c[tone];
  k.lineWidth = 4;
  k.lineCap = 'round';
  k.beginPath();
  k.moveTo(x0, y0);
  k.quadraticCurveTo(mx, my, x1, y1);
  k.stroke();
  drawFlag(k, mx - 24, (y0 + y1) / 4 + my / 2, text, c[tone], c.edge);
}
