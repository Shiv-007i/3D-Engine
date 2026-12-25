// What must never go wrong silently: the skill's header, a failed build, a wrong job, a broken file.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import * as THREE from 'three';
import { faults } from '../shared/job.mjs';
import { BROWSER } from '../shared/preview.mjs';
import { header } from '../shared/skill.mjs';
import { ENGINE, nodeFits } from '../shared/steps.mjs';
import { Steps } from '../runtime/steps.js';
import { Wind } from '../runtime/wind.js';

const cli = (cwd, ...a) => spawnSync(process.execPath, [path.join(ENGINE, 'cli.mjs'), ...a], { cwd, encoding: 'utf8' });
const temp = (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'engine-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
};

test('what goes into games and sites is MIT and takes nothing from the GPL part', () => {
  const inside = (d) =>
      fs
        .readdirSync(path.join(ENGINE, d), { recursive: true })
        .map(String)
        .filter((f) => f.endsWith('.js'))
        .map((f) => path.join(ENGINE, d, f)),
    allowed = [
      path.join(ENGINE, 'runtime'),
      path.join(ENGINE, 'templates', 'character'),
      path.join(ENGINE, 'templates', 'product'),
      path.join(ENGINE, 'templates', 'machine'),
      path.join(ENGINE, 'templates', 'playground'),
    ];
  for (const d of ['runtime', 'templates/character', 'templates/product', 'templates/machine', 'templates/playground'])
    assert.match(fs.readFileSync(path.join(ENGINE, d, 'LICENSE'), 'utf8'), /^MIT License/);
  for (const f of [
    ...inside('runtime'),
    ...inside('templates/character'),
    ...inside('templates/product'),
    ...inside('templates/machine'),
    ...inside('templates/playground'),
  ])
    for (const [, from] of fs.readFileSync(f, 'utf8').matchAll(/(?:from|import\()\s*['"]([^'"]+)['"]/g)) {
      if (from[0] === '.')
        assert.ok(
          allowed.some((a) => path.resolve(path.dirname(f), from).startsWith(a + path.sep)),
          `${f} takes ${from} from the GPL part`,
        );
      else
        assert.match(
          from,
          /^(three|@dimforge\/rapier3d-compat|@recast-navigation\/|crashcat$)/,
          `${f}: is the licence of ${from} written down?`,
        );
    }
});

test('the skill header can be read, and a broken one is refused', () => {
  const text = fs.readFileSync(path.join(ENGINE, 'SKILL.md'), 'utf8');
  assert.equal(header(text).name, '3d-engine');
  assert.equal(header(text.replaceAll('\r\n', '\n').replaceAll('\n', '\r\n')).name, '3d-engine', 'Windows line ends');
  assert.throws(() => header('---\nname: 3d-engine\ndescription: for any game: cars\n---\n'), /header/);
  assert.throws(() => header('# no header at all\n'), /header/);
  assert.throws(() => header(`---\nname: a\ndescription: >-\n  ${'x'.repeat(1025)}\n---\n`), /1025 letters/);
});

test('Node versions at the border', () =>
  assert.deepEqual(['20.19.0', '22.0.0', '22.11.0', '22.12.0', '24.1.0'].map(nodeFits), [
    false,
    false,
    false,
    true,
    true,
  ]));

test('every example is a good job; mistakes are named', () => {
  for (const kind of ['buildings', 'trees', 'grass', 'characters', 'animations']) {
    const dir = path.join(ENGINE, 'examples/3d', kind);
    for (const f of fs.readdirSync(dir).filter((n) => n.endsWith('.json')))
      assert.deepEqual(faults(JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')), dir), [], f);
  }
  const dir = path.join(ENGINE, 'examples/3d/characters'),
    job = JSON.parse(fs.readFileSync(path.join(dir, 'crimson_ronin.json'), 'utf8'));
  delete job.outfit;
  job.body = 'tall';
  job.color = {};
  const found = faults(job, dir).join('\n');
  for (const word of [/^outfit: is missing/m, /^body: expected a group/m, /^color: is not known/m])
    assert.match(found, word);
});

test('a failed build never leaves an old "ok" behind', (t) => {
  const dir = temp(t),
    report = path.join(dir, '3d/out/t1/report.json');
  assert.equal(cli(dir, 'new', 'tree', 't1').status, 0);
  fs.mkdirSync(path.dirname(report), { recursive: true });
  fs.writeFileSync(report, '{"asset":"t1","kind":"trees","status":"ok"}');
  fs.writeFileSync(path.join(dir, '3d/trees/t1.json'), '{"species":5}');
  assert.equal(cli(dir, 'tree', 't1').status, 1);
  const now = JSON.parse(fs.readFileSync(report, 'utf8'));
  assert.equal(now.status, 'failed');
  assert.match(now.error, /species: is not known/);
});

test('wrong commands say what to do', (t) => {
  const dir = temp(t);
  assert.match(cli(dir, 'new').stderr, /new needs a kind/);
  assert.match(cli(dir, 'view').stderr, /nothing is made here yet/);
});

test('a broken steps file and a wind without direction are refused', () => {
  const b = fs.readFileSync(path.join(ENGINE, 'examples/3d/out/steps/steps.steps.bin')),
    whole = b.buffer.slice(b.byteOffset, b.byteOffset + b.length);
  const page = new TextEncoder().encode('<!doctype html><title>404</title>').buffer;
  assert.throws(() => new Steps(new ArrayBuffer(0), {}), /empty/);
  assert.throws(() => new Steps(page, {}), /no steps file/);
  assert.throws(() => new Steps(whole.slice(0, whole.byteLength - 100), {}), /expected/);
  assert.throws(() => new Steps(whole, { Hips: new THREE.Vector3() }), /the character has no/);
  assert.throws(() => new Wind({ direction: [0, 0] }), /direction/);
  assert.equal(new Wind({ strength: 0 }).gust(1, 2), 0);
});

test('a job cannot point outside its folder', (t) => {
  const dir = temp(t);
  assert.equal(cli(dir, 'new', 'animation', 'a1').status, 0);
  const file = path.join(dir, '3d/animations/a1.json'),
    job = JSON.parse(fs.readFileSync(file, 'utf8'));
  fs.writeFileSync(file, JSON.stringify({ ...job, character: '../../else' }));
  const r = cli(dir, 'animation', 'a1');
  assert.equal(r.status, 1);
  assert.match(r.stderr, /character: a name has only/);
});
test('a server says the port it really got, also when its own is taken', async () => {
  const { serve } = await import('../shared/preview.mjs'),
    { addressOf } = await import('../shared/steps.mjs');
  const root = path.join(ENGINE, 'examples/3d'),
    one = await serve(root, 5290),
    two = await serve(root, 5290);
  try {
    assert.notEqual(addressOf(one), addressOf(two));
    assert.equal((await fetch(addressOf(two))).status, 200);
  } finally {
    await Promise.all([one.close(), two.close()]);
  }
});
test('a browser that does not start is told, and nothing hangs', (t) => {
  const r = spawnSync(process.execPath, [path.join(ENGINE, 'cli.mjs'), 'photo', 'http://localhost:1/'], {
    cwd: temp(t),
    encoding: 'utf8',
    timeout: 30000,
    env: { ...process.env, CHROME: path.join(ENGINE, 'no-such-browser') },
  });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /Chrome did not start|no Chrome/);
});

test('an address where nothing answers is a failure, not a picture; help is there for every command', (t) => {
  const dir = temp(t);
  for (const [a, says] of [
    [['new', 'site'], /a name is missing/],
    [['new', 'site', 'My Shop'], /only a-z/],
    [['new'], /needs a kind: site, game/],
  ]) {
    const r = cli(dir, ...a);
    assert.equal(r.status, 1, a.join(' '));
    assert.match(r.stderr, says);
  }
  assert.match(cli(dir, 'tree', '--help').stdout, /make 3d/);
  if (!BROWSER) return;
  const r = cli(dir, 'photo', 'http://localhost:9/');
  assert.equal(r.status, 1);
  assert.match(r.stderr, /nothing answers at/);
  assert.equal(fs.existsSync(path.join(dir, 'photo.png')), false);
});
