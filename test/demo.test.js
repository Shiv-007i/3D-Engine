import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { gltf } from '../shared/gltf.mjs';
import { skeleton } from '../pipelines/characters/movement.mjs';
import { createMotion } from '../runtime/motion.js';
import { bladeOf, spot } from '../runtime/skeleton.js';
import { MOVES } from '../runtime/swordplay.js';
import { Hero } from '../examples/demo/hero.js';
import { Solids } from '../examples/demo/physics.js';
import { ACTS, Show, SHOTS } from '../examples/demo/show.js';
import { EDGE, fill, grows, KINDS, START } from '../examples/demo/world.js';

const file = fs.readFileSync('examples/3d/out/steps/steps.steps.bin'),
  steps = file.buffer.slice(file.byteOffset, file.byteOffset + file.length);
const io = await gltf(),
  solid = async (id) => (await io.read(`examples/3d/out/${id}/${id}.glb`)).getRoot().getAsset().extras.solid,
  trees = {};
for (const k of KINDS) trees[k] = await solid(k);
const solids = new Solids({ edge: EDGE }),
  places = fill(solids, {
    shrine: await solid('shrine_01'),
    gate: await solid('torii_01'),
    lantern: await solid('lantern_01'),
    trees,
  });
const STAND = { radius: 0.32, height: 1.84, step: 0.46 },
  dt = 1 / 60,
  model = async () =>
    createMotion(
      await skeleton('examples/3d/out/crimson_ronin/crimson_ronin.glb'),
      process.env.RECORDED ? steps : undefined,
    );
const walkTo = (h, x, z, seconds = 8) => {
  for (let t = 0; t < seconds; t += dt) {
    const dx = x - h.p.x,
      dz = z - h.p.z,
      d = Math.hypot(dx, dz);
    if (d < 0.15) return true;
    h.update(dt, t, { x: dx / d, z: dz / d, walk: d < 1.5 });
  }
  return false;
};

test('he starts free, the way is open, and no tree stands in the court or in the hall', () => {
  assert.equal(solids.depth(START, STAND), 0);
  for (let z = 5; z < 48; z += 0.25)
    assert.equal(solids.depth({ x: 0, y: 0, z }, STAND), 0, `something on the path at ${z}`);
  for (const [k, list] of Object.entries(places))
    if (k !== 'camellia')
      for (const t of list)
        assert.ok(
          Math.hypot(t.x, t.z - 9.6) > 6 && Math.max(Math.abs(t.x) - 3.8, Math.abs(t.z) - 4.4) > 0.5,
          `${k} at ${t.x.toFixed(1)}, ${t.z.toFixed(1)}`,
        );
  assert.equal(grows(0, 20), 0);
  assert.equal(grows(0, 0), 0);
  assert.ok(grows(12, 20) > 0.3);
});

test('through the gates, up the steps, and down again', async () => {
  const h = new Hero(solids, await model(), START);
  assert.ok(walkTo(h, 0, 6, 12));
  assert.ok(walkTo(h, 0.9, 2.95), `stopped at ${h.p.x.toFixed(2)}, ${h.p.y.toFixed(2)}, ${h.p.z.toFixed(2)}`);
  assert.ok(h.p.y > 0.55, `on the steps: ${h.p.y}`);
  assert.ok(walkTo(h, 0, 7));
  assert.ok(h.p.y < 0.05);
});

test('every sword move: hands stay on the handle, nothing breaks, he ends on his feet', async () => {
  const m = await model();
  for (const name of Object.keys(MOVES).filter(
    (n) =>
      Number.isFinite(MOVES[n].end) && !['flinchA', 'flinchB', 'reel', 'fall', 'defeat', 'comet', 'impact'].includes(n),
  )) {
    for (let t = 0, first = true; t < Math.min(MOVES[name].end, 3) + 0.6; t += dt) {
      if (first) {
        m.attack(name, true);
        first = false;
      }
      m.update(dt, t);
      const { guard, dir } = bladeOf(m.w),
        hand = spot(m.b.RightHand);
      assert.ok(
        [guard, dir, hand].every((v) => Number.isFinite(v.x + v.y + v.z)),
        `${name} at ${t}`,
      );
      if (m.sword.reach > 0.99 && m.sword.t > 0.12)
        assert.ok(
          hand.distanceTo(guard) < 0.24,
          `${name}: the hand is ${hand.distanceTo(guard).toFixed(2)} m from the guard at ${m.sword.t.toFixed(2)}`,
        );
    }
  }
});

test('the film plays to its end, every act and every shot, and he kneels before the hall', async () => {
  const h = new Hero(solids, await model(), START),
    show = new Show(h),
    eye = {
      set(...a) {
        this.at = a;
      },
    },
    shots = new Set();
  let t = 0;
  for (; t < 70 && !(show.over && show.t > 2); t += dt) {
    h.update(dt, t, show.input(dt));
    show.camera(eye, { set() {} });
    shots.add(show.shot);
    assert.ok(eye.at.every(Number.isFinite) && solids.depth(h.p, STAND) <= 0.01);
  }
  assert.ok(show.over && show.act === ACTS.length - 1, `stopped in act ${show.act}`);
  assert.equal(shots.size, SHOTS.length);
  assert.ok(Math.abs(h.p.x) < 0.6 && Math.abs(h.p.z - 9) < 0.8, `kneels at ${h.p.x.toFixed(2)}, ${h.p.z.toFixed(2)}`);
});
