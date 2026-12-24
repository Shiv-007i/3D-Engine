// Where everything stands. Shared by the game and by its tests.
export const HOUSE = { x: 0, z: 0, size: 1.25 };       // a little larger than built: he and his hat need to fit under the porch
export const START = { x: 0.2, y: 0, z: 12, yaw: Math.PI };
export const KINDS = ['sakura_pink', 'sakura_white', 'ginkgo_gold', 'pine_black'];
export const EDGE = 58;

export function plant() {
  let s = 77;
  const random = () => (s = (s * 16807) % 2147483647) / 2147483647, all = [], out = Object.fromEntries(KINDS.map((k) => [k, []]));
  const put = (kind, x, z, size = 0.85 + random() * 0.4) => { const t = { x, z, turn: random() * 6.283, size }; all.push(t); out[kind].push(t); };
  // round the house by hand: a gate of blossom, a pine beside the porch, gold behind
  put('sakura_pink', -6.2, 24, 1.1); put('sakura_pink', 8.8, 13.5, 1.05); put('pine_black', 8.6, 5.2, 0.85); put('sakura_white', -11, 1.5, 1.0);
  put('ginkgo_gold', -7.5, -7.5, 1.1); put('ginkgo_gold', 7.8, -8.2, 1.0); put('pine_black', -15, 6, 0.95);
  for (let tries = 0; all.length < 520 && tries < 40000; tries++) {
    const a = random() * 6.283, r = 17 + 120 * random() ** 0.8, x = Math.sin(a) * r, z = Math.cos(a) * r;
    if (Math.abs(x) < 3.4 + Math.sin(z * 0.13) && z > 0 && z < 70) continue;                          // the way to the house
    if (r < 30 && Math.cos(a - 5.6) > 0.75) continue;                                                  // the low sun reaches the porch
    if (all.some((t) => Math.hypot(t.x - x, t.z - z) < (r < 60 ? 6 : 6.8))) continue;
    // each quarter of the forest has a colour of its own, with strangers among it
    const main = KINDS[Math.floor(((a + Math.sin(r * 0.08) * 0.35 + 7.07) / 6.283) * 4) % 4];
    put(random() < 0.78 ? main : KINDS[Math.floor(random() * 4)], x, z);
  }
  return out;
}

export function fill(solids, { house, trees }) {
  solids.addBuilding(house, HOUSE);
  const places = plant();
  for (const kind of KINDS) for (const t of places[kind]) if (Math.hypot(t.x, t.z) < EDGE + 6) solids.addTree(trees[kind], t);
  return places;
}
