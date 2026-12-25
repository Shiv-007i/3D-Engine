// Where everything stands. Shared by the demo and by its tests. The shrine looks to +Z, the way leads up to it.
export const SHRINE = { x: 0, z: 0 },
  GATES = [
    { x: 0, z: 18.5 },
    { x: 0, z: 30.5 },
  ],
  LANTERNS = [];
for (const z of [15.6, 21.6, 25, 28]) LANTERNS.push({ x: -2.5, z }, { x: 2.5, z });
export const START = { x: 0, y: 0, z: 37, yaw: Math.PI },
  EDGE = 56,
  KINDS = ['sakura_pink', 'sakura_white', 'maple_red', 'pine_black', 'ginkgo_gold', 'camellia'];
const TREES = KINDS.slice(0, 5);
const clamp = (x) => Math.min(1, Math.max(0, x)),
  ease = (a, b, x) => {
    const t = clamp((x - a) / (b - a));
    return t * t * (3 - 2 * t);
  };
export const PATH = (x, z) => ease(1.75, 1.25, Math.abs(x)) * ease(4.4, 4.9, z) * ease(52, 48, z);
// the trodden court before the hall, where he fights
export const COURT = { x: 0, z: 9.6, r: 5.2 };

// how thick the grass stands: none on the path, under the shrine or round the lanterns, short tufts at their edges
export function grows(x, z) {
  const court = ease(4.4, 6.5, Math.max(Math.abs(x) - 0.4, Math.abs(z + 0.3) - 0.6)),
    way = ease(1.35, 2.3, Math.abs(x)) + ease(4.4, 3.4, z) + ease(48, 53, z),
    open = ease(
      COURT.r - 1.2,
      COURT.r + 1.1,
      Math.hypot(x - COURT.x, z - COURT.z) + 0.5 * Math.sin(x * 1.3) * Math.cos(z * 1.1),
    ),
    patch = 0.78 + 0.3 * Math.sin(x * 0.31 + 1.3) * Math.cos(z * 0.27) + 0.12 * Math.sin(x * 1.1) * Math.sin(z * 0.9);
  return clamp(patch) * court * clamp(way) * open;
}

export function plant() {
  let s = 77;
  const random = () => (s = (s * 16807) % 2147483647) / 2147483647,
    all = [],
    out = Object.fromEntries(KINDS.map((k) => [k, []]));
  const put = (kind, x, z, size = 0.85 + random() * 0.4) => {
    const t = { x, z, turn: random() * 6.283, size };
    if (kind !== 'camellia') all.push(t);
    out[kind].push(t);
  };
  // by hand round the shrine: blossom over the gate, red maples beside the hall, dark pines behind
  put('sakura_pink', -11.6, 13.2, 1.2);
  put('sakura_pink', 8.8, 14.6, 1.15);
  put('sakura_white', 7.4, 24.5, 1.1);
  put('sakura_pink', -7.4, 31.5, 1.05);
  put('sakura_pink', 8.2, 35, 1.15);
  put('maple_red', -8.6, 5.4, 1.1);
  put('maple_red', 8.4, 4.4, 1.2);
  put('maple_red', -8.6, -2.6, 1.2);
  put('pine_black', -6.4, -9, 1.2);
  put('pine_black', 5.6, -9.6, 1.3);
  put('pine_black', 0.6, -12, 1.35);
  put('ginkgo_gold', 12.4, -5, 1.15);
  for (const [x, z] of [
    [-3.7, 23.2],
    [3.6, 23.4],
    [-4.9, 2.4],
    [5.0, 2.9],
    [-3.8, 33],
    [3.7, 26.6],
    [6.6, 9.4],
    [-7.4, 7.6],
  ])
    put('camellia', x, z, 0.8 + random() * 0.45);
  for (let tries = 0; all.length < 460 && tries < 40000; tries++) {
    const a = random() * 6.283,
      r = 13 + 118 * random() ** 0.85,
      x = Math.sin(a) * r,
      z = Math.cos(a) * r;
    if (Math.abs(x) < 6 && z > 0 && z < 62) continue; // the way stays open, and one can see along it
    if (r < 44 && z > 9 && Math.abs(Math.atan2(-x, z - 9.6) - 0.69) < 0.3) continue; // the low sun reaches the court
    if (Math.hypot(x, z - 10) < 9.5) continue; // room round the court
    if (all.some((t) => Math.hypot(t.x - x, t.z - z) < (r < 50 ? 5.6 : 6.8))) continue;
    const near = r < 46,
      pick = random();
    put(
      near
        ? pick < 0.42
          ? 'sakura_pink'
          : pick < 0.62
            ? 'maple_red'
            : pick < 0.78
              ? 'sakura_white'
              : pick < 0.92
                ? 'pine_black'
                : 'ginkgo_gold'
        : TREES[Math.floor(pick * 5)],
      x,
      z,
    );
  }
  return out;
}

export function fill(solids, { shrine, gate, lantern, trees }) {
  solids.addBuilding(shrine, SHRINE);
  for (const g of GATES) solids.addBuilding(gate, g);
  for (const l of LANTERNS) solids.addBuilding(lantern, l);
  const places = plant();
  for (const kind of TREES)
    for (const t of places[kind]) if (Math.hypot(t.x, t.z) < EDGE + 6) solids.addTree(trees[kind], t);
  return places;
}
