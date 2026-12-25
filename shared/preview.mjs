// The real Three.js viewer on a project's finished files, and one picture sheet from it.
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { createServer } from 'vite';
import { addressOf, CACHE, ENGINE, MAY_READ, program, slashes, STORE } from './steps.mjs';

export const BROWSER = program(
  process.env.CHROME,
  [
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    path.join(os.homedir(), 'AppData/Local/Google/Chrome/Application/chrome.exe'),
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  ],
  ['google-chrome', 'chromium', 'chromium-browser', 'chrome', 'msedge'],
);
const W = 960,
  H = 600;

export async function serve(root, port, page = 'viewer') {
  root = path.resolve(root); // a short path would be looked for in the page's own folder, and every model would be missing
  // every page keeps its own prepared packages: two servers at once would throw away each other's
  const server = await createServer({
    optimizeDeps: { exclude: ['three'] },
    configFile: false,
    root: path.join(ENGINE, page),
    publicDir: path.join(root, 'out'),
    cacheDir: path.join(CACHE, page.replace(/\W+/g, '_')),
    logLevel: 'silent',
    resolve: {
      alias: [
        { find: '@tools', replacement: slashes(path.join(STORE, 'tools')) },
        { find: /^agent-3d\/([\w-]+)$/, replacement: `${slashes(ENGINE)}/runtime/$1.js` },
      ],
      dedupe: ['three'],
    },
    server: { port, fs: { allow: [...MAY_READ, root] } },
  });
  await server.listen();
  return server;
}

// shots: what stands behind the ? of the viewer's address, one for each picture.
// The page sends its picture itself once the asset is drawn, so a slow computer gives a late picture and never an empty one.
export async function preview(
  root,
  out,
  shots,
  {
    columns = 2,
    tile: [w, h] = [W, H],
    window = [W, H],
    page = 'viewer',
    path: file = '',
    take = null,
    patience = 150,
  } = {},
) {
  const browser = BROWSER;
  if (!browser) throw new Error('no Chrome or Edge found for the preview');
  const server = await serve(root, 5191, page),
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'preview-'));
  const address = (i) => `${addressOf(server)}${file}?${shots[i]}&shot=${i}`;
  const pictures = [];
  let chrome, clock;
  try {
    await new Promise((resolve, reject) => {
      clock = setTimeout(
        () =>
          reject(new Error(`the viewer gave ${pictures.length} of ${shots.length} pictures in ${patience} seconds`)),
        patience * 1000,
      );
      // a page may also hand over a file it made
      if (take)
        server.middlewares.stack.unshift({
          route: '/__file',
          handle: (request, response) => {
            const parts = [];
            request
              .on('data', (d) => parts.push(d))
              .on('end', () => {
                try {
                  fs.writeFileSync(take, Buffer.concat(parts));
                } catch (e) {
                  reject(e);
                }
                response.end();
              });
          },
        });
      server.middlewares.stack.unshift({
        route: '/__shot',
        handle: (request, response) => {
          const parts = [];
          request
            .on('data', (d) => parts.push(d))
            .on('end', () => {
              const body = Buffer.concat(parts);
              if (request.headers['content-type'] !== 'image/png') {
                response.end();
                return reject(new Error(`viewer: ${body}`));
              }
              pictures.push(body);
              response.end(pictures.length < shots.length ? address(pictures.length) : '');
              if (pictures.length === shots.length) resolve();
            });
        },
      });
      chrome = spawn(
        browser,
        [
          '--headless=new',
          '--hide-scrollbars',
          `--user-data-dir=${path.join(dir, 'profile')}`,
          `--window-size=${window}`,
          address(0),
        ],
        { stdio: 'ignore' },
      );
      chrome.on('error', reject);
      chrome.on('exit', (code) => reject(new Error(`the browser for the preview stopped (${code})`)));
    });
    const tiles = await Promise.all(
      pictures.map(async (png, i) => ({
        input: await sharp(png).resize(w, h).toBuffer(),
        left: (i % columns) * w,
        top: Math.floor(i / columns) * h,
      })),
    );
    await sharp({
      create: { width: w * columns, height: h * Math.ceil(shots.length / columns), channels: 3, background: '#000' },
    })
      .composite(tiles)
      .webp({ quality: 86 })
      .toFile(out);
  } finally {
    clearTimeout(clock);
    if (chrome?.pid && chrome.exitCode === null && chrome.signalCode === null) {
      chrome.kill();
      await Promise.race([once(chrome, 'exit').catch(() => {}), new Promise((r) => setTimeout(r, 5000))]);
    }
    await server.close();
    // Windows may hold the browser's folder a little longer; that must not spoil a finished picture
    try {
      fs.rmSync(dir, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 });
    } catch {
      console.error(`note: ${dir} can be deleted later`);
    }
  }
}
