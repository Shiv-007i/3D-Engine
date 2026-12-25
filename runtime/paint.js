// Paints 3D things the way artists paint game characters: a small picture of few pixels, with the light already in it.
// No drawing needed. It knows the shape, so it knows where light falls, where edges are worn, and where it is dark.
//   const { pieces, texture, material } = paint([[{ geometry, as: { kind: 'wood', colour: '#a8672f' } }], ...], { texel: 40 });
//   scene.add(new THREE.Mesh(pieces[0], material));
// The outer list: pieces that can later come apart. The inner list: the surfaces of one piece, each painted as something. All share one picture.
// kind     wood, iron, clay, stone, cloth, straw, skin, rind, flesh (needs size: [x, y, z]). colour; second: the other colour of a pattern
// texel    pixels for one unit. Use the same number for everything in a scene: mixed sizes are the first thing people notice
// stamp    { to: [0, 0, 1], rows: ['.##.', '#..#'], colours: { '#': '#201812' }, lift: 0 }: a small drawing on the side that looks that way
// After painters' rules: light and dark first, from above; dark leans to blue, light to yellow; a sharp light line on worn edges, a dark
//     line under them; few steps.
import * as THREE from 'three';

const { floor, ceil, max, min, abs, hypot, sin, cos, atan2, PI } = Math,
  clamp = (x, a = 0, b = 1) => min(b, max(a, x)),
  V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const hash = (x, y = 0, z = 0) => {
    const s = sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
    return s - floor(s);
  },
  noise = (x, y, z = 0) => {
    const i = floor(x),
      j = floor(y),
      f = x - i,
      g = y - j,
      u = f * f * (3 - 2 * f),
      w = g * g * (3 - 2 * g);
    return (
      (hash(i, j, z) * (1 - u) + hash(i + 1, j, z) * u) * (1 - w) +
      (hash(i, j + 1, z) * (1 - u) + hash(i + 1, j + 1, z) * u) * w
    );
  };
const STEPS = 7,
  ramps = new Map();

// seven steps from one colour. Not only darker and lighter: the hue walks, as light and sky would make it
export function ramp(colour) {
  if (ramps.has(colour)) return ramps.get(colour);
  const h = { h: 0, s: 0, l: 0 };
  new THREE.Color(colour).getHSL(h, THREE.SRGBColorSpace);
  const toward = (goal, k) => {
      const d = ((goal - h.h + 1.5) % 1) - 0.5;
      return (h.h + clamp(d, -k, k) + 1) % 1;
    },
    out = [];
  for (let i = 0; i < STEPS; i++) {
    const t = (i / (STEPS - 1)) * 2 - 1,
      dark = max(0, -t),
      light = max(0, t),
      c = new THREE.Color().setHSL(
        toward(dark > 0 ? 0.68 : 0.14, dark * 0.1 + light * 0.06),
        clamp(h.s * (1 + dark * 0.12 - light * 0.1) + dark * 0.05),
        clamp(h.l * (1 - dark * 0.74) + (0.96 - h.l) * light * 0.62),
        THREE.SRGBColorSpace,
      );
    out.push([1, 3, 5].map((k) => parseInt(`#${c.getHexString()}`.slice(k, k + 2), 16)));
  }
  ramps.set(colour, out);
  return out;
}

// what each material adds. i, j: the pixel; a: along the long side, b: across; gives how much lighter or darker, and another colour if there is one
const KINDS = {
  wood({ a, b, long, wide, id, as }) {
    const plank = as.plank ?? 99,
      row = floor(b / plank),
      k = b - row * plank,
      tone = (hash(row, id) - 0.5) * 0.16;
    if (plank < wide && k === 0 && b > 0) return { v: -0.42 };
    let v = tone + (plank < wide && k === 1 && b > 1 ? 0.1 : 0);
    const g = noise(a / 7 + row * 9, b * 1.1, id);
    if (g > 0.66) v -= 0.17;
    else if (g < 0.2) v += 0.08;
    if (hash(floor(a / 9), b, id + 3) > 0.975) v -= 0.24;
    if (as.nails && (a === 2 || a === long - 3) && k === floor(min(plank, wide) / 2)) return { v: -0.6 };
    return { v };
  },
  iron({ i, j, a, b, long, wide, id, as }) {
    let v = -0.08 + (noise(i / 5, j / 5, id) - 0.5) * 0.14;
    const sheen = (i + j * 0.6 + id * 7) % 17;
    if (sheen < 2) v += 0.26;
    else if (sheen < 3) v += 0.12;
    const every = as.rivets ?? 0;
    if (every) {
      const m = floor(wide / 2),
        k = (a + floor(every / 2)) % every;
      if (k === 0 && b === m) return { v: 0.55 };
      if ((k === 1 && b === m) || (k === 0 && b === m - 1)) return { v: -0.45 };
    }
    if (hash(i, j, id) > 0.965) return { v: v - 0.1, colour: '#8a4a2a' };
    return { v };
  },
  clay({ i, j, p, id, as, texel }) {
    const y = floor(p.y * texel);
    let v = (noise(i / 6, j / 3, id) - 0.5) * 0.12 + (y % 5 === 0 ? -0.07 : 0),
      colour;
    if (as.band) {
      const [y0, y1] = as.band,
        w = floor((atan2(p.z, p.x) / (2 * PI)) * (as.waves ?? 8) * 8 + 800),
        up = p.y;
      if (up > y0 && up < y1) {
        const m = (up - y0) / (y1 - y0),
          h = [0, 0.3, 0.55, 0.7, 0.7, 0.55, 0.3, 0][w % 8];
        if (m < h * 0.8 + 0.12 || m > 0.92) colour = as.second;
      }
      if (abs(up - y0) < 0.6 / texel || abs(up - y1) < 0.6 / texel) colour = as.second;
    }
    if (hash(i, j, id) > 0.97) v -= 0.12;
    return { v, colour };
  },
  stone({ i, j, id }) {
    let v = (noise(i / 4, j / 4, id) - 0.5) * 0.34;
    const c = abs(noise(i / 7, j / 7, id + 9) - 0.5);
    if (c < 0.022) v -= 0.3;
    if (hash(i, j, id) > 0.94) v += 0.12;
    return { v };
  },
  cloth({ i, j, id, as, edge }) {
    let v = ((i + j) % 2 ? 0.035 : -0.035) + (noise(i / 5, j / 9, id) - 0.5) * 0.24,
      colour;
    if (as.second && as.pattern === 'waves') {
      const r = floor(j / 4),
        x = (i + (r % 2) * 4) % 8,
        y = j % 4;
      if ((y === 0 && (x === 0 || x === 7)) || (y === 1 && (x === 1 || x === 6)) || (y === 2 && x > 1 && x < 6))
        colour = as.second;
    }
    if (as.second && as.pattern === 'stripes' && i % 4 === 0) colour = as.second;
    if (as.hem && edge.low >= 0 && edge.low < 2.2) colour = as.hem;
    return { v, colour };
  },
  straw({ i, j, p, id }) {
    const s = floor((atan2(p.z, p.x) / PI + 1) * 22),
      r = floor(hypot(p.x, p.z) * 60);
    return {
      v: ((s + floor(r / 2)) % 2 ? 0.09 : -0.09) + (noise(i / 3, j / 3, id) - 0.5) * 0.2 + (s % 5 === 0 ? -0.14 : 0),
    };
  },
  skin({ i, j, id }) {
    return { v: (noise(i / 5, j / 5, id) - 0.5) * 0.08 };
  },
  rind({ i, j, p, id, as }) {
    const turn = (atan2(p.z, p.x) / (2 * PI)) * (as.stripes ?? 9),
      wob = (noise(p.y * 14, floor(turn) * 3, 2) - 0.5) * 0.5,
      k = abs(((((turn + wob) % 1) + 1) % 1) - 0.5);
    return {
      v: (noise(i / 4, j / 4, id) - 0.5) * 0.14,
      colour: k < 0.15 + 0.06 * hash(floor(p.y * 30), floor(turn)) ? as.second : undefined,
    };
  },
  flesh({ i, j, p, id, as }) {
    const r = hypot(p.x / as.size[0], p.y / as.size[1], p.z / as.size[2]);
    if (r > 0.93) return { v: 0, colour: '#3f7a35' };
    if (r > 0.86) return { v: 0.15, colour: '#dfe8b4' };
    if (r > 0.82) return { v: 0.3, colour: as.colour };
    const x = floor(i / 4),
      y = floor(j / 4),
      s = hash(x, y, id);
    if (r > 0.38 && r < 0.76 && s > 0.66 && i % 4 === 1 && j % 4 < 2)
      return { v: j % 4 ? -0.2 : -0.75, colour: '#2a1a1a' };
    return { v: (noise(i / 3, j / 3, id) - 0.5) * 0.3 };
  },
};

// cuts a surface into its flat sides, lays them upright on the picture, and remembers what lies beyond every border
function sides(geometry) {
  const g = geometry.index ? geometry.toNonIndexed() : geometry,
    p = g.attributes.position,
    n = p.count / 3,
    tri = [],
    borders = new Map(),
    key = (v) => `${Math.round(v.x * 2000)},${Math.round(v.y * 2000)},${Math.round(v.z * 2000)}`,
    root = [],
    find = (i) => {
      while (root[i] !== i) i = root[i] = root[root[i]];
      return i;
    };
  for (let t = 0; t < n; t++) {
    const v = [0, 1, 2].map((k) => V().fromBufferAttribute(p, t * 3 + k)),
      way = v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0])),
      size = way.length();
    tri.push({ v, n: size > 1e-12 ? way.divideScalar(size) : V(0, 1, 0), k: v.map(key), empty: size <= 1e-12 });
    root.push(t);
  }
  tri.forEach((t, i) => {
    if (!t.empty)
      for (let e = 0; e < 3; e++) {
        const a = t.k[e],
          b = t.k[(e + 1) % 3],
          id = a < b ? `${a}|${b}` : `${b}|${a}`;
        if (!borders.has(id)) borders.set(id, []);
        borders.get(id).push([i, e]);
      }
  });
  for (const l of borders.values())
    if (l.length === 2 && tri[l[0][0]].n.dot(tri[l[1][0]].n) > 0.9995) root[find(l[0][0])] = find(l[1][0]);
  const list = new Map();
  tri.forEach((t, i) => {
    if (t.empty) return;
    const r = find(i);
    if (!list.has(r)) list.set(r, { n: t.n, tris: [], lines: [] });
    list.get(r).tris.push(i);
  });
  for (const l of borders.values())
    for (const [i, e] of l) {
      const other = l.find(([o]) => find(o) !== find(i));
      if (l.length > 1 && !other) continue;
      const t = tri[i],
        a = t.v[e],
        b = t.v[(e + 1) % 3],
        beyond = other ? tri[other[0]] : null,
        c = beyond ? beyond.v[0].clone().add(beyond.v[1]).add(beyond.v[2]).divideScalar(3).sub(a).dot(t.n) : -1;
      list
        .get(find(i))
        .lines.push({ a, b, n: beyond?.n ?? null, turn: beyond ? t.n.dot(beyond.n) : -1, hollow: c > 1e-5 });
    }
  return { tri, list: [...list.values()] };
}

export function paint(pieces, { texel = 40, sun = [-0.4, 0.8, 0.45], most = 1024, seed = 1 } = {}) {
  if (!(texel > 0)) throw new Error('paint: texel is the number of pixels for one unit, more than 0');
  const light = V(...sun).normalize(),
    rects = [],
    built = [];
  let id = seed * 100;
  const all = new THREE.Box3(),
    box = new THREE.Box3();
  for (const s of pieces.flat()) {
    if (!KINDS[s.as?.kind]) throw new Error(`paint: kind is ${Object.keys(KINDS).join(', ')}, not ${s.as?.kind}`);
    s.geometry.computeBoundingBox();
    all.union(s.geometry.boundingBox);
  }
  const tall = max(1e-6, all.max.y - all.min.y);
  for (const surfaces of pieces) {
    const own = [];
    for (const s of surfaces) {
      const cut = sides(s.geometry);
      id++;
      for (const side of cut.list) {
        const up = abs(side.n.y) > 0.96 ? V(0, 0, -1) : V(0, 1, 0),
          x = up.clone().cross(side.n).normalize(),
          y = side.n.clone().cross(x).normalize();
        let x0 = 1e9,
          y0 = 1e9,
          x1 = -1e9,
          y1 = -1e9;
        for (const t of side.tris)
          for (const v of cut.tri[t].v) {
            const a = v.dot(x),
              b = v.dot(y);
            x0 = min(x0, a);
            x1 = max(x1, a);
            y0 = min(y0, b);
            y1 = max(y1, b);
          }
        const r = {
          side,
          x,
          y,
          x0,
          y0,
          w: max(1, Math.round((x1 - x0) * texel)),
          h: max(1, Math.round((y1 - y0) * texel)),
          sx: 0,
          sy: 0,
          as: s.as,
          id,
          tri: cut.tri,
          deep: side.n.dot(cut.tri[side.tris[0]].v[0]),
        };
        r.kx = r.w / max(1e-9, x1 - x0);
        r.ky = r.h / max(1e-9, y1 - y0);
        rects.push(r);
        own.push(r);
      }
    }
    built.push(own);
  }

  // the sheet: rows of sides, the tall ones first, one pixel of air round each
  const order = [...rects].sort((a, b) => b.h - a.h || b.w - a.w),
    room = rects.reduce((s, r) => s + (r.w + 2) * (r.h + 2), 0);
  let W = 16;
  while (W * W < room * 1.12 || W < order.reduce((m, r) => max(m, r.w + 2), 0)) W *= 2;
  let H = 0;
  for (;;) {
    let cx = 0,
      cy = 0,
      row = 0;
    for (const r of order) {
      if (cx + r.w + 2 > W) {
        cx = 0;
        cy += row;
        row = 0;
      }
      r.sx = cx + 1;
      r.sy = cy + 1;
      cx += r.w + 2;
      row = max(row, r.h + 2);
    }
    H = 16;
    while (H < cy + row) H *= 2;
    if (H <= W * 2) break;
    W *= 2;
  }
  if (max(W, H) > most)
    throw new Error(`paint: the picture would be ${W} x ${H}; use fewer pixels (texel ${texel}) or raise most`);
  const data = new Uint8Array(W * H * 4),
    at = V(),
    line = V(),
    flat = V();
  for (const r of rects) {
    const long = max(r.w, r.h),
      wide = min(r.w, r.h),
      upright = r.as.along ? r.as.along === 'up' : r.h > r.w,
      base = ramp(r.as.colour),
      n = r.side.n,
      lamp = n.dot(light),
      stamp = [r.as.stamp].flat().find((s) => s && n.dot(line.set(...s.to).normalize()) > 0.9);
    for (let j = -1; j <= r.h; j++)
      for (let i = -1; i <= r.w; i++) {
        const ci = clamp(i, 0, r.w - 1),
          cj = clamp(j, 0, r.h - 1),
          u = r.x0 + (ci + 0.5) / r.kx,
          v = r.y0 + (cj + 0.5) / r.ky;
        at.set(0, 0, 0).addScaledVector(r.x, u).addScaledVector(r.y, v).addScaledVector(n, r.deep);
        // the nearest worn edge, the nearest corner that lies in the dark, and the nearest border below
        const edge = { worn: 99, lit: 0, hollow: 99, low: 99 };
        for (const l of r.side.lines) {
          if (l.turn > 0.8) continue;
          line.subVectors(l.b, l.a);
          const t = clamp(flat.subVectors(at, l.a).dot(line) / max(1e-12, line.lengthSq())),
            d = flat.copy(l.a).addScaledVector(line, t).sub(at),
            far = d.length() * texel;
          if (l.hollow) edge.hollow = min(edge.hollow, far);
          else {
            if (far < edge.worn) {
              edge.worn = far;
              edge.lit = d.normalize().dot(light) + (l.n ? l.n.dot(light) * 0.5 : 0);
            }
            if (d.y < -0.6 * d.length()) edge.low = min(edge.low, far);
          }
        }
        const o = {
            i: ci,
            j: cj,
            a: upright ? cj : ci,
            b: upright ? ci : cj,
            long,
            wide,
            id: r.id,
            p: at,
            n,
            as: r.as,
            texel,
            edge,
          },
          m = KINDS[r.as.kind](o),
          soft = r.as.kind === 'flesh' ? 0.4 : 1;
        let value = 0.47 + lamp * 0.24 * soft + ((at.y - all.min.y) / tall - 0.5) * 0.26 + m.v;
        if (edge.worn < 0.85 && !m.keep) {
          const chip = hash(ci, cj, r.id + 5) > 0.86;
          value += edge.lit > -0.1 ? (chip ? 0.05 : 0.3) : -0.22;
        } else if (edge.worn < 1.7 && edge.lit > -0.1) value -= 0.05;
        if (edge.hollow < 4) value -= 0.3 * (1 - edge.hollow / 4);
        let c = m.colour ? ramp(m.colour) : base;
        let hard = null;
        if (stamp) {
          const rows = stamp.rows,
            sw = rows[0].length,
            px = ci - floor((r.w - sw) / 2) - (stamp.side ?? 0),
            py = r.h - 1 - cj - floor((r.h - rows.length) / 2) + (stamp.lift ?? 0),
            k = rows[py]?.[px];
          if (k && k !== '.' && k !== ' ') {
            hard = stamp.colours[k];
          }
        }
        if (hard) {
          c = ramp(hard);
          value = 0.5 + lamp * 0.1;
        }
        // few steps, and only a little dither where two of them meet
        const s = clamp(value) * (STEPS - 1) + ((ci + cj) % 2 ? 0.14 : -0.14),
          q = c[clamp(Math.round(s), 0, STEPS - 1)],
          k = ((r.sy + j) * W + r.sx + i) * 4;
        data[k] = q[0];
        data[k + 1] = q[1];
        data[k + 2] = q[2];
        data[k + 3] = 255;
      }
  }
  const texture = new THREE.DataTexture(data, W, H);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  const out = built.map((own) => {
    const position = [],
      normal = [],
      uv = [];
    for (const r of own)
      for (const t of r.side.tris)
        for (const v of r.tri[t].v) {
          position.push(v.x, v.y, v.z);
          normal.push(r.side.n.x, r.side.n.y, r.side.n.z);
          uv.push((r.sx + (v.dot(r.x) - r.x0) * r.kx) / W, (r.sy + (v.dot(r.y) - r.y0) * r.ky) / H);
        }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    return g;
  });
  return { pieces: out, texture, material: new THREE.MeshLambertMaterial({ map: texture }), width: W, height: H, data };
}
