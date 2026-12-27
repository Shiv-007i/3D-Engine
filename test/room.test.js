import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { also, baked } from '../runtime/baked.js';
import { createHair } from '../runtime/hair.js';
import { createKey, EYES, lightFace } from '../runtime/portrait.js';
import { move, settle } from '../runtime/walk.js';
import { openEye } from '../shared/photo.mjs';
import { BROWSER, serve } from '../shared/preview.mjs';
import { addressOf } from '../shared/steps.mjs';

const away = ([a, b, c, d], x, z) => Math.hypot(Math.max(a, Math.min(c, x)) - x, Math.max(b, Math.min(d, z)) - z);

test('who walks never gets into anything, also in a hurry on a slow computer, and does get about', () => {
  let s = 9;
  const random = () => (s = (s * 48271) % 2147483647) / 2147483647,
    wide = 0.13,
    solid = [
      [-1, -1, 10, 0],
      [-1, 8, 10, 9],
      [-1, -1, 0, 9],
      [9, -1, 10, 9],
      // a thin wall, and thirty desks
      [4.4, 0, 4.42, 3.4],
      ...Array.from({ length: 30 }, (_, i) => [
        1 + (i % 6) * 1.3,
        1 + Math.floor(i / 6) * 1.3,
        1.6 + (i % 6) * 1.3,
        1.5 + Math.floor(i / 6) * 1.3,
      ]),
    ];
  for (const dt of [1 / 144, 1 / 30, 1 / 5]) {
    const [x, z] = settle(solid, wide, 1.3, 1.2),
      me = { x, z, yaw: 0, vx: 0, vz: 0 };
    let way = 0;
    for (let t = 0; t < 120; t += dt) {
      if (random() < dt * 2) me.yaw = random() * 6.3;
      const from = [me.x, me.z];
      move(me, 1, random() * 2 - 1, dt, { solid, wide, speed: 6 });
      way += Math.hypot(me.x - from[0], me.z - from[1]);
      for (const b of solid) assert.ok(away(b, me.x, me.z) > wide - 1e-9, `at ${dt} s inside ${b}`);
    }
    assert.ok(way > 40, `only ${way} m in two minutes`);
  }
});

test('nobody begins inside something, and a place with no way out is told', () => {
  const desk = [[0, 0, 2, 2]],
    [x, z] = settle(desk, 0.2, 1, 1.8);
  assert.ok(away(desk[0], x, z) > 0.2 && Math.hypot(x - 1, z - 1.8) < 0.6);
  assert.deepEqual(settle(desk, 0.2, 5, 5), [5, 5]);
  assert.equal(settle([[-99, -99, 99, 99]], 0.2, 0, 0), null);
});

test('hair: true numbers, the same each time, another seed another head, short hair is short all over', () => {
  const key = createKey(),
    make = (o) => createHair(key, o).geometry,
    low = (g) => {
      g.computeBoundingBox();
      return g.boundingBox.min.y;
    },
    a = make({});
  for (const n of ['position', 'normal', 'lock', 'along']) assert.ok(a.attributes[n].array.every(Number.isFinite), n);
  assert.deepEqual(a.attributes.position.array, make({}).attributes.position.array);
  assert.notDeepEqual(a.attributes.position.array, make({ seed: 8 }).attributes.position.array);
  assert.ok(low(a) < -0.45 && low(make({ long: 0.4 })) > -0.35, `${low(a)}, ${low(make({ long: 0.4 }))}`);
  assert.ok(make({ fringe: false }).index.count < a.index.count);
  assert.throws(() => createHair(key, { long: 9 }), /0.2 to 2/);
  for (const e of Object.values(EYES)) assert.ok(e.length === 3 && e.flat().every(Number.isFinite));
  assert.throws(() => lightFace(null, key, { eyes: 'green' }), /amber/);
});

test('changes to a material get on with each other, and soft light is not counted twice', () => {
  const m = new THREE.MeshStandardMaterial(),
    done = [];
  baked(m, { map: new THREE.Texture(), scale: 3 });
  also(m, 'one', () => done.push(1));
  also(m, 'two', () => done.push(2));
  const { fragmentShader, vertexShader } = THREE.ShaderLib.physical,
    shader = { fragmentShader, vertexShader, uniforms: {} };
  m.onBeforeCompile(shader);
  assert.deepEqual(done, [1, 2]);
  assert.match(m.customProgramCacheKey(), /baked\|one\|two$/);
  assert.equal(m.lightMapIntensity, 3);
  assert.doesNotMatch(shader.fragmentShader, /getIBLIrradiance\( geometryNormal \)/);
  // the places where mirror.js and sunbeams.js hang on
  for (const place of ['#include <common>', '#include <lights_fragment_end>'])
    assert.ok(fragmentShader.includes(place), place);
  assert.ok(vertexShader.includes('#include <project_vertex>'));
});

test(
  'in a real browser: a room with sun, a mirror and somebody in it; beams, not fog',
  {
    skip: !BROWSER || !!process.env.CI,
  },
  async () => {
    const server = await serve('examples/3d', 5266),
      eye = await openEye();
    try {
      const p = await eye.photo(`${addressOf(server)}room.html?still`, { ready: '!!window.done', ask: 'window.done' });
      assert.deepEqual(p.errors, []);
      assert.ok(p.value.sunny > 0.1 && p.value.sunny < 0.6, `the sun reaches ${p.value.sunny * 100} % of the air`);
    } finally {
      await eye.close();
      await server.close();
    }
  },
);
