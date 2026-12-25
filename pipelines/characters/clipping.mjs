// Measures whether cloth goes through the body: every corner of the real, skinned mesh, not only its bones.
//   node pipelines/characters/clipping.mjs [character] [recorded]     he walks, runs, turns, rolls, jumps and fights for 26 seconds
import fs from 'node:fs';
import { ENGINE } from '../../shared/steps.mjs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import * as THREE from 'three';
import { Hero } from '../../examples/demo/hero.js';
import { Solids } from '../../examples/demo/physics.js';
import { createCloth } from '../../runtime/cloth.js';
import { B } from '../../runtime/combos.js';
import { createMotion } from '../../runtime/motion.js';
import { gltf } from '../../shared/gltf.mjs';
import { skeleton } from './movement.mjs';

const CELL = 0.07,
  DEEP = 0.006; // less than 6 mm nobody sees
const key = (x, y, z) =>
  (Math.floor(x / CELL) * 73856093) ^ (Math.floor(y / CELL) * 19349663) ^ (Math.floor(z / CELL) * 83492791);
// what he does: seconds, then keys as hero.js wants them
export const ROUTE = [
  [1.2, {}],
  [1.6, { z: 1, walk: true }],
  [2.2, { z: 1 }],
  [1.2, { z: 1, run: true }],
  [0.9, { z: -1, run: true }],
  [0.8, { x: 1 }],
  [0.7, {}],
  [0.7, { roll: true, z: 1 }],
  [0.6, { z: 1 }],
  [1.0, { jump: true, z: 1 }],
  [0.6, {}],
  ...[
    'slant',
    'rise',
    'whirl',
    'cross',
    'thrust',
    'heaven',
    'sweep',
    'petal',
    'cleave',
    'butterfly',
    'stormLeft',
    'retreat',
  ].map((move) => [0.95, { move, urgent: true }]),
  [1.4, { guard: true, x: 0 }],
  [1.2, {}],
  [1.0, { x: -1, run: true }],
  [1.2, {}],
];

export async function clipping(file, { steps, cloth: options, every = 5 } = {}) {
  const doc = await (await gltf()).read(file),
    node = doc
      .getRoot()
      .listNodes()
      .find((n) => n.getMesh() && n.getSkin()),
    p = node.getMesh().listPrimitives()[0],
    skin = node.getSkin();
  const at = p.getAttribute('POSITION'),
    nor = p.getAttribute('NORMAL'),
    J = p.getAttribute('JOINTS_0'),
    W = p.getAttribute('WEIGHTS_0'),
    n = at.getCount(),
    a = [];
  const names = skin.listJoints().map((j) => j.getName().replace(':', '')),
    inverse = names.map((_, i) => new THREE.Matrix4().fromArray(skin.getInverseBindMatrices().getElement(i, [])));
  const root = await skeleton(file),
    byName = {};
  root.traverse((o) => {
    byName[o.name] ??= o;
  });
  const joints = names.map((x) => byName[x]);
  const P = new Float32Array(n * 3),
    N = new Float32Array(n * 3),
    jn = new Uint16Array(n * 4),
    we = new Float32Array(n * 4),
    kind = [],
    X = new Float32Array(n * 3),
    Y = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    P.set(at.getElement(i, a).slice(0, 3), i * 3);
    N.set(nor.getElement(i, a).slice(0, 3), i * 3);
    jn.set(J.getElement(i, a), i * 4);
    we.set(W.getElement(i, a), i * 4);
    let k = 0;
    for (let q = 1; q < 4; q++) if (we[i * 4 + q] > we[i * 4 + k]) k = q;
    kind[i] =
      names[jn[i * 4 + k]].match(/^spring_([a-z]+)/)?.[1] ??
      (/^(sword|sheath|plate)/.test(names[jn[i * 4 + k]]) ? 'gear' : 'body');
  }
  const mats = joints.map(() => new THREE.Matrix4()),
    m4 = new THREE.Matrix4();
  const pose = () => {
    joints.forEach((j, i) => mats[i].multiplyMatrices(j.matrixWorld, inverse[i]));
    for (let i = 0; i < n; i++) {
      const e = m4.elements.fill(0);
      for (let q = 0; q < 4; q++) {
        const w = we[i * 4 + q];
        if (!w) continue;
        const s = mats[jn[i * 4 + q]].elements;
        for (let c = 0; c < 16; c++) e[c] += s[c] * w;
      }
      const x = P[i * 3],
        y = P[i * 3 + 1],
        z = P[i * 3 + 2],
        u = N[i * 3],
        v = N[i * 3 + 1],
        w = N[i * 3 + 2];
      for (let r = 0; r < 3; r++) {
        X[i * 3 + r] = e[r] * x + e[4 + r] * y + e[8 + r] * z + e[12 + r];
        Y[i * 3 + r] = e[r] * u + e[4 + r] * v + e[8 + r] * w;
      }
      const l = Math.hypot(Y[i * 3], Y[i * 3 + 1], Y[i * 3 + 2]) || 1;
      for (let r = 0; r < 3; r++) Y[i * 3 + r] /= l;
    }
  };
  // cloak corners behind the coat: nearer to the middle of the body than the coat is in the same direction and height
  const under = () => {
    const o = byName.mixamorigHips.getWorldPosition(new THREE.Vector3()),
      far = new Map(),
      at = (i) => {
        const x = X[i * 3] - o.x,
          z = X[i * 3 + 2] - o.z;
        return [
          `${Math.floor((X[i * 3 + 1] - o.y) / 0.05)}|${Math.floor((Math.atan2(z, x) / 6.2832) * 60)}`,
          Math.hypot(x, z),
        ];
      };
    let all = 0,
      bad = 0;
    for (let i = 0; i < n; i++)
      if (kind[i] === 'coat') {
        const [k, d] = at(i);
        far.set(k, Math.max(far.get(k) ?? 0, d));
      }
    for (let i = 0; i < n; i++)
      if (kind[i] === 'cape') {
        const [k, d] = at(i);
        if (far.has(k)) {
          all++;
          if (far.get(k) - d > DEEP) bad++;
        }
      }
    return [all, bad];
  };
  // how deep each cloth corner lies under the nearest skin; 0 if outside
  const depth = (out) => {
    const grid = new Map();
    for (let i = 0; i < n; i++)
      if (kind[i] === 'body') {
        const k = key(X[i * 3], X[i * 3 + 1], X[i * 3 + 2]);
        let l = grid.get(k);
        if (!l) grid.set(k, (l = []));
        l.push(i);
      }
    for (let i = 0; i < n; i++) {
      out[i] = 0;
      if (kind[i] === 'body' || kind[i] === 'gear') continue;
      const x = X[i * 3],
        y = X[i * 3 + 1],
        z = X[i * 3 + 2];
      let best = CELL * CELL,
        b = -1;
      for (let dx = -1; dx < 2; dx++)
        for (let dy = -1; dy < 2; dy++)
          for (let dz = -1; dz < 2; dz++)
            for (const j of grid.get(key(x + dx * CELL, y + dy * CELL, z + dz * CELL)) ?? []) {
              const d = (X[j * 3] - x) ** 2 + (X[j * 3 + 1] - y) ** 2 + (X[j * 3 + 2] - z) ** 2;
              if (d < best) {
                best = d;
                b = j;
              }
            }
      if (b >= 0)
        out[i] = Math.max(
          0,
          -((x - X[b * 3]) * Y[b * 3] + (y - X[b * 3 + 1]) * Y[b * 3 + 1] + (z - X[b * 3 + 2]) * Y[b * 3 + 2]),
        );
    }
    return out;
  };
  root.updateWorldMatrix(true, true);
  pose();
  const built = depth(new Float32Array(n)),
    now = new Float32Array(n);
  const list = [];
  for (let i = 0; i < n; i++)
    if (kind[i] === 'body' || kind[i] === 'gear') {
      let k = 0;
      for (let q = 1; q < 4; q++) if (we[i * 4 + q] > we[i * 4 + k]) k = q;
      list.push({ bone: names[jn[i * 4 + k]].replace('mixamorig', ''), x: X[i * 3], y: X[i * 3 + 1], z: X[i * 3 + 2] });
    }
  const cloth = createCloth(root, { body: options?.tubes ? [] : list, ...options }),
    motion = createMotion(root, steps),
    hero = new Hero(new Solids({ edge: 500 }), motion),
    sum = {},
    dt = 1 / 60;
  let f = 0,
    t = 0,
    spent = 0;
  const pair = [0, 0];
  motion.update(dt, 0);
  cloth.settle();
  // standing still nothing may tremble: how much each point's movement changes from picture to picture, the worst point of a middle picture, in mm
  {
    let a, b;
    const all = [];
    for (let i = 0; i < 90; i++) {
      hero.update(dt, i * dt, { x: 0, z: 0 });
      cloth.update(dt);
      const now = cloth.points.map((q) => q.seen.clone()),
        step = a && now.map((q, k) => q.clone().sub(a[k]));
      if (b && i > 30) all.push(Math.max(...step.map((q, k) => q.distanceTo(b[k]))));
      a = now;
      b = step;
    }
    clipping.tremble = +(all.sort((x, y) => x - y)[all.length >> 1] * 1000).toFixed(2);
  }
  for (const [long, input] of ROUTE) {
    const label =
      input.move ??
      (input.roll
        ? 'roll'
        : input.jump
          ? 'jump'
          : input.guard
            ? 'guard'
            : input.walk
              ? 'walk'
              : input.x || input.z
                ? 'run'
                : 'stand');
    for (let s = 0; s < long; s += dt, t += dt) {
      hero.update(dt, t, s ? { x: 0, z: 0, ...input, move: 0, roll: false, jump: false } : { x: 0, z: 0, ...input });
      const from = performance.now();
      cloth.update(dt);
      spent += performance.now() - from;
      if (f++ % every) continue;
      root.updateWorldMatrix(true, true);
      pose();
      depth(now);
      under().forEach((v, i) => {
        pair[i] += v;
      });
      for (let i = 0; i < n; i++)
        if (kind[i] !== 'body' && kind[i] !== 'gear') {
          const o = (sum[kind[i]] ??= { all: 0, inside: 0, worst: 0, when: {} }),
            d = now[i] - built[i];
          o.all++;
          if (d > DEEP) {
            o.inside++;
            o.when[label] = (o.when[label] ?? 0) + 1;
            if (d > o.worst) o.worst = d;
          }
        }
    }
  }
  clipping.ms = spent / f;
  clipping.cloakUnderCoat = +((pair[1] / pair[0]) * 100).toFixed(1);
  return Object.fromEntries(
    Object.entries(sum).map(([k, o]) => [
      k,
      {
        percent: +((o.inside / o.all) * 100).toFixed(2),
        worstCm: +(o.worst * 100).toFixed(1),
        mostly: Object.entries(o.when)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 4)
          .map(([w, c]) => `${w} ${Math.round((c / o.inside) * 100)}%`)
          .join(', '),
      },
    ]),
  );
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const id = process.argv[2] ?? 'crimson_ronin',
    out = ['3d/out', path.join(ENGINE, 'examples/3d/out')].find((d) => fs.existsSync(path.join(d, id))) ?? '3d/out',
    file = fs.readFileSync(path.join(ENGINE, 'examples/3d/out/steps/steps.steps.bin')),
    steps = process.argv.includes('recorded')
      ? file.buffer.slice(file.byteOffset, file.byteOffset + file.length)
      : undefined;
  const start = performance.now();
  console.table(await clipping(path.join(out, id, `${id}.glb`), { steps }));
  console.log(`trembles ${clipping.tremble} mm standing still`);
  console.log(`cloak under the coat, where they lie on each other: ${clipping.cloakUnderCoat} %`);
  console.log(
    `cloth ${clipping.ms.toFixed(2)} ms a picture; ${((performance.now() - start) / 1000).toFixed(1)} s in all`,
  );
}
