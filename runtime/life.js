// Living things in great numbers: shoals of fish, flocks of birds. They keep together, turn as one, and part when something comes. One draw call for all of them; bodies are bent on the graphics card.
//   const shoal = createSwarm({ kind: 'fish', count: 600, around: [0, 0, 0], room: [14, 5, 14] });  scene.add(shoal.object);
//   shoal.update(seconds, { fear: [[x, y, z, radius], ...] });      fear: places they swim round: the diver, the mouse, the ship
// kind   fish (spindle, forked tail, dark back, bright belly), bird (white, long wings that beat), butterfly. size: length of the body in
//     metres; colours: { back, side, belly }
// loft(rings, parts)      a body from rings { x, y, high, wide }: ships, fish, bottles, whales: everything whose section changes on the way
// Rules after Reynolds 1987 (keep away, go along, stay together); a grid finds the neighbours, so 600 cost about 0.6 ms (ours)
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const { sin, cos, PI, min, max, hypot, floor, sqrt, exp } = Math,
  mix = (a, b, t) => a + (b - a) * t;
export function loft(rings, parts = 14) {
  if (rings.at(-1).x > rings[0].x) rings = [...rings].reverse(); // either way round, the skin looks outward
  const p = [],
    index = [],
    n = parts;
  rings.forEach(({ x, y = 0, high, wide, z = 0 }) => {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 2 * PI;
      p.push(x, y + (cos(a) * high) / 2, z + (sin(a) * wide) / 2);
    }
  });
  for (let r = 0; r < rings.length - 1; r++)
    for (let i = 0; i < n; i++) {
      const a = r * n + i,
        b = r * n + ((i + 1) % n),
        c = a + n,
        d = b + n;
      index.push(a, c, b, b, c, d);
    }
  for (const [ring, way] of [
    [0, 1],
    [rings.length - 1, -1],
  ]) {
    const q = rings[ring],
      m = p.length / 3;
    p.push(q.x, q.y ?? 0, q.z ?? 0);
    for (let i = 0; i < n; i++) {
      const a = ring * n + i,
        b = ring * n + ((i + 1) % n);
      if (way > 0) index.push(m, a, b);
      else index.push(m, b, a);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}
// a thin plate from an outline, seen from both sides; every point: [x, y]. up: 'y' stands, 'z' lies flat
function plate(points, up = 'y', off = 0) {
  const s = new THREE.ShapeGeometry(new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y))), 6),
    g = s.toNonIndexed();
  g.deleteAttribute('uv');
  if (up === 'z') g.rotateX(PI / 2);
  g.translate(0, up === 'z' ? off : 0, 0);
  return g;
}
const tint = (g, colour) => {
  const q = g.index ? g.toNonIndexed() : g,
    n = q.attributes.position.count,
    c = new Float32Array(n * 3),
    k = new THREE.Color(),
    p = q.attributes.position;
  q.deleteAttribute('uv');
  for (let i = 0; i < n; i++) {
    colour(k, p.getX(i), p.getY(i), p.getZ(i));
    c.set([k.r, k.g, k.b], i * 3);
  }
  q.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return q;
};

const BODY = {
  // one long, nose at +x. bend: how it moves; wave: how strongly, beats: how often a second
  fish: {
    colours: { back: '#23435c', side: '#a9bcc6', belly: '#eef2f0' },
    bend: 'swim',
    beats: 2.6,
    speed: 2.4,
    turn: 2.6,
    tilt: 0.35,
    make(k) {
      const at = [
          [0.5, 0.02],
          [0.47, 0.07],
          [0.4, 0.13],
          [0.3, 0.185],
          [0.17, 0.22],
          [0.02, 0.215],
          [-0.13, 0.175],
          [-0.26, 0.115],
          [-0.36, 0.062],
          [-0.42, 0.045],
        ],
        body = tint(
          loft(
            at.map(([x, h]) => ({ x, high: h, wide: h * 0.56 })),
            12,
          ),
          (c, x, y) => {
            const h = y / 0.11;
            c.copy(k.side)
              .lerp(k.back, THREE.MathUtils.smoothstep(h, 0.15, 0.75))
              .lerp(k.belly, THREE.MathUtils.smoothstep(-h, 0.1, 0.8));
          },
        );
      const eye = (z) => [
        tint(new THREE.SphereGeometry(0.017, 6, 4).scale(1, 1, 0.5).translate(0.4, 0.018, z), (c) => c.set('#e8e2c8')),
        tint(new THREE.SphereGeometry(0.011, 6, 4).scale(1, 1, 0.5).translate(0.402, 0.018, z * 1.16), (c) =>
          c.set('#0b0c0e'),
        ),
      ];
      const fin = (c) => c.copy(k.back).lerp(k.side, 0.45);
      return [
        body,
        ...eye(0.036),
        ...eye(-0.036),
        tint(
          plate([
            [-0.39, 0],
            [-0.58, 0.15],
            [-0.545, 0.05],
            [-0.5, 0],
            [-0.545, -0.05],
            [-0.58, -0.15],
          ]),
          fin,
        ),
        tint(
          plate([
            [0.14, 0.1],
            [0.02, 0.175],
            [-0.02, 0.15],
            [-0.1, 0.09],
          ]),
          fin,
        ),
        tint(
          plate([
            [-0.08, -0.09],
            [-0.15, -0.14],
            [-0.2, -0.07],
          ]),
          fin,
        ),
      ];
    },
  },
  bird: {
    colours: { back: '#8d99a3', side: '#f2f2ee', belly: '#ffffff' },
    bend: 'beat',
    beats: 2.2,
    speed: 9,
    turn: 1.3,
    tilt: 0.9,
    make(k) {
      const at = [
          [0.5, 0.015],
          [0.43, 0.05],
          [0.36, 0.1],
          [0.27, 0.105],
          [0.1, 0.15],
          [-0.1, 0.14],
          [-0.3, 0.07],
          [-0.4, 0.02],
        ],
        body = tint(
          loft(
            at.map(([x, h]) => ({ x, high: h, wide: h * 1.05 })),
            8,
          ),
          (c, x, y) => {
            c.copy(x > 0.44 ? new THREE.Color('#e2a13a') : y > 0.03 ? k.side : k.belly);
          },
        );
      const wing = (s) =>
        tint(
          plate(
            [
              [0.2, 0.05 * s],
              [0.24, 0.45 * s],
              [0.1, 1.05 * s],
              [0.02, 1.08 * s],
              [0.02, 0.6 * s],
              [-0.08, 0.05 * s],
            ],
            'z',
            0.03,
          ),
          (c, x, y, z) => c.copy(Math.abs(z) > 0.86 ? new THREE.Color('#2b2f33') : k.back),
        );
      return [
        body,
        wing(1),
        wing(-1),
        tint(
          plate(
            [
              [-0.3, -0.03],
              [-0.55, -0.1],
              [-0.55, 0.1],
              [-0.3, 0.03],
            ],
            'z',
          ),
          (c) => c.copy(k.side),
        ),
      ];
    },
  },
  butterfly: {
    colours: { back: '#d9772b', side: '#f0a43c', belly: '#2a1c14' },
    bend: 'beat',
    beats: 7,
    speed: 1.6,
    turn: 3.4,
    tilt: 0.3,
    make(k) {
      const wing = (s) =>
        tint(
          plate(
            [
              [0.05, 0],
              [0.42, 0.55 * s],
              [0.3, 0.78 * s],
              [0, 0.6 * s],
              [-0.06, 0.45 * s],
              [-0.36, 0.5 * s],
              [-0.42, 0.24 * s],
              [-0.1, 0],
            ],
            'z',
          ),
          (c, x, y, z) => c.copy(hypot(x, z) > 0.62 ? k.belly : hypot(x, z) > 0.35 ? k.back : k.side),
        );
      return [
        tint(
          loft(
            [
              [0.28, 0.02],
              [0.1, 0.06],
              [-0.3, 0.02],
            ].map(([x, h]) => ({ x, high: h, wide: h })),
            6,
          ),
          (c) => c.copy(k.belly),
        ),
        wing(1),
        wing(-1),
      ];
    },
  },
};
export function createSwarm({
  kind = 'fish',
  count = 400,
  size = 0.35,
  around = [0, 0, 0],
  room = [12, 4, 12],
  colours = {},
  seed = 3,
  speed = null,
  shine = 0.35,
} = {}) {
  const b = BODY[kind];
  if (!b) throw new Error(`life: kind is ${Object.keys(BODY).join(', ')}, not ${kind}`);
  let s = seed * 7919 + 13;
  const next = () => (s = (s * 16807) % 2147483647) / 2147483647,
    k = Object.fromEntries(Object.entries({ ...b.colours, ...colours }).map(([n, c]) => [n, new THREE.Color(c)]));
  const g = mergeGeometries(b.make(k)),
    beat = new Float32Array(count * 2),
    U = { uTime: { value: 0 } },
    m = new THREE.MeshStandardMaterial({
      vertexColors: true,
      side: THREE.DoubleSide,
      roughness: 0.42,
      metalness: kind === 'fish' ? shine : 0,
    }),
    swift = speed ?? b.speed * (kind === 'fish' ? sqrt(size / 0.35) : 1);
  for (let i = 0; i < count; i++) {
    beat[i * 2] = next() * 6.28;
    beat[i * 2 + 1] = mix(0.85, 1.2, next());
  }
  g.setAttribute('aBeat', new THREE.InstancedBufferAttribute(beat, 2));
  m.onBeforeCompile = (x) => {
    x.uniforms.uTime = U.uTime;
    x.vertexShader = `uniform float uTime;attribute vec2 aBeat;\n${x.vertexShader}`.replace(
      '#include <begin_vertex>',
      b.bend === 'swim'
        ? `
          vec3 transformed=position;
          {
            float t=uTime*aBeat.y*${(b.beats * 6.28).toFixed(3)}+aBeat.x,back=clamp(.42-position.x,0.,1.);
            transformed.z+=sin(t-back*4.6)*back*back*.17;
          }
        ` // the wave runs from the head to the tail and grows on its way
        : `
          vec3 transformed=position;
          {
            float t=uTime*aBeat.y*${(b.beats * 6.28).toFixed(3)}+aBeat.x,out_=abs(position.z),
                glide=${kind === 'bird' ? 'smoothstep(-.2,.5,sin(uTime*.6+aBeat.x*3.))' : '1.'};
            float a=(sin(t)*.62+.12)*glide+(1.-glide)*.14; float late=(sin(t-.9)*.5)*glide*smoothstep(.45,1.05,out_);
            transformed.y+=sin(a)*out_+late*(out_-.45)*step(.45,out_)*.9; transformed.z*=mix(1.,cos(a),.8);
          }
        `,
    );
  };
  const object = new THREE.InstancedMesh(g, m, count);
  object.frustumCulled = false;
  object.castShadow = false;
  object.name = kind;
  const p = new Float32Array(count * 3),
    v = new Float32Array(count * 3),
    roll = new Float32Array(count),
    near = size * (kind === 'fish' ? 2 : 4.5),
    see = near * 2.6,
    grid = new Map(),
    key = (x, y, z) => (floor(x / see) + 512) * 1048576 + (floor(y / see) + 512) * 1024 + floor(z / see) + 512,
    home = [...around];
  for (let i = 0; i < count; i++) {
    const a = next() * 2 * PI,
      r = sqrt(next()) * 0.6;
    p[i * 3] = home[0] + cos(a) * r * room[0];
    p[i * 3 + 1] = home[1] + (next() - 0.5) * room[1];
    p[i * 3 + 2] = home[2] + sin(a) * r * room[2];
    v[i * 3] = -sin(a) * swift;
    v[i * 3 + 2] = cos(a) * swift;
  }
  const M = new THREE.Matrix4(),
    X = new THREE.Vector3(),
    Y = new THREE.Vector3(),
    Z = new THREE.Vector3(),
    up = new THREE.Vector3(0, 1, 0);
  let time = 0;
  function update(dt, { fear = [], goal = null } = {}) {
    if (!(dt > 0)) return;
    dt = min(dt, 0.05);
    time += dt;
    U.uTime.value = time;
    grid.clear();
    for (let i = 0; i < count; i++) {
      const h = key(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]);
      let l = grid.get(h);
      if (!l) grid.set(h, (l = []));
      l.push(i);
    }
    const gx = goal?.[0] ?? home[0] + sin(time * 0.13) * room[0] * 0.45,
      gy = goal?.[1] ?? home[1] + sin(time * 0.19 + 1) * room[1] * 0.3,
      gz = goal?.[2] ?? home[2] + cos(time * 0.11) * room[2] * 0.45;
    for (let i = 0; i < count; i++) {
      const o = i * 3,
        x = p[o],
        y = p[o + 1],
        z = p[o + 2];
      let ax = 0,
        ay = 0,
        az = 0,
        cx = 0,
        cy = 0,
        cz = 0,
        wx = 0,
        wy = 0,
        wz = 0,
        n = 0;
      look: for (let dx = -1; dx <= 1; dx++)
        for (let dy = -1; dy <= 1; dy++)
          for (let dz = -1; dz <= 1; dz++) {
            const l = grid.get(key(x + dx * see, y + dy * see, z + dz * see));
            if (!l) continue;
            for (const j of l) {
              if (j === i) continue;
              const q = j * 3,
                ex = x - p[q],
                ey = y - p[q + 1],
                ez = z - p[q + 2],
                d = hypot(ex, ey, ez);
              if (d > see || d < 1e-5) continue;
              if (d < near) {
                const f = (1 - d / near) / d;
                ax += ex * f;
                ay += ey * f;
                az += ez * f;
              }
              cx += p[q];
              cy += p[q + 1];
              cz += p[q + 2];
              wx += v[q];
              wy += v[q + 1];
              wz += v[q + 2];
              if (++n > 10) break look;
            }
          }
      let fx = ax * 9,
        fy = ay * 9,
        fz = az * 9;
      if (n) {
        fx += (cx / n - x) * 0.7 + (wx / n - v[o]) * 1.5;
        fy += (cy / n - y) * 0.7 + (wy / n - v[o + 1]) * 1.5;
        fz += (cz / n - z) * 0.7 + (wz / n - v[o + 2]) * 1.5;
      }
      const hx = gx - x,
        hy = gy - y,
        hz = gz - z,
        far = min(3, hypot(hx / room[0], hy / room[1], hz / room[2]));
      fx += (hx / room[0]) * swift * (0.5 + far * far * 2);
      fy += (hy / room[1]) * swift * (0.4 + far * far * 1.4);
      fz += (hz / room[2]) * swift * (0.5 + far * far * 2);
      fx += (-hz / room[2]) * swift * 0.9;
      fz += (hx / room[0]) * swift * 0.9; // round the goal, not into it
      const pull = hypot(fx, fy, fz),
        most = swift * 14;
      if (pull > most) {
        fx *= most / pull;
        fy *= most / pull;
        fz *= most / pull;
      } // no force can throw them out of the world
      let hurry = 1;
      for (const [qx, qy, qz, r] of fear) {
        const ex = x - qx,
          ey = y - qy,
          ez = z - qz,
          d = hypot(ex, ey, ez),
          wide = r * 1.9;
        if (d < wide && d > 1e-4) {
          const f = ((1 - d / wide) ** 1.3 * swift * 16) / d;
          fx += ex * f;
          fy += ey * f;
          fz += ez * f;
          hurry = max(hurry, 1 + (1 - d / wide) * 1.3);
        }
      }
      const vx = v[o],
        vz = v[o + 2];
      let nx = vx + fx * dt,
        ny = (v[o + 1] + fy * dt) * (1 - dt * 0.6),
        nz = vz + fz * dt;
      const l = hypot(nx, ny, nz) || 1,
        w = mix(l, swift * hurry * beat[i * 2 + 1], 1 - exp(-dt * 3));
      nx *= w / l;
      ny *= w / l;
      nz *= w / l;
      v[o] = nx;
      v[o + 1] = ny;
      v[o + 2] = nz;
      p[o] = x + nx * dt;
      p[o + 1] = y + ny * dt;
      p[o + 2] = z + nz * dt;
      const lean = max(-1, min(1, (vx * nz - vz * nx) / (w * w + 1e-6) / dt / b.turn)) * b.tilt;
      roll[i] += (lean - roll[i]) * (1 - exp(-dt * 5));
      X.set(nx, ny, nz).normalize();
      Z.crossVectors(X, up).normalize();
      Y.crossVectors(Z, X);
      const c = cos(roll[i]),
        q = sin(roll[i]);
      M.makeBasis(
        X,
        Y.clone().multiplyScalar(c).addScaledVector(Z, q),
        Z.clone().multiplyScalar(c).addScaledVector(Y, -q),
      );
      M.scale(up.set(size, size, size));
      up.set(0, 1, 0);
      M.setPosition(p[o], p[o + 1], p[o + 2]);
      object.setMatrixAt(i, M);
    }
    object.instanceMatrix.needsUpdate = true;
  }
  update(1 / 60);
  return { object, update, places: p, moves: v, home };
}
export const kinds = Object.keys(BODY);
