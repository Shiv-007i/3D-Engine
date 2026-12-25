// Robots press keys at random in the demo's world. Three files start them, so that they run side by side.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { gltf } from '../shared/gltf.mjs';
import { skeleton } from '../pipelines/characters/movement.mjs';
import { B } from '../runtime/combos.js';
import { createMotion } from '../runtime/motion.js';
import { Hero } from '../examples/demo/hero.js';
import { Solids } from '../examples/demo/physics.js';
import { EDGE, fill, KINDS } from '../examples/demo/world.js';

const file = fs.readFileSync('examples/3d/out/steps/steps.steps.bin'),
  steps = file.buffer.slice(file.byteOffset, file.byteOffset + file.length);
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
const STAND = { radius: 0.32, height: 1.84, step: 0.46 },
  dt = 1 / 60,
  still = { x: 0, z: 0 },
  model = async () =>
    createMotion(
      await skeleton('examples/3d/out/crimson_ronin/crimson_ronin.glb'),
      process.env.RECORDED ? steps : undefined,
    );

export const robots = (seed) =>
  test(`robots press keys at random (${seed}) and never get into anything, under the ground or stuck`, async () => {
    let s = seed;
    const random = () => (s = (s * 16807) % 2147483647) / 2147483647,
      m = await model(),
      seen = new Set();
    for (let n = 0; n < 34; n++) {
      const r = n % 2 ? 9 * random() : 48 * Math.sqrt(random()),
        a = random() * 6.283,
        x0 = Math.sin(a) * r,
        z0 = Math.cos(a) * r,
        y0 = solids.ground({ x: x0, y: 1, z: z0 }, STAND);
      if (solids.depth({ x: x0, y: y0, z: z0 }, STAND) > 0) continue;
      m.sword.move = null;
      m.resting = false;
      const h = new Hero(solids, m, { x: x0, y: y0, z: z0, yaw: a }),
        rate = [1 / 30, 1 / 60, 1 / 144][n % 3];
      let input = { ...still };
      for (let t = 0, next = 0; t < 11; t += rate) {
        if (t >= next) {
          next = t + 0.15 + random() * 0.8;
          const d = random() * 6.283,
            stop = random() < 0.15;
          input = {
            x: stop ? 0 : Math.sin(d),
            z: stop ? 0 : Math.cos(d),
            run: random() < 0.4,
            walk: random() < 0.2,
            guard: random() < 0.1,
            roll: random() < 0.2,
            jump: random() < 0.25,
            press: random() < 0.35 ? B.square : random() < 0.3 ? B.triangle : 0,
            held: [0, B.up, B.down, B.left, B.right][Math.floor(random() * 5)],
          };
        }
        h.update(rate, t, input);
        input = { x: input.x, z: input.z, run: input.run, walk: input.walk, guard: input.guard };
        if (m.sword.move) seen.add(m.sword.move);
        const where = `robot ${n} at ${h.p.x.toFixed(2)}, ${h.p.y.toFixed(2)}, ${h.p.z.toFixed(2)} doing ${m.sword.move}`;
        assert.ok(
          Number.isFinite(h.p.x + h.p.y + h.p.z + m.hero.position.x + m.hero.quaternion.x) &&
            h.p.y > -0.01 &&
            h.p.y < 5,
          where,
        );
        assert.ok(Math.hypot(h.p.x, h.p.z) <= EDGE + 0.01, where);
        if (h.onGround)
          assert.ok(
            solids.depth(h.p, h.body) <= 0.01,
            `inside something: ${solids.depth(h.p, h.body).toFixed(3)}, ${where}`,
          );
      }
      for (let t = 0; t < 2.5; t += dt) h.update(dt, t, still);
      const from = { ...h.p };
      let far = 0;
      for (let i = 0; i < 8 && far < 0.3; i++) {
        h.put({ ...from, yaw: 0 });
        for (let t = 0; t < 0.8; t += dt) h.update(dt, t, { x: Math.sin(i * 0.785), z: Math.cos(i * 0.785) });
        far = Math.max(far, Math.hypot(h.p.x - from.x, h.p.z - from.z));
      }
      assert.ok(far >= 0.3, `robot ${n} is stuck at ${from.x.toFixed(2)}, ${from.y.toFixed(2)}, ${from.z.toFixed(2)}`);
    }
    assert.ok(seen.size > 14, `only ${seen.size} different moves`);
  });
