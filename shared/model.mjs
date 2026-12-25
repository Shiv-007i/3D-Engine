// node cli.mjs model <file.js> [export] [sheet.webp]      a model written in code, seen from every side on one sheet, with its true size and what is wrong with it
// The file gives a function that returns a three.js object or a geometry:  export default () => new THREE.Mesh(...)   It may import 'three' and files of runtime/
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { createServer } from 'vite';
import { openEye } from './photo.mjs';
import { ENGINE, MAY_READ, packageDir, slashes } from './steps.mjs';

export async function model(file, name = 'default', sheet = 'model.webp') {
  if (!fs.existsSync(file)) throw new Error(`${slashes(file)} does not exist`);
  const real = fs.realpathSync.native(path.resolve(file)),
    up = (d) => (fs.existsSync(path.join(d, 'node_modules')) || path.dirname(d) === d ? d : up(path.dirname(d)));
  const server = await createServer({
      optimizeDeps: { exclude: ['three'] },
      configFile: false,
      root: ENGINE,
      cacheDir: path.join(os.tmpdir(), `engine-model-${process.pid}`),
      logLevel: 'silent',
      resolve: {
        alias: [
          { find: /^three\/addons\//, replacement: `${slashes(packageDir('three'))}/examples/jsm/` },
          { find: /^three$/, replacement: `${slashes(packageDir('three'))}/build/three.module.js` },
        ],
        dedupe: ['three'],
      },
      server: {
        port: 0,
        hmr: false,
        watch: null,
        fs: { allow: [...MAY_READ, up(path.dirname(real)), path.dirname(real)] },
      },
    }),
    eye = await openEye();
  try {
    await server.listen();
    const r = await eye.photo(
        `http://localhost:${server.httpServer.address().port}/viewer/model.html?file=${encodeURIComponent(`/@fs/${slashes(real).replace(/^\//, '')}`)}&name=${name}`,
        {
          width: 2080,
          height: 880,
          ready: 'window.done||window.failed',
          patience: 60,
          settle: 100,
          ask: 'window.done',
        },
      ),
      v = r.value ?? {},
      problems = [...r.errors];
    if (r.value) {
      if (v.broken_numbers) problems.push('some points are not numbers (NaN)');
      if (v.parts > 60)
        problems.push(`${v.parts} parts are ${v.parts} draw calls: join them with still() from merge.js`);
      if (v.triangles > 150000)
        problems.push(`${v.triangles} triangles for one thing: under 50000 is enough for almost everything`);
      if (Math.abs(v.lowest) > Math.max(...v.size) * 0.02)
        problems.push(`the lowest point is at y = ${v.lowest}: a thing that stands should stand on 0`);
    }
    await sharp(r.png).webp({ quality: 88 }).toFile(sheet);
    return {
      model: slashes(real),
      ...v,
      sheet: path.resolve(sheet),
      status: problems.length ? 'needs_work' : 'ok',
      problems,
    };
  } finally {
    await eye.close();
    await server.close();
  }
}
