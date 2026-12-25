// A small town seen from above: streets on a grid, houses, shops with awnings, a park, a market, trees, lamps, windows that light up one after another. For isometric pages and for games (delivery, city building, tower defence).
//   const town = createTown({ blocks: [5, 5], seed: 3 });  scene.add(town.object);      metres; the middle of the town is 0, 0
//   town.night(0 to 1);  town.places   [{ id, kind: 'home' or 'shop', name, street, number, door: [x, z], stop, high }]
//   town.route(from.stop, to.stop)
//       the shortest way on open streets: { length, at(metres) -> { x, z, turn }, points }, or null if there is none. lane: how far right
//       of the middle one drives
//   town.solids   what one can bump into, for drive.js: boxes { x, z, hx, hz } and posts { x, z, r }
//   town.close(i, j, k, l, true)
//       closes the street between the crossings (i, j) and (k, l);  town.pick(raycaster) -> the place under the mouse, or null
// Isometric look: a lens of 7 to 9 degrees from far away, 45 degrees or more from above; from a lower place the houses hide the streets.
//     Set stage.camera.near to a third of the distance, or thin things flicker
import * as THREE from 'three';

const { sin, cos, PI, min, max, abs, floor, hypot, round, atan2 } = Math,
  M = () => new THREE.Matrix4(),
  C = (c) => new THREE.Color(c);
export const DAY = {
  road: '#62708a',
  line: '#f3f6fa',
  pave: '#dfe6ec',
  kerb: '#b9c5d1',
  grass: '#86c96f',
  earth: '#c98f62',
  deep: '#8d5a3e',
  water: '#5cc3e8',
  walls: ['#ffffff', '#ff8163', '#ffc94a', '#2fb0a2', '#6fa8ff', '#ffb9c6', '#f4f0ff'],
  roofs: ['#d4483a', '#33466b', '#8a4a7d', '#e06b3c'],
  leaf: ['#4fae5b', '#6fc45c', '#2f8f5f', '#9bd35a'],
  trunk: '#8a5a3c',
  frame: '#ffffff',
  glass: '#86b7d6',
  glow: '#ffc766',
  awnings: ['#ff4d3d', '#1f7ae0', '#0f9d76', '#f2a100'],
};
const NEON = ['#ff3f8e', '#2fe6ff', '#ffb52e', '#7dff6a', '#b46bff'];
const STREETS = [
    'Mill Lane',
    'Foundry Street',
    'Swan Street',
    'Copper Row',
    'Harbour Road',
    'Linden Street',
    'Kiln Street',
    'Station Road',
    'Orchard Way',
    'Glass Street',
    'Tanner Row',
    'Bell Street',
    'Weir Lane',
    'Chapel Road',
  ],
  SHOPS = [
    'Bakery',
    'Bicycles',
    'Books',
    'Flowers',
    'Pharmacy',
    'Noodles',
    'Records',
    'Coffee',
    'Cheese',
    'Paper',
    'Plants',
    'Tailor',
  ];

export const dice = (seed) => {
  let s = (seed * 48271 + 11) % 2147483647 || 1;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
};
// many small coloured pieces, one mesh
export function pile() {
  const p = [],
    n = [],
    c = [],
    w = [],
    v = new THREE.Vector3(),
    m3 = new THREE.Matrix3(),
    col = C(),
    memory = new Map(),
    box = new THREE.BoxGeometry(1, 1, 1).toNonIndexed(),
    own = {
      add(geometry, colour, matrix, when = 0) {
        let g = memory.get(geometry);
        if (!g) memory.set(geometry, (g = geometry.index ? geometry.toNonIndexed() : geometry));
        const a = g.attributes.position,
          b = g.attributes.normal;
        col.set(colour);
        m3.getNormalMatrix(matrix);
        for (let i = 0; i < a.count; i++) {
          v.fromBufferAttribute(a, i).applyMatrix4(matrix);
          p.push(v.x, v.y, v.z);
          v.fromBufferAttribute(b, i).applyMatrix3(m3).normalize();
          n.push(v.x, v.y, v.z);
          c.push(col.r, col.g, col.b);
          w.push(when);
        }
        return own;
      },
      box(colour, x, y, z, sx, sy, sz, base = null, turn = 0, when = 0) {
        const m = M()
          .makeRotationY(turn)
          .setPosition(x, y, z)
          .scale(new THREE.Vector3(sx, sy, sz));
        return own.add(box, colour, base ? m.premultiply(base) : m, when);
      },
      get empty() {
        return !p.length;
      },
      geometry() {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
        g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
        g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
        g.setAttribute('when', new THREE.Float32BufferAttribute(w, 1));
        g.computeBoundingSphere();
        return g;
      },
    };
  return own;
}
const prism = () => {
  const s = new THREE.Shape([new THREE.Vector2(-0.5, 0), new THREE.Vector2(0.5, 0), new THREE.Vector2(0, 1)]);
  return new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5);
};
const disc = (r, n = 24) => new THREE.CylinderGeometry(r, r, 1, n);

// a way with round corners through points [[x, z], ...]; at(d) tells where one is after d metres
export function track(points, radius = 1.6) {
  const out = [points[0]];
  for (let i = 1; i < points.length - 1; i++) {
    const [a, b, c] = [points[i - 1], points[i], points[i + 1]],
      la = hypot(a[0] - b[0], a[1] - b[1]),
      lc = hypot(c[0] - b[0], c[1] - b[1]),
      r = min(radius, la * 0.45, lc * 0.45);
    if (r < 0.05) {
      out.push(b);
      continue;
    }
    const s = [b[0] + ((a[0] - b[0]) / la) * r, b[1] + ((a[1] - b[1]) / la) * r],
      e = [b[0] + ((c[0] - b[0]) / lc) * r, b[1] + ((c[1] - b[1]) / lc) * r];
    for (let k = 0; k <= 8; k++) {
      const t = k / 8,
        u = 1 - t;
      out.push([u * u * s[0] + 2 * u * t * b[0] + t * t * e[0], u * u * s[1] + 2 * u * t * b[1] + t * t * e[1]]);
    }
  }
  out.push(points.at(-1));
  const way = out.filter((p, i) => !i || hypot(p[0] - out[i - 1][0], p[1] - out[i - 1][1]) > 1e-3);
  if (way.length < 2) way.push([way[0][0] + 0.01, way[0][1]]);
  const far = [0];
  for (let i = 1; i < way.length; i++)
    far.push(far[i - 1] + hypot(way[i][0] - way[i - 1][0], way[i][1] - way[i - 1][1]));
  return {
    points: way,
    far,
    length: far.at(-1),
    at(d) {
      d = min(max(d, 0), far.at(-1));
      let a = 0,
        b = far.length - 1;
      while (b - a > 1) {
        const m = (a + b) >> 1;
        if (far[m] <= d) a = m;
        else b = m;
      }
      const t = (d - far[a]) / (far[b] - far[a] || 1),
        dx = way[b][0] - way[a][0],
        dz = way[b][1] - way[a][1];
      return { x: way[a][0] + dx * t, z: way[a][1] + dz * t, turn: atan2(dx, dz) };
    },
  };
}

export function createTown({
  blocks = [5, 5],
  pitch = 22,
  road = 6,
  seed = 3,
  colours = {},
  high = 3,
  park = null,
  market = null,
} = {}) {
  const [nx, nz] = blocks;
  if (!(nx > 0 && nz > 0)) throw new Error('town: blocks is [across, deep], for example [5, 5]');
  const K = { ...DAY, ...colours },
    r = dice(seed),
    one = (list) => list[floor(r() * list.length)],
    object = new THREE.Group(),
    solid = pile(),
    light = pile(),
    X = (i) => (i - nx / 2) * pitch,
    Z = (j) => (j - nz / 2) * pitch,
    pave = 1.7,
    inner = pitch - road,
    lot = (inner - pave * 2) / 2,
    places = [],
    solids = [],
    roofShape = prism(),
    blob = new THREE.IcosahedronGeometry(1, 2),
    tuft = new THREE.IcosahedronGeometry(1, 1),
    pole = disc(1, 8),
    ball = new THREE.SphereGeometry(1, 12, 8),
    pools = [],
    half = [(nx * pitch) / 2 + road / 2 + 2.2, (nz * pitch) / 2 + road / 2 + 2.2];
  park ??= [floor(nx / 2), floor(nz / 2)];
  market ??= [min(nx - 1, park[0] + 1), park[1]];
  // the ground: a slab cut out of the earth
  solid.box(K.pave, 0, -0.35, 0, half[0] * 2, 0.5, half[1] * 2);
  solid.box(K.earth, 0, -1.7, 0, half[0] * 2 - 0.02, 2.2, half[1] * 2 - 0.02);
  solid.box(K.deep, 0, -3.9, 0, half[0] * 2 - 0.04, 2.2, half[1] * 2 - 0.04);
  for (let i = 0; i <= nx; i++) solid.box(K.road, X(i), -0.09, 0, road, 0.02, nz * pitch + road);
  for (let j = 0; j <= nz; j++) solid.box(K.road, 0, -0.09, Z(j), nx * pitch + road, 0.021, road);
  const dash = (x, z, across) => solid.box(K.line, x, -0.07, z, across ? 1.5 : 0.16, 0.02, across ? 0.16 : 1.5),
    zebra = (x, z, across) => {
      for (let k = -3; k <= 3; k++)
        solid.box(
          K.line,
          x + (across ? 0 : k * 0.8),
          -0.07,
          z + (across ? k * 0.8 : 0),
          across ? 1.5 : 0.42,
          0.02,
          across ? 0.42 : 1.5,
        );
    };
  for (let i = 0; i <= nx; i++)
    for (let j = 0; j <= nz; j++) {
      if (j < nz) for (let k = 5.8; k < pitch - 5; k += 3) dash(X(i), Z(j) + k, false);
      if (i < nx) for (let k = 5.8; k < pitch - 5; k += 3) dash(X(i) + k, Z(j), true);
      if ((i + j) % 2 === 0) {
        if (i < nx) zebra(X(i) + road / 2 + 0.9, Z(j), true);
        if (j < nz) zebra(X(i), Z(j) + road / 2 + 0.9, false);
      }
    }
  const tree = (x, z, s = 1) => {
    solids.push({ x, z, r: 0.28 * s });
    const c = one(K.leaf),
      t = r() * 6;
    solid.add(
      pole,
      K.trunk,
      M()
        .makeScale(0.13 * s, 1.5 * s, 0.13 * s)
        .setPosition(x, 0.75 * s, z),
    );
    if (r() < 0.22) {
      for (let k = 0; k < 3; k++)
        solid.add(
          CONE,
          c,
          M()
            .makeScale((1.15 - k * 0.27) * s, 1.5 * s, (1.15 - k * 0.27) * s)
            .setPosition(x, (1.5 + k * 0.85) * s, z),
        );
      return;
    }
    for (const [a, b, d, q] of [
      [0, 2.2, 0, 1.15],
      [0.55, 1.9, 0.35, 0.8],
      [-0.5, 2.0, -0.35, 0.75],
    ])
      solid.add(
        a ? tuft : blob,
        C(c).offsetHSL(0, 0, (r() - 0.5) * 0.05),
        M()
          .makeRotationY(t)
          .scale(new THREE.Vector3(q * s, q * s * 0.92, q * s))
          .setPosition(x + (a * cos(t) + d * sin(t)) * s, b * s, z + (d * cos(t) - a * sin(t)) * s),
      );
  };
  const CONE = new THREE.ConeGeometry(1, 1, 10),
    lamp = (x, z, dx, dz) => {
      solids.push({ x, z, r: 0.16 });
      solid.add(pole, '#3b4660', M().makeScale(0.07, 3.4, 0.07).setPosition(x, 1.7, z));
      solid.box('#3b4660', x + dx * 0.4, 3.4, z + dz * 0.4, 0.1 + abs(dx) * 0.9, 0.1, 0.1 + abs(dz) * 0.9);
      light.add(
        ball,
        '#fff3d6',
        M()
          .makeScale(0.2, 0.14, 0.2)
          .setPosition(x + dx * 0.8, 3.28, z + dz * 0.8),
        0.12 + r() * 0.12,
      );
      pools.push([x + dx * 0.9, z + dz * 0.9]);
    };
  const bench = (b, x, z, t) => {
    solid.box('#b9774b', x, 0.45, z, 1.5, 0.1, 0.45, b, t);
    solid.box('#3b4660', x, 0.2, z, 1.2, 0.4, 0.1, b, t);
  };
  // a house looks to +z in its own space; base puts it in its place
  function house(b, w, d, floors, shop, name) {
    const wall = one(K.walls),
      roof = one(K.roofs),
      F = 2.5,
      h = floors * F + 0.4,
      flat = floors > 2 || r() < 0.3,
      put = (c, x, y, z, a, e, f) => solid.box(c, x, y, z, a, e, f, b);
    put(wall, 0, h / 2, 0, w, h, d);
    put(C(wall).multiplyScalar(0.82), 0, 0.2, 0, w + 0.1, 0.4, d + 0.1);
    const pane = (x, y, side, a = 0.85, e = 1.25) => {
      const deep = side === 0 || side === 2,
        s = side < 2 ? 1 : -1,
        at = (o) => (deep ? [x, y, s * (d / 2 + o)] : [s * (w / 2 + o), y, x]),
        dim = (q, t) => (deep ? [a + q, e + q, t] : [t, e + q, a + q]);
      solid.box(K.frame, ...at(0.02), ...dim(0.2, 0.08), b);
      light.box(K.glass, ...at(0.06), ...dim(0, 0.06), b, 0, r() < 0.72 ? 0.2 + r() * 0.7 : 9);
      solid.box(K.frame, ...at(0.1), ...(deep ? [a + 0.34, 0.09, 0.22] : [0.22, 0.09, a + 0.34]).map((q, i) => q), b);
    };
    for (const side of [0, 1, 2, 3]) {
      const wide = side % 2 ? d : w,
        n = max(1, floor(wide / 1.75));
      for (let f = 0; f < floors; f++)
        for (let k = 0; k < n; k++) {
          const x = (k - (n - 1) / 2) * (wide / n);
          if (f === 0 && side === 0 && (shop || k === 0)) continue;
          pane(x, f * F + 1.75, side);
        }
    }
    if (shop) {
      const c = one(K.awnings);
      solid.box('#26324a', 0, 1.2, d / 2 + 0.02, w - 0.5, 2.2, 0.08, b);
      light.box(K.glass, -0.45, 1.3, d / 2 + 0.07, w - 1.9, 1.7, 0.06, b, 0, 0.05 + r() * 0.1);
      light.box(K.glass, w / 2 - 0.75, 1.15, d / 2 + 0.07, 0.8, 1.95, 0.06, b, 0, 0.1);
      const n = 8,
        s = (w - 0.2) / n;
      for (let k = 0; k < n; k++) {
        const m = M()
          .makeRotationX(0.42)
          .setPosition((k + 0.5) * s - (w - 0.2) / 2, 2.55, d / 2 + 0.6)
          .scale(new THREE.Vector3(s, 0.08, 1.35));
        solid.add(BOX, k % 2 ? '#ffffff' : c, m.premultiply(b));
      }
      solid.box('#26324a', 0, 3.02, d / 2 + 0.06, w - 0.6, 0.5, 0.12, b);
      const bright = one(NEON);
      light.box(bright, 0, 3.02, d / 2 + 0.14, w - 0.95, 0.2, 0.05, b, 0, 20.05);
      for (const s of [-1, 1]) light.box(bright, s * (w / 2 - 0.12), 1.6, d / 2 + 0.05, 0.05, 2.6, 0.05, b, 0, 20.05);
      for (let k = 0; k < 3; k++)
        if (name === 'Flowers' || name === 'Plants' || r() < 0.3) {
          solid.box('#b9774b', -w / 2 + 0.6 + k * 0.8, 0.22, d / 2 + 0.75, 0.6, 0.44, 0.5, b);
          solid.add(
            blob,
            one([...K.leaf, '#ff5d8f', '#ffd23f']),
            M()
              .makeScale(0.32, 0.3, 0.28)
              .setPosition(-w / 2 + 0.6 + k * 0.8, 0.6, d / 2 + 0.75)
              .premultiply(b),
          );
        }
    } else {
      const n = max(1, floor(w / 1.75)),
        x = (-(n - 1) / 2) * (w / n);
      solid.box('#26324a', x, 1.1, d / 2 + 0.03, 1, 2.1, 0.1, b);
      solid.box(one(K.awnings), x, 1.05, d / 2 + 0.08, 0.8, 1.95, 0.06, b);
      solid.box(K.pave, x, 0.12, d / 2 + 0.4, 1.3, 0.24, 0.7, b);
      solid.box(K.frame, x, 2.35, d / 2 + 0.35, 1.4, 0.1, 0.7, b);
    }
    if (flat) {
      put(C(wall).multiplyScalar(0.9), 0, h + 0.18, d / 2 - 0.1, w, 0.5, 0.2);
      put(C(wall).multiplyScalar(0.9), 0, h + 0.18, -d / 2 + 0.1, w, 0.5, 0.2);
      put(C(wall).multiplyScalar(0.9), w / 2 - 0.1, h + 0.18, 0, 0.2, 0.5, d);
      put(C(wall).multiplyScalar(0.9), -w / 2 + 0.1, h + 0.18, 0, 0.2, 0.5, d);
      put('#c3ccd8', 0, h + 0.02, 0, w - 0.4, 0.06, d - 0.4);
      const q = r();
      if (q < 0.4) {
        put(K.grass, 0, h + 0.1, 0, w - 0.9, 0.12, d - 0.9);
        for (let k = 0; k < 3; k++)
          solid.add(
            tuft,
            one(K.leaf),
            M()
              .makeScale(0.5, 0.45, 0.5)
              .setPosition((r() - 0.5) * (w - 2), h + 0.45, (r() - 0.5) * (d - 2))
              .premultiply(b),
          );
      } else if (q < 0.7) {
        for (let k = 0; k < 3; k++) {
          const m = M()
            .makeRotationX(0.5)
            .setPosition(0, h + 0.5, (k - 1) * 1.3)
            .scale(new THREE.Vector3(w - 1.4, 0.08, 1));
          solid.add(BOX, '#24407a', m.premultiply(b));
        }
      } else {
        put('#e8edf2', w * 0.2, h + 0.5, -d * 0.15, 1.3, 0.9, 1.1);
        put('#9aa7b8', w * 0.2, h + 0.98, -d * 0.15, 0.9, 0.08, 0.8);
        put('#e8edf2', -w * 0.22, h + 0.9, d * 0.1, 1.5, 1.7, 1.5);
      }
      return h + 0.6;
    }
    const along = r() < 0.5,
      rh = 1.5 + r() * 0.7,
      m = M()
        .makeRotationY(along ? 0 : PI / 2)
        .setPosition(0, h, 0)
        .scale(along ? new THREE.Vector3(w + 0.6, rh, d + 0.5) : new THREE.Vector3(d + 0.6, rh, w + 0.5));
    solid.add(roofShape, roof, m.premultiply(b));
    put('#a8553f', (along ? 0.22 : 0.3) * w, h + rh * 0.8, -d * 0.22, 0.6, rh * 0.95, 0.6);
    put('#e8edf2', (along ? 0.22 : 0.3) * w, h + rh * 1.3, -d * 0.22, 0.72, 0.12, 0.72);
    return h + rh;
  }
  const BOX = new THREE.BoxGeometry(1, 1, 1),
    stopOf = (x, z, dir, i, j) =>
      dir === 0
        ? { a: [i, j + 1], b: [i + 1, j + 1], t: (x - X(i)) / pitch }
        : dir === 1
          ? { a: [i + 1, j], b: [i + 1, j + 1], t: (z - Z(j)) / pitch }
          : dir === 2
            ? { a: [i, j], b: [i + 1, j], t: (x - X(i)) / pitch }
            : { a: [i, j], b: [i, j + 1], t: (z - Z(j)) / pitch },
    names = [...SHOPS].sort(() => r() - 0.5);
  let shops = 0;
  for (let i = 0; i < nx; i++)
    for (let j = 0; j < nz; j++) {
      const cx = X(i) + pitch / 2,
        cz = Z(j) + pitch / 2;
      solid.box(K.kerb, cx, -0.05, cz, inner, 0.12, inner);
      solid.box(K.pave, cx, 0, cz, inner - 0.3, 0.06, inner - 0.3);
      for (const [sx, sz, dx, dz] of [
        [-1, 1, 0, 1],
        [1, -1, 1, 0],
      ])
        lamp(cx + sx * (inner / 2 - 0.5), cz + sz * (inner / 2 - 0.5), dx, dz);
      for (const [sx, sz] of [
        [0.02, 1],
        [1, 0.04],
        [-1, 0.02],
        [0, -1],
      ])
        if (r() < 0.6) tree(cx + sx * (inner / 2 - 0.75), cz + sz * (inner / 2 - 0.75), 0.62 + r() * 0.2);
      if (i === park[0] && j === park[1]) {
        const g = inner - pave * 2 + 0.6;
        solids.push({ x: cx, z: cz, r: 2.75 });
        solid.box(K.grass, cx, 0.05, cz, g, 0.12, g);
        solid.box('#f1d9a7', cx, 0.115, cz, 1.5, 0.02, g);
        solid.box('#f1d9a7', cx, 0.116, cz, g, 0.02, 1.5);
        solid.add(disc(2.7, 32), K.pave, M().makeScale(1, 0.24, 1).setPosition(cx, 0.14, cz));
        solid.add(disc(2.4, 32), K.water, M().makeScale(1, 0.24, 1).setPosition(cx, 0.17, cz));
        solid.add(disc(0.35, 16), K.pave, M().makeScale(1, 1.2, 1).setPosition(cx, 0.6, cz));
        solid.add(disc(0.95, 24), K.pave, M().makeScale(1, 0.16, 1).setPosition(cx, 1.2, cz));
        for (let k = 0; k < 11; k++) {
          const a = (k / 11) * 2 * PI + 0.3,
            d = 4.1 + r() * 1.3;
          const x = cos(a) * d,
            z = sin(a) * d;
          if (min(abs(x), abs(z)) > 1.1) tree(cx + x, cz + z, 0.95 + r() * 0.35);
        }
        bench(M().setPosition(cx, 0, cz), 1.7, 3.3, 0);
        bench(M().setPosition(cx, 0, cz), -3.3, 1.7, PI / 2);
        bench(M().setPosition(cx, 0, cz), 3.3, -1.7, PI / 2);
        continue;
      }
      if (i === market[0] && j === market[1]) {
        for (let a = 0; a < 3; a++)
          for (let b = 0; b < 2; b++) {
            const x = cx + (a - 1) * 3.6,
              z = cz + (b - 0.5) * 5,
              c = one(K.awnings);
            solids.push({ x, z, hx: 1.2, hz: 0.85 });
            solid.box('#b9774b', x, 0.5, z, 2.2, 0.9, 1.1);
            for (const [u, v] of [
              [-1, -1],
              [1, -1],
              [-1, 1],
              [1, 1],
            ])
              solid.box('#3b4660', x + u * 1.15, 1.2, z + v * 0.8, 0.08, 2.4, 0.08);
            for (let k = 0; k < 6; k++)
              solid.add(
                BOX,
                k % 2 ? '#ffffff' : c,
                M()
                  .makeRotationX(0.22)
                  .setPosition(x + (k - 2.5) * 0.43, 2.4, z)
                  .scale(new THREE.Vector3(0.43, 0.07, 2.2)),
              );
            for (let k = 0; k < 6; k++)
              solid.add(
                blob,
                one(['#ff5d3d', '#ffd23f', '#7bc950', '#ff8fab', '#a35cff']),
                M()
                  .makeScale(0.2, 0.17, 0.2)
                  .setPosition(x - 0.8 + k * 0.32, 1.03, z + 0.2 * (k % 2 ? 1 : -1)),
              );
          }
        tree(cx - 5.3, cz, 0.9);
        tree(cx + 5.3, cz, 0.9);
        continue;
      }
      solids.push({ x: cx, z: cz, hx: lot * 0.82, hz: 0.7 }, { x: cx, z: cz, hx: 0.7, hz: lot * 0.82 }); // the gaps between the houses are fenced: a yard one can be pushed into but not leave is a trap
      // four houses round a yard; those at the far side of the town may be higher: they hide nothing
      solid.box(K.grass, cx, 0.03, cz, inner - pave * 2, 0.06, inner - pave * 2);
      for (const [qx, qz] of [
        [-1, 1],
        [1, 1],
        [1, -1],
        [-1, -1],
      ]) {
        const dir = qz > 0 ? (qx > 0 && r() < 0.5 ? 1 : 0) : qx > 0 ? 1 : r() < 0.5 ? 2 : 3,
          w = lot - 0.35 - r() * 0.9,
          d = lot - 0.5 - r() * 0.7,
          far = (nx - i + nz - j) / (nx + nz),
          floors = max(1, min(high + (far > 0.75 ? 2 : 0), round(1 + r() * 1.3 + far * 1.6))),
          turn = [0, PI / 2, PI, -PI / 2][dir],
          hx = cx + (qx * lot) / 2,
          hz = cz + (qz * lot) / 2,
          out = lot / 2 - d / 2,
          fx = hx + sin(turn) * out,
          fz = hz + cos(turn) * out,
          shop = shops < names.length && dir < 2 && r() < 0.42,
          name = shop ? names[shops++] : null,
          b = M().makeRotationY(turn).setPosition(fx, 0.03, fz),
          side = dir % 2,
          top =
            (solids.push({ x: fx, z: fz, hx: (side ? d : w) / 2 + 0.05, hz: (side ? w : d) / 2 + 0.05 }),
            house(b, w, d, floors, shop, name)),
          dx = fx + sin(turn) * (d / 2 + 0.8),
          dz = fz + cos(turn) * (d / 2 + 0.8),
          line = dir === 0 ? j + 1 : dir === 2 ? j : dir === 1 ? nz + 1 + i + 1 : nz + 1 + i;
        places.push({
          id: places.length,
          kind: shop ? 'shop' : 'home',
          name,
          street: STREETS[line % STREETS.length],
          number: (dir % 2 ? j : i) * 8 + (qx > 0 ? 5 : 1) + (dir > 1 ? 1 : 0),
          door: [dx, dz],
          middle: [fx, fz],
          high: top,
          stop: stopOf(dx, dz, dir, i, j),
          box: new THREE.Box3(
            new THREE.Vector3(fx - lot / 2, 0, fz - lot / 2),
            new THREE.Vector3(fx + lot / 2, top, fz + lot / 2),
          ),
        });
      }
      if (r() < 0.7) tree(cx + (r() - 0.5) * 1.2, cz + (r() - 0.5) * 1.2, 0.8);
    }
  // strings of small lamps across the streets
  const garland = (x, z, along) => {
    for (let k = 0; k <= 12; k++) {
      const u = k / 12,
        o = (u - 0.5) * (road + 1.6);
      light.add(
        ball,
        NEON[(k + abs(round(x + z))) % 5],
        M()
          .makeScale(0.15, 0.18, 0.15)
          .setPosition(x + (along ? 0 : o), 4.9 - 1.1 * sin(u * PI), z + (along ? o : 0)),
        20.1,
      );
    }
  };
  for (let i = 0; i <= nx; i++) for (let j = 0; j < nz; j++) if (r() < 0.55) garland(X(i), Z(j) + 5 + r() * 12, false);
  for (let j = 0; j <= nz; j++) for (let i = 0; i < nx; i++) if (r() < 0.55) garland(X(i) + 5 + r() * 12, Z(j), true);
  const uNight = { value: 0 },
    stone = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 }),
    glass = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.25, metalness: 0.1 });
  glass.onBeforeCompile = (s) => {
    s.uniforms.uNight = uNight;
    s.uniforms.uGlow = { value: C(K.glow) };
    s.vertexShader = `attribute float when;varying float vWhen;\n${s.vertexShader}`.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\nvWhen=when;',
    );
    s.fragmentShader = `varying float vWhen;uniform float uNight;uniform vec3 uGlow;\n${s.fragmentShader}`.replace(
      '#include <emissivemap_fragment>',
      `
        float neon=step(15.,vWhen),w=vWhen-20.*neon,on=smoothstep(w,w+.05,uNight);
        totalEmissiveRadiance+=mix(uGlow*1.5,vColor.rgb*2.1+.12,neon)*on; diffuseColor.rgb*=1.-.8*on*(1.-neon);
      `,
    );
  };
  const body = new THREE.Mesh(solid.geometry(), stone),
    panes = new THREE.Mesh(light.geometry(), glass);
  body.castShadow = body.receiveShadow = true;
  panes.receiveShadow = true;
  object.add(body, panes);
  const poolMat = new THREE.ShaderMaterial({
      uniforms: { uNight, uGlow: { value: C(K.glow) } },
      vertexShader:
        'varying vec2 vP;void main(){vP=position.xz;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
      fragmentShader: `
          varying vec2 vP; uniform float uNight; uniform vec3 uGlow;
          void main(){
            float d=max(0.,1.-length(vP)); gl_FragColor=vec4(uGlow*d*d*.75*smoothstep(.15,.45,uNight),1.);
          }
        `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -8,
    }),
    pool = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 32).rotateX(-PI / 2), poolMat, pools.length);
  pools.forEach(([x, z], i) => pool.setMatrixAt(i, M().makeScale(4.2, 1, 4.2).setPosition(x, 0.09, z)));
  pool.frustumCulled = false;
  object.add(pool);

  const closed = new Set(),
    id = (a) => `${a[0]},${a[1]}`,
    key = (a, b) => [id(a), id(b)].sort().join('|'),
    inside = (a) => a[0] >= 0 && a[1] >= 0 && a[0] <= nx && a[1] <= nz,
    xz = (a) => [X(a[0]), Z(a[1])],
    spot = (s) => {
      const [p, q] = [xz(s.a), xz(s.b)];
      return [p[0] + (q[0] - p[0]) * s.t, p[1] + (q[1] - p[1]) * s.t];
    };
  // a closed street has a barrier in its middle: its houses are still reached from their own end, but nobody gets through
  function crossings(from, to) {
    const doors = (s) => (closed.has(key(s.a, s.b)) ? [s.t < 0.5 ? s.a : s.b] : [s.a, s.b]),
      start = doors(from),
      ends = doors(to),
      open = start.map((a) => ({ a, d: hypot(...spot(from).map((v, k) => v - xz(a)[k])), way: [a] })),
      done = new Set();
    let best = null;
    while (open.length) {
      open.sort((p, q) => p.d - q.d);
      const n = open.shift();
      if (best && n.d >= best.d) break;
      if (done.has(id(n.a))) continue;
      done.add(id(n.a));
      if (ends.some((e) => id(e) === id(n.a))) {
        const d = n.d + hypot(...spot(to).map((v, k) => v - xz(n.a)[k]));
        if (!best || d < best.d) best = { d, way: n.way };
      }
      for (const [u, v] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const b = [n.a[0] + u, n.a[1] + v];
        if (inside(b) && !closed.has(key(n.a, b)) && !done.has(id(b)))
          open.push({ a: b, d: n.d + pitch, way: [...n.way, b] });
      }
    }
    return best;
  }
  function route(from, to, { lane = 2.05 } = {}) {
    const same =
        key(from.a, from.b) === key(to.a, to.b) && (!closed.has(key(from.a, from.b)) || from.t < 0.5 === to.t < 0.5),
      best = same ? { way: [] } : crossings(from, to);
    if (!best) return null;
    const mid = [spot(from), ...best.way.map(xz), spot(to)].filter(
      (p, i, l) => !i || hypot(p[0] - l[i - 1][0], p[1] - l[i - 1][1]) > 0.01,
    );
    if (mid.length < 2) return track([mid[0], [mid[0][0] + 0.02, mid[0][1]]]);
    const n = mid.length,
      dirs = mid.slice(1).map((p, i) => {
        const l = hypot(p[0] - mid[i][0], p[1] - mid[i][1]);
        return [(p[0] - mid[i][0]) / l, (p[1] - mid[i][1]) / l];
      }),
      right = (d) => [-d[1] * lane, d[0] * lane],
      pts = [];
    for (let i = 0; i < n; i++) {
      const a = dirs[i - 1],
        b = dirs[i];
      if (!a || !b) {
        const o = right(a ?? b);
        pts.push([mid[i][0] + o[0], mid[i][1] + o[1]]);
        continue;
      }
      const o = right(a),
        q = right(b);
      if (abs(a[0] * b[0] + a[1] * b[1]) > 0.5)
        pts.push(
          [mid[i][0] + o[0], mid[i][1] + o[1]],
          ...(a[0] * b[0] + a[1] * b[1] < 0 ? [[mid[i][0] + q[0], mid[i][1] + q[1]]] : []),
        );
      else pts.push([mid[i][0] + o[0] + q[0], mid[i][1] + o[1] + q[1]]);
    }
    return track(pts);
  }
  // the street on which somebody at x, z is
  function near(x, z) {
    const u = min(nx, max(0, x / pitch + nx / 2)),
      v = min(nz, max(0, z / pitch + nz / 2));
    if (abs(u - round(u)) < abs(v - round(v))) {
      const j = min(nz - 1, floor(v));
      return { a: [round(u), j], b: [round(u), j + 1], t: v - j };
    }
    const i = min(nx - 1, floor(u));
    return { a: [i, round(v)], b: [i + 1, round(v)], t: u - i };
  }
  const hit = new THREE.Vector3();
  for (const s of [-1, 1])
    solids.push(
      { x: s * (half[0] + 0.6), z: 0, hx: 1, hz: half[1] + 3 },
      { x: 0, z: s * (half[1] + 0.6), hx: half[0] + 3, hz: 1 },
    ); // nobody falls off the edge
  return {
    near,
    object,
    places,
    solids,
    blocks,
    pitch,
    road,
    half,
    colours: K,
    X,
    Z,
    closed,
    body,
    route,
    spot,
    night(k) {
      uNight.value = k;
    },
    uNight,
    close(i, j, k, l, on = true) {
      const e = key([i, j], [k, l]);
      if (abs(i - k) + abs(j - l) !== 1 || !inside([i, j]) || !inside([k, l]))
        throw new Error(`town: no street between ${i},${j} and ${k},${l}`);
      if (on) closed.add(e);
      else closed.delete(e);
    },
    isClosed: (a, b) => closed.has(key(a, b)),
    pick(ray) {
      let best = null,
        near = Infinity;
      for (const p of places) {
        const h = ray.ray.intersectBox(p.box, hit);
        if (h && h.distanceTo(ray.ray.origin) < near) {
          near = h.distanceTo(ray.ray.origin);
          best = p;
        }
      }
      return best;
    },
  };
}
