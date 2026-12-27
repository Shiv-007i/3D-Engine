// Lantern Lake: a small whole game to build your own on.
// A paper boat gathers floating lights before the night is over. Rocks cost time.
// 1. SETTINGS  2. the world  3. the things in it  4. the rules  5. start
import * as THREE from 'three';
import { createCurtain } from '../../runtime/curtain.js';
import { createDrift } from '../../runtime/drift.js';
import { createGame } from '../../runtime/game.js';
import { createLayers, firs, ridge } from '../../runtime/layers.js';
import { createSound } from '../../runtime/sound.js';
import { warm } from '../../runtime/warm.js';

// ---- 1. SETTINGS: play with these first
const LIGHTS = 12; // how many to gather
const SECONDS = 60; // how long the night is
const ROCKS = 7;
const SPEED = 9; // metres a second
const LAKE = { left: -11, right: 11, near: -3, far: -24 };

// ---- 2. the world: painted mountains and firs that the lake mirrors
const curtain = createCurtain({ title: 'Lantern Lake', least: 1.4 });
curtain.total(6);
const canvas = document.querySelector('canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 900);
camera.position.set(0, 3.9, 9);
camera.lookAt(0, 2.9, -14);

const world = createLayers({
  moods: {
    night: {
      top: '#0b1038',
      low: '#d9668f',
      sun: [0.32, 0.4, 0.06],
      glow: '#ffe9c4',
      power: 0.8,
      lit: '#8f8fd8',
      shade: '#171a4c',
      air: '#6a4d92',
      star: 0.9,
      cloud: 0.5,
      water: '#8a6fae',
    },
  },
  layers: [
    {
      z: -150,
      wide: 330,
      high: 34,
      y: -1,
      haze: 0.7,
      mirror: true,
      draw: (c, w, h, r) => ridge(c, w, h, r, { peaks: 5 }),
    },
    {
      z: -90,
      wide: 220,
      high: 13,
      y: -1,
      haze: 0.5,
      mirror: true,
      draw: (c, w, h, r) => ridge(c, w, h, r, { peaks: 7, snow: 0 }),
    },
    {
      z: -52,
      wide: 150,
      high: 6.5,
      y: -0.4,
      haze: 0.25,
      mirror: true,
      tint: '#3f8f86',
      draw: (c, w, h, r) => firs(c, w, h, r, { count: 150, tall: [0.4, 0.85] }),
    },
  ],
});
scene.add(world.object);
await curtain.step(4, () => world.paint());
world.mood('night');
scene.add(new THREE.HemisphereLight('#c9ccff', '#3a2a66', 2.2));
const moon = new THREE.DirectionalLight('#ffe2c0', 2);
moon.position.set(4, 8, 5);
scene.add(moon);

// ---- 3. the things in it
const matte = (color, more = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.8, flatShading: true, ...more });

function createBoat() {
  const boat = new THREE.Group();
  // a folded paper boat, drawn from the side and pushed out to both sides
  const side = [
    [-1.5, 0.75],
    [-0.8, 0],
    [0.8, 0],
    [1.5, 0.75],
    [0, 0.45],
  ];
  const points = [];
  for (const width of [-1, 1]) {
    const at = ([z, y]) => [width * 0.62 * (y < 0.1 ? 0 : 1) * (Math.abs(z) > 1.4 ? 0 : 1), y, z];
    for (let i = 1; i < side.length - 1; i++) points.push(...at(side[0]), ...at(side[i]), ...at(side[i + 1]));
  }
  const hull = new THREE.BufferGeometry();
  hull.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  hull.computeVertexNormals();
  boat.add(new THREE.Mesh(hull, matte('#fff4de', { side: THREE.DoubleSide })));
  const sail = new THREE.Mesh(new THREE.ConeGeometry(0.75, 1.5, 4).rotateY(Math.PI / 4), matte('#ff7a6b'));
  sail.scale.x = 0.3;
  sail.position.y = 1.1;
  const lantern = new THREE.Mesh(
    new THREE.SphereGeometry(0.17, 16, 12),
    new THREE.MeshBasicMaterial({ color: '#ffd98a' }),
  );
  lantern.position.set(0, 0.95, 1.25);
  const lamp = new THREE.PointLight('#ffc25a', 9, 9);
  lamp.position.set(0, 1.5, 2);
  boat.add(sail, lantern, lamp);
  return boat;
}
const boat = createBoat();
scene.add(boat);

// a soft round glow, painted once and used by all lights
const glowPicture = (() => {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,240,205,1)');
  g.addColorStop(0.18, 'rgba(255,205,110,.85)');
  g.addColorStop(1, 'rgba(255,150,60,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
})();
const lights = Array.from({ length: LIGHTS }, () => {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowPicture, depthWrite: false }));
  s.scale.setScalar(2);
  scene.add(s);
  return s;
});
const rocks = Array.from({ length: ROCKS }, (_, i) => {
  const m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.8 + (i % 3) * 0.25), matte('#4a4a86'));
  m.scale.y = 0.75;
  m.rotation.y = i * 1.7;
  scene.add(m);
  return m;
});
const sparks = createDrift({ kind: 'embers', most: 200, colour: '#ffc25a' });
scene.add(sparks.object);

// made of numbers, no files; the first click on `Set sail` wakes it
const sound = createSound();
sound.loop('sea', 0.25);

// ---- 4. the rules
const speed = new THREE.Vector2();
let found = 0;
let late = 0; // seconds lost at rocks
let bump = 0;
const between = (a, b) => a + Math.random() * (b - a);

// a free place on the lake, not on top of anything that is there already
function place(thing, taken) {
  for (let tries = 0; tries < 40; tries++) {
    thing.position.set(between(LAKE.left, LAKE.right), 0, between(LAKE.near - 2, LAKE.far));
    if (taken.every((o) => o.position.distanceTo(thing.position) > 3.4)) break;
  }
  taken.push(thing);
}

function begin() {
  boat.position.set(0, 0, LAKE.near);
  speed.set(0, 0);
  found = late = bump = 0;
  const taken = [boat];
  for (const thing of [...rocks, ...lights]) place(thing, taken);
  for (const s of lights) s.visible = true;
}

function update(dt, input, game) {
  // where to: keys and stick push, mouse and finger point
  let x = input.x;
  let y = input.y;
  if (!x && !y && (input.to.x || input.to.y)) {
    x = input.to.x * 1.4;
    y = input.to.y * 1.4;
  }
  if (game.auto) {
    // ?auto=1: the game plays itself, so that tools and films can look at it
    const next = lights
      .filter((s) => s.visible)
      .sort((a, b) => a.position.distanceTo(boat.position) - b.position.distanceTo(boat.position))[0];
    if (next) {
      x = next.position.x - boat.position.x;
      y = boat.position.z - next.position.z;
      // round the rocks: each one pushes a little to the side
      for (const r of rocks) {
        const dx = boat.position.x - r.position.x;
        const dz = r.position.z - boat.position.z;
        const near = Math.hypot(dx, dz);
        if (near < 3.2) {
          x += (dx * 4 - dz * 5) / near;
          y += (dz * 4 + dx * 5) / near;
        }
      }
    }
  }
  const length = Math.hypot(x, y);
  if (length > 1) {
    x /= length;
    y /= length;
  }
  const soft = 1 - Math.exp(-dt * 2.6);
  speed.x += (x * SPEED - speed.x) * soft;
  speed.y += (-y * SPEED - speed.y) * soft;
  boat.position.x = THREE.MathUtils.clamp(boat.position.x + speed.x * dt, LAKE.left, LAKE.right);
  boat.position.z = THREE.MathUtils.clamp(boat.position.z + speed.y * dt, LAKE.far, LAKE.near);

  for (const s of lights) {
    if (!s.visible || s.position.distanceTo(boat.position) > 1.7) continue;
    s.visible = false;
    found++;
    sound.play('coin', { strong: 0.6, pitch: 1 + found * 0.03 });
    game.say(found === LIGHTS ? 'All of them' : found === 1 ? 'A first light' : `${LIGHTS - found} left`, 1.2);
    for (let i = 0; i < 26; i++)
      sparks.blow([s.position.x, 0.6, s.position.z], [between(-2, 2), between(1, 4), between(-2, 2)]);
  }
  bump -= dt;
  for (const r of rocks) {
    const away = boat.position.clone().sub(r.position);
    if (away.length() > 1.6) continue;
    away.setLength(1.6);
    boat.position.copy(r.position).add(away);
    speed.set(away.x, away.z).multiplyScalar(2.4);
    if (bump < 0) {
      bump = 1;
      late += 3;
      sound.play('wood');
      game.say('A rock. Three seconds lost.', 1.2);
    }
  }

  const left = Math.max(0, SECONDS - game.time - late);
  game.hud('Lights', `${found} / ${LIGHTS}`);
  game.hud('Night left', Math.ceil(left));
  animate(dt);
  if (found === LIGHTS) {
    sound.play('win');
    game.end({
      title: 'The lake is bright',
      text: 'Every light is home.',
      numbers: { Lights: found, Time: [game.time, 'time'] },
    });
  } else if (!left) {
    sound.play('lose');
    game.end({ title: 'Morning came', text: 'The rest will float again tonight.', numbers: { Lights: found } });
  }
}

// what moves in every state, also behind the title
let clock = 0;
function animate(dt) {
  clock += dt;
  boat.position.y = Math.sin(clock * 1.8) * 0.07;
  boat.rotation.set(speed.y * 0.018, -speed.x * 0.07, -speed.x * 0.035 + Math.sin(clock * 1.3) * 0.04);
  lights.forEach((s, i) => (s.position.y = 0.5 + Math.sin(clock * 1.6 + i) * 0.14));
  world.update(dt, camera);
  sparks.update(dt);
}

// ---- 5. start
const game = createGame({
  renderer,
  scene,
  camera,
  title: 'Lantern Lake',
  text: 'Twelve lights, one night. Bring them home.',
  start: 'Set sail',
  again: 'Another night',
  help: 'W A S D, arrow keys, mouse, finger or gamepad.',
  begin,
  update,
  idle: animate,
});
game.size();
begin();
await curtain.step(2, () => warm(renderer, scene, camera));
game.open();
await curtain.open();
