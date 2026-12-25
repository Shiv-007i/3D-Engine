import * as THREE from 'three';
import { createCup } from 'agent-3d/cup';
import { createDrift } from 'agent-3d/drift';
import { createStudio } from 'agent-3d/studio';

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.shadowMap.enabled = true;
document.body.append(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color('#2b2f38');
const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
camera.position.set(0, 1.5, 3.2);
camera.lookAt(0, 0.45, 0);

createStudio(renderer, scene, { mood: 'soft', size: 1 }); // light, and a shadow to stand on
const cup = await createCup({ glaze: 'tenmoku' }); // 1 wide, stands on 0
cup.set({ apart: 0, crack: 1, lacquer: 1, gold: 1 }, 0); // once broken, mended with gold
scene.add(cup.object);

const steam = createDrift({ kind: 'steam', most: 40, size: 0.35 });
scene.add(steam.object);

function fit() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
addEventListener('resize', fit);
fit();

let last = 0;
let nextPuff = 0;
renderer.setAnimationLoop((now) => {
  const seconds = Math.min(0.05, (now - last) / 1000);
  last = now;
  // a puff every now and then: one in each picture would be a solid cloud
  if (now > nextPuff) {
    nextPuff = now + 160;
    steam.blow([(Math.random() - 0.5) * 0.3, 0.5, 0], [0, 0.12, 0]);
  }
  steam.update(seconds);
  cup.object.rotation.y += seconds * 0.2;
  renderer.render(scene, camera);
});
