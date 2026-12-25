// node pipelines/faces/build.mjs : bundles Humanoit's anime head (MIT) into runtime/vendor/anime-face.js, so that nobody needs the tool to use the face.
import fs from 'node:fs';
import path from 'node:path';
import { build } from 'vite';
import { ENGINE } from '../../shared/steps.mjs';
import { need, TOOLS } from '../../shared/tools.mjs';

const from = need('humanoit'),
  entry = path.join(from, 'engine-entry.js'),
  out = path.join(ENGINE, 'runtime/vendor');
fs.writeFileSync(
  entry,
  "export { createAnimeRig } from './src/portrait/anime.js';\nexport { animeHair } from './src/portrait/anime-hair.js';\n",
);
// whatever reads character archives (Epic's MetaHuman data) stays out: the anime head does not use it
const without = {
  name: 'without-archives',
  enforce: 'pre',
  resolveId: (id) => (/(^|\/)(archive|package-reader)\.js$|\/epic\//.test(id) ? '\0none' : null),
  load: (id) => (id === '\0none' ? 'export const HEAD=0;' : null),
};
await build({
  configFile: false,
  plugins: [without],
  root: from,
  logLevel: 'error',
  build: {
    outDir: out,
    emptyOutDir: false,
    minify: false,
    copyPublicDir: false,
    lib: { entry, formats: ['es'], fileName: () => 'anime-face.js' },
    rolldownOptions: { external: [/^three/] },
  },
});
const file = path.join(out, 'anime-face.js');
fs.writeFileSync(
  file,
  `/*! Anime head and hair from Humanoit, ${TOOLS.humanoit.url} at ${TOOLS.humanoit.commit.slice(0, 7)}\n${fs.readFileSync(path.join(from, 'LICENSE'), 'utf8')}*/\n${fs.readFileSync(file, 'utf8')}`,
);
console.log(`${(fs.statSync(file).size / 1000).toFixed(0)} kB`);
