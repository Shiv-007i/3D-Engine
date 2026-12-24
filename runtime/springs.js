// Moves everything that hangs: every chain of bones called spring_<name>_<number>. Call update after the body's animation.
// Each bone wants to point where it was built to point, is pulled down, lags behind and stays outside the legs and the trunk.
import * as THREE from 'three';

const STEP = 1 / 60, find = (root, end) => { let f; root.traverse((o) => { if (o.isBone && o.name.replace(/[^A-Za-z0-9_]/g, '').endsWith(end)) f ??= o; }); return f; };
const BODY = [['LeftUpLeg', 'LeftLeg', 0.1], ['RightUpLeg', 'RightLeg', 0.1], ['LeftLeg', 'LeftFoot', 0.085], ['RightLeg', 'RightFoot', 0.085], ['Hips', 'Spine2', 0.13]];

export function createSprings(root, { stiff = 0.055, drag = 0.09, weight = 5.5, wind = new THREE.Vector3() } = {}) {
  root.updateWorldMatrix(true, true);
  const links = [], v = () => new THREE.Vector3(), q = () => new THREE.Quaternion();
  root.traverse((bone) => {
    const m = bone.isBone && bone.name.match(/^spring_(.+)_(\d+)$/);
    if (!m) return;
    const child = bone.children.find((c) => c.isBone), axis = child ? child.position.clone() : links.at(-1)?.axis.clone() ?? new THREE.Vector3(0, 0.1, 0);
    const tip = bone.localToWorld(axis.clone());
    links.push({ bone, axis, length: tip.distanceTo(bone.getWorldPosition(v())), rest: bone.quaternion.clone(), tip, before: tip.clone(), order: +m[2], light: /^(scarf|sash|strip)/.test(m[1]) ? 1.5 : 1 });
  });
  links.sort((a, b) => a.order - b.order);
  const walls = BODY.map(([a, b, r]) => ({ a: find(root, a), b: find(root, b), r, p: v(), q: v() })).filter((w) => w.a && w.b);
  // a chain that was built close to the body may stay as close
  for (const w of walls) { w.a.getWorldPosition(w.p); w.b.getWorldPosition(w.q); }
  const line = new THREE.Line3(), near = v(), head = v(), goal = v(), next = v(), turn = q(), parent = q(), rest = q(), dir = v();
  for (const l of links) l.room = walls.map((w) => { line.set(w.p, w.q).closestPointToPoint(l.tip, true, near); return Math.min(w.r, near.distanceTo(l.tip) * 0.98); });
  let left = 0;

  function step() {
    for (const w of walls) { w.a.getWorldPosition(w.p); w.b.getWorldPosition(w.q); }
    for (const l of links) {
      l.bone.parent.updateWorldMatrix(false, false);
      l.bone.parent.getWorldQuaternion(parent);
      head.copy(l.bone.position).applyMatrix4(l.bone.parent.matrixWorld);
      rest.copy(parent).multiply(l.rest);
      goal.copy(l.axis).applyQuaternion(rest).normalize().multiplyScalar(l.length).add(head);
      next.copy(l.tip).sub(l.before).multiplyScalar(1 - drag).clampLength(0, 0.12).add(l.tip);
      next.addScaledVector(goal.sub(l.tip), stiff / l.light);
      next.y -= weight * STEP * STEP;
      next.addScaledVector(wind, STEP * STEP * l.light);
      walls.forEach((w, i) => {
        line.set(w.p, w.q).closestPointToPoint(next, true, near);
        const d = near.distanceTo(next);
        if (d < l.room[i] && d > 1e-5) next.sub(near).multiplyScalar(l.room[i] / d).add(near);
      });
      next.sub(head).setLength(l.length).add(head);
      l.before.copy(l.tip);
      l.tip.copy(next);
      dir.copy(l.axis).applyQuaternion(rest).normalize();
      turn.setFromUnitVectors(dir, next.sub(head).normalize());
      l.bone.quaternion.copy(parent.invert().multiply(turn).multiply(rest));
      l.bone.updateWorldMatrix(false, false);
    }
  }
  return {
    links,
    // after a jump to another place or pose: hang at rest there at once
    settle() {
      root.updateWorldMatrix(true, true);
      for (const l of links) {
        l.bone.quaternion.copy(l.rest);
        l.bone.updateWorldMatrix(false, false);
        l.before.copy(l.tip.copy(l.axis).applyMatrix4(l.bone.matrixWorld));
      }
      for (let i = 0; i < 180; i++) step();
    },
    update(seconds) {
      root.updateWorldMatrix(true, true);
      left = Math.min(left + seconds, 0.1);
      while (left >= STEP) { step(); left -= STEP; }
    },
  };
}
