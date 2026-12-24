// The real Three.js viewer on a project's finished files, and one picture sheet from it.
import { execFile } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import sharp from 'sharp';
import { createServer } from 'vite';
import { ENGINE } from './steps.mjs';

const BROWSERS = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'];
const W = 960, H = 600;

export async function serve(root, port) {
  const server = await createServer({ configFile: false, root: path.join(ENGINE, 'viewer'), publicDir: path.join(root, 'out'), cacheDir: path.join(ENGINE, 'node_modules/.vite'), logLevel: 'silent', server: { port, fs: { allow: [ENGINE, root] } } });
  await server.listen();
  return server;
}

// shots: what stands behind the ? of the viewer's address, one for each picture
export async function preview(root, out, shots) {
  const browser = BROWSERS.find((b) => fs.existsSync(b));
  if (!browser) throw new Error('no Chrome or Edge found for the preview');
  const server = await serve(root, 5191);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'preview-'));
  try {
    const tiles = [];
    for (const [i, shot] of shots.entries()) {
      const file = path.join(dir, `${i}.png`);
      await promisify(execFile)(browser, ['--headless=new', '--hide-scrollbars', '--use-angle=default', `--user-data-dir=${path.join(dir, 'profile')}`,
        `--window-size=${W},${H}`, '--virtual-time-budget=9000', `--screenshot=${file}`, `http://localhost:${server.config.server.port}/?${shot}`], { timeout: 60000 });
      tiles.push({ input: await sharp(file).resize(W, H).toBuffer(), left: (i % 2) * W, top: Math.floor(i / 2) * H });
    }
    await sharp({ create: { width: W * 2, height: H * Math.ceil(shots.length / 2), channels: 3, background: '#000' } }).composite(tiles).webp({ quality: 86 }).toFile(out);
  } finally {
    await server.close();
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
}
