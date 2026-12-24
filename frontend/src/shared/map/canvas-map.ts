import type { Position } from '@/shared/api/contract';
import { toPoint, toPosition, type Point } from '@/shared/lib/city-plan';
import { along, legProgress, pathOf } from '@/shared/lib/path';
import type { Camera, CityMap, MapAmbulance, MapScene } from './city-map';
import { drawCity, readPalette, type Palette, type View } from './draw-city';
import { drawNames } from './draw-names';
import { createRoad } from './draw-road';
import { drawLabels } from './draw-labels';
import { drawArc, drawHospital, drawLine, drawPin, drawVan } from './draw-marks';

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
  let moved: ((centre: Position, done: boolean) => void) | null = null;
  /** pinch or wheel, on top of the zoom the screen asked for */
  let zoomBy = 1;
  let frame = 0;
  let last = 0;
  let onScreen = true;
  const tracks = new Map<string, Track>();
  const road = createRoad();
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
      // a new road may start a little off the old one: catch up instead of jumping
      const [dx, dz] = [target.point[0] - t.point[0], target.point[1] - t.point[1]];
      t.point =
        calm.matches || Math.hypot(dx, dz) < 1.2
          ? target.point
          : [t.point[0] + dx * 0.12, t.point[1] + dz * 0.12];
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
      const spanX = Math.max(1, Math.max(...xs) - Math.min(...xs));
      const spanZ = Math.max(1, Math.max(...zs) - Math.min(...zs));
      const { top, bottom } = camera.pad ?? { top: 40, bottom: 40 };
      s = Math.max(2.5, Math.min(camera.zoom ?? 14, (w - 88) / spanX, (h - top - bottom) / spanZ));
      return { x, z, rot, s: s * zoomBy, ax: inset.left + w / 2, ay: top + (h - top - bottom) / 2 };
    }
    return { x, z, rot, s: s * zoomBy, ax: inset.left + w / 2, ay: h * anchorY };
  }

  /** Ease the camera so changes of target do not jump. */
  function ease(next: View, dt: number): View {
    if (!view || calm.matches) return next;
    // about 600 ms to arrive, slowing into place
    const f = 1 - Math.exp(-dt * 6.5);
    const mix = (a: number, b: number) => a + (b - a) * f;
    const dr = Math.atan2(Math.sin(next.rot - view.rot), Math.cos(next.rot - view.rot));
    return {
      x: mix(view.x, next.x),
      z: mix(view.z, next.z),
      rot: view.rot + dr * f,
      s: mix(view.s, next.s),
      ax: mix(view.ax, next.ax),
      ay: mix(view.ay, next.ay),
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
    if (w >= 200) drawNames(k, w, h, v, c.name);
    const small = w < 200;

    for (const line of scene.roads ?? []) drawLine(k, line.map((p) => screen(v, toPoint(p))), c.move, 7);
    road(
      k,
      scene.route,
      (p) => screen(v, p),
      { colour: c.move, width: camera.headingUp ? 13 : 7, calm: calm.matches },
      now,
    );
    for (const hos of scene.hospitals) {
      const shown = fills.get(hos.id) ?? hos.fill;
      const fill = calm.matches ? hos.fill : shown + (hos.fill - shown) * 0.08;
      fills.set(hos.id, fill);
      drawHospital(k, c, ...screen(v, toPoint(hos.position)), fill, hospitalSize(small));
    }
    const phase = calm.matches ? 0.25 : (now / 1800) % 1;
    for (const line of scene.lines ?? []) {
      drawArc(k, c, screen(v, toPoint(line.from)), screen(v, toPoint(line.to)), line.text, line.tone);
    }
    for (const p of [scene.pin, ...(scene.pins ?? [])]) if (p) drawPin(k, c, ...screen(v, toPoint(p)), phase);
    for (const a of scene.ambulances) {
      const t = drawn.get(a.id)!;
      const [X, Y] = screen(v, t.point);
      const length = camera.compact ? 38 : camera.headingUp ? 78 : camera.follow || camera.fit ? 58 : 38;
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
    drawLabels(k, c, scene, (p) => screen(v, toPoint(p)), {
      size: hospitalSize(small),
      vans: [...drawn.values()].map((t) => screen(v, t.point)),
      width: w,
      height: h,
    });
  }

  const hospitalSize = (small: boolean) => (small || camera.compact ? 26 : camera.headingUp ? 54 : 36);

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

  const fingers = new Map<number, Point>();
  let travelled = 0;
  const zoom = (by: number) => {
    zoomBy = Math.min(2.2, Math.max(0.5, zoomBy * by));
    redraw();
  };
  const down = (e: PointerEvent) => {
    if (!moved) return;
    if (!fingers.size) travelled = 0;
    fingers.set(e.pointerId, [e.clientX, e.clientY]);
    canvas.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent) => {
    const from = fingers.get(e.pointerId);
    if (!from || !moved || !view) return;
    const other = [...fingers].find(([id]) => id !== e.pointerId)?.[1];
    const to: Point = [e.clientX, e.clientY];
    fingers.set(e.pointerId, to);
    travelled += Math.hypot(to[0] - from[0], to[1] - from[1]);
    if (other) {
      const gap = (p: Point) => Math.max(20, Math.hypot(p[0] - other[0], p[1] - other[1]));
      return zoom(gap(to) / gap(from));
    }
    if (travelled < 5) return;
    // The point under the finger stays under the finger, so there is no easing here.
    view = { ...view, x: view.x - (to[0] - from[0]) / view.s, z: view.z - (to[1] - from[1]) / view.s };
    const centre = toPosition([view.x, view.z]);
    camera = { ...camera, center: centre };
    moved(centre, false);
    redraw();
  };
  const up = (e: PointerEvent) => {
    if (!fingers.delete(e.pointerId) || fingers.size || !moved || !view || travelled < 5) return;
    moved(toPosition([view.x, view.z]), true);
  };
  const wheel = (e: WheelEvent) => {
    if (!moved) return;
    e.preventDefault();
    zoom(Math.exp(-e.deltaY / 500));
  };
  canvas.addEventListener('pointerdown', down);
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('wheel', wheel, { passive: false });

  const click = (e: MouseEvent) => {
    if (!tap || !view || travelled >= 5) return;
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
      if (fingers.size) return; // the finger decides until it lifts
      camera = next;
      redraw();
    },
    onTap(listener) {
      tap = listener;
    },
    onMove(listener) {
      moved = listener;
      canvas.style.touchAction = listener ? 'none' : '';
    },
    destroy() {
      cancelAnimationFrame(frame);
      clearTimeout(frame);
      watch.disconnect();
      seen.disconnect();
      document.removeEventListener('visibilitychange', wake);
      canvas.removeEventListener('click', click);
      canvas.removeEventListener('pointerdown', down);
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerup', up);
      canvas.removeEventListener('pointercancel', up);
      canvas.removeEventListener('wheel', wheel);
      frame = -1;
    },
  };
}
