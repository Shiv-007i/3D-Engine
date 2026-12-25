// The memory of the pipelines: what is made again, what is not, and what a computer that went off may leave behind.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { ENGINE, open } from '../shared/steps.mjs';

function project(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'steps of a project-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  fs.mkdirSync(path.join(dir, '3d/trees'), { recursive: true });
  fs.copyFileSync(path.join(ENGINE, 'examples/3d/trees/sakura_pink.json'), path.join(dir, '3d/trees/a.json'));
  const input = path.join(dir, 'in.txt');
  fs.writeFileSync(input, 'one');
  // one step that copies its input; says whether it had to work
  const make = async (settings = 1, run = null) => {
    const { step, file } = open(dir, 'trees', 'a');
    let worked = false;
    await step('copy', [input], settings, [file('out.txt'), file('many')], () => {
      worked = true;
      if (run) return run(file);
      fs.copyFileSync(input, file('out.txt'));
      fs.mkdirSync(file('many'), { recursive: true });
      fs.writeFileSync(file('many/x'), 'x');
    });
    return worked;
  };
  return { dir, input, make, file: (n) => path.join(dir, '3d/.work/a', n) };
}

test('a step is done once, and again when its input or a setting changes', async (t) => {
  const { input, make } = project(t);
  assert.equal(await make(), true);
  assert.equal(await make(), false);
  assert.equal(await make(2), true);
  fs.writeFileSync(input, 'two');
  assert.equal(await make(2), true);
  assert.equal(await make(2), false);
});

test('empty, lost or half written results are made again', async (t) => {
  const { make, file } = project(t);
  await make();
  fs.writeFileSync(file('out.txt'), '');
  assert.equal(await make(), true, 'an empty file');
  fs.rmSync(file('out.txt'));
  assert.equal(await make(), true, 'a lost file');
  fs.rmSync(file('many/x'));
  assert.equal(await make(), true, 'an empty folder');
  fs.writeFileSync(file('stamps.json'), '{"copy": "ab');
  assert.equal(await make(), true, 'half a list of what is done');
  assert.equal(await make(), false);
});

test('a step that was stopped half way does not count, though its files are there', async (t) => {
  const { make, file, dir } = project(t);
  await make();
  await assert.rejects(
    make(2, (at) => {
      fs.writeFileSync(at('out.txt'), 'half');
      throw new Error('stopped');
    }),
    /stopped/,
  );
  assert.equal(JSON.parse(fs.readFileSync(path.join(dir, '3d/out/a/report.json'), 'utf8')).status, 'running');
  assert.equal(await make(1), true, 'also not for the settings before');
  assert.equal(fs.readFileSync(file('out.txt'), 'utf8'), 'one');
});
