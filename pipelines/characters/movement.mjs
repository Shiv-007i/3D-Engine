// Runs the test movements on a finished character without a browser and measures how the cloth behaves.
import * as THREE from 'three';
import { gltf } from '../../shared/gltf.mjs';
import { createMoves } from '../../runtime/moves.js';

export async function skeleton(file) {
  const doc = await (await gltf()).read(file),
    joints = new Set(doc.getRoot().listSkins()[0].listJoints());
  const copy = (node) => {
    const o = joints.has(node) ? new THREE.Bone() : new THREE.Object3D();
    o.name = node.getName().replace(':', '');
    o.position.fromArray(node.getTranslation());
    o.quaternion.fromArray(node.getRotation());
    o.scale.fromArray(node.getScale());
    for (const c of node.listChildren()) o.add(copy(c));
    return o;
  };
  const root = new THREE.Group();
  for (const n of doc.getRoot().listScenes()[0].listChildren()) root.add(copy(n));
  root.updateWorldMatrix(true, true);
  return root;
}

const LEGS = [
  ['LeftUpLeg', 'LeftLeg'],
  ['RightUpLeg', 'RightLeg'],
  ['LeftLeg', 'LeftFoot'],
  ['RightLeg', 'RightFoot'],
];

export async function movement(file, create, rate = 60) {
  const root = await skeleton(file),
    hung = [],
    bone = {};
  root.traverse((o) => {
    if (o.isBone) {
      bone[o.name.replace('mixamorig', '')] = o;
      if (o.name.startsWith('spring_')) hung.push(o);
    }
  });
  const at = (o) => new THREE.Vector3().setFromMatrixPosition(o.matrixWorld),
    line = new THREE.Line3(),
    near = new THREE.Vector3();
  const gap = (o) =>
    Math.min(
      ...LEGS.map(([a, b]) => {
        line.set(at(bone[a]), at(bone[b]));
        return line.closestPointToPoint(at(o), true, near).distanceTo(at(o));
      }),
    );
  const rest = hung.map(gap),
    pairs = [];
  for (const o of hung) {
    const m = o.name.match(/^(spring_\D+)(\d)_(\d+)$/),
      n = m && hung.find((x) => x.name === `${m[1]}${+m[2] + 1}_${m[3]}`);
    if (n) pairs.push([o, n, at(o).distanceTo(at(n))]);
  }
  const cloth = create(root),
    moves = createMoves(root),
    dt = 1 / rate;
  // trembling is what goes on all the time: of each picture the worst point, of all pictures the middle one. A single flick of a ribbon is no tremble
  const shaking = [],
    out = { apart: 0, inLegs: 0, shake: 0, swing: 0, ms: 0 };
  let before, step;
  const spine = () => bone.Spine2.worldToLocal(at(bone.spring_cape1_3 ?? hung.at(-1)));
  const places = [];
  for (let f = 0; f < rate * 18; f++) {
    moves.update(dt);
    root.position.z = moves.state.travel;
    root.rotation.y = moves.state.turn;
    root.updateWorldMatrix(true, true);
    const a = performance.now();
    cloth.update(dt);
    if (f > 60) out.ms += (performance.now() - a) / (rate * 18 - 61);
    root.updateWorldMatrix(true, true);
    const t = moves.state.time % 9;
    for (const [p, q, d] of pairs) out.apart = Math.max(out.apart, at(p).distanceTo(at(q)) / d - 1);
    hung.forEach((o, i) => {
      out.inLegs = Math.max(out.inLegs, Math.min(rest[i], 0.14) - gap(o));
    });
    const now = hung.map(at);
    if (now.some((p) => !Number.isFinite(p.x + p.y + p.z))) throw new Error('the cloth flew apart');
    // at rest nothing may tremble: how much the movement itself changes from picture to picture
    if (before && t > 1.2 && t < 1.9) {
      const s = now.map((p, i) => p.clone().sub(before[i]));
      if (step) shaking.push(Math.max(...s.map((v, i) => v.distanceTo(step[i]) * (rate / 60) ** 2)));
      step = s;
    } else step = null;
    before = now;
    if (t > 3) places.push(spine());
  }
  const middle = places.reduce((s, p) => s.add(p), new THREE.Vector3()).divideScalar(places.length);
  out.swing = Math.sqrt(places.reduce((s, p) => s + p.distanceToSquared(middle), 0) / places.length);
  out.shake = shaking.sort((a, b) => a - b)[shaking.length >> 1] ?? 0;
  return {
    apart: Math.round(out.apart * 100),
    inLegsCm: +(out.inLegs * 100).toFixed(1),
    shakeMm: +(out.shake * 1000).toFixed(2),
    swingCm: +(out.swing * 100).toFixed(1),
    ms: +out.ms.toFixed(2),
  };
}
