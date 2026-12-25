// Hulls, rocks and the joining of parts: numbers that eyes would notice
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { hull, rock, island, rail, rope } from '../runtime/parts.js';
import { still } from '../runtime/merge.js';
import { createSwarm, kinds, loft } from '../runtime/life.js';
import { createRooms, furniture, sunAt } from '../runtime/rooms.js';
import { misfit } from '../pipelines/characters/run.mjs';
import { sourcesOf } from '../shared/steps.mjs';

const good = (g) =>
    ['position', 'normal', 'color'].every((n) => !g.attributes[n] || g.attributes[n].array.every(Number.isFinite)),
  box = (g) => {
    g.computeBoundingBox();
    return g.boundingBox;
  };
test('hull: right size, looks outward, the stern is closed, the deck lies inside', () => {
  for (const [long, wide] of [
    [4, 1.6],
    [24, 7],
    [120, 18],
  ]) {
    const h = hull({ long, wide }),
      b = box(h.geometry),
      s = b.getSize(new THREE.Vector3()),
      ray = new THREE.Raycaster(),
      m = new THREE.Mesh(h.geometry, new THREE.MeshBasicMaterial());
    assert.ok(
      good(h.geometry) && Math.abs(s.z - wide) < wide * 0.12 && s.x > long * 0.95 && s.x < long * 1.3,
      `${s.toArray()}`,
    );
    const deck = h.at(0.4);
    assert.ok(deck.half > wide * 0.35 && deck.half < wide / 2 && deck.rim > deck.y);
    // looked at from behind and from both sides, the first thing hit must face the eye: FrontSide lets no ray through a turned face
    for (const [from, way] of [
      [
        [-long * 2, 0.05 * wide, 0.1 * wide],
        [1, 0, 0],
      ],
      [
        [0, 0.05 * wide, long],
        [0, 0, -1],
      ],
      [
        [0, 0.05 * wide, -long],
        [0, 0, 1],
      ],
    ]) {
      ray.set(new THREE.Vector3(...from), new THREE.Vector3(...way));
      const hit = ray.intersectObject(m)[0];
      assert.ok(hit && (way[0] ? hit.point.x < -long * 0.4 : Math.abs(hit.point.z) > wide * 0.3), `open from ${from}`);
    }
  }
});
test('rocks and islands: finite, wet at the foot, level on top, ships are kept off every boulder', () => {
  assert.ok(good(rock({ size: [3, 2, 3], wet: 0 })));
  const i = island({ radius: 24, high: 8 }),
    b = box(i.geometry);
  assert.ok(good(i.geometry) && b.max.y < 9 && b.max.y > 6);
  const p = i.geometry.attributes.position;
  let far = 0;
  for (let k = 0; k < p.count; k++) if (p.getY(k) > -0.5) far = Math.max(far, Math.hypot(p.getX(k), p.getZ(k)));
  assert.ok(far <= i.shore * 1.03, `${far} ${i.shore}`);
  for (const [radius, high, flat] of [
    [24, 8, 9],
    [12, 4, 4],
    [40, 14, 12],
  ]) {
    const q = island({ radius, high, flat, boulders: 0 }).geometry.attributes.position;
    for (let k = 0; k < q.count; k++)
      if (q.getY(k) > 0 && Math.hypot(q.getX(k), q.getZ(k)) < flat * 0.95)
        assert.ok(
          Math.abs(q.getY(k) - high) < high * 0.06,
          `not level: ${q.getY(k)} at ${Math.hypot(q.getX(k), q.getZ(k))}`,
        );
  }
  assert.ok(
    good(
      rail([
        [0, 0, 0],
        [5, 0, 0],
        [5, 0, 5],
      ]),
    ) && good(rope([0, 5, 0], [6, 1, 0])),
  );
});
test('still: many parts become few, nothing moves, nothing kept is touched, mirrored parts keep their outside', () => {
  const g = new THREE.Group(),
    spin = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial());
  g.position.set(5, 0, 0);
  g.add(spin);
  spin.add(new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial()));
  for (let i = 0; i < 60; i++) {
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(1, 2, 1),
      new THREE.MeshStandardMaterial({ color: i * 999, roughness: 0.61 }),
    );
    m.position.set(i, 0, 0);
    if (i % 3 === 0) m.scale.x = -1;
    g.add(m);
  }
  g.add(new THREE.Mesh(new THREE.SphereGeometry(), new THREE.MeshStandardMaterial({ emissive: 0xffaa00 })));
  const lamp = new THREE.PointLight();
  g.add(lamp);
  const size = () => new THREE.Box3().setFromObject(g),
    before = size();
  still(g, { keep: [spin] });
  const after = size();
  assert.deepEqual(g.userData.joined, { before: 61, after: 2 });
  assert.ok(before.min.distanceTo(after.min) < 1e-5 && before.max.distanceTo(after.max) < 1e-5);
  assert.ok(spin.parent === g && spin.children.length === 1 && lamp.parent === g);
  const ray = new THREE.Raycaster(new THREE.Vector3(5 + 3, 0, 9), new THREE.Vector3(0, 0, -1));
  g.updateMatrixWorld(true);
  assert.ok(Math.abs(ray.intersectObject(g)[0].point.z - 0.5) < 1e-5);
});
test('a body that does not fit the outfit is named; every kind of asset names its sources', () => {
  assert.equal(misfit({ outfit: 'ronin', body: { height: 0.62, weight: 0.42, muscle: 0.62 } }).length, 0);
  assert.equal(misfit({ outfit: 'ronin', body: { height: 0.3, weight: 0.25, muscle: 0.35 } }).length, 3);
  for (const k of ['buildings', 'trees', 'grass', 'characters', 'animations']) assert.ok(sourcesOf(k).length);
});

test('swarms: every kind stays together near its home, turns, never goes through what it fears, and costs little', () => {
  for (const kind of kinds) {
    const room = kind === 'bird' ? [40, 12, 40] : [9, 3, 9],
      s = createSwarm({ kind, count: 250, room, size: kind === 'bird' ? 0.6 : 0.3 });
    let inside = 0,
      wide = 0;
    const begin = performance.now();
    for (let t = 0; t < 14; t += 1 / 60) {
      s.update(1 / 60, { fear: [[0, 0, 0, 1.5]] });
      if (t > 3)
        for (let i = 0; i < s.places.length; i += 3) {
          const d = Math.hypot(s.places[i], s.places[i + 1], s.places[i + 2]);
          if (d < 1.2) inside++;
          wide = Math.max(wide, d / room[0]);
        }
    }
    assert.ok(
      s.places.every(Number.isFinite) && wide < 1.8 && inside < 250 * 660 * 0.001,
      `${kind}: ${wide.toFixed(2)} ${inside}`,
    );
    assert.ok((performance.now() - begin) / 840 < 40, 'far too slow');
  } // here 0.4 ms; the limit is wide because test computers are slow and busy
  const g = loft([
      { x: 0, high: 0.1, wide: 0.1 },
      { x: 1, high: 1, wide: 1 },
      { x: 2, high: 0.1, wide: 0.1 },
    ]),
    n = g.attributes.normal,
    p = g.attributes.position;
  for (let i = 14; i < 28; i++) assert.ok(n.getY(i) * p.getY(i) + n.getZ(i) * p.getZ(i) > 0, 'a loft looks outward');
});

test('rooms: a wall keeps its openings free, every piece of furniture stands on the floor, few draw calls; the sun is where it really is', () => {
  const r = createRooms({
      high: 2.6,
      walls: [
        {
          from: [0, 0],
          to: [6, 0],
          thick: 0.3,
          open: [
            { at: 1, wide: 2, low: 0.9, high: 2.2 },
            { at: 4, wide: 0.9, bare: true, high: 2.1 },
          ],
        },
      ],
      floors: [{ room: 'A', area: [0, 0, 6, 4] }],
      things: [
        ['sofa', 2, 2, 90],
        ['table', 4, 2, 0, { seats: 6 }],
        ['lamp', 1, 1],
        ['shelf', 5, 3],
      ],
    }),
    ray = new THREE.Raycaster(),
    hits = (x, y) => {
      ray.set(new THREE.Vector3(x, y, 6), new THREE.Vector3(0, 0, -1));
      return ray
        .intersectObject(r.object, true)
        .filter((h) => Math.abs(h.point.z) < 0.2 && !h.object.material.transparent).length;
    };
  r.object.updateMatrixWorld(true);
  assert.equal(hits(4.45, 1), 0, 'the bare opening is open');
  assert.equal(hits(1.5, 1.6), 0, 'one looks through the window');
  assert.ok(hits(0.5, 1) > 0 && hits(1.5, 0.4) > 0 && hits(4.45, 2.4) > 0, 'wall beside, below and above');
  assert.ok(r.solid.children.length < 25, String(r.solid.children.length));
  for (const k of [
    'bed',
    'sofa',
    'armchair',
    'table',
    'kitchen',
    'island',
    'bath',
    'basin',
    'toilet',
    'shower',
    'desk',
    'shelf',
    'wardrobe',
    'rug',
    'lamp',
    'plant',
    'tv',
    'bike',
    'bench',
    'car',
  ]) {
    const b = new THREE.Box3().setFromObject(furniture(k), true);
    assert.ok(b.min.y > -0.03 && b.min.y < 0.45 && b.max.y < 2.4, `${k} ${b.min.y} ${b.max.y}`);
  }
  assert.throws(() => furniture('throne'), /no furniture/);
  assert.ok(Math.abs(sunAt(52.5, 172, 12).up - 60.9) < 0.3);
  assert.ok(sunAt(52.5, 355, 8).up < 1);
  assert.ok(sunAt(52.5, 80, 7).way[0] > 0.8, 'it rises in the east');
  assert.ok(sunAt(-33, 355, 12).way[2] < 0, 'in Sydney it stands in the north');
});

test('can: every form is one high, stands on the ground and opens; a wrong name is told', async () => {
  const doc = globalThis.document;
  globalThis.document = {
    createElement: () => ({
      width: 0,
      height: 0,
      getContext: () =>
        new Proxy(
          {},
          { get: (t, k) => (k in t ? t[k] : () => ({ addColorStop() {} })), set: (t, k, v) => ((t[k] = v), true) },
        ),
    }),
  };
  try {
    const { createCan, forms, slice, fruits, iceCube } = await import('../runtime/can.js');
    for (const form of forms) {
      const c = createCan({ form, labels: [() => {}, () => {}] });
      c.object.updateMatrixWorld(true);
      const b = new THREE.Box3().setFromObject(c.object, true);
      assert.ok(
        Math.abs(b.min.y) < 0.01 && Math.abs(b.max.y - 1) < 0.02 && Math.abs(b.max.x - c.radius) < 0.01,
        `${form} ${b.min.y} ${b.max.y}`,
      );
      c.label(0, 1, 0.5);
      c.open(1);
      c.update(1);
      assert.throws(() => c.label(0, 5), /2 labels/);
    }
    for (const k of fruits) slice(k);
    iceCube(3);
    assert.throws(() => createCan({ form: 'barrel' }), /form is slim/);
    assert.throws(() => slice('banana'), /fruit is/);
  } finally {
    globalThis.document = doc;
  }
});
test('letters: an outline is followed, holes stay holes, and a balloon rises as pressure says', async () => {
  const { outlines, thinned, balloon } = await import('../runtime/letters.js'),
    n = 130,
    f = new Float32Array(n * n),
    clip = (v) => Math.min(1, Math.max(0, v));
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const d = Math.hypot(x - 65, y - 65);
      f[y * n + x] = clip(50.5 - d) * clip(d - 19.5);
    }
  const loops = outlines(f, n, n);
  assert.equal(loops.length, 2, 'a ring has two edges');
  const g = balloon(loops.map((l) => thinned(l, 0.1).map(([x, y]) => [x / 100, -y / 100]))),
    p = g.attributes.position;
  let high = 0;
  for (let i = 0; i < p.count; i++) high = Math.max(high, p.getZ(i));
  assert.ok(high > 0.112 && high < 0.13, `a strip 0.3 wide rises about 0.8 x 0.15, here ${high}`);
  for (const a of Object.values(g.attributes)) assert.ok(a.array.every(Number.isFinite));
  const c = new THREE.Vector3(),
    q = new THREE.Vector3(),
    s = new THREE.Vector3();
  let wrong = 0;
  const ix = g.index.array,
    no = g.attributes.normal;
  for (let i = 0; i < ix.length; i += 3) {
    c.fromBufferAttribute(p, ix[i]);
    q.fromBufferAttribute(p, ix[i + 1]).sub(c);
    s.fromBufferAttribute(p, ix[i + 2]).sub(c);
    q.cross(s);
    if (q.length() > 1e-7 && q.dot(c.fromBufferAttribute(no, ix[i])) < 0) wrong++;
  }
  assert.ok(wrong < (ix.length / 3) * 0.01, `${wrong} faces look inside`);
  assert.throws(() => balloon([]), /nothing to inflate/);
});

test('flowers: every kind has true numbers; a bouquet takes any wish and forgets nothing', async () => {
  const { createFlowers, createBouquet, kinds } = await import('../runtime/flowers.js');
  for (const k of kinds) {
    const g = createFlowers({ [k]: 1 }).parts[k].mesh.geometry;
    for (const a of Object.values(g.attributes)) assert.ok(a.array.every(Number.isFinite), k);
    assert.ok(g.index.count > 100, k);
  }
  const b = createBouquet({ most: 15 }),
    shown = () => kinds.reduce((s, k) => s + b.bed.parts[k].mesh.count, 0);
  for (const wish of [
    [],
    ['rose'],
    Array(20).fill('daisy'),
    ['eucalyptus', 'eucalyptus'],
    [...kinds, ...kinds.slice(0, 5)],
    ['rose', { kind: 'peony', colours: ['#ffffff', '#ff0000'] }],
  ]) {
    b.fill(wish);
    for (let i = 0; i < 60; i++) b.update(1 / 30);
    assert.equal(shown(), Math.min(15, wish.length));
    assert.ok(b.list.every((o) => o.at.toArray().every(Number.isFinite) && o.at.y > 0.5));
  }
  assert.throws(() => createFlowers({ dandelion: 1 }), /not dandelion/);
});

test('dust: every shape gives true numbers, also one made from a model; nothing at all is told', async () => {
  const m = await import('../runtime/cloud.js');
  let q = 1;
  const r = () => (q = (q * 16807) % 2147483647) / 2147483647,
    box = new THREE.Group();
  box.add(new THREE.Mesh(new THREE.BoxGeometry(4, 1, 1), new THREE.MeshBasicMaterial({ color: '#ff0000' })));
  const many = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial(), 2);
  many.setMatrixAt(0, new THREE.Matrix4().setPosition(0, 3, 0));
  many.setMatrixAt(1, new THREE.Matrix4().setPosition(0, -3, 0));
  const two = new THREE.Group();
  two.add(many);
  for (const [name, f] of [
    ...['star', 'burst', 'galaxy', 'planet', 'tree', 'people'].map((k) => [k, m[k]()]),
    ['box', m.fromObject(box)],
    ['two', m.fromObject(two)],
    [
      'points',
      m.fromPoints([
        [0, 0, 0],
        [1, 1, 1],
      ]),
    ],
  ]) {
    const o = f(3000, r);
    for (const a of [o.p, o.c, o.s]) assert.ok(a.every(Number.isFinite), name);
    assert.ok(
      o.p.every((v) => Math.abs(v) < 9),
      name,
    );
    if (name === 'box') assert.ok(Math.max(...o.p) <= 1.0001 && Math.max(...o.p) > 0.98);
    if (name === 'two')
      assert.ok(
        o.p.filter((_, i) => i % 3 === 1).some((v) => v > 0.9) &&
          o.p.filter((_, i) => i % 3 === 1).some((v) => v < -0.9),
        'both copies are there',
      );
  }
  assert.throws(() => m.fromObject(new THREE.Group())(10, r), /no triangles/);
  const c = m.createCloud({ count: 1000, shapes: [m.star(), m.tree()] });
  c.morph(99);
  assert.equal(c.uniforms.uAt.value, 1);
  c.morph(-3);
  assert.equal(c.uniforms.uAt.value, 0);
});
test('pop-up book: the cards stay whole and their feet stay on the pages at every angle', async () => {
  const THREE = await import('three'),
    { createBook, halves } = await import('../runtime/popup.js'),
    [l, r] = halves(new THREE.BoxGeometry(2, 1, 0.02).translate(0, 0.5, 0));
  assert.ok(
    Math.max(...l.attributes.position.array.filter((_, i) => i % 3 === 0)) <= 1e-6 &&
      Math.min(...r.attributes.position.array.filter((_, i) => i % 3 === 0)) >= -1e-6,
  );
  const area = (g) => {
    const p = g.attributes.position,
      a = new THREE.Vector3(),
      b = new THREE.Vector3(),
      c = new THREE.Vector3();
    let s = 0;
    for (let i = 0; i < p.count; i += 3) {
      a.fromBufferAttribute(p, i);
      b.fromBufferAttribute(p, i + 1).sub(a);
      c.fromBufferAttribute(p, i + 2).sub(a);
      s += b.cross(c).length() / 2;
    }
    return s;
  };
  assert.ok(Math.abs(area(l) + area(r) - (2 * 2 + 0.04 * 2 + 0.02 * 2)) < 1e-6);
  const book = createBook({ sheets: [{}, {}] }),
    f = book.fold(1, { geometry: new THREE.BoxGeometry(2, 1, 0.02), material: new THREE.MeshBasicMaterial() });
  for (const page of [0.3, 0.5, 0.8, 1, 1.4, 1.7]) {
    book.turn(page);
    const [a, b] = f.parts.map((m) => m.matrix),
      up = [a, b].map((m) => new THREE.Vector3(0, 1, 0).applyMatrix4(m));
    assert.ok(up[0].distanceTo(up[1]) < 1e-6, `the fold tears at ${page}`);
    for (const m of [a, b]) assert.ok(Math.abs(m.determinant() - 1) < 1e-6, `bent at ${page}`);
    [a, b].forEach((m, i) => {
      const foot = new THREE.Vector3(i ? 1 : -1, 0, 0)
          .applyMatrix4(m)
          .sub(new THREE.Vector3().setFromMatrixPosition(m)),
        t = book.pages[i].rotation.z,
        off = Math.abs(foot.x * Math.sin(t) - foot.y * Math.cos(t));
      assert.ok(off < 1e-6, `foot ${i} leaves the page at ${page}: ${off}`);
    });
  }
});
