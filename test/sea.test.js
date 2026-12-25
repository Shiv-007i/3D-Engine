import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import * as THREE from 'three';
import { createOcean } from '../runtime/ocean.js';
import { createSolid } from '../runtime/solid.js';

const eye = new THREE.PerspectiveCamera(),
  bytes = fs.readFileSync('runtime/vendor/box3d/box3d.wasm');
import { createCup } from '../runtime/cup.js';
test('ocean: the height is that of the drop really above the place, and the sea is level on the whole', () => {
  const o = createOcean({ wind: 12 });
  o.update(eye, 7.3);
  let sum = 0,
    worst = 0,
    n = 0;
  for (let x = -120; x < 120; x += 7)
    for (let z = -120; z < 120; z += 7) {
      const h = o.height(x, z);
      sum += h;
      n++;
      const a = x + 0.05,
        slope = Math.abs(o.height(a, z) - h) / 0.05;
      worst = Math.max(worst, slope);
    }
  assert.ok(Math.abs(sum / n) < 0.7, 'level');
  assert.ok(worst < 1.6, `no cliffs: ${worst}`);
  const steep = o.waves.reduce((s, w) => s + w.k * w.high * w.steep, 0);
  assert.ok(steep < 1, 'crests never fold over');
  assert.throws(() => createOcean({ mood: 'pink' }), /mood is noon/);
});
test('ocean: a ship rides the waves, moves ahead, turns, and never dives or flies', () => {
  for (const wind of [5, 9, 15]) {
    const o = createOcean({ wind }),
      ship = new THREE.Group(),
      boat = o.float(ship, { long: 24, wide: 7 });
    let far = 0,
      lean = 0;
    for (let t = 0; t < 60 * 60; t++) {
      o.update(eye, 1 / 60);
      const s = boat.update(1 / 60, { gas: 1, helm: t > 1200 ? 0.5 : 0 });
      if (t > 300) {
        far = Math.max(far, Math.abs(s.y - o.height(s.x, s.z)));
        lean = Math.max(lean, Math.abs(s.pitch), Math.abs(s.roll));
      }
    }
    assert.ok(far < 0.55 + wind * 0.17, `wind ${wind}: ${far} m from the water`);
    assert.ok(lean < 0.75, `wind ${wind}: leans ${lean}`);
    assert.ok(boat.state.speed > 8 && Math.abs(boat.state.way) > 1);
  }
});
test('ocean: a ship steered straight at a rock slides round it and is never held; deep lets it sink in', () => {
  const o = createOcean({ wind: 6 }),
    ship = new THREE.Group(),
    boat = o.float(ship, { long: 24, wide: 7, deep: 1.5 });
  o.shore(80, 3, 25);
  let near = 999,
    slow = 99,
    s;
  for (let t = 0; t < 40; t += 1 / 30) {
    o.update({ position: new THREE.Vector3() }, 1 / 30);
    s = boat.update(1 / 30, { gas: 1 });
    near = Math.min(near, Math.hypot(s.x - 80, s.z - 3));
    if (t > 8) slow = Math.min(slow, s.speed);
  }
  assert.ok(
    near >= 25 && slow > 1.5 && Math.hypot(s.x - 80, s.z - 3) > 60,
    [near, slow, s.x, s.z].map((v) => v.toFixed(1)).join(' '),
  );
  assert.ok(Math.abs(s.y - ship.position.y - 1.5) < 1e-6);
});
test('solid: falls as it should, reports the blow, holds a tower, and worlds do not mix', async () => {
  const a = await createSolid({ bytes }),
    b = await createSolid({ bytes, gravity: 1.62 }),
    floor = { size: [50, 2, 50], at: [0, -1, 0], still: true };
  let hard = 0;
  for (const w of [a, b]) w.add(floor);
  const x = a.add({ at: [0, 5.5, 0] }),
    y = b.add({ at: [0, 5.5, 0] });
  for (let i = 0; i < 66; i++) {
    for (const h of a.step()) hard = Math.max(hard, h.speed);
    b.step();
  }
  assert.ok(Math.abs(hard - 9.9) < 0.4, `${hard} m/s`);
  assert.ok(a.where(x)[1] < 0.6 && b.where(y)[1] > 4);
  a.take(x);
  const tower = Array.from({ length: 12 }, (_, i) => a.add({ size: [0.5, 0.5, 0.5], at: [4, 0.25 + i * 0.5, 0] }));
  for (let i = 0; i < 300; i++) a.step();
  assert.ok(Math.abs(a.where(tower[11])[1] - 5.75) < 0.1);
  const pile = Array.from({ length: 300 }, (_, i) =>
    a.add({
      size: [0.4, 0.4, 0.4],
      at: [-6 + (i % 5) * 0.5, 0.3 + Math.floor(i / 25) * 0.5, (Math.floor(i / 5) % 5) * 0.5],
    }),
  );
  for (let i = 0; i < 200; i++) a.step();
  assert.ok(
    pile.every((i) => a.where(i)[1] > 0.1),
    'nothing sinks',
  );
  await assert.rejects(async () => a.add({ shape: 'cone' }), /shape is box/);
});

test(
  'cup: every seed and every number of pieces comes to an end, with that many whole pieces',
  { timeout: 60000 },
  async () => {
    for (const pieces of [3, 8, 15, 28])
      for (const seed of [1, 19, 77]) {
        const cup = await createCup({ seed, pieces });
        assert.equal(cup.pieces.length, pieces);
        for (const p of cup.pieces)
          assert.ok((p.mesh ?? p).geometry.attributes.position.array.every(Number.isFinite), `${seed} ${pieces}`);
      }
  },
);

test('ocean: the deck leans with the wave, not into it', () => {
  const ocean = createOcean({ wind: 12 }),
    ship = new THREE.Group(),
    boat = ocean.float(ship, { long: 24, wide: 7 }),
    camera = new THREE.PerspectiveCamera(),
    right = new THREE.Vector3(),
    left = new THREE.Vector3();
  let same = 0,
    all = 0;
  for (let i = 0; i < 2400; i++) {
    boat.update(1 / 60, { gas: 0.5 });
    ocean.update(camera, 1 / 60);
    ship.updateMatrixWorld();
    right.set(0, 0, 3).applyMatrix4(ship.matrixWorld);
    left.set(0, 0, -3).applyMatrix4(ship.matrixWorld);
    const sea = ocean.height(right.x, right.z) - ocean.height(left.x, left.z);
    if (Math.abs(sea) < 0.15) continue;
    all++;
    if (Math.sign(right.y - left.y) === Math.sign(sea)) same++;
  }
  assert.ok(same / all > 0.8, `only ${Math.round((same / all) * 100)} %`);
});
test('shaders: no smoothstep from high to low, it is undefined on some graphics cards', () => {
  for (const f of fs.readdirSync('runtime').filter((f) => f.endsWith('.js')))
    for (const [text, a, b] of fs
      .readFileSync(`runtime/${f}`, 'utf8')
      .matchAll(/smoothstep\((-?[\d.]+), ?(-?[\d.]+),/g))
      assert.ok(+a <= +b, `${f}: ${text}`);
});
