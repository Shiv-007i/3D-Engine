// new site <id> [from]: copies an example site into the project, with the engine files and models it needs. It stands on its own then: npm install, npm run dev, npm run build.
import fs from 'node:fs';
import path from 'node:path';
import { ENGINE, slashes } from './steps.mjs';

export const sites = () =>
  fs
    .readdirSync(path.join(ENGINE, 'templates'), { withFileTypes: true })
    .filter((d) => d.isDirectory() && fs.existsSync(path.join(ENGINE, 'templates', d.name, 'site.json')))
    .map((d) => d.name);

export function newSite(project, id, from = 'product') {
  if (!sites().includes(from)) throw new Error(`no template ${from}; there are: ${sites().join(', ')}`);
  const source = path.join(ENGINE, 'templates', from),
    to = path.join(project, id);
  if (fs.existsSync(to)) throw new Error(`${slashes(to)} exists already`);
  const { assets, packages = [] } = JSON.parse(fs.readFileSync(path.join(source, 'site.json'), 'utf8'));
  fs.cpSync(source, to, { recursive: true });
  fs.rmSync(path.join(to, 'site.json'));
  const how = path.join(to, 'HOW.md'); // a template may explain itself; the others share one page
  if (!fs.existsSync(how)) fs.copyFileSync(path.join(ENGINE, 'templates/HOW.md'), how);
  fs.renameSync(how, path.join(to, 'README.md'));
  const wanted = [],
    taken = new Set();
  for (const f of fs.readdirSync(to).filter((n) => n.endsWith('.js'))) {
    const file = path.join(to, f),
      text = fs.readFileSync(file, 'utf8');
    wanted.push(...[...text.matchAll(/'\.\.\/\.\.\/runtime\/([\w-]+\.js)'/g)].map((m) => m[1]));
    fs.writeFileSync(file, text.replaceAll("'../../runtime/", "'./engine/"));
  }
  fs.mkdirSync(path.join(to, 'engine'));
  fs.copyFileSync(path.join(ENGINE, 'runtime/LICENSE'), path.join(to, 'engine/LICENSE'));
  while (wanted.length) {
    const f = wanted.pop();
    if (taken.has(f)) continue;
    taken.add(f);
    const code = fs.readFileSync(path.join(ENGINE, 'runtime', f), 'utf8');
    fs.writeFileSync(path.join(to, 'engine', f), code);
    for (const m of code.matchAll(/from '\.\/([\w-]+\.js)'/g)) wanted.push(m[1]);
    // programs that an engine file loads beside itself, with their licences
    for (const m of code.matchAll(/new URL\('\.\/(vendor\/[\w-]+)\/[\w.-]+'/g))
      fs.cpSync(path.join(ENGINE, 'runtime', m[1]), path.join(to, 'engine', m[1]), { recursive: true });
  }
  for (const a of assets) {
    fs.mkdirSync(path.join(to, 'public', a), { recursive: true });
    fs.copyFileSync(path.join(ENGINE, 'examples/3d/out', a, `${a}.glb`), path.join(to, 'public', a, `${a}.glb`));
  }
  const own = JSON.parse(fs.readFileSync(path.join(ENGINE, 'package.json'), 'utf8'));
  fs.writeFileSync(
    path.join(to, 'package.json'),
    `${JSON.stringify({ name: id.replaceAll('_', '-'), private: true, type: 'module', scripts: { dev: 'vite', build: 'vite build', preview: 'vite preview' }, dependencies: { three: own.devDependencies.three, ...Object.fromEntries(packages.map((p) => [p, own.dependencies[p]])) }, devDependencies: { vite: own.dependencies.vite } }, null, 2)}\n`,
  );
  fs.writeFileSync(
    path.join(to, 'vite.config.js'),
    "// base: './' lets the finished page lie in any folder of any web server; three is never bundled ahead, or it may be loaded twice\nexport default { base: './', optimizeDeps: { exclude: ['three'] }, build: { target: 'es2022', chunkSizeWarningLimit: 900 } };\n",
  );
  fs.writeFileSync(path.join(to, '.gitignore'), 'node_modules/\ndist/\n');
  return { site: slashes(to), engine: [...taken].sort(), assets };
}
