// The fault finder finds what we broke, and leaves our good buildings alone.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { faults } from '../shared/faults.mjs';
import { ENGINE, packageDir } from '../shared/steps.mjs';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'faults-'));
test.after(() => fs.rmSync(dir, { recursive: true, force: true }));
const recipe = (id) =>
  fs.readFileSync(path.join(ENGINE, 'examples/3d/buildings', `${id}.sculta`), 'utf8').replaceAll('\r\n', '\n');
let n = 0;
async function look(text) {
  const file = path.join(dir, `${++n}.glb`);
  fs.writeFileSync(`${file}.sculta`, text);
  execFileSync(
    process.execPath,
    [
      path.join(packageDir('sculta-3d'), 'bin/sculta.mjs'),
      'eval',
      '--strict',
      '--scene',
      '--out',
      file,
      `${file}.sculta`,
    ],
    { stdio: 'pipe' },
  );
  return (await faults(file)).faults;
}
const change = (text, name, by) => {
  const line = text.split('\n').find((l) => l.startsWith(`${name} = `));
  assert.ok(line, name);
  return text.replace(line, () => by(line));
};

test('our own buildings have no faults', async () => {
  for (const id of ['house_01', 'shrine_01', 'torii_01', 'lantern_01'])
    assert.deepEqual(await look(recipe(id)), [], id);
});

test('faults made on purpose are found, named, and nothing else is said', async () => {
  const house = recipe('house_01');
  for (const [name, by, part, what] of [
    ['lantern_cord', () => '', /^lantern/, 'floats'],
    [
      'porch_post',
      (l) => l.replace('1.6, at=(x, -2.95, 1.33)', '1.5, at=(x, -2.95, 1.4)'),
      /^porch_post/,
      'ends in air',
    ],
    ['rafters', (l) => `${l} | move(0, 0, 0.16)`, /^rafters/, 'pokes'],
    ['skirt_back', (l) => l.replace('2.08', '2.02'), /^(skirt_back|wall_back)/, 'flickers'],
  ]) {
    const found = await look(change(house, name, by));
    assert.equal(found.length, 1, JSON.stringify(found));
    assert.match(found[0].part, part);
    assert.equal(found[0].what, what);
  }
});

test('a long list is cut to ten', async () => {
  const names = Array.from({ length: 14 }, (_, i) => `thing${i} = box(0.2, 0.2, 0.2, at=(${i}, 0, 2))`);
  const file = path.join(dir, 'many.glb');
  assert.equal((await look(['ground = box(20, 2, 0.1, z0=0)', ...names].join('\n'))).length, 10);
  assert.ok(!fs.existsSync(file));
});
