import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { skeleton } from '../pipelines/characters/movement.mjs';
import { Steps } from '../runtime/steps.js';
import { wearer } from '../runtime/skeleton.js';

const w = wearer(await skeleton('examples/3d/out/crimson_ronin/crimson_ronin.glb')),
  places = Object.fromEntries(
    Object.entries(w.bones)
      .filter(([, b]) => w.rest.get(b))
      .map(([n, b]) => [n, w.rest.get(b).at]),
  );
const file = fs.readFileSync('examples/3d/out/steps/steps.steps.bin'),
  steps = new Steps(file.buffer.slice(file.byteOffset, file.byteOffset + file.length), places);
const go = (v, seconds = 3) => {
  let sum = 0,
    n = 0,
    biggest = 0,
    was = null;
  for (let t = 0; t < seconds; t += 1 / 60) {
    steps.update(1 / 60, { x: 0, z: v, toX: 0, toZ: v, turn: 0, toTurn: 0 });
    if (t > 1) {
      sum += Math.hypot(...steps.move(steps.at).slice(0, 2));
      n++;
    }
    const q = steps.pose.map((p) => p.clone());
    if (was)
      q.forEach((p, i) => {
        biggest = Math.max(biggest, p.angleTo(was[i]));
      });
    was = q;
    assert.ok(steps.pose.every((p) => Number.isFinite(p.x + p.w)) && steps.hip.y > 0.6 && steps.hip.y < 1.2);
  }
  return { own: sum / n, biggest };
};

test('he stands when he stands, walks when he walks and runs when he runs', () => {
  assert.ok(go(0).own < 0.15);
  const walk = go(1.4).own;
  assert.ok(walk > 0.9 && walk < 2, `walk ${walk}`);
  const run = go(4).own;
  assert.ok(run > 3 && run < 5, `run ${run}`);
  assert.ok(go(0).own < 0.15);
});
test('no limb jumps when he goes over from one recording to another', () => {
  for (const v of [0, 4, 0, 1.4, 5.8, 1, 0]) assert.ok(go(v, 1.5).biggest < 0.45, `at ${v} m/s`);
});
