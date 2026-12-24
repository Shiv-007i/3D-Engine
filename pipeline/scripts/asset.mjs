// npm run asset -- house_01 : recipe -> model -> textures + baked light -> small files -> check -> preview.
// A step runs again only when something it reads has changed.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { check } from './check.mjs';
import { pack } from './pack.mjs';
import { preview } from './preview.mjs';
import { textures } from './textures.mjs';

const id = process.argv[2];
if (!/^[a-z0-9_]+$/.test(id ?? '')) throw new Error('usage: npm run asset -- <asset_id>');
const BLENDER = process.env.BLENDER ?? 'C:/Program Files/Blender Foundation/Blender 5.1/blender.exe';
const jobFile = `pipeline/jobs/${id}.json`, job = JSON.parse(fs.readFileSync(jobFile, 'utf8'));
const work = path.join('generated', id), done = path.join('assets/environments', id);
fs.mkdirSync(work, { recursive: true });
fs.mkdirSync(done, { recursive: true });
const file = (name) => path.join(work, name), script = (name) => `pipeline/scripts/${name}`;
const stampFile = file('stamps.json'), stamps = fs.existsSync(stampFile) ? JSON.parse(fs.readFileSync(stampFile, 'utf8')) : {};
const seconds = {};

async function step(name, inputs, settings, outputs, run) {
  const hash = createHash('sha1').update(JSON.stringify(settings));
  for (const f of inputs) hash.update(fs.readFileSync(f));
  const stamp = hash.digest('hex');
  if (stamps[name] === stamp && outputs.every((f) => fs.existsSync(f))) return void (seconds[name] = 'unchanged');
  const start = Date.now();
  await run();
  stamps[name] = stamp;
  fs.writeFileSync(stampFile, JSON.stringify(stamps));
  seconds[name] = +((Date.now() - start) / 1000).toFixed(1);
}

// Full output goes to a log; only its last lines are shown when a tool fails.
function tool(name, command, args) {
  try {
    const text = execFileSync(command, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 1 << 26 });
    fs.writeFileSync(file(`${name}.log`), text);
    return text;
  } catch (e) {
    const text = `${e.stdout ?? ''}${e.stderr ?? ''}`;
    fs.writeFileSync(file(`${name}.log`), text);
    throw new Error(`${name} failed, see ${file(`${name}.log`)}\n${text.trim().split('\n').slice(-6).join('\n')}`);
  }
}

const raw = file('raw.glb'), baked = file('baked.glb'), light = file('light'), paint = file('textures'), out = path.join(done, id);
await step('model', [job.recipe], 0, [raw], () =>
  tool('model', process.execPath, ['node_modules/sculta-3d/bin/sculta.mjs', 'eval', '--strict', '--scene', '--out', raw, job.recipe]));
await step('textures', [script('textures.mjs')], job.materials, [paint], () => textures(job, paint));
await step('bake', [raw, script('bake.py')], [job.materials, job.light, job.lightmap, job.yardRadius], [baked, `${light}.png`, file('bake.json')], () => {
  const text = tool('bake', BLENDER, ['-b', '--factory-startup', '--python-exit-code', '1', '-P', script('bake.py'), '--', jobFile, raw, baked, light]);
  fs.writeFileSync(file('bake.json'), text.match(/^RESULT (.*)$/m)[1]);
});
const { lightScale } = JSON.parse(fs.readFileSync(file('bake.json'), 'utf8'));
await step('pack', [baked, `${light}.png`, script('pack.mjs'), ...fs.readdirSync(paint).map((f) => path.join(paint, f))], 0, [`${out}.glb`, `${out}.far.glb`],
  () => pack({ baked, textures: paint, light: `${light}.png`, lightScale, out }));
const { metrics, problems } = await check(job, out);
await step('preview', [`${out}.glb`, 'viewer/main.js', script('preview.mjs')], 0, [`${out}.webp`], () => preview(id, `${out}.webp`));

const report = { asset: id, status: problems.length ? 'needs_work' : 'ok', files: [`${out}.glb`, `${out}.far.glb`].map((f) => f.replaceAll('\\', '/')), preview: `${out}.webp`.replaceAll('\\', '/'), metrics, seconds, problems };
fs.writeFileSync(path.join(done, 'report.json'), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify(report));
process.exitCode = problems.length ? 1 : 0;
