#!/usr/bin/env node
// The one way in. Run it from any project folder; the project keeps its assets in its own 3d/ folder.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { header } from './shared/skill.mjs';
import { ENGINE, failed, slashes } from './shared/steps.mjs';

const KINDS = { building: 'buildings', tree: 'trees', grass: 'grass', character: 'characters', animation: 'animations' };
const HELP = `3d engine. Run from the project's folder:
  building <id>              make 3d/buildings/<id>.json (shape: <id>.sculta)
  tree <id>                  make 3d/trees/<id>.json
  grass <id>                 make 3d/grass/<id>.json
  character <id>             make 3d/characters/<id>.json
  animation <id>             make 3d/animations/<id>.json (needs its character)
  new building|tree|grass|character|animation <id> [from]   start a new one from an example
  list                       examples to start from
  view [id]                  walk round the finished assets in the browser
  demo                       play the proof: house, trees and ronin together
  hair <head.glb> [cards]    realistic projects: hair cards from sculpted hair (needs the tool mesh-2-hair)
  faults <file.glb>          floating parts, posts that stop short, flickering surfaces, holes; at most ten
  check                      what works on this computer, and what is missing
  tools [add <id>]           outside tools: what each is for, its size and its warnings
  install                    let Claude Code use the engine in every project`;

const [command, ...rest] = process.argv.slice(2), project = process.cwd();
const named = (id) => { if (!/^[a-z0-9_]+$/.test(id ?? '')) throw new Error('an id has only a-z, 0-9 and _'); return id; };
const examples = (kind) => fs.readdirSync(path.join(ENGINE, '3d', kind)).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5));

async function main() {
  if (KINDS[command]) return (await import(`./pipelines/${KINDS[command]}/run.mjs`)).run(project, named(rest[0]));
  if (command === 'list') return Object.entries(KINDS).forEach(([k, dir]) => console.log(`${k}: ${examples(dir).join(', ')}`));
  if (command === 'new') {
    const dir = KINDS[rest[0]];
    if (!dir) throw new Error(`new needs a kind: ${Object.keys(KINDS).join(', ')}. For example: new tree my_tree`);
    const id = named(rest[1]);
    const from = named(rest[2] ?? examples(dir)[0]), to = path.join(project, '3d', dir);
    if (!examples(dir).includes(from)) throw new Error(`no example ${from}; there are: ${examples(dir).join(', ')}`);
    if (fs.existsSync(path.join(to, `${id}.json`))) throw new Error(`${id} exists already`);
    fs.mkdirSync(to, { recursive: true });
    for (const end of ['.json', '.sculta']) {
      const file = path.join(ENGINE, '3d', dir, from + end);
      if (fs.existsSync(file)) { fs.copyFileSync(file, path.join(to, id + end)); console.log(slashes(path.join('3d', dir, id + end))); }
    }
    const ignore = path.join(project, '3d/.gitignore');
    if (!fs.existsSync(ignore)) fs.writeFileSync(ignore, '.work/\n');
    return;
  }
  if (command === 'view') {
    if (!fs.existsSync(path.join(project, '3d/out')) || !fs.readdirSync(path.join(project, '3d/out')).length) throw new Error('nothing is made here yet. Begin with: list, then new tree my_tree');
    const { serve } = await import('./shared/preview.mjs');
    const server = await serve(path.join(project, '3d'), 5190);
    return console.log(`http://localhost:${server.config.server.port}/?asset=${named(rest[0] ?? fs.readdirSync(path.join(project, '3d/out'))[0])}`);
  }
  if (command === 'demo') {
    const { serve } = await import('./shared/preview.mjs');
    const server = await serve(path.join(ENGINE, '3d'), 5200, 'demo');
    return console.log(`http://localhost:${server.config.server.port}/`);
  }
  if (command === 'hair') return (await import('./pipelines/hair/run.mjs')).run(project, rest[0], rest[1]);
  if (command === 'faults') {
    if (!/\.glb$/.test(rest[0] ?? '') || !fs.existsSync(rest[0])) throw new Error('faults needs a .glb file. For example: faults 3d/out/my_house/my_house.glb');
    const found = await (await import('./shared/faults.mjs')).faults(rest[0]);
    process.exitCode = found.faults.length ? 1 : 0;
    return console.log(JSON.stringify(found));
  }
  if (command === 'check') return (await import('./shared/check.mjs')).check();
  if (command === 'tools') return (await import('./shared/tools.mjs')).tools(rest);
  if (command === 'install') {
    const text = fs.readFileSync(path.join(ENGINE, 'SKILL.md'), 'utf8'), dir = path.join(os.homedir(), '.claude/skills/3d-engine');
    header(text);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'SKILL.md'), text.replaceAll('{ENGINE}', slashes(ENGINE)));
    return console.log(slashes(path.join(dir, 'SKILL.md')));
  }
  console.log(HELP);
}

main().catch((e) => { failed(e); console.error(e.message); process.exitCode = 1; });
