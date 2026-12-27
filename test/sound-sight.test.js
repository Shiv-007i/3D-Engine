import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { createSight, seenFrom } from '../runtime/sight.js';
import { createSound, kinds, loops, sampled } from '../runtime/sound.js';

test('every sound can be heard, stays in its limits, ends without a click and is written in the manual', () => {
  const manual = fs.readFileSync(new URL('../runtime/sound.js', import.meta.url), 'utf8').split('\nconst RATE')[0];
  for (const kind of [...kinds, ...loops]) {
    const a = sampled(kind),
      most = a.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
    assert.ok(a.every(Number.isFinite), `${kind}: not a number`);
    assert.ok(most > 0.05 && most <= 1, `${kind}: loudest ${most}`);
    assert.match(manual, new RegExp(`\\b${kind}\\b`), `${kind} is not in the manual`);
    // from the last to the first number there may be no larger jump than anywhere inside
    if (loops.includes(kind)) {
      let step = 0;
      for (let i = 1; i < a.length; i++) step = Math.max(step, Math.abs(a[i] - a[i - 1]));
      assert.ok(Math.abs(a[0] - a.at(-1)) <= step, `${kind}: its end does not meet its beginning`);
    } else assert.ok(Math.abs(a.at(-1)) < 0.01, `${kind} ends with a click`);
  }
  assert.deepEqual(sampled('step', 1), sampled('step', 1));
  assert.notDeepEqual(sampled('step', 1), sampled('step', 2));
  assert.throws(() => sampled('moo'), /no sound moo/);
});

test('before the first touch, and where there is no sound at all, playing does nothing and breaks nothing', () => {
  const sound = createSound(),
    wind = sound.loop('wind');
  sound.play('step', { at: [1, 0, 2] });
  wind.set(1);
  wind.stop();
  assert.equal(sound.context, null);
  assert.throws(() => sound.play('moo'), /no sound moo/);
});

test('a room that a straight line reaches through open doors is never hidden, and hidden ones exist', () => {
  let s = 5;
  const random = () => (s = (s * 48271) % 2147483647) / 2147483647,
    N = 4,
    SIZE = 6;
  let hidden = 0,
    lines = 0;
  for (let floor = 0; floor < 40; floor++) {
    const rooms = Array.from({ length: N * N }, (_, i) => {
        const x = (i % N) * SIZE,
          z = Math.floor(i / N) * SIZE;
        return { area: [x, z, x + SIZE, z + SIZE] };
      }),
      doors = [];
    for (let i = 0; i < N * N; i++)
      for (const [to, right] of [
        [i + 1, true],
        [i + N, false],
      ]) {
        if (to >= N * N || (right && to % N === 0) || random() < 0.25) continue;
        const [, , x, z] = rooms[i].area,
          a = random() * (SIZE - 1.5),
          wide = 0.8 + random() * 0.7,
          at = (k) => (right ? [x, z - SIZE + k] : [x - SIZE + k, z]);
        doors.push({ rooms: [i, to], from: at(a), to: at(a + wide), open: random() > 0.1 });
      }
    const x = random() * N * SIZE,
      z = random() * N * SIZE,
      seen = seenFrom(rooms, doors, x, z);
    hidden += rooms.length - seen.size;
    for (let l = 0; l < 400; l++) {
      const tx = random() * N * SIZE,
        tz = random() * N * SIZE;
      // every wall between two rooms on this line must be crossed inside an open door
      let free = true;
      for (let k = 1; k < N && free; k++)
        for (const right of [true, false]) {
          const [a, b, c, d] = right ? [x, tx, z, tz] : [z, tz, x, tx],
            w = k * SIZE;
          if (a < w === b < w) continue;
          const at = c + ((d - c) * (w - a)) / (b - a);
          free &&= doors.some(
            (o) =>
              o.open &&
              o.from[right ? 0 : 1] === w &&
              o.to[right ? 0 : 1] === w &&
              at >= o.from[right ? 1 : 0] &&
              at <= o.to[right ? 1 : 0],
          );
        }
      if (!free) continue;
      lines++;
      const room = Math.floor(tz / SIZE) * N + Math.floor(tx / SIZE);
      assert.ok(seen.has(room), `floor ${floor}: room ${room} is seen from ${x}, ${z} but hidden`);
    }
  }
  assert.ok(lines > 1000 && hidden > 200, `${lines} lines, ${hidden} hidden`);
});

test('shut doors hide, outside everything is seen, a door to nowhere is an error', () => {
  const rooms = [
      { area: [0, 0, 4, 4], object: {} },
      { area: [4, 0, 8, 4], object: {} },
    ],
    door = { rooms: [0, 1], from: [4, 1], to: [4, 2] },
    camera = { updateMatrixWorld() {}, matrixWorld: { elements: Array(16).fill(0) } },
    stand = (x, z) => Object.assign(camera.matrixWorld.elements, { 12: x, 14: z }),
    sight = createSight({ rooms, doors: [door] }),
    look = () => (sight.update(camera), rooms.map((r) => r.object.visible));
  stand(1, 1);
  assert.deepEqual(look(), [true, true]);
  door.open = false;
  assert.deepEqual(look(), [true, false]);
  stand(20, 20);
  assert.deepEqual(look(), [true, true]);
  assert.throws(() => createSight({ rooms, doors: [{ ...door, rooms: [0, 7] }] }), /2 rooms/);
});
