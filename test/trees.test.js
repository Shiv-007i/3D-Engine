import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import * as THREE from 'three';
import { grow } from '../pipelines/trees/grow.mjs';
import { createForest } from '../runtime/forest.js';

const jobs = fs
  .readdirSync('examples/3d/trees')
  .map((f) => [f, JSON.parse(fs.readFileSync(`examples/3d/trees/${f}`, 'utf8'))])
  .filter(([, job]) => !job.treegen); // plants of an outside tool need that tool

for (const [name, job] of jobs)
  test(`${name} grows whole and the same every time`, () => {
    const tree = grow(job);
    assert.deepEqual(tree, grow(job));
    const { solid, ...meshes } = tree;
    assert.ok(solid.length > 5 && solid.every(([, y, , r]) => y > 0 && r > 0.04));
    for (const m of Object.values(meshes)) {
      const points = m.position.length / 3;
      assert.ok([...m.position, ...m.normal, ...m.uv, ...m.colour].every(Number.isFinite));
      assert.ok(
        m.index.every((i) => i < points) && m.normal.length === m.position.length && m.uv.length === points * 2,
      );
    }
    assert.ok(tree.trunkSimple.index.length < tree.trunk.index.length / 2);
  });

test('the first part of the leaves is a thinner tree of the same shape', () => {
  const { card } = grow(jobs[0][1]).leaves,
    cards = card.length / 16;
  const reach = (n) =>
    [0, 1, 2].map((a) => {
      const v = Array.from({ length: n }, (_, i) => card[i * 16 + a]);
      return [Math.min(...v), Math.max(...v)];
    });
  const all = reach(cards),
    part = reach(Math.round(cards * 0.4));
  all.forEach(([lo, hi], a) => assert.ok(part[a][1] - part[a][0] > (hi - lo) * 0.9));
  for (let i = 1; i < cards; i++) assert.ok(card[i * 16 + 3] >= card[(i - 1) * 16 + 3]);
});

test('every tree in view is drawn once, or twice while it changes over', () => {
  const part = (material = new THREE.MeshStandardMaterial()) => new THREE.Mesh(new THREE.PlaneGeometry(4, 6), material);
  const far = part(new THREE.MeshStandardMaterial({ emissiveMap: new THREE.Texture() }));
  far.userData = { views: 16, columns: 8 };
  const forest = createForest(
    { trunk: part(), simple: part(), leaves: part(), far },
    [5, 20, 58, 100].map((d) => ({ x: 0, z: -d })),
  );
  const camera = new THREE.PerspectiveCamera(60, 1.5, 0.1, 500);
  camera.position.y = 1.7;
  forest.update(camera, 0);
  assert.deepEqual(forest.numbers, [2, 1, 2]);
  camera.rotation.y = Math.PI;
  forest.update(camera, 1);
  assert.deepEqual(forest.numbers, [2, 0, 0]);
});
