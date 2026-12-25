import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { boxesOf } from '../pipelines/buildings/solid.mjs';

const triangles = (g) => {
  const p = g.toNonIndexed().attributes.position.array,
    out = [];
  for (let i = 0; i < p.length; i += 9) out.push([0, 3, 6].map((k) => [...p.slice(i + k, i + k + 3)]));
  return out;
};

test('a straight beam is one box, a slanting one leaves the room below it free', () => {
  assert.equal(boxesOf(triangles(new THREE.BoxGeometry(0.1, 0.1, 2))).length, 1);
  const slant = boxesOf(triangles(new THREE.BoxGeometry(0.1, 0.1, 2).rotateX(0.5)));
  assert.ok(slant.length >= 7);
  const low = (z) => Math.min(...slant.filter((b) => b[2] <= z && b[5] >= z).map((b) => b[1]));
  assert.ok(Math.abs(low(0.75) - low(-0.75)) > 0.6);
  for (const b of slant) assert.ok(b[4] - b[1] < 0.3);
});
