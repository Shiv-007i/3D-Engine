import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import sharp from 'sharp';
import { BROWSER } from '../shared/preview.mjs';
import { plan, watch } from '../shared/watch.mjs';

test('what is to be played is read in the right order, and nonsense is named', () => {
  assert.deepEqual(
    plan('Space@5 w@0-2 click:0.2,0.3@1 Up@3', 10).map((t) => [t.at, t.code ?? t.name, t.down]),
    [
      [0, 'KeyW', true],
      [1, 'click', undefined],
      [2, 'KeyW', false],
      [3, 'ArrowUp', true],
      [3.12, 'ArrowUp', false],
      [5, 'Space', true],
      [5.12, 'Space', false],
    ],
  );
  for (const bad of ['W', 'W@4-2', 'Boom@1', 'click:2,0@1', 'W@11'])
    assert.throws(() => plan(bad, 10), /not understood|no key/, bad);
});

// a game that begins with a click on plain words, catches the mouse, and stands still when it lost it
const GAME = `<!doctype html><style>body{margin:0}canvas{display:block}#go{position:fixed;left:20px;top:300px}</style><canvas width=1280 height=800></canvas><div id=go>Press to begin</div><div id=hud></div><button onclick="document.title='bought'">Buy now</button><script>
const c=document.querySelector('canvas').getContext('2d'),k=new Set();let x=0,turn=0;
go.onclick=()=>{go.remove();document.body.requestPointerLock()};
onkeydown=e=>k.add(e.code);onkeyup=e=>k.delete(e.code);onmousemove=e=>{if(document.pointerLockElement)turn+=e.movementX};
setInterval(()=>{if(document.pointerLockElement&&k.has('KeyW'))x+=5;c.fillStyle='#246';c.fillRect(0,0,1280,800);c.fillStyle='#fb6';c.fillRect(x,350,90,90);hud.textContent=(document.pointerLockElement?'way ':'PAUSED ')+x+' turn '+Math.sign(turn)+' '+document.title},16)</script>`;

test(
  "somebody else's game is begun, played and seen; no other button is pressed",
  {
    skip: !BROWSER || !!process.env.CI,
  },
  async (t) => {
    const server = http
        .createServer((_, r) => r.setHeader('content-type', 'text/html').end(GAME))
        .listen(0, '127.0.0.1'),
      dir = fs.mkdtempSync(path.join(os.tmpdir(), 'watch-'));
    await new Promise((r) => server.once('listening', r));
    t.after(() => {
      server.close();
      fs.rmSync(dir, { recursive: true, force: true });
    });
    const address = `http://127.0.0.1:${server.address().port}/`,
      strip = path.join(dir, 'strip.webp'),
      seen = await watch(address, strip, { seconds: 4, start: 'press to begin', play: 'W@0-3 move:0.9,0.5@2' });
    const last = seen.moments.findLast((m) => m.words).words;
    assert.match(last, /way [1-9]\d* turn 1/, last);
    assert.doesNotMatch(last, /bought|PAUSED/);
    assert.deepEqual([seen.moments.length, seen.moments[0].doing, seen.problems], [11, 'W', []]);
    assert.ok(seen.made_with.includes('catches the mouse'));
    // read first: sharp keeps a file open, and Windows then does not delete it
    const size = await sharp(fs.readFileSync(strip)).metadata();
    assert.deepEqual([size.width, size.height], [1920, 900]);
    await assert.rejects(watch(address, strip, { seconds: 4, start: 'Launch' }), /not to be seen/);
  },
);
