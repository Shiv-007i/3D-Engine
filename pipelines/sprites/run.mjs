// A 3D character as sprite sheets for 2D games. GUIDE.md beside this file.
import fs from 'node:fs';
import path from 'node:path';
import { PALETTES } from '../../runtime/look.js';
import { MOVES } from '../../runtime/swordplay.js';
import { openEye } from '../../shared/photo.mjs';
import { serve } from '../../shared/preview.mjs';
import { addressOf, ENGINE, slashes } from '../../shared/steps.mjs';

const GIVEN = { high: 64, wide: 0, ways: 8, frames: 8, tilt: 28, metres: 0, palette: '' };

export async function run(project, id, moves, given = {}) {
  const o = { ...GIVEN };
  for (const [k, v] of Object.entries(given)) {
    if (!(k in GIVEN)) throw new Error(`sprites: ${k} is not known; there are ${Object.keys(GIVEN).join(', ')}`);
    o[k] = k === 'palette' ? v : +v;
    if (k !== 'palette' && !(o[k] >= 0)) throw new Error(`sprites: ${k} must be a number, found ${v}`);
  }
  if (o.high < 16 || o.high > 256 || o.ways < 1 || o.ways > 16 || o.frames < 1 || o.frames > 32)
    throw new Error('sprites: high 16 to 256, ways 1 to 16, frames 1 to 32');
  if (o.palette && !PALETTES[o.palette] && !/^#[0-9a-f]{6}(,#[0-9a-f]{6})+$/i.test(o.palette))
    throw new Error(`sprites: palette is ${Object.keys(PALETTES).join(', ')}, or colours such as #101018,#e0c080`);
  const free = ['stand', 'walk', 'run'];
  for (const m of moves)
    if (!free.includes(m) && !Number.isFinite(MOVES[m]?.end))
      throw new Error(
        `sprites: no move ${m}; there are ${[...free, ...Object.keys(MOVES).filter((k) => Number.isFinite(MOVES[k].end))].join(', ')}`,
      );
  let root = path.join(project, '3d');
  if (!fs.existsSync(path.join(root, 'out', id, `${id}.glb`))) {
    root = path.join(ENGINE, 'examples/3d');
    if (!fs.existsSync(path.join(root, 'out', id, `${id}.glb`)))
      throw new Error(`${id} is not made yet: character ${id}`);
  }
  const to = path.join(project, '3d/out', id, 'sprites'),
    start = Date.now(),
    files = [],
    problems = [];
  fs.mkdirSync(to, { recursive: true });
  const eye = await openEye();
  let server;
  try {
    server = await serve(root, 5193);
    await Promise.all(
      moves.map(async (act) => {
        // a cut needs room for the blade; a walk does not
        const cut = !free.includes(act),
          metres = o.metres || (cut ? 3.1 : 2.35),
          high = Math.round((o.high * metres) / 2.35),
          wide = o.wide || Math.ceil((high * (cut ? 1.25 : 0.8)) / 2) * 2,
          n = act === 'stand' ? Math.min(4, o.frames) : o.frames;
        const query = new URLSearchParams({
          asset: id,
          act,
          high,
          wide,
          ways: o.ways,
          frames: n,
          tilt: o.tilt,
          metres,
          palette: o.palette,
        });
        const {
          value: [sheets, seconds, failed],
          errors,
        } = await eye.photo(`${addressOf(server)}sprites.html?${query}`, {
          ready: 'window.sheets||window.failed',
          ask: '[window.sheets,window.seconds,window.failed]',
          patience: 90,
        });
        if (failed || !sheets) return problems.push(`${act}: ${failed ?? errors[0]}`);
        const base = path.join(to, act);
        sheets.forEach((s, i) => {
          const f = `${base}${i ? '.normal' : ''}.png`;
          fs.writeFileSync(f, Buffer.from(s.split(',')[1], 'base64'));
          files.push(f);
        });
        // the shape that Phaser, PixiJS and Aseprite read
        const time = Math.round((seconds / n) * 1000),
          frames = {};
        for (let w = 0; w < o.ways; w++)
          for (let f = 0; f < n; f++)
            frames[`${act}_${w}_${f}`] = { frame: { x: f * wide, y: w * high, w: wide, h: high }, duration: time };
        fs.writeFileSync(
          `${base}.json`,
          JSON.stringify(
            {
              frames,
              meta: {
                image: `${act}.png`,
                normal: `${act}.normal.png`,
                size: { w: wide * n, h: high * o.ways },
                ways: o.ways,
                loop: !cut,
                foot: {
                  x: 0.5,
                  y: +(0.5 + ((metres * 0.5 - 0.06) * Math.cos((o.tilt * Math.PI) / 180)) / metres).toFixed(3),
                },
                metres,
              },
            },
            null,
            1,
          ),
        );
        files.push(`${base}.json`);
      }),
    );
  } finally {
    await eye.close();
    await server?.close();
  }
  console.log(
    JSON.stringify({
      asset: id,
      kind: 'sprites',
      status: problems.length ? 'failed' : 'ok',
      files: files.sort().map((f) => slashes(path.relative(project, f))),
      problems,
      seconds: +((Date.now() - start) / 1000).toFixed(1),
    }),
  );
  process.exitCode = problems.length ? 1 : 0;
}
