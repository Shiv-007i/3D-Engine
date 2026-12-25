// node cli.mjs check : what of the engine works on this computer. Changes nothing.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { BROWSER } from './preview.mjs';
import { BLENDER, ENGINE, nodeFits, packageDir } from './steps.mjs';
import { drift, folder, TOOLS } from './tools.mjs';

const under = (dir, name, deep = 4) => {
  if (deep < 0 || !fs.existsSync(dir)) return false;
  try {
    return fs
      .readdirSync(dir, { withFileTypes: true })
      .some((e) => e.isDirectory() && (e.name === name || under(path.join(dir, e.name), name, deep - 1)));
  } catch {
    return false; // a folder we may not read
  }
};
const version = (file, ...a) => {
  try {
    return execFileSync(file, a, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 20000 })
      .split('\n')[0]
      .trim();
  } catch {
    return null;
  }
};

export function check() {
  const node = nodeFits(process.versions.node),
    packages = ['three', 'vite', 'sharp', 'sculta-3d'].every(packageDir),
    browser = BROWSER,
    blender = version(BLENDER, '--version'),
    git = version('git', '--version');
  const config =
      {
        win32: path.join(process.env.APPDATA ?? '', 'Blender Foundation/Blender'),
        darwin: path.join(os.homedir(), 'Library/Application Support/Blender'),
      }[process.platform] ?? path.join(os.homedir(), '.config/blender'),
    mpfb = under(config, 'mpfb');
  const say = (ok, what, help) =>
    console.log(`${ok ? 'ok     ' : 'missing'}  ${what}${ok ? '' : `\n         ${help}`}`);
  say(node, `Node.js ${process.versions.node}`, 'install Node.js 22.12 or newer from https://nodejs.org');
  say(packages, 'packages', `install the engine again; in a clone, run in ${ENGINE}: npm ci --ignore-scripts`);
  say(browser, 'Chrome or Edge, for the preview pictures', 'install one of them, or set CHROME to its path');
  say(
    blender,
    `Blender${blender ? ` (${blender})` : ', for buildings and characters'}`,
    'install Blender 5.1 from https://www.blender.org, or set BLENDER to its path',
  );
  if (blender && !/ 5\.1/.test(blender))
    console.log('         the pipelines were only tried with Blender 5.1; another version may give other results');
  say(mpfb, 'MPFB add-on, for characters', 'blender --online-mode --command extension install -s -e mpfb');
  say(git, 'git, for outside tools', 'install it from https://git-scm.com');
  console.log(
    `\nworks now: ${[node && packages && 'demo, view, runtime', node && packages && browser && 'trees, animations', blender && packages && 'buildings', blender && mpfb && packages && 'characters', packages && fs.existsSync(folder('procthreetree')) && 'grass and outside plants'].filter(Boolean).join('; ') || 'nothing yet'}`,
  );
  const got = Object.keys(TOOLS).filter((t) => fs.existsSync(path.join(folder(t), '.git')));
  for (const t of got) {
    const d = drift(t);
    if (d) console.log(`changed  ${t}: ${d}`);
  }
  console.log(
    `outside tools here: ${got.join(', ') || 'none, and none is needed for the demo'}. All of them, with sizes and warnings: agent-3d tools`,
  );
}
