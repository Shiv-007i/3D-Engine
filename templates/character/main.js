// A product page with one figure. The whole film is the table below: six still pictures, and the page moves between them.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { anime } from '../../runtime/anime.js';
import { createCloth } from '../../runtime/cloth.js';
import { WARDROBE } from '../../runtime/fabric.js';
import { createMotion } from '../../runtime/motion.js';
import { createStage } from '../../runtime/stage.js';
import { createStudio } from '../../runtime/studio.js';

// turn: how far he has turned, always onward and never back. ground, ink, name: the colours of the page. sky, earth: the light he gets from
//     them. two: 1 shows both figures
const SHOTS = {
  hero: {
    eye: [0, 0.95, 4.9],
    look: [0, 0.94, 0],
    lens: 28,
    turn: -0.35,
    ground: '#231d2b',
    ink: '#f4e6d2',
    name: '#4a3046',
    sky: '#7f74a8',
    earth: '#5a3a44',
    two: 0,
  },
  cloth: {
    eye: [0.05, 1.4, 1.45],
    look: [0.02, 1.3, 0],
    lens: 34,
    side: 'left',
    turn: 0.35,
    ground: '#8f2222',
    ink: '#ffe9d3',
    name: '#7c1c1f',
    sky: '#b98a96',
    earth: '#7a2f2c',
    two: 0,
  },
  armour: {
    eye: [0.15, 1.4, 1.35],
    look: [0.22, 1.27, 0],
    lens: 32,
    side: 'right',
    turn: 1.0,
    ground: '#17403f',
    ink: '#efe5cb',
    name: '#1d4d4a',
    sky: '#86a8a6',
    earth: '#3c4a38',
    two: 0,
  },
  crest: {
    eye: [0, 1.2, 3.35],
    look: [0, 1.08, 0],
    lens: 32,
    side: 'left',
    turn: 3.2,
    ground: '#20284f',
    ink: '#efe6da',
    name: '#28325e',
    sky: '#8791c6',
    earth: '#3b3350',
    two: 0,
  },
  pair: {
    eye: [0.16, 1.1, 6.9],
    look: [0.16, 0.86, 0],
    lens: 28,
    side: 'right',
    turn: 5.85,
    ground: '#c9a56b',
    ink: '#22181a',
    name: '#c19c60',
    sky: '#dcc6a4',
    earth: '#8a6338',
    two: 1,
  },
  order: {
    eye: [0, 1.0, 4.6],
    look: [0, 0.95, 0],
    lens: 28,
    side: 'left',
    turn: 6.65,
    ground: '#231d2b',
    ink: '#f4e6d2',
    name: '#2b2233',
    sky: '#7f74a8',
    earth: '#5a3a44',
    two: 0,
  },
};
const $ = (id) => document.getElementById(id),
  params = new URLSearchParams(location.search),
  page = document.documentElement,
  canvas = $('scene');
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder),
  scene = new THREE.Scene(),
  men = {};
let road = 'crimson',
  both = 0;

async function figure(road_, id) {
  const { scene: model } = await loader.loadAsync(`${import.meta.env.BASE_URL}${id}/${id}.glb`),
    stand = new THREE.Group().add(model),
    cloth = createCloth(model),
    motion = createMotion(model),
    light = anime(model, { fabric: WARDROBE, line: 0.0024 });
  motion.yaw = SHOTS.hero.turn;
  motion.update(1 / 60, 0, () => 0);
  await cloth.settleGently(); // hung while the poster still shows: no freeze
  stand.visible = false;
  scene.add(stand);
  return (men[road_] = { stand, cloth, motion, light, x: 0, seen: false });
}

function update(dt, now) {
  page.style.setProperty('--ground', `#${now.ground.getHexString()}`);
  page.style.setProperty('--ink', `#${now.ink.getHexString()}`);
  page.style.setProperty('--name', `#${now.name.getHexString()}`);
  both += (now.two - both) * (1 - Math.exp(-dt * 6));
  if (now.two > 0.02 && !men.azure) men.azure = figure('azure', 'azure_samurai').catch(() => null);
  seconds += dt;
  for (const [name, m] of Object.entries(men)) {
    if (!m.stand) continue;
    const chosen = name === road,
      side = name === 'crimson' ? -1 : 1,
      to = side * 0.56 * now.two;
    m.stand.visible = chosen || now.two > 0.35;
    m.x += (to - m.x) * (1 - Math.exp(-dt * 6));
    if (!m.stand.visible) {
      m.seen = false;
      continue;
    }
    // he stands and breathes; the turn of the page reaches his cloak
    m.motion.speed = 0;
    m.motion.yaw = now.turn;
    m.motion.position.set(m.x, 0, 0);
    m.motion.update(dt, seconds, () => 0);
    if (m.seen) m.cloth.update(dt);
    else {
      m.cloth.carry();
      m.seen = true;
    }
    m.light.uSky.value.copy(now.sky);
    m.light.uGround.value.copy(now.earth);
  }
}
let seconds = 0;
const stage = createStage({ canvas, shots: SHOTS, update });

for (const input of document.querySelectorAll('[name=road]'))
  input.addEventListener('change', async () => {
    road = input.value;
    $('chosen').textContent = input.value === 'azure' ? 'Azure' : 'Crimson';
    if (!men[road]) await figure(road, 'azure_samurai');
  });
$('form').addEventListener('submit', (e) => {
  e.preventDefault();
  $('answer').textContent = `Thank you. A real shop would now write to you about the ${road} one.`;
});

await Promise.all([figure('crimson', 'crimson_ronin'), document.fonts.ready.catch(() => {})]);
let renderer;
try {
  renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    preserveDrawingBuffer: params.has('shot'),
  });
} catch {
  page.classList.add('flat');
}
if (renderer) {
  renderer.debug.checkShaderErrors = !import.meta.env.PROD; // asking the card for errors makes a phone wait
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  const studio = createStudio(renderer, scene, { mood: 'dusk', size: 1.9, shadow: 0.32 });
  studio.key.intensity = 3;
  studio.key.position.set(-2.6, 4.4, 4.6);
  await stage.use(renderer).start(scene);
  // ?still=cloth shows one picture and stops: for tests and for the poster
  if (params.has('still')) {
    if (params.get('still') === 'pair') await figure('azure', 'azure_samurai');
    stage.still(Number.isNaN(+params.get('still')) ? params.get('still') : +params.get('still'), 2.5);
    page.classList.add('done');
  }
}
window.stage = stage;
