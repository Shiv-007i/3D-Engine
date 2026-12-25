// What every pipeline shares: where a project keeps its things, steps that run only when needed, and tools with quiet logs.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { faults } from './job.mjs';

export const ENGINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
// npm puts packages inside the engine (a clone) or beside it (installed into a project): the nearest one counts
export function packageDir(name) {
  for (let dir = ENGINE; ; dir = path.dirname(dir)) {
    const at = path.join(dir, 'node_modules', name);
    if (fs.existsSync(at)) return at;
    if (path.dirname(dir) === dir) return null;
  }
}
const inside = packageDir('three')?.startsWith(ENGINE + path.sep);
// what is fetched stays in the clone; an installed package may be write protected, and is thrown away at every update
export const STORE = process.env.AGENT_3D_HOME || (inside ? ENGINE : path.join(os.homedir(), '.agent-3d'));
// folders a page of the engine may load files from
export const MAY_READ = [ENGINE, STORE, ...(inside || !packageDir('three') ? [] : [path.dirname(packageDir('three'))])];
export function need(name) {
  const at = packageDir(name);
  if (!at) throw new Error(`the package ${name} is missing; agent-3d check says what to do`);
  return at;
}
// the port the server really got, also when the one it wanted was taken
export const addressOf = (server) => `http://localhost:${server.httpServer.address().port}/`;
export const CACHE = inside ? path.join(ENGINE, 'node_modules/.vite') : path.join(STORE, 'vite');

// a program: where the user says it is, in one of the usual places, or on the PATH
export const program = (told, places, names) =>
  told ||
  places.find((p) => fs.existsSync(p)) ||
  (process.env.PATH ?? '')
    .split(path.delimiter)
    .flatMap((d) => names.map((n) => path.join(d, process.platform === 'win32' ? `${n}.exe` : n)))
    .find((p) => fs.existsSync(p)) ||
  null;
export const BLENDER =
  program(
    process.env.BLENDER,
    ['C:/Program Files/Blender Foundation/Blender 5.1/blender.exe', '/Applications/Blender.app/Contents/MacOS/Blender'],
    ['blender'],
  ) ?? 'blender';
// what Vite 8 needs, and nothing older than 22 was tried
export const nodeFits = (version) => {
  const [major, minor] = version.split('.').map(Number);
  return major > 22 || (major === 22 && minor >= 12);
};
export const SCANS = path.join(STORE, 'textures');
export const slashes = (file) => file.replaceAll('\\', '/');

let running = null; // the report of the build that is going on
// a build that stops on the way says so in its report, or yesterday's "ok" would still stand there
export function failed(error) {
  if (running)
    fs.writeFileSync(
      running.file,
      JSON.stringify({ ...running.report, status: 'failed', error: error.message.slice(0, 600) }, null, 2) + '\n',
    );
}

// what an asset is made of, so that nobody has to search before selling a game with it. The whole list is docs/licences.md
const PH = 'Poly Haven textures: CC0',
  SOURCES = {
    buildings: [PH, 'shape: your own .sculta file'],
    trees: [PH, 'shape and leaves: made by this engine from your job file'],
    grass: ['ProcThreeTree at 88284c2: MIT, what it makes too'],
    characters: [
      'body and bones from MPFB: exported models CC0',
      'clothes: made by this engine; the two example samurai are for learning, make your own look for a game',
    ],
    animations: ['Mesh2Motion clips at 342da14: CC0', 'sword moves: own work of this engine'],
  };
export const sourcesOf = (kind) => SOURCES[kind] ?? [];

// a computer that went off while writing leaves half a file: then nothing counts as done
function readStamps(file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8')) ?? {};
  } catch {
    return {};
  }
}
const hasContent = (f) => {
  const it = fs.statSync(f, { throwIfNoEntry: false });
  return Boolean(it && (it.isDirectory() ? fs.readdirSync(f).length : it.size));
};

export function open(project, kind, id) {
  const root = path.join(project, '3d'),
    jobFile = path.join(root, kind, `${id}.json`);
  if (!fs.existsSync(jobFile))
    throw new Error(`${slashes(jobFile)} does not exist. Make it with: new ${kind.replace(/([^s])s$/, '$1')} ${id}`);
  const work = path.join(root, '.work', id),
    out = path.join(root, 'out', id);
  fs.mkdirSync(work, { recursive: true });
  fs.mkdirSync(out, { recursive: true });
  // the viewer asks this file what kind of thing it shows
  const reportFile = path.join(out, 'report.json');
  running = { file: reportFile, report: { asset: id, kind, status: 'running', started: new Date().toISOString() } };
  fs.writeFileSync(reportFile, JSON.stringify(running.report, null, 2) + '\n');
  let job;
  try {
    job = JSON.parse(fs.readFileSync(jobFile, 'utf8'));
  } catch (e) {
    throw new Error(`${slashes(jobFile)}: ${e.message}`);
  }
  const wrong = faults(job, path.join(ENGINE, 'examples/3d', kind));
  if (wrong.length) throw new Error(`${slashes(jobFile)}\n  ${wrong.join('\n  ')}`);
  for (const k of ['character', 'outfit'])
    if (job[k] !== undefined && !/^[a-z0-9_]+$/.test(job[k]))
      throw new Error(`${slashes(jobFile)}\n  ${k}: a name has only a-z, 0-9 and _`);
  if (job.recipe !== undefined && !/^[\w-]+\.sculta$/.test(job.recipe))
    throw new Error(`${slashes(jobFile)}\n  recipe: the name of a .sculta file beside the job`);
  const file = (name) => path.join(work, name);
  const stampFile = file('stamps.json'),
    stamps = readStamps(stampFile);
  const seconds = {};
  // another Blender or other packages can give another result from the same files
  const TOOLS = [
    BLENDER,
    fs.existsSync(BLENDER) ? fs.statSync(BLENDER).size : 0,
    JSON.parse(fs.readFileSync(path.join(ENGINE, 'package.json'), 'utf8')).dependencies,
  ];

  async function step(name, inputs, settings, outputs, run) {
    const hash = createHash('sha256').update(JSON.stringify([settings, TOOLS]));
    for (const f of inputs) hash.update(fs.readFileSync(f));
    const stamp = hash.digest('hex');
    if (stamps[name] === stamp && outputs.every(hasContent)) return void (seconds[name] = 'unchanged');
    const start = Date.now();
    // stopped half way, a step must count as not done, whatever lies there
    delete stamps[name];
    fs.writeFileSync(stampFile, JSON.stringify(stamps));
    await run();
    stamps[name] = stamp;
    fs.writeFileSync(stampFile, JSON.stringify(stamps));
    seconds[name] = +((Date.now() - start) / 1000).toFixed(1);
  }

  // Full output goes to a log; only its last lines are shown when a tool fails.
  function tool(name, command, args) {
    try {
      const text = execFileSync(command, args, {
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'pipe'],
        maxBuffer: 1 << 26,
      });
      fs.writeFileSync(file(`${name}.log`), text);
      return text;
    } catch (e) {
      const text = `${e.stdout ?? ''}${e.stderr ?? ''}` || e.message;
      fs.writeFileSync(file(`${name}.log`), text);
      throw new Error(
        `${name} failed, see ${slashes(file(`${name}.log`))}\n${text.trim().split('\n').slice(-6).join('\n')}`,
      );
    }
  }

  function finish({ files, metrics, problems, ...more }) {
    const near = (f) => slashes(path.relative(project, f));
    const report = {
      asset: id,
      kind,
      ...more,
      status: problems.length ? 'needs_work' : 'ok',
      files: files.map(near),
      preview: near(`${path.join(out, id)}.webp`),
      metrics,
      problems,
      sources: sourcesOf(kind),
    };
    fs.writeFileSync(reportFile, JSON.stringify(report, null, 2) + '\n');
    running = null;
    console.log(JSON.stringify({ ...report, seconds }));
    process.exitCode = problems.length ? 1 : 0;
  }

  return { id, job, jobFile, root, work, file, out: path.join(out, id), step, tool, finish };
}
