// What is wrong with a model, in a few words: node cli.mjs faults <file.glb>
// Looks at every single piece, not at whole parts: one part is often eight posts. At most ten faults, worst first.
//   floats       no chain of touching pieces leads down to the ground
//   ends in air  a post stops short of what it should stand on
//   pokes        a piece comes a little way through the roof
//   flickers     two surfaces of different material in one place, seen from outside
//   hole, inside out
// Gaps up to TOUCH are left alone: nobody sees them, and nearly every good building has some.
import * as THREE from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { gltf } from './gltf.mjs';

const TOUCH = 0.02,
  SAME = 0.0015,
  MOST = 10,
  DOWN = new THREE.Vector3(0, -1, 0),
  UP = new THREE.Vector3(0, 1, 0),
  HERE = new THREE.Matrix4();
const cm = (m) => +(m * 100).toFixed(1),
  place = (v) => [v.x, v.y, v.z].map((n) => +n.toFixed(2));

// single pieces: triangles that share corners
async function pieces(file) {
  const doc = await (await gltf()).read(file),
    out = [];
  for (const node of doc.getRoot().listNodes()) {
    if (!node.getMesh()) continue;
    const world = new THREE.Matrix4().fromArray(node.getWorldMatrix()),
      p = [];
    for (const prim of node.getMesh().listPrimitives()) {
      const position = prim.getAttribute('POSITION'),
        index = prim.getIndices(),
        seen = new Map(),
        at = [],
        group = [];
      const find = (i) => {
        while (group[i] !== i) i = group[i] = group[group[i]];
        return i;
      };
      const own = Array.from({ length: position.getCount() }, (_, i) => {
        const v = new THREE.Vector3().fromArray(position.getElement(i, p)).applyMatrix4(world),
          key = [v.x, v.y, v.z].map((c) => Math.round(c * 2e4)).join();
        if (!seen.has(key)) {
          seen.set(key, at.length);
          group.push(at.length);
          at.push(v);
        }
        return seen.get(key);
      });
      const n = index ? index.getCount() : own.length,
        corner = (i) => own[index ? index.getScalar(i) : i],
        sets = new Map();
      for (let i = 0; i + 2 < n; i += 3) {
        const a = find(corner(i));
        group[find(corner(i + 1))] = a;
        group[find(corner(i + 2))] = find(a);
      }
      for (let i = 0; i + 2 < n; i += 3) {
        const t = [corner(i), corner(i + 1), corner(i + 2)];
        if (new Set(t).size < 3) continue;
        const g = find(t[0]);
        if (!sets.has(g)) sets.set(g, []);
        sets.get(g).push(t);
      }
      let k = 0;
      for (const tris of sets.values()) {
        const geometry = new THREE.BufferGeometry().setAttribute(
          'position',
          new THREE.Float32BufferAttribute(
            tris.flat().flatMap((c) => at[c].toArray()),
            3,
          ),
        );
        geometry.computeBoundingBox();
        geometry.setIndex([...Array(tris.length * 3).keys()]);
        out.push({
          part: node.getName() || 'unnamed',
          piece: ++k,
          of: sets.size,
          material: prim.getMaterial()?.getName() ?? '',
          tris: tris.map((t) => t.map((c) => at[c])),
          ids: tris,
          box: geometry.boundingBox,
          geometry,
          bvh: new MeshBVH(geometry),
        });
      }
    }
  }
  return out;
}

export async function faults(file) {
  const all = (await pieces(file)).filter((a) => a.part !== 'yard'),
    out = [],
    name = (a) => (a.of > 1 ? `${a.part} ${a.piece} of ${a.of}` : a.part),
    ray = new THREE.Ray(),
    v = new THREE.Vector3();
  const add = (weight, a, what, more, at) => out.push({ weight, part: name(a), what, ...more, at: place(at) });
  const middle = (a) => a.box.getCenter(new THREE.Vector3()),
    size = (a) => a.box.getSize(new THREE.Vector3());

  // ---------- each piece by itself
  for (const a of all) {
    const edges = new Map();
    let volume = 0;
    a.ids.forEach((t, i) => {
      for (const [x, y] of [
        [0, 1],
        [1, 2],
        [2, 0],
      ]) {
        const key = t[x] < t[y] ? `${t[x]},${t[y]}` : `${t[y]},${t[x]}`;
        edges.set(key, (edges.get(key) ?? 0) + 1);
      }
      const [p, q, r] = a.tris[i];
      volume += p.dot(v.crossVectors(q, r)) / 6;
    });
    const open = [...edges.values()].filter((n) => n === 1).length;
    a.closed = open === 0;
    if (open) add(5, a, 'hole', { openEdges: open }, middle(a));
    else if (volume < 0) {
      add(6, a, 'inside out', {}, middle(a));
    }
  }
  // from a point outside, straight up, an even number of walls is crossed; three directions vote, because a ray may graze an edge
  const inside = (p, a) => {
    if (!a.closed || !a.box.containsPoint(p)) return false;
    let votes = 0;
    for (const d of [
      [0.13, 1, 0.07],
      [1, 0.11, 0.19],
      [-0.17, 0.23, -1],
    ]) {
      ray.origin.copy(p);
      ray.direction.set(...d).normalize();
      if (a.bvh.raycast(ray, THREE.DoubleSide).length % 2) votes++;
    }
    return votes > 1;
  };
  const covered = (p, but) => all.some((a) => !but.includes(a) && inside(p, a));

  // ---------- who touches whom
  const links = new Map(all.map((a) => [a, []])),
    wide = new THREE.Box3();
  const gap = (a, b, most) => {
    const r = a.bvh.closestPointToGeometry(b.geometry, HERE, {}, {}, 0, most);
    return r && r.distance <= most ? r.distance : null;
  };
  const touch = (a, b) => gap(a, b, TOUCH) !== null || inside(a.tris[0][0], b) || inside(b.tris[0][0], a);
  for (let i = 0; i < all.length; i++)
    for (let j = 0; j < i; j++)
      if (wide.copy(all[i].box).expandByScalar(TOUCH).intersectsBox(all[j].box) && touch(all[i], all[j])) {
        links.get(all[i]).push(all[j]);
        links.get(all[j]).push(all[i]);
      }
  const reach = (from) => {
    const got = new Set(from),
      todo = [...from];
    while (todo.length)
      for (const b of links.get(todo.pop()))
        if (!got.has(b)) {
          got.add(b);
          todo.push(b);
        }
    return got;
  };
  const floor = Math.min(...all.map((a) => a.box.min.y)),
    firm = reach(all.filter((a) => a.box.min.y < Math.max(0, floor) + TOUCH)),
    loose = new Set(all.filter((a) => !firm.has(a)));
  while (loose.size) {
    const cluster = reach([loose.values().next().value]);
    for (const a of cluster) loose.delete(a);
    let near = Infinity,
      by = null;
    for (const a of cluster)
      for (const b of firm) {
        if (a.box.distanceToPoint(b.box.clampPoint(middle(a), v)) > near) continue;
        const d = gap(a, b, Math.min(near, 5));
        if (d !== null && d < near) {
          near = d;
          by = b;
        }
      }
    const list = [...cluster],
      first = list.sort((a, b) => size(b).length() - size(a).length())[0],
      others = [...new Set(list.slice(1).map((a) => a.part))].filter((p) => p !== first.part).slice(0, 3);
    add(
      10 + Math.min(1, near),
      first,
      'floats',
      { ...(by ? { gapCm: cm(near), nearest: name(by) } : {}), ...(others.length ? { with: others } : {}) },
      middle(first),
    );
  }

  // ---------- posts that stop short
  for (const a of all) {
    const s = size(a);
    if (!firm.has(a) || s.y < 0.3 || s.y < 4 * Math.max(s.x, s.z) || a.box.min.y < TOUCH) continue;
    const foot = middle(a).setY(a.box.min.y),
      rests = all.some(
        (b) =>
          b !== a &&
          wide.copy(b.box).expandByScalar(TOUCH).containsPoint(foot) &&
          (inside(foot, b) || b.bvh.closestPointToPoint(foot).distance < TOUCH + 0.005),
      );
    if (rests) continue;
    let far = a.box.min.y,
      on = 'the ground';
    ray.origin.copy(foot).y -= 0.001;
    ray.direction.copy(DOWN);
    for (const b of all)
      if (b !== a) {
        const h = b.bvh.raycastFirst(ray, THREE.DoubleSide);
        if (h && h.distance < far) {
          far = h.distance;
          on = name(b);
        }
      }
    if (far > TOUCH && far < 0.35) add(8, a, 'ends in air', { gapCm: cm(far), above: on }, foot);
  }

  // ---------- a little way through the roof. Far through is meant: crossed beams, a chimney
  const roofs = all.filter((a) => /roof/.test(a.material) && size(a).x * size(a).z > 2);
  const over = (p) => {
    let up = false,
      down = Infinity;
    for (const f of roofs) {
      ray.origin.copy(p);
      ray.direction.copy(UP);
      if (f.bvh.raycastFirst(ray, THREE.DoubleSide)) up = true;
      ray.direction.copy(DOWN);
      const h = f.bvh.raycastFirst(ray, THREE.DoubleSide);
      if (h) down = Math.min(down, h.distance);
    }
    return !up && down < Infinity ? down : 0;
  };
  for (const a of all) {
    if (/roof/.test(a.material) || !roofs.some((f) => f.box.intersectsBox(a.box))) continue;
    let high = 0,
      below = false,
      at = null;
    const edge = (p) =>
      roofs.every(
        (f) => p.x < f.box.min.x + 0.2 || p.x > f.box.max.x - 0.2 || p.z < f.box.min.z + 0.2 || p.z > f.box.max.z - 0.2,
      ); // boards along the edge of a roof may stand up
    for (const t of a.tris)
      for (const [x, y, z] of [
        [1, 0, 0],
        [0.5, 0.5, 0],
        [0, 0.5, 0.5],
        [1 / 3, 1 / 3, 1 / 3],
      ]) {
        const p = new THREE.Vector3().addScaledVector(t[0], x).addScaledVector(t[1], y).addScaledVector(t[2], z),
          h = over(p);
        if (h > high && !edge(p)) {
          high = h;
          at = p;
        }
        if (h === 0) below = true;
      }
    if (below && high > 0.02 && high < 0.25) add(7, a, 'pokes', { cm: cm(high), through: 'the roof' }, at);
  }

  // ---------- two surfaces in one place
  const n1 = new THREE.Vector3(),
    n2 = new THREE.Vector3(),
    ta = new THREE.Triangle(),
    tb = new THREE.Triangle(),
    p = new THREE.Vector3(),
    out2 = new THREE.Vector3(),
    G = 7;
  for (let i = 0; i < all.length; i++)
    for (let j = 0; j < i; j++) {
      const a = all[i],
        b = all[j];
      if (a.material === b.material || !wide.copy(a.box).expandByScalar(SAME).intersectsBox(b.box)) continue;
      let area = 0,
        at = null;
      for (const t of a.tris) {
        ta.set(...t);
        const whole = ta.getArea();
        if (whole < 1e-4 || !wide.intersectsBox(new THREE.Box3().setFromPoints(b.tris.length > 400 ? t : [...t, ...t])))
          continue;
        ta.getNormal(n1);
        // nobody looks down on a beam under the roof
        if (
          n1.y > 0.7 &&
          t[0].y > 2.2 &&
          roofs.some((f) => {
            ray.origin.copy(t[0]).y += 0.01;
            ray.direction.copy(UP);
            return f.bvh.raycastFirst(ray, THREE.DoubleSide);
          })
        )
          continue;
        for (const u of b.tris) {
          tb.set(...u);
          if (
            tb.getArea() < 1e-4 ||
            tb.getNormal(n2).dot(n1) < 0.9995 ||
            Math.abs(v.copy(u[0]).sub(t[0]).dot(n1)) > SAME
          )
            continue;
          for (let x = 0; x < G; x++)
            for (let y = 0; x + y < G; y++) {
              const c1 = (x + 0.33) / G,
                c2 = (y + 0.33) / G;
              p.set(0, 0, 0)
                .addScaledVector(t[0], 1 - c1 - c2)
                .addScaledVector(t[1], c1)
                .addScaledVector(t[2], c2);
              if (!tb.containsPoint(p) || covered(out2.copy(p).addScaledVector(n1, 0.004), [])) continue;
              area += whole / ((G * (G + 1)) / 2);
              at ??= p.clone();
            }
        }
      }
      if (area > 0.002) add(4 + Math.min(2, area), a, 'flickers', { with: name(b), cm2: Math.round(area * 1e4) }, at);
    }

  // the same fault on many pieces of one part is said once
  const said = new Map();
  for (const f of out.sort((a, b) => b.weight - a.weight)) {
    const key = `${f.what}|${f.part.replace(/ \d+ of \d+$/, '')}|${(f.with ?? '').toString().replace(/ \d+ of \d+$/, '')}`;
    if (said.has(key)) said.get(key).times++;
    else said.set(key, { ...f, times: 1 });
  }
  const list = [...said.values()].map(({ weight, times, ...f }) => (times > 1 ? { ...f, times } : f));
  return { pieces: all.length, faults: list.slice(0, MOST), more: Math.max(0, list.length - MOST) };
}
