// Timeline, shots, the film command and the model sheet
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import * as THREE from 'three';
import { createServer } from 'vite';
import { createTimeline, createFilm, track, cue, EASE } from '../runtime/timeline.js';
import { film } from '../shared/film.mjs';
import { model } from '../shared/model.mjs';
import { ENGINE } from '../shared/steps.mjs';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'motion-'));
test('easing begins at 0 and ends at 1; a value along keys; things that follow each other', () => {
  for (const [n, f] of Object.entries(EASE)) {
    assert.ok(Math.abs(f(0)) < 1e-9, n);
    assert.ok(Math.abs(f(1) - (n === 'pulse' ? 0 : 1)) < 1e-3, n);
  }
  const v = track([
    [1, 0],
    [2, 10, 'even'],
    [4, [1][0]],
  ]);
  assert.deepEqual([v(0), v(1.5), v(2), v(9)], [0, 5, 10, 1]);
  assert.equal(cue(0, 5, 0), 0);
  assert.equal(cue(4, 5, 1), 1);
  assert.ok(cue(0, 5, 0.4) > cue(3, 5, 0.4));
});
test('timeline: jumping there gives the same as playing there, forward and back', () => {
  const make = () => {
    const s = {};
    return [
      s,
      createTimeline([
        { at: 0, for: 1, ease: 'even', do: (k) => (s.a = k) },
        { at: 0.5, for: 1, ease: 'even', do: (k) => (s.b = k) },
        { at: 2, for: 1, ease: 'even', do: (k) => (s.a = 1 - k) },
      ]),
    ];
  };
  for (const t of [0, 0.3, 0.75, 1.2, 2.5, 3]) {
    const [a, one] = make(),
      [b, two] = make();
    for (let x = 0; x < t; x += 0.05) one.seek(x);
    one.seek(t);
    two.seek(3);
    two.seek(t);
    assert.ok(
      Math.abs(a.b - b.b) < 1e-9 && Math.abs(a.a - b.a) < 1e-9,
      `${t}: ${JSON.stringify(a)} ${JSON.stringify(b)}`,
    );
  }
});
test('film: shots follow each other with cuts, the camera stands where the shot says', () => {
  const camera = new THREE.PerspectiveCamera(),
    seen = [],
    f = createFilm({
      camera,
      sway: 0,
      shots: [
        {
          for: 2,
          eye: [
            [0, 0, 5],
            [0, 0, 3],
          ],
          lens: 30,
        },
        { for: 1, eye: [9, 0, 0], lens: [20, 40] },
      ],
      update: (t, i) => seen.push(i),
    });
  assert.equal(f.length, 3);
  f.seek(0);
  assert.equal(camera.position.z, 5);
  f.seek(1.999);
  assert.ok(Math.abs(camera.position.z - 3) < 0.01);
  f.seek(2);
  assert.equal(camera.position.x, 9);
  f.seek(3);
  assert.equal(camera.fov, 40);
  assert.deepEqual(seen, [0, 0, 1, 1]);
});
test('the model sheet names faults, and the lantern has none', async () => {
  const good = await model(path.join(ENGINE, 'examples/models/lantern.js'), 'default', path.join(dir, 'a.webp'));
  assert.equal(good.status, 'ok', good.problems.join());
  assert.ok(Math.abs(good.size[1] - 0.32) < 0.01 && good.parts <= 5);
  fs.writeFileSync(
    path.join(dir, 'bad.js'),
    "import * as THREE from 'three'; export const ball = () => { const g = new THREE.SphereGeometry(1); g.attributes.position.setX(3, NaN); g.computeBoundingBox = () => { g.boundingBox = new THREE.Box3(new THREE.Vector3(-1, -1, -1), new THREE.Vector3(1, 1, 1)); }; return g; };",
  );
  const bad = await model(path.join(dir, 'bad.js'), 'ball', path.join(dir, 'b.webp'));
  assert.ok(
    bad.problems.some((p) => /NaN/.test(p)) && bad.problems.some((p) => /stand on 0/.test(p)),
    bad.problems.join(),
  );
});
let ff = true;
try {
  execFileSync('ffmpeg', ['-version'], { stdio: 'ignore' });
} catch {
  ff = false;
}
test(
  'a page is filmed picture by picture: right length, and the page has lived on exactly that long',
  { skip: !ff && 'no ffmpeg on this computer' },
  async () => {
    fs.writeFileSync(
      path.join(dir, 'index.html'),
      '<!doctype html><body style="margin:0;background:#123"><canvas width=320 height=180></canvas><script>const c=document.querySelector("canvas").getContext("2d");let s=0,l=performance.now();const f=t=>{s+=t-l;l=t;c.fillStyle="#fff";c.fillRect(0,0,320,180);c.fillStyle="#000";c.fillRect(0,0,320*s/1000,180);requestAnimationFrame(f)};requestAnimationFrame(f);window.ready=true</script>',
    );
    const s = await createServer({ configFile: false, root: dir, logLevel: 'silent', server: { port: 0, hmr: false } });
    await s.listen();
    try {
      const made = await film(`http://localhost:${s.httpServer.address().port}/`, path.join(dir, 'out.mp4'), {
        seconds: 1,
        fps: 20,
        size: '320x180',
        blur: 4,
      });
      assert.equal(made.status, 'ok', made.problems.join());
      const info = execFileSync(
        'ffprobe',
        ['-v', 'error', '-count_frames', '-show_entries', 'stream=nb_read_frames,pix_fmt', '-of', 'csv=p=0', made.film],
        { encoding: 'utf8' },
      ).trim();
      assert.equal(info, 'yuv420p,20');
    } finally {
      await s.close();
    }
  },
);
test.after(() => fs.rmSync(dir, { recursive: true, force: true }));
test('readable: white words on white are named, words on a wild pattern too, good ones are left alone', async () => {
  const { openEye } = await import('../shared/photo.mjs'),
    { readable } = await import('../shared/readable.mjs'),
    eye = await openEye();
  fs.mkdirSync(path.join(dir, 'r'), { recursive: true });
  fs.writeFileSync(
    path.join(dir, 'r/index.html'),
    '<!doctype html><body style="margin:0;background:#eee;font:20px sans-serif"><p style="color:#fff">nobody sees me</p><p style="color:#111">good to read</p><p style="color:#fff;font-size:30px;background:repeating-linear-gradient(90deg,#000 0 30px,#777 30px 60px)">stripes behind me</p><p style="opacity:0">not there</p></body>',
  );
  const s = await createServer({
    configFile: false,
    root: path.join(dir, 'r'),
    logLevel: 'silent',
    server: { port: 0, hmr: false },
  });
  await s.listen();
  try {
    const p = await eye.open(`http://localhost:${s.httpServer.address().port}/`, { width: 800, height: 400 }),
      found = await readable(p);
    assert.deepEqual(found.map((f) => f.text).sort(), ['nobody sees me', 'stripes behind me']);
    assert.equal(await p.run('getComputedStyle(document.querySelector("p")).color'), 'rgb(255, 255, 255)');
    await p.close();
  } finally {
    await s.close();
    await eye.close();
  }
});

test('stage: the ink can be read on every colour of the way from dark to light', async () => {
  const { inkOn } = await import('../runtime/stage.js'),
    THREE = await import('three'),
    L = (c) => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b,
    k = (a, b) => (Math.max(L(a), L(b)) + 0.05) / (Math.min(L(a), L(b)) + 0.05),
    C = (x) => new THREE.Color(x);
  for (const [g1, i1, g2, i2] of [
    ['#12171d', '#eef1f2', '#cdd3d4', '#12171d'],
    ['#d8542a', '#1a0f0c', '#20356f', '#eef0ea'],
    ['#808080', '#808080', '#777777', '#888888'],
  ])
    for (let t = 0; t <= 1; t += 0.05) {
      const g = C(g1).lerp(C(g2), t),
        i = inkOn(g, [C(i1), C(i2)]);
      assert.ok(k(i, g) >= 4.49, `${g1} to ${g2} at ${t.toFixed(2)}: ${k(i, g).toFixed(2)}`);
    }
});
