#!/usr/bin/env node
// The one way in. Run it from any project folder; the project keeps its assets in its own 3d/ folder.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { header } from './shared/skill.mjs';
import { ENGINE, failed, slashes } from './shared/steps.mjs';

const KINDS = {
  building: 'buildings',
  tree: 'trees',
  grass: 'grass',
  character: 'characters',
  animation: 'animations',
};
const HELP = `agent-3d. Run it from your project's folder:
  building <id>              make 3d/buildings/<id>.json (shape: <id>.sculta)
  tree <id>                  make 3d/trees/<id>.json
  grass <id>                 make 3d/grass/<id>.json
  character <id>             make 3d/characters/<id>.json
  animation <id>             make 3d/animations/<id>.json (needs its character)
  new building|tree|grass|character|animation <id> [from]   start a new one from an example
  sprites <character> [moves] [setting=value ...]   sheets of small pictures for 2D games: walk,run,stand or a sword move; high=64 ways=8 frames=8 palette=dusk
  new site <id> [from]                       a whole 3D website in its own folder: npm install, npm run dev
  new game <id>                              a whole small game in its own folder: loading page, title, pause, end, keys, mouse, touch
  site [template]            look at a template before you copy it
  poster <folder>            the still picture a site shows before its 3D is there; make it again after every change of the first scene
  film <address> <out.mp4> [seconds=15] [from=0] [fps=60] [size=1920x1080] [scroll=0:0,3:0,12:1] [blur=8]   a real video of a page, a game or a film scene, picture by picture
  model <file.js> [export] [sheet.webp]   a model written in code from every side: size, triangles, open edges, faces turned the wrong way
  page <folder>              makes index.html and style.css of a scroll website from <folder>/page.json: short words in, a finished page out
  monkey <address>           plays or uses it like an impatient child, laptop and phone: buttons, all keys, pause, window sizes, swipes; says what broke
  judge <address> [sheet]   all moments of a website or a game on one sheet, laptop and phone, with errors, the true cost of a picture, and freezes. A game plays itself with ?auto=1
  visit <address>            tests a website like a strict visitor: weight, speed, scrolling, phone, no motion, no 3D
  photo <address> [phone]    a picture of any web page, HTML and 3D, and the errors in it
  list                       examples to start from
  view [id]                  walk round the finished assets in the browser
  demo                       play the proof: house, trees and ronin together
  hair <head.glb> [cards]    realistic projects: hair cards from sculpted hair (needs the tool mesh-2-hair)
  faults <file.glb>          floating parts, posts that stop short, flickering surfaces, holes; at most ten
  check                      what works on this computer, and what is missing
  tools [add <id>]           outside tools: what each is for, its size and its warnings
  install                    let Claude Code use the engine in every project`;

const [command, ...rest] = process.argv.slice(2),
  project = process.cwd();
const named = (id) => {
  if (!/^[a-z0-9_]+$/.test(id ?? '')) throw new Error('an id has only a-z, 0-9 and _');
  return id;
};
const examples = (kind) =>
  fs
    .readdirSync(path.join(ENGINE, 'examples/3d', kind))
    .filter((f) => f.endsWith('.json'))
    .map((f) => f.slice(0, -5));

async function main() {
  if (KINDS[command]) return (await import(`./pipelines/${KINDS[command]}/run.mjs`)).run(project, named(rest[0]));
  if (command === 'list')
    return [
      ...Object.entries(KINDS).map(([k, dir]) => `${k}: ${examples(dir).join(', ')}`),
      `site: ${(await import('./shared/new-site.mjs')).sites().join(', ')}`,
    ].forEach((l) => console.log(l));
  if (command === 'new' && rest[0] === 'game') {
    rest[0] = 'site';
    rest[2] ??= 'game';
  }
  if (command === 'new' && rest[0] === 'site') {
    const { newSite } = await import('./shared/new-site.mjs');
    return console.log(
      JSON.stringify({
        ...newSite(project, named(rest[1]), rest[2]),
        next: `cd ${rest[1]}, npm install --ignore-scripts, npm run dev`,
      }),
    );
  }
  if (command === 'new') {
    const dir = KINDS[rest[0]];
    if (!dir) throw new Error(`new needs a kind: ${Object.keys(KINDS).join(', ')}. For example: new tree my_tree`);
    const id = named(rest[1]);
    const from = named(rest[2] ?? examples(dir)[0]),
      to = path.join(project, '3d', dir);
    if (!examples(dir).includes(from)) throw new Error(`no example ${from}; there are: ${examples(dir).join(', ')}`);
    if (fs.existsSync(path.join(to, `${id}.json`))) throw new Error(`${id} exists already`);
    fs.mkdirSync(to, { recursive: true });
    for (const end of ['.json', '.sculta']) {
      const file = path.join(ENGINE, 'examples/3d', dir, from + end);
      if (fs.existsSync(file)) {
        fs.copyFileSync(file, path.join(to, id + end));
        console.log(slashes(path.join('3d', dir, id + end)));
      }
    }
    const ignore = path.join(project, '3d/.gitignore');
    if (!fs.existsSync(ignore)) fs.writeFileSync(ignore, '.work/\n');
    return;
  }
  if (command === 'view') {
    if (!fs.existsSync(path.join(project, '3d/out')) || !fs.readdirSync(path.join(project, '3d/out')).length)
      throw new Error('nothing is made here yet. Begin with: list, then new tree my_tree');
    const { serve } = await import('./shared/preview.mjs');
    const server = await serve(path.join(project, '3d'), 5190);
    return console.log(
      `http://localhost:${server.config.server.port}/?asset=${named(rest[0] ?? fs.readdirSync(path.join(project, '3d/out'))[0])}`,
    );
  }
  if (command === 'site') {
    const { serve } = await import('./shared/preview.mjs'),
      { sites } = await import('./shared/new-site.mjs'),
      id = rest[0] ?? sites()[0];
    if (!sites().includes(id)) throw new Error(`no template ${id}; there are: ${sites().join(', ')}`);
    const server = await serve(path.join(ENGINE, 'examples/3d'), 5201, `templates/${id}`);
    return console.log(`http://localhost:${server.config.server.port}/`);
  }
  if (command === 'sprites') {
    const moves =
        rest
          .slice(1)
          .filter((a) => !a.includes('='))
          .join(',') || 'stand,walk,run',
      settings = Object.fromEntries(rest.filter((a) => a.includes('=')).map((a) => a.split('=')));
    return (await import('./pipelines/sprites/run.mjs')).run(project, named(rest[0]), moves.split(','), settings);
  }
  if (command === 'poster') {
    if (!rest[0]) throw new Error('poster needs the folder of a site. For example: poster my_shop');
    const made = await (await import('./shared/poster.mjs')).poster(path.resolve(project, rest[0]));
    process.exitCode = made.problems.length ? 1 : 0;
    return console.log(JSON.stringify(made));
  }
  if (command === 'film') {
    if (!/^https?:/.test(rest[0] ?? '') || !/\.mp4$/.test(rest[1] ?? ''))
      throw new Error(
        'film needs an address and a file. For example: film http://localhost:5173/ trailer.mp4 seconds=20 fps=60 size=1920x1080 scroll=0:0,3:0,18:1',
      );
    const settings = Object.fromEntries(
      rest.slice(2).map((r) => {
        const [k, ...v] = r.split('=');
        return [k, /^\d+(\.\d+)?$/.test(v.join('=')) ? +v.join('=') : v.join('=')];
      }),
    );
    const made = await (await import('./shared/film.mjs')).film(rest[0], path.resolve(project, rest[1]), settings);
    process.exitCode = made.problems.length ? 1 : 0;
    return console.log(JSON.stringify(made, null, 1));
  }
  if (command === 'model') {
    if (!/\.m?js$/.test(rest[0] ?? ''))
      throw new Error(
        'model needs a file with a model in it. For example: model lamp.js, or model parts.js lamp lamp.webp',
      );
    const [name = 'default', sheet = 'model.webp'] = rest[1]?.endsWith('.webp') ? [undefined, rest[1]] : rest.slice(1),
      seen = await (
        await import('./shared/model.mjs')
      ).model(path.resolve(project, rest[0]), name, path.resolve(project, sheet));
    process.exitCode = seen.problems.length ? 1 : 0;
    return console.log(JSON.stringify(seen, null, 1));
  }
  if (command === 'page') {
    console.log(JSON.stringify((await import('./shared/page.mjs')).page(rest[0] ?? ''), null, 1));
    return;
  }
  if (command === 'monkey') {
    if (!/^https?:/.test(rest[0] ?? ''))
      throw new Error('monkey needs an address. For example: monkey http://localhost:5173/');
    const seen = await (await import('./shared/monkey.mjs')).monkey(rest[0]);
    process.exitCode = seen.problems.length ? 1 : 0;
    return console.log(JSON.stringify(seen, null, 1));
  }
  if (command === 'judge') {
    if (!/^https?:/.test(rest[0] ?? ''))
      throw new Error('judge needs an address. For example: judge http://localhost:5173/ sheet.webp');
    const seen = await (
      await import('./shared/judge.mjs')
    ).judge(rest[0], path.resolve(project, rest[1] ?? 'judge.webp'));
    process.exitCode = seen.problems.length ? 1 : 0;
    return console.log(JSON.stringify(seen, null, 1));
  }
  if (command === 'visit') {
    if (!/^https?:/.test(rest[0] ?? ''))
      throw new Error('visit needs an address. For example: visit http://localhost:4173/');
    const seen = await (await import('./shared/visit.mjs')).visit(rest[0]);
    process.exitCode = seen.problems.length ? 1 : 0;
    return console.log(JSON.stringify(seen, null, 1));
  }
  if (command === 'photo') {
    if (!/^https?:/.test(rest[0] ?? ''))
      throw new Error('photo needs an address. For example: photo http://localhost:5173/ phone');
    const { openEye } = await import('./shared/photo.mjs'),
      eye = await openEye(),
      phone = rest[1] === 'phone';
    try {
      const { png, ...more } = await eye.photo(
          rest[0],
          phone ? { width: 390, height: 844, ratio: 2, phone, settle: 2500 } : { settle: 2500 },
        ),
        file = path.join(project, `photo${phone ? '-phone' : ''}.png`);
      fs.writeFileSync(file, png);
      console.log(JSON.stringify({ picture: slashes(file), ...more }));
      process.exitCode = more.errors.length ? 1 : 0;
    } finally {
      await eye.close();
    }
    return;
  }
  if (command === 'demo') {
    const { serve } = await import('./shared/preview.mjs');
    const server = await serve(path.join(ENGINE, 'examples/3d'), 5200, 'examples/demo');
    return console.log(`http://localhost:${server.config.server.port}/`);
  }
  if (command === 'hair') return (await import('./pipelines/hair/run.mjs')).run(project, rest[0], rest[1]);
  if (command === 'faults') {
    if (!/\.glb$/.test(rest[0] ?? '') || !fs.existsSync(rest[0]))
      throw new Error('faults needs a .glb file. For example: faults 3d/out/my_house/my_house.glb');
    const found = await (await import('./shared/faults.mjs')).faults(rest[0]);
    process.exitCode = found.faults.length ? 1 : 0;
    return console.log(JSON.stringify(found));
  }
  if (command === 'check') return (await import('./shared/check.mjs')).check();
  if (command === 'tools') return (await import('./shared/tools.mjs')).tools(rest);
  if (command === 'install') {
    const text = fs.readFileSync(path.join(ENGINE, 'SKILL.md'), 'utf8'),
      dir = path.join(os.homedir(), '.claude/skills/3d-engine');
    header(text);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'SKILL.md'), text.replaceAll('{ENGINE}', slashes(ENGINE)));
    return console.log(slashes(path.join(dir, 'SKILL.md')));
  }
  if (command === '--version' || command === '-v')
    return console.log(JSON.parse(fs.readFileSync(path.join(ENGINE, 'package.json'), 'utf8')).version);
  console.log(HELP);
  if (command && !['help', '--help', '-h'].includes(command)) throw new Error(`unknown command: ${command}`);
}

main().catch((e) => {
  failed(e);
  console.error(e.message);
  process.exitCode = 1;
});
