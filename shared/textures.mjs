// Makes painted textures: scans from Poly Haven (CC0), smoothed like brush work and pulled to the wanted colours.
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { SCANS } from './steps.mjs';

const SOURCE = path.join(SCANS, 'source');
const SIZE = 1024;

async function scan(name, map) {
  const file = path.join(SOURCE, `${name}_${map}.jpg`);
  if (fs.existsSync(file)) return file;
  const list = await (await fetch(`https://api.polyhaven.com/files/${name}`)).json();
  const entry = list[{ diff: 'Diffuse', nor: 'nor_gl', rough: 'Rough' }[map]]?.['1k']?.jpg;
  if (!entry) throw new Error(`Poly Haven has no ${map} map for ${name}`);
  const url = new URL(entry.url);
  if (url.hostname !== 'dl.polyhaven.org') throw new Error(`unexpected host ${url.hostname}`);
  const reply = await fetch(url);
  if (!reply.ok) throw new Error(`${name} ${map}: ${reply.status}`);
  fs.mkdirSync(SOURCE, { recursive: true });
  fs.writeFileSync(file, Buffer.from(await reply.arrayBuffer()));
  return file;
}

const raw = (image) => image.resize(SIZE, SIZE).removeAlpha().toColourspace('srgb').raw().toBuffer();
const write = (data, file, quality) =>
  sharp(data, { raw: { width: SIZE, height: SIZE, channels: 3 } })
    .webp({ quality })
    .toFile(file);

async function paint({ texture, tint, keep, contrast }, out) {
  const px = await raw(
    sharp(await scan(texture, 'diff'))
      .median(7)
      .blur(0.6),
  );
  const mean = [0, 0, 0];
  for (let i = 0; i < px.length; i++) mean[i % 3] += px[i];
  const m = mean.map((v) => v / (px.length / 3));
  const grey = (m[0] + m[1] + m[2]) / 3;
  for (let i = 0; i < px.length; i += 3) {
    const light = (px[i] + px[i + 1] + px[i + 2]) / 3 / grey;
    for (let c = 0; c < 3; c++) {
      const own = px[i + c] / m[c];
      const mixed = light + (own - light) * keep;
      px[i + c] = Math.max(0, Math.min(255, tint[c] * (1 + (mixed - 1) * contrast)));
    }
  }
  await write(px, `${out}.colour.webp`, 82);
  await sharp(await scan(texture, 'nor'))
    .resize(512, 512)
    .median(3)
    .webp({ quality: 82 })
    .toFile(`${out}.normal.webp`);
}

// Tile courses: 4 rows of tiles across, 4 courses up, each tile with its own shade and a dark lip.
async function roof({ tint }, out) {
  const px = Buffer.alloc(SIZE * SIZE * 3),
    height = new Float32Array(SIZE * SIZE);
  const random = (a, b) => {
    const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
    return s - Math.floor(s);
  };
  for (let y = 0; y < SIZE; y++)
    for (let x = 0; x < SIZE; x++) {
      const u = (x / SIZE) * 4 + 0.5,
        v = (y / SIZE) * 4;
      const column = Math.floor(u) % 4,
        course = Math.floor(v),
        down = v - course;
      const across = Math.abs(u - Math.floor(u) - 0.5) * 2;
      const lip = down > 0.93 ? (down - 0.93) / 0.07 : 0;
      const shade =
        (0.84 + 0.3 * random(column, course)) * (1.06 - 0.16 * across) * (0.9 + 0.22 * down) * (1 - 0.6 * lip);
      const warm = random(column + 9, course) - 0.5;
      const i = (y * SIZE + x) * 3;
      px[i] = Math.min(255, tint[0] * shade * (1 + warm * 0.16));
      px[i + 1] = Math.min(255, tint[1] * shade);
      px[i + 2] = Math.min(255, tint[2] * shade * (1 - warm * 0.12));
      height[y * SIZE + x] = down * 5 * (1 - lip);
    }
  const normal = Buffer.alloc(SIZE * SIZE * 3),
    at = (x, y) => height[((y + SIZE) % SIZE) * SIZE + ((x + SIZE) % SIZE)];
  for (let y = 0; y < SIZE; y++)
    for (let x = 0; x < SIZE; x++) {
      const dx = at(x - 2, y) - at(x + 2, y),
        dy = at(x, y + 2) - at(x, y - 2),
        l = Math.hypot(dx, dy, 4),
        i = (y * SIZE + x) * 3;
      normal[i] = 127.5 + (127.5 * dx) / l;
      normal[i + 1] = 127.5 + (127.5 * dy) / l;
      normal[i + 2] = 127.5 + (127.5 * 4) / l;
    }
  await write(px, `${out}.colour.webp`, 84);
  await sharp(normal, { raw: { width: SIZE, height: SIZE, channels: 3 } })
    .resize(512, 512)
    .webp({ quality: 86 })
    .toFile(`${out}.normal.webp`);
}

export async function textures(materials, dir) {
  fs.mkdirSync(dir, { recursive: true });
  for (const [name, m] of Object.entries(materials))
    await (m.texture === 'own:roof' ? roof : paint)(m, path.join(dir, name));
}
