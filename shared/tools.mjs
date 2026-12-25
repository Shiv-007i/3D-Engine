// Outside tools, listed in shared/tools.json. None is needed to use the engine: finished assets are in the repo.
// A tool is fetched only when somebody asks for it by name, at the exact version that was looked at.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { ENGINE, need as packageAt, slashes, STORE } from './steps.mjs';

export const TOOLS = JSON.parse(fs.readFileSync(path.join(ENGINE, 'shared/tools.json'), 'utf8'));
export const folder = (id) => path.join(STORE, 'tools', id);

const ask = (id, ...a) => {
  try {
    return execFileSync('git', ['-C', folder(id), ...a], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
  } catch {
    return '';
  }
};
// what differs from the version that was looked at; nothing is ever repaired by itself, it may be somebody's work
export function drift(id) {
  const at = ask(id, 'rev-parse', 'HEAD');
  if (at !== TOOLS[id].commit)
    return `is at ${at.slice(0, 9) || 'no version'}, expected ${TOOLS[id].commit.slice(0, 9)}`;
  return ask(id, 'status', '--porcelain', '--untracked-files=no') ? 'its files were changed by hand' : '';
}

// a tool outside the engine's folder would not find three.js: it gets a link to the one the engine uses
function lendThree() {
  if (STORE === ENGINE) return;
  const link = path.join(STORE, 'node_modules/three'),
    real = fs.realpathSync(packageAt('three'));
  if (fs.existsSync(link) && fs.realpathSync(link) === real) return;
  // an old link is taken away as a link, so that nothing it points to is ever touched
  if (fs.lstatSync(link, { throwIfNoEntry: false })?.isSymbolicLink()) fs.unlinkSync(link);
  if (fs.existsSync(link))
    throw new Error(`${slashes(link)} is in the way: a folder that is no link. Move it, then try again`);
  fs.mkdirSync(path.dirname(link), { recursive: true });
  fs.symlinkSync(real, link, 'junction');
}

// for pipelines: where the tool lies, or how to get it
export function need(id) {
  if (!fs.existsSync(path.join(folder(id), '.git')))
    throw new Error(
      `this job needs ${TOOLS[id].name}, about ${TOOLS[id].megabytes} MB. Get it with: agent-3d tools add ${id}`,
    );
  lendThree();
  const d = drift(id);
  if (d) console.error(`note: ${TOOLS[id].name} ${d}`);
  return folder(id);
}

export function tools([what, id] = []) {
  if (what && what !== 'add') throw new Error('tools, or: tools add <id>');
  if (!what) {
    console.log(
      'Take one only if this project needs it. "add" fetches it, "link" means: read the warning and ask the owner first.\n',
    );
    for (const [k, t] of Object.entries(TOOLS))
      console.log(
        `${k}  [${t.how}, ${t.megabytes >= 1000 ? `${t.megabytes / 1000} GB` : `${t.megabytes} MB`}, ${t.licence}]\n  for: ${t.use}\n  not for: ${t.avoid}${t.warning ? `\n  WARNING: ${t.warning}` : ''}\n  ${t.url}\n`,
      );
    return;
  }
  const t = TOOLS[id];
  if (!t) throw new Error(`no tool ${id}; there are: ${Object.keys(TOOLS).join(', ')}`);
  if (t.how === 'link') throw new Error(`${t.name} is never fetched by the engine.\nWARNING: ${t.warning}\n${t.url}`);
  const to = folder(id),
    git = (...a) => execFileSync('git', ['-C', to, ...a], { stdio: ['ignore', 'pipe', 'pipe'] });
  if (fs.existsSync(path.join(to, '.git'))) return console.log(`${slashes(to)} is there already`);
  fs.mkdirSync(to, { recursive: true });
  try {
    git('init', '-q');
    git('remote', 'add', 'origin', t.url);
    if (t.paths) git('sparse-checkout', 'set', '--no-cone', ...t.paths);
    git('fetch', '-q', '--depth', '1', '--filter=blob:none', 'origin', t.commit);
    git('checkout', '-q', t.commit);
  } catch (e) {
    fs.rmSync(to, { recursive: true, force: true });
    throw new Error(`${t.name} could not be fetched: ${e.stderr || e.message}`);
  }
  console.log(
    `${t.name} is in ${slashes(to)}${t.after ? `\nnext: ${t.after}` : ''}${t.warning ? `\nWARNING: ${t.warning}` : ''}`,
  );
}
