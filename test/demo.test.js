import assert from 'node:assert/strict';
import test from 'node:test';
import { gltf } from '../shared/gltf.mjs';
import { Solids } from '../demo/physics.js';
import { Player } from '../demo/player.js';
import { EDGE, fill, HOUSE, KINDS, START } from '../demo/world.js';

const io = await gltf(), extras = async (id) => (await io.read(`3d/out/${id}/${id}.glb`)).getRoot().getAsset().extras;
const clips = (await extras('ronin_moves')).clips, house = (await extras('house_01')).solid, trees = {};
for (const k of KINDS) trees[k] = (await extras(k)).solid;
const solids = new Solids({ edge: EDGE }), places = fill(solids, { house, trees });
const STAND = { radius: 0.32, height: 1.84, step: 0.46 };
const still = { x: 0, z: 0 }, dt = 1 / 60;
const go = (p, x, z, seconds, more = {}) => { for (let t = 0; t < seconds; t += dt) p.update(dt, { x, z, ...more }); return p; };
const at = (x, z, yaw = 0) => new Player(solids, clips, { x, y: solids.ground({ x, y: 1, z }, STAND), z, yaw });
const walkTo = (p, x, z, seconds = 6) => { for (let t = 0; t < seconds; t += dt) { const dx = x - p.p.x, dz = z - p.p.z, d = Math.hypot(dx, dz); if (d < 0.12) return true; p.update(dt, { x: dx / d, z: dz / d, walk: d < 1.5 }); } return false; };

test('he starts free, and trees leave the house alone', () => {
  assert.equal(solids.depth(START, STAND), 0);
  for (const t of Object.values(places).flat()) assert.ok(Math.max(Math.abs(t.x) - 4.9, Math.abs(t.z) - 4.5) > 0.4, `tree at ${t.x.toFixed(1)}, ${t.z.toFixed(1)}`);
});

test('up the step, over the porch, through the door and out again', () => {
  const p = new Player(solids, clips, START), door = 0.38 * HOUSE.size;
  assert.ok(walkTo(p, door, 5)); assert.ok(walkTo(p, door, 3.2)); assert.ok(p.p.y > 0.6, `on the porch: ${p.p.y}`);
  assert.ok(walkTo(p, door, 1.2)); assert.ok(p.p.y > 0.65, 'on the floor inside');
  assert.ok(walkTo(p, 2.6, 0.8), 'across the room'); assert.ok(walkTo(p, door, 1)); assert.ok(walkTo(p, door, 7)); assert.ok(p.p.y < 0.1, 'down on the ground again');
});

test('no way in but the door', () => {
  for (const kind of [{}, { run: true }]) for (let i = 0; i < 72; i++) {
    const a = (i / 72) * 2 * Math.PI, p = at(Math.sin(a) * 9, Math.cos(a) * 9);
    if (solids.depth(p.p, STAND) > 0) continue;
    const inside = () => Math.abs(p.p.x) < 2.95 * HOUSE.size && Math.abs(p.p.z) < 1.95 * HOUSE.size;
    for (let t = 0, was = inside(); t < 5; t += dt) {
      p.update(dt, { x: -Math.sin(a), z: -Math.cos(a), ...kind });
      // the door stands open between x -0.25 and 1.0, on the front
      if (!was && inside()) assert.ok(p.p.z > 2 && p.p.x > -0.26 * HOUSE.size && p.p.x < 1.02 * HOUSE.size, `came in at ${p.p.x.toFixed(2)}, ${p.p.z.toFixed(2)}`);
      was = inside();
    }
  }
});

test('every trunk stops him, at a run and at a sprint, from eight sides', () => {
  for (const kind of KINDS) for (const t of places[kind].filter((t) => Math.hypot(t.x, t.z) < EDGE - 6).slice(0, 12)) for (let i = 0; i < 8; i++) {
    const a = i * 0.785, p = at(t.x + Math.sin(a) * 2.6, t.z + Math.cos(a) * 2.6);
    if (solids.depth(p.p, STAND) > 0) continue;
    for (let k = 0; k < 60; k++) { p.update(dt, { x: -Math.sin(a), z: -Math.cos(a), run: i % 2 === 1 }); assert.ok(solids.depth(p.p, STAND) <= 0.005, `${kind} ${t.x.toFixed(1)}, ${t.z.toFixed(1)}`); }
  }
});

for (const seed of [4, 1234]) test(`three hundred robots press keys at random (${seed}) and never get into anything, under the ground or stuck`, () => {
  let s = seed; const random = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const used = new Set();
  for (let n = 0; n < 300; n++) {
    // half of them close to the house, some of them in it
    const r = n % 2 ? 7 * random() : 50 * Math.sqrt(random()), a = random() * 6.283, p = at(Math.sin(a) * r, Math.cos(a) * r);
    if (solids.depth(p.p, STAND) > 0) continue;
    const rate = [1 / 30, 1 / 60, 1 / 144][n % 3];
    let x = 0, z = 0, input = {};
    for (let t = 0, next = 0; t < 14; t += rate) {
      if (t >= next) { next = t + 0.2 + random() * 0.9; const d = random() * 6.283, still_ = random() < 0.15; x = still_ ? 0 : Math.sin(d); z = still_ ? 0 : Math.cos(d); input = { run: random() < 0.4, walk: random() < 0.2, block: random() < 0.1, cut: random() < 0.25, thrust: random() < 0.1, roll: random() < 0.2, jump: random() < 0.25, draw: random() < 0.1 }; }
      p.update(rate, { x, z, ...input });
      input = { run: input.run, walk: input.walk, block: input.block };
      used.add(p.clip);
      const where = `robot ${n} at ${p.p.x.toFixed(2)}, ${p.p.y.toFixed(2)}, ${p.p.z.toFixed(2)} doing ${p.clip}`;
      assert.ok(Number.isFinite(p.p.x + p.p.y + p.p.z) && p.p.y > -0.01 && p.p.y < 4, where);
      assert.ok(Math.hypot(p.p.x, p.p.z) <= EDGE + 0.01, where);
      // standing on a step he is on his way up: up to a step's height he may still be lower
      if (p.onGround) assert.ok(solids.depth(p.p, p.body) <= 0.01, `inside something: ${solids.depth(p.p, p.body).toFixed(3)}, ${where}`);
      assert.ok(p.showTime <= clips[p.clip].seconds + 1e-6, where);
    }
    // stuck? then no direction would lead anywhere
    go(p, 0, 0, 2.5);
    const from = { ...p.p };
    let far = 0;
    for (let i = 0; i < 8 && far < 0.3; i++) { const q = at(from.x, from.z); q.p.y = from.y; go(q, Math.sin(i * 0.785), Math.cos(i * 0.785), 0.8); far = Math.max(far, Math.hypot(q.p.x - from.x, q.p.z - from.z)); }
    assert.ok(far >= 0.3, `robot ${n} is stuck at ${from.x.toFixed(2)}, ${from.y.toFixed(2)}, ${from.z.toFixed(2)}`);
  }
  for (const c of Object.keys(clips).filter((c) => !['jump_start', 'hit', 'fall'].includes(c))) assert.ok(used.has(c), `${c} was never shown`);
});

test('the sword comes out with the first cut, cuts follow each other, and it goes back', () => {
  const p = new Player(solids, clips, START);
  p.update(dt, { ...still, cut: true }); assert.equal(p.clip, 'draw');
  const seen = [];
  for (let i = 0; i < 240; i++) { p.update(dt, { ...still, cut: i % 12 === 0 }); if (seen.at(-1) !== p.clip) seen.push(p.clip); }
  assert.deepEqual(seen.slice(0, 5), ['draw', 'cut_1', 'cut_2', 'cut_3', 'cut_1']);
  go(p, 0, 0, 2); assert.equal(p.clip, 'guard');
  go(p, 0, 0, 0.6, { block: true }); assert.equal(p.clip, 'block'); go(p, 0, 0, 2);
  p.update(dt, { ...still, draw: true }); go(p, 0, 0, 3); assert.equal(p.clip, 'idle'); assert.equal(p.armed, false);
});
