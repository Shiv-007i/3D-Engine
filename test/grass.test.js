import assert from 'node:assert/strict';
import test from 'node:test';
import { sorted } from '../pipelines/grass/run.mjs';
import { gltf } from '../shared/gltf.mjs';
import { TOOLS } from '../shared/tools.mjs';
import { Wind } from '../runtime/wind.js';

test('blades are sorted so that any first part is a thinner meadow, and each knows its foot', () => {
  const position = [],
    normal = [],
    uv = [],
    index = [];
  for (let i = 0; i < 50; i++) {
    const x = i % 10,
      z = Math.floor(i / 10),
      v = position.length / 3;
    position.push(x, 0, z, x + 0.1, 0, z, x + 0.3, 1, z);
    normal.push(0, 0, 1, 0, 0, 1, 0, 0, 1);
    uv.push(0, 0, 0, 0, 0, 1);
    index.push(v, v + 1, v + 2);
  }
  const g = sorted(position, normal, position, uv, index, 3);
  assert.equal(g.position.length, position.length);
  assert.equal(g.simple.length, 150);
  for (let i = 0; i < 50; i++)
    for (let k = 0; k < 3; k++) {
      const v = i * 3 + k;
      assert.ok(
        Math.abs(g.foot[v * 4] - g.position[i * 9] - 0.05) < 1e-6 ||
          Math.abs(g.foot[v * 4] - g.position[i * 9] + 0.05) < 1e-6,
      );
      assert.ok(g.foot[v * 4 + 2] >= (i ? g.foot[(i - 1) * 12 + 2] : 0));
    }
  const part = new Set(g.index.slice(0, 75).map((v) => Math.floor(g.position[v * 3])));
  assert.ok(part.size > 6, 'the first half stands everywhere');
});

test('the meadow in the repo has near and far blades', async () => {
  const meshes = (await (await gltf()).read('examples/3d/out/meadow/meadow.glb'))
      .getRoot()
      .listMeshes()
      .map((m) => m.listPrimitives()[0]),
    [near, far] = meshes.map((p) => p.getIndices().getCount());
  assert.ok(near / far > 2.5);
  assert.ok(meshes.every((p) => p.getAttribute('_FOOT')));
});

test('the wind comes in gusts and never leaves its range', () => {
  const w = new Wind(),
    seen = [];
  for (let t = 0; t < 200; t += 0.5) {
    w.update(t);
    const g = w.gust(3, -8);
    assert.ok(g >= 0 && g <= 1);
    seen.push(g);
  }
  assert.ok(Math.max(...seen) - Math.min(...seen) > 0.5);
});

test('outside tools: each says what it is for, big or restricted ones are links with a warning', () => {
  for (const [id, t] of Object.entries(TOOLS)) {
    assert.ok(t.use && t.avoid && t.licence && t.url.startsWith('https://'), id);
    if (t.how === 'add') assert.match(t.commit, /^[0-9a-f]{40}$/, id);
    else assert.ok(t.warning, id);
    if (t.megabytes > 500 || /paid|NC/.test(t.licence)) assert.equal(t.how, 'link', id);
  }
});
