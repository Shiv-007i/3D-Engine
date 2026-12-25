// node test/fuzz.mjs [seed]      hundreds of absurd settings against every building block of runtime/. Not part of npm test (20 s); run it after a change to one of them
import * as THREE from 'three';
import * as parts from '../runtime/parts.js';
import * as life from '../runtime/life.js';
import * as cut from '../runtime/cut.js';
import { shatter } from '../runtime/shatter.js';
import { createOcean } from '../runtime/ocean.js';
import { createCup, forms, glazes } from '../runtime/cup.js';
import { createDrift } from '../runtime/drift.js';
import { still } from '../runtime/merge.js';
import { createTimeline, createFilm, track, EASE } from '../runtime/timeline.js';
let s = +(process.argv[2] ?? 12345);
const R = () => (s = (s * 16807) % 2147483647) / 2147483647,
  r = (a, b) => a + (b - a) * R(),
  pick = (l) => l[Math.floor(R() * l.length)],
  int = (a, b) => Math.floor(r(a, b + 1));
const bad = new Map(),
  note = (w, o) => {
    if (!bad.has(w)) bad.set(w, [0, JSON.stringify(o)?.slice(0, 220)]);
    bad.get(w)[0]++;
  };
const good = (g) => {
  for (const n of Object.keys(g.attributes)) {
    const a = g.attributes[n].array;
    for (let i = 0; i < a.length; i++) if (!Number.isFinite(a[i])) return `${n} is not a number`;
  }
  if (g.attributes.normal) {
    const n = g.attributes.normal;
    let zero = 0;
    for (let i = 0; i < n.count; i++) if (Math.hypot(n.getX(i), n.getY(i), n.getZ(i)) < 0.5) zero++;
    if (zero > n.count * 0.01) return `${((zero / n.count) * 100).toFixed(0)} % of the normals have no length`;
  }
  return g.attributes.position.count ? '' : 'empty';
};
const run = async (name, n, f) => {
  for (let i = 0; i < n; i++) {
    let o;
    const t = performance.now();
    try {
      const [opts, res] = await f();
      o = opts;
      const w = res?.isBufferGeometry ? good(res) : res;
      if (w) note(`${name}: ${w}`, o);
    } catch (e) {
      note(`${name}: throws ${e.message.slice(0, 90)}`, o ?? e.stack.split('\n')[1]);
    }
    const ms = performance.now() - t;
    if (ms > 3000) note(`${name}: takes ${(ms / 1000).toFixed(0)} s`, o);
  }
};
await run('hull', 150, () => {
  const long = r(1, 200),
    o = {
      long,
      wide: long * r(0.05, 0.6),
      high: long * r(0.02, 0.2),
      deep: long * r(0, 0.2),
      sheer: r(0, 3),
      full: r(0.1, 1),
      rake: r(-0.1, 0.4),
      wall: long * r(0, 0.1),
      stations: int(4, 80),
    };
  const h = parts.hull(o);
  for (const t of [0, 0.5, 1]) {
    const a = h.at(t);
    if (!Object.values(a).every(Number.isFinite)) return [o, 'at() is not a number'];
  }
  return [o, h.geometry];
});
await run('rock', 60, () => {
  const o = {
    size: [r(0.05, 40), r(0.05, 40), r(0.05, 40)],
    seed: int(0, 99999),
    cuts: int(0, 60),
    detail: int(0, 12),
    wet: pick([null, 0, r(-2, 2)]),
  };
  return [o, parts.rock(o)];
});
await run('island', 14, () => {
  const o = { radius: r(2, 120), high: r(0.2, 40), flat: r(0, 30), seed: int(0, 9999), boulders: int(0, 60) };
  return [o, parts.island(o).geometry];
});
await run('rail', 60, () => {
  const o = [
    Array.from({ length: int(2, 6) }, () => [r(-9, 9), r(-3, 3), r(-9, 9)]),
    { high: r(0.05, 3), every: r(0.1, 5), bars: int(0, 5), thick: r(0.001, 0.2) },
  ];
  return [o, parts.rail(...o)];
});
await run('rail, two points in one place', 1, () => [
  0,
  parts.rail([
    [0, 0, 0],
    [0, 0, 0],
    [1, 0, 0],
  ]),
]);
await run('rope', 60, () => {
  const o = [
    [r(-9, 9), r(-9, 9), r(-9, 9)],
    [r(-9, 9), r(-9, 9), r(-9, 9)],
    { sag: r(-0.2, 1), thick: r(0.001, 0.3), parts: int(1, 30) },
  ];
  return [o, parts.rope(...o)];
});
await run('loft', 80, () => {
  const o = Array.from({ length: int(2, 14) }, (_, i) => ({
    x: i * r(0.8, 1.2),
    y: r(-0.3, 0.3),
    high: r(0, 2),
    wide: r(0, 2),
  }));
  return [o, life.loft(o, int(3, 40))];
});
await run('swarm', 40, () => {
  const o = {
      kind: pick(life.kinds),
      count: pick([1, 2, 7, 60, 300]),
      size: r(0.02, 6),
      room: [r(0.5, 80), r(0.2, 40), r(0.5, 80)],
      seed: int(0, 999),
      speed: pick([null, r(0.01, 40)]),
    },
    w = life.createSwarm(o);
  for (let i = 0; i < 240; i++)
    w.update(pick([0, 0.001, 1 / 60, 0.5, 3]), {
      fear: R() < 0.3 ? [[...w.places.slice(0, 3), r(0, 9)]] : [],
      goal: R() < 0.2 ? [...w.places.slice(0, 3)] : null,
    });
  return [
    o,
    w.places.every(Number.isFinite) && w.object.instanceMatrix.array.every(Number.isFinite)
      ? ''
      : 'places are not numbers',
  ];
});
await run('ocean', 40, () => {
  const o = {
      mood: pick(['noon', 'dusk', 'night', 'storm']),
      wind: pick([0, 0.1, r(0, 30), 60]),
      from: r(-9, 9),
      seed: int(0, 9999),
      detail: r(0.02, 0.3),
    },
    w = createOcean(o),
    b = w.float(new THREE.Group(), {
      long: r(0.5, 300),
      wide: r(0.2, 60),
      deep: r(-3, 9),
      speed: r(0.1, 60),
      turn: r(0, 3),
    }),
    cam = new THREE.PerspectiveCamera();
  for (let i = 0; i < 3; i++) w.shore(r(-40, 40), r(-40, 40), r(0, 30));
  w.lighthouse({ at: [r(-90, 90), r(0, 90), r(-90, 90)] });
  let q;
  for (let i = 0; i < 200; i++) {
    w.update(cam, pick([0, 1 / 60, 0.4]));
    q = b.update(pick([0, 1 / 60, 0.4, 5]), { gas: r(-1, 1), helm: r(-1, 1) });
  }
  w.mood(pick(w.moods), r(0, 1));
  return [
    o,
    Object.values(q).every((v) => typeof v !== 'number' || Number.isFinite(v)) &&
    Number.isFinite(w.height(3, 4)) &&
    !g(w.sea.geometry)
      ? ''
      : 'numbers are lost',
  ];
});
function g(x) {
  return good(x);
}
await run('cup', 36, async () => {
  const o = { form: pick(forms), glaze: pick(glazes), seed: int(0, 99999), pieces: int(2, 40) },
    c = await createCup(o);
  c.set({ apart: r(-1, 2), crack: r(-1, 2), lacquer: r(-1, 2), gold: r(-1, 2) }, r(0, 99));
  if (c.pieces.length !== o.pieces) return [o, `gives ${c.pieces.length} pieces`];
  for (const p of c.pieces) {
    const w = good(p.mesh.geometry);
    if (w) return [o, w];
  }
  return [o, ''];
});
await run('shatter', 60, () => {
  const [name, geo] = pick([
      ['box', new THREE.BoxGeometry(r(0.1, 5), r(0.1, 5), r(0.1, 5))],
      ['ball', new THREE.SphereGeometry(r(0.1, 4), 16, 10)],
      ['can', new THREE.CylinderGeometry(r(0.1, 2), r(0.1, 2), r(0.1, 4), 14)],
      ['cone', new THREE.ConeGeometry(r(0.1, 2), r(0.1, 4), 9)],
    ]),
    o = { name, pieces: int(1, 50), seed: int(0, 9999) },
    l = shatter(geo, o);
  const list = Array.isArray(l) ? l : l.pieces;
  for (const p of list)
    for (const q of p.isBufferGeometry ? [p] : Object.values(p).filter((x) => x?.isBufferGeometry)) {
      const w = good(q);
      if (w && w !== 'empty') return [o, w];
    }
  return [o, list.length ? '' : 'no pieces'];
});
await run('lathe', 80, () => {
  const p = [];
  let y = 0;
  for (let i = 0; i < int(2, 14); i++) {
    p.push([Math.max(0, r(-0.3, 2)), y]);
    y += r(0, 1);
  }
  const n = int(3, 120);
  return [{ p, n }, cut.lathe(p, n, R() < 0.5)];
});
await run('slab', 80, () => {
  const n = int(3, 40),
    out = Array.from({ length: n }, (_, i) => cut.at((i / n) * 360, r(0.7, 1.3))),
    o = [out, R() < 0.5 ? [cut.circle(r(0.05, 0.4))] : [], 0, r(0.01, 2), r(0, 0.2)];
  return [{ n, o: o.slice(2) }, cut.slab(...o)];
});
await run('drift', 30, () => {
  const o = { kind: pick(['smoke', 'steam', 'spray', 'dust', 'embers']), most: int(1, 300), size: r(0.01, 20) },
    d = createDrift(o);
  for (let i = 0; i < 50; i++) {
    d.blow([r(-9, 9), 0, 0], [r(-9, 9), 0, 0], int(0, 20));
    d.update(0.05, { wind: [1, 0, 0], light: 1 });
  }
  return [
    o,
    Object.values(d.object.geometry.attributes).every((a) => a.array.every(Number.isFinite)) ? '' : 'not a number',
  ];
});
await run('still', 40, () => {
  const root = new THREE.Group(),
    keep = [];
  for (let i = 0; i < int(0, 40); i++) {
    const m = new THREE.Mesh(
      pick([
        new THREE.BoxGeometry(),
        new THREE.PlaneGeometry(),
        new THREE.SphereGeometry(1, 5, 4),
        new THREE.BoxGeometry().toNonIndexed(),
      ]),
      pick([
        new THREE.MeshStandardMaterial({ color: int(0, 0xffffff) }),
        new THREE.MeshBasicMaterial(),
        new THREE.MeshPhysicalMaterial(),
        new THREE.MeshStandardMaterial({ transparent: true, opacity: 0.4 }),
      ]),
    );
    m.scale.set(r(-2, 2), r(-2, 2), r(-2, 2));
    m.position.set(r(-5, 5), r(-5, 5), r(-5, 5));
    (R() < 0.4 && root.children.length ? pick(root.children) : root).add(m);
    if (R() < 0.1) keep.push(m);
  }
  const a = new THREE.Box3().setFromObject(root, true);
  still(root, { keep });
  const b = new THREE.Box3().setFromObject(root, true);
  let w = '';
  root.traverse((o) => {
    if (o.isMesh) w ||= good(o.geometry);
  });
  return [
    keep.length,
    w || (a.isEmpty() && b.isEmpty())
      ? w
      : a.min.distanceTo(b.min) + a.max.distanceTo(b.max) > 1e-3
        ? `things move by ${(a.min.distanceTo(b.min) + a.max.distanceTo(b.max)).toFixed(3)}`
        : '',
  ];
});
await run('track', 60, () => {
  const k = Array.from({ length: int(1, 6) }, (_, i) => [i * r(0, 2), r(-9, 9), pick(Object.keys(EASE))]).sort(
      (a, b) => a[0] - b[0],
    ),
    f = track(k);
  for (const t of [-1, 0, 0.5, 3, 99]) if (!Number.isFinite(f(t))) return [k, `not a number at ${t}`];
  return [k, ''];
});
console.log(bad.size ? [...bad].map(([k, [n, o]]) => `${n}x ${k}\n     ${o}`).join('\n') : 'nothing broke');
