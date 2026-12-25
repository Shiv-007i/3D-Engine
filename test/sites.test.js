import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { run as sprites } from '../pipelines/sprites/run.mjs';
import * as THREE from 'three';
import { WARDROBE } from '../runtime/fabric.js';
import { place } from '../runtime/stage.js';
import { openEye } from '../shared/photo.mjs';
import { BROWSER, serve } from '../shared/preview.mjs';
import { createCup, forms, glazes } from '../runtime/cup.js';
import { lathe, rod, slab, circle, teeth, wheel } from '../runtime/cut.js';
import { createWatch } from '../templates/machine/watch.js';
import { newSite } from '../shared/new-site.mjs';

test('the wardrobe names the same fields as the picture of the characters', () => {
  const regions = JSON.parse(fs.readFileSync('pipelines/characters/regions.json', 'utf8'));
  for (const [k, f] of Object.entries(WARDROBE)) assert.deepEqual(f.at, regions[k], k);
});

test('scrolling: the camera rests at every picture, never goes back, and reaches the end', () => {
  const at = [400, 1400, 2400];
  let last = -1;
  for (let y = 0; y <= 3000; y += 5) {
    const p = place(at, y, 0.24);
    assert.ok(p >= last, `back at ${y}`);
    last = p;
  }
  assert.equal(place(at, 0), 0);
  assert.equal(place(at, 9999), 2);
  assert.equal(place(at, 1400 + 230), 1);
  assert.equal(place(at, 1400 - 230), 1);
  assert.equal(place(at, 900), 0.5);
});

test('new site: a folder that stands on its own and never overwrites', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'site-'));
  try {
    for (const [id, from, font] of [
      ['my_shop', undefined, 'dela-gothic-one'],
      ['my_figure', 'character', 'zen-antique'],
      ['my_watch', 'machine', 'barlow'],
      ['my_stall', 'playground', 'pixelify-sans'],
    ]) {
      const made = newSite(dir, id, from),
        to = path.join(dir, id);
      for (const f of [
        'README.md',
        'index.html',
        'main.js',
        'style.css',
        'package.json',
        'poster.webp',
        'LICENSE',
        'engine/LICENSE',
        `fonts/OFL-${font}.txt`,
        ...made.assets.map((a) => `public/${a}/${a}.glb`),
      ])
        assert.ok(fs.existsSync(path.join(to, f)), f);
      assert.ok(
        id !== 'my_stall' || /crashcat/.test(fs.readFileSync(path.join(to, 'package.json'), 'utf8')),
        'the physics comes along',
      );
      for (const f of [
        ...fs.readdirSync(to).filter((n) => n.endsWith('.js') && n !== 'vite.config.js'),
        ...made.engine.map((e) => `engine/${e}`),
      ])
        for (const [, link] of fs.readFileSync(path.join(to, f), 'utf8').matchAll(/from '(\.[^']+)'/g))
          assert.ok(fs.existsSync(path.resolve(to, path.dirname(f), link)), `${f} wants ${link}`);
    }
    const game = newSite(dir, 'my_game', 'game');
    for (const f of ['main.js', 'index.html', 'LICENSE', 'engine/game.js', 'engine/layers.js', 'engine/curtain.js'])
      assert.ok(fs.existsSync(path.join(dir, 'my_game', f)), f);
    assert.deepEqual(game.assets, []);
    assert.throws(() => newSite(dir, 'my_shop'), /exists already/);
    assert.throws(() => newSite(dir, 'other', 'nothing'), /no template/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('the cups: every form and glaze is made; twelve closed pieces that fit together, standing on the ground', async () => {
  for (const [i, form] of forms.entries()) {
    const c = await createCup({ form, glaze: glazes[i], pieces: 8 });
    assert.equal(c.pieces.length, 8);
  }
  await assert.rejects(createCup({ form: 'mug' }), /form is chawan/);
  await assert.rejects(createCup({ glaze: 'pink' }), /glaze is tenmoku/);
  const { object, pieces, set } = await createCup();
  assert.equal(pieces.length, 12);
  set({ apart: 0 });
  object.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(object);
  assert.ok(Math.abs(box.min.y) < 0.01 && Math.abs(box.max.x - box.min.x - 1) < 0.04, 'one wide, on the ground');
  for (const { mesh } of pieces)
    for (const n of ['position', 'normal']) assert.ok(mesh.geometry.attributes[n].array.every(Number.isFinite), n);
});

test('the watch: cut parts are closed and face outward', () => {
  const volume = (g) => {
    const p = g.attributes.position.array,
      n = g.attributes.normal.array,
      i = g.index.array;
    let v = 0;
    for (let k = 0; k < i.length; k += 3) {
      const [a, b, c] = [i[k] * 3, i[k + 1] * 3, i[k + 2] * 3],
        A = new THREE.Vector3().fromArray(p, a),
        B = new THREE.Vector3().fromArray(p, b),
        C = new THREE.Vector3().fromArray(p, c);
      v += A.dot(B.clone().cross(C)) / 6;
      assert.ok(B.sub(A).cross(C.sub(A)).dot(new THREE.Vector3().fromArray(n, a)) > -1e-9, 'a triangle faces inward');
    }
    return v;
  };
  const near = (a, b) => assert.ok(Math.abs(a - b) / b < 0.02, `${a} is not ${b}`);
  near(volume(slab(circle(2), [circle(1)], 0, 1, 0.01)), 3 * Math.PI);
  near(
    volume(
      lathe([
        [0, 0],
        [2, 0],
        [2, 1],
        [0, 1],
      ]),
    ),
    4 * Math.PI,
  );
  assert.ok(volume(wheel(80, 0.1556, 0, 0.2)) > 0 && volume(rod(1, 0, 2)) > 0);
});

test('the watch: it shows the time, its wheels follow each other, and it closes without a gap', async () => {
  let day = 10 * 3600 + 9 * 60 + 36;
  const w = await createWatch({ now: () => day }),
    hand = (n) => {
      const a = -w.parts.find((p) => p.name === n).spin.rotation.z / (2 * Math.PI);
      return ((a % 1) + 1) % 1;
    },
    close = (a, b) => assert.ok(Math.abs(((a - b + 1.5) % 1) - 0.5) < 0.003, `${a} is not ${b}`);
  w.set({}, 0);
  close(hand('Seconds hand'), 36 / 60);
  close(hand('Minute hand'), (9 * 60 + 36) / 3600);
  close(hand('Hour hand'), (day % 43200) / 43200);
  const from = { ...w.gears };
  for (let i = 0; i < 600; i++) {
    day += 0.1;
    w.set({}, 0.1);
  }
  const went = (k) => (w.gears[k] - from[k]) / (2 * Math.PI);
  close(went('fourth'), 0);
  assert.ok(
    Math.abs(went('escape') - 12) < 0.05 && Math.abs(went('centre') + 1 / 60) < 1e-3,
    'a minute: twelve turns of the escape wheel, a sixtieth of the centre wheel',
  );
  // slow motion falls behind, then the hands catch up with the day
  for (let i = 0; i < 100; i++) {
    day += 0.1;
    w.set({ pace: 0.07 }, 0.1);
  }
  assert.ok(day - w.gears.time > 8);
  for (let i = 0; i < 200; i++) {
    day += 0.05;
    w.set({}, 0.05);
  }
  assert.ok(Math.abs(day - w.gears.time) < 0.4, 'caught up');
  assert.equal(w.count, 193);
  w.set({ apart: 1 });
  assert.ok(
    w.parts.every((p) => p.fly.length() === 0 || p.node.position.distanceTo(p.home) > 2),
    'open: every part has left its place',
  );
  w.set({ apart: 0 });
  assert.ok(
    w.parts.every((p) => p.node.position.distanceTo(p.home) < 1e-9),
    'closed: every part is home',
  );
  assert.equal(teeth(12, 1).length, 96);
});

test('sprites: wrong wishes are named before anything starts', async () => {
  await assert.rejects(sprites('.', 'crimson_ronin', ['walk'], { hight: 64 }), /hight is not known/);
  await assert.rejects(sprites('.', 'crimson_ronin', ['dance']), /no move dance/);
  await assert.rejects(sprites('.', 'crimson_ronin', ['walk'], { palette: 'red' }), /palette is/);
  await assert.rejects(sprites('.', 'nobody', ['walk']), /not made yet/);
});

// needs a browser that can draw; the machines of GitHub have none that is quick enough
test(
  'in a real browser: the example sites on laptop and phone without an error, and pixel art that does not crawl',
  { skip: !BROWSER || !!process.env.CI },
  async () => {
    const [site, bowl, looks] = await Promise.all([
        serve('examples/3d', 5251, 'templates/character'),
        serve('examples/3d', 5253, 'templates/product'),
        serve('examples/3d', 5252),
      ]),
      third = await serve('examples/3d', 5254, 'templates/machine'),
      fourth = await serve('examples/3d', 5255, 'templates/playground'),
      eye = await openEye();
    try {
      const live = 'document.documentElement.classList.contains("live")',
        at = `http://localhost:${site.config.server.port}/`;
      const clockwork = await eye.photo(`http://localhost:${third.config.server.port}/`, { ready: live });
      assert.deepEqual(clockwork.errors, []);
      const stall = await eye.photo(`http://localhost:${fourth.config.server.port}/`, {
        ready: live,
        then: 'play.shoot([0.7,1.4,7],[0,0.03,-1],{speed:21,kind:kit.iron()});await new Promise(r=>setTimeout(r,1800))',
        ask: 'play.broken',
      });
      assert.deepEqual(stall.errors, []);
      assert.ok(stall.value > 0, 'the ball breaks something');
      const [second, laptop, phone, crawl] = await Promise.all([
        eye.photo(`http://localhost:${bowl.config.server.port}/`, { ready: live }),
        eye.photo(at, { ready: live }),
        eye.photo(at, {
          ready: live,
          width: 390,
          height: 844,
          phone: true,
          ask: 'document.documentElement.scrollWidth-innerWidth',
        }),
        eye.photo(`http://localhost:${looks.config.server.port}/looks.html?test=crawl`, {
          ready: 'document.title[0]==="{"',
          ask: 'JSON.parse(document.title)',
        }),
      ]);
      assert.deepEqual([second.errors, laptop.errors, phone.errors, crawl.errors], [[], [], [], []]);
      assert.ok(phone.value <= 1, `phone: ${phone.value} px too wide`);
      assert.ok(
        crawl.value.crawl_snapped_percent < 0.3 && crawl.value.crawl_free_percent > 1,
        JSON.stringify(crawl.value),
      );
    } finally {
      await eye.close();
      await Promise.all([site.close(), bowl.close(), third.close(), fourth.close(), looks.close()]);
    }
  },
);
