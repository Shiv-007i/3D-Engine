// Breaks a solid thing into pieces that fit together again: melons, stones, ice, blocks. For things without a hollow (convex).
//   const parts = shatter(new THREE.IcosahedronGeometry(1, 2), { pieces: 12, seed: 3, at: [0.6, 0.4, 0] });
//   parts[0].skin   the part of the old surface; parts[0].inside   the fresh broken faces; parts[0].middle   where the piece lies
// at: where it was hit. The pieces are small there and large on the far side
import * as THREE from 'three';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export function shatter(geometry, { pieces = 10, seed = 1, at = null } = {}) {
  if (!(pieces >= 2)) throw new Error('shatter: at least 2 pieces');
  let s = seed * 7919 + 1;
  const next = () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
  const g = geometry.index ? geometry.toNonIndexed() : geometry,
    p = g.attributes.position,
    whole = [];
  for (let i = 0; i < p.count; i += 3) {
    const f = [0, 1, 2].map((k) => V().fromBufferAttribute(p, i + k));
    if (f[1].clone().sub(f[0]).cross(f[2].clone().sub(f[0])).lengthSq() > 1e-16) whole.push({ points: f, skin: true });
  }
  g.computeBoundingBox();
  const box = g.boundingBox,
    size = box.getSize(V()),
    hit = at ? V(...at) : null,
    inside = (q) =>
      whole.every(({ points: [a, b, c] }) => b.clone().sub(a).cross(c.clone().sub(a)).dot(q.clone().sub(a)) < 0),
    seeds = [];
  for (let tries = 0; seeds.length < pieces && tries < 9000; tries++) {
    const q = V(next(), next(), next()).multiply(size).add(box.min);
    if (hit && seeds.length < pieces * 0.6) q.lerp(hit, 0.35 + next() * 0.4);
    if (inside(q)) seeds.push(q);
  }
  if (seeds.length < 2) throw new Error('shatter: the thing must be solid and closed, without hollows');
  const shape = (faces) => {
    const out = [];
    for (const f of faces)
      for (let i = 1; i < f.points.length - 1; i++)
        for (const q of [f.points[0], f.points[i], f.points[i + 1]]) out.push(q.x, q.y, q.z);
    const b = new THREE.BufferGeometry();
    b.setAttribute('position', new THREE.Float32BufferAttribute(out, 3));
    b.computeVertexNormals();
    return b;
  };
  return seeds
    .map((me) => {
      let faces = whole;
      for (const other of seeds) {
        if (other === me) continue;
        const n = other.clone().sub(me).normalize(),
          d = n.dot(me.clone().add(other).multiplyScalar(0.5)),
          kept = [],
          rim = [];
        for (const f of faces) {
          const out = [];
          f.points.forEach((a, i) => {
            const b = f.points[(i + 1) % f.points.length],
              da = n.dot(a) - d,
              db = n.dot(b) - d;
            if (da <= 0) out.push(a);
            if ((da < 0 && db > 0) || (da > 0 && db < 0)) {
              const c = a.clone().lerp(b, da / (da - db));
              out.push(c);
              rim.push(c);
            } else if (da === 0) rim.push(a);
          });
          if (out.length > 2) kept.push({ points: out, skin: f.skin });
        }
        // the cut is closed with a new face: its corners in order round their middle
        if (rim.length > 2) {
          const m = rim.reduce((a, q) => a.add(q), V()).divideScalar(rim.length),
            u = rim
              .reduce((a, q) => (q.distanceToSquared(m) > a.distanceToSquared(m) ? q : a), rim[0])
              .clone()
              .sub(m)
              .normalize(),
            w = n.clone().cross(u),
            turn = rim
              .map((q) => ({ q, a: Math.atan2(q.clone().sub(m).dot(w), q.clone().sub(m).dot(u)) }))
              .sort((a, b) => a.a - b.a)
              .map((x) => x.q),
            lean = turn.filter((q, i) => q.distanceToSquared(turn[(i + 1) % turn.length]) > 1e-12);
          if (lean.length > 2) kept.push({ points: lean, skin: false });
        }
        faces = kept;
      }
      const all = shape(faces);
      all.computeBoundingBox();
      return {
        skin: shape(faces.filter((f) => f.skin)),
        inside: shape(faces.filter((f) => !f.skin)),
        middle: all.boundingBox.getCenter(V()),
        all,
      };
    })
    .filter((x) => x.all.attributes.position.count > 11);
}
