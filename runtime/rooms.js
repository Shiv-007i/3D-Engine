// Flats and houses from a floor plan: walls with windows and doors, floors, furniture, and the true sun. For real estate, architects, hotels, dolls' houses.
//   const flat = createRooms({ high: 2.6, walls: [{ from: [0, 0], to: [9, 0], thick: 0.3, open: [{ at: 1.2, wide: 2.4, low: 0, high: 2.3 }]
//       }], floors: [{ room: 'Living', area: [0, 0, 5.4, 6], kind: 'oak' }], things: [['sofa', 2, 1.2, 180], ['plant', 5, 5]] });
//   scene.add(flat.object);      metres; x to the right, z towards the viewer. flat.glass, flat.lamps (materials: raise emissiveIntensity at night)
// open   holes in a wall: at (metres from its beginning), wide, low, high (above the floor). door: true gives a leaf that stands open;
//     bare: true only a hole; else a window with frame and glass
// floors   kind: oak, tile, stone, deck, carpet; area: [x0, z0, x1, z1]
// things   [kind, x, z, turn in degrees, options]: bed, sofa, armchair, table (seats), kitchen (long), island, bath, basin, toilet, shower,
//     desk, shelf, wardrobe, rug, lamp, plant, tv, bike, bench, car. furniture(kind, options) gives a single one
// sunAt(latitude, day of the year, hour)      the way to the sun and how high it stands: { way: [x, y, z], up: degrees }; north is -z
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { still } from './merge.js';

const { sin, cos, PI, max, min, hypot, atan2, asin, abs } = Math,
  C = (h) => new THREE.Color(h),
  std = (color, more = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, ...more });
const M = {
  white: std('#f3f0ea'),
  cloth: std('#8c9aa0', { roughness: 0.95 }),
  sand: std('#cdb894', { roughness: 0.95 }),
  rust: std('#b5603c', { roughness: 0.95 }),
  oak: std('#b98b57', { roughness: 0.6 }),
  dark: std('#2f3236'),
  steel: std('#c9cdd0', { metalness: 0.9, roughness: 0.35 }),
  stone: std('#b9b5ad', { roughness: 0.55 }),
  leaf: std('#4c7a48', { roughness: 0.85 }),
  leaf2: std('#6f9a52', { roughness: 0.85 }),
  pot: std('#c9805a'),
  linen: std('#e9e4da', { roughness: 0.95 }),
  blue: std('#54728c', { roughness: 0.95 }),
  screen: std('#111418', { roughness: 0.25 }),
  green: std('#5f7466'),
};
// a box that stands on y, with a small slope on its edges so that light catches it
const soft = (w, h, d, r = 0.03) => {
  r = min(r, w / 2.2, h / 2.2, d / 2.2);
  const s = new THREE.Shape(),
    a = w / 2 - r,
    b = d / 2 - r;
  s.moveTo(-a, -b);
  s.lineTo(a, -b);
  s.lineTo(a, b);
  s.lineTo(-a, b);
  s.closePath();
  return new THREE.ExtrudeGeometry(s, {
    depth: h - 2 * r,
    bevelThickness: r,
    bevelSize: r,
    bevelSegments: 2,
    curveSegments: 1,
  })
    .rotateX(-PI / 2)
    .translate(0, r, 0);
};
export function furniture(kind, o = {}) {
  const g = new THREE.Group(),
    box = (w, h, d, x, y, z, m, r) => {
      const b = new THREE.Mesh(soft(w, h, d, r), m);
      b.position.set(x, y, z);
      g.add(b);
      return b;
    },
    tube = (r, h, x, y, z, m, r2 = r, n = 14) => {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(r2, r, h, n).translate(0, h / 2, 0), m);
      b.position.set(x, y, z);
      g.add(b);
      return b;
    },
    legs = (w, d, h, m = M.oak) => {
      for (const x of [-1, 1])
        for (const z of [-1, 1]) tube(0.022, h, x * (w / 2 - 0.06), 0, z * (d / 2 - 0.06), m, 0.03, 8);
    };
  const chair = (x, z, a, m = M.oak) => {
    const c = new THREE.Group();
    const put = (w, h, d, px, y, pz) => {
      const b = new THREE.Mesh(soft(w, h, d, 0.015), m);
      b.position.set(px, y, pz);
      c.add(b);
    };
    put(0.42, 0.04, 0.42, 0, 0.44, 0);
    put(0.42, 0.34, 0.035, 0, 0.5, -0.2);
    for (const i of [-1, 1]) for (const j of [-1, 1]) put(0.035, 0.44, 0.035, i * 0.18, 0, j * 0.18);
    c.position.set(x, 0, z);
    c.rotation.y = a;
    g.add(c);
  };
  const make = {
    bed() {
      const w = o.wide ?? 1.6;
      box(w + 0.1, 0.3, 2.1, 0, 0.06, 0, M.oak);
      box(w, 0.2, 2, 0, 0.34, 0.02, M.linen, 0.07);
      box(w + 0.02, 0.13, 1.35, 0, 0.45, 0.35, o.colour ? std(o.colour, { roughness: 0.95 }) : M.blue, 0.06);
      box(w + 0.1, 0.62, 0.07, 0, 0.3, -1.05, M.oak);
      for (const x of w > 1.2 ? [-0.38, 0.38] : [0]) box(0.62, 0.15, 0.4, (x * w) / 1.6, 0.5, -0.72, M.white, 0.07);
    },
    sofa() {
      const w = o.long ?? 2.2,
        m = o.colour ? std(o.colour, { roughness: 0.95 }) : M.cloth;
      box(w, 0.26, 0.92, 0, 0.12, 0, m, 0.06);
      box(w, 0.46, 0.22, 0, 0.34, -0.36, m, 0.08);
      for (const x of [-1, 1]) box(0.2, 0.34, 0.92, x * (w / 2 - 0.1), 0.26, 0, m, 0.07);
      const n = Math.round(w / 0.85);
      for (let i = 0; i < n; i++)
        box((w - 0.44) / n - 0.02, 0.16, 0.66, -(w - 0.44) / 2 + ((i + 0.5) * (w - 0.44)) / n, 0.36, 0.1, m, 0.06);
      const p = box(0.42, 0.4, 0.13, -w / 2 + 0.46, 0.5, -0.14, M.rust, 0.06);
      p.rotation.x = -0.25;
      legs(w, 0.9, 0.12, M.dark);
    },
    armchair() {
      const m = o.colour ? std(o.colour, { roughness: 0.95 }) : M.rust;
      box(0.72, 0.2, 0.72, 0, 0.22, 0, m, 0.07);
      box(0.72, 0.5, 0.18, 0, 0.36, -0.3, m, 0.08).rotation.x = -0.12;
      for (const x of [-1, 1]) box(0.12, 0.26, 0.66, x * 0.35, 0.32, 0, m, 0.05);
      legs(0.7, 0.7, 0.24);
    },
    table() {
      const n = o.seats ?? 4,
        w = max(0.9, (n / 2) * 0.62 + 0.1),
        d = 0.88;
      box(w, 0.045, d, 0, 0.71, 0, M.oak, 0.015);
      legs(w, d, 0.71);
      for (let i = 0; i < n; i++) {
        const s = i % 2 ? 1 : -1;
        chair(
          -w / 2 + ((Math.floor(i / 2) + 0.5) * w) / Math.ceil(n / 2),
          s * 0.62,
          s > 0 ? PI : 0,
          o.chairs === 'dark' ? M.dark : M.oak,
        );
      }
      tube(0.13, 0.07, 0.06, 0.755, 0, M.white, 0.17);
    },
    kitchen() {
      const w = o.long ?? 3;
      box(w, 0.86, 0.6, 0, 0, 0, o.colour ? std(o.colour) : M.green, 0.01);
      box(w + 0.02, 0.035, 0.63, 0, 0.86, 0.01, M.stone, 0.008);
      for (let x = -w / 2 + 0.6; x < w / 2 - 0.05; x += 0.6) box(0.006, 0.74, 0.006, x, 0.08, 0.302, M.dark, 0.001);
      box(0.58, 0.01, 0.5, -w / 2 + 0.9, 0.896, 0, M.screen, 0.003);
      box(0.52, 0.02, 0.4, w / 2 - 0.8, 0.885, 0, M.steel, 0.005);
      tube(0.012, 0.28, w / 2 - 0.8, 0.9, -0.22, M.steel);
      box(0.62, 2.06, 0.62, w / 2 + 0.32, 0, 0, M.white, 0.012);
      if (o.shelf !== false) box(w * 0.7, 0.03, 0.25, -w * 0.12, 1.5, -0.17, M.oak, 0.006);
    },
    island() {
      box(o.long ?? 1.8, 0.88, 0.8, 0, 0, 0, M.white, 0.012);
      box((o.long ?? 1.8) + 0.12, 0.04, 0.98, 0, 0.88, 0.04, M.oak, 0.01);
      for (const x of [-0.45, 0.45]) {
        tube(0.17, 0.04, x, 0.62, 0.78, M.dark);
        tube(0.014, 0.62, x, 0, 0.78, M.dark);
      }
    },
    bath() {
      box(0.78, 0.56, 1.72, 0, 0, 0, M.white, 0.09);
      box(0.58, 0.02, 1.48, 0, 0.55, 0, std('#a9cdd6', { roughness: 0.15 }), 0.006);
      tube(0.014, 0.22, 0, 0.56, -0.8, M.steel);
    },
    basin() {
      box(o.long ?? 0.9, 0.42, 0.46, 0, 0.42, 0, M.oak, 0.012);
      box((o.long ?? 0.9) * 0.55, 0.1, 0.36, 0, 0.84, 0, M.white, 0.04);
      box(o.long ?? 0.9, 0.85, 0.02, 0, 1.15, -0.22, M.steel, 0.004);
    },
    toilet() {
      box(0.36, 0.4, 0.5, 0, 0, 0.06, M.white, 0.1);
      box(0.42, 0.9, 0.14, 0, 0, -0.24, M.white, 0.02);
    },
    shower() {
      box(0.95, 0.04, 0.95, 0, 0, 0, M.white, 0.01);
      tube(0.012, 2.1, -0.4, 0, -0.4, M.steel);
      tube(0.13, 0.02, -0.12, 2.06, -0.12, M.steel);
      const p = new THREE.Mesh(
        new THREE.BoxGeometry(0.95, 1.95, 0.012),
        new THREE.MeshStandardMaterial({ color: '#cfe4e6', transparent: true, opacity: 0.25, roughness: 0.05 }),
      );
      p.position.set(0, 1, 0.47);
      g.add(p);
    },
    desk() {
      box(1.4, 0.035, 0.68, 0, 0.71, 0, M.oak, 0.008);
      legs(1.4, 0.68, 0.71, M.dark);
      box(0.6, 0.36, 0.02, 0, 0.86, -0.18, M.screen, 0.006);
      box(0.14, 0.13, 0.12, 0, 0.745, -0.2, M.dark, 0.01);
      chair(0, 0.5, PI, M.dark);
    },
    shelf() {
      const w = o.long ?? 1.2,
        h = o.high ?? 1.9;
      for (const x of [-1, 1]) box(0.03, h, 0.3, (x * w) / 2, 0, 0, M.oak, 0.004);
      const tones = [M.rust, M.blue, M.sand, M.white, M.green, M.dark];
      for (let y = 0.05, k = 0; y < h; y += 0.36, k++) {
        box(w, 0.025, 0.3, 0, y, 0, M.oak, 0.004);
        if (y + 0.3 < h)
          for (let x = -w / 2 + 0.07, i = 0; x < w / 2 - 0.09 && i < 40; i++) {
            const t = 0.022 + ((i * 7 + k * 3) % 5) * 0.007;
            if ((i * 5 + k * 11) % 9 < 7)
              box(
                t,
                0.18 + ((i * 3 + k) % 4) * 0.025,
                0.2,
                x + t / 2,
                y + 0.025,
                -0.02,
                tones[(i * 5 + k * 2) % 6],
                0.003,
              );
            x += t + 0.004;
          }
      }
    },
    wardrobe() {
      const w = o.long ?? 1.8;
      box(w, 2.15, 0.6, 0, 0, 0, o.colour ? std(o.colour) : M.white, 0.01);
      for (let x = -w / 2 + 0.6; x < w / 2 - 0.1; x += 0.6) box(0.008, 2.05, 0.006, x, 0.05, 0.303, M.dark, 0.001);
    },
    rug() {
      box(o.long ?? 2.4, 0.014, o.wide ?? 1.7, 0, 0.002, 0, o.colour ? std(o.colour, { roughness: 1 }) : M.sand, 0.004);
    },
    lamp() {
      tube(0.14, 0.02, 0, 0, 0, M.dark);
      tube(0.011, 1.5, 0, 0, 0, M.dark);
      tube(0.2, 0.24, 0, 1.42, 0, o.glow ?? M.linen, 0.13, 18);
    },
    tv() {
      box(1.8, 0.36, 0.38, 0, 0.12, 0, M.oak, 0.012);
      box(1.35, 0.76, 0.035, 0, 0.62, -0.08, M.screen, 0.01);
    },
    plant() {
      const s = o.size ?? 1;
      tube(0.13 * s, 0.26 * s, 0, 0, 0, M.pot, 0.17 * s);
      for (let i = 0; i < 15; i++) {
        const a = i * 2.4,
          t = i / 15,
          l = new THREE.Mesh(new THREE.SphereGeometry(1, 7, 5), i % 3 ? M.leaf : M.leaf2);
        l.scale.set(0.05 * s, 0.2 * s, 0.1 * s);
        l.position.set(cos(a) * (0.17 - 0.08 * t) * s, (0.4 + t * 0.62) * s, sin(a) * (0.17 - 0.08 * t) * s);
        l.rotation.set(sin(a) * 0.8, -a, -cos(a) * 0.8);
        g.add(l);
      }
    },
    bench() {
      box(1.5, 0.05, 0.4, 0, 0.42, 0, M.oak, 0.01);
      for (const x of [-0.6, 0.6]) box(0.06, 0.42, 0.36, x, 0, 0, M.dark, 0.008);
    },
    bike() {
      for (const x of [-0.52, 0.52]) {
        const w = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.018, 8, 30), M.dark);
        w.position.set(x, 0.34, 0);
        g.add(w);
      }
      const bar = (a, b, m = M.rust) => {
        const A = new THREE.Vector3(...a),
          B = new THREE.Vector3(...b),
          t = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, A.distanceTo(B), 8), m);
        t.position.copy(A).lerp(B, 0.5);
        t.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.sub(A).normalize());
        g.add(t);
      };
      bar([-0.52, 0.34, 0], [-0.16, 0.82, 0]);
      bar([-0.52, 0.34, 0], [-0.04, 0.3, 0]);
      bar([-0.16, 0.82, 0], [-0.04, 0.3, 0]);
      bar([-0.16, 0.78, 0], [0.36, 0.8, 0]);
      bar([-0.04, 0.3, 0], [0.38, 0.74, 0]);
      bar([0.35, 0.9, 0], [0.52, 0.34, 0]);
      bar([0.35, 0.95, -0.22], [0.35, 0.95, 0.22], M.dark);
      box(0.24, 0.05, 0.12, -0.2, 0.86, 0, M.dark, 0.02);
    },
    car() {
      const m = std(o.colour ?? '#8fa3a8', { roughness: 0.35, metalness: 0.3 }),
        dark = std('#1d2226', { roughness: 0.2 });
      box(4.1, 0.5, 1.74, 0, 0.32, 0, m, 0.14);
      const s = new THREE.Shape(
          [
            [-1.75, 0],
            [1.05, 0],
            [0.45, 0.56],
            [-1.15, 0.58],
          ].map((p) => new THREE.Vector2(...p)),
        ),
        roof = new THREE.Mesh(
          new THREE.ExtrudeGeometry(s, {
            depth: 1.44,
            bevelSize: 0.05,
            bevelThickness: 0.05,
            bevelSegments: 2,
          }).translate(0, 0, -0.72),
          dark,
        );
      roof.position.y = 0.8;
      g.add(roof);
      box(1.5, 0.05, 1.4, -0.36, 1.37, 0, m, 0.02);
      for (const x of [-1.28, 1.3])
        for (const z of [-0.78, 0.78]) {
          const w = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.22, 22).rotateX(PI / 2), M.dark);
          w.position.set(x, 0.33, z);
          g.add(w);
        }
    },
  }[kind];
  if (!make) throw new Error(`rooms: no furniture called ${kind}`);
  make();
  return g;
}
const floorPictures = {};
function floorPicture(kind) {
  if (floorPictures[kind]) return floorPictures[kind];
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = c.height = 1024;
  const x = c.getContext('2d');
  let s = 9;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647,
    base = {
      oak: [196, 150, 98],
      deck: [150, 116, 84],
      tile: [214, 214, 208],
      stone: [186, 180, 170],
      carpet: [176, 170, 160],
    }[kind];
  const paint = (k) => `rgb(${base.map((v) => Math.round(v * k)).join()})`;
  x.fillStyle = paint(1);
  x.fillRect(0, 0, 1024, 1024);
  if (kind === 'oak' || kind === 'deck') {
    const n = kind === 'oak' ? 16 : 14,
      h = 1024 / n;
    for (let i = 0; i < n; i++) {
      let at = -r() * 500;
      while (at < 1024) {
        const l = 300 + r() * 420,
          k = 0.86 + r() * 0.26;
        x.fillStyle = paint(k);
        x.fillRect(at, i * h, l, h);
        for (let j = 0; j < 15; j++) {
          x.strokeStyle = `rgba(70,40,15,${0.03 + r() * 0.09})`;
          x.lineWidth = 0.6 + r() * 1.6;
          const y = i * h + r() * h;
          x.beginPath();
          x.moveTo(at, y);
          x.bezierCurveTo(at + l * 0.3, y + (r() - 0.5) * 12, at + l * 0.6, y + (r() - 0.5) * 12, at + l, y);
          x.stroke();
        }
        x.fillStyle = 'rgba(40,22,8,.42)';
        x.fillRect(at, i * h, 2, h);
        x.fillRect(at, i * h, l, kind === 'deck' ? 6 : 1.6);
        at += l;
      }
    }
  } else if (kind === 'carpet')
    for (let i = 0; i < 26000; i++) {
      x.fillStyle = `rgba(${r() < 0.5 ? '255,255,255' : '40,30,20'},.05)`;
      x.fillRect(r() * 1024, r() * 1024, 3, 3);
    }
  else {
    const n = kind === 'tile' ? 6 : 3,
      h = 1024 / n;
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        x.fillStyle = paint(0.93 + r() * 0.12);
        x.fillRect(i * h, j * h, h, h);
        x.strokeStyle = 'rgba(110,105,98,.5)';
        x.lineWidth = 4;
        x.strokeRect(i * h, j * h, h, h);
      }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return (floorPictures[kind] = t);
}

export function createRooms({
  high = 2.6,
  walls = [],
  floors = [],
  things = [],
  slab = 0.3,
  wall = '#f4f1ea',
  outside = null,
  frame = '#33373a',
} = {}) {
  const object = new THREE.Group(),
    solid = new THREE.Group(),
    wallM = std(wall, { roughness: 0.92 }),
    outM = outside ? std(outside, { roughness: 0.9 }) : wallM,
    frameM = std(frame, { roughness: 0.5 }),
    cut = std('#54585c', { roughness: 0.9 }),
    glass = new THREE.MeshStandardMaterial({
      color: '#bcd3da',
      roughness: 0.06,
      metalness: 0.1,
      transparent: true,
      opacity: 0.22,
      emissive: '#ffca7e',
      emissiveIntensity: 0,
      depthWrite: false,
    }),
    lamps = std('#fff3dd', { emissive: '#ffc06a', emissiveIntensity: 0 }),
    panes = [];
  for (const w of walls) {
    const [ax, az] = w.from,
      [bx, bz] = w.to,
      long = hypot(bx - ax, bz - az),
      thick = w.thick ?? 0.12,
      top = w.high ?? high,
      g = new THREE.Group();
    if (!(long > 0)) throw new Error('rooms: a wall needs two different ends');
    g.position.set(ax, 0, az);
    g.rotation.y = -atan2(bz - az, bx - ax);
    const block = (x0, x1, y0, y1) => {
      if (x1 - x0 < 0.004 || y1 - y0 < 0.004) return;
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(x1 - x0, y1 - y0, thick).translate((x0 + x1) / 2, (y0 + y1) / 2, 0),
        w.out ? outM : wallM,
      );
      g.add(m);
      if (y1 >= top - 0.001) {
        const c = new THREE.Mesh(
          new THREE.BoxGeometry(x1 - x0, 0.012, thick + 0.002).translate((x0 + x1) / 2, top + 0.006, 0),
          cut,
        );
        g.add(c);
      }
    };
    let x = (-thick / 2) * (w.join === false ? 0 : 1);
    const end = long + (thick / 2) * (w.join === false ? 0 : 1);
    for (const o of [...(w.open ?? [])].sort((a, b) => a.at - b.at)) {
      const l = o.low ?? 0,
        h = min(top, o.high ?? 2.1);
      block(x, o.at, 0, top);
      block(o.at, o.at + o.wide, 0, l);
      block(o.at, o.at + o.wide, h, top);
      x = o.at + o.wide;
      if (o.bare) continue;
      if (o.door) {
        const leaf = new THREE.Mesh(
          soft(o.wide - 0.06, h - 0.04, 0.04, 0.006).translate((o.wide - 0.06) / 2, 0, 0),
          M.white,
        );
        leaf.position.set(o.at + 0.03, 0.01, 0);
        leaf.rotation.y = (o.door === 'left' ? 1 : -1) * 1.25;
        g.add(leaf);
      } else {
        const n = max(1, Math.round(o.wide / 1.25)),
          f = 0.05;
        for (let i = 0; i <= n; i++)
          g.add(
            new THREE.Mesh(
              new THREE.BoxGeometry(f, h - l, 0.09).translate(o.at + f / 2 + (i * (o.wide - f)) / n, (l + h) / 2, 0),
              frameM,
            ),
          );
        for (const y of [l + f / 2, h - f / 2])
          g.add(new THREE.Mesh(new THREE.BoxGeometry(o.wide, f, 0.09).translate(o.at + o.wide / 2, y, 0), frameM));
        const p = new THREE.Mesh(
          new THREE.BoxGeometry(o.wide, h - l, 0.015).translate(o.at + o.wide / 2, (l + h) / 2, 0),
          glass,
        );
        g.add(p);
        panes.push(p);
        if (l > 0.3)
          g.add(
            new THREE.Mesh(
              new THREE.BoxGeometry(o.wide + 0.06, 0.03, thick + 0.1).translate(o.at + o.wide / 2, l + 0.012, 0),
              M.oak,
            ),
          );
      }
    }
    block(x, end, 0, top);
    solid.add(g);
  }
  for (const f of floors) {
    const [x0, z0, x1, z1] = f.area,
      m = new THREE.Mesh(
        new THREE.BoxGeometry(x1 - x0, slab, z1 - z0).translate((x0 + x1) / 2, -slab / 2, (z0 + z1) / 2),
        std('#ffffff', { map: floorPicture(f.kind ?? 'oak'), roughness: f.kind === 'tile' ? 0.35 : 0.7 }),
      ),
      p = m.geometry.attributes.position,
      uv = m.geometry.attributes.uv,
      k = { oak: 2.4, deck: 2, tile: 2.4, stone: 2.7, carpet: 2 }[f.kind ?? 'oak'];
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / k, p.getZ(i) / k);
    m.name = f.room ?? '';
    m.receiveShadow = true;
    object.add(m);
  }
  for (const [kind, x, z, turn = 0, o = {}] of things) {
    const f = furniture(kind, kind === 'lamp' ? { glow: lamps, ...o } : o);
    f.position.set(x, o.y ?? 0, z);
    f.rotation.y = (-turn * PI) / 180;
    solid.add(f);
  }
  still(solid);
  solid.traverse((o) => {
    if (o.isMesh) {
      const see = o.material.transparent;
      o.castShadow = !see;
      o.receiveShadow = !see;
      if (see) o.renderOrder = 3;
    }
  });
  object.add(solid);
  return { object, glass, lamps, high, solid };
}
export function sunAt(latitude, day, hour) {
  const d = PI / 180,
    dec = -23.44 * cos(((day + 10) / 365) * 2 * PI) * d,
    h = (hour - 12) * 15 * d,
    l = latitude * d,
    y = sin(l) * sin(dec) + cos(l) * cos(dec) * cos(h),
    east = -cos(dec) * sin(h),
    north = sin(dec) * cos(l) - cos(dec) * sin(l) * cos(h);
  return { way: [east, y, -north], up: asin(max(-1, min(1, y))) / d };
}
