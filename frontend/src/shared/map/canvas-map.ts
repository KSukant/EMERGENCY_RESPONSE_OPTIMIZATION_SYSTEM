import type { Position } from '@/shared/api/contract';
import { toPoint, toPosition, type Point } from '@/shared/lib/city-plan';
import { along, legProgress, pathOf } from '@/shared/lib/path';
import type { Camera, CityMap, MapAmbulance, MapScene } from './city-map';
import { drawCity, readPalette, type Palette, type View } from './draw-city';
import { drawArc, drawFlag, drawHospital, drawPin, drawVan } from './draw-marks';

const GLIDE_MS = 1000;
type Drawn = { point: Point; heading: number };
type Track = Drawn & { from: Drawn; to: Drawn; since: number };

/** Shortest way round the circle, in degrees. */
const turn = (from: number, to: number) => ((((to - from) % 360) + 540) % 360) - 180;

export function createCanvasMap(canvas: HTMLCanvasElement): CityMap {
  const k = canvas.getContext('2d');
  if (!k) throw new Error('canvas unavailable');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let scene: MapScene | null = null;
  let camera: Camera = {};
  let palette: Palette | null = null;
  let view: View | null = null;
  let tap: ((p: Position) => void) | null = null;
  let frame = 0;
  let last = 0;
  let onScreen = true;
  const tracks = new Map<string, Track>();
  const fills = new Map<string, number>();

  function place(a: MapAmbulance, now: number): Drawn {
    let target: Drawn;
    if (a.leg) {
      const path = pathOf(a.leg.points);
      const at = along(path, legProgress(a.leg, Date.now()) * path.total);
      target = { point: at.point, heading: at.heading };
    } else target = { point: toPoint(a.position), heading: a.heading };
    let t = tracks.get(a.id);
    if (!t) tracks.set(a.id, (t = { ...target, from: target, to: target, since: now }));
    if (a.leg || calm.matches) {
      t.point = target.point;
      t.heading += turn(t.heading, target.heading) * (calm.matches ? 1 : 0.15);
      t.from = t.to = target;
    } else {
      if (t.to.point[0] !== target.point[0] || t.to.point[1] !== target.point[1]) {
        t.from = { point: t.point, heading: t.heading };
        t.to = target;
        t.since = now;
      }
      const f = Math.min(1, (now - t.since) / GLIDE_MS);
      t.point = [
        t.from.point[0] + (t.to.point[0] - t.from.point[0]) * f,
        t.from.point[1] + (t.to.point[1] - t.from.point[1]) * f,
      ];
      t.heading = t.from.heading + turn(t.from.heading, t.to.heading) * f;
    }
    return t;
  }

  function aim(width: number, height: number, drawn: Map<string, Drawn>): View {
    const inset = camera.inset ?? { left: 0, right: 0, bottom: 0 };
    const w = width - inset.left - inset.right;
    const h = height - inset.bottom;
    const anchorY = camera.anchorY ?? 0.5;
    let rot = camera.rotation ?? 0;
    let s = camera.zoom ?? 10;
    let [x, z] = camera.center ? toPoint(camera.center) : [0, 0];
    const followed = camera.follow ? drawn.get(camera.follow) : undefined;
    if (followed) {
      [x, z] = followed.point;
      if (camera.headingUp) rot = -(followed.heading * Math.PI) / 180;
    } else if (camera.fit?.length) {
      const pts = camera.fit.map(toPoint);
      const xs = pts.map((p) => p[0]);
      const zs = pts.map((p) => p[1]);
      x = (Math.min(...xs) + Math.max(...xs)) / 2;
      z = (Math.min(...zs) + Math.max(...zs)) / 2;
      const spanX = Math.max(...xs) - Math.min(...xs) + 10;
      const spanZ = Math.max(...zs) - Math.min(...zs) + 10;
      s = Math.max(2.5, Math.min(camera.zoom ?? 14, w / spanX, h / spanZ));
    }
    return { x, z, rot, s, ax: inset.left + w / 2, ay: h * anchorY };
  }

  /** Ease the camera so changes of target do not jump. */
  function ease(next: View, dt: number): View {
    if (!view || calm.matches) return next;
    const f = 1 - Math.exp(-dt * 4);
    const mix = (a: number, b: number) => a + (b - a) * f;
    const dr = Math.atan2(Math.sin(next.rot - view.rot), Math.cos(next.rot - view.rot));
    return {
      x: mix(view.x, next.x),
      z: mix(view.z, next.z),
      rot: view.rot + dr * f,
      s: mix(view.s, next.s),
      ax: next.ax,
      ay: next.ay,
    };
  }

  const screen = (v: View, [x, z]: Point): Point => {
    const dx = (x - v.x) * v.s;
    const dz = (z - v.z) * v.s;
    const cs = Math.cos(v.rot);
    const sn = Math.sin(v.rot);
    return [v.ax + dx * cs - dz * sn, v.ay + dx * sn + dz * cs];
  };

  function draw(now: number) {
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!scene || !w || !h || !k) return;
    const density = Math.min(2, devicePixelRatio || 1);
    if (canvas.width !== Math.round(w * density) || canvas.height !== Math.round(h * density)) {
      canvas.width = Math.round(w * density);
      canvas.height = Math.round(h * density);
    }
    k.setTransform(density, 0, 0, density, 0, 0);
    const c = (palette ??= readPalette(scene.night));
    const drawn = new Map(scene.ambulances.map((a) => [a.id, place(a, now)]));
    const v = (view = ease(aim(w, h, drawn), Math.min(0.05, (now - last) / 1000)));
    last = now;
    drawCity(k, w, h, v, c);
    const small = w < 200;

    if (scene.route) {
      const path = pathOf(scene.route.points);
      const from = legProgress(scene.route, Date.now()) * path.total;
      const start = along(path, from);
      k.strokeStyle = c.move;
      k.lineWidth = camera.headingUp ? 13 : 7;
      k.lineJoin = k.lineCap = 'round';
      k.beginPath();
      k.moveTo(...screen(v, start.point));
      for (const p of path.points.slice(start.next)) k.lineTo(...screen(v, p));
      k.stroke();
    }
    for (const hos of scene.hospitals) {
      const shown = fills.get(hos.id) ?? hos.fill;
      const fill = calm.matches ? hos.fill : shown + (hos.fill - shown) * 0.08;
      fills.set(hos.id, fill);
      const size = small || camera.compact ? 24 : camera.headingUp ? 54 : 34;
      drawHospital(k, c, ...screen(v, toPoint(hos.position)), fill, size);
    }
    const phase = calm.matches ? 0.25 : (now / 1800) % 1;
    for (const line of scene.lines ?? []) {
      drawArc(k, c, screen(v, toPoint(line.from)), screen(v, toPoint(line.to)), line.text, line.tone);
    }
    for (const p of [scene.pin, ...(scene.pins ?? [])]) if (p) drawPin(k, c, ...screen(v, toPoint(p)), phase);
    for (const a of scene.ambulances) {
      const t = drawn.get(a.id)!;
      const [X, Y] = screen(v, t.point);
      const length = camera.compact ? 30 : camera.headingUp ? 62 : camera.follow || camera.fit ? 46 : 30;
      drawVan(
        k,
        c,
        X,
        Y,
        ((t.heading - 90) * Math.PI) / 180 + v.rot,
        length,
        a.label,
        !calm.matches && Math.sin(now / 160) > 0,
      );
    }
    for (const l of scene.labels) {
      const [X, Y] = screen(v, toPoint(l.position));
      const bg = l.tone === 'ready' ? c.ready : l.tone === 'busy' ? c.pad : c.vanGlass;
      drawFlag(
        k,
        X + 18,
        Y - 16,
        l.text,
        bg,
        l.tone === 'ready' ? c.edge : l.tone === 'busy' ? c.ready : c.vanWhite,
      );
    }
  }

  const running = () => onScreen && !document.hidden;
  const loop = (now: number) => {
    frame = 0;
    if (!running()) return;
    draw(now);
    // With reduced motion one frame a second is enough to show where things are.
    if (calm.matches) frame = window.setTimeout(() => requestAnimationFrame(loop), 1000);
    else frame = requestAnimationFrame(loop);
  };
  const wake = () => {
    if (!frame && running()) frame = requestAnimationFrame(loop);
  };
  const redraw = () => {
    if (running()) requestAnimationFrame(draw);
    wake();
  };

  const watch = new ResizeObserver(redraw);
  watch.observe(canvas);
  const seen = new IntersectionObserver(([e]) => {
    onScreen = e.isIntersecting;
    wake();
  });
  seen.observe(canvas);
  document.addEventListener('visibilitychange', wake);
  void document.fonts?.ready.then(redraw);

  const click = (e: MouseEvent) => {
    if (!tap || !view) return;
    const box = canvas.getBoundingClientRect();
    const scale = box.width / canvas.clientWidth || 1;
    const dx = ((e.clientX - box.left) / scale - view.ax) / view.s;
    const dy = ((e.clientY - box.top) / scale - view.ay) / view.s;
    const cs = Math.cos(-view.rot);
    const sn = Math.sin(-view.rot);
    tap(toPosition([view.x + dx * cs - dy * sn, view.z + dx * sn + dy * cs]));
  };
  canvas.addEventListener('click', click);

  return {
    update(next) {
      if (scene?.night !== next.night) palette = null;
      scene = next;
      redraw();
    },
    setCamera(next) {
      camera = next;
      redraw();
    },
    onTap(listener) {
      tap = listener;
    },
    destroy() {
      cancelAnimationFrame(frame);
      clearTimeout(frame);
      watch.disconnect();
      seen.disconnect();
      document.removeEventListener('visibilitychange', wake);
      canvas.removeEventListener('click', click);
      frame = -1;
    },
  };
}
