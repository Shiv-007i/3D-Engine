import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import * as THREE from 'three';
import { createSprings } from '../runtime/springs.js';

test('no two pieces of clothing share a place on the picture', () => {
  const fields = Object.entries(JSON.parse(fs.readFileSync('pipelines/characters/regions.json', 'utf8')));
  for (const [i, [a, [x, y, w, h]]] of fields.entries()) {
    assert.ok(x >= 0 && y >= 0 && x + w <= 16 && y + h <= 16, a);
    for (const [b, [x2, y2, w2, h2]] of fields.slice(i + 1)) assert.ok(x + w <= x2 || x2 + w2 <= x || y + h <= y2 || y2 + h2 <= y, `${a} and ${b}`);
  }
});

function cape() {
  const root = new THREE.Group(), hips = new THREE.Bone(), chain = [];
  hips.name = 'mixamorigHips';
  hips.position.y = 1.5;
  root.add(hips);
  for (let i = 0; i < 4; i++) {
    const b = new THREE.Bone();
    b.name = `spring_cape0_${i}`;
    b.position.y = i ? 0.2 : 0;
    if (!i) b.rotation.x = Math.PI * 0.95;
    (chain.at(-1) ?? hips).add(b);
    chain.push(b);
  }
  return { root, springs: createSprings(root), chain };
}
const tip = (s) => s.links.at(-1).tip;

test('hanging cloth lags behind, comes to rest and keeps its length', () => {
  const { root, springs } = cape();
  springs.settle();
  const still = tip(springs).clone();
  root.position.x = 0.5;
  springs.update(1 / 60);
  assert.ok(tip(springs).x < 0.45, 'it lags behind');
  for (let i = 0; i < 400; i++) springs.update(1 / 60);
  assert.ok(tip(springs).distanceTo(still.clone().setX(still.x + 0.5)) < 0.02, 'it comes to rest');
  assert.ok(Math.abs(springs.links[1].tip.distanceTo(springs.links[0].tip) - 0.2) < 1e-4);
});

test('a long pause or a jump does not tear the cloth', () => {
  const { root, springs } = cape();
  root.position.set(40, 3, -9);
  springs.update(30);
  for (let i = 0; i < 300; i++) springs.update(1 / 20);
  assert.ok(springs.links.every((l) => l.tip.toArray().every(Number.isFinite)));
  assert.ok(Math.abs(tip(springs).x - 40) < 0.1);
});
