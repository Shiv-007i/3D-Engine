// npm run docs      writes docs/runtime.md from the first lines of every file in runtime/, so that it cannot grow old. A test compares the two.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { ENGINE } from './steps.mjs';

const GROUPS = {
  'Websites and the stage': 'stage studio curtain configure timeline warm merge look sunbeams mirror baked',
  'Worlds and weather': 'ocean layers town traffic rooms forest grass wind drift petals parts',
  'Things and materials': 'cup can glass flowers paper popup letters cut paint fabric cloud reef life',
  'Physics and breaking': 'play physics solid shatter paths',
  Games: 'game walk sound sight drive slope',
  'Characters and fighting': 'skeleton motion combos moves steps cloth face anime slash swordplay hair portrait',
};

// the comment at the top of a file: its first sentences say what it is for
export function head(name) {
  const lines = fs.readFileSync(path.join(ENGINE, 'runtime', `${name}.js`), 'utf8').split(/\r?\n/);
  const end = lines.findIndex((l) => !l.startsWith('//'));
  const text = lines.slice(0, end).map((l) => l.replace(/^\/\/ ?/, ''));
  const code = lines.join('\n');
  const names = [...code.matchAll(/^export (?:async )?(?:function|class|const|let) ([\w$]+)/gm)].map((m) => m[1]);
  for (const [, list] of code.matchAll(/^export \{([^}]+)\}/gm))
    names.push(
      ...list
        .split(',')
        .map((n) => n.trim().split(/ as /).pop())
        .filter(Boolean),
    );
  return {
    first: text[0] ?? '',
    names: [...new Set(names)],
    packages: [...new Set([...code.matchAll(/from '([^.'][^']*)'/g)].map((m) => m[1]))].filter(
      (p) => !/^three(\/|$)/.test(p),
    ),
  };
}

export const all = () =>
  fs
    .readdirSync(path.join(ENGINE, 'runtime'))
    .filter((f) => f.endsWith('.js') && f !== 'index.js')
    .map((f) => f.slice(0, -3))
    .sort();

const main = (names) => {
  const maker = (n) => /^(create|load)[A-Z]/.test(n) || /^[A-Z][a-z]/.test(n),
    sorted = [...names.filter(maker), ...names.filter((n) => !maker(n))];
  return `${sorted
    .slice(0, 6)
    .map((x) => `\`${x}\``)
    .join(', ')}${names.length > 6 ? ` and ${names.length - 6} more` : ''}`;
};

export function reference() {
  const rest = new Set(all()),
    out = [];
  const table = (title, names) => {
    out.push(`\n## ${title}\n\n| Import | What it does | Main exports |\n|---|---|---|`);
    for (const n of names) {
      rest.delete(n);
      const h = head(n),
        needs = h.packages.length ? ` Uses ${h.packages.map((p) => `\`${p}\``).join(', ')}.` : '';
      out.push(
        // what makes something comes first, helpers after it
        `| [\`agent-3d/${n}\`](../runtime/${n}.js) | ${h.first.replaceAll('|', '\\|')}${needs} | ${main(h.names)} |`,
      );
    }
  };
  for (const [title, names] of Object.entries(GROUPS))
    table(
      title,
      names.split(' ').filter((n) => rest.has(n)),
    );
  if (rest.size) table('More', [...rest]);
  return `# Runtime reference\n\nEvery building block, one line each. **The first lines of each file are its manual:** what to call, all settings, an example. Open the file before you use it; nothing else needs to be read.\n\n\`\`\`js\nimport { createStage, createStudio } from 'agent-3d'; // the common parts\nimport { createOcean } from 'agent-3d/ocean'; // any part by its name\n\`\`\`\n\nIn all of them \`dt\` is the time since the last picture and \`time\` the time since the start, both in seconds. Lengths are metres, y is up.\n\nMade by \`npm run docs\`; do not edit by hand.\n${out.join('\n')}\n`;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href)
  fs.writeFileSync(path.join(ENGINE, 'docs/runtime.md'), reference());
