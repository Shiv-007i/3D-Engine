import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { paint, ramp } from '../runtime/paint.js';
import { createPlay } from '../runtime/play.js';
import { shatter } from '../runtime/shatter.js';
import { createThings } from '../templates/playground/things.js';

const kit = createThings(),
  run = (play, seconds) => {
    for (let i = 0; i < seconds * 60; i++) play.update(1 / 60);
  },
  under = (play) => [...play.things].filter((t) => t.now.p.y < -0.05).length;
const volume = (g) => {
  const p = g.attributes.position,
    [a, b, c] = [0, 1, 2].map(() => new THREE.Vector3());
  let v = 0;
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i);
    b.fromBufferAttribute(p, i + 1);
    c.fromBufferAttribute(p, i + 2);
    v += a.dot(b.cross(c)) / 6;
  }
  return v;
};

test('shatter: the pieces fill the whole thing exactly, and hollow or open things are refused', () => {
  for (const g of [new THREE.IcosahedronGeometry(1, 2), new THREE.BoxGeometry(1, 2, 1)])
    for (const seed of [1, 2, 3]) {
      const parts = shatter(g, { pieces: 12, seed, at: [0.3, 0.3, 0] });
      assert.ok(parts.length > 8);
      assert.ok(Math.abs(parts.reduce((s, p) => s + volume(p.all), 0) - volume(g.index ? g.toNonIndexed() : g)) < 1e-4);
    }
  assert.throws(() => shatter(new THREE.PlaneGeometry(1, 1)), /solid and closed/);
});

test('paint: few colours, one size of pixel, darker below than above, and the same every time', () => {
  const g = () => new THREE.BoxGeometry(1, 1, 1),
    make = () => paint([[{ geometry: g(), as: { kind: 'wood', colour: '#a8672f', plank: 8 } }]], { texel: 40 }),
    a = make(),
    b = make();
  assert.deepEqual(a.data, b.data);
  const seen = new Set();
  for (let i = 0; i < a.data.length; i += 4) if (a.data[i + 3]) seen.add(a.data.slice(i, i + 3).join());
  assert.ok(seen.size <= 7, `${seen.size} colours`);
  // the side that looks up is painted lighter than the one that looks down
  const side = (dir) => {
    const { normal, uv } = a.pieces[0].attributes,
      us = [],
      vs = [];
    for (let i = 0; i < uv.count; i++)
      if (normal.getY(i) * dir > 0.9) {
        us.push(uv.getX(i) * a.width);
        vs.push(uv.getY(i) * a.height);
      }
    let s = 0,
      n = 0;
    for (let y = Math.min(...vs); y < Math.max(...vs) - 0.5; y++)
      for (let x = Math.min(...us); x < Math.max(...us) - 0.5; x++) {
        s += a.data[(Math.round(y) * a.width + Math.round(x)) * 4 + 1];
        n++;
      }
    return s / n;
  };
  assert.ok(side(1) > side(-1) * 1.6, `${side(1)} above, ${side(-1)} below`);
  // one unit of every side is 40 pixels wide
  const { position: p, uv } = a.pieces[0].attributes;
  for (let i = 0; i < p.count; i += 3) {
    const d = Math.hypot(p.getX(i) - p.getX(i + 1), p.getY(i) - p.getY(i + 1), p.getZ(i) - p.getZ(i + 1)),
      e = Math.hypot((uv.getX(i) - uv.getX(i + 1)) * a.width, (uv.getY(i) - uv.getY(i + 1)) * a.height);
    assert.ok(Math.abs(e / d - 40) < 0.5);
  }
  const grey = ramp('#a8672f').map(([r, gr, bl]) => r * 0.3 + gr * 0.6 + bl * 0.1);
  assert.ok(
    grey.every((v, i) => !i || v > grey[i - 1]),
    'the ramp climbs',
  );
  assert.throws(() => paint([[{ geometry: g(), as: { kind: 'gold', colour: '#fff' } }]]), /kind is wood/);
});

test('play: a small fall is survived, a deep one breaks, and nothing sinks into the ground', () => {
  for (const [name, safe, deadly] of [
    ['crate', 1, 2],
    ['barrel', 1, 2.4],
    ['pot', 0.3, 1],
    ['melon', 0.3, 1.2],
  ])
    for (const [h, breaks] of [
      [safe, 0],
      [deadly, 1],
    ]) {
      const play = createPlay(new THREE.Scene()),
        k = kit[name]();
      play.add(k, { at: [0, k.size[1] / 2 + h, 0] });
      run(play, 2);
      assert.equal(play.broken, breaks, `${name} from ${h} m`);
      assert.equal(under(play), 0);
    }
});

test('play: a stack sleeps for free, wakes when struck, and can be put back', () => {
  const play = createPlay(new THREE.Scene(), { most: 60 }),
    fill = () => {
      play.clear();
      for (let y = 0; y < 4; y++)
        for (let x = 0; x < 3; x++) play.add(kit.crate(x), { at: [(x - 1) * 0.72, 0.35 + y * 0.7, 0], asleep: true });
    };
  fill();
  run(play, 1);
  assert.equal(play.awake, 0);
  assert.ok([...play.things].every((t, i) => Math.abs(t.now.p.x) < 0.73));
  play.shoot([0, 0.5, 6], [0, 0.03, -1], { speed: 21, kind: kit.iron() });
  run(play, 4);
  assert.ok(play.broken > 0);
  assert.ok(play.loose <= 60, 'old pieces make room');
  assert.equal(under(play), 0);
  fill();
  assert.equal(play.things.size, 12);
  assert.equal(play.broken, 0);
});

test('play: a puppet keeps his limbs however hard he is thrown', () => {
  const play = createPlay(new THREE.Scene()),
    first = play.add(kit.puppet(), { at: [0, 0, 0], asleep: true }),
    all = first.family,
    ray = new THREE.Raycaster(new THREE.Vector3(0, 1, 5), new THREE.Vector3(0, 0, -1));
  for (const t of all) t.mesh.updateMatrixWorld(true);
  const hold = play.grab(ray);
  assert.equal(hold.thing, first);
  for (let i = 0; i < 40; i++) {
    hold.to(new THREE.Vector3(Math.sin(i / 4) * 2, 2.4, 0));
    play.update(1 / 60);
  }
  hold.drop();
  run(play, 3);
  const body = all[1].now.p;
  for (const t of all) assert.ok(t.now.p.distanceTo(body) < 0.95, 'nothing torn off');
  assert.equal(play.broken, 0);
  assert.equal(under(play), 0);
});

test('play: without weight things rise, and all fall when it comes back', () => {
  const play = createPlay(new THREE.Scene()),
    zone = play.zone({ from: -5, to: 5, high: 2, spread: 0.5 }),
    list = [0, 1, 2].map((i) => play.add(kit.melon(), { at: [i - 1, 0.3, 0], asleep: true })),
    far = play.add(kit.crate(), { at: [9, 0.35, 0], asleep: true });
  zone.set(1);
  run(play, 4);
  assert.ok(list.every((t) => t.now.p.y > 1.2));
  assert.ok(far.now.p.y < 0.4, 'only inside the zone');
  zone.set(0);
  run(play, 2);
  assert.equal(play.broken, 3);
});
