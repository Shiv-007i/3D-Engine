// Helpers for posing any skeleton with Mixamo's names: reach with two bones, hold a sword, close a fist. For Node and for the browser.
//   const w = wearer(root);  learnFist(w);  fist(w, 'Right', 1);      learnFist comes once, before the first fist
//   reach(upper, lower, end, goal, pole)      two bones bring the end to the goal; the elbow or knee points to pole
//   hold(w), placeSword(w, guard, blade, edge), secondHand(w), clearArms(w, side)      the sword, the second hand on its handle, arms out of the body
import * as THREE from 'three';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z),
  Q = () => new THREE.Quaternion(),
  D = Math.PI / 180,
  UP = V(0, 1, 0);
const SIDES = [
  ['_l', 'Left'],
  ['_r', 'Right'],
];

export const spot = (o) => V().setFromMatrixPosition(o.matrixWorld);
export const facing = (o) => o.getWorldQuaternion(Q());

// turn a bone so that its world turn becomes q
export function setWorld(o, q) {
  o.quaternion.copy(o.parent.getWorldQuaternion(Q()).invert()).multiply(q);
  o.updateWorldMatrix(false, true);
}
const turnWorld = (o, q) => setWorld(o, q.clone().multiply(facing(o)));

// bend two bones so that the end lands on the goal; the joint between keeps pointing where it points now
export function reach(upper, lower, end, goal, pole) {
  const a = spot(upper),
    b = spot(lower),
    c = spot(end),
    keep = facing(end),
    l1 = a.distanceTo(b),
    l2 = b.distanceTo(c);
  const way = goal.clone().sub(a),
    d = Math.min(way.length(), (l1 + l2) * 0.999),
    dir = way.normalize();
  const out = (pole ?? b.clone().sub(a)).clone();
  out.addScaledVector(dir, -out.dot(dir));
  if (out.lengthSq() < 1e-7) out.set(0, 0, 1).addScaledVector(dir, -dir.z);
  out.normalize();
  const x = Math.max(-l1, Math.min(l1, (l1 * l1 - l2 * l2 + d * d) / (2 * d))),
    y = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  const knee = a.clone().addScaledVector(dir, x).addScaledVector(out, y);
  turnWorld(upper, Q().setFromUnitVectors(b.sub(a).normalize(), knee.clone().sub(a).normalize()));
  const b2 = spot(lower);
  turnWorld(
    lower,
    Q().setFromUnitVectors(spot(end).sub(b2).normalize(), a.clone().addScaledVector(dir, d).sub(b2).normalize()),
  );
  setWorld(end, keep);
}

export const basis = (y, x) => {
  const z = V().crossVectors(x, y).normalize();
  return Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V().crossVectors(y, z), y, z));
};

export function wearer(root) {
  const bones = {},
    rest = new Map();
  root.traverse((o) => {
    bones[o.name.replace(/^mixamorig:?/, '')] = o;
    rest.set(o, { p: o.position.clone(), q: o.quaternion.clone(), world: facing(o), at: spot(o) });
  });
  const across = (S) =>
    spot(bones[`${S}HandIndex1`])
      .sub(spot(bones[`${S}HandPinky1`]))
      .normalize();
  const along = (S) =>
    spot(bones[`${S}HandMiddle1`])
      .sub(spot(bones[`${S}Hand`]))
      .normalize();
  // where the handle lies in each fist, in the hand's own frame
  const grips = {};
  for (const [, S] of SIDES) {
    const hand = bones[`${S}Hand`],
      back = facing(hand).invert(),
      a = across(S),
      l = along(S),
      palm = V()
        .crossVectors(l, a)
        .multiplyScalar(S === 'Left' ? 1 : -1)
        .normalize();
    // the thumb lies on the palm's side of the hand
    if (spot(bones[`${S}HandThumb2`]).sub(spot(hand)).dot(palm) < 0) palm.negate();
    const middle = spot(bones[`${S}HandMiddle1`]).lerp(spot(hand), 0.12).addScaledVector(palm, 0.03);
    const blade = a.clone().addScaledVector(l, 0.3).normalize(),
      edge = l.clone().addScaledVector(blade, -l.dot(blade)).normalize();
    grips[S] = {
      at: middle.sub(spot(hand)).applyQuaternion(back),
      blade: blade.applyQuaternion(back),
      edge: edge.applyQuaternion(back),
    };
  }
  // the sword's bone runs from the guard to the end of the handle; its edge looks down in the sheath
  const sword = bones.sword,
    inSheath = sword && facing(sword),
    down = sword && V(0, 1, 0).applyQuaternion(inSheath);
  const edge0 = sword && V(0, -1, 0).addScaledVector(down, down.y).normalize();
  const local = sword && {
    blade: down.clone().negate().applyQuaternion(inSheath.clone().invert()),
    edge: edge0.clone().applyQuaternion(inSheath.clone().invert()),
  };
  return {
    root,
    bones,
    rest,
    across,
    along,
    grips,
    sword,
    local,
    reset() {
      for (const [o, r] of rest) {
        o.position.copy(r.p);
        o.quaternion.copy(r.q);
      }
      root.updateWorldMatrix(true, true);
    },
  };
}

// puts the sword into the right fist: hold is how far down the handle the hand lies from the guard
export function hold(w, S = 'Right', low = 0.055) {
  const hand = w.bones[`${S}Hand`],
    turn = facing(hand),
    g = w.grips[S],
    blade = g.blade.clone().applyQuaternion(turn),
    edge = g.edge.clone().applyQuaternion(turn);
  const at = spot(hand).add(g.at.clone().applyQuaternion(turn)).addScaledVector(blade, low);
  placeSword(w, at, blade, edge);
}
export function placeSword(w, guard, blade, edge) {
  const side = (b, e) => basis(b.clone().normalize(), V().crossVectors(b, e).normalize());
  const q = side(blade, edge).multiply(side(w.local.blade, w.local.edge).invert());
  const parent = w.sword.parent;
  w.sword.position.copy(parent.worldToLocal(guard.clone()));
  setWorld(w.sword, q);
}
export const bladeOf = (w) => {
  const q = facing(w.sword),
    dir = w.local.blade.clone().applyQuaternion(q),
    guard = spot(w.sword);
  return { guard, dir, tip: guard.clone().addScaledVector(dir, 0.72), edge: w.local.edge.clone().applyQuaternion(q) };
};

// the left hand takes the end of the handle, below the right one
export function secondHand(w, amount = 1) {
  if (amount <= 0) return;
  const { guard, dir, edge } = bladeOf(w),
    hand = w.bones.LeftHand,
    g = w.grips.Left,
    from = facing(hand);
  const local = basis(g.blade, V().crossVectors(g.blade, g.edge)),
    want = basis(dir, V().crossVectors(dir, edge)).multiply(local.invert());
  const turn = from.clone().slerp(want, amount),
    goal = guard.clone().addScaledVector(dir, -0.175).sub(g.at.clone().applyQuaternion(turn));
  reach(w.bones.LeftArm, w.bones.LeftForeArm, hand, spot(hand).lerp(goal, amount));
  setWorld(hand, turn);
}

// hands and elbows stay outside the robe
export function clearArms(w, S, strength = 1) {
  const hand = w.bones[`${S}Hand`],
    elbow = w.bones[`${S}ForeArm`],
    hips = spot(w.bones.Hips),
    q = facing(w.bones.Hips).multiply(w.rest.get(w.bones.Hips).world.clone().invert()),
    back = q.clone().invert(),
    k = S === 'Left' ? 1 : -1;
  const p = spot(hand).sub(hips).applyQuaternion(back),
    low = THREE.MathUtils.smoothstep(0.2 - p.y, 0, 0.22) * strength;
  // the coat widens downward; the sheath needs more room on his left
  const rx = (S === 'Left' ? 0.35 : 0.3) + Math.max(0, -p.y) * 0.25,
    rz = 0.25 + Math.max(0, -p.y) * 0.3;
  const d = Math.hypot(p.x / rx, p.z / rz);
  if (d < 1 && low > 0) {
    const out = p.clone();
    if (p.x * k < 0.05) out.x = 0.05 * k;
    const f = 1 / Math.max(0.2, Math.hypot(out.x / rx, out.z / rz));
    out.x *= f;
    out.z *= f;
    p.lerp(out, low);
    const pole = spot(elbow)
      .sub(spot(w.bones[`${S}Arm`]))
      .add(V(0.02 * k, 0, -0.06).applyQuaternion(q));
    reach(w.bones[`${S}Arm`], elbow, hand, p.applyQuaternion(q).add(hips), pole);
  }
}

// one hand closes round the handle, `low` metres from the guard
export function grasp(w, S, low, amount = 1) {
  if (amount < 0.002) return;
  const { guard, dir, edge } = bladeOf(w),
    hand = w.bones[`${S}Hand`],
    g = w.grips[S],
    k = S === 'Left' ? 1 : -1;
  const frame = (y, e) => {
    const z = e.clone().addScaledVector(y, -e.dot(y)).normalize();
    return new THREE.Quaternion().setFromRotationMatrix(
      new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(y, z), y, z),
    );
  };
  const turn = facing(hand).slerp(frame(dir, edge).multiply(frame(g.blade, g.edge).invert()), amount);
  const goal = guard.clone().addScaledVector(dir, -low).sub(g.at.clone().applyQuaternion(turn));
  const shoulder = spot(w.bones[`${S}Arm`]),
    yaw = new THREE.Quaternion().setFromAxisAngle(UP, w.yaw ?? 0);
  // elbows hang down and a little out
  const pole = new THREE.Vector3(0.55 * k, -1, -0.25)
    .applyQuaternion(yaw)
    .multiplyScalar(0.5 * amount)
    .add(
      spot(w.bones[`${S}ForeArm`])
        .sub(shoulder)
        .multiplyScalar(1 - amount),
    );
  reach(w.bones[`${S}Arm`], w.bones[`${S}ForeArm`], hand, spot(hand).lerp(goal, amount), pole);
  setWorld(hand, turn);
}

export const spin = (o, axis, degrees) =>
  setWorld(o, new THREE.Quaternion().setFromAxisAngle(axis, degrees * D).multiply(facing(o)));

const FIST = ['Index', 'Middle', 'Ring', 'Pinky'].flatMap((f) =>
  [1, 2, 3].map((k) => [`${f}${k}`, [62, 78, 48][k - 1]]),
);
export function fist(w, S, amount) {
  if (amount < 0.01) return;
  const across = w.across(S),
    k = S === 'Left' ? 1 : -1;
  for (const [n, degrees] of FIST) {
    const o = w.bones[`${S}Hand${n}`];
    o.quaternion.slerp(w.rest.get(o).q, amount);
    o.updateWorldMatrix(false, true);
    spin(o, w.palmTurn[S] > 0 ? across : across.clone().negate(), degrees * amount * 0.92);
  }
  for (const [n, degrees] of [
    ['Thumb2', 28],
    ['Thumb3', 34],
  ]) {
    const o = w.bones[`${S}Hand${n}`];
    o.quaternion.slerp(w.rest.get(o).q, amount);
    o.updateWorldMatrix(false, true);
    spin(o, across, degrees * k * amount * 0.6);
  }
}
export function learnFist(w) {
  w.palmTurn = {};
  for (const S of ['Left', 'Right']) {
    // which way round the fingers close: towards the palm
    const palm = new THREE.Vector3().crossVectors(w.along(S), w.across(S)),
      thumb = spot(w.bones[`${S}HandThumb2`]).sub(spot(w.bones[`${S}Hand`]));
    if (thumb.dot(palm) < 0) palm.negate();
    w.palmTurn[S] = new THREE.Vector3().crossVectors(w.across(S), w.along(S)).dot(palm);
  }
}
