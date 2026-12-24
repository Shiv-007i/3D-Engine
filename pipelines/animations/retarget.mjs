// Puts a free clip (Mesh2Motion's human skeleton, CC0) on a character of the character pipeline.
// Turns are copied as differences from the built pose, feet and hands are then set exactly by bending knee and elbow.
import * as THREE from 'three';
import { gltf } from '../../shared/gltf.mjs';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion();
const SIDES = [['_l', 'Left'], ['_r', 'Right']], FINGERS = ['Thumb', 'Index', 'Middle', 'Ring', 'Pinky'];
export const MAP = { pelvis: 'Hips', spine_01: 'Spine', spine_02: 'Spine1', spine_03: 'Spine2', neck_01: 'Neck', head: 'Head' };
for (const [s, S] of SIDES) {
  Object.assign(MAP, { [`clavicle${s}`]: `${S}Shoulder`, [`upperarm${s}`]: `${S}Arm`, [`lowerarm${s}`]: `${S}ForeArm`, [`hand${s}`]: `${S}Hand`, [`thigh${s}`]: `${S}UpLeg`, [`calf${s}`]: `${S}Leg`, [`foot${s}`]: `${S}Foot`, [`ball${s}`]: `${S}ToeBase` });
  for (const f of FINGERS) for (const k of [1, 2, 3]) MAP[`${f.toLowerCase()}_0${k}${s}`] = `${S}Hand${f}${k}`;
}
const AIMED = /(Arm|UpLeg|Leg|Hand\w+)$/;       // bones whose built direction differs between the two skeletons

export const spot = (o) => V().setFromMatrixPosition(o.matrixWorld);
export const facing = (o) => o.getWorldQuaternion(Q());

export async function clip(file) {
  const doc = await (await gltf()).read(file), nodes = new Map();
  const copy = (n) => { const o = new THREE.Object3D(); o.name = n.getName(); o.position.fromArray(n.getTranslation()); o.quaternion.fromArray(n.getRotation()); o.scale.fromArray(n.getScale()); nodes.set(n, o); n.listChildren().forEach((c) => o.add(copy(c))); return o; };
  const root = new THREE.Group(), bones = {};
  doc.getRoot().listScenes()[0].listChildren().forEach((n) => root.add(copy(n)));
  root.traverse((o) => { bones[o.name] = o; });
  const animation = doc.getRoot().listAnimations()[0];
  const tracks = animation.listChannels().map((c) => {
    const s = c.getSampler(), times = s.getInput().getArray(), raw = s.getOutput(), n = raw.getElementSize(), cubic = s.getInterpolation() === 'CUBICSPLINE';
    const values = []; for (let i = 0; i < times.length; i++) values.push(raw.getElement(cubic ? i * 3 + 1 : i, []));
    return { o: nodes.get(c.getTargetNode()), path: c.getTargetPath(), times, values, n, step: s.getInterpolation() === 'STEP' };
  });
  const length = Math.max(...tracks.map((t) => t.times.at(-1))), a = Q(), b = Q();
  return {
    root, bones, length,
    pose(t) {
      for (const k of tracks) {
        let i = 0; while (i < k.times.length - 2 && k.times[i + 1] <= t) i++;
        const j = Math.min(i + 1, k.times.length - 1), f = j === i || k.step ? 0 : Math.min(1, Math.max(0, (t - k.times[i]) / (k.times[j] - k.times[i])));
        if (k.path === 'rotation') k.o.quaternion.copy(a.fromArray(k.values[i]).slerp(b.fromArray(k.values[j]), f));
        else if (k.path === 'translation') k.o.position.fromArray(k.values[i]).lerp(V().fromArray(k.values[j]), f);
      }
      root.updateWorldMatrix(true, true);
    },
  };
}

// turn a bone so that its world turn becomes q
export function setWorld(o, q) { o.quaternion.copy(o.parent.getWorldQuaternion(Q()).invert()).multiply(q); o.updateWorldMatrix(false, true); }
const turnWorld = (o, q) => setWorld(o, q.clone().multiply(facing(o)));

// bend two bones so that the end lands on the goal; the joint between keeps pointing where it points now
export function reach(upper, lower, end, goal, pole) {
  const a = spot(upper), b = spot(lower), c = spot(end), keep = facing(end), l1 = a.distanceTo(b), l2 = b.distanceTo(c);
  const way = goal.clone().sub(a), d = Math.min(way.length(), (l1 + l2) * 0.999), dir = way.normalize();
  const out = (pole ?? b.clone().sub(a)).clone(); out.addScaledVector(dir, -out.dot(dir));
  if (out.lengthSq() < 1e-7) out.set(0, 0, 1).addScaledVector(dir, -dir.z);
  out.normalize();
  const x = Math.max(-l1, Math.min(l1, (l1 * l1 - l2 * l2 + d * d) / (2 * d))), y = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  const knee = a.clone().addScaledVector(dir, x).addScaledVector(out, y);
  turnWorld(upper, Q().setFromUnitVectors(b.sub(a).normalize(), knee.clone().sub(a).normalize()));
  const b2 = spot(lower);
  turnWorld(lower, Q().setFromUnitVectors(spot(end).sub(b2).normalize(), a.clone().addScaledVector(dir, d).sub(b2).normalize()));
  setWorld(end, keep);
}

const basis = (y, x) => { const z = V().crossVectors(x, y).normalize(); return Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V().crossVectors(y, z), y, z)); };

export function wearer(root) {
  const bones = {}, rest = new Map();
  root.traverse((o) => { bones[o.name.replace(/^mixamorig:?/, '')] = o; rest.set(o, { p: o.position.clone(), q: o.quaternion.clone(), world: facing(o), at: spot(o) }); });
  const across = (S) => spot(bones[`${S}HandIndex1`]).sub(spot(bones[`${S}HandPinky1`])).normalize();
  const along = (S) => spot(bones[`${S}HandMiddle1`]).sub(spot(bones[`${S}Hand`])).normalize();
  // where the handle lies in each fist, in the hand's own frame
  const grips = {};
  for (const [, S] of SIDES) {
    const hand = bones[`${S}Hand`], back = facing(hand).invert(), a = across(S), l = along(S), palm = V().crossVectors(l, a).multiplyScalar(S === 'Left' ? 1 : -1).normalize();
    // the thumb lies on the palm's side of the hand
    if (spot(bones[`${S}HandThumb2`]).sub(spot(hand)).dot(palm) < 0) palm.negate();
    const middle = spot(bones[`${S}HandMiddle1`]).lerp(spot(hand), 0.12).addScaledVector(palm, 0.03);
    const blade = a.clone().addScaledVector(l, 0.3).normalize(), edge = l.clone().addScaledVector(blade, -l.dot(blade)).normalize();
    grips[S] = { at: middle.sub(spot(hand)).applyQuaternion(back), blade: blade.applyQuaternion(back), edge: edge.applyQuaternion(back) };
  }
  // the sword's bone runs from the guard to the end of the handle; its edge looks down in the sheath
  const sword = bones.sword, inSheath = sword && facing(sword), down = sword && V(0, 1, 0).applyQuaternion(inSheath);
  const edge0 = sword && V(0, -1, 0).addScaledVector(down, down.y).normalize();
  const local = sword && { blade: down.clone().negate().applyQuaternion(inSheath.clone().invert()), edge: edge0.clone().applyQuaternion(inSheath.clone().invert()) };
  return { root, bones, rest, across, along, grips, sword, local, reset() { for (const [o, r] of rest) { o.position.copy(r.p); o.quaternion.copy(r.q); } root.updateWorldMatrix(true, true); } };
}

// puts the sword into the right fist: hold is how far down the handle the hand lies from the guard
export function hold(w, S = 'Right', low = 0.055) {
  const hand = w.bones[`${S}Hand`], turn = facing(hand), g = w.grips[S], blade = g.blade.clone().applyQuaternion(turn), edge = g.edge.clone().applyQuaternion(turn);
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
export const bladeOf = (w) => { const q = facing(w.sword), dir = w.local.blade.clone().applyQuaternion(q), guard = spot(w.sword); return { guard, dir, tip: guard.clone().addScaledVector(dir, 0.72), edge: w.local.edge.clone().applyQuaternion(q) }; };

// the left hand takes the end of the handle, below the right one
export function secondHand(w, amount = 1) {
  if (amount <= 0) return;
  const { guard, dir, edge } = bladeOf(w), hand = w.bones.LeftHand, g = w.grips.Left, from = facing(hand);
  const local = basis(g.blade, V().crossVectors(g.blade, g.edge)), want = basis(dir, V().crossVectors(dir, edge)).multiply(local.invert());
  const turn = from.clone().slerp(want, amount), goal = guard.clone().addScaledVector(dir, -0.175).sub(g.at.clone().applyQuaternion(turn));
  reach(w.bones.LeftArm, w.bones.LeftForeArm, hand, spot(hand).lerp(goal, amount));
  setWorld(hand, turn);
}

export function binder(w, source) {
  w.reset(); source.pose(0);
  return { w, source };
}

export function calibrate(w, still) {
  still.pose(0); w.reset();
  const pairs = Object.entries(MAP).filter(([s, t]) => still.bones[s] && w.bones[t]).map(([s, t]) => ({ s, t, name: t }));
  const y = (o) => V(0, 1, 0).applyQuaternion(facing(o)), aligned = new Map();
  for (const p of pairs) {
    const from = still.bones[p.s], to = w.bones[p.t], r = w.rest.get(to), above = aligned.get(to.parent);
    p.from = facing(from).invert();
    let turn = Q();
    if (/^(Left|Right)Hand$/.test(p.name)) {
      const S = p.name.slice(0, -4), s = S === 'Left' ? '_l' : '_r';
      const a = spot(still.bones[`index_01${s}`]).sub(spot(still.bones[`pinky_01${s}`])).normalize(), l = spot(still.bones[`middle_01${s}`]).sub(spot(from)).normalize();
      turn = basis(l, a).multiply(basis(w.along(S), w.across(S)).invert());
    } else if (AIMED.test(p.name)) {
      if (above) turn.copy(above);
      const now = y(to).applyQuaternion(turn);
      turn.premultiply(Q().setFromUnitVectors(now, y(from)));
    }
    if (/Shoulder$|Spine|Neck|Head$|Hips|Foot$|Toe/.test(p.name)) turn.identity();
    aligned.set(to, turn);
    p.to = turn.multiply(r.world);
  }
  const leg = (b, n) => spot(b[n[0]]).distanceTo(spot(b[n[1]])) + spot(b[n[1]]).distanceTo(spot(b[n[2]]));
  const k = leg(w.bones, ['LeftUpLeg', 'LeftLeg', 'LeftFoot']) / leg(still.bones, ['thigh_l', 'calf_l', 'foot_l']);
  const hips = { from: spot(still.bones.pelvis), to: spot(w.bones.Hips) };
  const feet = SIDES.map(([s, S]) => ({ s: `foot${s}`, S, from: spot(still.bones[`foot${s}`]), to: spot(w.bones[`${S}Foot`]) }));
  return { pairs, k, hips, feet };
}

export function wear(w, fit, source) {
  w.reset();
  const { bones } = w, hips = bones.Hips;
  const p = spot(source.bones.pelvis).sub(fit.hips.from).multiplyScalar(fit.k).add(fit.hips.to);
  hips.position.copy(hips.parent.worldToLocal(p));
  hips.updateWorldMatrix(false, true);
  for (const pair of fit.pairs) setWorld(bones[pair.t], facing(source.bones[pair.s]).multiply(pair.from).multiply(pair.to));
  // his stance is as wide as he was built; the way the feet travel is the clip's
  for (const f of fit.feet) {
    const goal = spot(source.bones[f.s]).sub(f.from).multiplyScalar(fit.k).add(f.to);
    goal.x -= (f.to.x - f.from.x * fit.k) * 0.55;
    reach(bones[`${f.S}UpLeg`], bones[`${f.S}Leg`], bones[`${f.S}Foot`], goal);
  }
}

// hands and elbows stay outside the robe
export function clearArms(w, S, strength = 1) {
  const hand = w.bones[`${S}Hand`], elbow = w.bones[`${S}ForeArm`], hips = spot(w.bones.Hips), q = facing(w.bones.Hips).multiply(w.rest.get(w.bones.Hips).world.clone().invert()), back = q.clone().invert(), k = S === 'Left' ? 1 : -1;
  const p = spot(hand).sub(hips).applyQuaternion(back), low = THREE.MathUtils.smoothstep(0.2 - p.y, 0, 0.22) * strength;
  // the coat widens downward; the sheath needs more room on his left
  const rx = (S === 'Left' ? 0.35 : 0.3) + Math.max(0, -p.y) * 0.25, rz = 0.25 + Math.max(0, -p.y) * 0.3;
  const d = Math.hypot(p.x / rx, p.z / rz);
  if (d < 1 && low > 0) {
    const out = p.clone();
    if (p.x * k < 0.05) out.x = 0.05 * k;
    const f = 1 / Math.max(0.2, Math.hypot(out.x / rx, out.z / rz)); out.x *= f; out.z *= f;
    p.lerp(out, low);
    const pole = spot(elbow).sub(spot(w.bones[`${S}Arm`])).add(V(0.02 * k, 0, -0.06).applyQuaternion(q));
    reach(w.bones[`${S}Arm`], elbow, hand, p.applyQuaternion(q).add(hips), pole);
  }
}
