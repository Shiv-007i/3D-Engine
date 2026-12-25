// A page for one thing. Five still pictures, and the page moves between them.
// YOUR OWN THING: put a .glb file into public/ and write its name here, for example 'my_vase.glb'. It is made 1 wide or high and set on the
//     ground, so every picture below still fits.
const MODEL = '';
import * as THREE from 'three';
import { createStage } from '../../runtime/stage.js';
import { createStudio } from '../../runtime/studio.js';
import { createCup } from '../../runtime/cup.js';

// eye, look, lens: the camera. side: where the words stand. turn: how far the thing has turned, always onward. ground, ink, name: the
//     colours of the page.
// apart, mend: only for the bowl; broken pieces, gold in the cracks
const SHOTS = {
  hero: {
    eye: [-0.16, 0.95, 3.6],
    look: [-0.16, 0.48, 0],
    lens: 27,
    turn: 0.2,
    apart: 0.42,
    mend: 0,
    ground: '#d8542a',
    ink: '#1a0f0c',
    name: '#c4471f',
    shade: 0.3,
  },
  pieces: {
    eye: [-0.12, 1.0, 3.5],
    look: [-0.12, 0.58, 0],
    lens: 32,
    side: 'left',
    turn: 1.5,
    apart: 0.62,
    mend: 0,
    ground: '#a9b8bd',
    ink: '#141b20',
    name: '#a9b8bd',
    shade: 0.12,
  },
  gold: {
    eye: [0.34, 0.7, 1.8],
    look: [0.24, 0.33, 0],
    lens: 30,
    side: 'right',
    turn: 2.1,
    apart: 0,
    mend: 1,
    ground: '#182327',
    ink: '#f3e3c2',
    name: '#182327',
    shade: 0.5,
  },
  inside: {
    eye: [0.0, 2.4, 1.05],
    look: [-0.05, 0.33, 0.0],
    lens: 30,
    side: 'left',
    turn: 3.6,
    apart: 0,
    mend: 1,
    ground: '#20356f',
    ink: '#eef0ea',
    name: '#20356f',
    shade: 0.42,
  },
  order: {
    eye: [0, 0.8, 3.2],
    look: [0, 0.34, 0],
    lens: 27,
    side: 'left',
    turn: 4.9,
    apart: 0,
    mend: 1,
    ground: '#d8542a',
    ink: '#1a0f0c',
    name: '#d8542a',
    shade: 0.34,
  },
};
const $ = (id) => document.getElementById(id),
  params = new URLSearchParams(location.search),
  page = document.documentElement,
  canvas = $('scene'),
  scene = new THREE.Scene(),
  stand = new THREE.Group();
let bowl = null,
  studio = null,
  seconds = 0;
scene.add(stand);

async function own(file) {
  const [{ GLTFLoader }, { MeshoptDecoder }] = await Promise.all([
    import('three/addons/loaders/GLTFLoader.js'),
    import('three/addons/libs/meshopt_decoder.module.js'),
  ]);
  const { scene: thing } = await new GLTFLoader()
    .setMeshoptDecoder(MeshoptDecoder)
    .loadAsync(import.meta.env.BASE_URL + file);
  for (const name of ['yard', 'trunk_simple']) thing.getObjectByName(name)?.removeFromParent(); // models of the 3D engine bring a patch of ground, and a plain trunk for far away
  const box = new THREE.Box3().setFromObject(thing),
    size = box.getSize(new THREE.Vector3()),
    middle = box.getCenter(new THREE.Vector3()),
    k = 1 / Math.max(size.x, size.y, size.z);
  thing.scale.multiplyScalar(k);
  thing.position.sub(new THREE.Vector3(middle.x, box.min.y, middle.z).multiplyScalar(k));
  thing.traverse((o) => {
    if (o.isMesh) o.castShadow = o.receiveShadow = true;
  });
  return thing;
}
function update(dt, now) {
  seconds += dt;
  for (const k of ['ground', 'ink', 'name']) page.style.setProperty(`--${k}`, `#${now[k].getHexString()}`);
  // the pieces meet first, then the gold runs into the cracks
  stand.rotation.y = now.turn;
  bowl?.set(
    {
      apart: now.apart,
      lacquer: THREE.MathUtils.smoothstep(now.mend, 0.45, 0.75),
      gold: THREE.MathUtils.smoothstep(now.mend, 0.6, 1),
    },
    seconds,
  );
  studio?.ground(now.shade);
}
const stage = createStage({ canvas, shots: SHOTS, update });
$('form').addEventListener('submit', (e) => {
  e.preventDefault();
  $('answer').textContent = 'Thank you. A real shop would now write to you.';
});

await Promise.all([
  MODEL ? own(MODEL).then((t) => stand.add(t)) : createCup().then((b) => stand.add((bowl = b).object)),
  document.fonts.ready.catch(() => {}),
]);
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
} catch {
  page.classList.add('flat');
}
if (renderer) {
  renderer.debug.checkShaderErrors = !import.meta.env.PROD; // asking the card for errors makes a phone wait
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  studio = createStudio(renderer, scene, { mood: 'soft', size: 1.5 });
  await stage.use(renderer).start(scene);
  // ?still=gold shows one picture and stops: for photographs and for the poster
  if (params.has('still')) {
    stage.still(Number.isNaN(+params.get('still')) ? params.get('still') : +params.get('still'), 0.5);
    page.classList.add('done');
  }
}
window.stage = stage;
