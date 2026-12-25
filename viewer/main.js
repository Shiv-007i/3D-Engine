import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { createForest, loadTree } from '../runtime/forest.js';
import { showCharacter } from './character.js';

const VIEWS = {
  front: [0, 2.4, 12],
  side: [12, 2.6, 0],
  back: [0, 3, -12],
  threequarter: [-8, 3.6, 9.5],
  game: [2.6, 1.7, 8.2],
  roof: [-6, 8.5, 8],
  tree: [-6, 2.6, 11],
  under: [1.6, 1.5, 4.6],
  stages: [0, 5, 24],
  forest: [0, 3.2, 30],
};

const hudEl = document.getElementById('hud');
const errorEl = document.getElementById('error');
const params = new URLSearchParams(location.search);
const asset = params.get('asset') ?? 'house_01';
const lightOff = params.get('light') === '0';
const sunOff = params.get('sun') === '0';

function showError(message) {
  errorEl.textContent = message;
  errorEl.style.display = 'block';
}

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0xffb583, 0.012);

const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 300);
const viewPos = VIEWS[params.get('view')] ?? VIEWS.threequarter;
camera.position.set(...viewPos);
let moving = null;
if (import.meta.env.DEV)
  window.viewer = {
    scene,
    camera,
    renderer: null,
    get moving() {
      return moving;
    },
  };

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 1.0;
document.body.appendChild(renderer.domElement);
if (window.viewer) window.viewer.renderer = renderer;

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.target.set(0, 2, 0);
controls.minDistance = 3;
controls.maxDistance = 60;
controls.update();

const sunPos = new THREE.Vector3(-9, 6.5, 11);
const sun = new THREE.DirectionalLight(0xffc27a, sunOff ? 0 : 4.2);
sun.position.copy(sunPos);
sun.castShadow = !sunOff;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -9;
sun.shadow.camera.right = 9;
sun.shadow.camera.top = 9;
sun.shadow.camera.bottom = -9;
sun.shadow.camera.near = 0.5;
sun.shadow.camera.far = 40;
sun.shadow.normalBias = 0.03;
scene.add(sun);

const sky = new THREE.Mesh(
  new THREE.SphereGeometry(200, 32, 20),
  new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    toneMapped: false,
    uniforms: { uSunDir: { value: sunPos.clone().normalize() } },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uSunDir;
      varying vec3 vDir;
      void main() {
        vec3 d = normalize(vDir);
        float h = clamp(d.y, 0.0, 1.0);
        vec3 horizon = vec3(1.0, 0.58, 0.32);
        vec3 zenith = vec3(0.13, 0.2, 0.52);
        float s = max(dot(d, uSunDir), 0.0);
        vec3 col = mix(horizon, zenith, pow(h, 0.62));
        col += vec3(1.0, 0.72, 0.42) * pow(s, 12.0) * 0.25;
        col += vec3(1.0, 0.90, 0.72) * pow(s, 180.0) * 0.9;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  }),
);
scene.add(sky);

const target = new THREE.WebGLRenderTarget(window.innerWidth, window.innerHeight, {
  type: THREE.HalfFloatType,
  samples: 4,
});
const composer = new EffectComposer(renderer, target);
composer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
composer.setSize(window.innerWidth, window.innerHeight);
composer.addPass(new RenderPass(scene, camera));
composer.addPass(new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.22, 0.6, 0.9));
composer.addPass(new OutputPass());

function processModel(gltf) {
  const lightScale = gltf.asset?.extras?.lightScale ?? 1;
  let hasBaked = false;
  let hasYard = false;
  gltf.scene.traverse((obj) => {
    if (!obj.isMesh) return;
    if (obj.name === 'yard') hasYard = true;
    obj.castShadow = true;
    obj.receiveShadow = true;
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (const m of mats) {
      if (!m?.aoMap) continue;
      m.lightMap = m.aoMap;
      m.aoMap = null;
      m.lightMap.colorSpace = THREE.SRGBColorSpace;
      m.lightMap.needsUpdate = true;
      m.lightMapIntensity = lightOff ? 0 : lightScale;
      hasBaked = true;
    }
  });
  return { hasBaked, hasYard };
}

async function showTrees(loader) {
  const kind = await loadTree(loader, `/${asset}/${asset}`);
  const view = params.get('view'),
    places = [{ x: 0, z: 0 }];
  if (view === 'stages') {
    // the three versions side by side at one distance: each tree is made to believe in another one
    [
      [-9, 'near'],
      [0, 'middle'],
      [9, 'far'],
    ].forEach(([x, stage]) => {
      const limits = {
        near: { full: 90, middle: 100, far: 200 },
        middle: { full: 1, middle: 2, far: 60 },
        far: { full: 1, middle: 2, far: 3 },
      }[stage];
      const one = createForest(kind, [{ x, z: 0 }], { sky: 0x7f8fc0, ground: 0x6d5236, blend: 1, ...limits });
      scene.add(one.group);
      (moving ??= []).push(one);
    });
  } else {
    if (view === 'forest') {
      places.length = 0;
      let s = 5;
      const random = () => (s = (s * 16807) % 2147483647) / 2147483647;
      while (places.length < 900) {
        const x = (random() - 0.5) * 300,
          z = 36 - random() * 260;
        if (Math.abs(x) > 4.5 && !places.some((p) => Math.hypot(p.x - x, p.z - z) < 5.5))
          places.push({ x, z, turn: random() * 6.28, size: 0.8 + random() * 0.45 });
      }
    }
    moving = [
      createForest(kind, places, {
        sky: 0x7f8fc0,
        ground: 0x6d5236,
        ...(params.has('plain') && { full: 1e6, middle: 1e6, far: 1e6 }),
      }),
    ];
    scene.add(moving[0].group);
  }
  controls.target.y = view === 'under' ? 3.6 : view === 'stages' ? 3.2 : 2.6;
  const ground = new THREE.Mesh(
    new THREE.CircleGeometry(400, 64),
    new THREE.MeshStandardMaterial({ color: 0x7d8450, roughness: 1, emissive: 0x7d8450, emissiveIntensity: 0.22 }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);
  const wide = view === 'forest' ? 34 : view === 'stages' ? 16 : 9;
  Object.assign(sun.shadow.camera, { left: -wide, right: wide, top: wide, bottom: -wide, far: 120 });
  sun.position.multiplyScalar(view === 'forest' ? 3 : 1.6);
  sun.shadow.camera.updateProjectionMatrix();
}

async function sendShot(body, type) {
  const next = await (await fetch('/__shot', { method: 'POST', headers: { 'content-type': type }, body })).text();
  if (next) location.href = next;
}

let loaded = false;
let framesAfterLoad = 0;
let reported = false;

async function init() {
  if (!/^[a-z0-9_]+$/.test(asset)) {
    throw new Error(`Invalid asset name: ${asset}`);
  }
  hudEl.textContent = asset;
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);

  const report = await (await fetch(`/${asset}/report.json`)).json().catch(() => ({}));
  if (report.kind === 'trees') {
    await showTrees(loader);
    loaded = true;
    return;
  }

  if (report.kind === 'animations') {
    const moves = await loader.loadAsync(`/${asset}/${asset}.glb`),
      body = params.get('body') ?? report.character;
    moving = [
      showCharacter({
        gltf: await loader.loadAsync(`/${body}/${body}.glb`),
        moves,
        scene,
        sun,
        camera,
        controls,
        params,
      }),
    ];
    loaded = true;
    return;
  }
  if (report.kind === 'characters') {
    moving = [
      showCharacter({ gltf: await loader.loadAsync(`/${asset}/${asset}.glb`), scene, sun, camera, controls, params }),
    ];
    loaded = true;
    return;
  }

  const [nearGltf, farGltf] = await Promise.all([
    loader.loadAsync(`/${asset}/${asset}.glb`),
    loader.loadAsync(`/${asset}/${asset}.far.glb`).catch(() => null),
  ]);

  const nearInfo = processModel(nearGltf);
  const farInfo = farGltf ? processModel(farGltf) : { hasBaked: false, hasYard: false };

  if (farGltf) {
    const lod = new THREE.LOD();
    lod.addLevel(nearGltf.scene, 0);
    lod.addLevel(farGltf.scene, 28);
    scene.add(lod);
  } else {
    scene.add(nearGltf.scene);
  }

  if (!nearInfo.hasYard && !farInfo.hasYard) {
    const ground = new THREE.Mesh(
      new THREE.CircleGeometry(20, 64),
      new THREE.MeshStandardMaterial({ color: 0x8b7a5c, roughness: 0.95 }),
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);
  }

  if (!nearInfo.hasBaked && !farInfo.hasBaked) {
    scene.add(new THREE.HemisphereLight(0x9fb3d9, 0x6b5b45, 0.45));
  }

  loaded = true;
}

window.addEventListener('resize', () => {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const dpr = Math.min(window.devicePixelRatio, 1.5);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(dpr);
  renderer.setSize(w, h);
  composer.setPixelRatio(dpr);
  composer.setSize(w, h);
});

function animate() {
  requestAnimationFrame(animate);
  controls.update();
  if (camera.position.y < 0.15) camera.position.y = 0.15;
  moving?.forEach((f) => f.update(camera, performance.now() / 1000));
  composer.render();

  if (loaded && !reported && ++framesAfterLoad === 2) {
    reported = true;
    renderer.info.autoReset = false;
    renderer.info.reset();
    renderer.render(scene, camera);
    const { triangles, calls: drawCalls } = renderer.info.render;
    const { textures } = renderer.info.memory;
    renderer.info.autoReset = true;
    composer.render();
    window.report = { triangles, drawCalls, textures };
    hudEl.textContent = `${asset} | ${triangles} tris | ${drawCalls} draws`;
    document.body.dataset.ready = '1';
    // for the picture sheet: hand over what was just drawn, then go on to the address that comes back
    if (params.has('shot')) renderer.domElement.toBlob((picture) => sendShot(picture, 'image/png'));
  }
}

init().catch((err) => {
  showError(err?.message ?? String(err));
  if (params.has('shot')) sendShot(err?.message ?? String(err), 'text/plain');
});
animate();
