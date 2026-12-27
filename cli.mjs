#!/usr/bin/env node
// The one way in. Run it from any project folder; the project keeps its assets in its own 3d/ folder.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { header } from './shared/skill.mjs';
import { addressOf, ENGINE, failed, slashes } from './shared/steps.mjs';

const KINDS = {
  building: 'buildings',
  tree: 'trees',
  grass: 'grass',
  character: 'characters',
  animation: 'animations',
};
const HELP = `agent-3d: a 3D workshop. Run it from your project's folder.

START
  list                         examples and templates to start from
  new site <id> [template]     a 3D website in its own folder: product, machine, character, playground, game
  new game <id>                a small whole game in its own folder
  new <kind> <id> [example]    a job file for a model; kinds: tree, building, grass, character, animation
  site [template]              look at a template before you copy it 
  demo [sea|film|first-page]   play the demo world, or look at a smaller example

MAKE
  tree | building | grass | character | animation <id>      make 3d/<kind>s/<id>.json
  haven find <words>           ready-made models and skies of Poly Haven, all CC0; then haven model <name> [2k], haven sky <name> [2k]
  view [id]                    walk round the finished models in the browser
  sprites <character> [moves] [high=64 ways=8 frames=8 tilt=28 palette=dusk]      sheets for 2D games: walk,run,stand or a sword move
  page <folder>                index.html and style.css of a scroll website from <folder>/page.json
  film <address> <out.mp4> [seconds=15] [from=0] [fps=60] [size=1920x1080] [scroll=0:0,3:0,12:1] [blur=1] [music=file]      a video, picture by picture; blur=8 for soft movement
  poster <folder>              the still picture a website shows before its 3D is there
  hair <head.glb> [cards]      hair cards from sculpted hair (needs the tool mesh-2-hair)

LOOK AND TEST
  judge <address> [sheet.webp]     every moment on one sheet, laptop and phone: errors, speed, freezes, unreadable text
  monkey <address>                 plays or uses it like an impatient child and says what broke
  watch <address> [strip.webp] [seconds=16] [start=Play] [play="W@0-4 Space@5 click@6"]      plays somebody else's browser game: a strip of twelve moments, words, how it is made
  visit <address>                  weight, slow phone, scrolling, no motion, no 3D (give it the finished build)
  photo <address> [phone] [file.png]      one picture and the errors on the page
  model <file.js> [export] [sheet.webp]   a model in code from every side: size, triangles, holes, floating parts
  faults <file.glb>                floating parts, short posts, flickering surfaces, holes

SET UP
  check                        what works on this computer, and what is missing
  tools [add <id>]             outside tools: what each is for, its size, its warnings
  install                      let Claude Code use the engine in every project
  --version`;

const [command, ...rest] = process.argv.slice(2),
  project = process.cwd();
const named = (id) => {
  if (!id) throw new Error(`a name is missing. Like this:\n${helpFor(command)}`);
  if (!/^[a-z0-9_]+$/.test(id)) throw new Error(`${id}: a name has only a-z, 0-9 and _`);
  return id;
};
const examples = (kind) =>
  fs
    .readdirSync(path.join(ENGINE, 'examples/3d', kind))
    .filter((f) => f.endsWith('.json'))
    .map((f) => f.slice(0, -5));

// the lines of the help that speak of this command
const helpFor = (word) =>
  HELP.split('\n')
    .filter(
      (l) =>
        l.startsWith('  ') &&
        l
          .trim()
          .split(/ {2,}/)[0]
          .split(/[^a-z]+/)
          .includes(word),
    )
    .join('\n');

async function main() {
  if (command && rest.some((a) => a === '--help' || a === '-h')) return console.log(helpFor(command) || HELP);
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
        next: `cd ${rest[1]}, npm install, npm run dev`,
      }),
    );
  }
  if (command === 'new') {
    const dir = KINDS[rest[0]];
    if (!dir)
      throw new Error(`new needs a kind: site, game, ${Object.keys(KINDS).join(', ')}. For example: new site my_shop`);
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
    const made = fs.readdirSync(path.join(project, '3d/out')).filter((f) => /^[a-z0-9_]+$/.test(f)),
      id = named(rest[0] ?? made[0]),
      { serve } = await import('./shared/preview.mjs'),
      server = await serve(path.join(project, '3d'), 5190);
    return console.log(`${addressOf(server)}?asset=${id}`);
  }
  if (command === 'site') {
    const { serve } = await import('./shared/preview.mjs'),
      { sites } = await import('./shared/new-site.mjs'),
      id = rest[0] ?? 'product';
    if (!sites().includes(id)) throw new Error(`no template ${id}; there are: ${sites().join(', ')}`);
    const server = await serve(path.join(ENGINE, 'examples/3d'), 5201, `templates/${id}`);
    return console.log(addressOf(server));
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
  if (command === 'watch') {
    if (!/^https?:/.test(rest[0] ?? ''))
      throw new Error('watch needs an address. For example: watch https://example.com/game/ strip.webp seconds=20');
    const strip = rest.slice(1).find((r) => !r.includes('=')) ?? 'watch.webp',
      told = Object.fromEntries(
        rest
          .slice(1)
          .flatMap((r) => (r.includes('=') ? [[r.slice(0, r.indexOf('=')), r.slice(r.indexOf('=') + 1)]] : [])),
      ),
      { seconds, ...more } = told,
      wrong = Object.keys(told).find((k) => !['seconds', 'start', 'play'].includes(k));
    if (wrong) throw new Error(`watch does not know ${wrong}; it knows seconds, start and play`);
    return console.log(
      JSON.stringify(
        await (
          await import('./shared/watch.mjs')
        ).watch(rest[0], path.resolve(project, strip), { ...more, ...(seconds && { seconds: +seconds }) }),
        null,
        1,
      ),
    );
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
        file = path.resolve(project, rest.find((a) => a.endsWith('.png')) ?? `photo${phone ? '-phone' : ''}.png`);
      fs.writeFileSync(file, png);
      console.log(JSON.stringify({ picture: slashes(file), ...more }));
      process.exitCode = more.errors.length ? 1 : 0;
    } finally {
      await eye.close();
    }
    return;
  }
  if (command === 'demo') {
    const { serve } = await import('./shared/preview.mjs'),
      id = rest[0] ?? 'demo',
      all = ['demo', 'sea', 'film', 'first-page'];
    if (!all.includes(id)) throw new Error(`no example ${id}; there are: ${all.join(', ')}`);
    const server = await serve(path.join(ENGINE, 'examples/3d'), 5200, `examples/${id}`);
    return console.log(addressOf(server));
  }
  if (command === 'hair') return (await import('./pipelines/hair/run.mjs')).run(project, rest[0], rest[1]);
  if (command === 'faults') {
    if (!/\.glb$/.test(rest[0] ?? '') || !fs.existsSync(rest[0]))
      throw new Error('faults needs a .glb file. For example: faults 3d/out/my_house/my_house.glb');
    const found = await (await import('./shared/faults.mjs')).faults(rest[0]);
    process.exitCode = found.faults.length ? 1 : 0;
    return console.log(JSON.stringify(found));
  }
  if (command === 'haven') {
    const got = await (await import('./shared/haven.mjs')).haven(project, rest);
    if (Array.isArray(got)) return console.log(got.join('\n') || 'nothing found; try one simpler word');
    process.exitCode = got.problems.length ? 1 : 0;
    return console.log(JSON.stringify(got));
  }
  if (command === 'check') return (await import('./shared/check.mjs')).check();
  if (command === 'tools') return (await import('./shared/tools.mjs')).tools(rest);
  if (command === 'install') {
    const text = fs.readFileSync(path.join(ENGINE, 'SKILL.md'), 'utf8'),
      dir = path.join(os.homedir(), '.claude/skills/3d-engine');
    header(text);
    if (/[\\/]_npx[\\/]/.test(ENGINE))
      throw new Error(
        'npx keeps the engine only for a while. First: npm install --global --allow-git=root github:Shiv-007i/3D-Engine',
      );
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
