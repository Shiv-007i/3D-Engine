// A stall where everything must go. Five places along one street; the page walks from one to the next, and at each the visitor may throw, lift and break.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createPlay } from '../../runtime/play.js';
import { createStage } from '../../runtime/stage.js';
import { createThings } from './things.js';
import { createStall } from './stall.js';
import { createFx } from './fx.js';

const FAR = 16,
  at = (n, x, y, z) => [n * FAR + x, y, z]; // the places lie 16 m apart
const SHOTS = {
  hero: {
    eye: at(0, -0.6, 2.75, 10.25),
    look: at(0, -0.6, 1.45, 0),
    lens: 30,
    ground: '#2b2359',
    ink: '#fff2d8',
    place: 0,
    coat: 0,
    lift: 0,
  },
  paint: {
    eye: at(1, 0.38, 2.15, 8.85),
    look: at(1, 0.38, 1.2, 0),
    lens: 30,
    ground: '#8c3f2c',
    ink: '#fff2d8',
    place: 1,
    coat: 1,
    lift: 0,
  },
  puppet: {
    eye: at(2, -0.15, 2.15, 8.85),
    look: at(2, -0.15, 1.3, 0),
    lens: 30,
    ground: '#1d2f63',
    ink: '#fff2d8',
    place: 2,
    coat: 0,
    lift: 0,
  },
  float: {
    eye: at(3, 0.62, 2.15, 11.05),
    look: at(3, 0.62, 1.95, 0),
    lens: 30,
    ground: '#4b2c7d',
    ink: '#fff2d8',
    place: 3,
    coat: 0,
    lift: 1,
  },
  order: {
    eye: at(4, -0.3, 2.45, 10.65),
    look: at(4, -0.3, 1.6, 0),
    lens: 30,
    ground: '#7c1f42',
    ink: '#fff2d8',
    place: 4,
    coat: 0,
    lift: 0,
  },
};
const $ = (id) => document.getElementById(id),
  params = new URLSearchParams(location.search),
  page = document.documentElement,
  canvas = $('scene'),
  scene = new THREE.Scene(),
  kit = createThings(),
  small = matchMedia('(max-aspect-ratio: 1/1)').matches;
// one thing is built and painted, then the browser gets its turn: all at once would freeze a phone
for (const [name, n] of [
  ['crate', 3],
  ['barrel', 1],
  ['pot', 3],
  ['melon', 1],
  ['puppet', 3],
  ['iron', 1],
])
  for (let i = 0; i < n; i++) {
    kit[name](i);
    await new Promise((go) => setTimeout(go));
  }
// every stall: its middle, half its width, and the part of the screen (-1 to 1) that the words leave free
const STALLS = [
  { mid: 0.7, half: small ? 2.4 : 2.95, free: [-0.4, 0.96] },
  { mid: 0, half: 1.9, free: [-0.97, 0.08] },
  { mid: 0, half: 2.3, free: [-0.1, 0.97] },
  { mid: 0, half: 2.5, free: [-0.97, 0.08] },
  { mid: 0, half: small ? 2.5 : 2.9, free: [-0.1, 0.97] },
];
// on a tall screen the words stand below the goods: the stall ends where they begin
const says = [...document.querySelectorAll('[data-shot] .say')],
  floorOf = (n) => (n ? Math.max(-0.12, Math.min(0.38, 1 - 2 * (0.945 - says[n].offsetHeight / innerHeight))) : -0.12);
// the camera stands where the whole stall, roof and sign, fills the free part
function frame(n, camera) {
  const tall = camera.aspect < 1,
    { mid, half, free } = STALLS[n],
    [l, r] = tall ? [-0.98, 0.98] : free,
    [b, t] = tall ? [floorOf(n), 0.77] : [-0.76, 0.76],
    k = Math.tan((camera.fov * Math.PI) / 360),
    d = Math.max((2 * half + 0.5) / ((r - l) * k * camera.aspect), 4.3 / ((t - b) * k)),
    x = n * FAR + mid - ((l + r) / 2) * d * k * camera.aspect,
    y = 2.05 - ((b + t) / 2) * d * k;
  return [new THREE.Vector3(x, y + d * 0.09, d), new THREE.Vector3(x, y, 0)];
}

// breaking: each place counts what is gone of it; the last one brings the party
const fx = createFx(scene),
  calm = matchMedia('(prefers-reduced-motion: reduce)'),
  total = [0, 0, 0, 0, 0],
  gone = [0, 0, 0, 0, 0],
  TINT = { crate: '#e0a55c', barrel: '#c98a48', pot: '#7fb2ff', melon: '#ff4f5e' };
let broken = 0,
  shake = 0,
  slow = 0,
  rested = 0,
  place = 0,
  ending = 0;
const play = createPlay(scene, {
    most: small ? 70 : 150,
    onBreak(thing, p) {
      const n = Math.max(0, Math.min(4, Math.round(p.x / FAR)));
      broken++;
      gone[n]++;
      fx.hit(p, TINT[thing.kind.name.replace(/\d/, '')]);
      if (!calm.matches) {
        shake = Math.min(1, shake + 0.45);
        if (rested <= 0) {
          slow = 0.5;
          rested = 2.5;
        }
      }
      tell();
      if (n === place)
        $('gone').animate(
          [
            { scale: 2.1, rotate: '-12deg' },
            { scale: 1, rotate: '0deg' },
          ],
          { duration: calm.matches ? 1 : 420, easing: 'cubic-bezier(.34,1.8,.64,1)' },
        );
      if (gone[n] === total[n]) party(n);
    },
  }),
  cloud = play.zone({ from: 3 * FAR - 7, to: 3 * FAR + 7, high: 1.95, spread: 0.95 });
function tell() {
  for (const e of document.querySelectorAll('[data-broken]')) e.textContent = broken;
  $('gone').textContent = gone[place];
  $('all').textContent = `/ ${total[place]}`;
  document.querySelector('.count').hidden = !total[place];
  $('left').style.scale = `${total[place] ? gone[place] / total[place] : 0} 1`;
}
function party(n) {
  fx.party(n * FAR);
  if (!calm.matches) {
    slow = 1.6;
    shake = 1;
  }
  $('soldout').classList.add('on');
  clearTimeout(ending);
  ending = setTimeout(() => $('soldout').classList.remove('on'), 6000);
}

// what stands where. Everything sleeps until it is touched, so a full street costs nothing
const top = (k) => k.size[1] / 2,
  in_ = small ? 0.55 : 0,
  crates = [kit.crate(0), kit.crate(1), kit.crate(2)];
function fill() {
  play.clear();
  broken = 0;
  total.fill(0);
  gone.fill(0);
  $('soldout').classList.remove('on');
  const put = (k, n, x, y, z = 0, turn = 0) => {
      total[n]++;
      return play.add(k, { at: at(n, x, y + top(k), z), turn, asleep: true });
    },
    w = 0.72;
  for (let y = 0; y < 3; y++)
    for (let x = 0; x < 4 - y; x++) put(crates[(x + y * 2) % 3], 0, 0.7 + (x - (3 - y) / 2) * w, y * 0.7, -0.2);
  put(kit.barrel(), 0, -1.75 + in_, 0, 0.1, 0.4);
  put(kit.barrel(), 0, 3.1 - in_, 0, 0, 1);
  put(kit.pot(0), 0, -1.75 + in_, 0.92, 0.1, 1);
  put(kit.melon(), 0, -1.35 + in_, 0, 0.8, 2);
  put(kit.pot(1), 0, 2.75 - in_, 0, 0.85, 0.6);
  put(kit.melon(), 0, 0.15, 0, 1, 3);
  put(kit.pot(1), 0, 0.34, 2.1, -0.2);
  put(kit.melon(), 0, 1.06, 2.1, -0.2, 0.7);
  put(kit.pot(2), 0, 3.1 - in_, 0.92, 0, 2);
  put(kit.melon(), 0, -0.7, 0, 0.95, 0.4);
  put(kit.pot(0), 0, 2.15, 0, 1.05, 2.4);
  for (const [i, x] of [-1.35, 0, 1.35].entries())
    play.add(kit.puppet(i), { at: at(2, x, 0, 0.55), turn: -0.12 * (i - 1), asleep: true });
  for (const x of [-1.6, -0.88, 0.88, 1.6]) put(crates[1], 2, x, 0, -0.9);
  for (const x of [-1.24, 1.24]) put(kit.barrel(), 2, x, 0.7, -0.9);
  put(kit.pot(1), 2, 0, 0, -0.9);
  for (let i = 0; i < 14; i++)
    put(
      [kit.melon(), kit.pot(i % 3), crates[i % 3], kit.melon(), kit.barrel()][i % 5],
      3,
      ((i % 5) - 2) * 0.95,
      0.02,
      Math.floor(i / 5) * 0.95 - 0.95,
      i,
    );
  for (let y = 0; y < 4; y++)
    for (let x = 0; x < 4; x++)
      put((x + y) % 4 === 3 && y === 3 ? kit.pot(y % 3) : crates[(x * 2 + y) % 3], 4, (x - 1.5) * w, y * 0.7, -0.3);
  const side = small ? 1.85 : 2.2;
  put(kit.barrel(), 4, side, 0, 0.2);
  put(kit.melon(), 4, side, 0.92, 0.2);
  put(kit.barrel(), 4, -side, 0, 0.2);
  put(kit.pot(2), 4, -side, 0.92, 0.2);
  tell();
}
fill();
for (const e of document.querySelectorAll('.again')) e.addEventListener('click', fill);
await document.fonts.load('700 90px Pixelify').catch(() => {});
const stall = createStall(scene, FAR, STALLS);
// before the last wall lies what is left of a long day
{
  const heap = new Map(),
    goods = [
      kit.crate(0),
      kit.pot(0),
      kit.melon(),
      kit.crate(1),
      kit.pot(1),
      kit.barrel(),
      kit.melon(),
      kit.pot(2),
      kit.crate(2),
    ],
    q = new THREE.Quaternion(),
    e = new THREE.Euler(),
    M = new THREE.Matrix4(),
    one = new THREE.Vector3(1, 1, 1);
  for (let i = 0; i < 90; i++) {
    const k = goods[i % goods.length],
      part = k.parts[(i * 5) % k.parts.length],
      x = Math.sin(i * 12.9) * STALLS[4].half * 0.95,
      z = 0.45 + (Math.sin(i * 7.3) + 1) * 0.55;
    q.setFromEuler(e.set((Math.PI / 2) * (i % 2) + Math.sin(i) * 0.2, i * 2.4, Math.sin(i * 3) * 0.25));
    const g = part.geometry
      .clone()
      .applyMatrix4(M.compose(new THREE.Vector3(4 * FAR + x, Math.min(...part.size) / 2 + (i % 3) * 0.05, z), q, one));
    heap.set(k.material, [...(heap.get(k.material) ?? []), g]);
  }
  for (const [material, list] of heap) {
    const m = new THREE.Mesh(mergeGeometries(list), material);
    m.castShadow = m.receiveShadow = true;
    scene.add(m);
  }
}

// the place of the painter: a line walks up and down; below it lies the paint, above it the plain shape
const coat = { value: 1 },
  turning = [kit.pot(0), kit.puppet(0), kit.barrel()].map((k, i) => {
    const m = k.material.clone();
    m.onBeforeCompile = (s) => {
      s.uniforms.uCoat = coat;
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nvarying float vHigh;')
        .replace('#include <project_vertex>', '#include <project_vertex>\nvHigh=(modelMatrix*vec4(transformed,1.)).y;');
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying float vHigh;uniform float uCoat;')
        .replace(
          '#include <map_fragment>',
          '#include <map_fragment>\nif(vHigh>uCoat)diffuseColor.rgb=vec3(.86,.83,.78);if(abs(vHigh-uCoat)<.022)diffuseColor.rgb=vec3(1.,.72,.1);',
        );
    };
    const o = new THREE.Mesh(k.whole, m);
    o.position.set(FAR + (i - 1) * 1.15, (i === 1 ? 0 : top(k)) + 0.001, i === 1 ? 0.25 : -0.1);
    o.castShadow = o.receiveShadow = true;
    scene.add(o);
    return o;
  });
const line = new THREE.Mesh(new THREE.PlaneGeometry(3.5, 0.03), new THREE.MeshBasicMaterial({ color: '#ffc62e' }));
line.position.x = FAR;
scene.add(line);
const sheet = kit.puppet(0).sheet;
$('sheet').width = sheet.width;
$('sheet').height = sheet.height;
$('sheet')
  .getContext('2d')
  .putImageData(new ImageData(new Uint8ClampedArray(sheet.data), sheet.width, sheet.height), 0, 0);

// evening: a low warm sun, and from behind a pink and a blue light that draw the edges
const lamp = new THREE.PointLight(0xffa640, 14, 9),
  sun = new THREE.DirectionalLight(0xffc88a, 3.1),
  sky = new THREE.HemisphereLight(0xffe0c0, 0x6a4a7a, 1.7),
  pink = new THREE.DirectionalLight(0xff4f9a, 3),
  blue = new THREE.DirectionalLight(0x3fd0ff, 2.6),
  floor = new THREE.Mesh(
    new THREE.PlaneGeometry(400, 60).rotateX(-Math.PI / 2),
    new THREE.ShadowMaterial({ opacity: 0.34 }),
  );
pink.position.set(-6, 3, -4);
blue.position.set(6, 2, -3);
floor.position.set(100, 0.002, 0);
floor.receiveShadow = true;
sun.castShadow = true;
sun.shadow.mapSize.setScalar(small ? 1024 : 2048);
sun.shadow.normalBias = 0.02;
sun.shadow.radius = 5;
Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -5, near: 1, far: 24 });
scene.add(lamp, sun, sun.target, pink, blue, sky, floor);

// the hand: a short click throws the iron ball, a pull lifts and throws whatever lies there
const ray = new THREE.Raycaster(),
  spot = new THREE.Vector2(),
  plane = new THREE.Plane(),
  goal = new THREE.Vector3(),
  front = new THREE.Vector3();
let lens = null,
  hold = null,
  press = null,
  seconds = 0,
  dirty = false;
const aim = (e) => {
    spot.set((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2);
    if (lens) ray.setFromCamera(spot, lens);
  },
  mine = (e) => !e.target.closest('a,button,input,label,canvas#sheet');
addEventListener('pointerdown', (e) => {
  if (!lens || e.button || !mine(e)) return;
  aim(e);
  press = { x: e.clientX, y: e.clientY, t: performance.now() };
  if (e.pointerType === 'mouse') {
    hold = play.grab(ray);
    if (hold) {
      plane.setFromNormalAndCoplanarPoint(lens.getWorldDirection(front).setY(0).normalize(), hold.point);
      page.classList.add('holds');
      e.preventDefault();
    }
  }
});
addEventListener('pointermove', (e) => {
  aim(e);
  if (hold) {
    if (ray.ray.intersectPlane(plane, goal)) {
      goal.y = Math.max(0.15, goal.y);
      hold.to(goal);
    }
  } else dirty = e.pointerType === 'mouse' && mine(e);
});
const drop = () => {
  hold?.drop();
  hold = null;
  page.classList.remove('holds');
};
addEventListener('pointerup', (e) => {
  const p = press;
  press = null;
  drop();
  if (!p || !lens || performance.now() - p.t > 260 || Math.hypot(e.clientX - p.x, e.clientY - p.y) > 8) return;
  aim(e);
  const from = ray.ray.origin.clone().addScaledVector(ray.ray.direction, 1.2);
  front.copy(ray.ray.direction);
  front.y += 0.045;
  play.shoot(from.toArray(), front.toArray(), { speed: 21, kind: kit.iron() });
});
addEventListener('pointercancel', () => {
  press = null;
  drop();
});
addEventListener('blur', drop);

function update(dt, now, camera) {
  lens = camera;
  seconds += dt;
  for (const k of ['ground', 'ink']) page.style.setProperty(`--${k}`, `#${now[k].getHexString()}`);
  if (Math.round(now.place) !== place) {
    place = Math.round(now.place);
    tell();
  }
  // a moment of slow motion and a nudge of the camera
  rested -= dt;
  slow -= dt;
  shake *= Math.exp(-dt * 6);
  if (shake > 0.01)
    camera.position.add(goal.set(Math.sin(seconds * 47), Math.cos(seconds * 39), 0).multiplyScalar(shake * 0.05));
  const pace = slow > 0 ? 0.3 : 1;
  fx.update(dt * pace, camera);
  stall(calm.matches ? 0 : seconds, now.place);
  if (!calm.matches && place === 4 && Math.random() < dt * 30) fx.drift(4 * FAR);
  const x = now.place * FAR;
  sun.position.set(x - 4, 9, 6);
  sun.target.position.set(x, 0, 0);
  lamp.position.set(x, 2.9, 1.6);
  const n = Math.min(3, Math.floor(now.place)),
    [eye, look] = frame(n, camera),
    [eye2, look2] = frame(n + 1, camera),
    t = now.place - n;
  camera.clearViewOffset();
  camera.position.lerpVectors(eye, eye2, t);
  camera.lookAt(look.lerp(look2, t));
  camera.updateMatrixWorld();
  cloud.set(now.lift > 0.93 ? 1 : 0);
  play.update(dt * pace);
  coat.value = params.has('still') || calm.matches ? 0.66 : 0.62 - Math.cos(seconds * 0.7) * 0.28;
  line.position.y = coat.value;
  for (const o of turning) o.rotation.y = 0.35 + Math.sin(seconds * 0.45) * 0.6;
  if (dirty && !hold) {
    dirty = false;
    page.classList.toggle('over', !!play.under(ray));
  }
}
const stage = createStage({ canvas, shots: SHOTS, update, lean: 0.02 });
await document.fonts.ready.catch(() => {});
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
} catch {
  page.classList.add('flat');
}
if (renderer) {
  renderer.debug.checkShaderErrors = !import.meta.env.PROD;
  renderer.shadowMap.enabled = true;
  await stage.use(renderer).start(scene);
  // ?still=float shows one picture and stops: for photographs and for the poster
  if (params.has('still')) {
    const f = params.get('still');
    if (f === 'float') {
      stage.still('float', 0);
      cloud.set(1);
      for (let i = 0; i < 260; i++) play.update(1 / 60);
    }
    stage.still(Number.isNaN(+f) ? f : +f, f === 'float' ? 0.3 : 0.1);
    page.classList.add('done');
  }
}
Object.assign(window, { stage, play, kit });
