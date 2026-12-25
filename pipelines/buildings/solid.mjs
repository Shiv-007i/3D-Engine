// What one can bump into: a box round every single piece of the raw model, in metres, Y up.
// Beams, posts, walls and boards are boxes anyway. A piece that fills its box badly (a slanting rafter) is cut into short boxes.
// Roof, cloth, rope and paper strips (shide) are kept apart: they stop a camera, not a person.
import { gltf } from '../../shared/gltf.mjs';

const SLICE = 0.25;
const empty = () => [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
const grow = (b, p) => {
  for (let k = 0; k < 3; k++) {
    b[k] = Math.min(b[k], p[k]);
    b[k + 3] = Math.max(b[k + 3], p[k]);
  }
};

// the part of a flat polygon on one side of a plane across an axis
function cut(polygon, axis, at, side) {
  const out = [];
  polygon.forEach((p, i) => {
    const q = polygon[(i + 1) % polygon.length],
      a = (p[axis] - at) * side,
      b = (q[axis] - at) * side;
    if (a >= 0) out.push(p);
    if (a * b < 0) out.push(p.map((v, k) => v + ((q[k] - v) * a) / (a - b)));
  });
  return out;
}

export function boxesOf(triangles) {
  const whole = empty(),
    first = triangles[0][0];
  let volume = 0;
  for (const [a, b, c] of triangles) {
    for (const p of [a, b, c]) grow(whole, p);
    const [u, v, w] = [a, b, c].map((p) => p.map((x, k) => x - first[k]));
    volume +=
      (u[0] * (v[1] * w[2] - v[2] * w[1]) - u[1] * (v[0] * w[2] - v[2] * w[0]) + u[2] * (v[0] * w[1] - v[1] * w[0])) /
      6;
  }
  const size = [0, 1, 2].map((k) => whole[k + 3] - whole[k]),
    axis = size[0] > size[2] ? 0 : 2;
  if (size[axis] < 2 * SLICE || Math.abs(volume) > 0.6 * size[0] * size[1] * size[2]) return [whole];
  const parts = Math.ceil(size[axis] / SLICE),
    step = size[axis] / parts,
    out = [];
  for (let i = 0; i < parts; i++) {
    const from = whole[axis] + i * step,
      box = empty();
    for (const t of triangles) for (const p of cut(cut(t, axis, from, 1), axis, from + step, -1)) grow(box, p);
    if (box[0] <= box[3]) out.push(box);
  }
  return out;
}

export async function solid(file) {
  const doc = await (await gltf()).read(file),
    boxes = [],
    roof = [];
  for (const node of doc.getRoot().listNodes()) {
    if (!node.getMesh()) continue;
    const m = node.getWorldMatrix();
    for (const part of node.getMesh().listPrimitives()) {
      const name = part.getMaterial()?.getName() ?? '',
        position = part.getAttribute('POSITION'),
        index = part.getIndices();
      const seen = new Map(),
        at = [],
        group = [],
        p = [];
      const find = (i) => {
        while (group[i] !== i) i = group[i] = group[group[i]];
        return i;
      };
      const own = Array.from({ length: position.getCount() }, (_, i) => {
        position.getElement(i, p);
        const w = [0, 1, 2].map((r) => m[r] * p[0] + m[4 + r] * p[1] + m[8 + r] * p[2] + m[12 + r]),
          key = w.map((v) => Math.round(v * 5000)).join();
        if (!seen.has(key)) {
          seen.set(key, at.length);
          group.push(at.length);
          at.push(w);
        }
        return seen.get(key);
      });
      const count = index ? index.getCount() : own.length,
        corner = (i) => own[index ? index.getScalar(i) : i];
      for (let i = 0; i < count; i += 3) {
        const a = find(corner(i));
        group[find(corner(i + 1))] = a;
        group[find(corner(i + 2))] = find(a);
      }
      const pieces = new Map();
      for (let i = 0; i < count; i += 3) {
        const g = find(corner(i));
        if (!pieces.has(g)) pieces.set(g, []);
        pieces.get(g).push([0, 1, 2].map((k) => at[corner(i + k)]));
      }
      for (const triangles of pieces.values())
        for (const b of boxesOf(triangles))
          if (Math.max(b[3] - b[0], b[4] - b[1], b[5] - b[2]) > 0.1)
            (/roof|cloth|rope|shide/.test(name) ? roof : boxes).push(b.map((v) => +v.toFixed(3)));
    }
  }
  return { boxes, roof };
}
