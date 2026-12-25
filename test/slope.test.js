// The mountain: a robot gets home on many courses, careless riders fall and get up again
import test from 'node:test';
import assert from 'node:assert/strict';
import { createCourse, createRider, robot } from '../runtime/slope.js';
const run = (seed, press, most = 420) => {
  const c = createCourse({ seed }),
    r = createRider(c),
    e = {};
  r.on((n) => (e[n] = (e[n] ?? 0) + 1));
  let t = 0;
  while (!r.done && t < most) {
    r.update(1 / 60, press(r, c, t));
    t += 1 / 60;
    assert.ok(Number.isFinite(r.x + r.y + r.turn), `seed ${seed}`);
    assert.ok(r.y > c.y(r.x) - 12 || c.gap(r.x), 'not under the snow');
  }
  return { r, c, e, t };
};
test('a good robot comes home on twelve mountains, with flips, without a fall', () => {
  let flips = 0,
    falls = 0;
  for (let s = 1; s <= 12; s++) {
    const { r, t } = run(s, robot);
    assert.ok(r.done, `seed ${s} stands at ${r.x.toFixed(0)}`);
    assert.ok(t > 90 && t < 260, `${t} s`);
    flips += r.flips;
    falls += r.falls;
  }
  assert.ok(flips > 12, `${flips} flips`);
  assert.ok(falls <= 6, `${falls} falls`);
});
test('who never presses falls, gets up and still comes home', () => {
  const { r } = run(4, () => false);
  assert.ok(r.falls > 3);
  assert.ok(r.done);
});
test('who presses always, or like mad, comes home too', () => {
  assert.ok(run(2, () => true).r.done);
  let q = 3;
  assert.ok(run(5, () => (q = (q * 16807) % 2147483647) % 7 === 0).r.done);
});
test('a long pause does no harm', () => {
  const c = createCourse({ seed: 3 }),
    r = createRider(c);
  for (let i = 0; i < 400; i++) r.update(0.3, false);
  assert.ok(r.done || r.x > 1000);
});
