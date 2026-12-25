// A trawler passes a lighthouse. Click for the next mood, or open ?mood=noon, dusk, night, storm.
// Shows how to build a ship on hull(): put things at hull.at(part of the length), join them with rail() and rope(), let ocean.float() carry it.
import * as THREE from 'three';
import { createOcean } from '../../runtime/ocean.js';
import { hull, island, rail, rope } from '../../runtime/parts.js';

const MOODS = ['dusk', 'noon', 'night', 'storm'];
let mood = new URLSearchParams(location.search).get('mood') ?? 'dusk';
if (!MOODS.includes(mood)) mood = 'dusk';

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.shadowMap.enabled = true;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
document.body.append(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 5000);

const paint = (color, more) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, ...more });
const white = paint('#f3efe4'),
  red = paint('#c2452d'),
  dark = paint('#20303a'),
  wood = paint('#8a5a33'),
  lit = paint('#ffdf9a', { emissive: '#ffc35a', emissiveIntensity: 2 }),
  coloured = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 });

// ---- the ship: the bow looks along +x, the waterline is y = 0
function trawler() {
  const ship = new THREE.Group();
  const add = (geometry, material, x = 0, y = 0, z = 0) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    ship.add(mesh);
  };
  const box = (...size) => new THREE.BoxGeometry(...size);
  const body = hull({
    long: 24,
    wide: 7,
    colours: {
      bottom: '#7d2a20',
      line: '#f2efe6',
      side: '#1f4a63',
      deck: '#b98a58',
      inside: '#e9e2d2',
      rim: '#f2efe6',
    },
  });
  add(body.geometry, coloured);

  // the house: two floors, two roofs, windows, a funnel
  const h = body.at(0.3);
  add(box(6, 2.5, 4.3), white, h.x, h.y + 1.25);
  add(box(6.4, 0.2, 4.7), red, h.x, h.y + 2.55);
  add(box(3.6, 2.3, 3.5), white, h.x + 0.7, h.y + 3.6);
  add(box(4.3, 0.22, 4.1), red, h.x + 0.7, h.y + 4.86);
  for (const z of [-1.08, 0, 1.08]) add(box(0.08, 1, 0.85), lit, h.x + 2.52, h.y + 3.85, z);
  const porthole = new THREE.CylinderGeometry(0.36, 0.36, 0.08, 20).rotateX(Math.PI / 2);
  for (const side of [-1, 1]) {
    for (const x of [0.04, 1.36]) add(box(0.95, 0.95, 0.08), lit, h.x + x, h.y + 3.85, side * 1.76);
    for (const x of [-1.9, 0, 1.9]) add(porthole, lit, h.x + x, h.y + 1.45, side * 2.17);
  }
  add(new THREE.CylinderGeometry(0.55, 0.62, 2.4, 20), red, h.x - 2, h.y + 3.7);
  add(new THREE.CylinderGeometry(0.57, 0.57, 0.5, 20), dark, h.x - 2, h.y + 4.8);

  // mast, boom and the ropes that hold them
  const m = body.at(0.68),
    top = new THREE.Vector3(m.x, m.y + 9, 0),
    above = (part, y) => new THREE.Vector3(body.at(part).x, body.at(part).y + y, 0);
  add(new THREE.CylinderGeometry(0.11, 0.17, 9, 12), wood, m.x, m.y + 4.5);
  add(new THREE.CylinderGeometry(0.08, 0.1, 7, 10).rotateZ(1), wood, m.x - 2.8, m.y + 4.6);
  add(new THREE.SphereGeometry(0.22, 12, 8), lit, top.x, top.y);
  for (const end of [above(0.98, 0.6), above(0.03, 1), new THREE.Vector3(h.x + 0.7, h.y + 5, 0)])
    add(rope(top, end, { sag: 0.03, thick: 0.035 }), dark);

  // a rail along both sides of the bow, boxes on deck
  for (const side of [-1, 1]) {
    const line = [0.52, 0.62, 0.72, 0.82, 0.92].map((part) => {
      const p = body.at(part);
      return new THREE.Vector3(p.x, p.y, side * (p.half - 0.12));
    });
    add(rail(line, { high: 0.95, thick: 0.035 }), white);
  }
  for (const [part, z] of [
    [0.45, 1],
    [0.5, -1.2],
    [0.8, 0.3],
  ])
    add(box(1.2, 0.8, 1), wood, body.at(part).x, body.at(part).y + 0.4, z);

  ship.traverse((o) => (o.castShadow = o.receiveShadow = true));
  return ship;
}

// ---- the lighthouse on its island
const PLACE = [40, 0, -150];
function lighthouse(top) {
  const tower = new THREE.Group();
  const add = (geometry, material, y) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.y = y;
    tower.add(mesh);
  };
  for (let i = 0; i < 4; i++)
    add(new THREE.CylinderGeometry(2.02 - i * 0.28, 2.3 - i * 0.28, 4.4, 28), i % 2 ? red : white, 2.2 + i * 4.4);
  add(new THREE.CylinderGeometry(1, 1, 1.9, 20), lit, 18.5);
  add(new THREE.ConeGeometry(1.7, 1.5, 24), red, 20.2);
  tower.position.set(PLACE[0], top, PLACE[2]);
  return tower;
}

const ocean = createOcean({ mood, wind: mood === 'storm' ? 14 : 8, from: 0.6 });
const ship = trawler();
const land = island({ radius: 26, high: 9, seed: 5 });
const rock = new THREE.Mesh(land.geometry, coloured);
rock.position.set(...PLACE);
scene.add(ocean.object, ship, rock, lighthouse(land.top));
if (mood === 'night' || mood === 'storm') ocean.lighthouse({ at: [PLACE[0], land.top + 18.5, PLACE[2]], every: 9 });
const boat = ocean.float(ship, { long: 24, wide: 7, deep: 0.3 });

function fit() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
addEventListener('resize', fit);
fit();
addEventListener('click', () => {
  const next = MOODS[(MOODS.indexOf(mood) + 1) % MOODS.length];
  location.search = `?mood=${next}`; // another wind and a lamp: built anew
});

// ---- she sails slowly round, so that the lighthouse stays in the picture; the camera goes with her
const side = new THREE.Vector3(),
  out = new THREE.Vector3();
function move(dt) {
  boat.update(dt, { gas: 0.6, helm: 0 });
  // the sea carries the ship on; everything else goes with it, so the way never ends
  const p = ship.position,
    turn = ship.rotation.y;
  side.set(Math.cos(turn), 0, -Math.sin(turn));
  out.set(Math.sin(turn), 0, Math.cos(turn));
  camera.position.copy(p).addScaledVector(side, 17).addScaledVector(out, 36).setY(6.2);
  camera.lookAt(p.x + side.x * 5, 4.4, p.z + side.z * 5);
  ocean.update(camera, dt);
}
for (let i = 0; i < 240; i++) move(1 / 60); // the wake is there from the first picture
let last = 0;
renderer.setAnimationLoop((now) => {
  move(Math.min(0.05, (now - last) / 1000));
  last = now;
  renderer.render(scene, camera);
  document.documentElement.classList.add('live');
});
