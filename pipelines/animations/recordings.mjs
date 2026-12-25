// Fetches the recordings a library job names, one small file at a time (about 60 MB for steps.json), into clips/ (not in the repo).
// 100STYLE lies in one 1.5 GB archive: only the wanted files are cut out of it.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { ENGINE } from '../../shared/steps.mjs';

const STYLE = 'https://zenodo.org/records/8127870/files/100STYLE.zip?download=1',
  CMU = 'https://raw.githubusercontent.com/una-dinosauria/cmu-mocap/master/data';
const curl = (...a) => execFileSync('curl', ['-sfL', '-m', '120', ...a], { maxBuffer: 1 << 28 }),
  part = (a, b) => curl('-r', `${a}-${b}`, STYLE);
let list;
function table() {
  const head = execFileSync('curl', ['-sfL', '-m', '60', '-r', '0-1', '-D', '-', STYLE], { encoding: 'latin1' }),
    size = +head.match(/content-range: bytes 0-1\/(\d+)/i)[1],
    tail = part(size - 65600, size - 1),
    e = tail.lastIndexOf(Buffer.from([0x50, 0x4b, 5, 6]));
  const from = tail.readUInt32LE(e + 16),
    all = part(from, from + tail.readUInt32LE(e + 12) - 1),
    out = new Map();
  for (let p = 0; p < all.length && all.readUInt32LE(p) === 0x02014b50; ) {
    const n = all.readUInt16LE(p + 28);
    out.set(
      all
        .toString('utf8', p + 46, p + 46 + n)
        .split('/')
        .at(-1),
      { packed: all.readUInt16LE(p + 10), bytes: all.readUInt32LE(p + 20), at: all.readUInt32LE(p + 42) },
    );
    p += 46 + n + all.readUInt16LE(p + 30) + all.readUInt16LE(p + 32);
  }
  return out;
}

export function recording(source, name) {
  if (!/^[A-Za-z0-9_]+$/.test(name)) throw new Error(`not a recording: ${name}`);
  const file = path.join(ENGINE, 'clips', source, `${name}.bvh`);
  if (fs.existsSync(file)) return file;
  fs.mkdirSync(path.dirname(file), { recursive: true });
  if (source === 'cmu') fs.writeFileSync(file, curl(`${CMU}/${name.split('_')[0].padStart(3, '0')}/${name}.bvh`));
  else {
    const f = (list ??= table()).get(`${name}.bvh`);
    if (!f) throw new Error(`100STYLE has no ${name}`);
    const h = part(f.at, f.at + 29),
      from = f.at + 30 + h.readUInt16LE(26) + h.readUInt16LE(28),
      d = part(from, from + f.bytes - 1);
    fs.writeFileSync(file, f.packed ? zlib.inflateRawSync(d) : d);
  }
  return file;
}
