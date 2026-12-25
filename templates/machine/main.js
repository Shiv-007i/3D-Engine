// A watch that comes apart while you scroll and goes together again. Seven still pictures, and the page moves between them.
import * as THREE from 'three';
import { createStage } from '../../runtime/stage.js';
import { createStudio } from '../../runtime/studio.js';
import { createWatch } from './watch.js';

// eye, look, lens: the camera. turn, nod, roll: how the watch is held. apart: 0 closed, 1 in pieces. train: only the wheels come back.
//     clear: those over the tick slide away. pace: the speed of time. bare: how much is shown as bare triangles
const SHOTS = {
  hero: {
    eye: [0, 0.12, 4.1],
    look: [0, 0.06, 0],
    lens: 28,
    turn: -0.5,
    nod: 0.14,
    roll: 0.05,
    apart: 0,
    train: 0,
    clear: 0,
    pace: 1,
    bare: 0,
    ground: '#12171d',
    ink: '#eef1f2',
    name: '#1d262f',
    shade: 0.5,
  },
  open: {
    eye: [-0.12, 0.1, 6.1],
    look: [-0.12, 0.02, 0],
    lens: 30,
    side: 'left',
    turn: -0.9,
    nod: 0.2,
    roll: 0.03,
    apart: 0.4,
    train: 0,
    clear: 0,
    pace: 1,
    bare: 0,
    ground: '#5b1720',
    ink: '#f6e6df',
    name: '#5b1720',
    shade: 0.2,
  },
  all: {
    eye: [0, 0.1, 6.7],
    look: [0, -0.12, 0],
    lens: 32,
    side: 'middle',
    turn: -1.22,
    nod: 0.16,
    roll: 0,
    apart: 1,
    train: 0,
    clear: 0,
    pace: 1,
    bare: 0,
    ground: '#cdd3d4',
    ink: '#12171d',
    name: '#cdd3d4',
    shade: 0,
  },
  train: {
    eye: [0.06, 0.02, 2.05],
    look: [0.06, 0, 0],
    lens: 30,
    side: 'right',
    turn: -0.3,
    nod: -0.42,
    roll: 0,
    apart: 1,
    train: 1,
    clear: 0,
    pace: 1,
    bare: 0,
    ground: '#0d3a38',
    ink: '#f0ead6',
    name: '#0d3a38',
    shade: 0,
  },
  beat: {
    eye: [-0.1, -0.235, 0.98],
    look: [-0.1, -0.165, 0],
    lens: 28,
    side: 'left',
    turn: 0.16,
    nod: -0.38,
    roll: 0,
    apart: 1,
    train: 1,
    clear: 1,
    pace: 0.07,
    bare: 0,
    ground: '#17264f',
    ink: '#eef0f6',
    name: '#17264f',
    shade: 0,
  },
  bare: {
    eye: [0.08, 0.05, 3.55],
    look: [0.08, 0, 0],
    lens: 28,
    side: 'right',
    turn: 0.25,
    nod: 0.1,
    roll: 0,
    apart: 0,
    train: 0,
    clear: 0,
    pace: 1,
    bare: 0.5,
    ground: '#07090c',
    ink: '#dfeaf2',
    name: '#07090c',
    shade: 0,
  },
  order: {
    eye: [0.12, 0.05, 4.7],
    look: [0.12, 0.02, 0],
    lens: 28,
    side: 'left',
    turn: 3.78,
    nod: 0.12,
    roll: -0.05,
    apart: 0,
    train: 0,
    clear: 0,
    pace: 1,
    bare: 0,
    ground: '#12171d',
    ink: '#eef1f2',
    name: '#12171d',
    shade: 0.5,
  },
};
const $ = (id) => document.getElementById(id),
  params = new URLSearchParams(location.search),
  page = document.documentElement,
  canvas = $('scene'),
  scene = new THREE.Scene(),
  hold = new THREE.Group(),
  air = new THREE.HemisphereLight(0xffffff, 0x222222, 0.6),
  spot = new THREE.Vector3();
let studio = null,
  watch = null,
  seconds = 0;
scene.add(hold, air);
const labels = [...document.querySelectorAll('[data-part]')];

function update(dt, now, camera) {
  seconds += dt;
  for (const k of ['ground', 'ink', 'name']) page.style.setProperty(`--${k}`, `#${now[k].getHexString()}`);
  air.groundColor.copy(now.ground);
  air.color.copy(now.ground).lerp(air.color.set(0xffffff), 0.5);
  // on a phone the open watch stands upright: there is more room above than beside
  const tall =
    THREE.MathUtils.clamp((1 - camera.aspect) / 0.4, 0, 1) *
    THREE.MathUtils.smoothstep(now.apart, 0.3, 1) *
    (1 - now.train);
  hold.rotation.set(
    now.nod + Math.sin(seconds * 0.5) * 0.012,
    now.turn + Math.sin(seconds * 0.37) * 0.02,
    now.roll,
    'ZXY',
  );
  hold.rotation.z += tall * 1.25;
  hold.position.y = 0.02;
  // the triangles are shown only while the watch is closed
  now.bare = THREE.MathUtils.smoothstep(now.bare, 0.32, 0.5) * 0.5;
  watch.set(now, dt);
  studio?.ground(now.shade);
  hold.updateMatrixWorld(true);
  // names of parts: they hang on the part itself, wherever it flies
  const seen = Math.abs(now.at - 2) < 0.1;
  for (const l of labels) {
    if (seen) {
      spot.copy(watch.where(l.dataset.part)).project(camera);
      l.style.transform = `translate3d(${((spot.x * 0.5 + 0.5) * page.clientWidth).toFixed(1)}px,${((0.5 - spot.y * 0.5) * innerHeight).toFixed(1)}px,0)`;
    }
    l.classList.toggle('seen', seen);
  }
}
const stage = createStage({ canvas, shots: SHOTS, update, lean: 0.07 });
$('form').addEventListener('submit', (e) => {
  e.preventDefault();
  $('answer').textContent = 'Thank you. A real shop would now write to you.';
});

[watch] = await Promise.all([
  createWatch(params.has('still') ? { now: () => 10 * 3600 + 9 * 60 + 36.4 } : {}),
  document.fonts.ready.catch(() => {}),
]);
hold.add(watch.object);
for (const e of document.querySelectorAll('[data-count]')) e.textContent = watch.count;
for (const e of document.querySelectorAll('[data-triangles]')) e.textContent = watch.triangles.toLocaleString('en');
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
  renderer.localClippingEnabled = true;
  studio = createStudio(renderer, scene, { mood: 'jewel', size: 1.5, map: 2048, sharp: 512 });
  for (const o of [studio.floor, studio.spot]) o.position.y -= 0.86;
  studio.key.shadow.normalBias = 0.002;
  studio.key.shadow.radius = 3;
  await stage.use(renderer).start(scene);
  // ?still=open shows one picture and stops: for photographs and for the poster
  if (params.has('still')) {
    stage.still(Number.isNaN(+params.get('still')) ? params.get('still') : +params.get('still'), 0.4);
    page.classList.add('done');
  }
}
Object.assign(window, { stage, watch });
