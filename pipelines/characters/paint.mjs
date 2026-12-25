// Paints the one picture that dresses the whole character. Every piece has its own field in regions.json:
// across the field is round the piece, down the field is down the piece.
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { ENGINE } from '../../shared/steps.mjs';
import { chance } from '../trees/grow.mjs';

const SIZE = 2048,
  CELL = SIZE / 16,
  PAD = 0.03;
const REGIONS = JSON.parse(fs.readFileSync(path.join(ENGINE, 'pipelines/characters/regions.json'), 'utf8'));

const CRESTS = {
  // three commas chasing each other, an old and common family sign
  tomoe: (c) =>
    [0, 120, 240]
      .map(
        (a) =>
          `<g transform="rotate(${a})"><circle cx="0" cy="-40" r="21" fill="${c}"/><path d="M-21 -40C-22 -74 14 -88 52 -66C28 -72 14 -62 20 -36Z" fill="${c}"/></g>`,
      )
      .join(''),
  sakura: (c) =>
    [0, 72, 144, 216, 288]
      .map(
        (a) =>
          `<path transform="rotate(${a})" d="M0 -8C-34 -34 -30 -74 -9 -84L0 -72L9 -84C30 -74 34 -34 0 -8Z" fill="${c}"/>`,
      )
      .join(''),
};

export async function paint(job, out) {
  const c = job.colours,
    random = chance(77);
  let body = '';
  const field = (name, draw, mirror = false) => {
    const [x, y, w, h] = REGIONS[name],
      W = w * CELL,
      H = h * CELL;
    const X = (u) => (PAD + u * (1 - 2 * PAD)) * W,
      Y = (v) => (PAD + v * (1 - 2 * PAD)) * H;
    body += `<svg x="${x * CELL}" y="${y * CELL}" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" overflow="hidden"><g${mirror ? ` transform="translate(${W} 0) scale(-1 1)"` : ''}>${draw({ X, Y, W, H })}</g></svg>`;
  };
  const fill = (colour) => `<rect width="100%" height="100%" fill="${colour}"/>`;
  const wash = (id, colour, from, to) =>
    `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="${from}" stop-color="${colour}" stop-opacity="0"/><stop offset="${to}" stop-color="${colour}"/></linearGradient><rect width="100%" height="100%" fill="url(#${id})"/>`;
  // a dry brush: many bristles side by side that start and stop on their own
  const brush = (x0, y0, x1, y1, wide, colour, dry = 0.25) => {
    const l = Math.hypot(x1 - x0, y1 - y0),
      nx = -(y1 - y0) / l,
      ny = (x1 - x0) / l,
      n = Math.max(6, Math.round(wide / 5));
    let s = '';
    for (let i = 0; i < n; i++) {
      const o = (i / (n - 1) - 0.5) * wide,
        edge = Math.abs(i / (n - 1) - 0.5) * 2,
        a = random() * dry * (0.3 + edge),
        b = 1 - random() * dry * (0.6 + edge * 1.6);
      const p = (t, k = 0) => `${x0 + (x1 - x0) * t + nx * (o + k)} ${y0 + (y1 - y0) * t + ny * (o + k)}`;
      s += `<path d="M${p(a)}Q${p((a + b) / 2, (random() - 0.5) * 6)} ${p(b)}" stroke="${colour}" stroke-width="${(wide / n) * (1.5 + random() * 0.6)}" stroke-linecap="round" fill="none"/>`;
    }
    return s;
  };
  const folds = ({ W, H }, colour, count, wide, opacity = 0.35) =>
    Array.from({ length: count }, (_, i) => {
      const x = ((i + 0.3 + random() * 0.5) / count) * W,
        k = (random() - 0.5) * W * 0.08,
        top = random() * H * 0.45;
      return `<path d="M${x} ${H}L${x + k} ${top}L${x + wide} ${H}Z" fill="${colour}" opacity="${opacity}"/>`;
    }).join('');
  const worn = ({ W, H }, colour, from, count) =>
    Array.from({ length: count }, (_, i) => {
      const x = ((i + random() * 0.8) / count) * W,
        w = (W / count) * (0.7 + random()),
        y = H * (from + random() * (1 - from) * 0.75);
      return `<path d="M${x} ${H}L${x + w * 0.2} ${y}L${x + w * 0.45} ${y + H * 0.07}L${x + w * 0.6} ${y - H * 0.03}L${x + w} ${H}Z" fill="${colour}"/>`;
    }).join('');

  for (const [name, colour] of Object.entries({
    black: c.black,
    skin: c.skin,
    main: c.main,
    deep: c.deep,
    cream: c.cream,
    gold: c.gold,
    sole: c.sole,
    steel: '#c9ced8',
  }))
    field(name, () => fill(colour));
  field(
    'cape',
    (f) =>
      fill(c.main) +
      folds(f, c.deep, 9, 34, 0.5) +
      wash('capeDark', c.deep, 0.72, 1.25) +
      // no strokes in the colour of the coat: they looked as if the coat came through the cloak
      `<g transform="translate(${f.X(0.5)} ${f.Y(0.27)}) scale(1.55 0.92)"><circle r="92" fill="none" stroke="${c.cream}" stroke-width="9"/><g transform="scale(0.94)">${CRESTS[job.crest](c.cream)}</g></g>`,
    true,
  );
  field(
    'torso',
    (f) =>
      fill(c.black) +
      folds(f, c.ink, 16, 26, 0.8) +
      [0.24, 0.76].map((u) => `<path d="M${f.X(u)} 0V${f.H}" stroke="${c.ink}" stroke-width="4"/>`).join(''),
  );
  field(
    'sleeve',
    (f) =>
      fill(c.black) +
      folds(f, c.ink, 9, 30, 0.8) +
      worn(f, c.main, 0.74, 13) +
      `<rect y="${f.Y(0.94)}" width="${f.W}" height="${f.H}" fill="${c.main}"/>` +
      brush(f.X(0.55), f.Y(0.5), f.X(0.8), f.Y(0.72), 22, c.main, 0.8),
  );
  field(
    'pants',
    (f) =>
      fill(c.ink) +
      folds(f, c.black, 13, 24, 0.95) +
      Array.from(
        { length: 9 },
        (_, i) => `<path d="M${f.X((i + 0.4) / 9)} ${f.Y(0.05)}V${f.Y(0.93)}" stroke="#0e0d12" stroke-width="3"/>`,
      ).join(''),
  );
  const border = (f, colour, sides, w = 17) =>
    `<path d="${sides}" fill="none" stroke="${colour}" stroke-width="${w}" stroke-linejoin="miter"/>`;
  field(
    'apron',
    (f) =>
      fill(c.black) +
      folds(f, c.ink, 4, 30, 0.7) +
      border(f, c.cream, `M${f.X(0.045)} 0V${f.Y(0.965)}H${f.X(0.955)}V0`) +
      brush(f.X(0.1), f.Y(0.9), f.X(0.55), f.Y(0.8), 20, c.cream, 0.9),
  );
  field(
    'side',
    (f) =>
      fill(c.black) + folds(f, c.ink, 4, 30, 0.7) + border(f, c.main, `M${f.X(0.045)} 0V${f.Y(0.965)}H${f.X(0.955)}V0`),
  );
  field(
    'tail',
    (f) => fill(c.black) + folds(f, c.ink, 7, 30, 0.8) + worn(f, c.deep, 0.42, 9) + worn(f, c.main, 0.56, 11),
  );
  field(
    'strip',
    (f) =>
      fill(c.cream) +
      brush(f.X(0.5), 0, f.X(0.45), f.Y(0.5), f.W * 0.9, c.black, 0.55) +
      brush(f.X(0.2), f.Y(0.6), f.X(0.35), f.Y(0.95), 14, c.black, 0.7),
  );
  field('ribbon', (f) => fill(c.main) + folds(f, c.deep, 3, 18, 0.75) + wash('ribbonDark', c.deep, 0.8, 1.3));
  field(
    'sash',
    (f) =>
      fill(c.main) +
      [0.3, 0.62].map((v) => `<path d="M0 ${f.Y(v)}H${f.W}" stroke="${c.deep}" stroke-width="7"/>`).join(''),
  );
  field(
    'obi',
    (f) =>
      fill(c.ink) +
      [0.25, 0.5, 0.75].map((v) => `<path d="M0 ${f.Y(v)}H${f.W}" stroke="${c.black}" stroke-width="9"/>`).join(''),
  );
  field(
    'scarf',
    (f) =>
      fill(c.main) +
      Array.from({ length: 26 }, (_, i) => {
        const y = ((i + random()) / 26) * f.H,
          x = random() * f.W,
          l = 90 + random() * 220;
        return `<path d="M${x} ${y}q${l / 2} ${(random() - 0.5) * 26} ${l} 0q${-l / 2} ${13} ${-l} 0Z" fill="${c.deep}" opacity="0.8"/>`;
      }).join(''),
  );
  field(
    'sode',
    (f) =>
      fill(c.black) +
      [0, 1, 2, 3]
        .map((k) => {
          const y = (v) => f.Y((k + v) / 4);
          return (
            `<rect y="${y(0)}" width="${f.W}" height="${f.H * 0.08}" fill="${c.ink}"/><path d="M0 ${y(0.9)}H${f.W}" stroke="${c.gold}" stroke-width="6" opacity="0.75"/>` +
            [0.18, 0.5, 0.82]
              .map((u) => `<path d="M${f.X(u)} ${y(0.35)}v${f.H * 0.1}" stroke="${c.main}" stroke-width="7"/>`)
              .join('')
          );
        })
        .join(''),
  );
  field(
    'wrap',
    (f) =>
      fill(c.black) +
      Array.from(
        { length: 9 },
        (_, i) => `<path d="M0 ${f.Y((i + 0.9) / 8)}L${f.W} ${f.Y(i / 8)}" stroke="${c.ink}" stroke-width="9"/>`,
      ).join(''),
  );
  field('saya', (f) => fill(c.ink) + `<rect x="${f.X(0.2)}" width="10" height="${f.H}" fill="#4a4754"/>`);
  field(
    'tsuka',
    (f) =>
      fill(c.cream) +
      [0, 1, 2, 3]
        .map((u) =>
          Array.from(
            { length: 9 },
            (_, i) =>
              `<path d="M${f.X(u / 4)} ${f.Y(i / 7)}L${f.X((u + 1) / 4)} ${f.Y((i - 1) / 7)}M${f.X(u / 4)} ${f.Y((i - 1) / 7)}L${f.X((u + 1) / 4)} ${f.Y(i / 7)}" stroke="${c.ink}" stroke-width="17"/>`,
          ).join(''),
        )
        .join(''),
  );
  const straw = (f, base, dark, spokes) => {
    const r = f.X(1) - f.X(0.5),
      at = (a, k) => `${f.X(0.5) + Math.sin(a) * r * k} ${f.Y(0.5) - Math.cos(a) * r * k}`;
    let s = fill(base);
    for (let i = 0; i < spokes; i++) {
      const a = (i / spokes) * 6.2832;
      s += `<path d="M${at(a, 0.06)}L${at(a, 1.05)}" stroke="${dark}" stroke-width="${i % 4 ? 2.2 : 5}" opacity="${i % 4 ? 0.55 : 0.85}"/>`;
      if (random() < 0.4)
        s += `<path d="M${at(a, 0.1)}L${at(a, 1.05)}L${at(a + 6.2832 / spokes, 1.05)}Z" fill="${dark}" opacity="0.16"/>`;
    }
    for (const k of [0.33, 0.66, 0.93])
      s += `<circle cx="${f.X(0.5)}" cy="${f.Y(0.5)}" r="${r * k}" fill="none" stroke="${dark}" stroke-width="4" opacity="0.6"/>`;
    return s;
  };
  field(
    'hat',
    (f) =>
      straw(f, c.straw, '#7d6248', 64) +
      brush(f.X(0.5), f.Y(0.56), f.X(0.33), f.Y(1.0), 62, c.main, 0.3) +
      brush(f.X(0.62), f.Y(0.8), f.X(0.66), f.Y(1.0), 16, c.main, 0.6),
  );
  field('hat_in', (f) => straw(f, '#6b5441', '#3c2f27', 48));

  await sharp(
    Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}">${fill(c.black)}${body}</svg>`,
    ),
    { limitInputPixels: false },
  )
    .removeAlpha()
    .webp({ quality: 88 })
    .toFile(out);
}
