// Sword moves made here: the job says where the katana goes, and hands, trunk and feet follow it.
// Places in metres, seen from the character: x to his left, y up, z forward. Turns in degrees.
import * as THREE from 'three';
import { bladeOf, clearArms, facing, hold, placeSword, reach, setWorld, spot, wear } from './retarget.mjs';

const V = (a) => new THREE.Vector3(...a), D = Math.PI / 180, UP = new THREE.Vector3(0, 1, 0), RIGHT = new THREE.Vector3(1, 0, 0);
const START = { hips: [0, 0, 0], yaw: 0, lean: 0, twist: 0, look: 0, left: [0.13, 0], right: [-0.13, 0], liftL: 0, liftR: 0, toeL: 12, toeR: -12, both: 1, grip: 1, sheath: 0 };

// smooth through all keys without swinging past them
function track(times, values, t) {
  const n = times.length;
  if (t <= times[0]) return values[0];
  if (t >= times[n - 1]) return values[n - 1];
  let i = 0; while (times[i + 1] < t) i++;
  const slope = (k) => { if (k <= 0 || k >= n - 1) return 0; const a = (values[k] - values[k - 1]) / (times[k] - times[k - 1]), b = (values[k + 1] - values[k]) / (times[k + 1] - times[k]); return a * b <= 0 ? 0 : (2 * a * b) / (a + b); };
  const h = times[i + 1] - times[i], x = (t - times[i]) / h, x2 = x * x, x3 = x2 * x;
  return (2 * x3 - 3 * x2 + 1) * values[i] + (x3 - 2 * x2 + x) * h * slope(i) + (-2 * x3 + 3 * x2) * values[i + 1] + (x3 - x2) * h * slope(i + 1);
}

export function script(keys) {
  const full = []; let last = START;
  for (const k of keys) full.push(last = { ...last, ...k });
  const names = Object.keys(last).filter((n) => n !== 't'), out = {};
  return {
    length: full.at(-1).t,
    at(t) {
      for (const n of names) {
        const with_ = full.filter((k) => k[n] !== undefined), times = with_.map((k) => k.t);
        out[n] = Array.isArray(with_[0][n]) ? with_[0][n].map((_, c) => track(times, with_.map((k) => k[n][c]), t)) : track(times, with_.map((k) => k[n]), t);
      }
      return out;
    },
  };
}

// one hand closes round the handle, `low` metres from the guard
export function grasp(w, S, low, amount = 1) {
  if (amount < 0.002) return;
  const { guard, dir, edge } = bladeOf(w), hand = w.bones[`${S}Hand`], g = w.grips[S], k = S === 'Left' ? 1 : -1;
  const frame = (y, e) => { const z = e.clone().addScaledVector(y, -e.dot(y)).normalize(); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(y, z), y, z)); };
  const turn = facing(hand).slerp(frame(dir, edge).multiply(frame(g.blade, g.edge).invert()), amount);
  const goal = guard.clone().addScaledVector(dir, -low).sub(g.at.clone().applyQuaternion(turn));
  const shoulder = spot(w.bones[`${S}Arm`]), yaw = new THREE.Quaternion().setFromAxisAngle(UP, w.yaw ?? 0);
  // elbows hang down and a little out
  const pole = new THREE.Vector3(0.55 * k, -1, -0.25).applyQuaternion(yaw).multiplyScalar(0.5 * amount).add(spot(w.bones[`${S}ForeArm`]).sub(shoulder).multiplyScalar(1 - amount));
  reach(w.bones[`${S}Arm`], w.bones[`${S}ForeArm`], hand, spot(hand).lerp(goal, amount), pole);
  setWorld(hand, turn);
}

const spin = (o, axis, degrees) => setWorld(o, new THREE.Quaternion().setFromAxisAngle(axis, degrees * D).multiply(facing(o)));

const FIST = ['Index', 'Middle', 'Ring', 'Pinky'].flatMap((f) => [1, 2, 3].map((k) => [`${f}${k}`, [62, 78, 48][k - 1]]));
export function fist(w, S, amount) {
  if (amount < 0.01) return;
  const across = w.across(S), k = S === 'Left' ? 1 : -1;
  for (const [n, degrees] of FIST) {
    const o = w.bones[`${S}Hand${n}`];
    o.quaternion.slerp(w.rest.get(o).q, amount); o.updateWorldMatrix(false, true);
    spin(o, w.palmTurn[S] > 0 ? across : across.clone().negate(), degrees * amount * 0.92);
  }
  for (const [n, degrees] of [['Thumb2', 28], ['Thumb3', 34]]) { const o = w.bones[`${S}Hand${n}`]; o.quaternion.slerp(w.rest.get(o).q, amount); o.updateWorldMatrix(false, true); spin(o, across, degrees * k * amount * 0.6); }
}
export function learnFist(w) {
  w.palmTurn = {};
  for (const S of ['Left', 'Right']) {
    // which way round the fingers close: towards the palm
    const palm = new THREE.Vector3().crossVectors(w.along(S), w.across(S)), thumb = spot(w.bones[`${S}HandThumb2`]).sub(spot(w.bones[`${S}Hand`]));
    if (thumb.dot(palm) < 0) palm.negate();
    w.palmTurn[S] = new THREE.Vector3().crossVectors(w.across(S), w.along(S)).dot(palm);
  }
}

// base: a clip that gives breath and carriage. legs true: hips and feet come from it too
export function act(w, fit, base, line, t, { legs = false, pace = 1 } = {}) {
  base.pose(base.length ? Math.min(t * pace, legs ? base.length : Infinity) % (base.length + 1e-6) : 0);
  wear(w, fit, base);
  const k = line.at(t), b = w.bones, feet = ['Left', 'Right'];
  w.yaw = k.yaw * D;
  const inHips = { p: b.sheath.position.clone(), q: b.sheath.quaternion.clone() };
  // on the move the sword goes along with the hips
  const along = legs ? spot(b.Hips).sub(w.rest.get(b.Hips).at) : new THREE.Vector3();
  if (!legs) {
    const stand = spot(b.Hips), rest = w.rest.get(b.Hips).at;
    b.Hips.position.copy(b.Hips.parent.worldToLocal(new THREE.Vector3(k.hips[0], rest.y + k.hips[1] + (stand.y - rest.y) * 0.4, k.hips[2] + rest.z)));
    b.Hips.updateWorldMatrix(false, true);
  }
  spin(b.Hips, UP, k.yaw);
  const side = RIGHT.clone().applyAxisAngle(UP, k.yaw * D);
  for (const n of ['Spine', 'Spine1', 'Spine2']) { spin(b[n], side, k.lean / 3); spin(b[n], UP, k.twist / 3); }
  spin(b.Neck, side, -k.lean * 0.35); spin(b.Neck, UP, -(k.yaw + k.twist) * 0.45 + k.look * 0.5);
  spin(b.Head, side, -k.lean * 0.35); spin(b.Head, UP, -(k.yaw + k.twist) * 0.45 + k.look * 0.5);
  if (!legs) feet.forEach((S) => {
    const foot = b[`${S}Foot`], r = w.rest.get(foot), [x, z] = S === 'Left' ? k.left : k.right, lift = S === 'Left' ? k.liftL : k.liftR, toe = S === 'Left' ? k.toeL : k.toeR;
    const goal = new THREE.Vector3(x, r.at.y + lift, z + r.at.z), heading = new THREE.Vector3(Math.sin(toe * D), 0, Math.cos(toe * D)).add(new THREE.Vector3(Math.sin(w.yaw), 0, Math.cos(w.yaw)).multiplyScalar(0.4));
    reach(b[`${S}UpLeg`], b[`${S}Leg`], foot, goal, heading);
    setWorld(foot, new THREE.Quaternion().setFromAxisAngle(UP, toe * D).multiply(new THREE.Quaternion().setFromAxisAngle(RIGHT, Math.min(40, lift * 160) * D)).multiply(r.world));
    b[`${S}ToeBase`].quaternion.copy(w.rest.get(b[`${S}ToeBase`]).q); b[`${S}ToeBase`].updateWorldMatrix(false, true);
  });
  b.sheath.position.copy(inHips.p); b.sheath.quaternion.copy(inHips.q); b.sheath.updateWorldMatrix(false, true);
  // sheath 1: the sword lies in it, `out` metres drawn along it. Below 1 it goes over to its own path
  const r = w.rest.get(b.sword);
  b.sword.position.copy(r.p); b.sword.quaternion.copy(r.q); b.sword.updateWorldMatrix(false, true);
  const home = bladeOf(w), from = { guard: home.guard.clone().addScaledVector(home.dir, -(k.out ?? 0)), dir: home.dir, edge: home.edge };
  if (k.guard) {
    const s = THREE.MathUtils.clamp(k.sheath, 0, 1), dir = V(k.blade).normalize(), edge = V(k.edge).normalize();
    placeSword(w, V(k.guard).add(along).lerp(from.guard, s), dir.lerp(from.dir, s), edge.lerp(from.edge, s));
  } else placeSword(w, from.guard, from.dir, from.edge);
  for (const S of feet) clearArms(w, S, 1 - (S === 'Right' ? k.grip : Math.max(k.both, k.mouth ?? 0)));
  grasp(w, 'Right', 0.05, k.grip);
  grasp(w, 'Left', 0.175, k.both);
  // the left hand holds the mouth of the sheath while the sword leaves it or comes back
  if (k.mouth > 0.002) {
    const at = home.guard.clone().addScaledVector(home.dir, 0.075), hand = b.LeftHand, g = w.grips.Left, shoulder = spot(b.LeftArm);
    const goal = at.sub(g.at.clone().applyQuaternion(facing(hand)).multiplyScalar(0.8));
    reach(b.LeftArm, b.LeftForeArm, hand, spot(hand).lerp(goal, k.mouth), spot(b.LeftForeArm).sub(shoulder).add(new THREE.Vector3(0.25, 0, -0.15).applyAxisAngle(UP, w.yaw)));
  }
  fist(w, 'Right', k.grip); fist(w, 'Left', Math.max(k.both, (k.mouth ?? 0) * 0.8));
}
export { hold };
