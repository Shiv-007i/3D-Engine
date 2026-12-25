// A plant from ProcThreeTree, turned into the form our own trees have: trunk, simple trunk, leaves in random order that know their middle.
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import sharp from 'sharp';
import { need } from '../../shared/tools.mjs';

const linear = (rgb) => rgb.map((c) => (c / 255 > 0.04045 ? ((c / 255 + 0.055) / 1.055) ** 2.4 : c / 255 / 12.92));

export async function treegen({
  seed,
  treegen: { detail = 0.15, twigs = 0.5, light = 1, ...recipe },
  leaves: { colours } = {},
}) {
  const { createTree, createMeshLOD } = await import(pathToFileURL(path.join(need('procthreetree'), 'src/index.js')));
  const tree = createTree({ resolution: 256, seed, ...recipe }),
    parts = (m) => {
      const list = [];
      m.traverse((o) => {
        if (o.isMesh) list.push(o);
      });
      return list;
    };
  const picture = (map) =>
    sharp(Buffer.from(map.image.data.buffer, map.image.data.byteOffset, map.image.data.byteLength), {
      raw: { width: map.image.width, height: map.image.height, channels: 4 },
    }).flip();
  const [bark, leaf] = parts(createMeshLOD(tree, detail)),
    thin = parts(createMeshLOD(tree, detail * twigs))[0],
    shades = colours?.map(linear);
  let s = seed * 2 + 1;
  const random = () => (s = (s * 48271) % 2147483647) / 2147483647;
  const plain = ({ geometry: g }) => {
    const a = (n) => Array.from(g.attributes[n].array);
    return {
      position: a('position'),
      normal: a('normal'),
      uv: a('uv').map((v, i) => (i % 2 ? 1 - v : v)),
      colour: a('color').map((v) => Math.min(1, v)),
      card: [],
      index: Array.from(g.index?.array ?? []),
    };
  };
  const from = plain(leaf),
    n = from.position.length / 3,
    root = Int32Array.from({ length: n }, (_, i) => i),
    find = (i) => {
      while (root[i] !== i) i = root[i] = root[root[i]];
      return i;
    };
  for (let t = 0; t < from.index.length; t += 3) {
    root[find(from.index[t + 1])] = find(from.index[t]);
    root[find(from.index[t + 2])] = find(from.index[t]);
  }
  const cards = new Map();
  for (let t = 0; t < from.index.length; t += 3) {
    const k = find(from.index[t]);
    if (!cards.has(k)) cards.set(k, []);
    cards.get(k).push(...from.index.slice(t, t + 3));
  }
  const middle = [0, 1, 2].map((a) => {
    let lo = Infinity,
      hi = -Infinity;
    for (let i = a; i < from.position.length; i += 3) {
      lo = Math.min(lo, from.position[i]);
      hi = Math.max(hi, from.position[i]);
    }
    return [(lo + hi) / 2, (hi - lo) / 2 || 1];
  });
  const list = [...cards.values()].map((c) => ({ c, r: random() })).sort((a, b) => a.r - b.r),
    out = { position: [], normal: [], uv: [], colour: [], card: [], index: [] };
  list.forEach(({ c }, order) => {
    const own = [...new Set(c)],
      at = new Map(),
      p = [0, 1, 2].map((a) => own.reduce((q, v) => q + from.position[v * 3 + a], 0) / own.length),
      away = p.map((v, a) => (v - middle[a][0]) / middle[a][1]),
      deep = Math.min(1, Math.hypot(...away));
    // crowns are lit as one round thing, as our own are
    const round = [away[0], away[1] * 0.8 + 0.25, away[2]],
      l = Math.hypot(...round) || 1,
      lit = Math.min(1, (0.42 + 0.3 * (away[1] * 0.5 + 0.5) + 0.36 * deep * deep) * (0.88 + 0.14 * random())) * light;
    const k = random() * ((shades?.length ?? 1) - 1),
      tone =
        shades &&
        shades[Math.floor(k)].map(
          (v, a) => v + (shades[Math.min(shades.length - 1, Math.floor(k) + 1)][a] - v) * (k % 1),
        );
    for (const v of own) {
      at.set(v, out.position.length / 3);
      out.position.push(...from.position.slice(v * 3, v * 3 + 3));
      out.uv.push(from.uv[v * 2], from.uv[v * 2 + 1]);
      const m = round.map((r, a) => (r / l) * 0.8 + from.normal[v * 3 + a] * 0.2),
        h = Math.hypot(...m) || 1;
      out.normal.push(...m.map((x) => x / h));
      out.colour.push(...[0, 1, 2].map((a) => (tone ? tone[a] : from.colour[v * 3 + a]) * lit));
      out.card.push(...p, order / list.length);
    }
    for (const v of c) out.index.push(at.get(v));
  });
  // with colours of our own the picture gives only shape and light
  let look = picture(leaf.material.map);
  if (tone(shades)) {
    const { data, info } = await look.raw().toBuffer({ resolveWithObject: true });
    let sum = 0,
      many = 0;
    for (let i = 0; i < data.length; i += 4)
      if (data[i + 3] > 128) {
        sum += Math.max(data[i], data[i + 1], data[i + 2]);
        many++;
      }
    const k = 225 / (sum / many);
    for (let i = 0; i < data.length; i += 4)
      data[i] = data[i + 1] = data[i + 2] = Math.min(255, 70 + Math.max(data[i], data[i + 1], data[i + 2]) * k * 0.72);
    look = sharp(data, { raw: info });
  }
  const wood = plain(bark),
    small = plain(thin),
    solid = [];
  // thick wood within reach: one ring of points at a time tells where the trunk is
  for (let y = 0.1; y < 2.2 && wood.index.length; y += 0.3) {
    const near = [];
    for (let i = 0; i < wood.position.length; i += 3)
      if (Math.abs(wood.position[i + 1] - y) < 0.12 && Math.hypot(wood.position[i], wood.position[i + 2]) < 0.6)
        near.push([wood.position[i], wood.position[i + 2]]);
    if (near.length < 6) continue;
    const x = near.reduce((q, v) => q + v[0], 0) / near.length,
      z = near.reduce((q, v) => q + v[1], 0) / near.length,
      r = near.reduce((q, v) => q + Math.hypot(v[0] - x, v[1] - z), 0) / near.length;
    if (r > 0.045 && r < 0.6) solid.push([x, y, z, r].map((v) => +v.toFixed(3)));
  }
  return {
    trunk: wood,
    trunkSimple: small.index.length ? small : wood,
    leaves: out,
    solid,
    leaf: await look.png().toBuffer(),
    bark: wood.index.length ? await picture(bark.material.map).png().toBuffer() : null,
  };
}
const tone = (shades) => !!shades;
