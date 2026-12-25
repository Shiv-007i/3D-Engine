// An open anime face with eyes, brows, talking mouth and hair, for any character of the pipeline.
//   const face = createFace({ hair: 'bun', colour: '#1b1718' }); headBone.add(face.group) or face.follow(headBone) each frame; face.show({
//       smile: .3, blinkLeft: 1, blinkRight: 1, jawOpen: .5 });
// It comes from Humanoit (MIT). Heavy: 120,000 triangles with hair, so one or two faces at a time, not a village.
import * as THREE from 'three';
import { animeHair, createAnimeRig } from './vendor/anime-face.js';

export function createFace({ hair = 'bun', colour = '#1b1718', skin = '#f1c5a5', size = 0.25 } = {}) {
  // the hair asks for four places on a head: a small made-up one is enough
  const anchor = new Float32Array(48000);
  for (const [k, x, y] of [
    [9958, 0.065, 0],
    [15954, -0.065, 0],
    [2949, 0, 0.06],
    [2970, 0, -0.06],
  ])
    anchor.set([x, 1.61 + y, 0.01], 3 * k);
  const G = () => new THREE.Group(),
    source = { anchor },
    portrait = { group: G(), hair: G(), creatorHair: G() },
    studio = { root: G() };
  studio.root.visible = false;
  portrait.group.add(portrait.hair, studio.root);
  portrait.hair.add(portrait.creatorHair);
  const rig = createAnimeRig();
  rig.group.scale.setScalar(0.24);
  rig.group.position.set(0, 1.42, 0.02);
  rig.group.updateMatrix();
  rig.restMatrix = rig.group.matrix.clone();
  if (hair)
    animeHair(source, portrait, studio, rig).update(
      { restPositions: anchor, head: source },
      { mode: 'studio', skin: new THREE.Color(skin), hairColor: new THREE.Color(colour), hair },
    );
  const inner = G(),
    group = G();
  inner.add(portrait.group, rig.group);
  group.add(inner);
  group.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(rig.group),
    scale = size / (box.max.y - box.min.y);
  inner.position.set(0, -box.min.y * scale, (-(box.min.z + box.max.z) / 2) * scale);
  inner.scale.setScalar(scale); // the chin lies in the middle of the group
  const turn = new THREE.Quaternion(),
    at = new THREE.Vector3();
  let rest = null,
    blink = 2,
    now = {};
  return {
    group,
    show(channels) {
      now = channels;
      rig.update(channels);
    },
    // goes along with a head bone. chin: where the chin is, seen from the bone when he was built, in metres. Call it once before he moves
    follow(bone, chin = [0, 0.012, 0.02]) {
      bone.getWorldQuaternion(turn);
      rest ??= turn.clone().invert();
      turn.multiply(rest);
      group.position.copy(at.set(...chin).applyQuaternion(turn)).add(at.setFromMatrixPosition(bone.matrixWorld));
      group.quaternion.copy(turn);
    },
    // blinks by itself
    update(dt) {
      blink -= dt;
      const shut = blink < 0.14 ? Math.sin((Math.max(0, blink) / 0.14) * Math.PI) : 0;
      if (blink < 0) blink = 1.8 + Math.random() * 3;
      if (shut || this.shut)
        rig.update({
          ...now,
          blinkLeft: Math.max(shut, now.blinkLeft ?? 0),
          blinkRight: Math.max(shut, now.blinkRight ?? 0),
        });
      this.shut = shut > 0;
    },
  };
}
