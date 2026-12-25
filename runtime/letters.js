// Letters as things: inflated foil balloons and cut-out blocks, from any font the page has loaded, in any script. No font file is read: the letter is drawn on a hidden canvas and its outline is followed.
//   await document.fonts.load('80px "Titan One"');  const type = createType('"Titan One"');
//       1 = the size of the font; y = 0 is the line it stands on
//   const mesh = new THREE.Mesh(type.balloon('A').geometry, createFoil({ colour: '#e8305a' }));  mesh.material.inflate(0 to 1)
//       0: a flat, creased skin; 1: full
//   new THREE.Mesh(type.block('A', { deep: 0.2 }).geometry, any material)      cut from a plate, with a small bright slope on every edge
//   type.line('Hello') -> { letters: [{ char, x, width }], width }      where each letter stands, kerning included
// Balloons want fat round letters: thin strokes stay thin. The bulge is the skin under pressure (Poisson's equation on the shape), so wide
//     places rise higher, as in reality. Foil needs mirrors: createStudio with mood 'jewel', sharp 512
import * as THREE from 'three';
import { slab } from './cut.js';

const { min, max, abs, ceil, hypot, sqrt, PI, cos, sin, round } = Math;
// follows the edge between dark and light in a picture (values 0 to 1, row by row from above): closed loops [[x, y], ...], the inside on the left
export function outlines(field, w, h, level = 0.5) {
  const v = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : field[y * w + x]),
    next = new Map(),
    cut = (a, b) => (level - a) / (b - a || 1),
    E = (x, y, d) => (y * (w + 2) + x + w * 4) * 2 + d,
    spot = new Map();
  for (let y = -1; y < h; y++)
    for (let x = -1; x < w; x++) {
      const a = v(x, y),
        b = v(x + 1, y),
        c = v(x + 1, y + 1),
        d = v(x, y + 1),
        code = (a > level) | ((b > level) << 1) | ((c > level) << 2) | ((d > level) << 3);
      if (!code || code === 15) continue;
      const T = E(x, y, 0),
        R = E(x + 1, y, 1),
        B = E(x, y + 1, 0),
        L = E(x, y, 1),
        put = (e, p) => {
          if (!spot.has(e)) spot.set(e, p);
        };
      if (a > level !== b > level) put(T, [x + cut(a, b), y]);
      if (b > level !== c > level) put(R, [x + 1, y + cut(b, c)]);
      if (d > level !== c > level) put(B, [x + cut(d, c), y + 1]);
      if (a > level !== d > level) put(L, [x, y + cut(a, d)]);
      const full = (a + b + c + d) / 4 > level,
        go = {
          1: [[T, L]],
          2: [[R, T]],
          3: [[R, L]],
          4: [[B, R]],
          5: full
            ? [
                [T, R],
                [B, L],
              ]
            : [
                [T, L],
                [B, R],
              ],
          6: [[B, T]],
          7: [[B, L]],
          8: [[L, B]],
          9: [[T, B]],
          10: full
            ? [
                [L, T],
                [R, B],
              ]
            : [
                [R, T],
                [L, B],
              ],
          11: [[R, B]],
          12: [[L, R]],
          13: [[T, R]],
          14: [[L, T]],
        }[code];
      for (const [f, t] of go) next.set(f, t);
    }
  const loops = [];
  while (next.size) {
    const start = next.keys().next().value,
      loop = [];
    let e = start;
    while (next.has(e)) {
      loop.push(spot.get(e));
      const n = next.get(e);
      next.delete(e);
      e = n;
    }
    if (loop.length > 5) loops.push(loop);
  }
  return loops;
}
// fewer points, nowhere further than `off` from the line
export function thinned(loop, off) {
  const keep = new Uint8Array(loop.length),
    far = (a, b) => {
      let most = 0,
        at = -1;
      const [x1, y1] = loop[a],
        [x2, y2] = loop[b % loop.length],
        l = hypot(x2 - x1, y2 - y1) || 1e-9;
      for (let i = a + 1; i < b; i++) {
        const [x, y] = loop[i],
          d = l < 1e-6 ? hypot(x - x1, y - y1) : abs((x2 - x1) * (y1 - y) - (x1 - x) * (y2 - y1)) / l;
        if (d > most) {
          most = d;
          at = i;
        }
      }
      if (most > off) {
        keep[at] = 1;
        far(a, at);
        far(at, b);
      }
    };
  const half = loop.length >> 1;
  keep[0] = keep[half] = 1;
  far(0, half);
  far(half, loop.length);
  return loop.filter((_, i) => keep[i]);
}
const area = (p) =>
  p.reduce((s, [x, y], i) => {
    const [u, v] = p[(i + 1) % p.length];
    return s + x * v - u * y;
  }, 0) / 2;

// loops cut out of a plate, holes and all: one geometry for each separate piece
export function plates(loops, deep = 0.2, slope = 0.012) {
  const big = [...loops].sort((a, b) => abs(area(b)) - abs(area(a))),
    sign = Math.sign(area(big[0] ?? [[0, 0]])),
    outer = big.filter((l) => Math.sign(area(l)) === sign),
    holes = big.filter((l) => Math.sign(area(l)) !== sign),
    within = ([x, y], l) => {
      let k = false;
      l.forEach(([ax, ay], i) => {
        const [bx, by] = l[(i + 1) % l.length];
        if (ay > y !== by > y && x < ax + ((bx - ax) * (y - ay)) / (by - ay)) k = !k;
      });
      return k;
    };
  return outer.map((o) =>
    slab(
      o,
      holes.filter((q) => within(q[0], o)),
      -deep / 2,
      deep / 2,
      slope,
    ),
  );
}

// the skin over loops [[x, y], ...]. cell: how fine; rim: the flat welded seam round it
export function balloon(loops, { cell = 1 / 58, puff = 0.8, rim = 0.016, turns = 130 } = {}) {
  let x0 = Infinity,
    y0 = Infinity,
    x1 = -Infinity,
    y1 = -Infinity;
  for (const l of loops)
    for (const [x, y] of l) {
      x0 = min(x0, x);
      y0 = min(y0, y);
      x1 = max(x1, x);
      y1 = max(y1, y);
    }
  if (!(x1 > x0)) throw new Error('letters: there is nothing to inflate; is the font loaded, has it this sign?');
  x0 -= cell * 1.37;
  y0 -= cell * 1.41;
  const nx = ceil((x1 - x0) / cell) + 2,
    ny = ceil((y1 - y0) / cell) + 2,
    N = nx * ny,
    rows = Array.from({ length: ny }, () => []),
    cols = Array.from({ length: nx }, () => []),
    P = (i) => x0 + i * cell,
    Q = (j) => y0 + j * cell;
  for (const l of loops)
    l.forEach(([ax, ay], i) => {
      const [bx, by] = l[(i + 1) % l.length];
      for (let j = max(0, ceil((min(ay, by) - y0) / cell)); j < ny && Q(j) < max(ay, by); j++)
        rows[j].push(ax + ((bx - ax) * (Q(j) - ay)) / (by - ay));
      for (let k = max(0, ceil((min(ax, bx) - x0) / cell)); k < nx && P(k) < max(ax, bx); k++)
        cols[k].push(ay + ((by - ay) * (P(k) - ax)) / (bx - ax));
    });
  for (const r of [...rows, ...cols]) r.sort((a, b) => a - b);
  const inside = new Uint8Array(N);
  for (let j = 0; j < ny; j++) {
    let k = 0;
    for (let i = 0; i < nx; i++) {
      while (k < rows[j].length && rows[j][k] <= P(i)) k++;
      inside[j * nx + i] = k & 1;
    }
  }
  const cross = (list, a, b) => {
      for (const c of list) if (c > a && c <= b) return c;
      return (a + b) / 2;
    },
    todo = [];
  for (let j = 1; j < ny - 1; j++)
    for (let i = 1; i < nx - 1; i++) {
      const n = j * nx + i;
      if (!inside[n]) continue;
      const x = P(i),
        y = Q(j),
        H = (v) => max(0.06, min(1, v / cell)),
        hw = inside[n - 1] ? 1 : H(x - cross(rows[j], P(i - 1), x)),
        he = inside[n + 1] ? 1 : H(cross(rows[j], x, P(i + 1)) - x),
        hs = inside[n - nx] ? 1 : H(y - cross(cols[i], Q(j - 1), y)),
        hn = inside[n + nx] ? 1 : H(cross(cols[i], y, Q(j + 1)) - y),
        a = 2 / (hw + he),
        b = 2 / (hs + hn),
        c = [a / hw, a / he, b / hs, b / hn];
      todo.push([n, ...c.map((v, k) => (inside[n + [-1, 1, -nx, nx][k]] ? v : 0)), 1 / (c[0] + c[1] + c[2] + c[3])]);
    }
  const u = new Float64Array(N);
  for (let t = 0; t < turns; t++)
    for (const [n, w, e, s, o, sum] of todo)
      u[n] += 1.84 * ((1 + w * u[n - 1] + e * u[n + 1] + s * u[n - nx] + o * u[n + nx]) * sum - u[n]);
  // the nearest place on the edge: its direction, how far, how far round the loop
  const pieces = loops
    .flatMap((l) => {
      let s = 0;
      const all = l.reduce((q, [x, y], i) => q + hypot(l[(i + 1) % l.length][0] - x, l[(i + 1) % l.length][1] - y), 0);
      return l.map(([ax, ay], i) => {
        const [bx, by] = l[(i + 1) % l.length],
          long = hypot(bx - ax, by - ay),
          p = [ax, ay, bx, by, s, long, all];
        s += long;
        return p;
      });
    })
    .filter((p) => p[5] > 1e-9);
  const near = (x, y) => {
    let d = Infinity,
      o = null;
    for (const p of pieces) {
      const t = max(0, min(1, ((x - p[0]) * (p[2] - p[0]) + (y - p[1]) * (p[3] - p[1])) / (p[5] * p[5]))),
        q = hypot(x - p[0] - (p[2] - p[0]) * t, y - p[1] - (p[3] - p[1]) * t);
      if (q < d) {
        d = q;
        o = { d, p, t, s: (p[4] + p[5] * t) / p[6], all: p[6] };
      }
    }
    o.in = [(-(o.p[3] - o.p[1]) / o.p[5]) * -1, ((o.p[2] - o.p[0]) / o.p[5]) * -1];
    return o;
  };
  const pos = [],
    nor = [],
    skin = [],
    slope = [],
    edge = [],
    index = [],
    id = new Map(),
    flip = area(loops.reduce((a, b) => (abs(area(b)) > abs(area(a)) ? b : a))) > 0 ? -1 : 1;
  const vertex = (key, x, y, uu, gx, gy, out = false) => {
    if (id.has(key)) return id.get(key);
    const n = near(x, y),
      k = pos.length / 6;
    if (!out && n.d < cell * 1.2) {
      const m = uu > 0 && n.d > cell * 0.15 ? uu / n.d : hypot(gx, gy) || 0.05;
      gx = n.in[0] * flip * m;
      gy = n.in[1] * flip * m;
    }
    const z = out ? 0 : puff * sqrt(2 * max(uu, 0)),
      l = hypot(puff * gx, puff * gy, sqrt(2 * max(uu, 0))) || 1;
    for (const s of [1, -1]) {
      pos.push(x, y, s * z);
      nor.push(...(out ? [0, 0, s] : [(-puff * gx) / l, (-puff * gy) / l, (s * sqrt(2 * max(uu, 0))) / l]));
      skin.push(out ? 0 : max(uu, 0), out ? 9 : n.d, s, round(n.all / 0.062));
      slope.push(out ? 0 : gx, out ? 0 : gy);
      edge.push(cos(n.s * 2 * PI), sin(n.s * 2 * PI));
    }
    id.set(key, k);
    return k;
  };
  const C2 = cell * cell,
    U = (n) => u[n] * C2,
    node = (i, j) => {
      const n = j * nx + i;
      return vertex(n, P(i), Q(j), U(n), (U(n + 1) - U(n - 1)) / (2 * cell), (U(n + nx) - U(n - nx)) / (2 * cell));
    },
    between = (i, j, across) => {
      const n = j * nx + i;
      return across
        ? vertex(`h${n}`, cross(rows[j], P(i), P(i + 1)), Q(j), 0, 0, 0)
        : vertex(`v${n}`, P(i), cross(cols[i], Q(j), Q(j + 1)), 0, 0, 0);
    };
  const tri = (a, b, c) => index.push(a * 2, b * 2, c * 2, a * 2 + 1, c * 2 + 1, b * 2 + 1),
    seam = [];
  for (let j = 0; j < ny - 1; j++)
    for (let i = 0; i < nx - 1; i++) {
      const n = j * nx + i,
        corner = [inside[n], inside[n + 1], inside[n + nx + 1], inside[n + nx]],
        sum = corner[0] + corner[1] + corner[2] + corner[3];
      if (!sum) continue;
      const at = [() => node(i, j), () => node(i + 1, j), () => node(i + 1, j + 1), () => node(i, j + 1)],
        mid = [
          () => between(i, j, true),
          () => between(i + 1, j, false),
          () => between(i, j + 1, true),
          () => between(i, j, false),
        ];
      if (sum === 2 && corner[0] === corner[2]) {
        for (let k = 0; k < 4; k++)
          if (corner[k]) {
            const a = mid[(k + 3) % 4](),
              b = mid[k]();
            tri(a, at[k](), b);
            seam.push([b, a]);
          }
        continue;
      }
      const ring = [];
      let from = null,
        to = null;
      for (let k = 0; k < 4; k++) {
        if (corner[k]) ring.push(at[k]());
        if (corner[k] !== corner[(k + 1) % 4]) {
          const m = mid[k]();
          ring.push(m);
          if (corner[k]) from = m;
          else to = m;
        }
      }
      for (let k = 1; k < ring.length - 1; k++) tri(ring[0], ring[k], ring[k + 1]);
      if (from !== null) seam.push([from, to]);
    }
  const push = new Map();
  for (const [a, b] of seam) {
    const dx = pos[b * 6] - pos[a * 6],
      dy = pos[b * 6 + 1] - pos[a * 6 + 1],
      l = hypot(dx, dy) || 1;
    for (const v of [a, b]) {
      const q = push.get(v) ?? [0, 0];
      q[0] += dy / l;
      q[1] -= dx / l;
      push.set(v, q);
    }
  }
  if (rim > 0)
    for (const [a, b] of seam) {
      const o = [a, b].map((v) => {
        const q = push.get(v),
          l = hypot(...q) || 1;
        return [
          vertex(`i${v}`, pos[v * 6], pos[v * 6 + 1], 0, 0, 0, true),
          vertex(`o${v}`, pos[v * 6] + (q[0] / l) * rim, pos[v * 6 + 1] + (q[1] / l) * rim, 0, 0, 0, true),
        ];
      });
      tri(o[0][0], o[0][1], o[1][1]);
      tri(o[0][0], o[1][1], o[1][0]);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('skin', new THREE.Float32BufferAttribute(skin, 4));
  g.setAttribute('slope', new THREE.Float32BufferAttribute(slope, 2));
  g.setAttribute('edge', new THREE.Float32BufferAttribute(edge, 2));
  g.setIndex(index);
  g.computeBoundingSphere();
  g.computeBoundingBox();
  g.userData.puff = puff;
  return g;
}

// thin shiny foil that can be inflated. Each letter needs its own (they share one program)
export function createFoil({ colour = '#e8305a', roughness = 0.17, puff = 0.8, ...more } = {}) {
  const U = { uFull: { value: 1 }, uPuff: { value: puff } },
    m = new THREE.MeshPhysicalMaterial({ color: colour, metalness: 1, roughness, side: THREE.DoubleSide, ...more });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = `
        attribute vec4 skin; attribute vec2 slope; attribute vec2 edge; uniform float uFull,uPuff; varying vec4 vSkin;
        varying vec2 vEdge; varying vec3 vAlong; varying vec3 vSpot; \n${s.vertexShader}
      `
      .replace(
        '#include <beginnormal_vertex>',
        `
          float rise=sqrt(2.*skin.x),full=uPuff*uFull;
          vec3 objectNormal=skin.y>8.?vec3(0.,0.,skin.z):normalize(vec3(-slope*full,skin.z*max(rise,.0004)));
        `,
      )
      .replace(
        '#include <begin_vertex>',
        `
          vec3 transformed=vec3(position.xy,skin.z*(rise*full+.004*step(skin.y,8.))); vSkin=skin; vEdge=edge;
          vSpot=vec3(position.xy,length(slope)); vAlong=normalMatrix*vec3(-slope.y,slope.x,0.);
        `,
      );
    s.fragmentShader = `
        uniform float uFull; varying vec4 vSkin; varying vec2 vEdge; varying vec3 vAlong; varying vec3 vSpot;
        float lh(vec2 p){ p=fract(p*vec2(123.34,345.45)); p+=dot(p,p+34.345); return fract(p.x*p.y); }
        float ln(vec2 p){
          vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
          return mix(mix(lh(i),lh(i+vec2(1,0)),f.x),mix(lh(i+vec2(0,1)),lh(i+vec2(1,1)),f.x),f.y);
        }
        \n${s.fragmentShader}
      `
      .replace(
        '#include <normal_fragment_maps>',
        `
            #include <normal_fragment_maps>
            {
              float a=atan(vEdge.y,vEdge.x),d=vSkin.y;
              if(d<8.){
                float fold=cos(floor(vSkin.w+.5)*a+1.7*sin(a*7.)+.8*sin(a*19.))*(.62+.38*sin(a*11.+1.)),
                    fade=exp(-d*(25.-8.*uFull))*smoothstep(0.,.006,d)*smoothstep(.015,.085,vSpot.z)*smoothstep(.96,
                    .995,length(vEdge));
                normal=normalize(normal+vAlong/max(length(vAlong),.00001)*fold*fade*.46*(1.3-.5*uFull));
                float slack=1.-smoothstep(.0,.92,uFull);
                if(slack>.001){
                  vec2 p=vSpot.xy*9.; vec2 e=vec2(.03,0.);
                  float c0=abs(ln(p)-.5)+.5*abs(ln(p*2.3+7.)-.5),c1=abs(ln(p+e.xy)-.5)+.5*abs(ln((p+e.xy)*2.3+7.)-.5),
                      c2=abs(ln(p+e.yx)-.5)+.5*abs(ln((p+e.yx)*2.3+7.)-.5);
                  normal=normalize(normal+vec3(c0-c1,c0-c2,0.)*slack*14.);
                }
              }
              else { roughnessFactor=min(1.,roughnessFactor+.18); diffuseColor.rgb*=.6; }
            }
          `,
      )
      .replace('#include <clearcoat_normal_fragment_begin>', 'vec3 clearcoatNormal=normal;');
  };
  m.inflate = (k) => {
    U.uFull.value = k;
  };
  Object.defineProperty(m, 'full', { get: () => U.uFull.value });
  return m;
}

export function createType(font, { weight = 400, pixels = 360 } = {}) {
  const canvas = document.createElement('canvas'),
    c = canvas.getContext('2d', { willReadFrequently: true }),
    face = `${weight} ${pixels}px ${font}`,
    traced = new Map(),
    made = new Map();
  c.font = face;
  const cap = -(-c.measureText('H').actualBoundingBoxAscent) / pixels;
  function trace(char) {
    if (traced.has(char)) return traced.get(char);
    c.font = face;
    const m = c.measureText(char),
      pad = 8,
      left = ceil(m.actualBoundingBoxLeft) + pad,
      up = ceil(m.actualBoundingBoxAscent) + pad,
      w = left + ceil(m.actualBoundingBoxRight) + pad,
      h = up + ceil(m.actualBoundingBoxDescent) + pad;
    let loops = [];
    if (w > 2 * pad && h > 2 * pad) {
      canvas.width = w;
      canvas.height = h;
      c.font = face;
      c.fillStyle = '#000';
      c.fillText(char, left, up);
      const d = c.getImageData(0, 0, w, h).data,
        f = new Float32Array(w * h);
      for (let i = 0; i < f.length; i++) f[i] = d[i * 4 + 3] / 255;
      loops = outlines(f, w, h)
        .map((l) => thinned(l, 0.22).map(([x, y]) => [(x + 0.5 - left) / pixels, (up - y - 0.5) / pixels]))
        .filter((l) => l.length > 2);
    }
    const out = { char, loops, width: m.width / pixels };
    traced.set(char, out);
    return out;
  }
  const once = (key, make) => {
    if (!made.has(key)) made.set(key, make());
    return made.get(key);
  };
  return {
    font,
    cap,
    trace,
    has(char) {
      return trace(char).loops.length > 0;
    },
    balloon(char, options = {}) {
      const t = trace(char);
      return once(`b${char}${JSON.stringify(options)}`, () => ({
        char,
        width: t.width,
        geometry: balloon(t.loops, options),
      }));
    },
    block(char, { deep = 0.2, slope = 0.012 } = {}) {
      const t = trace(char);
      return once(`s${char}${deep},${slope}`, () => {
        const parts = plates(t.loops, deep, slope);
        return { char, width: t.width, parts, geometry: parts[0] };
      });
    },
    line(text) {
      c.font = face;
      const signs = [...text];
      return {
        letters: signs.map((char, i) => {
          const width = c.measureText(char).width / pixels;
          return { char, width, x: c.measureText(signs.slice(0, i + 1).join('')).width / pixels - width };
        }),
        width: c.measureText(text).width / pixels,
      };
    },
  };
}
