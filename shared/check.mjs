// node cli.mjs check : what of the engine works on this computer. Changes nothing.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { BROWSERS } from './preview.mjs';
import { BLENDER, ENGINE } from './steps.mjs';
import { folder, TOOLS } from './tools.mjs';

const under = (dir, name, deep = 4) => { if (deep < 0 || !fs.existsSync(dir)) return false; return fs.readdirSync(dir, { withFileTypes: true }).some((e) => e.isDirectory() && (e.name === name || under(path.join(dir, e.name), name, deep - 1))); };
const version = (file, ...a) => { try { return execFileSync(file, a, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 20000 }).split('\n')[0].trim(); } catch { return null; } };

export function check() {
  const major = +process.versions.node.split('.')[0], packages = fs.existsSync(path.join(ENGINE, 'node_modules/three')) && fs.existsSync(path.join(ENGINE, 'node_modules/sculta-3d')), browser = BROWSERS.find((b) => b && fs.existsSync(b)), blender = version(BLENDER, '--version'), git = version('git', '--version');
  const config = { win32: path.join(process.env.APPDATA ?? '', 'Blender Foundation/Blender'), darwin: path.join(os.homedir(), 'Library/Application Support/Blender') }[process.platform] ?? path.join(os.homedir(), '.config/blender'), mpfb = under(config, 'mpfb');
  const say = (ok, what, help) => console.log(`${ok ? 'ok     ' : 'missing'}  ${what}${ok ? '' : `\n         ${help}`}`);
  say(major >= 22, `Node.js ${process.versions.node}`, 'install Node.js 22 or newer from https://nodejs.org');
  say(packages, 'packages', `in ${ENGINE} run: npm ci --ignore-scripts`);
  say(browser, 'Chrome or Edge, for the preview pictures', 'install one of them, or set CHROME to its path');
  say(blender, `Blender${blender ? ` (${blender})` : ', for buildings and characters'}`, 'install Blender 5.1 from https://www.blender.org, or set BLENDER to its path');
  say(mpfb, 'MPFB add-on, for characters', 'blender --online-mode --command extension install -s -e mpfb');
  say(git, 'git, for outside tools', 'install it from https://git-scm.com');
  console.log(`\nworks now: ${[major >= 22 && packages && 'demo, view, runtime', major >= 22 && packages && browser && 'trees, animations', blender && packages && 'buildings', blender && mpfb && packages && 'characters', packages && fs.existsSync(folder('procthreetree')) && 'grass and outside plants'].filter(Boolean).join('; ') || 'nothing yet'}`);
  const got = Object.keys(TOOLS).filter((t) => fs.existsSync(path.join(folder(t), '.git'))); console.log(`outside tools here: ${got.join(', ') || 'none, and none is needed for the demo'}. All of them, with sizes and warnings: node cli.mjs tools`);
}
