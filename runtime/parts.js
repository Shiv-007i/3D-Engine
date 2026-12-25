// Parts that many games need and that take long to get right: hulls of boats and ships, rocks, islands, railings, ropes. Only numbers, no files; hulls, rocks and islands have their colours in their points.
//   new THREE.Mesh(hull({ long: 24, wide: 7 }).geometry, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }))
// hull   { long, wide, deep, high, sheer, full, rake, wall, colours: { bottom, line, side, deck, inside, rim } }   the bow looks along +x,
//     the waterline is y = 0
//         gives { geometry, at(part) }: at(0 stern to 1 bow) = { x, y, half } is the deck there: put house, mast and rails on it. A dinghy
//             is 4 long, a trawler 24, a freighter 120
// rock   { size: [x, y, z], seed, cuts, colours: { low, high, wet, moss }, wet }   broken along planes like real stone. wet: up to this
//     height it is dark and wet
// island  { radius, high, flat, seed, boulders }
//     gives { geometry, top, shore }: a hill with a level place of radius flat at height top; shore is the radius ships must keep off
//     (ocean.shore)
// rail    (points: THREE.Vector3, { high, every, bars, thick })      posts and bars along a line of points; rope(a, b, { sag, thick })      hangs a little
import * as THREE from 'three';
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';

const { sin, cos, PI, min, max, pow, abs, hypot, sqrt, floor } = Math,
  clamp = (x, a = 0, b = 1) => min(b, max(a, x)),
  mix = (a, b, t) => a + (b - a) * t,
  smooth = (x) => {
    x = clamp(x);
    return x * x * (3 - 2 * x);
  };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z),
  C = (h) => new THREE.Color(h),
  dice = (seed) => {
    let s = (seed * 7919 + 13) % 2147483647;
    return () => (s = (s * 16807) % 2147483647) / 2147483647;
  };
const h3 = (x, y, z) => {
  const v = sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return v - floor(v);
};
const noise = (x, y, z) => {
  const i = floor(x),
    j = floor(y),
    k = floor(z),
    f = (t) => t * t * (3 - 2 * t),
    a = f(x - i),
    b = f(y - j),
    c = f(z - k);
  let s = 0;
  for (let n = 0; n < 8; n++)
    s +=
      h3(i + (n & 1), j + ((n >> 1) & 1), k + (n >> 2)) *
      (n & 1 ? a : 1 - a) *
      ((n >> 1) & 1 ? b : 1 - b) *
      (n >> 2 ? c : 1 - c);
  return s;
};

// a net of quads over a function of two numbers; every net has its own points, so colours meet in a sharp line
class Net {
  p = [];
  n = [];
  c = [];
  quad(a, b, c, d, colour) {
    this.tri(a, b, c, colour);
    this.tri(a, c, d, colour);
  }
  tri(a, b, c, colour) {
    const n = V().subVectors(b.p, a.p).cross(V().subVectors(c.p, a.p));
    if (n.lengthSq() < 1e-14) return;
    n.normalize();
    for (const v of [a, b, c]) {
      const m = v.n ?? n;
      this.p.push(...v.p.toArray());
      this.n.push(m.x, m.y, m.z);
      this.c.push(colour.r, colour.g, colour.b);
    }
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    for (const [k, v] of [
      ['position', this.p],
      ['normal', this.n],
      ['color', this.c],
    ])
      g.setAttribute(k, new THREE.Float32BufferAttribute(v, 3));
    return g;
  }
}

export function hull({
  long = 24,
  wide = 7,
  deep = wide * 0.36,
  high = wide * 0.3,
  sheer = 0.9,
  full = 0.8,
  rake = 0.16,
  wall = 0.9,
  stations = 44,
  colours = {},
} = {}) {
  const c = Object.fromEntries(
      Object.entries({
        bottom: '#6e2018',
        line: '#e9e2d0',
        side: '#17304a',
        deck: '#8b6a48',
        inside: '#d9d3c4',
        rim: '#4a2f1d',
        ...colours,
      }).map(([k, v]) => [k, C(v)]),
    ),
    stripe = high * 0.16,
    net = new Net();
  const bow = (t) => pow(clamp((t - 0.42) / 0.58), 2.1),
    half = (t) => (wide / 2) * mix(full, 1, smooth(t / 0.38)) * sqrt(max(0, 1 - pow(bow(t), 1.35))),
    keel = (t) => -deep * mix(0.45, 1, smooth(t / 0.3)) * (1 - pow(clamp((t - 0.8) / 0.2), 2) * 0.82),
    edge = (t) => high * (1 + sheer * pow(clamp((t - 0.35) / 0.65), 2) + sheer * 0.28 * pow(clamp((0.3 - t) / 0.3), 2));
  // one point of the skin: t from stern to bow, y its height. Full and round amidships, sharp and flared at the bow
  const point = (t, y, side) => {
    const k = keel(t),
      e = edge(t),
      s = clamp((y - k) / (e - k)),
      b = smooth((t - 0.45) / 0.55),
      round = pow(1 - pow(1 - s, mix(3.4, 1.5, b)), mix(0.62, 1.15, b));
    return V((t - 0.5) * long + rake * long * pow(t, 7) * (s - 0.35), y, side * half(t) * round);
  };
  const normal = (t, y, side) => {
    const d = 0.004,
      k = keel(t),
      e = edge(t),
      q = (e - k) * 0.01,
      y0 = clamp(y, k + q, e - q),
      t0 = clamp(t, d, 1 - d * 2),
      n = V()
        .subVectors(point(t0 + d, y0, side), point(t0 - d, y0, side))
        .cross(V().subVectors(point(t0, y0 + q, side), point(t0, y0 - q, side)))
        .multiplyScalar(side);
    return n.lengthSq() < 1e-16 ? V(1, 0, 0) : n.normalize();
  };
  const T = Array.from({ length: stations + 1 }, (_, i) => 1 - pow(1 - i / stations, 1.35)),
    at = (t, y, side) => ({ p: point(t, y, side), n: normal(t, y, side) }),
    bands = [
      [(t) => keel(t), () => 0, c.bottom, 9],
      [() => 0, () => stripe, c.line, 2],
      [() => stripe, (t) => edge(t), c.side, 8],
    ];
  for (const side of [1, -1])
    for (let i = 0; i < stations; i++)
      for (const [low, up, colour, rows] of bands)
        for (let r = 0; r < rows; r++) {
          const y = (t, k) => mix(min(low(t), up(t)), up(t), k / rows),
            q = [
              at(T[i], y(T[i], r), side),
              at(T[i + 1], y(T[i + 1], r), side),
              at(T[i + 1], y(T[i + 1], r + 1), side),
              at(T[i], y(T[i], r + 1), side),
            ];
          if (side > 0) net.quad(...q, colour);
          else net.quad(q[1], q[0], q[3], q[2], colour);
        }
  // the stern is a closed plate, so nobody looks into the ship
  for (const [low, up, colour, rows] of bands)
    for (let r = 0; r < rows; r++) {
      const a = mix(low(0), up(0), r / rows),
        b = mix(low(0), up(0), (r + 1) / rows),
        f = (y, s) => ({ p: point(0, y, s) });
      net.quad(f(a, -1), f(a, 1), f(b, 1), f(b, -1), colour);
    }
  // deck, inner wall and a wooden rim on top
  const thick = wide * 0.022,
    floorY = (t) => edge(t) - wall,
    inner = (t, y, side, more = 0) => {
      const p = point(t, max(y, keel(t) * 0.2), side);
      p.y = y;
      p.z -= side * min(abs(p.z), thick + more);
      return { p };
    };
  for (let i = 0; i < stations; i++) {
    const a = T[i],
      b = T[i + 1];
    net.quad(inner(a, floorY(a), 1), inner(b, floorY(b), 1), inner(b, floorY(b), -1), inner(a, floorY(a), -1), c.deck);
    for (const s of [1, -1]) {
      const q = [inner(a, floorY(a), s), inner(a, edge(a), s), inner(b, edge(b), s), inner(b, floorY(b), s)];
      if (s > 0) net.quad(q[0], q[1], q[2], q[3], c.inside);
      else net.quad(q[3], q[2], q[1], q[0], c.inside);
      const h = wide * 0.02,
        out = (t, y) => {
          const p = point(t, edge(t), s);
          p.y = y;
          p.z += s * thick * 0.8;
          return { p };
        },
        r = [
          out(a, edge(a) + h),
          out(b, edge(b) + h),
          inner(b, edge(b) + h, s, thick),
          inner(a, edge(a) + h, s, thick),
        ],
        w = [out(a, edge(a) - h), out(b, edge(b) - h), out(b, edge(b) + h), out(a, edge(a) + h)];
      if (s > 0) {
        net.quad(...r, c.rim);
        net.quad(...w, c.rim);
      } else {
        net.quad(r[1], r[0], r[3], r[2], c.rim);
        net.quad(w[1], w[0], w[3], w[2], c.rim);
      }
    }
  }
  {
    const y = floorY(0),
      e = edge(0),
      h = wide * 0.02,
      f = (yy, s, x = thick) => {
        const p = inner(0, yy, s).p;
        p.x += x;
        return { p };
      };
    net.quad(f(y, 1), f(y, -1), f(e, -1), f(e, 1), c.inside);
    net.quad(f(e + h, 1, -thick), f(e + h, 1, thick * 2), f(e + h, -1, thick * 2), f(e + h, -1, -thick), c.rim);
  }
  return {
    geometry: net.geometry(),
    long,
    wide,
    at: (t) => {
      const p = point(t, edge(t), 1);
      return { x: p.x, y: floorY(t), rim: edge(t), half: max(0, p.z - thick) };
    },
  };
}

function stone(size, seed, cuts, detail, colours, wet, level = null, flat = 0) {
  const next = dice(seed),
    planes = Array.from({ length: cuts }, () => {
      const a = next() * 2 * PI,
        y = next() * 1.7 - 0.7,
        r = sqrt(max(0, 1 - min(1, y * y)));
      return [V(cos(a) * r, y, sin(a) * r).normalize(), 0.55 + next() * 0.38];
    }),
    g = new THREE.IcosahedronGeometry(1, detail),
    p = g.attributes.position,
    d = V(),
    col = [],
    c = Object.fromEntries(Object.entries(colours).map(([k, v]) => [k, C(v)]));
  for (let i = 0; i < p.count; i++) {
    d.fromBufferAttribute(p, i).normalize();
    let r = 1;
    for (const [n, far] of planes) {
      const k = d.dot(n);
      if (k > 0.05) r = min(r, far / k);
    }
    const o = seed * 3.1,
      rough =
        (noise(d.x * 3 + o, d.y * 3, d.z * 3) - 0.5) * 0.09 + (noise(d.x * 7 + o, d.y * 15, d.z * 7) - 0.5) * 0.045;
    r *= 1 + rough;
    let y = d.y * r * size[1];
    // the level place in the middle of an island, with a soft edge
    if (flat && y > 0)
      y = mix(y, level, smooth(1 - (hypot(d.x * r * size[0], d.z * r * size[2]) - flat) / (flat * 0.8)));
    if (level !== null) y = min(y, level + (noise(d.x * 5, 1, d.z * 5) - 0.5) * size[1] * 0.02);
    p.setXYZ(i, d.x * r * size[0], y, d.z * r * size[2]);
  }
  g.deleteAttribute('uv');
  const n = toCreasedNormals(g, 0.42); // smooth on a broken face, sharp where two of them meet
  const q = n.attributes.position,
    m = n.attributes.normal;
  // the colour of a face: layers of stone, moss where rain stays, dark where the sea reaches
  for (let i = 0; i < q.count; i++) {
    const x = q.getX(i),
      y = q.getY(i),
      z = q.getZ(i),
      s = 2.2 / max(...size),
      k = C(0)
        .copy(c.low)
        .lerp(c.high, clamp(noise(x * s * 2 + seed, y * s * 6, z * s * 2) * 1.5 - 0.3));
    k.multiplyScalar(0.8 + 0.4 * noise(x * s * 7, y * s * 16, z * s * 7));
    k.lerp(c.moss, smooth((m.getY(i) - 0.62) * 5) * smooth((noise(x * s * 3, 5, z * s * 3) - 0.4) * 4) * 0.8);
    if (wet !== null) k.lerp(c.wet, smooth(1 - (y - wet) / (size[1] * 0.18 + 0.2)) * 0.9);
    col.push(k.r, k.g, k.b);
  }
  n.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return n;
}
const STONE = { low: '#4b4a48', high: '#8d877c', wet: '#1b1f20', moss: '#5d6238' };
export const rock = ({ size = [1, 0.7, 1], seed = 1, cuts = 16, detail = 9, colours = {}, wet = null } = {}) =>
  stone(size, seed, cuts, detail, { ...STONE, ...colours }, wet);

export function island({ radius = 24, high = 8, flat = radius * 0.35, seed = 1, boulders = 26, colours = {} } = {}) {
  const next = dice(seed + 5),
    c = { ...STONE, ...colours },
    list = [stone([radius, high * 1.5, radius * 0.86], seed, 26, 26, c, 0.6, high, flat)];
  let shore = radius;
  for (let i = 0; i < boulders; i++) {
    const a = (i / boulders) * 2 * PI + next() * 0.3,
      s = radius * mix(0.09, 0.24, next() ** 2),
      r = radius * mix(0.74, 1.08, next());
    shore = max(shore, r + s);
    const g = stone([s * mix(0.8, 1.3, next()), s * mix(0.6, 1.1, next()), s], seed * 31 + i, 13, 7, c, 0.6 - s * 0.1);
    g.rotateY(next() * 6.28);
    g.translate(cos(a) * r, s * mix(-0.1, 0.3, next()), sin(a) * r * 0.9);
    list.push(g);
  }
  return { geometry: mergeGeometries(list), top: high, shore: shore * 1.02, flat };
}

const pole = (a, b, r, n = 6) => {
    const d = V().subVectors(b, a),
      g = new THREE.CylinderGeometry(r, r, d.length(), n, 1);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize()));
    g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
    return g;
  },
  vec = (p) => (p.isVector3 ? p : V(...p));
export function rail(points, { high = 1, every = 1.2, bars = 2, thick = 0.025 } = {}) {
  const p = points.map(vec).filter((q, i, all) => !i || q.distanceTo(all[i - 1]) > 1e-6),
    up = V(0, high, 0),
    list = [];
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[i],
      b = p[i + 1],
      n = max(1, Math.round(a.distanceTo(b) / every));
    for (let k = i ? 1 : 0; k <= n; k++) {
      const q = a.clone().lerp(b, k / n);
      list.push(pole(q, q.clone().add(up), thick));
    }
    for (let k = 1; k <= bars; k++) {
      const h = up.clone().multiplyScalar(k / bars);
      list.push(pole(a.clone().add(h), b.clone().add(h), k === bars ? thick * 1.3 : thick * 0.7));
    }
  }
  return mergeGeometries(list);
}
export function rope(a, b, { sag = 0.03, thick = 0.02, parts = 10 } = {}) {
  a = vec(a);
  b = vec(b);
  const far = a.distanceTo(b),
    p = Array.from({ length: parts + 1 }, (_, i) => {
      const t = i / parts,
        q = a.clone().lerp(b, t);
      q.y -= 4 * t * (1 - t) * far * sag;
      return q;
    });
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), parts * 2, thick, 5);
}
