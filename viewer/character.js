// Shows a character: anime shading, moving cloth, and test poses that bend every joint the clothes must follow.
import * as THREE from 'three';
import { anime } from '../runtime/anime.js';
import { createCloth } from '../runtime/cloth.js';
import { createMoves } from '../runtime/moves.js';

// bone: turns in degrees round the world's axes, as seen by the character: x forward bend, y turn, z tilt
const POSES = {
  built: {},
  stand: { LeftArm: [0, 0, -34], RightArm: [0, 0, 34], LeftForeArm: [24, 0, -4], RightForeArm: [24, 0, 4] },
  run: { Spine: [14, 0, 0], LeftUpLeg: [-62, 0, 0], LeftLeg: [70, 0, 0], RightUpLeg: [34, 0, 0], RightLeg: [48, 0, 0], RightFoot: [30, 0, 0], LeftArm: [48, 0, -38], LeftForeArm: [-38, 0, 0], RightArm: [-46, 0, 38], RightForeArm: [-52, 0, 0], Head: [-10, 0, 0] },
  guard: { Hips: [0, -28, 0], Spine: [8, 0, 0], LeftUpLeg: [-48, 0, 14], LeftLeg: [46, 0, 0], RightUpLeg: [22, 0, -12], RightLeg: [26, 0, 0], LeftArm: [-30, 0, -26], LeftForeArm: [-30, 30, 0], RightArm: [-52, 0, 26], RightForeArm: [-26, -30, 0], Head: [0, 22, 0] },
};

export function showCharacter({ gltf, scene, sun, camera, controls, params }) {
  const root = gltf.scene, turntable = new THREE.Group(), bones = {};
  turntable.add(root);
  scene.add(turntable);
  anime(root, { sky: 0x9294b4, ground: 0x6f5340 });
  root.traverse((o) => { if (o.isBone) bones[o.name.replace(/^mixamorig:?/, '')] = o; });
  root.updateWorldMatrix(true, true);
  const cloth = createCloth(root), moves = params.has('move') ? createMoves(root) : null, turn = new THREE.Quaternion(), old = new THREE.Quaternion(), above = new THREE.Quaternion();
  for (const [name, [x, y, z]] of Object.entries((!moves && POSES[params.get('pose') ?? 'stand']) || {})) {
    const bone = bones[name];
    bone.getWorldQuaternion(old);
    bone.parent.getWorldQuaternion(above).invert();
    turn.setFromEuler(new THREE.Euler(...[x, y, z].map(THREE.MathUtils.degToRad)));
    bone.quaternion.copy(above.multiply(turn).multiply(old));
    bone.updateWorldMatrix(false, true);
  }
  const low = new THREE.Vector3(), feet = ['LeftFoot', 'RightFoot', 'LeftToeBase', 'RightToeBase'].map((n) => bones[n].getWorldPosition(low).y);
  root.position.y -= Math.min(...feet) - 0.045;
  const portrait = params.get('view') === 'portrait';
  turntable.rotation.y = THREE.MathUtils.degToRad(-(params.get('turn') ?? (portrait ? 24 : 20)));
    const facing = turntable.rotation.y, heading = new THREE.Vector3(Math.sin(facing), 0, Math.cos(facing));
  moves?.update(0);
  cloth.settle();
  camera.fov = portrait ? 24 : 30;
  camera.position.set(0, portrait ? 1.5 : 1.12, portrait ? 2.4 : 3.95);
  camera.updateProjectionMatrix();
  controls.target.set(0, portrait ? 1.42 : 0.95, 0);
  controls.minDistance = 0.8;
  sun.color.set(0xffe2bd);
  sun.intensity = 3;
  sun.position.set(-3.2, 5.2, 6);
  Object.assign(sun.shadow.camera, { left: -2.2, right: 2.2, top: 2.6, bottom: -2.2, far: 20 });
  sun.shadow.normalBias = 0.012;
  sun.shadow.camera.updateProjectionMatrix();
  const floor = new THREE.Mesh(new THREE.CircleGeometry(60, 48), new THREE.MeshStandardMaterial({ color: 0x86705a, roughness: 1, emissive: 0x86705a, emissiveIntensity: 0.3 }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);
  let last, gone = 0;
  // the whole stage travels with him, so that he stays in the picture while the cloth feels the speed
  const stage = [camera.position, controls.target, sun.position, sun.target.position, floor.position];
  scene.add(sun.target);
  const go = (seconds) => {
    if (moves) {
      moves.update(seconds);
      const way = moves.state.travel - gone;
      gone = moves.state.travel;
      for (const p of [turntable.position, ...stage]) p.addScaledVector(heading, way);
      turntable.rotation.y = facing + moves.state.turn;
    }
    cloth.update(seconds);
  };
  // ?at=4.2 shows the movement after that many seconds and stops there
  const at = params.get('at');
  for (let t = 0; t < (at ?? 0); t += 1 / 60) go(1 / 60);
  return { update(camera, seconds) { if (at === null) go(last === undefined ? 0 : Math.min(0.1, seconds - last)); last = seconds; if (params.has('spin')) turntable.rotation.y += 0.006; }, bones, cloth, root };
}
