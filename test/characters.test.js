import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import * as THREE from 'three';
import { createCloth } from '../runtime/cloth.js';

test('no two pieces of clothing share a place on the picture', () => {
  const fields = Object.entries(JSON.parse(fs.readFileSync('pipelines/characters/regions.json', 'utf8')));
  for (const [i, [a, [x, y, w, h]]] of fields.entries()) {
    assert.ok(x >= 0 && y >= 0 && x + w <= 16 && y + h <= 16, a);
    for (const [b, [x2, y2, w2, h2]] of fields.slice(i + 1))
      assert.ok(x + w <= x2 || x2 + w2 <= x || y + h <= y2 || y2 + h2 <= y, `${a} and ${b}`);
  }
});

function cape() {
  const root = new THREE.Group(),
    hips = new THREE.Bone();
  hips.name = 'mixamorigHips';
  hips.position.y = 1.5;
  root.add(hips);
  for (let strip = 0; strip < 3; strip++)
    for (let i = 0, above = hips; i < 4; i++) {
      const b = new THREE.Bone();
      b.name = `spring_cape${strip}_${i}`;
      if (i) b.position.y = 0.2;
      else {
        b.position.x = strip * 0.15;
        b.rotation.x = Math.PI * 0.95;
      }
      above.add(b);
      above = b;
    }
  return { root, cloth: createCloth(root, { breeze: 0 }) };
}
const ends = (c) => [...c.strips.values()].map((s) => s.points.at(-1).x);

for (const rate of [24, 60, 144])
  test(`cloth lags behind, comes to rest and stays whole at ${rate} pictures a second`, () => {
    const { root, cloth } = cape();
    cloth.settle();
    const still = ends(cloth).map((p) => p.clone());
    for (let i = 0; i < rate / 2; i++) {
      root.position.z += 3 / rate;
      cloth.update(1 / rate);
    }
    assert.ok(
      ends(cloth).every((p, i) => p.z < still[i].z + root.position.z - 0.03),
      'it lags behind',
    );
    for (let i = 0; i < rate * 8; i++) cloth.update(1 / rate);
    ends(cloth).forEach((p, i) =>
      assert.ok(p.distanceTo(still[i].clone().add(root.position)) < 0.03, 'it comes to rest'),
    );
    for (const s of cloth.strips.values())
      s.points
        .slice(1)
        .forEach((p, i) => assert.ok(Math.abs(p.x.distanceTo(s.points[i].x) - 0.2) < 0.01, 'it keeps its length'));
  });

test('the cloth can be hung in slices, and carried along when nobody looks', async () => {
  const a = cape(),
    b = cape();
  a.cloth.settle();
  let pauses = 0;
  const timer = setInterval(() => pauses++, 1);
  await b.cloth.settleGently(0);
  clearInterval(timer);
  assert.ok(pauses > 5, 'others got their turn');
  ends(a.cloth).forEach((p, i) => assert.ok(p.distanceTo(ends(b.cloth)[i]) < 1e-9, 'the same result'));
  const before = ends(a.cloth).map((p) => a.root.worldToLocal(p.clone()));
  a.root.rotation.y = 2.5;
  a.root.position.x = 7;
  a.cloth.carry();
  ends(a.cloth).forEach((p, i) =>
    assert.ok(a.root.worldToLocal(p.clone()).distanceTo(before[i]) < 1e-6, 'it hangs as before'),
  );
});

test('a long pause or a jump does not tear the cloth', () => {
  const { root, cloth } = cape();
  cloth.settle();
  root.position.set(40, 3, -9);
  cloth.update(30);
  assert.ok(ends(cloth).every((p) => Math.abs(p.x - 40) < 0.6 && Math.abs(p.z + 9) < 0.8));
});

test('shoulder plates follow the arm but not its twist', () => {
  const add = (parent, name, x, y) => {
    const b = new THREE.Bone();
    b.name = name;
    b.position.set(x, y, 0);
    parent.add(b);
    return b;
  };
  const root = new THREE.Group(),
    spine = add(root, 'mixamorigSpine2', 0, 1.3),
    shoulder = add(spine, 'mixamorigLeftShoulder', 0.1, 0.1),
    arm = add(shoulder, 'mixamorigLeftArm', 0.1, 0);
  add(arm, 'mixamorigLeftForeArm', 0.3, 0);
  const plate = add(shoulder, 'plateLeft', 0.1, 0),
    up = () => new THREE.Vector3(0, 1, 0).applyQuaternion(plate.getWorldQuaternion(new THREE.Quaternion())),
    out = () => new THREE.Vector3(1, 0, 0).applyQuaternion(plate.getWorldQuaternion(new THREE.Quaternion()));
  const cloth = createCloth(root);
  arm.rotation.x = 1.4;
  cloth.update(1 / 60);
  assert.ok(up().y > 0.999, 'a twist leaves it alone');
  arm.rotation.set(0, 0, -1.2);
  cloth.update(1 / 60);
  assert.ok(out().y < -0.9, 'it goes down with the arm');
});
