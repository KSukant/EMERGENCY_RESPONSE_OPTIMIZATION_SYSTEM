/**
 * The white model city behind the login page. Ported from design/eros-login.html:
 * same plan, story, cameras and night. Loaded on its own, and freed with dispose().
 */
import * as T from 'three';
import type * as THREE from 'three';
import './scene.css';
import type { CityScene, SceneOptions, SceneView } from './types';

export function createCityScene({ stage, panel, words, playing: startPlaying }: SceneOptions): CityScene {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const later = (dt: number) => void requestAnimationFrame(() => draw(dt));
  const gl = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  gl.shadowMap.enabled = true;
  gl.toneMapping = T.NoToneMapping;
  stage.prepend(gl.domElement);
  gl.domElement.setAttribute('aria-hidden', 'true');
  const world = new T.Scene(),
    cam = new T.PerspectiveCamera(27, 1, 1, 900);
  const css = getComputedStyle(document.documentElement),
    k$ = (n: string) => css.getPropertyValue(`--scene-${n}`).trim();
  const V = (x: number, y: number, z: number) => new T.Vector3(x, y, z),
    C = (h: string) => new T.Color(h);
  const day = {
      page: C(k$('day-page')),
      sky: C(k$('day-sky')),
      low: C(k$('day-low')),
      sun: C(k$('day-sun')),
    },
    night = {
      page: C(k$('night-page')),
      sky: C(k$('night-sky')),
      low: C(k$('night-low')),
      sun: C(k$('night-sun')),
    };
  const page = C(k$('day-page'));
  world.background = page;
  const haze = new T.Fog(page, 300, 700);
  world.fog = haze;
  const hemi = new T.HemisphereLight(k$('white'), k$('day-low'), 2),
    sun = new T.DirectionalLight(k$('white'), 2);
  sun.position.set(-58, 74, 34);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(innerWidth > 860 ? 4096 : 2048);
  Object.assign(sun.shadow.camera, { left: -78, right: 78, top: 62, bottom: -62, near: 10, far: 220 });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.05;
  sun.shadow.radius = 2.5;
  world.add(hemi, sun);

  let seed = 11;
  const rnd = (): number => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const uNight = { value: 0 };

  /* white model material: soft contact shade, faint windows by day, lit windows by night */
  const white = (color: string, windows: boolean) => {
    const m = new T.MeshLambertMaterial({ color });
    m.onBeforeCompile = (s) => {
      s.uniforms.uNight = uNight;
      s.uniforms.uWindow = { value: C(k$('window')) };
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vW; varying vec3 vN;')
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          vec4 wp = vec4(transformed, 1.);
          #ifdef USE_INSTANCING
            wp = instanceMatrix * wp;
          #endif
          vW = (modelMatrix * wp).xyz; vN = normal;`,
        );
      s.fragmentShader = s.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
          varying vec3 vW; varying vec3 vN; uniform float uNight; uniform vec3 uWindow;
          float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }`,
        )
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          diffuseColor.rgb *= mix(.82, 1., smoothstep(0., 1.5, vW.y));
          float win = 0., lit = 0.;
          ${
            windows
              ? `if (abs(vN.y) < .5) {
            vec2 g = vec2((abs(vN.x) > .5 ? vW.z : vW.x) / .52, (vW.y - .2) / .58);
            vec2 f = fract(g), w = fwidth(g); float fade = 1. - smoothstep(.25, .8, max(w.x, w.y));
            win = smoothstep(.24 - w.x, .24 + w.x, f.x) * (1. - smoothstep(.76 - w.x, .76 + w.x, f.x)) * smoothstep(.28 - w.y, .28 + w.y, f.y) * (1. - smoothstep(.8 - w.y, .8 + w.y, f.y));
            win = mix(.26, win, fade) * step(.35, vW.y);
            lit = step(.6, h21(floor(g) + floor(vN.xz * 7.) + 3.));
            lit = mix(.4, lit, fade);
          }
          diffuseColor.rgb *= 1. - .13 * win;`
              : ''
          }`,
        )
        .replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>
          totalEmissiveRadiance += uNight * win * lit * uWindow * 1.15;`,
        );
    };
    return m;
  };
  const paint = (hex: string, glow = 0) => {
    const m = new T.MeshLambertMaterial({ color: hex });
    m.userData.glow = glow;
    if (glow) m.emissive = C(hex);
    return m;
  };

  /* plan: streets, one diagonal avenue, a river and the coast */
  const XS = [-52, -40, -28, -15, -4, 8, 19, 31],
    ZS = [-34, -23, -11, 1, 12, 24, 35];
  const coast = (z: number) => 41 + 2.6 * Math.sin(z * 0.075 + 0.6) + 1.1 * Math.sin(z * 0.21);
  const seg = (p: number[], a: number[], b: number[]) => {
    const dx = b[0] - a[0],
      dz = b[1] - a[1],
      t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / (dx * dx + dz * dz)));
    return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dz);
  };
  const AVE = [
    [-60, 38],
    [36, -42],
  ];
  const river = new T.CatmullRomCurve3(
    [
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
    ].map((p) => V(p[0], 0, p[1])),
  );
  const RIV = river.getPoints(90).map((p) => [p.x, p.z]);
  const nearRiver = (p: number[]) => {
    let d = 99;
    for (let i = 1; i < RIV.length; i++) d = Math.min(d, seg(p, RIV[i - 1], RIV[i]));
    return d;
  };
  const ribbon = (pts: number[][], w: number, y: number, mat: THREE.Material, shadow = true) => {
    const v: number[] = [],
      ix: number[] = [],
      u: number[] = [];
    let run = 0;
    pts.forEach((p, i) => {
      const a = pts[Math.max(0, i - 1)],
        b = pts[Math.min(pts.length - 1, i + 1)],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
        nx = (((b[1] - a[1]) / l) * w) / 2,
        nz = ((-(b[0] - a[0]) / l) * w) / 2;
      if (i) run += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]);
      v.push(p[0] + nx, y, p[1] + nz, p[0] - nx, y, p[1] - nz);
      u.push(run, run);
      if (i) {
        const k = i * 2;
        ix.push(k - 2, k - 1, k, k - 1, k + 1, k);
      }
    });
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(v, 3));
    g.setAttribute('run', new T.Float32BufferAttribute(u, 1));
    g.setIndex(ix);
    g.computeVertexNormals();
    if (g.attributes.normal.getY(0) < 0) {
      for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]];
      g.setIndex(ix);
      g.computeVertexNormals();
    }
    const m = new T.Mesh(g, mat);
    m.receiveShadow = shadow;
    world.add(m);
    return m;
  };

  const mBase = white(k$('white'), false),
    mRoad = paint(k$('day-road')),
    mBlock = paint(k$('block')),
    mWater = paint(k$('day-water')),
    mSand = paint(k$('sand'));
  mBase.side = T.DoubleSide;
  const slab = new T.Mesh(new T.BoxGeometry(122, 3, 86), paint(k$('slab')));
  slab.position.y = -1.52;
  slab.receiveShadow = slab.castShadow = true;
  world.add(slab);
  const top = new T.Mesh(new T.PlaneGeometry(122, 86).rotateX(-Math.PI / 2), mRoad);
  top.receiveShadow = true;
  world.add(top);
  const table = new T.Mesh(
    new T.PlaneGeometry(900, 900).rotateX(-Math.PI / 2),
    new T.ShadowMaterial({ opacity: 0.16 }),
  );
  table.position.y = -3.02;
  table.receiveShadow = true;
  world.add(table);
  const shoreShape = (off: number, y: number, mat: THREE.Material) => {
    const pts: number[][] = [];
    for (let z = -43; z <= 43; z += 1) pts.push([coast(z) + off, z]);
    const s = new T.Shape();
    s.moveTo(61, 43);
    s.lineTo(61, -43);
    pts.forEach((p) => s.lineTo(p[0], -p[1] * -1));
    s.closePath();
    const g = new T.ShapeGeometry(s);
    g.rotateX(Math.PI / 2);
    const m = new T.Mesh(g, mat);
    mat.side = T.DoubleSide;
    m.position.y = y;
    m.receiveShadow = true;
    world.add(m);
  };
  shoreShape(-3.4, 0.05, mSand);
  shoreShape(0, 0.09, mWater);

  const PATHS = [
    [
      [-52, 12],
      [-28.8, 12],
      [-15.6, 1],
      [-4, 1],
      [-4, -11],
      [8, -11],
      [8, -23],
      [26, -23],
    ],
  ];
  /* blocks cut into lots */
  const boxes: number[][] = [],
    huts: number[][] = [],
    tanks: number[][] = [],
    trees: number[][] = [],
    hosBox = [19, 31, -34, -23];
  const clear = (x: number, z: number, r: number) =>
    seg([x, z], AVE[0], AVE[1]) > 2.1 + r && nearRiver([x, z]) > 2.9 + r && x + r < coast(z) - 3.6;
  const lot = (x0: number, x1: number, z0: number, z1: number, d: number): void => {
    const w = x1 - x0,
      l = z1 - z0;
    if ((w > 3.6 || l > 3.6) && !(w < 5 && l < 5 && rnd() < 0.16)) {
      const k = 0.38 + rnd() * 0.24,
        gap = d < 1 ? 0.5 : 0.16;
      if (w > l) {
        const m = x0 + w * k;
        lot(x0, m - gap, z0, z1, d + 1);
        lot(m + gap, x1, z0, z1, d + 1);
      } else {
        const m = z0 + l * k;
        lot(x0, x1, z0, m - gap, d + 1);
        lot(x0, x1, m + gap, z1, d + 1);
      }
      return;
    }
    const x = (x0 + x1) / 2,
      z = (z0 + z1) / 2,
      r = Math.max(w, l) / 2;
    if (!clear(x, z, r * 0.92)) {
      if (clear(x, z, 0.3) && x < coast(z) - 4) trees.push([x, z, 0.5 + rnd() * 0.35]);
      return;
    }
    if (rnd() < 0.07) {
      for (let i = 0; i < 4; i++) trees.push([x0 + rnd() * w, z0 + rnd() * l, 0.45 + rnd() * 0.45]);
      return;
    }
    const core =
      Math.exp(-Math.pow(seg([x, z], AVE[0], AVE[1]) / 11, 2)) * Math.exp(-Math.pow((x - 2) / 34, 2));
    let h = 1 + rnd() * 1.9 + core * rnd() * 3.4;
    if (rnd() < 0.05 + core * 0.16) h += 3 + rnd() * 6 * (0.45 + core);
    const way = PATHS.reduce((m, p) => {
      for (let i = 1; i < p.length; i++) m = Math.min(m, seg([x, z], p[i - 1], p[i]));
      return m;
    }, 99);
    if (way < 9) h = Math.min(h, 1 + way * 0.16 + rnd() * 0.5);
    const bw = w - 0.2,
      bl = l - 0.2;
    boxes.push([x, z, bw, bl, h, 0.93 + rnd() * 0.07]);
    if (h > 3.4 && rnd() < 0.6 && bw > 1.7 && bl > 1.7) {
      const h2 = h + 0.8 + rnd() * h * 0.3;
      boxes.push([
        x + (rnd() - 0.5) * bw * 0.2,
        z + (rnd() - 0.5) * bl * 0.2,
        bw * 0.62,
        bl * 0.62,
        h2,
        0.96,
      ]);
    } else if (bw > 1.2 && bl > 1.2) {
      const sx = x + (rnd() - 0.5) * bw * 0.45,
        sz = z + (rnd() - 0.5) * bl * 0.45;
      huts.push([sx, sz, 0.55, 0.7, h + 0.42]);
      if (rnd() < 0.75) tanks.push([x - (sx - x) * 0.9, z - (sz - z) * 0.9, h]);
    }
  };
  const gx = [-61, ...XS, 45],
    gz = [-43, ...ZS, 43],
    pads: number[][] = [];
  for (let i = 1; i < gx.length; i++)
    for (let j = 1; j < gz.length; j++) {
      const x0 = gx[i - 1] + (i > 1 ? 1.35 : 0.8),
        x1 = gx[i] - 1.35,
        z0 = gz[j - 1] + (j > 1 ? 1.35 : 0.8),
        z1 = gz[j] - (j < gz.length - 1 ? 1.35 : 0.8);
      let xe = x1;
      if (i === gx.length - 1) xe = Math.min(coast(z0), coast(z1)) - 4;
      if (xe - x0 < 1.5) continue;
      pads.push([x0, xe, z0, z1]);
      if (gx[i - 1] === hosBox[0] && gz[j - 1] === hosBox[2]) {
        lot(x0, x0 + 1.6, z0, z0 + 5, 1);
        continue;
      }
      lot(x0 + 0.3, xe - 0.3, z0 + 0.3, z1 - 0.3, 0);
    }
  const M = new T.Matrix4(),
    Q = new T.Quaternion(),
    dress = (m: THREE.Object3D) => {
      m.castShadow = m.receiveShadow = true;
      world.add(m);
      return m;
    };
  const unit = new T.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  const pad = new T.InstancedMesh(unit, mBlock, pads.length);
  pads.forEach((p, i) =>
    pad.setMatrixAt(
      i,
      M.compose(V((p[0] + p[1]) / 2, 0, (p[2] + p[3]) / 2), Q, V(p[1] - p[0], 0.13, p[3] - p[2])),
    ),
  );
  pad.receiveShadow = true;
  world.add(pad);
  const homes = new T.InstancedMesh(unit, white(k$('white'), true), boxes.length);
  boxes.forEach((b, i) => {
    homes.setMatrixAt(i, M.compose(V(b[0], 0.1, b[1]), Q, V(b[2], b[4], b[3])));
    homes.setColorAt(i, C(k$('white')).multiplyScalar(b[5]));
  });
  dress(homes);
  const hut = new T.InstancedMesh(unit, white(k$('white'), false), huts.length);
  huts.forEach((b, i) => hut.setMatrixAt(i, M.compose(V(b[0], 0.1, b[1]), Q, V(b[2], b[4], b[3]))));
  dress(hut);
  const tank = new T.InstancedMesh(
    new T.CylinderGeometry(0.19, 0.19, 0.4, 12).translate(0, 0.3, 0),
    paint(k$('tank')),
    tanks.length,
  );
  tanks.forEach((t, i) => tank.setMatrixAt(i, M.makeTranslation(t[0], t[2] + 0.1, t[1])));
  dress(tank);
  for (let z = -40; z < 41; z += 1.9) {
    const x = coast(z) - 4.3;
    if (nearRiver([x, z]) > 3) trees.push([x + rnd() * 0.5, z + rnd(), 0.42 + rnd() * 0.3]);
  }
  for (let i = 6; i < RIV.length - 6; i++)
    for (const s of [-1, 1]) {
      const a = RIV[i - 1],
        b = RIV[i + 1],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]),
        x = RIV[i][0] + ((s * (b[1] - a[1])) / l) * 2.9,
        z = RIV[i][1] - ((s * (b[0] - a[0])) / l) * 2.9;
      if (
        XS.every((q) => Math.abs(q - x) > 1.9) &&
        ZS.every((q) => Math.abs(q - z) > 1.9) &&
        seg([x, z], AVE[0], AVE[1]) > 2.4
      )
        trees.push([x, z, 0.4 + rnd() * 0.35]);
    }
  const mTree = paint(k$('tree'));
  mTree.flatShading = true;
  const TW = V(0, 1, 0);
  const grove = trees.flatMap((t) =>
    t[2] > 0.55
      ? [
          [t[0] - 0.3, t[1] + 0.2, t[2] * 0.74],
          [t[0] + 0.42, t[1] - 0.24, t[2] * 0.6],
        ]
      : [[t[0], t[1], t[2] * 0.86]],
  );
  const tree = new T.InstancedMesh(
      new T.IcosahedronGeometry(1, 1).scale(1, 1.2, 1).translate(0, 2.1, 0),
      mTree,
      grove.length,
    ),
    trunk = new T.InstancedMesh(
      new T.CylinderGeometry(0.1, 0.13, 1.4, 6).translate(0, 0.7, 0),
      paint(k$('trunk')),
      grove.length,
    );
  grove.forEach((t, i) => {
    M.compose(V(t[0], 0.13, t[1]), new T.Quaternion().setFromAxisAngle(TW, i * 1.7), V(t[2], t[2], t[2]));
    tree.setMatrixAt(i, M);
    trunk.setMatrixAt(i, M);
  });
  dress(tree);
  dress(trunk);

  ribbon(RIV, 4.2, 0.15, mWater);
  for (const x of XS)
    ribbon(
      [
        [x, -43],
        [x, 43],
      ],
      2.5,
      0.17,
      mRoad,
    );
  for (const z of ZS)
    ribbon(
      [
        [-61, z],
        [coast(z) - 3.4, z],
      ],
      2.5,
      0.17,
      mRoad,
    );
  ribbon(AVE, 3.7, 0.18, mRoad);

  /* street lamps, only seen at night */
  const lampAt: number[] = [];
  for (const x of XS)
    for (let z = -41; z < 42; z += 3.1) lampAt.push(x + (Math.round(z * 10) % 2 ? 1.3 : -1.3), 0.9, z);
  for (const z of ZS)
    for (let x = -59; x < coast(z) - 5; x += 3.1)
      lampAt.push(x, 0.9, z + (Math.round(x * 10) % 2 ? 1.3 : -1.3));
  const dot = document.createElement('canvas');
  dot.width = dot.height = 64;
  {
    const k = dot.getContext('2d')!,
      g = k.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, k$('glow-0'));
    g.addColorStop(0.18, k$('glow-1'));
    g.addColorStop(0.5, k$('glow-2'));
    g.addColorStop(1, k$('glow-3'));
    k.fillStyle = g;
    k.fillRect(0, 0, 64, 64);
  }
  const lampGeo = new T.BufferGeometry();
  lampGeo.setAttribute('position', new T.Float32BufferAttribute(lampAt, 3));
  const lamps = new T.Points(
    lampGeo,
    new T.PointsMaterial({
      map: new T.CanvasTexture(dot),
      size: 2.6,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      opacity: 0,
      fog: false,
    }),
  );
  world.add(lamps);

  /* hospital: fills with green while the bed and doctor get ready */
  const HX = 25.2,
    HZ = -28.6,
    uFill = { value: 0 };
  const mHos = white(k$('white'), true),
    hosCompile = mHos.onBeforeCompile;
  mHos.onBeforeCompile = (s, renderer) => {
    hosCompile.call(mHos, s, renderer);
    s.uniforms.uFill = uFill;
    s.uniforms.uFillColor = { value: C(k$('fill')) };
    s.uniforms.uFillGlow = { value: C(k$('fill-glow')) };
    s.fragmentShader = s.fragmentShader
      .replace(
        'uniform float uNight;',
        'uniform float uNight; uniform float uFill; uniform vec3 uFillColor; uniform vec3 uFillGlow;',
      )
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>')
      .replace(
        'float win = 0., lit = 0.;',
        'float full = step(vW.y, uFill); diffuseColor.rgb = mix(diffuseColor.rgb, uFillColor, full); float win = 0., lit = 0.;',
      )
      .replace(
        'totalEmissiveRadiance += uNight',
        'totalEmissiveRadiance += full * uNight * uFillGlow; totalEmissiveRadiance += uNight',
      );
  };
  const hos = new T.Group();
  hos.position.set(HX, 0.13, HZ);
  world.add(hos);
  const part = (
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material = mHos,
  ) => {
    const m = new T.Mesh(new T.BoxGeometry(w, h, d), mat);
    m.position.set(x, y + h / 2, z);
    m.castShadow = m.receiveShadow = true;
    hos.add(m);
    return m;
  };
  part(7.6, 1.5, 6, 0, 0, 0.1);
  part(6.8, 6.6, 2.1, 0, 0, -1.6);
  part(2.1, 5, 4.4, -2.3, 0, 0.2);
  part(2.1, 3.6, 4.4, 2.3, 0, 0.2);
  part(3, 0.16, 1.7, 0, 1.15, 3.8);
  const mCross = new T.MeshBasicMaterial({ color: k$('day-cross') });
  const mSign = new T.MeshBasicMaterial({ color: k$('day-cross') });
  part(1.7, 0.56, 0.12, 0, 5.32, -0.5, mSign);
  part(0.56, 1.7, 0.12, 0, 4.75, -0.5, mSign);
  const pad2 = new T.Mesh(new T.CylinderGeometry(0.95, 0.95, 0.08, 40), paint(k$('white')));
  pad2.position.set(-2.3, 5.05, 0.9);
  hos.add(pad2);
  const ring = (r0: number, r1: number, hex: string) => {
    const m = new T.Mesh(
      new T.RingGeometry(r0, r1, 72).rotateX(-Math.PI / 2),
      new T.MeshBasicMaterial({ color: hex, transparent: true, depthWrite: false }),
    );
    world.add(m);
    return m;
  };
  const helip = new T.Mesh(new T.RingGeometry(0.58, 0.72, 40).rotateX(-Math.PI / 2), mCross);
  helip.position.set(-2.3, 5.11, 0.9);
  hos.add(helip);

  /* route, driving on the left */
  const L = 0.62,
    legA = [
      [-52, 12 - L],
      [-28.8 - 0.4, 12 - L],
      [-16.4, 1.35 - L],
      [-4 - L, 1 - L],
      [-4 - L, -5],
    ],
    legB = [
      [-4 - L, -5],
      [-4 - L, -11 - L],
      [8 - L, -11 - L],
      [8 - L, -23 - L],
      [HX, -23 - L],
    ];
  const smooth = (p: number[][]) => {
    const out = [p[0]],
      R = 1.5;
    for (let i = 1; i < p.length - 1; i++) {
      const a = p[i - 1],
        b = p[i],
        c = p[i + 1],
        la = Math.hypot(a[0] - b[0], a[1] - b[1]),
        lc = Math.hypot(c[0] - b[0], c[1] - b[1]),
        r = Math.min(R, la / 2.2, lc / 2.2),
        s = [b[0] + ((a[0] - b[0]) / la) * r, b[1] + ((a[1] - b[1]) / la) * r],
        e = [b[0] + ((c[0] - b[0]) / lc) * r, b[1] + ((c[1] - b[1]) / lc) * r];
      for (let t = 0; t <= 1.001; t += 0.1)
        out.push([
          (1 - t) ** 2 * s[0] + 2 * t * (1 - t) * b[0] + t * t * e[0],
          (1 - t) ** 2 * s[1] + 2 * t * (1 - t) * b[1] + t * t * e[1],
        ]);
    }
    out.push(p[p.length - 1]);
    return out;
  };
  const route = (pts: number[][]) => {
    const P = smooth(pts),
      S: number[] = [0];
    for (let i = 1; i < P.length; i++)
      S.push(S[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    const u = { from: { value: 0 }, to: { value: 0 } },
      mat = new T.MeshBasicMaterial({ color: k$('day-route') });
    mat.onBeforeCompile = (s) => {
      s.uniforms.uA = u.from;
      s.uniforms.uB = u.to;
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nattribute float run; varying float vR;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvR = run;');
      s.fragmentShader = s.fragmentShader
        .replace(
          '#include <common>',
          '#include <common>\nvarying float vR; uniform float uA; uniform float uB;',
        )
        .replace('#include <color_fragment>', '#include <color_fragment>\nif (vR < uA || vR > uB) discard;');
    };
    ribbon(P, 0.72, 0.235, mat, false);
    const total = S[S.length - 1],
      at = (d: number) => {
        d = Math.max(0, Math.min(total, d));
        let i = 1;
        while (i < S.length - 1 && S[i] < d) i++;
        const t = (d - S[i - 1]) / (S[i] - S[i - 1] || 1),
          a = P[i - 1],
          b = P[i];
        return {
          x: a[0] + (b[0] - a[0]) * t,
          z: a[1] + (b[1] - a[1]) * t,
          r: Math.atan2(-(b[1] - a[1]), b[0] - a[0]),
        };
      };
    return { len: total, at, u, mat };
  };
  const A = route(legA),
    B = route(legB);

  /* ambulance 07 */
  const amb = new T.Group();
  world.add(amb);
  const mBlue = paint(k$('amb'), 0.5),
    mGlass = paint(k$('amb-glass')),
    mPaper = paint(k$('white'), 0.25),
    mTyre = paint(k$('amb-tyre'));
  const van = new T.Shape();
  {
    const s = van;
    s.moveTo(-1.3, 0.22);
    s.lineTo(1.28, 0.22);
    s.quadraticCurveTo(1.36, 0.24, 1.36, 0.4);
    s.lineTo(1.3, 0.66);
    s.lineTo(0.98, 0.74);
    s.lineTo(0.68, 1.26);
    s.quadraticCurveTo(0.62, 1.34, 0.5, 1.34);
    s.lineTo(-1.2, 1.34);
    s.quadraticCurveTo(-1.32, 1.34, -1.32, 1.22);
    s.lineTo(-1.32, 0.3);
    s.closePath();
  }
  const vanShape = new T.ExtrudeGeometry(van, {
    depth: 1,
    bevelEnabled: true,
    bevelSize: 0.04,
    bevelThickness: 0.04,
    bevelSegments: 3,
    curveSegments: 6,
  }).translate(0, 0, -0.5);
  {
    const g = vanShape;
    const body = new T.Mesh(g, mBlue);
    body.castShadow = true;
    amb.add(body);
    const add = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number, rz = 0) => {
      const m = new T.Mesh(geo, mat);
      m.position.set(x, y, z);
      m.rotation.z = rz;
      amb.add(m);
      return m;
    };
    add(new T.BoxGeometry(0.62, 0.02, 0.9), mGlass, 0.865, 1.02, 0, -1.047);
    for (const z of [-0.545, 0.545]) {
      add(new T.BoxGeometry(0.36, 0.3, 0.012), mGlass, 0.52, 1.02, z);
      add(new T.BoxGeometry(1.56, 0.24, 0.012), mPaper, -0.46, 0.62, z);
      add(new T.BoxGeometry(0.13, 0.42, 0.014), mPaper, -0.62, 1.03, z);
      add(new T.BoxGeometry(0.42, 0.13, 0.014), mPaper, -0.62, 1.03, z);
    }
    for (const x of [-0.82, 0.84])
      for (const z of [-0.46, 0.46])
        add(new T.CylinderGeometry(0.24, 0.24, 0.2, 20).rotateX(Math.PI / 2), mTyre, x, 0.24, z);
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 160;
    const k = c.getContext('2d')!;
    k.fillStyle = k$('white');
    k.fillRect(0, 0, 256, 160);
    k.fillStyle = k$('amb');
    k.font = '800 150px "Archivo Variable", Arial, sans-serif';
    k.textAlign = 'center';
    k.textBaseline = 'middle';
    k.fillText('07', 128, 90);
    const tx = new T.CanvasTexture(c);
    tx.colorSpace = T.SRGBColorSpace;
    tx.anisotropy = 8;
    const roof = add(
      new T.PlaneGeometry(1.15, 0.74),
      new T.MeshLambertMaterial({ map: tx }),
      -0.55,
      1.392,
      0,
    );
    roof.rotation.set(-Math.PI / 2, 0, -Math.PI / 2);
    roof.scale.set(0.74, 0.9, 1);
  }
  const lamp = [-0.27, 0.27].map((z) => {
    const m = new T.Mesh(
      new T.BoxGeometry(0.2, 0.13, 0.42),
      new T.MeshBasicMaterial({ color: k$('amb-lamp') }),
    );
    m.position.set(0.34, 1.44, z);
    amb.add(m);
    return m;
  });
  const beam = new T.PointLight(k$('beam'), 0, 14, 1.6);
  beam.position.set(0.4, 2.2, 0);
  amb.add(beam);

  /* patient pin, like a pin stuck in a paper map */
  const PX = -4,
    PZ = -5,
    pin = new T.Group();
  pin.position.set(PX - 0.9, 0, PZ - 1.5);
  world.add(pin);
  const mRed = new T.MeshLambertMaterial({
    color: k$('day-need'),
    emissive: k$('day-need'),
    emissiveIntensity: 0.28,
  });
  const head = new T.Mesh(new T.SphereGeometry(0.82, 40, 28), mRed);
  head.position.y = 6.2;
  head.castShadow = true;
  const stem = new T.Mesh(new T.CylinderGeometry(0.07, 0.035, 6, 10), paint(k$('stem')));
  stem.position.y = 3.1;
  stem.castShadow = true;
  pin.add(head, stem);
  const waves = [ring(0.93, 1, k$('day-need')), ring(0.93, 1, k$('day-need'))],
    halo = ring(0.955, 1, k$('day-cross'));
  halo.position.set(HX, 0.3, HZ + 0.4);

  /* quiet traffic */
  const cars: { v: boolean; line: number; dir: number; s: number; q: number }[] = [];
  for (let i = 0; i < 46; i++) {
    const v = rnd() < 0.5,
      line = v ? XS[Math.floor(rnd() * XS.length)] : ZS[Math.floor(rnd() * ZS.length)],
      dir = rnd() < 0.5 ? 1 : -1;
    if ((v && (line === -4 || line === 8)) || (!v && [1, -11, -23, 12].includes(line))) continue;
    cars.push({ v, line, dir, s: rnd() * 90, q: 2.2 + rnd() * 2 });
  }
  const mCar = paint(k$('car')),
    car = new T.InstancedMesh(new T.BoxGeometry(1.25, 0.42, 0.62).translate(0, 0.42, 0), mCar, cars.length);
  car.castShadow = true;
  world.add(car);
  const lampCar = new T.InstancedMesh(
    new T.BoxGeometry(0.08, 0.16, 0.56).translate(0.66, 0.42, 0),
    new T.MeshBasicMaterial({ color: k$('car-lamp') }),
    cars.length,
  );
  world.add(lampCar);
  const YA = V(0, 1, 0);

  /* story clock */
  const ease = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x)),
    span = (t: number, a: number, b: number) => Math.max(0, Math.min(1, (t - a) / (b - a)));
  const bounce = (x: number) => {
    if (x >= 1) return 1;
    const n = 7.5625,
      d = 2.75;
    if (x < 1 / d) return n * x * x;
    if (x < 2 / d) return n * (x -= 1.5 / d) * x + 0.75;
    if (x < 2.5 / d) return n * (x -= 2.25 / d) * x + 0.9375;
    return n * (x -= 2.625 / d) * x + 0.984375;
  };
  const drive = (x: number) => {
    const a = 0.1;
    return x < a
      ? (x * x) / (2 * a) / (1 - a)
      : x > 1 - a
        ? 1 - (1 - x) ** 2 / (2 * a) / (1 - a)
        : (x - a / 2) / (1 - a);
  };
  const END = 25;
  let clock = 0,
    playing = startPlaying && !calm,
    now = 0,
    pushed = 0,
    pushTo = 0,
    mix = 0;
  const tag = (cls: string) => {
    const el = document.createElement('div');
    el.className = cls;
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = '<i></i><b></b>';
    stage.append(el);
    return el;
  };
  const tags = {
    pin: { el: tag('tag'), on: false },
    hos: { el: tag('tag'), on: false },
    amb: { el: tag('tag'), on: false },
  };
  type Key = keyof typeof tags;
  const text = (k: Key, s: string) => {
    const b = tags[k].el.lastElementChild!;
    if (b.textContent !== s) b.textContent = s;
  };
  let ap = A.at(0);
  function story(t: number) {
    const fall = bounce(span(t, 0.5, 1.5)),
      lift = ease(span(t, 10.6, 11.3));
    pin.position.y = (1 - fall) * 16 + lift * 14;
    pin.visible = t > 0.5 && lift < 1;
    waves.forEach((w, i) => {
      const p = ((t - 1.2 + i * 0.9) / 1.8) % 1,
        on = t > 1.3 && t < 10.4;
      w.visible = on;
      w.scale.setScalar(0.6 + Math.max(0, p) * 3.6);
      w.material.opacity = on ? 1 - p : 0;
      w.position.set(PX - 0.9, 0.26, PZ - 1.5);
    });
    const go1 = drive(span(t, 2.7, 10)),
      go2 = drive(span(t, 11.6, 19.6)),
      d1 = go1 * A.len,
      d2 = go2 * B.len;
    A.u.from.value = d1;
    A.u.to.value = ease(span(t, 1.7, 2.7)) * A.len;
    B.u.from.value = d2;
    B.u.to.value = ease(span(t, 10.8, 11.7)) * B.len;
    ap = t < 11 ? A.at(d1) : B.at(d2);
    const away = ease(span(t, 23.6, 24.2)),
      born = ease(span(t, 0, 0.5));
    amb.scale.setScalar(Math.max(0.001, born * (1 - away)));
    const fill = ease(span(t, 4, 9.2)),
      drain = ease(span(t, 23.4, 24.4));
    uFill.value = (fill - drain * fill) * 7.2 + (fill > 0 ? 0.1 : -0.1);
    halo.visible = t > 9.2 && t < 23.6;
    const hp = ((t - 9.2) / 2.6) % 1;
    halo.scale.setScalar(5 + hp * 3.2);
    halo.material.opacity = 1 - hp;
    tags.pin.on = t > 1.4 && t < 10.5;
    text('pin', words.pin);
    tags.hos.on = t > 3 && t < 23.4;
    text(
      'hos',
      t < 4
        ? words.asking
        : t < 6.6
          ? words.held
          : t < 9.2
            ? words.calling
            : t < 19.6
              ? words.ready
              : words.received,
    );
    const m1 = Math.ceil((1 - go1) * 6),
      m2 = Math.ceil((1 - go2) * 5);
    tags.amb.on = t > 1.7 && t < 23.4;
    text(
      'amb',
      t < 10 ? words.away(m1) : t < 11.6 ? words.aboard : t < 19.6 ? words.toHospital(m2) : words.free,
    );
  }
  const extra = (
    [
      [-46, -29, words.beds(6), true],
      [-22, 18, words.beds(2), true],
      [25, 18, words.noBed, false],
      [-9, -29, words.beds(4), true],
    ] as const
  ).map(([x, z, s, free]) => {
    let best = boxes[0],
      near = false;
    for (const b of boxes) {
      const d = Math.hypot(b[0] - x, b[1] - z);
      if (d < 5.5 && (!near || b[4] > best[4])) {
        best = b;
        near = true;
      }
    }
    const el = tag('tag bed' + (free ? ' free' : ''));
    el.lastElementChild!.textContent = s;
    return { el, p: V(best[0], best[4] + 0.3, best[1]) };
  });
  const mCrew = new T.MeshLambertMaterial({
    color: k$('crew'),
    emissive: k$('crew-glow'),
    emissiveIntensity: 0.75,
  });
  const fleet = [
      [-28, 1, 0, 3],
      [-40, 1, 30, 2.4],
      [19, 1, 55, 2.8],
      [35, 0, 20, 2.6],
      [24, 0, 60, 3.1],
      [-34, 0, 45, 2.3],
    ],
    crew = new T.InstancedMesh(vanShape, mCrew, fleet.length);
  world.add(crew);
  const heads = { pin: V(PX - 0.9, 7.1, PZ - 1.5), hos: V(HX, 7, HZ - 1.6), amb: V(0, 0, 0) };

  /* cameras */
  type View = {
    a?: number;
    e?: number;
    d?: number;
    t?: THREE.Vector3;
    f: number[];
    n: number;
    chase?: number;
  };
  const views: Record<SceneView, () => View> = {
    home: () => ({ a: -18 + Math.sin(now / 9000) * 5, e: 35, d: 106, t: V(-1, 0, -7), f: [330, 800], n: 0 }),
    patient: () => ({
      a: 34 + Math.sin(now / 8000) * 5,
      e: 27,
      d: 44,
      t: V(-4.5, 1.6, -5),
      f: [40, 118],
      n: 0,
    }),
    driver: () => ({ chase: 1, f: [20, 80], n: 0 }),
    hospital: () => ({
      a: -30 + Math.sin(now / 8000) * 5,
      e: 24,
      d: 47,
      t: V(24, 2.6, -27),
      f: [44, 125],
      n: 0,
    }),
    control: () => ({
      a: -8 + Math.sin(now / 9000) * 4,
      e: 56,
      d: 132,
      t: V(-2, 0, -4),
      f: [420, 900],
      n: 1,
    }),
  };
  const eye = V(-30, 70, 90),
    aim = V(-1, 0, -5),
    want = V(0, 0, 0),
    wantAim = V(0, 0, 0),
    fog = [330, 800];
  let view: SceneView = 'home',
    turn = 0,
    first = true,
    W = 1,
    H = 1,
    side = 0;
  function frameCam(dt: number) {
    const v = views[view](),
      wide = W > 860,
      rad = Math.PI / 180;
    if (v.chase) {
      let dr = ap.r - turn;
      dr = Math.atan2(Math.sin(dr), Math.cos(dr));
      turn += dr * (first ? 1 : 1 - Math.exp(-dt * 2.4));
      const c = Math.cos(turn),
        s = -Math.sin(turn);
      want.set(ap.x - c * 10.8 + s * 1.6, 5.1, ap.z - s * 10.8 - c * 1.6);
      wantAim.set(ap.x + c * 8.5, 0.7, ap.z + s * 8.5);
    } else {
      const t = v.t!,
        el = v.e! * rad,
        az = v.a! * rad;
      const d =
        v.d! *
        (wide ? Math.max(1, 1.5 / ((W - side) / H)) : view === 'home' || view === 'control' ? 1.02 : 0.96) *
        (1 - pushed * 0.34);
      want.set(
        t.x + d * Math.sin(az) * Math.cos(el),
        t.y + d * Math.sin(el),
        t.z + d * Math.cos(az) * Math.cos(el),
      );
      wantAim.copy(t);
    }
    // paused: settle quickly, so the picture is still within a second
    const k = first || calm ? 1 : 1 - Math.exp(-dt * (!playing ? 16 : v.chase ? 3.4 : 2));
    eye.lerp(want, k);
    aim.lerp(wantAim, k);
    fog[0] += (v.f[0] - fog[0]) * k;
    fog[1] += (v.f[1] - fog[1]) * k;
    mix += (v.n - mix) * (first || calm ? 1 : 1 - Math.exp(-dt * (playing ? 2.6 : 16)));
    pushed += (pushTo - pushed) * k;
    cam.position.copy(eye);
    cam.lookAt(aim);
    haze.near = fog[0];
    haze.far = fog[1];
  }
  function light() {
    uNight.value = mix;
    page.copy(day.page).lerp(night.page, mix);
    haze.color.copy(page);
    hemi.color.copy(day.sky).lerp(night.sky, mix);
    hemi.groundColor.copy(day.low).lerp(night.low, mix);
    hemi.intensity = 2.0 - mix * 1.42;
    lamps.visible = mix > 0.02;
    lamps.material.opacity = mix * 0.8;
    mRoad.color.set(k$('day-road')).lerp(C(k$('night-road')), mix);
    mWater.color.set(k$('day-water')).lerp(C(k$('night-water')), mix);
    sun.color.copy(day.sun).lerp(night.sun, mix);
    sun.intensity = 1.75 - mix * 1.2;
    table.material.opacity = 0.15 + mix * 0.2;
    for (const r of [A, B]) r.mat.color.set(k$('day-route')).lerp(C(k$('night-route')), mix);
    mCross.color.set(k$('day-cross')).lerp(C(k$('night-cross')), mix);
    halo.material.color.copy(mCross.color);
    mSign.color.copy(mCross.color).lerp(C(k$('white')), Math.max(0, Math.min(1, uFill.value - 5.4)));
    waves.forEach((w) => w.material.color.set(k$('day-need')).lerp(C(k$('night-need')), mix));
    mRed.emissiveIntensity = 0.28 + mix * 0.8;
    mBlue.emissiveIntensity = mix * 0.75;
    mPaper.emissiveIntensity = mix * 0.5;
    lampCar.visible = mix > 0.25;
  }
  const pt = V(0, 0, 0);
  function labels() {
    heads.amb.set(ap.x, 1.7, ap.z);
    const right = W > 860 ? W - side - 40 : W - 12,
      close = view === 'driver' || view === 'patient' || view === 'hospital',
      put: number[][] = [];
    for (const k of ['pin', 'hos', 'amb'] as const) {
      const t = tags[k],
        [line, b] = t.el.children as unknown as HTMLElement[];
      pt.copy(heads[k]);
      if (k === 'pin') pt.y += pin.position.y;
      pt.project(cam);
      const x = Math.round((pt.x * 0.5 + 0.5) * W * 2) / 2,
        y = (-pt.y * 0.5 + 0.5) * H,
        bw = b.offsetWidth,
        tall = (k === 'amb' ? 44 : 22) + (close ? 10 : 0);
      let ok =
        t.on &&
        pt.z < 1 &&
        x > 8 &&
        x < right &&
        y - tall - 32 > 2 &&
        y < H &&
        !(k === 'pin' && W <= 860 && view === 'home');
      const flip = x + bw > right,
        box = [flip ? x - bw : x, y - tall - 30, bw, 32];
      if (k === 'amb' && ok)
        for (const o of put)
          if (
            box[0] < o[0] + o[2] + 6 &&
            box[0] + box[2] + 6 > o[0] &&
            box[1] < o[1] + o[3] + 4 &&
            box[1] + 36 > o[1]
          )
            ok = false;
      if (ok) put.push(box);
      t.el.classList.toggle('on', ok);
      if (!ok) continue;
      t.el.style.transform = `translate(${x}px,${y}px)`;
      line.style.height = tall + 'px';
      b.style.bottom = tall + 'px';
      b.style.left = flip ? 1.5 - bw + 'px' : '0';
      b.style.borderRadius = flip ? '3px 3px 0 3px' : '3px 3px 3px 0';
    }
    for (const e of extra) {
      pt.copy(e.p).project(cam);
      const x = (pt.x * 0.5 + 0.5) * W,
        y = (-pt.y * 0.5 + 0.5) * H,
        on =
          view === 'control' &&
          mix > 0.7 &&
          x > 8 &&
          x + (e.el.lastElementChild as HTMLElement).offsetWidth < right &&
          y > 60 &&
          y < H - 70 &&
          !put.some((o) => x < o[0] + o[2] + 8 && x + 110 > o[0] && y - 50 < o[1] + o[3] && y > o[1]);
      e.el.classList.toggle('on', on);
      if (on) {
        const [i, label] = e.el.children as unknown as HTMLElement[];
        e.el.style.transform = `translate(${x}px,${y}px)`;
        i.style.height = label.style.bottom = '16px';
      }
    }
  }
  function draw(dt: number) {
    story(clock);
    amb.position.set(ap.x, 0.2, ap.z);
    let r = ap.r - amb.rotation.y;
    r = Math.atan2(Math.sin(r), Math.cos(r));
    amb.rotation.y += first || calm ? r : r * (1 - Math.exp(-dt * 9));
    const blink = calm ? 1 : Math.sin(clock * 5.2) > 0;
    lamp[0].material.color.set(k$(blink ? 'blink-on' : 'blink-off'));
    lamp[1].material.color.set(k$(blink ? 'blink-off' : 'blink-on'));
    beam.intensity = (7 + mix * 26) * (view === 'home' ? 0.5 : 1);
    cars.forEach((c, i) => {
      const len = c.v ? 86 : 96,
        s = ((c.s + clock * c.q) % len) - len / 2,
        pos = c.dir * s,
        side2 = c.v ? 0.62 * c.dir : -0.62 * c.dir,
        x = c.v ? c.line + side2 : Math.min(pos - 10, 38),
        z = c.v ? pos : c.line + side2;
      const edge = Math.min(1, (len / 2 - Math.abs(s)) / 3);
      Q.setFromAxisAngle(YA, c.v ? (c.dir > 0 ? -Math.PI / 2 : Math.PI / 2) : c.dir > 0 ? 0 : Math.PI);
      M.compose(V(x, 0, z), Q, V(edge, edge, edge));
      car.setMatrixAt(i, M);
      lampCar.setMatrixAt(i, M);
    });
    crew.visible = mix > 0.05;
    if (crew.visible) {
      fleet.forEach(([line, v, s0, q], i) => {
        const len = v ? 82 : 90,
          s = ((s0 + clock * q) % len) - len / 2,
          k = Math.max(0.001, Math.min(1, (len / 2 - Math.abs(s)) / 3) * mix);
        Q.setFromAxisAngle(YA, v ? -Math.PI / 2 : 0);
        crew.setMatrixAt(i, M.compose(V(v ? line + 0.62 : s - 9, 0.2, v ? s : line - 0.62), Q, V(k, k, k)));
      });
      crew.instanceMatrix.needsUpdate = true;
    }
    Q.identity();
    car.instanceMatrix.needsUpdate = lampCar.instanceMatrix.needsUpdate = true;
    frameCam(dt);
    light();
    gl.render(world, cam);
    labels();
    first = false;
    stage.classList.add('on');
  }
  function size() {
    W = stage.clientWidth || 1;
    H = stage.clientHeight || 1;
    side = W > 860 ? panel.offsetWidth : 0;
    gl.setPixelRatio(Math.min(devicePixelRatio, W > 860 ? 1.75 : 2));
    gl.setSize(W, H, false);
    cam.aspect = W / H;
    if (side) cam.setViewOffset(W, H, side / 2, 0, W, H);
    else cam.setViewOffset(W, H, 0, H * -0.03, W, H);
    cam.updateProjectionMatrix();
    if (!playing || calm) later(0);
  }
  now = performance.now();
  if (calm) clock = 14;
  size();
  const watch = new ResizeObserver(size);
  watch.observe(stage);
  let last = now,
    seen = true;
  const eyeOn = new IntersectionObserver((e) => {
    seen = e[0].isIntersecting;
  });
  eyeOn.observe(stage);
  let slow = 0,
    count = 0;
  const pace = (ms: number) => {
    if (ms > 200) return;
    count++;
    if (ms > 30) slow++;
    if (count === 90) {
      if (slow > 45) {
        const p = gl.getPixelRatio();
        if (p > 1) {
          gl.setPixelRatio(1);
          gl.setSize(W, H, false);
        } else if (sun.shadow.mapSize.x > 2048) {
          sun.shadow.mapSize.setScalar(2048);
          sun.shadow.map?.dispose();
          sun.shadow.map = null;
        }
      }
      count = slow = 0;
    }
  };
  let frame = 0;
  const loop = (t: number) => {
    pace(t - last);
    const dt = Math.min(0.05, (t - last) / 1000);
    last = t;
    // the camera drifts with `now`, so pause holds it too
    if (playing) now = t;
    if (seen && !document.hidden) {
      if (playing) clock = (clock + dt) % END;
      draw(dt);
    }
    frame = requestAnimationFrame(loop);
  };
  if (!calm) frame = requestAnimationFrame(loop);
  const replay = () => {
    const step = (t: number) => {
      const dt = Math.min(0.05, (t - last) / 1000);
      last = t;
      if (!playing) return;
      clock = (clock + dt) % END;
      draw(dt);
      frame = requestAnimationFrame(step);
    };
    last = performance.now();
    frame = requestAnimationFrame(step);
  };
  return {
    look(r) {
      view = r ?? 'home';
      if (calm) {
        now = performance.now();
        later(0);
      }
    },
    push(on) {
      pushTo = on ? 1 : 0;
      if (calm) later(0);
    },
    play(on) {
      playing = on;
      if (calm && on) {
        clock = 0;
        replay();
      }
    },
    dispose() {
      cancelAnimationFrame(frame);
      watch.disconnect();
      eyeOn.disconnect();
      world.traverse((o) => {
        const mesh = o as THREE.Mesh;
        mesh.geometry?.dispose();
        for (const m of [mesh.material ?? []].flat()) {
          (m as THREE.MeshBasicMaterial).map?.dispose();
          m.dispose();
        }
      });
      sun.shadow.map?.dispose();
      gl.dispose();
      gl.forceContextLoss();
      gl.domElement.remove();
      for (const el of [...stage.querySelectorAll('.tag')]) el.remove();
    },
  };
}
