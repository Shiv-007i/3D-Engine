// What every pipeline shares: where a project keeps its things, steps that run only when needed, and tools with quiet logs.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ENGINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const BLENDER = process.env.BLENDER ?? 'C:/Program Files/Blender Foundation/Blender 5.1/blender.exe';
export const SCANS = path.join(ENGINE, 'textures');
export const slashes = (file) => file.replaceAll('\\', '/');

export function open(project, kind, id) {
  const root = path.join(project, '3d'), jobFile = path.join(root, kind, `${id}.json`);
  if (!fs.existsSync(jobFile)) throw new Error(`${slashes(jobFile)} does not exist. Make it with: new ${kind.replace(/([^s])s$/, '$1')} ${id}`);
  const work = path.join(root, '.work', id), out = path.join(root, 'out', id);
  fs.mkdirSync(work, { recursive: true });
  fs.mkdirSync(out, { recursive: true });
  // the viewer asks this file what kind of thing it shows
  const reportFile = path.join(out, 'report.json');
  if (!fs.existsSync(reportFile)) fs.writeFileSync(reportFile, JSON.stringify({ asset: id, kind }));
  let job;
  try { job = JSON.parse(fs.readFileSync(jobFile, 'utf8')); } catch (e) { throw new Error(`${slashes(jobFile)}: ${e.message}`); }
  const file = (name) => path.join(work, name);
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
      throw new Error(`${name} failed, see ${slashes(file(`${name}.log`))}\n${text.trim().split('\n').slice(-6).join('\n')}`);
    }
  }

  function finish({ files, metrics, problems, ...more }) {
    const near = (f) => slashes(path.relative(project, f));
    const report = { asset: id, kind, ...more, status: problems.length ? 'needs_work' : 'ok', files: files.map(near), preview: near(`${path.join(out, id)}.webp`), metrics, problems };
    fs.writeFileSync(reportFile, JSON.stringify(report, null, 2) + '\n');
    console.log(JSON.stringify({ ...report, seconds }));
    process.exitCode = problems.length ? 1 : 0;
  }

  return { id, job, jobFile, root, work, file, out: path.join(out, id), step, tool, finish };
}
