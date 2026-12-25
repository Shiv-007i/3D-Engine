// Draws the picture on a leaf card: a round cluster in near-white, because the colour comes from the tree's job.
import sharp from 'sharp';
import { chance } from './grow.mjs';

const SIZE = 512;
const grey = (v, warm = 0) =>
  `rgb(${[v, v - warm * 0.5, v - warm * 0.35].map((c) => Math.round(Math.max(0, Math.min(255, c)))).join()})`;

const SHAPES = {
  blossom: {
    count: 95,
    spread: 0.42,
    draw(random, v) {
      const r = 27 + random() * 11,
        petal = `M0 0C${-r * 0.55} ${-r * 0.35} ${-r * 0.42} ${-r * 0.98} ${-r * 0.1} ${-r}L0 ${-r * 0.86}L${r * 0.1} ${-r}C${r * 0.42} ${-r * 0.98} ${r * 0.55} ${-r * 0.35} 0 0Z`;
      let s = '';
      for (let k = 0; k < 5; k++)
        s += `<path d="${petal}" transform="rotate(${k * 72})" fill="${grey(v - (k % 2) * 9)}" stroke="${grey(v - 40)}" stroke-width="1.5"/>`;
      return `${s}<circle r="${r * 0.17}" fill="${grey(v - 45, 60)}"/>`;
    },
  },
  ginkgo: {
    count: 40,
    spread: 0.39,
    draw(random, v) {
      const r = 62 + random() * 26;
      let veins = '';
      for (let k = -3; k <= 3; k++)
        veins += `<path d="M0 0L${Math.sin(k * 0.27) * r * 0.9} ${-Math.cos(k * 0.27) * r * 0.9}" stroke="${grey(v - 24)}" stroke-width="2"/>`;
      return `<path d="M0 ${r * 0.45}L0 0" stroke="${grey(v - 40)}" stroke-width="4"/><path d="M0 0C${-r * 0.5} ${-r * 0.25} ${-r * 0.95} ${-r * 0.35} ${-r * 0.92} ${-r * 0.58}C${-r * 0.6} ${-r * 1.08} ${-r * 0.2} ${-r * 1.05} 0 ${-r * 0.8}C${r * 0.2} ${-r * 1.05} ${r * 0.6} ${-r * 1.08} ${r * 0.92} ${-r * 0.58}C${r * 0.95} ${-r * 0.35} ${r * 0.5} ${-r * 0.25} 0 0Z" fill="${grey(v)}"/>${veins}`;
    },
  },
  needle: {
    count: 26,
    spread: 0.3,
    draw(random, v) {
      let s = '';
      for (let k = 0; k < 26; k++) {
        const a = (k / 26) * 6.283 + random() * 0.2,
          r = 70 + random() * 34;
        s += `<path d="M0 0L${Math.cos(a) * r} ${Math.sin(a) * r}" stroke="${grey(v - random() * 40)}" stroke-width="5" stroke-linecap="round"/>`;
      }
      return s;
    },
  },
};

export async function leafCard(shape, seed) {
  const kind = SHAPES[shape];
  if (!kind) throw new Error(`no leaf shape ${shape}; there are: ${Object.keys(SHAPES).join(', ')}`);
  const random = chance(seed);
  let body = '';
  for (let i = 0; i < kind.count; i++) {
    const t = i / kind.count,
      a = random() * 6.283,
      r = SIZE * kind.spread * Math.sqrt(random()) * (1 - t * 0.25);
    body += `<g transform="translate(${SIZE / 2 + Math.cos(a) * r} ${SIZE / 2 + Math.sin(a) * r}) rotate(${random() * 360})">${kind.draw(random, 165 + 88 * t)}</g>`;
  }
  const { data } = await sharp(
    Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}">${body}</svg>`),
  )
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  // clear pixels get a leaf-like grey, or dark seams show round every leaf from afar
  for (let i = 0; i < data.length; i += 4) if (data[i + 3] < 8) data[i] = data[i + 1] = data[i + 2] = 205;
  return sharp(data, { raw: { width: SIZE, height: SIZE, channels: 4 } });
}
