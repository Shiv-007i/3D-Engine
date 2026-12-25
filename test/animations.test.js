import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import * as THREE from 'three';
import { script } from '../pipelines/animations/act.mjs';
import { dull, feel } from '../pipelines/animations/feel.mjs';
import { reach } from '../runtime/skeleton.js';

const job = JSON.parse(fs.readFileSync('examples/3d/animations/ronin_moves.json', 'utf8'));
const at = (o) => new THREE.Vector3().setFromMatrixPosition(o.matrixWorld);

test('sword moves pass through their keys and never swing past them', () => {
  for (const [name, c] of Object.entries(job.clips)) {
    if (!c.keys) continue;
    const line = script(c.keys),
      guards = c.keys.filter((k) => k.guard).map((k) => k.guard);
    for (const k of c.keys)
      if (k.guard) line.at(k.t).guard.forEach((v, i) => assert.ok(Math.abs(v - k.guard[i]) < 1e-9, name));
    for (let t = 0; t <= line.length; t += 0.01)
      line.at(t).guard.forEach((v, i) => {
        const all = guards.map((g) => g[i]);
        assert.ok(v >= Math.min(...all) - 1e-9 && v <= Math.max(...all) + 1e-9, `${name} at ${t.toFixed(2)}`);
      });
  }
});

test('every cut starts and ends in the guard, so that cuts can follow each other', () => {
  const guard = script(job.clips.guard.keys).at(0);
  for (const n of ['cut_1', 'cut_2', 'cut_3', 'thrust', 'block']) {
    const line = script(job.clips[n].keys);
    for (const t of [0, line.length])
      for (const k of ['guard', 'blade', 'hips', 'left', 'right'])
        line.at(t)[k].forEach((v, i) => assert.ok(Math.abs(v - guard[k][i]) < 0.03, `${n} ${k}`));
  }
});

test('an arm reaches its goal and keeps its length, also when the goal is too far', () => {
  const upper = new THREE.Object3D(),
    lower = new THREE.Object3D(),
    hand = new THREE.Object3D();
  new THREE.Group().add(upper);
  upper.add(lower);
  lower.add(hand);
  lower.position.set(0, 0.3, 0);
  hand.position.set(0, 0.28, 0.02);
  upper.updateWorldMatrix(true, true);
  const goal = new THREE.Vector3(0.2, 0.1, 0.35);
  reach(upper, lower, hand, goal, new THREE.Vector3(0, -1, 0));
  assert.ok(at(hand).distanceTo(goal) < 1e-3);
  assert.ok(at(lower).y < 0.05, 'the elbow hangs down');
  reach(upper, lower, hand, new THREE.Vector3(5, 0, 0));
  assert.ok(Math.abs(at(hand).length() - (0.3 + Math.hypot(0.28, 0.02))) < 0.01);
});

test('an even swing is called dull, a sudden one is not', () => {
  const swing = (curve) =>
    Array.from({ length: 97 }, (_, i) => {
      const a = curve(i / 240) * 2.6;
      return new THREE.Vector3(Math.sin(a) * 1.2, 1, Math.cos(a) * 1.2);
    });
  const even = feel(
      swing((t) => t / 0.4),
      1 / 240,
    ),
    sudden = feel(
      swing((t) => 1 / (1 + Math.exp(-(t - 0.2) * 70))),
      1 / 240,
      { free: 0.36, step: [0.12, 0.24, 8] },
    );
  assert.ok(dull(even).length >= 4);
  assert.deepEqual(dull(sudden), []);
  assert.ok(Math.abs(sudden.lands - 0.2) < 0.02 && Math.abs(sudden.step - 0.96) < 1e-9);
});
