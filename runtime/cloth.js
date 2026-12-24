// Moves everything that hangs on a character of the pipeline: bones called spring_<name><strip>_<number>.
// Strips of one name are woven together into a sheet. The sheet has weight, keeps its size, catches the air and lies on the body.
//   const cloth = createCloth(gltf.scene, { wind });  before any animation is played; wind: the one of wind.js, or none
//   mixer.update(seconds); cloth.update(seconds);     every frame, in this order
//   cloth.settle();                                   after the character was put somewhere else
import * as THREE from 'three';

const PART = 1 / 240, ROUNDS = 5, FRAME = 1 / 60;
// from bone to bone: how thick the body is there with its trousers and sleeves on
const BODY = [
  ['LeftUpLeg', 'LeftLeg', 0.135, 0.15], ['RightUpLeg', 'RightLeg', 0.135, 0.15], ['LeftLeg', 'LeftFoot', 0.15, 0.06], ['RightLeg', 'RightFoot', 0.15, 0.06],
  ['Hips', 'Spine2', 0.15, 0.14], ['LeftArm', 'LeftForeArm', 0.09, 0.09], ['RightArm', 'RightForeArm', 0.09, 0.09], ['LeftForeArm', 'LeftHand', 0.09, 0.05], ['RightForeArm', 'RightHand', 0.09, 0.05], ['sheath', 'sheathtip', 0.035, 0.03],
];
// hold: how much of its built shape the cloth remembers, at the top and at the free end. air: how strongly the wind takes it.
// wave: how high waves run down it when air streams along it. follow: how much of the body's movement it gets for free. weight: 1 is cloth, less is silk
const KINDS = {
  cape: { hold: [0.1, 0.0004], air: 10, wave: 5.5, follow: 0.3 }, coat: { hold: [0.12, 0.0022], air: 8, wave: 4, follow: 0.38 }, front: { hold: [0.13, 0.004], air: 5, wave: 1.6 }, apron: { hold: [0.13, 0.004], air: 5, wave: 1.6 },
  // the long ends of the scarf weigh next to nothing and remember no shape
  tail: { hold: [0.03, 0], air: 13, wave: 9, follow: 0.24, weight: 0.5, fastest: 7 }, scarf: { hold: [0.05, 0.001], air: 8, wave: 3, follow: 0.3 },
  other: { hold: [0.1, 0.002], air: 6, wave: 2, follow: 0.42, weight: 1 },
};

export function createCloth(root, { gravity = 7.5, breeze = 1.15, follow = 0.45, kinds = {}, wind: blow = null } = {}) {
  root.updateWorldMatrix(true, true);
  const V = () => new THREE.Vector3(), bones = [], limb = {};
  root.traverse((o) => { if (o.isBone) { const n = o.name.match(/^spring_([A-Za-z]+?)(\d*)_(\d+)$/); if (n) bones.push({ bone: o, name: n[1], strip: +(n[2] || 0), row: +n[3] }); else limb[o.name.replace(/^mixamorig:?/, '')] = o; } });

  // ---------- points: the head of every bone and the free end of every strip
  const points = [], strips = new Map();
  const point = (at, strip, row, anchor) => { const p = { x: at.clone(), old: at.clone(), rest: at.clone(), goal: at.clone(), strip, row, anchor, held: row === 0, links: 0 }; points.push(p); return p; };
  for (const b of bones.sort((a, c) => a.name.localeCompare(c.name) || a.strip - c.strip || a.row - c.row)) {
    const key = `${b.name}|${b.strip}`;
    if (!strips.has(key)) strips.set(key, { name: b.name, number: b.strip, bones: [], points: [], anchor: b.bone.parent, kind: { ...KINDS.other, ...KINDS[Object.keys(KINDS).find((k) => b.name.startsWith(k))], ...kinds[b.name] } });
    const s = strips.get(key);
    s.bones.push(b.bone);
    s.points.push(point(V().setFromMatrixPosition(b.bone.matrixWorld), s, b.row, s.anchor));
  }
  for (const s of strips.values()) {
    const last = s.bones.at(-1), before = s.bones.at(-2) ?? last;
    s.points.push(point(V().set(0, before === last ? 0.15 : last.position.length(), 0).applyMatrix4(last.matrixWorld), s, s.bones.length, s.anchor));
    s.side = strips.get(`${s.name}|${s.number + 1}`);
    s.other = strips.get(`${s.name}|${s.number - 1}`);
    s.points.forEach((p, i) => { p.far = i / (s.points.length - 1); p.hold = s.kind.hold[0] + (s.kind.hold[1] - s.kind.hold[0]) * Math.sqrt(p.far); });
  }
  const anchors = [...new Set([...strips.values()].map((s) => s.anchor))].map((bone) => ({ bone, now: bone.matrixWorld.clone(), was: bone.matrixWorld.clone(), step: new THREE.Matrix4() }));
  for (const p of points) { p.anchor = anchors.find((a) => a.bone === p.anchor); p.local = p.x.clone().applyMatrix4(p.anchor.now.clone().invert()); }

  // ---------- threads: down a strip, across to the next, and both diagonals
  const threads = [], thread = (a, b, give, slack = 1) => threads.push({ a, b, length: a.x.distanceTo(b.x) * slack, give });
  for (const s of strips.values()) s.points.forEach((p, i) => {
    if (i) thread(s.points[i - 1], p, 1);
    if (i > 1) thread(s.points[i - 2], p, 0.12);
    const q = s.side?.points;
    if (!q) return;
    if (q[i]) thread(p, q[i], 0.9);
    if (q[i + 1]) thread(p, q[i + 1], 0.35);
    if (i && q[i - 1]) thread(p, q[i - 1], 0.35);
  });
  // no point gets further from its strip's top than the cloth is long
  for (const s of strips.values()) s.points.reduce((sum, p, i) => { if (i) sum += p.x.distanceTo(s.points[i - 1].x); p.reach = sum; s.long = sum; return sum; }, 0);
  [...new Set([...strips.values()].map((s) => s.name))].forEach((n, i) => { for (const s of strips.values()) if (s.name === n) s.seed = i * 1.9; });

  const walls = BODY.filter(([a, b]) => limb[a] && limb[b]).map(([a, b, r0, r1]) => ({ a: limb[a], b: limb[b], r0, r1, p: V(), q: V(), p0: V(), q0: V(), pn: V(), qn: V() }));
  const near = V(), along = V(), push = V(), speed = V(), goal = V(), normal = V(), e1 = V(), e2 = V(), air = V(), wind = V(), mean = V();
  const between = (w, x) => { along.subVectors(w.q, w.p); const t = Math.min(1, Math.max(0, push.subVectors(x, w.p).dot(along) / along.lengthSq())); near.copy(w.p).addScaledVector(along, t); return t; };
  const readWalls = () => { for (const w of walls) { w.p0.copy(w.pn); w.q0.copy(w.qn); w.pn.setFromMatrixPosition(w.a.matrixWorld); w.qn.setFromMatrixPosition(w.b.matrixWorld); } };
  readWalls(); readWalls();
  for (const w of walls) { w.p.copy(w.pn); w.q.copy(w.qn); }
  // cloth that was built closer to the body than that may stay so close
  for (const p of points) p.room = walls.map((w) => { const t = between(w, p.x); const d = near.distanceTo(p.x), leg = /Leg/.test(w.a.name) && p.strip.name !== 'cape'; return Math.min(w.r0 + (w.r1 - w.r0) * t + (leg ? 0.02 : 0), leg ? d + 0.012 : d * 0.97); });
  // arms only push the cape: everything else hangs too far down for them, or starts under them
  for (const p of points) walls.forEach((w, i) => { if (/Arm|Hand/.test(w.a.name) && p.strip.name !== 'cape') p.room[i] = 0; });

  let clock = 0;
  const { rests, basis } = (() => {
    const r = new Map(), m = new THREE.Matrix4(), x = V(), y = V(), z = V();
    // which way a bone lies: down its strip, and across to its neighbours if it has any
    const lie = (s, i, out) => {
      y.subVectors(s.points[i + 1].x, s.points[i].x).normalize();
      const l = (s.other ?? s).points, q = (s.side ?? s).points, k = (w) => w[Math.min(i, w.length - 1)].x, k1 = (w) => w[Math.min(i + 1, w.length - 1)].x;
      x.subVectors(k(q), k(l)).add(z.subVectors(k1(q), k1(l)));
      if (x.lengthSq() < 1e-8) return false;
      z.crossVectors(x, y).normalize(); x.crossVectors(y, z);
      out.setFromRotationMatrix(m.makeBasis(x, y, z));
      return true;
    };
    for (const s of strips.values()) s.bones.forEach((b, i) => {
      const q = new THREE.Quaternion(), woven = lie(s, i, q), world = b.getWorldQuaternion(new THREE.Quaternion());
      r.set(b, { woven, turn: woven ? q.invert().multiply(world) : null, down: V().subVectors(s.points[i + 1].x, s.points[i].x).normalize(), world, inAnchor: s.anchor.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(world) });
    });
    return { rests: r, basis: lie };
  })();

  function part(dt, share) {
    const keep = 1 - 0.6 * dt;
    for (const w of walls) { w.p.lerpVectors(w.p0, w.pn, share); w.q.lerpVectors(w.q0, w.qn, share); }
    for (const p of points) {
      p.goal.copy(p.from).lerp(p.to, share);
      if (p.held) { p.old.copy(p.x); p.x.copy(p.goal); continue; }
      speed.subVectors(p.x, p.old).multiplyScalar(keep / dt);
      // inner friction: neighbours on a strip slow each other down. It takes the trembling away and leaves the flowing
      const up_ = p.strip.points[p.row - 1], low = p.strip.points[p.row + 1] ?? up_; mean.addVectors(up_.x, low.x).sub(up_.old).sub(low.old).multiplyScalar(0.5 / dt); speed.lerp(mean, Math.min(0.45, 34 * dt));
      if (p.touched) { speed.multiplyScalar(1 - Math.min(0.5, 16 * dt)); p.touched = false; }
      // air presses on the flat of the cloth, hardly on its edge; a single ribbon has no flat
      const s = p.strip, l = s.other?.points[p.row] ?? p, q = s.side?.points[p.row] ?? p, above = s.points[p.row - 1];
      air.set(
        wind.x + 0.5 * breeze * Math.sin(clock * 2.3 + p.x.z * 4 + p.x.y * 3), 0.15 * breeze * Math.sin(clock * 3.1 + p.x.x * 5),
        wind.z + 0.5 * breeze * Math.sin(clock * 1.9 + p.x.x * 4 - p.x.y * 2)).sub(speed);
      let drag = s.kind.air * dt;
      if (l !== q) {
        normal.crossVectors(e1.subVectors(q.x, l.x), e2.subVectors(p.x, above.x)).normalize();
        // the side it shows to the air changes smoothly, also where it twists
        p.side = (p.side ?? normal.clone()).lerp(normal, Math.min(1, 12 * dt)); normal.copy(p.side); if (normal.lengthSq() > 1e-4) normal.multiplyScalar(1 / Math.max(0.35, normal.length()));
        const flat = air.dot(normal);
        speed.addScaledVector(normal, flat * Math.min(0.5, drag * (0.6 + 0.4 * Math.abs(flat)))).addScaledVector(air, drag * 0.12);
        // a flag: air that streams along the cloth sends waves down it, faster and higher the faster it streams
        const stream = Math.max(0, Math.min(7, air.length()) - 1.1);        // in calm air it hangs
        speed.addScaledVector(normal, Math.sin(p.far * s.long * 7.5 - clock * 9 + s.number * 0.5 + s.seed) * stream * s.kind.wave * p.far * dt);
      } else speed.addScaledVector(air, Math.min(0.5, drag * 0.5));
      speed.y -= gravity * (s.kind.weight ?? 1) * dt;
      speed.clampLength(0, s.kind.fastest ?? 16);
      p.old.copy(p.x);
      p.x.addScaledVector(speed, dt).lerp(p.goal, Math.min(0.5, p.hold * 60 * dt));
    }
    for (let round = 0; round < ROUNDS; round++) {
      for (const t of threads) {
        const a = t.a, b = t.b;
        push.subVectors(b.x, a.x);
        const d = push.length(), off = (d - t.length) * t.give;
        // cloth folds easily and stretches hardly at all
        if (d < 1e-6) continue;
        push.multiplyScalar((off * (off < 0 && t.give < 1 ? 0.25 : 1)) / d);
        if (a.held && b.held) continue;
        if (a.held) b.x.sub(push); else if (b.held) a.x.add(push); else { a.x.addScaledVector(push, 0.5); b.x.addScaledVector(push, -0.5); }
      }
      for (const p of points) {
        if (p.held) continue;
        for (let i = 0; i < walls.length; i++) {
          if (!p.room[i]) continue;
          between(walls[i], p.x);
          const d = near.distanceTo(p.x);
          if (d < p.room[i] && d > 1e-6) {
            // pushed aside, not kicked: the push itself gives it hardly any speed
            e1.copy(p.x); p.x.sub(near).multiplyScalar(p.room[i] / d).add(near); p.old.addScaledVector(e1.sub(p.x), -0.85);
            // it does not slide freely over other cloth
            p.old.lerp(p.x, 0.12); p.touched = true;
          }
        }
        const top = p.strip.points[0].x, d = top.distanceTo(p.x);
        if (d > p.reach) p.x.sub(top).multiplyScalar(p.reach / d).add(top);
      }
    }
  }

  const world = new THREE.Quaternion(), parent = new THREE.Quaternion(), swing = new THREE.Quaternion(), inverse = new THREE.Matrix4(), down = V(), one = V().set(1, 1, 1);
  function dress() {
    for (const s of strips.values()) s.bones.forEach((bone, i) => {
      const r = rests.get(bone);
      if (r.woven && basis(s, i, world)) world.multiply(r.turn);
      else {
        s.anchor.getWorldQuaternion(world).multiply(r.inAnchor);
        down.set(0, 1, 0).applyQuaternion(world);
        world.premultiply(swing.setFromUnitVectors(down, goal.subVectors(s.points[i + 1].x, s.points[i].x).normalize()));
      }
      bone.parent.getWorldQuaternion(parent);
      bone.position.copy(s.points[i].x).applyMatrix4(inverse.copy(bone.parent.matrixWorld).invert());
      bone.quaternion.copy(parent.invert()).multiply(world);
      bone.scale.copy(one);
      bone.updateWorldMatrix(false, false);
    });
  }

  // shoulder plates hang from the shoulder: they go where the upper arm points, but do not turn when it twists
  const chest = limb.Spine2 && { bone: limb.Spine2, back: limb.Spine2.getWorldQuaternion(new THREE.Quaternion()).invert() }, spot = (o, v) => v.setFromMatrixPosition(o.matrixWorld);
  const plates = ['Left', 'Right'].filter((s) => chest && limb[`plate${s}`] && limb[`${s}ForeArm`]).map((s) => {
    const bone = limb[`plate${s}`], arm = limb[`${s}Arm`], elbow = limb[`${s}ForeArm`], top = spot(arm, V());
    return { bone, arm, elbow, built: spot(elbow, V()).sub(top).normalize(), turn: bone.getWorldQuaternion(new THREE.Quaternion()), off: spot(bone, V()).sub(top) };
  });
  function hangPlates() {
    for (const p of plates) {
      chest.bone.getWorldQuaternion(world).multiply(chest.back);
      goal.copy(p.built).applyQuaternion(world);
      spot(p.arm, near);
      world.premultiply(swing.setFromUnitVectors(goal, spot(p.elbow, down).sub(near).normalize()));
      p.bone.position.copy(p.off).applyQuaternion(world).add(near).applyMatrix4(inverse.copy(p.bone.parent.matrixWorld).invert());
      p.bone.quaternion.copy(p.bone.parent.getWorldQuaternion(parent).invert()).multiply(world).multiply(p.turn);
      p.bone.updateWorldMatrix(false, false);
    }
  }

  function frame(dt) {
    clock += dt;
    // gusts come and go
    const gust = breeze * (1 + 0.8 * Math.sin(clock * 0.7) * Math.sin(clock * 0.31 + 1));
    if (blow) { near.setFromMatrixPosition(root.matrixWorld); const g = blow.gust(near.x, near.z), b = blow.uniforms.uBreeze.value; wind.set(b.x, 0, b.y).multiplyScalar(0.5 + g * 3.2); } else wind.set(gust, 0, 0.45 * gust);
    readWalls();
    for (const a of anchors) { a.was.copy(a.now); a.now.copy(a.bone.matrixWorld); a.step.copy(a.was).invert().premultiply(a.now); }
    for (const p of points) {
      p.from = (p.from ?? V()).copy(p.local).applyMatrix4(p.anchor.was);
      p.to = (p.to ?? V()).copy(p.local).applyMatrix4(p.anchor.now);
      // part of the body's own movement is given to the cloth for free, or a sprint would tear it off his back
      if (!p.held) { const k = (p.strip.kind.follow ?? follow) * (1 - 0.6 * p.far); push.copy(p.x).applyMatrix4(p.anchor.step).sub(p.x).multiplyScalar(k); p.x.add(push); p.old.add(push); }
    }
    const parts = Math.max(2, Math.min(9, Math.round(dt / PART)));
    for (let i = 1; i <= parts; i++) part(dt / parts, i / parts);
  }

  function settle() {
    root.updateWorldMatrix(true, true);
    readWalls(); readWalls();
    for (const a of anchors) { a.now.copy(a.bone.matrixWorld); a.was.copy(a.now); }
    for (const p of points) p.old.copy(p.x.copy(p.local).applyMatrix4(p.anchor.now));
    for (let i = 0; i < 150; i++) frame(FRAME);
    hangPlates();
    dress();
  }

  return {
    points, strips, settle,
    update(seconds) {
      root.updateWorldMatrix(true, true);
      // put somewhere else, not walked there
      if (anchors.some((a) => goal.setFromMatrixPosition(a.now).distanceTo(down.setFromMatrixPosition(a.bone.matrixWorld)) > 1.2)) return settle();
      // after a long pause the cloth only makes up for a twentieth of a second
      if (seconds > 0) frame(Math.min(seconds, 0.05));
      hangPlates();
      dress();
    },
  };
}
