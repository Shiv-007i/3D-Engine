// A film of 16 seconds made by the engine: a tea bowl, a blow, lacquer, gold. Play: node cli.mjs film-show, or open it with vite. Video: node cli.mjs film <address> kintsugi.mp4
import * as THREE from 'three';
import { createCup } from '../../runtime/cup.js';
import { createStudio } from '../../runtime/studio.js';
import { createFilm, createTimeline, track, mix, cue, EASE } from '../../runtime/timeline.js';
import { warm } from '../../runtime/warm.js';

const canvas = document.querySelector('canvas'),
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
const scene = new THREE.Scene(),
  camera = new THREE.PerspectiveCamera(30, 16 / 9, 0.02, 60),
  studio = createStudio(renderer, scene, { mood: 'soft', size: 1.4, shadow: 0.5, sharp: 512 });
const cup = await createCup({ form: 'chawan', glaze: 'tenmoku', seed: 11, pieces: 12 });
scene.add(cup.object);
const size = () => {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
};
size();
addEventListener('resize', size);

// words come out of a line, one after the other, and leave the same way
const words = [];
function say(at, until, lines, centre = false) {
  const d = document.createElement('div');
  d.className = `w${centre ? ' c' : ''}`;
  d.innerHTML = lines.map((l) => `<span><i>${l}</i></span>`).join('');
  document.body.append(d);
  words.push({ at, until, i: [...d.querySelectorAll('i')] });
}
say(1.75, 3.35, ['A bowl', 'is dropped.']);
say(7.5, 9.5, ['Lacquer', 'joins it.']);
say(10.3, 12.4, ['Gold', 'remembers.']);
say(13.6, 99, ['Every break can be kept.'], true);

// one table for the whole story: second, value, how it gets there
const apart = track([
    [0, 0],
    [3.55, 0],
    [4.25, 1, 'enter'],
    [5.4, 0.94, 'even'],
    [7.2, 0, 'glide'],
  ]),
  crack = track([
    [0, 0],
    [3.5, 0],
    [3.56, 1, 'even'],
  ]),
  lacquer = track([
    [0, 0],
    [7.3, 0],
    [9.6, 1, 'glide'],
  ]),
  gold = track([
    [0, 0],
    [9.7, 0],
    [12.7, 1, 'glide'],
  ]);
const turn = track([
    [0, -0.5],
    [3.5, -0.2, 'even'],
    [7.2, 0.35, 'glide'],
    [9.7, 0.75, 'even'],
    [13, 1.75, 'glide'],
    [16.5, 2.1, 'enter'],
  ]),
  paper = track([
    [0, '#8d8577'],
    [3.5, '#6f675c', 'even'],
    [3.6, '#2b2320', 'even'],
    [7.3, '#3a1f1a', 'glide'],
    [10, '#101722', 'glide'],
    [13.2, '#9c8f79', 'glide'],
    [16.5, '#b1a48c', 'even'],
  ]),
  lamp = track([
    [0, 1],
    [9.6, 1],
    [10.4, 0.35, 'glide'],
    [13, 0.5, 'even'],
    [14, 1.1, 'glide'],
  ]);
const strip = new THREE.SpotLight(0xffe7c0, 0, 9, 0.5, 0.7, 1.6);
scene.add(strip, strip.target);
strip.target.position.set(0, 0.32, 0);
const key = studio.key.intensity,
  wall = new THREE.Mesh(
    new THREE.SphereGeometry(22, 32, 20),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: { uC: { value: new THREE.Color() } },
      vertexShader:
        'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:
        'varying vec3 v;uniform vec3 uC;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}void main(){float l=.55+.6*(1.-smoothstep(.0,1.3,length(v.xy-vec2(-.25,.12))));gl_FragColor=vec4(uC*l+(h(gl_FragCoord.xy)-.5)/255.,1.);\n#include <colorspace_fragment>\n}',
    }),
  );
wall.renderOrder = -9;
scene.add(wall);

// side: how far the picture is pushed aside so that the words have their own ground, part of the width
const film = createFilm({
  camera,
  sway: 0.006,
  shots: [
    {
      for: 1.7,
      side: 0.14,
      eye: [
        [0.75, 0.5, 1.05],
        [0.35, 0.62, 1.15],
      ],
      look: [
        [0.1, 0.4, 0],
        [0.02, 0.4, 0],
      ],
      lens: 22,
      ease: 'even',
    }, // very near, over the rim into the blue: what is it?
    {
      for: 1.85,
      side: 0.17,
      eye: [
        [0.2, 0.85, 3.1],
        [0.1, 0.72, 2.7],
      ],
      look: [
        [0, 0.3, 0],
        [0, 0.32, 0],
      ],
      lens: 26,
      ease: 'even',
    }, // the whole bowl, calm
    {
      for: 2.05,
      side: 0,
      eye: [
        [0.1, 0.5, 1.9],
        [0.45, 0.72, 2.9],
      ],
      look: [
        [0, 0.38, 0],
        [0, 0.44, 0],
      ],
      lens: [40, 40],
      ease: 'enter',
      sway: 3,
    }, // the blow: wide lens, near
    {
      for: 1.8,
      side: 0,
      eye: [
        [-1.3, 1.45, 2.0],
        [-0.7, 0.95, 2.2],
      ],
      look: [
        [0, 0.36, 0],
        [0, 0.3, 0],
      ],
      lens: 32,
    }, // the pieces find each other
    {
      for: 2.4,
      side: 0.2,
      eye: [
        [-0.72, 0.5, 1.5],
        [-0.4, 0.55, 1.45],
      ],
      look: [
        [0, 0.26, 0],
        [0.02, 0.28, 0],
      ],
      lens: 26,
      ease: 'even',
    }, // lacquer runs
    {
      for: 3.1,
      side: 0.2,
      eye: [
        [0.75, 0.5, 1.35],
        [0.3, 0.52, 1.2],
        [-0.2, 0.6, 1.3],
      ],
      look: [
        [0.04, 0.28, 0],
        [0, 0.3, 0],
      ],
      lens: [25, 27],
    }, // gold, the climax: near and in motion
    {
      for: 3.6,
      side: 0,
      eye: [
        [0, 0.7, 2.2],
        [0, 0.95, 3.5],
      ],
      look: [
        [0, 0.24, 0],
        [0, 0.12, 0],
      ],
      lens: 26,
      ease: 'enter',
    },
  ], // drawn back, light, whole again
  update(t, i, k, shot) {
    camera.setViewOffset(innerWidth, innerHeight, -shot.side * innerWidth, 0, innerWidth, innerHeight);
    cup.set({ apart: apart(t), crack: crack(t), lacquer: lacquer(t), gold: gold(t) }, t);
    cup.object.rotation.y = turn(t);
    wall.material.uniforms.uC.value.copy(paper(t));
    studio.key.intensity = key * lamp(t);
    const pass = Math.min(1, Math.max(0, (t - 9.7) / 3.2));
    strip.intensity = 60 * Math.sin(pass * Math.PI) ** 0.6;
    strip.position.set(mix(-2.4, 2.2, pass), 1.5, 1.9);
    for (const w of words)
      w.i.forEach((el, i) => {
        const k =
          t < w.until
            ? EASE.enter(cue(i, w.i.length, Math.min(1, Math.max(0, (t - w.at) / 1.05)), 0.75))
            : 1 + EASE.leave(cue(i, w.i.length, Math.min(1, (t - w.until) / 0.45), 0.8));
        el.style.transform = `translateY(${120 * (1 - k)}%)`;
      });
  },
  draw() {
    renderer.render(scene, camera);
  },
});
await warm(renderer, scene, camera);
film.seek(0);
window.ready = true;
if (!navigator.webdriver && !new URLSearchParams(location.search).has('still')) film.play();
