// Dust that takes shapes: tens of thousands of glowing grains that are a star, then a galaxy, then a tree, then anything you have built. One draw call; everything moves on the graphics card, nothing is sent while the page runs.
//   const cloud = createCloud({ count: 60000, shapes: [star(), galaxy(), fromObject(ship), tree()] });  scene.add(cloud.object);
//   cloud.morph(1.4)
//       between the second and the third shape;  cloud.update(seconds, { camera, pointer: { x, y } })
//       x, y -1 to 1: the grains make way
// shape   (n, random) => ({ p: Float32Array(3n), c: Float32Array(3n), s: Float32Array(n) })
//     places, colours (linear, above 1 glows), sizes; about 2 wide, 0, 0, 0 in the middle
// Ready: star, burst, galaxy, planet, tree, people, fromObject(object3D) (any model: grains lie on its skin and take its colours),
//     fromPoints([[x, y, z], ...], colour)
// size: one grain in thousandths of the height of the picture. wild: how far they stray on their way. Dark ground only: light adds up
import * as THREE from 'three';

const { sin, cos, PI, min, max, abs, sqrt, pow, floor, ceil, exp, hypot } = Math,
  W = 256,
  C = (c, k = 1) => new THREE.Color(c).multiplyScalar(k).toArray(),
  mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t),
  dice = (s) => () => {
    s |= 0;
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
const wave = (x, y, z) =>
    sin(x * 1.7 + 1.3 * sin(y * 1.3 + z)) * cos(y * 1.9 + 1.1 * sin(z * 1.7 + x * 0.6)) +
    0.5 * sin(z * 3.1 + 1.7 * sin(x * 2.3 - y * 1.1)) * cos(x * 2.7 + y * 3.3),
  bell = (r) => sqrt(-2 * Math.log(max(1e-9, r()))) * cos(2 * PI * r()),
  ballDir = (r) => {
    const u = r() * 2 - 1,
      a = r() * 2 * PI,
      q = sqrt(1 - u * u);
    return [q * cos(a), u, q * sin(a)];
  };
// each: gives place, colour, size of one grain. A few huge pale grains inside a shape are its glow
const shape = (each) => (n, r) => {
  const p = new Float32Array(n * 3),
    c = new Float32Array(n * 3),
    s = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const [a, b, k = 1] = each(i / n, r, i, n);
    p.set(a, i * 3);
    c.set(b, i * 3);
    s[i] = k;
  }
  return { p, c, s };
};
export const star = ({ hot = '#ffd9a0', warm = '#ff7a1f', dark = '#7a1500' } = {}) => {
  const A = C(hot, 0.8),
    B = C(warm, 0.55),
    D = C(dark, 0.5);
  return shape((t, r) => {
    const d = ballDir(r);
    if (t < 0.74) {
      const v = wave(d[0] * 6, d[1] * 6, d[2] * 6) * 0.5 + wave(d[0] * 15, d[1] * 15, d[2] * 15) * 0.32,
        k = min(1, max(0, 0.5 + v * 0.62));
      return [
        d.map((x) => x * (0.985 + 0.015 * k)),
        k > 0.5 ? mix(B, A, k * 2 - 1) : mix(D, B, k * 2),
        0.75 + 0.5 * r(),
      ];
    }
    if (t < 0.88) {
      const g = floor(((t - 0.74) / 0.14) * 9),
        e = dice(g * 91 + 7),
        a = ballDir(e),
        b = ballDir(e),
        h = 0.16 + 0.34 * e(),
        u = r(),
        o = a.map((x, i) => x + b[i] * (u - 0.5) * 0.75),
        l = hypot(...o),
        up = 1 + h * sin(u * PI) + bell(r) * 0.012;
      return [o.map((x) => (x / l) * up), mix(B, A, r() * 0.6), 0.55];
    }
    if (t < 0.888) {
      const q = pow(r(), 0.6) * 0.98;
      return [d.map((x) => x * q), mix(B, A, 0.3).map((v) => v * 0.05), 24];
    }
    const far = 0.98 + pow(r(), 3) * 0.95;
    return [d.map((x) => x * far), mix(D, B, r()).map((v) => v * 0.6), 0.6];
  });
};
export const burst = ({ a = '#4fd6ff', b = '#ff5a3c', core = '#ffffff' } = {}) => {
  const A = C(a, 0.5),
    B = C(b, 0.62),
    K = C(core, 0.9);
  return shape((t, r) => {
    const d = ballDir(r);
    if (t < 0.035) return [d.map((x) => x * 0.05 * pow(r(), 0.5)), K, 1.3];
    let q = d;
    for (let i = 0; i < 3; i++) {
      const e = 0.16;
      q = [
        q[0] + e * wave(q[1] * 3, q[2] * 3, i),
        q[1] + e * wave(q[2] * 3, q[0] * 3, i + 4),
        q[2] + e * wave(q[0] * 3, q[1] * 3, i + 8),
      ];
      const l = hypot(...q);
      q = q.map((x) => x / l);
    }
    const v = wave(q[0] * 4.2, q[1] * 4.2, q[2] * 4.2),
      ridge = 1 - min(1, abs(v) * 1.5),
      R = 0.62 + 0.62 * ridge + 0.42 * r() * r() + (t > 0.7 ? -0.3 * r() : 0);
    return [
      q.map((x, i) => x * R * [1.35, 0.95, 1.1][i]),
      mix(A, B, min(1, max(0, ridge * 1.25 - 0.15 + bell(r) * 0.12))).map((x) => x * (0.35 + 0.9 * ridge)),
      0.7 + 0.5 * r(),
    ];
  });
};
export const galaxy = ({
  middle = '#ffd7a3',
  arm = '#7fa8ff',
  birth = '#ff5f9e',
  arms = 2,
  tilt = 0.42,
  wide = 2.1,
} = {}) => {
  const A = C(middle, 0.34),
    B = C(arm, 0.34),
    D = C(birth, 0.75),
    ct = cos(tilt),
    st = sin(tilt);
  return shape((t, r) => {
    let x,
      y,
      z,
      c,
      s = 0.7 + 0.5 * r();
    if (t < 0.22) {
      const d = ballDir(r),
        q = pow(r(), 1.7) * 0.52;
      x = d[0] * q;
      y = d[1] * q * 0.62;
      z = d[2] * q;
      c = A.map((v) => v * (1.1 - q));
    } else {
      const q = 0.18 + pow(r(), 0.75) * 0.95,
        k = (floor(r() * arms) / arms) * 2 * PI,
        loose = t > 0.8 ? 2.2 : 1,
        a = k + Math.log(q / 0.16) * 2.75 + (bell(r) * 0.17 * loose) / (0.45 + q);
      x = cos(a) * q * wide * 0.62;
      z = sin(a) * q * wide * 0.62;
      y = bell(r) * 0.022 * loose;
      c = mix(A, B, min(1, q * 1.5)).map((v) => v * (1.12 - 0.55 * q));
      if (t < 0.8 && r() < 0.05) {
        c = D;
        s = 1.25;
      }
    }
    return [[x, y * ct - z * st, y * st + z * ct], c, s];
  });
};
export const planet = ({
  bands = ['#e8c69a', '#c98d5a', '#f3dfc0', '#a8683f'],
  ring = '#d9c8ad',
  moon = '#aeb7c6',
  tilt = 0.36,
} = {}) => {
  const K = bands.map((b) => C(b, 0.6)),
    G = C(ring, 0.5),
    O = C(moon, 0.55),
    sun = [-0.62, 0.48, 0.62],
    ct = cos(tilt),
    st = sin(tilt),
    turn = ([x, y, z]) => [x * ct - y * st, x * st + y * ct, z];
  return shape((t, r) => {
    if (t < 0.52) {
      const d = ballDir(r),
        v = d[1] * 7 + 0.35 * wave(d[0] * 3, d[1] * 9, d[2] * 3),
        k = ((v % 4) + 4) % 4,
        i = floor(k),
        w = turn(d),
        lit = max(0.035, w[0] * sun[0] + w[1] * sun[1] + w[2] * sun[2]);
      return [w.map((x) => x * 0.78), mix(K[i], K[(i + 1) % 4], k - i).map((x) => x * lit * 1.35), 0.8];
    }
    if (t < 0.93) {
      let q;
      do q = 1.02 + r() * 0.92;
      while ((q > 1.45 && q < 1.53) || (q > 1.78 && q < 1.8) || r() > 0.45 + 0.55 * abs(sin(q * 21) * cos(q * 47)));
      const a = r() * 2 * PI,
        x = cos(a) * q,
        z = sin(a) * q,
        w = turn([x, bell(r) * 0.003, z]),
        along = w[0] * sun[0] + w[1] * sun[1] + w[2] * sun[2],
        off = hypot(...w.map((v, i) => v - sun[i] * along)),
        shade = along < 0 && off < 0.78 ? 0.06 : 1;
      return [w, G.map((v) => v * shade * (0.55 + 0.6 * abs(sin(q * 21)))), 0.55];
    }
    if (t < 0.965) {
      const d = ballDir(r),
        lit = max(0.04, d[0] * sun[0] + d[1] * sun[1] + d[2] * sun[2]);
      return [[1.72 + d[0] * 0.13, 0.95 + d[1] * 0.13, -0.5 + d[2] * 0.13], O.map((v) => v * lit * 1.3), 0.6];
    }
    const d = ballDir(r);
    return [d.map((x) => x * (2.6 + r() * 2)), [0.4, 0.45, 0.6], 0.6];
  });
};
// a tree out of its own twigs
export const tree = ({
  bark = '#8a6a4a',
  leaf = ['#5fd38a', '#b8f27a', '#2fa86b'],
  ground = '#3f6f86',
  seed = 4,
} = {}) => {
  const e = dice(seed),
    twigs = [],
    tips = [];
  const grow = (a, dir, long, thick, level) => {
    const b = a.map((v, i) => v + dir[i] * long);
    twigs.push([a, b, thick, thick * 0.66, long * (thick + 0.012)]);
    if (level === 0) {
      tips.push(b);
      return;
    }
    const n = level > 4 ? 3 : 2 + (e() < 0.45 ? 1 : 0),
      off = e() * 6.28;
    for (let k = 0; k < n; k++) {
      const q = off + (k / n) * 2 * PI,
        w = 0.36 + 0.34 * e(),
        side = [cos(q) * w, 0.12 + 0.12 * e(), sin(q) * w],
        d = dir.map((v, i) => v * 0.86 + side[i]),
        l = hypot(...d);
      grow(
        b,
        d.map((v) => v / l),
        long * (0.7 + 0.14 * e()),
        thick * 0.62,
        level - 1,
      );
    }
    if (level < 4) tips.push(b);
  };
  grow([0, -1.05, 0], [0.04, 1, 0.02], 0.52, 0.07, 6);
  const sum = [];
  let all = 0;
  for (const t of twigs) sum.push((all += t[4]));
  const B = C(bark, 0.42),
    L = leaf.map((l) => C(l, 0.42)),
    G = C(ground, 0.3);
  return shape((t, r) => {
    if (t < 0.3) {
      const q = r() * all;
      let a = 0,
        b = sum.length - 1;
      while (a < b) {
        const m = (a + b) >> 1;
        if (sum[m] < q) a = m + 1;
        else b = m;
      }
      const [p, o, w, v] = twigs[a],
        u = r(),
        k = r() * 2 * PI,
        h = w + (v - w) * u;
      return [
        p.map((x, i) => x + (o[i] - x) * u + [cos(k) * h, 0, sin(k) * h][i]),
        B.map((x) => x * (0.5 + 0.7 * max(0, cos(k - 2.3)))),
        0.65,
      ];
    }
    if (t < 0.9) {
      const o = tips[floor(r() * tips.length)],
        d = ballDir(r),
        q = 0.13 * pow(r(), 0.45),
        p = o.map((x, i) => x + d[i] * q),
        lit = 0.45 + 0.75 * max(0, (p[1] + 0.2) * 0.55 - p[0] * 0.28);
      return [p, L[floor(r() * 3)].map((x) => x * lit), 0.75 + 0.4 * r()];
    }
    const a = r() * 2 * PI,
      q = 1.75 * sqrt(r());
    return [
      [cos(a) * q, -1.06 + 0.03 * wave(cos(a) * q * 3, 0, sin(a) * q * 3), sin(a) * q],
      G.map((x) => x * (1.15 - q * 0.6)),
      0.55,
    ];
  });
};
// a grown-up and a child on a hill, hand in hand, seen from behind, and all the stars
export const people = ({ coat = '#ffb27a', child = '#7fd0ff', sky = '#cfdcff', hill = '#31506e' } = {}) => {
    const limb = (list, x, z, k) =>
        list.map(([a, b, r1, r2]) => {
          const f = (p) => [x + p[0] * k, p[1] * k, z + p[2] * k];
          return [f(a), f(b), r1 * k, r2 * k];
        }),
      body = (hand) => [
        [[0, 1.62, 0], [0, 1.63, 0], 0.115, 0.115],
        [[0, 1.42, 0], [0, 1.52, 0], 0.05, 0.05],
        [[-0.13, 1.36, 0], [0.13, 1.36, 0], 0.075, 0.075],
        [[0, 1.34, 0], [0, 0.98, 0], 0.16, 0.15],
        [[0, 1.0, 0], [0, 0.66, 0], 0.16, 0.22],
        [[-0.09, 0.7, 0], [-0.1, 0.06, 0], 0.075, 0.05],
        [[0.09, 0.7, 0], [0.1, 0.06, 0], 0.075, 0.05],
        [[-0.21, 1.36, 0], [hand < 0 ? -0.33 : -0.25, 0.8, 0.02], 0.055, 0.04],
        [[0.21, 1.36, 0], [hand > 0 ? 0.33 : 0.25, 0.8, 0.02], 0.055, 0.04],
      ],
      hillY = (x, z) => -0.98 + 0.34 * exp(-(x * x) / 1.4) - 0.05 * z * z,
      y0 = hillY(0, 0),
      A = limb(body(1), -0.16, 0, 0.62).map(([a, b, r1, r2]) => [
        [a[0], a[1] + y0, a[2]],
        [b[0], b[1] + y0, b[2]],
        r1,
        r2,
      ]),
      kid = limb(
        body(-1).map(([a, b, r1, r2], i) => (i === 0 ? [a, b, 0.15, 0.15] : [a, b, r1, r2])),
        0.22,
        0,
        0.37,
      ).map(([a, b, r1, r2], i) => [
        [a[0], a[1] + y0 - 0.01, a[2]],
        i === 7 ? [0.045, y0 + 0.5, 0.01] : [b[0], b[1] + y0 - 0.01, b[2]],
        r1,
        r2,
      ]);
    A[8][1] = [0.045, y0 + 0.5, 0.01];
    const parts = [...A.map((l) => [l, 0]), ...kid.map((l) => [l, 1])],
      sum = [];
    let all = 0;
    for (const [[a, b, r1, r2]] of parts) sum.push((all += (hypot(b[0] - a[0], b[1] - a[1]) + r1 * 1.5) * (r1 + r2)));
    const K = [C(coat, 0.6), C(child, 0.6)],
      S = C(sky, 0.7),
      H = C(hill, 0.35),
      P = C('#b48cff', 0.4);
    return shape((t, r) => {
      if (t < 0.3) {
        const q = r() * all;
        let i = 0;
        while (sum[i] < q) i++;
        const [[a, b, r1, r2], who] = parts[i],
          u = min(1, max(0, r() * 1.3 - 0.15)),
          d = ballDir(r),
          h = r1 + (r2 - r1) * u,
          p = a.map((v, k) => v + (b[k] - v) * u + d[k] * h),
          rim = pow(1 - abs(d[2]), 1.5);
        return [p, K[who].map((v) => v * (0.16 + 0.95 * rim) * (0.7 + 0.6 * max(0, d[1]))), 0.6];
      }
      if (t < 0.52) {
        const x = bell(r) * 1.35,
          z = -0.6 + r() * 1.5;
        return [[x, hillY(x, z) - 0.02 * r(), z], H.map((v) => v * (0.5 + r() * 0.9)), 0.6];
      }
      if (t < 0.8) {
        const u = (r() - 0.5) * 9.4,
          w = bell(r) * 0.26 * (1 + 0.35 * wave(u * 2, 1, 0)),
          x = u * 0.86 + w * 0.5,
          y = 0.75 + u * 0.36 + w;
        if (abs(wave(x * 3, y * 3, 2)) < 0.12) return [[x, y, -3], S.map((v) => v * 0.12), 0.5];
        return [[x, y, -3 + r()], mix(S, P, r()).map((v) => v * 0.42 * exp(-w * w * 5)), 0.55];
      }
      const y = -0.75 + r() * 4.6,
        x = (r() - 0.5) * 12.5,
        m = pow(r(), 5),
        low = min(1, max(0, (y + 0.7) / 1.1));
      return [
        [x, y, -3 - r() * 0.6],
        mix(S, r() < 0.3 ? A3 : S, 0.6).map((v) => v * (0.35 + 1.4 * m) * low),
        0.55 + 2.1 * m,
      ];
    });
  },
  A3 = C('#ffc79a', 0.8);
export function fromObject(object, { glow = 0.7, light = [-0.5, 0.7, 0.6], fit = 2 } = {}) {
  return (n, r) => {
    object.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(object),
      mid = box.getCenter(new THREE.Vector3()),
      size = box.getSize(new THREE.Vector3()),
      k = fit / max(size.x, size.y, size.z),
      a = new THREE.Vector3(),
      b = new THREE.Vector3(),
      c = new THREE.Vector3(),
      m = new THREE.Matrix4(),
      tris = [],
      sum = [];
    let all = 0;
    const L = new THREE.Vector3(...light).normalize();
    object.traverse((o) => {
      if (!o.isMesh || !o.visible) return;
      const { position: q, color } = o.geometry.attributes,
        ix = o.geometry.index,
        mats = [o.material].flat(),
        many = o.isInstancedMesh ? o.count : 1,
        tint = new THREE.Color();
      for (let e = 0; e < many; e++) {
        m.copy(o.matrixWorld);
        if (o.isInstancedMesh) {
          const im = new THREE.Matrix4();
          o.getMatrixAt(e, im);
          m.multiply(im);
        }
        if (o.instanceColor) o.getColorAt(e, tint);
        else tint.set('#ffffff');
        const base = (mats[0].color ?? new THREE.Color('#ffffff')).clone().multiply(tint);
        for (let i = 0; i < (ix ? ix.count : q.count); i += 3) {
          const [x, y, z] = [0, 1, 2].map((j) => (ix ? ix.getX(i + j) : i + j));
          a.fromBufferAttribute(q, x).applyMatrix4(m);
          b.fromBufferAttribute(q, y).applyMatrix4(m);
          c.fromBufferAttribute(q, z).applyMatrix4(m);
          const nn = b.clone().sub(a).cross(c.clone().sub(a)),
            area = nn.length();
          if (!(area > 1e-10)) continue;
          const lit = 0.14 + 0.86 * max(0, nn.divideScalar(area).dot(L));
          tris.push([
            a.toArray(),
            b.toArray(),
            c.toArray(),
            (color ? [color.getX(x), color.getY(x), color.getZ(x)] : [1, 1, 1]).map(
              (v, j) => v * base.toArray()[j] * lit * glow,
            ),
          ]);
          sum.push((all += area));
        }
      }
    });
    if (!tris.length) throw new Error('cloud: the object has no triangles');
    return shape((t, q) => {
      const v = q() * all;
      let lo = 0,
        hi = sum.length - 1;
      while (lo < hi) {
        const h = (lo + hi) >> 1;
        if (sum[h] < v) lo = h + 1;
        else hi = h;
      }
      const [p1, p2, p3, col] = tris[lo];
      let u = q(),
        w = q();
      if (u + w > 1) {
        u = 1 - u;
        w = 1 - w;
      }
      return [
        [0, 1, 2].map((j) => (p1[j] + (p2[j] - p1[j]) * u + (p3[j] - p1[j]) * w - mid.getComponent(j)) * k),
        col,
        0.7,
      ];
    })(n, r);
  };
}
export const fromPoints = (points, colour = '#ffffff') => {
  const c = C(colour, 0.7);
  return shape((t, r) => [points[floor(r() * points.length)], c, 0.8]);
};

export function createCloud({
  count = 60000,
  shapes = [star(), galaxy()],
  size = 3.4,
  wild = 0.55,
  spread = 0.55,
  seed = 1,
  sort = true,
} = {}) {
  const H = ceil(count / W),
    n = H * W,
    K = shapes.length,
    place = new Float32Array(n * K * 4),
    tone = new Float32Array(n * K * 4);
  if (H * K > 8192) throw new Error('cloud: too many grains times shapes; 60000 grains allow 34 shapes');
  shapes.forEach((make, k) => {
    const { p, c, s } = make(n, dice(seed * 1000 + k));
    let order = null;
    if (sort) {
      order = Array.from({ length: n }, (_, i) => i).sort(
        (a, b) => p[a * 3] - p[b * 3] + 0.35 * (p[a * 3 + 1] - p[b * 3 + 1]),
      );
    }
    for (let i = 0; i < n; i++) {
      const q = order ? order[i] : i,
        o = (k * n + i) * 4;
      place.set([p[q * 3], p[q * 3 + 1], p[q * 3 + 2], s[q]], o);
      tone.set([c[q * 3], c[q * 3 + 1], c[q * 3 + 2], 1], o);
    }
  }); // sorted from left to right: every grain takes a short way, and the shape seems to flow
  const tex = (d, type) => {
      const t = new THREE.DataTexture(
        type === THREE.HalfFloatType ? Uint16Array.from(d, THREE.DataUtils.toHalfFloat) : d,
        W,
        H * K,
        THREE.RGBAFormat,
        type,
      );
      t.needsUpdate = true;
      return t;
    },
    U = {
      uPlace: { value: tex(place, THREE.FloatType) },
      uTone: { value: tex(tone, THREE.HalfFloatType) },
      uRows: { value: H },
      uAt: { value: 0 },
      uTime: { value: 0 },
      uSize: { value: size },
      uWild: { value: wild },
      uSpread: { value: spread },
      uTall: { value: 900 },
      uRay: { value: new THREE.Vector3(9, 9, 0) },
      uShow: { value: 1 },
    },
    g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 9);
  const mat = new THREE.ShaderMaterial({
    uniforms: U,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      uniform highp sampler2D uPlace; uniform sampler2D uTone; uniform int uRows;
      uniform float uAt,uTime,uSize,uWild,uSpread,uTall,uShow; uniform vec3 uRay; varying vec3 vC;
      float h1(float n){ return fract(sin(n*12.9898)*43758.5453); }
      vec3 flow(vec3 p,float t){
        return vec3(sin(p.y*2.1+t)+cos(p.z*1.7-t*.7),sin(p.z*1.9+t*.8)+cos(p.x*2.3+t*.5),
            sin(p.x*1.8-t*.6)+cos(p.y*2.2+t*.9));
      }
      void main(){
        int k=int(floor(uAt)),i=gl_VertexID; ivec2 c=ivec2(i%${W},i/${W});
        float r=h1(float(i%7919)+.5),r2=h1(float(i%6661)+91.); int last=${K - 1}; k=min(k,max(0,last-1));
        vec4 a=texelFetch(uPlace,c+ivec2(0,k*uRows),0),b=texelFetch(uPlace,c+ivec2(0,min(k+1,last)*uRows),0);
        vec3 ca=texelFetch(uTone,c+ivec2(0,k*uRows),0).rgb,cb=texelFetch(uTone,c+ivec2(0,min(k+1,last)*uRows),0).rgb;
        float f=clamp((uAt-float(k))*(1.+uSpread)-r*uSpread,0.,1.); f=f*f*(3.-2.*f); float way=sin(3.14159*f);
        vec3 p=mix(a.xyz,b.xyz,f); p+=flow(p*1.35+r*.6,uTime*.25)*way*uWild*(.35+.9*r2);
        float s=way*(r-.5)*1.1,cs=cos(s),sn=sin(s); p.xz=mat2(cs,sn,-sn,cs)*p.xz; p+=flow(p*4.+r2*6.,uTime*.5)*.006;
        vec4 mv=modelViewMatrix*vec4(p,1.); vec2 d=mv.xy-uRay.xy*-mv.z; float away=exp(-dot(d,d)*7.)*uRay.z;
        mv.xy+=normalize(d+1e-4)*away*.34; mv.z+=away*.2; gl_Position=projectionMatrix*mv;
        float px=uSize*mix(a.w,b.w,f)*uTall/1000.*projectionMatrix[1][1]*1.45/-mv.z; float dim=min(1.,px*px/1.7);
        gl_PointSize=max(px,1.3); vC=mix(ca,cb,f)*(1.+.55*way+away*.8)*dim*uShow;
        vC*=.82+.18*sin(uTime*(1.+2.*r)+r2*40.);
      }
    `,
    fragmentShader:
      'varying vec3 vC;void main(){float r=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,.12,r);gl_FragColor=vec4(vC*a,1.);\n#include <colorspace_fragment>\n}',
  });
  const object = new THREE.Points(g, mat);
  object.frustumCulled = false;
  let force = 0;
  return {
    object,
    count: n,
    shapes: K,
    uniforms: U,
    morph(f) {
      U.uAt.value = min(K - 1, max(0, f));
    },
    show(k) {
      U.uShow.value = k;
    },
    update(dt, { camera, pointer, height = innerHeight * (devicePixelRatio || 1) } = {}) {
      U.uTime.value += dt;
      U.uTall.value = height;
      force += ((pointer ? 1 : 0) - force) * (1 - exp(-dt * 4));
      if (pointer && camera) {
        const t = Math.tan((camera.fov * PI) / 360),
          v = camera.view?.enabled ? camera.view : null,
          x = v ? (pointer.x * 0.5 + 0.5 + v.offsetX / v.fullWidth) * 2 - 1 : pointer.x,
          y = v ? 1 - (0.5 - pointer.y * 0.5 + v.offsetY / v.fullHeight) * 2 : pointer.y;
        U.uRay.value.x += (x * t * camera.aspect - U.uRay.value.x) * (1 - exp(-dt * 12));
        U.uRay.value.y += (y * t - U.uRay.value.y) * (1 - exp(-dt * 12));
      }
      U.uRay.value.z = force;
    },
  };
}
