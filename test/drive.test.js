// The car: it drives where it looks, slides when asked, and never ends inside a wall
import test from 'node:test';
import assert from 'node:assert/strict';
import { createDrive, steerTo } from '../runtime/drive.js';
test('straight on, brakes, turns to the right with steer 1', () => {
  const c = createDrive({});
  for (let i = 0; i < 120; i++) c.update(1 / 60, { gas: 1 });
  assert.ok(c.speed > 10 && Math.abs(c.x) < 0.01 && c.z > 8);
  for (let i = 0; i < 30; i++) c.update(1 / 60, { gas: 1, steer: 1 });
  assert.ok(c.x < -0.5, 'right of +z is -x');
  for (let i = 0; i < 90; i++) c.update(1 / 60, { gas: -1 });
  assert.ok(c.speed < 0.1, `stands or goes back: ${c.speed}`);
});
test('sliding goes sideways and keeps speed', () => {
  const run = (slide) => {
    const c = createDrive({});
    for (let i = 0; i < 110; i++) c.update(1 / 60, { gas: 1 });
    let s = 0;
    for (let i = 0; i < 48; i++) {
      c.update(1 / 60, { gas: 1, steer: 1, slide });
      s = Math.max(s, Math.abs(c.slip));
    }
    return [s, c.speed];
  };
  const [a] = run(false),
    [b, left] = run(true);
  assert.ok(b > a * 1.6, `${b} against ${a}`);
  assert.ok(left > 5, `speed after the slide ${left}`);
});
test('any driving, any wall: never inside, never without a number', () => {
  let r = 9;
  const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647,
    solids = Array.from({ length: 30 }, (_, i) =>
      i % 3
        ? { x: rnd() * 60 - 30, z: rnd() * 60 - 30, hx: 1 + rnd() * 3, hz: 1 + rnd() * 3 }
        : { x: rnd() * 60 - 30, z: rnd() * 60 - 30, r: 0.3 + rnd() },
    );
  for (const s of [-1, 1]) solids.push({ x: s * 36, z: 0, hx: 2, hz: 40 }, { x: 0, z: s * 36, hx: 40, hz: 2 });
  const c = createDrive({ solids });
  let a = {};
  for (let i = 0; i < 20000; i++) {
    if (i % 37 === 0) a = { gas: rnd() * 2.4 - 0.9, steer: rnd() * 2 - 1, slide: rnd() < 0.3 };
    c.update(rnd() < 0.02 ? 0.05 : 1 / 60, a);
    assert.ok(Number.isFinite(c.x + c.z + c.turn));
    assert.ok(Math.abs(c.x) < 36 && Math.abs(c.z) < 36, 'inside the ring of walls');
  }
});
test('steerTo looks the short way round', () => {
  const c = createDrive({ turn: Math.PI * 7 + 0.1 });
  assert.ok(Math.abs(steerTo(c, 0, -5).off) < 0.2);
  assert.equal(steerTo(createDrive({}), 0, 0).steer, -0);
});
test('nothing holds the car for good: among houses, trees and lamps it always gets away', async () => {
  const { createTown } = await import('../runtime/town.js'),
    t = createTown({ blocks: [4, 4], seed: 8 });
  let r = 5,
    stuck = 0;
  const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  for (let n = 0; n < 60; n++) {
    const c = createDrive({ solids: t.solids, x: t.X(1), z: t.Z(1), turn: rnd() * 6 });
    let a = {};
    for (let i = 0; i < 900; i++) {
      if (i % 40 === 0) a = { gas: rnd() < 0.8 ? 1 : -1, steer: rnd() * 2 - 1 };
      c.update(1 / 60, a);
    }
    const x = c.x,
      z = c.z;
    let far = 0;
    for (const [gas, steer] of [
      [-1, 0.5],
      [1, -0.5],
      [-1, -0.5],
      [1, 0.5],
    ])
      for (let i = 0; i < 70; i++) {
        c.update(1 / 60, { gas, steer });
        far = Math.max(far, Math.hypot(c.x - x, c.z - z));
      }
    if (far < 1.5) stuck++;
  }
  assert.equal(stuck, 0);
});
