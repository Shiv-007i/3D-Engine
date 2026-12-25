// Loose things and groups of walkers, in the demo's own world.
import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { Solids } from '../examples/demo/physics.js';
import { EDGE, fill, KINDS } from '../examples/demo/world.js';
import { createPaths } from '../runtime/paths.js';
import { createPhysics } from '../runtime/physics.js';
import { gltf } from '../shared/gltf.mjs';

const io = await gltf(),
  solid = async (id) => (await io.read(`examples/3d/out/${id}/${id}.glb`)).getRoot().getAsset().extras.solid,
  trees = {};
for (const k of KINDS) trees[k] = await solid(k);
const solids = new Solids({ edge: EDGE });
fill(solids, {
  shrine: await solid('shrine_01'),
  gate: await solid('torii_01'),
  lantern: await solid('lantern_01'),
  trees,
});
const fixed = { boxes: solids.boxes, posts: [...solids.cells.values()].flat() },
  BODY = { radius: 0.32, height: 1.84, step: 0.46 };
// a crate whose origin is at its foot, as our models have it
const crate = (x, y, z, s = 0.5) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(s, s, s).translate(0, s / 2, 0));
  m.position.set(x, y, z);
  return m;
};
const middle = (m) => new THREE.Vector3(0, 0.25, 0).applyQuaternion(m.quaternion).add(m.position);

test('crates fall, lie still on the ground and sleep; the same twice, at any frame rate they come to rest', async () => {
  const run = async (dt) => {
    const w = await createPhysics(fixed),
      all = Array.from({ length: 40 }, (_, i) =>
        crate((i % 4) * 0.6 - 1, 1 + Math.floor(i / 4) * 0.6, 9 + (i % 3) * 0.1),
      );
    for (const c of all) w.add(c);
    for (let t = 0; t < 12; t += dt) w.update(dt);
    const awake = w.awake;
    w.dispose();
    return { awake, all };
  };
  const [a, b, slow] = [await run(1 / 60), await run(1 / 60), await run(1 / 24)];
  assert.deepEqual(
    a.all.map((c) => c.position.toArray()),
    b.all.map((c) => c.position.toArray()),
  );
  for (const r of [a, slow]) {
    assert.equal(r.awake, 0);
    for (const c of r.all) assert.ok(middle(c).y > 0.23 && middle(c).y < 5.1, `lies at ${middle(c).y}`);
  }
});

test('a person pushes a crate and is not stopped; a blow throws it; a fast one does not pass a wall', async () => {
  const w = await createPhysics({ boxes: [[-5, 0, 5, 5, 3, 5.05]] }),
    c = crate(0, 0, 1),
    hero = w.person();
  w.add(c, { weight: 20 });
  for (let i = 0; i < 90; i++) {
    hero.move({ x: 0, y: 0, z: -1 + i / 45 });
    w.update(1 / 60);
  }
  assert.ok(c.position.z > 1.4 && c.position.z < 3, `pushed to ${c.position.z}`);
  const before = c.position.y;
  assert.equal(w.hit(middle(c), { reach: 1, push: [0, 3, 0] }).length, 1);
  w.update(0.2);
  w.update(0.05);
  assert.ok(c.position.y > before + 0.2);
  w.hit(middle(c), { reach: 1, push: [0, 0, 120] });
  for (let i = 0; i < 120; i++) w.update(1 / 60);
  assert.ok(middle(c).z < 5, `behind the wall at ${middle(c).z}`);
  assert.throws(() => w.add(c, { shape: 'egg' }), /box, barrel or ball/);
  w.dispose();
});

test('there is a way from the gate into the hall, and our own walker can walk it; none into a closed yard', async () => {
  const paths = await createPaths({ ...fixed, edge: EDGE }),
    way = paths.way({ x: 0, z: 37 }, { x: 0, y: 0.9, z: 2.9 });
  assert.ok(way && way.at(-1).y > 0.5);
  const p = { ...way[0], y: 0 };
  for (const q of way.slice(1)) {
    const n = Math.ceil(Math.hypot(q.x - p.x, q.z - p.z) / 0.05);
    for (let k = n; k > 0; k--) {
      solids.walk(p, (q.x - p.x) / k, (q.z - p.z) / k, BODY);
      p.y = solids.ground(p, BODY);
    }
    assert.ok(Math.hypot(p.x - q.x, p.z - q.z) < 0.05);
  }
  const yard = await createPaths({
    boxes: [
      [-4, 0, -4, 4, 2, -3.8],
      [-4, 0, 3.8, 4, 2, 4],
      [-4, 0, -4, -3.8, 2, 4],
      [3.8, 0, -4, 4, 2, 4],
    ],
    edge: 12,
  });
  assert.equal(yard.way({ x: 9, z: 0 }, { x: 0, z: 0 }), null);
  assert.ok(yard.way({ x: 9, z: 0 }, { x: -9, z: 0 }).length > 2);
});

test('thirty walkers reach the court without touching walls or each other', async () => {
  const paths = await createPaths({ ...fixed, edge: EDGE }),
    group = paths.group(),
    all = Array.from({ length: 30 }, (_, i) =>
      group.add({ x: Math.sin((i / 30) * 6.283) * 22, z: Math.cos((i / 30) * 6.283) * 22 }, { speed: 3.5 }),
    );
  for (const one of all) assert.ok(one.go({ x: 0, z: 9.6 }));
  for (let i = 0; i < 900; i++) {
    group.update(1 / 60);
    if (i % 5) continue;
    const p = all.map((o) => o.position);
    p.forEach((a, n) => {
      const y = solids.ground({ ...a, y: a.y + 0.2 }, BODY);
      assert.ok(solids.depth({ ...a, y }, BODY) < 0.03, `walker ${n} in something`);
      for (let m = 0; m < n; m++) assert.ok(Math.hypot(a.x - p[m].x, a.z - p[m].z) > 0.45, 'two in one place');
    });
  }
  assert.ok(all.every((o) => Math.hypot(o.position.x, o.position.z - 9.6) < 4.5));
});
