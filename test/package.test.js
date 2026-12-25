// What a stranger gets: the package, its imports, the installed skill, the links in the docs, the reference.
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { pathToFileURL } from 'node:url';
import { all, head, reference } from '../shared/reference.mjs';
import { ENGINE, slashes } from '../shared/steps.mjs';

const own = JSON.parse(fs.readFileSync(path.join(ENGINE, 'package.json'), 'utf8'));
const run = (cwd, home, ...a) =>
  spawnSync(process.execPath, [path.join(ENGINE, 'cli.mjs'), ...a], {
    cwd,
    encoding: 'utf8',
    env: { ...process.env, HOME: home, USERPROFILE: home },
  });
const temp = (t, name = 'engine-') => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), name));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
};

test('every building block can be imported by its name, and says in its first line what it is', async () => {
  for (const name of all()) {
    assert.ok(head(name).first.length > 25, `${name}.js needs a first line that says what it is for`);
    assert.ok(head(name).names.length, `${name}.js exports nothing`);
    assert.equal(slashes(import.meta.resolve(`agent-3d/${name}`)).endsWith(`runtime/${name}.js`), true);
    assert.equal(import.meta.resolve(`agent-3d/${name}.js`), import.meta.resolve(`agent-3d/${name}`));
    for (const p of head(name).packages)
      assert.ok(own.dependencies[p], `${name}.js needs ${p}, package.json does not have it`);
  }
  const core = await import('agent-3d');
  for (const n of [
    'createStage',
    'createStudio',
    'createCurtain',
    'createLayers',
    'createDrift',
    'createGame',
    'warm',
    'still',
  ])
    assert.equal(typeof core[n], 'function', n);
});

test('the reference in docs/runtime.md is as new as the code', () => {
  assert.equal(
    fs.readFileSync(path.join(ENGINE, 'docs/runtime.md'), 'utf8').replaceAll('\r\n', '\n'),
    reference(),
    'run: npm run docs',
  );
});

test('the page in docs/getting-started.md is the one in examples/first-page', () => {
  const read = (f) => fs.readFileSync(path.join(ENGINE, f), 'utf8').replaceAll('\r\n', '\n').trim(),
    guide = read('docs/getting-started.md');
  for (const f of ['index.html', 'main.js']) assert.ok(guide.includes(read(`examples/first-page/${f}`)), f);
});

test('no page links to a file that is not there', () => {
  const pages = execFileSync('git', ['ls-files', '*.md', 'llms.txt'], { cwd: ENGINE, encoding: 'utf8' })
    .trim()
    .split('\n');
  for (const page of pages.filter((p) => fs.existsSync(path.join(ENGINE, p)))) {
    const text = fs.readFileSync(path.join(ENGINE, page), 'utf8').replace(/^```[^]*?^```/gm, ''); // code is no link
    const links = [
      ...text.matchAll(/\]\((?!https?:|#|mailto:)([^)\s#]+)/g),
      ...text.matchAll(/(?:src|href)="(?!https?:|#)([^"#]+)"/g),
    ];
    for (const [, link] of links)
      assert.ok(fs.existsSync(path.resolve(ENGINE, path.dirname(page), link)), `${page} links to ${link}`);
    for (const [, file] of text.matchAll(/(?:\{ENGINE\}|3D-Engine\/main)\/([\w./-]+\.(?:md|js|mjs))/g))
      assert.ok(fs.existsSync(path.join(ENGINE, file)), `${page} names ${file}`);
  }
});

test('install writes the skill into the home folder, twice without harm, also with spaces in the way', (t) => {
  const home = path.join(temp(t), 'a home with spaces');
  fs.mkdirSync(home);
  for (let i = 0; i < 2; i++) assert.equal(run(home, home, 'install').status, 0);
  const text = fs.readFileSync(path.join(home, '.claude/skills/3d-engine/SKILL.md'), 'utf8');
  assert.ok(!text.includes('{ENGINE}'));
  assert.ok(text.includes(`${slashes(ENGINE)}/cli.mjs`));
});

test('the package holds what the commands need, and nothing private', () => {
  const npm = process.env.npm_execpath;
  if (!npm) return; // only under npm test
  const [{ files }] = Object.values(
    JSON.parse(
      execFileSync(process.execPath, [npm, 'pack', '--dry-run', '--json', '--ignore-scripts'], {
        cwd: ENGINE,
        encoding: 'utf8',
        maxBuffer: 1 << 26,
      }),
    ),
  ); // newer npm gives an object, older ones a list
  const names = new Set(files.map((f) => f.path));
  for (const f of [
    'cli.mjs',
    'SKILL.md',
    'runtime/index.js',
    'runtime/vendor/box3d/box3d.wasm',
    'templates/HOW.md',
    'templates/game/main.js',
    'shared/tools.json',
    'viewer/index.html',
    'examples/3d/trees/sakura_pink.json',
    'examples/3d/out/crimson_ronin/crimson_ronin.glb',
    'docs/runtime.md',
  ])
    assert.ok(names.has(f), `${f} is missing in the package`);
  for (const f of names)
    assert.ok(
      !/^(sites|generated|test|tools|textures|clips)\/|\.env|gemini/.test(f),
      `${f} does not belong into the package`,
    );
});

test('what is fetched stays out of an installed package, and a tool finds three.js from there', (t) => {
  const dir = temp(t),
    tool = path.join(dir, 'store/tools/mesh-2-hair');
  fs.mkdirSync(path.join(tool, '.git'), { recursive: true });
  fs.writeFileSync(path.join(tool, 'a.mjs'), "import { REVISION } from 'three';\nconsole.log(REVISION);\n");
  const code = `import { need } from ${JSON.stringify(pathToFileURL(path.join(ENGINE, 'shared/tools.mjs')).href)}; need('mesh-2-hair'); need('mesh-2-hair'); await import(${JSON.stringify(pathToFileURL(path.join(tool, 'a.mjs')).href)})`;
  const r = spawnSync(process.execPath, ['--input-type=module', '-e', code], {
    encoding: 'utf8',
    env: { ...process.env, AGENT_3D_HOME: path.join(dir, 'store') },
  });
  assert.match(r.stdout, /^188/, r.stderr);
  // the engine moved: the link is made anew, and where it led before stays whole
  const link = path.join(dir, 'store/node_modules/three'),
    other = path.join(dir, 'other');
  fs.mkdirSync(other);
  fs.writeFileSync(path.join(other, 'keep.txt'), 'x');
  fs.unlinkSync(link);
  fs.symlinkSync(other, link, 'junction');
  const again = spawnSync(process.execPath, ['--input-type=module', '-e', code], {
    encoding: 'utf8',
    env: { ...process.env, AGENT_3D_HOME: path.join(dir, 'store') },
  });
  assert.match(again.stdout, /^188/, again.stderr);
  assert.ok(fs.existsSync(path.join(other, 'keep.txt')));
});

test('every template says what it is, and the list of commands names them', (t) => {
  const dir = temp(t);
  const list = run(dir, dir, 'list').stdout;
  for (const id of ['product', 'machine', 'character', 'playground', 'game'])
    assert.match(list, new RegExp(`\\b${id}\\b`));
  assert.equal(run(dir, dir, '--version').stdout.trim(), own.version);
  assert.equal(run(dir, dir, 'dance').status, 1);
});
