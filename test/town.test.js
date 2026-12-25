// The town and what drives in it: ways, closed streets, orders that arrive
import test from 'node:test';
import assert from 'node:assert/strict';
import { createTown, track } from '../runtime/town.js';
import { createTraffic } from '../runtime/traffic.js';
const small = () => createTown({ blocks: [3, 3], seed: 8 });

test('a way is as short as the streets allow, and longer when one is closed', () => {
  const t = small(),
    at = (a, b, k = 0.5) => ({ a, b, t: k }),
    one = at([0, 1], [1, 1]),
    two = at([2, 1], [3, 1]);
  const free = t.route(one, two);
  assert.ok(Math.abs(free.length - 2 * t.pitch) < 1, `straight on: ${free.length}`);
  t.close(1, 1, 2, 1);
  const round = t.route(one, two);
  assert.ok(round.length > free.length + t.pitch, `round the block: ${round.length}`);
  assert.ok(
    !round.points.some(([x, z]) => Math.abs(x - (t.X(1) + t.X(2)) / 2) < 3 && Math.abs(z - t.Z(1)) < 3),
    'nobody drives through the barrier',
  );
  t.close(1, 1, 2, 1, false);
  assert.ok(Math.abs(t.route(one, two).length - free.length) < 0.01);
  assert.throws(() => t.close(0, 0, 2, 0), /no street/);
  assert.throws(() => t.close(0, 0, -1, 0), /no street/);
});
test('a place that is shut off on all sides gives null, not a wrong way', () => {
  const t = small();
  for (const [k, l] of [
    [1, 0],
    [0, 1],
  ])
    t.close(0, 0, k, l);
  assert.equal(t.route({ a: [0, 0], b: [1, 0], t: 0.1 }, { a: [2, 2], b: [3, 2], t: 0.5 }), null);
});
test('track: any points, no step without a number', () => {
  for (const p of [
    [
      [0, 0],
      [0, 0],
    ],
    [
      [0, 0],
      [5, 0],
      [5, 0],
      [5, 5],
    ],
    [
      [0, 0],
      [4, 0],
      [0, 0],
    ],
    [
      [1, 1],
      [1, 9],
      [9, 9],
    ],
  ]) {
    const w = track(p);
    for (let d = -1; d < w.length + 1; d += 0.3) {
      const q = w.at(d);
      assert.ok([q.x, q.z, q.turn].every(Number.isFinite), JSON.stringify(p));
    }
  }
});
test('orders arrive, riders make no jumps, also when streets close under way', () => {
  const t = small(),
    f = createTraffic(t, { riders: 5, most: 8, cars: 6, walkers: 8, seed: 3 }),
    mine = f.order();
  let jump = 0;
  assert.ok(mine.rider, 'somebody takes it at once');
  for (let i = 0; i < 60 * 90; i++) {
    const before = f.team.map((o) => [o.x, o.z]);
    f.update(1 / 60);
    f.team.forEach((o, k) => {
      jump = Math.max(jump, Math.hypot(o.x - before[k][0], o.z - before[k][1]));
    });
    if (i === 1500) {
      const b = f.busiest();
      assert.ok(b.ways >= 0);
      t.close(...b.street);
      f.replan();
    }
  }
  assert.equal(mine.state, 'done');
  assert.ok(f.done > 6, `${f.done} brought`);
  assert.ok(jump < 0.25, `a jump of ${jump} m`);
  assert.ok(f.team.every((o) => Number.isFinite(o.x + o.z + o.turn)));
  f.riders(99);
  assert.equal(f.active, 8);
});
