// The goods of the stall: every one is built of the pieces it will fall into, and painted once. Units are metres.
//   const kit = createThings();  const crate = kit.crate();
//   crate.whole: one geometry; crate.parts: [{ geometry, middle }] what is left of it; crate.shape, crate.size: for the physics;
//       crate.weight, crate.strength
import * as THREE from 'three';
import { paint } from '../../runtime/paint.js';
import { shatter } from '../../runtime/shatter.js';

const { sin, cos, PI, hypot, min, max } = Math,
  V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const box = (w, h, d, x = 0, y = 0, z = 0, turn = 0) => {
  const g = new THREE.BoxGeometry(w, h, d);
  if (turn) g.rotateY(turn);
  return g.translate(x, y, z);
};
// a closed body from two equal rings of points: bottom and top, or inside and outside
function hull(rows) {
  // rows: rings of the same number of points, from one end to the other
  const n = rows[0].length,
    out = [],
    tri = (a, b, c) => out.push(...a, ...b, ...c);
  rows.forEach((r, i) => {
    if (i)
      for (let k = 0; k < n; k++) {
        const l = (k + 1) % n,
          p = rows[i - 1];
        tri(p[k], p[l], r[l]);
        tri(p[k], r[l], r[k]);
      }
  });
  for (let k = 1; k < n - 1; k++) {
    tri(rows[0][0], rows[0][k + 1], rows[0][k]);
    tri(rows.at(-1)[0], rows.at(-1)[k], rows.at(-1)[k + 1]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(out, 3));
  const p = g.attributes.position;
  let v = 0;
  const a = V(),
    b = V(),
    c = V();
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i);
    b.fromBufferAttribute(p, i + 1);
    c.fromBufferAttribute(p, i + 2);
    v += a.dot(b.cross(c));
  }
  if (v < 0)
    for (let i = 0; i < out.length; i += 9)
      for (let k = 0; k < 3; k++) {
        const t = out[i + 3 + k];
        p.array[i + 3 + k] = p.array[i + 6 + k];
        p.array[i + 6 + k] = t;
      }
  g.computeVertexNormals();
  return g;
}
const join = (list) => {
  const g = new THREE.BufferGeometry();
  for (const [n, k] of [
    ['position', 3],
    ['normal', 3],
    ['uv', 2],
  ])
    g.setAttribute(
      n,
      new THREE.Float32BufferAttribute(
        list.flatMap((x) => [...x.attributes[n].array]),
        k,
      ),
    );
  return g;
};

export function createThings({ texel = 44 } = {}) {
  const made = new Map(),
    sheets = [];
  // paints a thing once, puts every part on its own middle, and keeps it
  function finish(name, pieces, more) {
    const r = paint(pieces, { texel, seed: made.size + 1 }),
      whole = join(r.pieces);
    whole.computeBoundingBox();
    const parts = r.pieces.map((g) => {
      g.computeBoundingBox();
      const middle = g.boundingBox.getCenter(V()),
        size = g.boundingBox.getSize(V());
      g.translate(-middle.x, -middle.y, -middle.z);
      g.computeBoundingSphere();
      return { geometry: g, middle, size: size.toArray() };
    });
    whole.computeBoundingSphere();
    r.texture.name = name;
    const t = {
      name,
      whole,
      parts,
      material: r.material,
      sheet: r,
      size: whole.boundingBox.getSize(V()).toArray(),
      ...more,
    };
    made.set(name, t);
    sheets.push(t);
    return t;
  }
  const once = (name, build) => made.get(name) ?? build(name);

  const crate = (tone = 0) =>
    once(`crate${tone}`, (name) => {
      const w = 0.7,
        t = 0.06,
        h = w / 2,
        wood = ['#b87a3c', '#8f5a34', '#c29a5a'][tone % 3],
        frame = ['#7d4a26', '#5f3822', '#94683a'][tone % 3],
        board = (g, along) => [{ geometry: g, as: { kind: 'wood', colour: wood, plank: 7, nails: true, along } }],
        P = [],
        mark = {
          rows: [
            '..#######..',
            '.#.......#.',
            '#...###...#',
            '#..#...#..#',
            '#..#......#',
            '#..#...#..#',
            '#...###...#',
            '.#.......#.',
            '..#######..',
          ],
          colours: { '#': '#5a2016' },
        },
        l = w - 2 * t;
      for (const s of [-1, 1])
        for (const k of [-1, 1])
          P.push([
            {
              geometry: box(t * 1.5, w, t * 1.5, s * (h - t * 0.75), 0, k * (h - t * 0.75)),
              as: { kind: 'wood', colour: frame, along: 'up', nails: true },
            },
          ]);
      for (const s of [-1, 1])
        for (const k of [-1, 1]) {
          P.push([
            {
              geometry: box(w - t * 3, l / 2 + t * 0.5, t * 0.8, 0, k * (l / 4 + t * 0.25), s * (h - t * 0.75)),
              as: {
                kind: 'wood',
                colour: wood,
                plank: 7,
                nails: true,
                along: 'side',
                stamp: k > 0 && tone === 0 ? { to: [0, 0, s], ...mark } : null,
              },
            },
          ]);
          P.push(
            board(box(t * 0.8, l / 2 + t * 0.5, w - t * 3, s * (h - t * 0.75), k * (l / 4 + t * 0.25), 0), 'side'),
          );
          P.push([
            {
              geometry: box(w - t * 3, t * 0.8, w / 2 - t * 1.5, 0, s * (h - t * 0.75), k * (w / 4 - t * 0.75)),
              as: { kind: 'wood', colour: wood, plank: 7, nails: true, along: 'side' },
            },
          ]);
        }
      for (const s of [-1, 1])
        for (const k of [-1, 1]) {
          P.push([
            {
              geometry: box(w - t * 3, t * 1.5, t * 1.5, 0, s * (h - t * 0.75), k * (h - t * 0.75)),
              as: { kind: 'wood', colour: frame, along: 'side' },
            },
          ]);
          P.push([
            {
              geometry: box(t * 1.5, t * 1.5, w - t * 3, s * (h - t * 0.75), 0, 0).translate(0, k * (h - t * 0.75), 0),
              as: { kind: 'wood', colour: frame, along: 'side' },
            },
          ]);
        }
      return finish(name, P, { shape: 'box', weight: 9, strength: 5.2 });
    });

  const barrel = () =>
    once('barrel', (name) => {
      const N = 10,
        h = 0.46,
        R = (y) => 0.3 + 0.07 * (1 - (y / h) ** 2),
        rows = [-h, -h * 0.45, 0.001, h * 0.45, h],
        P = [];
      for (let i = 0; i < N; i++) {
        const a = (i / N) * 2 * PI,
          b = ((i + 1) / N) * 2 * PI;
        P.push([
          {
            geometry: hull(
              rows.map((y) => [
                [cos(a) * (R(y) - 0.045), y, sin(a) * (R(y) - 0.045)],
                [cos(a) * R(y), y, sin(a) * R(y)],
                [cos(b) * R(y), y, sin(b) * R(y)],
                [cos(b) * (R(y) - 0.045), y, sin(b) * (R(y) - 0.045)],
              ]),
            ),
            as: { kind: 'wood', colour: i % 2 ? '#9a6232' : '#a87040', along: 'up', nails: false },
          },
        ]);
      }
      for (const y of [-h + 0.06, h - 0.06])
        P.push([
          {
            geometry: hull(
              [y - 0.02, y + 0.02].map((q) =>
                Array.from({ length: N }, (_, i) => [
                  cos((i / N) * 2 * PI) * (R(y) - 0.05),
                  q,
                  sin((i / N) * 2 * PI) * (R(y) - 0.05),
                ]),
              ),
            ),
            as: { kind: 'wood', colour: '#c08a50', plank: 6, along: 'side' },
          },
        ]);
      // the hoops are cut in two, so that they lie flat when they fall
      for (const y of [-0.27, 0.27])
        for (const s of [0, N / 2]) {
          const ring = (r, q) =>
              Array.from({ length: N / 2 + 1 }, (_, i) => {
                const a = ((i + s) / N) * 2 * PI;
                return [cos(a) * r, q, sin(a) * r];
              }),
            out = R(y) + 0.014;
          const lo = y - 0.035,
            hi = y + 0.035,
            strips = [];
          for (let i = 0; i < N / 2; i++) {
            const [a, b] = [ring(out, lo), ring(out, hi)],
              [c, d] = [ring(out - 0.03, lo), ring(out - 0.03, hi)];
            strips.push(
              hull([
                [c[i], a[i], a[i + 1], c[i + 1]],
                [d[i], b[i], b[i + 1], d[i + 1]],
              ]),
            );
          }
          P.push(strips.map((geometry) => ({ geometry, as: { kind: 'iron', colour: '#5d6570', rivets: 5 } })));
        }
      return finish(name, P, { shape: 'barrel', weight: 12, strength: 6 });
    });

  const pot = (tone = 0) =>
    once(`pot${tone}`, (name) => {
      const [clay, sign] = [
          ['#3f6fb0', '#eef0e6'],
          ['#c8553a', '#f3dcae'],
          ['#5d8f78', '#e9e3c8'],
        ][tone % 3],
        N = 12,
        t = 0.03,
        profile = [
          [0.15, 0],
          [0.25, 0.12],
          [0.3, 0.27],
          [0.26, 0.42],
          [0.15, 0.52],
          [0.18, 0.6],
        ].map(([r, y]) => [r, y - 0.3]),
        P = [];
      let seed = 5 + tone;
      const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647,
        at = (r, y, i) => [cos((i / N) * 2 * PI) * r, y, sin((i / N) * 2 * PI) * r];
      for (const [a, b] of [
        [0, 2],
        [2, 4],
        [4, 5],
      ])
        for (let i = Math.floor(next() * 2); i < N + 0; ) {
          const wide = min(b === 5 ? 3 : 2 + Math.floor(next() * 2), N - i + (P.start ?? 0)),
            out = [],
            ins = [],
            raw = [],
            quad = (l, p, q, r, s) => l.push(...p, ...q, ...r, ...p, ...r, ...s),
            W = Math.max(1, wide);
          for (let k = 0; k < W; k++)
            for (let y = a; y < b; y++) {
              const [r0, y0] = profile[y],
                [r1, y1] = profile[y + 1],
                u = i + k;
              quad(out, at(r0, y0, u + 1), at(r0, y0, u), at(r1, y1, u), at(r1, y1, u + 1));
              quad(ins, at(r0 - t, y0, u), at(r0 - t, y0, u + 1), at(r1 - t, y1, u + 1), at(r1 - t, y1, u));
              if (k === 0) quad(raw, at(r0, y0, u), at(r0 - t, y0, u), at(r1 - t, y1, u), at(r1, y1, u));
              if (k === W - 1)
                quad(raw, at(r0 - t, y0, u + 1), at(r0, y0, u + 1), at(r1, y1, u + 1), at(r1 - t, y1, u + 1));
              if (y === a) quad(raw, at(r0, y0, u), at(r0, y0, u + 1), at(r0 - t, y0, u + 1), at(r0 - t, y0, u));
              if (y === b - 1) quad(raw, at(r1 - t, y1, u), at(r1 - t, y1, u + 1), at(r1, y1, u + 1), at(r1, y1, u));
            }
          const g = (l) => {
            const x = new THREE.BufferGeometry();
            x.setAttribute('position', new THREE.Float32BufferAttribute(l, 3));
            x.computeVertexNormals();
            return x;
          };
          P.push([
            { geometry: g(out), as: { kind: 'clay', colour: clay, second: sign, band: [-0.13, 0.09], waves: 6 } },
            { geometry: g(ins), as: { kind: 'clay', colour: '#7a5238' } },
            { geometry: g(raw), as: { kind: 'clay', colour: '#b98860' } },
          ]);
          i += W;
          if (i >= N) break;
        }
      P.push([
        {
          geometry: hull([-0.3, -0.27].map((y) => Array.from({ length: N }, (_, i) => at(0.15, y, i)))),
          as: { kind: 'clay', colour: '#b98860' },
        },
      ]);
      return finish(name, P, { shape: 'barrel', weight: 5, strength: 3.2 });
    });

  const melon = () =>
    once('melon', (name) => {
      const g = new THREE.IcosahedronGeometry(0.3, 2).scale(1, 0.92, 1),
        P = shatter(g, { pieces: 11, seed: 4, at: [0.1, 0.2, 0.05] }).map((s) =>
          [
            { geometry: s.skin, as: { kind: 'rind', colour: '#4f9a3f', second: '#1f4d2c', stripes: 9 } },
            { geometry: s.inside, as: { kind: 'flesh', colour: '#e2413f', size: [0.3, 0.276, 0.3] } },
          ].filter((x) => x.geometry.attributes.position.count),
        );
      return finish(name, P, { shape: 'ball', weight: 6, strength: 3.8 });
    });

  const iron = () =>
    once('iron', (name) =>
      finish(name, [[{ geometry: new THREE.IcosahedronGeometry(0.17, 2), as: { kind: 'iron', colour: '#4a525e' } }]], {
        shape: 'ball',
        weight: 26,
        strength: Infinity,
      }),
    );

  // a small wanderer made of wood and cloth. parts keep their names, so that they can be tied together
  const puppet = (tone = 0) =>
    once(`puppet${tone}`, (name) => {
      const robe = ['#a8322c', '#2f4f8a', '#3f6b52'][tone % 3],
        sign = ['#d9584a', '#5678b8', '#6a9a78'][tone % 3],
        skin = '#e0a878',
        dark = '#2b2433',
        cloth = (more = {}) => ({ kind: 'cloth', colour: robe, second: sign, pattern: 'waves', ...more });
      const face = {
          to: [0, 0, 1],
          lift: -1,
          colours: { e: '#fff4e0', o: '#1c1420', b: '#33202a', m: '#7a2f2c', r: '#d8745a', s: '#7a2a26' },
          rows: [
            '.bbb....bbb.',
            '............',
            '.eoe....eoe.',
            '.eoe....eoe.',
            'rr........rr',
            '............',
            '....mmmm....',
            '............',
          ],
        },
        hat = [];
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * 2 * PI,
          b = ((i + 1) / 10) * 2 * PI,
          q = (r, y, t) => [cos(t) * r, y, sin(t) * r];
        hat.push(
          ...q(0.34, 0.12, b),
          ...q(0.34, 0.12, a),
          ...[0, 0.34, 0],
          ...q(0.34, 0.12, a),
          ...q(0.34, 0.12, b),
          ...q(0.05, 0.16, b),
          ...q(0.34, 0.12, a),
          ...q(0.05, 0.16, b),
          ...q(0.05, 0.16, a),
        );
      }
      const cone = new THREE.BufferGeometry();
      cone.setAttribute('position', new THREE.Float32BufferAttribute(hat, 3));
      cone.computeVertexNormals();
      const limb = (x, y, w, h, end, foot) => [
        {
          geometry: box(w, h * 0.72, w, x, y + h * 0.14, 0),
          as: foot ? { kind: 'cloth', colour: dark, hem: '#c9a066' } : cloth({ hem: '#f0d9a8' }),
        },
        {
          geometry: box(w * 0.86, h * 0.28, foot ? w * 1.35 : w * 0.86, x, y - h * 0.36, foot ? w * 0.22 : 0),
          as: { kind: foot ? 'wood' : 'skin', colour: end },
        },
      ];
      const P = [
        [
          { geometry: box(0.36, 0.3, 0.32, 0, 0.98, 0), as: { kind: 'skin', colour: skin, stamp: face } },
          { geometry: cone.translate(0, 0.98, 0), as: { kind: 'straw', colour: '#d9b266' } },
        ],
        [
          {
            geometry: box(0.4, 0.34, 0.25, 0, 0.62, 0),
            as: cloth({
              stamp: {
                to: [0, 0, 1],
                lift: 0,
                colours: { w: '#f0e2c4', k: dark },
                rows: [
                  'w......w',
                  'ww....ww',
                  '.ww..ww.',
                  '..wwww..',
                  '...ww...',
                  '..kww...',
                  '.kkkw...',
                  'kkkkk...',
                  'kkkkkk..',
                  'kkkkkkk.',
                ],
              },
            }),
          },
          { geometry: box(0.42, 0.07, 0.27, 0, 0.47, 0), as: { kind: 'cloth', colour: '#e0b04c', hem: '#8a5a22' } },
        ],
        limb(-0.275, 0.6, 0.13, 0.36, skin),
        limb(0.275, 0.6, 0.13, 0.36, skin),
        limb(-0.1, 0.21, 0.16, 0.4, '#7a4a2a', true),
        limb(0.1, 0.21, 0.16, 0.4, '#7a4a2a', true),
      ];
      return finish(name, P, {
        shape: 'box',
        weight: 7,
        strength: Infinity,
        joints: [
          [0, 1, [0, 0.81, 0], 0.5],
          [2, 1, [-0.235, 0.75, 0], 1.5],
          [3, 1, [0.235, 0.75, 0], 1.5],
          [4, 1, [-0.1, 0.43, 0], 1],
          [5, 1, [0.1, 0.43, 0], 1],
        ],
      });
    });
  return { crate, barrel, pot, melon, iron, puppet, sheets, texel };
}
