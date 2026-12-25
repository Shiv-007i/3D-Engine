// node cli.mjs poster <folder>     the first picture of a site as a still image, laptop and phone: it is there before the 3D is, and stays if there is none
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { createServer } from 'vite';
import { openEye } from './photo.mjs';
import { CACHE, ENGINE, MAY_READ } from './steps.mjs';

export async function poster(folder) {
  const dir = path.resolve(folder),
    inside = dir.startsWith(path.join(ENGINE, 'templates')),
    page = path.join(dir, 'index.html');
  if (!fs.existsSync(page)) throw new Error(`poster: no index.html in ${folder}`);
  if (!inside && !fs.existsSync(path.join(dir, 'node_modules')))
    throw new Error(`poster: run npm install in ${folder} first`);
  const server = await createServer({
    optimizeDeps: { exclude: ['three'] },
    configFile: false,
    root: dir,
    publicDir: inside ? path.join(ENGINE, 'examples/3d/out') : path.join(dir, 'public'),
    cacheDir: path.join(inside ? CACHE : path.join(dir, 'node_modules/.vite'), 'poster'),
    logLevel: 'silent',
    server: { port: 5241, fs: { allow: inside ? MAY_READ : [dir] } },
  });
  await server.listen();
  const eye = await openEye(),
    files = [],
    problems = [];
  try {
    for (const [name, width, height] of [
      ['poster', 1600, 1000],
      ['poster-tall', 780, 1688],
    ]) {
      const phone = height > width,
        r = await eye.photo(`http://localhost:${server.config.server.port}/?still=0`, {
          width: phone ? width / 2 : width,
          height: phone ? height / 2 : height,
          ratio: phone ? 2 : 1,
          phone,
          ready: 'document.documentElement.classList.contains("done")',
          then: 'document.querySelectorAll("header,main,footer").forEach(e=>e.style.visibility="hidden")',
          settle: 900,
        });
      if (r.errors.length) {
        problems.push(`${name}: ${r.errors[0]}`);
        continue;
      }
      const file = path.join(dir, `${name}.webp`);
      await sharp(r.png).webp({ quality: 80 }).toFile(file);
      files.push(`${name}.webp ${Math.round(fs.statSync(file).size / 1000)} KB`);
    }
  } finally {
    await eye.close();
    await server.close();
  }
  return { status: problems.length ? 'failed' : 'ok', files, problems };
}
