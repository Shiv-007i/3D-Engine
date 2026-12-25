// Puts a free clip (Mesh2Motion's human skeleton, CC0) on a character of the character pipeline.
// Turns are copied as differences from the built pose, feet and hands are then set exactly by bending knee and elbow.
import * as THREE from 'three';
import { gltf } from '../../shared/gltf.mjs';
import { basis, facing, reach, setWorld, spot } from '../../runtime/skeleton.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z),
  Q = () => new THREE.Quaternion();
const SIDES = [
    ['_l', 'Left'],
    ['_r', 'Right'],
  ],
  FINGERS = ['Thumb', 'Index', 'Middle', 'Ring', 'Pinky'];
export const MAP = {
  pelvis: 'Hips',
  spine_01: 'Spine',
  spine_02: 'Spine1',
  spine_03: 'Spine2',
  neck_01: 'Neck',
  head: 'Head',
};
for (const [s, S] of SIDES) {
  Object.assign(MAP, {
    [`clavicle${s}`]: `${S}Shoulder`,
    [`upperarm${s}`]: `${S}Arm`,
    [`lowerarm${s}`]: `${S}ForeArm`,
    [`hand${s}`]: `${S}Hand`,
    [`thigh${s}`]: `${S}UpLeg`,
    [`calf${s}`]: `${S}Leg`,
    [`foot${s}`]: `${S}Foot`,
    [`ball${s}`]: `${S}ToeBase`,
  });
  for (const f of FINGERS) for (const k of [1, 2, 3]) MAP[`${f.toLowerCase()}_0${k}${s}`] = `${S}Hand${f}${k}`;
}
const AIMED = /(Arm|UpLeg|Leg|Hand\w+)$/; // bones whose built direction differs between the two skeletons

export async function clip(file) {
  const doc = await (await gltf()).read(file),
    nodes = new Map();
  const copy = (n) => {
    const o = new THREE.Object3D();
    o.name = n.getName();
    o.position.fromArray(n.getTranslation());
    o.quaternion.fromArray(n.getRotation());
    o.scale.fromArray(n.getScale());
    nodes.set(n, o);
    n.listChildren().forEach((c) => o.add(copy(c)));
    return o;
  };
  const root = new THREE.Group(),
    bones = {};
  doc
    .getRoot()
    .listScenes()[0]
    .listChildren()
    .forEach((n) => root.add(copy(n)));
  root.traverse((o) => {
    bones[o.name] = o;
  });
  const animation = doc.getRoot().listAnimations()[0];
  const tracks = animation.listChannels().map((c) => {
    const s = c.getSampler(),
      times = s.getInput().getArray(),
      raw = s.getOutput(),
      n = raw.getElementSize(),
      cubic = s.getInterpolation() === 'CUBICSPLINE';
    const values = [];
    for (let i = 0; i < times.length; i++) values.push(raw.getElement(cubic ? i * 3 + 1 : i, []));
    return {
      o: nodes.get(c.getTargetNode()),
      path: c.getTargetPath(),
      times,
      values,
      n,
      step: s.getInterpolation() === 'STEP',
    };
  });
  const length = Math.max(...tracks.map((t) => t.times.at(-1))),
    a = Q(),
    b = Q();
  return {
    root,
    bones,
    length,
    pose(t) {
      for (const k of tracks) {
        let i = 0;
        while (i < k.times.length - 2 && k.times[i + 1] <= t) i++;
        const j = Math.min(i + 1, k.times.length - 1),
          f = j === i || k.step ? 0 : Math.min(1, Math.max(0, (t - k.times[i]) / (k.times[j] - k.times[i])));
        if (k.path === 'rotation') k.o.quaternion.copy(a.fromArray(k.values[i]).slerp(b.fromArray(k.values[j]), f));
        else if (k.path === 'translation') k.o.position.fromArray(k.values[i]).lerp(V().fromArray(k.values[j]), f);
      }
      root.updateWorldMatrix(true, true);
    },
  };
}

export function binder(w, source) {
  w.reset();
  source.pose(0);
  return { w, source };
}

export function calibrate(w, still) {
  still.pose(0);
  w.reset();
  const pairs = Object.entries(MAP)
    .filter(([s, t]) => still.bones[s] && w.bones[t])
    .map(([s, t]) => ({ s, t, name: t }));
  const y = (o) => V(0, 1, 0).applyQuaternion(facing(o)),
    aligned = new Map();
  for (const p of pairs) {
    const from = still.bones[p.s],
      to = w.bones[p.t],
      r = w.rest.get(to),
      above = aligned.get(to.parent);
    p.from = facing(from).invert();
    let turn = Q();
    if (/^(Left|Right)Hand$/.test(p.name)) {
      const S = p.name.slice(0, -4),
        s = S === 'Left' ? '_l' : '_r';
      const a = spot(still.bones[`index_01${s}`])
          .sub(spot(still.bones[`pinky_01${s}`]))
          .normalize(),
        l = spot(still.bones[`middle_01${s}`]).sub(spot(from)).normalize();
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
  const feet = SIDES.map(([s, S]) => ({
    s: `foot${s}`,
    S,
    from: spot(still.bones[`foot${s}`]),
    to: spot(w.bones[`${S}Foot`]),
  }));
  return { pairs, k, hips, feet };
}

export function wear(w, fit, source) {
  w.reset();
  const { bones } = w,
    hips = bones.Hips;
  const p = spot(source.bones.pelvis).sub(fit.hips.from).multiplyScalar(fit.k).add(fit.hips.to);
  hips.position.copy(hips.parent.worldToLocal(p));
  hips.updateWorldMatrix(false, true);
  for (const pair of fit.pairs)
    setWorld(bones[pair.t], facing(source.bones[pair.s]).multiply(pair.from).multiply(pair.to));
  // his stance is as wide as he was built; the way the feet travel is the clip's
  for (const f of fit.feet) {
    const goal = spot(source.bones[f.s]).sub(f.from).multiplyScalar(fit.k).add(f.to);
    goal.x -= (f.to.x - f.from.x * fit.k) * 0.55;
    reach(bones[`${f.S}UpLeg`], bones[`${f.S}Leg`], bones[`${f.S}Foot`], goal);
  }
}
