// Cuts gears, plates, bridges, rings, rods and springs out of numbers: closed parts with a small bright slope on every edge. Used by templates/machine.
//   const gear = new THREE.Mesh(wheel(48, 0.1, 0, 0.2, { arms: 5 }), brass);
//       48 teeth, their size, where it begins, how thick. Every part is a geometry that lies in x and y, z is its thickness
// parts   slab(outline, holes, z0, z1), poured(shape, box, z0, z1) for soft forms, wheel, pinion, rod, lathe(profile), spiral (a spring;
//     open below)
// outlines  circle, teeth, windows (the holes between the arms of a wheel), at(degrees, r)
// shapes    for poured: bar, disc, joined with soft, cut with minus
// helpers   join(list), move(g, x, y, z), pitch and mesh: how far apart two wheels stand and how they must be turned to fit
import * as THREE from 'three';

const { PI, sin, cos, hypot, max, min, sqrt, floor, ceil, abs } = Math;
export const at = (degrees, r, x = 0, y = 0) => [x + cos((degrees * PI) / 180) * r, y + sin((degrees * PI) / 180) * r];
export const circle = (r, x = 0, y = 0, n = max(20, ceil(r * 14))) =>
  Array.from({ length: n }, (_, i) => [x + cos((i / n) * 2 * PI) * r, y + sin((i / n) * 2 * PI) * r]);
const area = (p) =>
  p.reduce((s, [x, y], i) => {
    const [u, v] = p[(i + 1) % p.length];
    return s + x * v - u * y;
  }, 0) / 2;
const turned_ = (p, left) => (area(p) > 0 === left ? p : [...p].reverse());

function build(position, normal, index) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  g.setIndex(index);
  return g;
}
export function join(list) {
  const position = [],
    normal = [],
    index = [];
  for (const g of list) {
    const from = position.length / 3;
    for (const v of g.attributes.position.array) position.push(v);
    for (const v of g.attributes.normal.array) normal.push(v);
    for (const i of g.index.array) index.push(i + from);
  }
  return build(position, normal, index);
}
export const move = (g, x = 0, y = 0, z = 0) => g.translate(x, y, z);

// a plate with holes, its edges broken by a small slope: the thin bright line round every part of a good watch
export function slab(outline, holes, z0, z1, slope = 0.06) {
  const position = [],
    normal = [],
    index = [],
    put = (x, y, z, a, b, c) => {
      position.push(x, y, z);
      normal.push(a, b, c);
      return position.length / 3 - 1;
    },
    rings = [turned_(outline, true), ...holes.map((h) => turned_(h, false))],
    inner = [],
    k = Math.SQRT1_2;
  for (const p of rings) {
    const n = p.length,
      way = p.map(([x, y], i) => {
        const [u, v] = p[(i + 1) % n],
          l = hypot(u - x, v - y) || 1;
        return [(v - y) / l, (x - u) / l];
      }),
      set = [];
    for (let i = 0; i < n; i++) {
      const a = way[(i + n - 1) % n],
        b = way[i],
        d = a[0] * b[0] + a[1] * b[1],
        m = [a[0] + b[0], a[1] + b[1]],
        l = hypot(...m) || 1,
        reach = min(2.2, 1 / max(0.2, sqrt(max(0, (1 + d) / 2)))),
        soft = d > 0.86,
        mid = [m[0] / l, m[1] / l];
      set.push({
        at: p[i],
        in: [p[i][0] - mid[0] * slope * reach, p[i][1] - mid[1] * slope * reach],
        a: soft ? mid : a,
        b: soft ? mid : b,
      });
    }
    inner.push(set.map((s) => new THREE.Vector2(...s.in)));
    for (let i = 0; i < n; i++) {
      const s = set[i],
        t = set[(i + 1) % n],
        strip = (p0, p1, za, q0, q1, zb, u, v, nz) => {
          const f = nz ? k : 1,
            a = put(...p0, za, u[0] * f, u[1] * f, nz * k),
            b = put(...p1, za, v[0] * f, v[1] * f, nz * k),
            c = put(...q0, zb, u[0] * f, u[1] * f, nz * k),
            d = put(...q1, zb, v[0] * f, v[1] * f, nz * k);
          index.push(a, b, c, b, d, c);
        };
      strip(s.in, t.in, z0, s.at, t.at, z0 + slope, s.b, t.a, -1);
      strip(s.at, t.at, z0 + slope, s.at, t.at, z1 - slope, s.b, t.a, 0);
      strip(s.at, t.at, z1 - slope, s.in, t.in, z1, s.b, t.a, 1);
    }
  }
  const faces = THREE.ShapeUtils.triangulateShape(inner[0], inner.slice(1)),
    all = inner.flat();
  for (const [z, d] of [
    [z1, 1],
    [z0, -1],
  ]) {
    const from = position.length / 3;
    for (const v of all) put(v.x, v.y, z, 0, 0, d);
    for (const [a, b, c] of faces) {
      const [u, v, w] = [all[a], all[b], all[c]],
        left = (v.x - u.x) * (w.y - u.y) - (v.y - u.y) * (w.x - u.x) > 0;
      index.push(from + a, ...(left === d > 0 ? [from + b, from + c] : [from + c, from + b]));
    }
  }
  return build(position, normal, index);
}

// a part from the lathe: [radius, z] from corner to corner, every face with its own hard edge. round: soft over the corners
export function lathe(profile, n = 96, round = false) {
  const position = [],
    normal = [],
    index = [],
    faces = [];
  for (let i = 0; i < profile.length - 1; i++) {
    const [r, z] = profile[i],
      [s, w] = profile[i + 1],
      l = hypot(s - r, w - z) || 1;
    faces.push([(w - z) / l, (r - s) / l]);
  }
  const soft = (i) => {
    const a = faces[max(0, i - 1)],
      b = faces[min(faces.length - 1, i)],
      l = hypot(a[0] + b[0], a[1] + b[1]) || 1;
    return [(a[0] + b[0]) / l, (a[1] + b[1]) / l];
  };
  faces.forEach((f, i) => {
    const p = profile[i],
      q = profile[i + 1],
      u = round ? soft(i) : f,
      v = round ? soft(i + 1) : f,
      from = position.length / 3;
    for (let j = 0; j <= n; j++) {
      const c = cos((j / n) * 2 * PI),
        s = sin((j / n) * 2 * PI);
      position.push(p[0] * c, p[0] * s, p[1], q[0] * c, q[0] * s, q[1]);
      normal.push(u[0] * c, u[0] * s, u[1], v[0] * c, v[0] * s, v[1]);
    }
    for (let j = 0; j < n; j++) {
      const a = from + j * 2;
      index.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
  });
  return build(position, normal, index);
}
export const rod = (r, z0, z1, n = 20) =>
  lathe(
    [
      [0, z0],
      [r * 0.7, z0],
      [r, z0 + r * 0.3],
      [r, z1 - r * 0.3],
      [r * 0.7, z1],
      [0, z1],
    ],
    n,
  );

// teeth: size is the "module", the pitch circle divided by the number of teeth. Two wheels with the same size run in each other
export const pitch = (teeth, size) => (teeth * size) / 2;
export function teeth(count, size) {
  const r = pitch(count, size),
    out = [];
  for (let i = 0; i < count; i++)
    for (const [a, d] of [
      [-0.29, -1.25],
      [-0.25, -0.1],
      [-0.17, 0.55],
      [-0.06, 0.95],
      [0.06, 0.95],
      [0.17, 0.55],
      [0.25, -0.1],
      [0.29, -1.25],
    ])
      out.push(at(((i + a) / count) * 360, r + d * size));
  return out;
}
// windows between the arms of a wheel
export function windows(arms, inside, outside, width, lean = 0) {
  return Array.from({ length: arms }, (_, i) => {
    const p = [],
      a0 = (i / arms) * 360,
      a1 = ((i + 1) / arms) * 360,
      edge = (r) => (Math.asin(min(1, width / 2 / r)) * 180) / PI,
      N = 14;
    for (let j = 0; j <= N; j++)
      p.push(at(a0 + edge(outside) + lean + ((a1 - a0 - 2 * edge(outside)) * j) / N, outside));
    for (let j = N; j >= 0; j--) p.push(at(a0 + edge(inside) + ((a1 - a0 - 2 * edge(inside)) * j) / N, inside));
    return p;
  });
}
export const wheel = (
  count,
  size,
  z,
  thick,
  { arms = 5, hub = 1, rim = 0.62, width = 0.42, lean = 0, hole = 0.2 } = {},
) =>
  slab(
    teeth(count, size),
    [...windows(arms, hub, pitch(count, size) - 1.25 * size - rim, width, lean), circle(hole)],
    z,
    z + thick,
    0.045,
  );
export const pinion = (count, size, z, long) => slab(teeth(count, size), [], z, z + long, 0.03);
// how far wheel B must be turned so that its teeth stand in the gaps of A, which is turned by 0. way: direction from A to B, in radians
export const mesh = (a, b, way) => ((0.5 + (way * a) / (2 * PI)) * (2 * PI)) / b + way + PI;

// free shapes: soft unions of rounded bars, as if poured and then filed by hand
export const bar =
  (a, b, r0, r1 = r0) =>
  (x, y) => {
    const px = x - a[0],
      py = y - a[1],
      bx = b[0] - a[0],
      by = b[1] - a[1],
      h = min(1, max(0, (px * bx + py * by) / (bx * bx + by * by || 1)));
    return hypot(px - bx * h, py - by * h) - r0 - (r1 - r0) * h;
  };
export const disc = (c, r) => (x, y) => hypot(x - c[0], y - c[1]) - r;
export const soft =
  (k, ...f) =>
  (x, y) => {
    let d = f[0](x, y);
    for (let i = 1; i < f.length; i++) {
      const e = f[i](x, y),
        h = max(0, k - abs(d - e)) / k;
      d = min(d, e) - (h * h * k) / 4;
    }
    return d;
  };
export const minus =
  (f, ...cut) =>
  (x, y) =>
    max(f(x, y), ...cut.map((c) => -c(x, y)));
export function poured(f, [x0, y0, x1, y1], z0, z1, slope = 0.1, step = 0.16) {
  const nx = ceil((x1 - x0) / step),
    ny = ceil((y1 - y0) / step),
    v = [];
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) v.push(f(x0 + i * step, y0 + j * step) || 1e-9);
  // walk along the zero line from cell to cell, solid on the left
  const next = new Map(),
    spot = new Map(),
    V = (i, j) => v[j * (nx + 1) + i],
    point = (i, j, across) => {
      const key = `${i},${j},${across ? 1 : 0}`;
      if (!spot.has(key)) {
        const a = V(i, j),
          b = across ? V(i + 1, j) : V(i, j + 1),
          t = a / (a - b);
        spot.set(key, [x0 + (i + (across ? t : 0)) * step, y0 + (j + (across ? 0 : t)) * step]);
      }
      return key;
    };
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      const a = V(i, j) < 0,
        b = V(i + 1, j) < 0,
        c = V(i + 1, j + 1) < 0,
        d = V(i, j + 1) < 0,
        ways = [];
      if (a === b && b === c && c === d) continue;
      const corner = [a, b, c, d],
        edge = [
          () => point(i, j, true),
          () => point(i + 1, j, false),
          () => point(i, j + 1, true),
          () => point(i, j, false),
        ];
      // leaves the solid at an edge where the next corner is empty, comes back where it is solid again
      for (let e = 0; e < 4; e++)
        if (corner[e] && !corner[(e + 1) % 4]) {
          let g = (e + 1) % 4;
          while (!(!corner[g] && corner[(g + 1) % 4])) g = (g + 1) % 4;
          ways.push([edge[e](), edge[g]()]);
        }
      for (const [p, q] of ways) next.set(p, q);
    }
  const loops = [];
  while (next.size) {
    const start = next.keys().next().value,
      loop = [];
    let k = start;
    while (next.has(k)) {
      loop.push(spot.get(k));
      const n = next.get(k);
      next.delete(k);
      k = n;
    }
    if (loop.length > 8) loops.push(tidy(loop));
  }
  loops.sort((a, b) => abs(area(b)) - abs(area(a)));
  return slab(loops[0], loops.slice(1), z0, z1, slope);
}
// rounds off the steps of the grid, then drops points that lie on a straight line
function tidy(p) {
  for (let r = 0; r < 2; r++)
    p = p.map((q, i) => {
      const a = p[(i + p.length - 1) % p.length],
        b = p[(i + 1) % p.length];
      return [(a[0] + 2 * q[0] + b[0]) / 4, (a[1] + 2 * q[1] + b[1]) / 4];
    });
  const out = [];
  let last = p.at(-1);
  p.forEach((q, i) => {
    const b = p[(i + 1) % p.length],
      l = hypot(b[0] - last[0], b[1] - last[1]) || 1,
      off = abs((q[0] - last[0]) * (b[1] - last[1]) - (q[1] - last[1]) * (b[0] - last[0])) / l;
    if (off > 0.0035 || hypot(q[0] - last[0], q[1] - last[1]) > 0.9) {
      out.push(q);
      last = q;
    }
  });
  return out;
}
// a flat ribbon wound into a spiral. aAlong: 0 inside, 1 outside, so that a shader can wind it up
export function spiral(r0, r1, turns, z, high, thick, last = 0) {
  const position = [],
    normal = [],
    index = [],
    along = [],
    n = ceil(turns * 56);
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      a = t * turns * 2 * PI + last,
      r = r0 + (r1 - r0) * t,
      c = cos(a),
      s = sin(a);
    for (const [d, h, u, w] of [
      [thick, high, 1, 0],
      [thick, 0, 1, 0],
      [-thick, 0, -1, 0],
      [-thick, high, -1, 0],
      [-thick, high, 0, 1],
      [thick, high, 0, 1],
    ]) {
      position.push((r + d / 2) * c, (r + d / 2) * s, z + h);
      normal.push(u * c, u * s, w);
      along.push(t);
    }
    if (i < n)
      for (let k = 0; k < 6; k += 2) {
        const q = i * 6 + k;
        index.push(q, q + 1, q + 6, q + 1, q + 7, q + 6);
      }
  }
  const g = build(position, normal, index);
  g.setAttribute('aAlong', new THREE.Float32BufferAttribute(along, 1));
  return g;
}
