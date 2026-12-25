// Test movements for any character with Mixamo's bones: idle, run, a sudden stop, a full spin. No clips needed.
//   const moves = createMoves(root);  each picture: moves.update(dt)
// They exist to judge cloth, not to be used in a game.
import * as THREE from 'three';

const LOOP = 9,
  FAST = 4.6,
  D = Math.PI / 180;
const ease = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export function createMoves(root) {
  const bones = {},
    inverse = root.getWorldQuaternion(new THREE.Quaternion()).invert();
  root.updateWorldMatrix(true, true);
  root.traverse((o) => {
    if (o.isBone && /^mixamorig/.test(o.name))
      bones[o.name.replace(/^mixamorig:?/, '')] = {
        bone: o,
        rest: o.quaternion.clone(),
        above: inverse.clone().multiply(o.parent.getWorldQuaternion(new THREE.Quaternion())),
      };
  });
  const hips = bones.Hips.bone,
    foot = hips.position.clone(),
    turn = new THREE.Quaternion(),
    euler = new THREE.Euler();
  const up = new THREE.Vector3(0, 1, 0).applyQuaternion(bones.Hips.above.clone().invert());
  const set = (name, x = 0, y = 0, z = 0) => {
    const b = bones[name];
    turn.setFromEuler(euler.set(x * D, y * D, z * D));
    b.bone.quaternion.copy(b.above).invert().multiply(turn).multiply(b.above).multiply(b.rest);
  };
  const state = { time: 0, stride: 0, travel: 0, turn: 0, speed: 0 };
  return {
    state,
    update(seconds) {
      state.time += seconds;
      const t = state.time % LOOP,
        run = ease(2, 2.5, t) * (1 - ease(4.9, 5.15, t)),
        breath = Math.sin(state.time * 1.7),
        still = 1 - run;
      state.speed = FAST * run;
      state.travel += state.speed * seconds;
      state.stride += seconds * 2 * Math.PI * 1.45 * run;
      state.turn = 2 * Math.PI * ease(6.3, 6.95, t);
      const brake = ease(4.9, 5.1, t) * (1 - ease(5.2, 5.8, t)),
        s = Math.sin(state.stride),
        c = Math.cos(state.stride);
      hips.position
        .copy(foot)
        .addScaledVector(up, -0.035 * run + 0.035 * run * Math.cos(state.stride * 2) - 0.03 * brake);
      set('Hips', 0, 7 * s * run);
      set('Spine', 13 * run - 10 * brake + 0.8 * breath * still, -8 * s * run);
      set('Spine2', 1.2 * breath * still, -7 * s * run);
      set('Head', -9 * run, 6 * s * run);
      for (const [side, k] of [
        ['Left', 1],
        ['Right', -1],
      ]) {
        set(`${side}UpLeg`, (-14 - 44 * s * k) * run - 14 * brake, 0, 0);
        set(`${side}Leg`, (26 + 62 * Math.max(0, c * k)) * run + 26 * brake);
        set(`${side}Foot`, (8 - 16 * c * k) * run - 12 * brake);
        set(`${side}Arm`, 44 * s * k * run + 1.5 * breath * still, 0, (-36 + 1.2 * breath * still) * k);
        set(`${side}ForeArm`, 24 * still - 48 * run);
      }
    },
  };
}
