// The playable proof: one house, four kinds of tree and the ronin, all made by the pipelines of this repo.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { anime } from '../runtime/anime.js';
import { createCloth } from '../runtime/cloth.js';
import { createForest, loadTree } from '../runtime/forest.js';
import { Solids } from './physics.js';
import { Player } from './player.js';
import { EDGE, fill, HOUSE, KINDS, START } from './world.js';

const $ = (id) => document.getElementById(id), SUN = new THREE.Vector3(-9, 6.5, 11).normalize(), LIGHT = { sky: 0x8288b8, ground: 0x6d5236 }, params = new URLSearchParams(location.search);

async function start() {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  let ready = 0;
  const count = (p) => p.then((v) => { $('load').textContent = `Loading ${Math.round((++ready / 7) * 100)} %`; return v; });
  const [house, body, moves, ...trees] = await Promise.all([
    count(loader.loadAsync('/house_01/house_01.glb')), count(loader.loadAsync('/crimson_ronin/crimson_ronin.glb')), count(loader.loadAsync('/ronin_moves/ronin_moves.glb')),
    ...KINDS.map((k) => count(loadTree(loader, `/${k}/${k}`)))]);

  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.NeutralToneMapping;
  document.body.prepend(renderer.domElement);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(50, 1, 0.1, 400);
  scene.fog = new THREE.FogExp2(0xffb583, 0.011);

  // ---------- light and sky: the sun must be the one the house was baked with
  const sun = new THREE.DirectionalLight(0xffc27a, 4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 17, bottom: -17, near: 1, far: 90 });
  scene.add(sun, sun.target);
  const sky = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uSun: { value: SUN } },
    vertexShader: 'varying vec3 vDir;void main(){vDir=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform vec3 uSun;varying vec3 vDir;void main(){vec3 d=normalize(vDir);float h=clamp(d.y,0.,1.),s=max(dot(d,uSun),0.);
      vec3 c=mix(vec3(1.,.58,.32),vec3(.13,.2,.52),pow(h,.62))+vec3(1.,.72,.42)*pow(s,12.)*.25+vec3(1.,.9,.72)*pow(s,180.)*.9;gl_FragColor=vec4(c,1.);}` }));
  scene.add(sky);

  // ---------- house
  const scale = house.asset.extras.lightScale;
  house.scene.scale.setScalar(HOUSE.size);
  house.scene.position.set(HOUSE.x, 0, HOUSE.z);
  let earth;
  house.scene.traverse((o) => {
    if (!o.isMesh) return;
    const m = o.material;
    o.castShadow = o.name !== 'yard'; o.receiveShadow = true;
    if (m.aoMap) { m.lightMap = m.aoMap; m.aoMap = null; m.lightMap.colorSpace = THREE.SRGBColorSpace; m.lightMap.needsUpdate = true; m.lightMapIntensity = scale; }
    if (o.name === 'yard') {
      earth = m.map;
      // the baked yard melts into the meadow
      m.transparent = true; o.position.y += 0.012; o.renderOrder = 1;
      m.roughness = 1; m.normalScale.setScalar(0.35);      // dry earth does not shine against the low sun
      m.onBeforeCompile = (s) => {
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vFrom;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFrom=(modelMatrix*vec4(position,1.)).xz;');
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vFrom;').replace('#include <alphatest_fragment>', 'diffuseColor.a*=1.-smoothstep(9.,16.,length(vFrom)+1.6*sin(atan(vFrom.x,vFrom.y)*5.)+.8*sin(vFrom.x*1.7));');
      };
    }
  });
  scene.add(house.scene);

  // ---------- meadow
  const ground = new THREE.Mesh(new THREE.CircleGeometry(330, 72).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: earth, roughness: 1 }));
  ground.receiveShadow = true;
  ground.material.onBeforeCompile = (s) => {
    s.uniforms.uSky = { value: new THREE.Color(LIGHT.sky) };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vPlace;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPlace=position.xz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        uniform vec3 uSky;varying vec2 vPlace;
        float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
        float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}`)
      .replace('#include <map_fragment>', `
        vec3 soil=texture2D(map,vPlace/5.6).rgb;
        float big=n2(vPlace*.09),mid=n2(vPlace*.55),fine=n2(vPlace*vec2(5.,9.));
        vec3 grass=mix(vec3(.17,.2,.055),vec3(.36,.34,.095),mid*.6+big*.4)*(.8+.4*fine);
        float path=1.-smoothstep(1.3,2.6,abs(vPlace.x-sin(vPlace.y*.13)*.7)+mid*.9),way=path*step(0.,vPlace.y)*(1.-smoothstep(55.,70.,vPlace.y));
        float bare=max(way,1.-smoothstep(8.,15.,length(vPlace)+mid*4.));
        diffuseColor.rgb=mix(grass,soil,bare);`)
      .replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\nirradiance+=uSky*.62*PI;');
  };
  scene.add(ground);

  // ---------- trees and everything solid
  const solids = new Solids({ edge: EDGE }), places = fill(solids, { house: house.asset.extras.solid, trees: Object.fromEntries(KINDS.map((k, i) => [k, trees[i].solid])) });
  const forests = KINDS.map((k, i) => { const f = createForest(trees[i], places[k], { ...LIGHT, middle: 28, far: 52 }); scene.add(f.group); return f; });

  // ---------- the ronin
  const hero = body.scene, info = moves.asset.extras.clips, player = new Player(solids, info, START), cloth = createCloth(hero);
  anime(hero, { sky: 0xa3a4c6, ground: 0x7d624c });
  scene.add(hero);
  const mixer = new THREE.AnimationMixer(hero), actions = Object.fromEntries(moves.animations.map((a) => { const x = mixer.clipAction(a); x.play(); x.paused = true; x.setEffectiveWeight(0); return [a.name, x]; }));
  const weights = Object.fromEntries(Object.keys(actions).map((n) => [n, n === 'idle' ? 1 : 0]));
  function pose(dt) {
    const step = Math.min(1, dt / player.fade); let others = 0;
    for (const n in weights) if (n !== player.clip) { weights[n] = Math.max(0, weights[n] - step); others += weights[n]; }
    weights[player.clip] = Math.min(1, Math.max(weights[player.clip] + step, others ? 0 : 1));
    const sum = others + weights[player.clip];
    for (const n in weights) { const a = actions[n]; a.enabled = weights[n] > 0; a.setEffectiveWeight(weights[n] / sum); }
    actions[player.clip].time = player.showTime;
    mixer.update(0);
  }
  const place = () => { hero.position.set(player.p.x, player.p.y, player.p.z); hero.rotation.y = player.yaw; };

  // ---------- keys
  const held = new Set(), pressed = new Set(), view = { yaw: 0, pitch: 0.2, back: 4.6, idle: 0 };
  let shown = null;
  const reset = () => { Object.assign(player, new Player(solids, info, START)); Object.assign(view, { yaw: 0, pitch: 0.2 }); place(); pose(1); cloth.settle(); };
  addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (/^(Arrow|Space)/.test(e.code)) e.preventDefault();
    if (!e.repeat) pressed.add(e.code);
    held.add(e.code);
    if (e.repeat) return;
    if (e.code === 'KeyH') $('keys').hidden = !$('keys').hidden;
    if (e.code === 'KeyR') reset();
    if (e.code === 'KeyC') shown = showSolids(scene, solids, shown);
  });
  addEventListener('keyup', (e) => held.delete(e.code));
  addEventListener('blur', () => held.clear());
  const on = (...codes) => codes.some((c) => held.has(c)), hit = (c) => pressed.has(c);

  // ---------- picture
  const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 }), composer = new EffectComposer(renderer, target);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(1, 1), 0.2, 0.6, 0.92));
  composer.addPass(new OutputPass());
  let ratio = Math.min(devicePixelRatio, 1.5);
  const size = () => { renderer.setPixelRatio(ratio); renderer.setSize(innerWidth, innerHeight); composer.setPixelRatio(ratio); composer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); };
  addEventListener('resize', size);
  size();

  const eye = new THREE.Vector3(), look = new THREE.Vector3(), aim = new THREE.Vector3(), spot = new THREE.Vector3();
  let near = 1, height = 0;
  function film(dt) {
    const turning = (on('ArrowRight') ? -1 : 0) + (on('ArrowLeft') ? 1 : 0), tilting = (on('ArrowUp') ? -1 : 0) + (on('ArrowDown') ? 1 : 0);
    view.yaw += turning * 2.3 * dt;
    view.pitch = Math.min(1.1, Math.max(-0.12, view.pitch + tilting * 1.3 * dt));
    view.idle = turning || tilting ? 0 : view.idle + dt;
    // left alone it comes round behind him by itself, but never when he runs towards it
    const behind = player.yaw + Math.PI, off = Math.atan2(Math.sin(behind - view.yaw), Math.cos(behind - view.yaw));
    if (view.idle > 1 && player.speed > 2 && Math.abs(off) < 2.2) view.yaw += off * Math.min(1, dt * 0.9);
    height += (player.p.y - height) * Math.min(1, dt * 9);
    look.set(player.p.x, height + 1.45, player.p.z);
    const flat = Math.cos(view.pitch) * view.back;
    aim.set(look.x + Math.sin(view.yaw) * flat, Math.max(0.35, look.y + Math.sin(view.pitch) * view.back), look.z + Math.cos(view.yaw) * flat);
    const free = Math.max(0.16, solids.sight(look, aim));
    near = free < near ? free : near + (free - near) * Math.min(1, dt * 4);      // in at once, out gently
    eye.lerpVectors(look, aim, near);
    camera.position.copy(eye);
    camera.lookAt(look);
    // so close that he would fill the picture
    hero.visible = eye.distanceTo(look) > 0.7;
    sky.position.copy(eye);
    // the shadow's window moves in whole texels, or its edges would crawl
    const cell = 34 / 2048;
    spot.set(Math.round(player.p.x / cell / 16) * cell * 16, 0, Math.round(player.p.z / cell / 16) * cell * 16);
    sun.target.position.copy(spot);
    sun.position.copy(spot).addScaledVector(SUN, 45);
  }

  function step(dt) {
    const side = (on('KeyD') ? 1 : 0) - (on('KeyA') ? 1 : 0), ahead = (on('KeyW') ? 1 : 0) - (on('KeyS') ? 1 : 0), l = Math.hypot(side, ahead) || 1;
    const s = Math.sin(view.yaw), c = Math.cos(view.yaw);
    player.update(dt, { x: (side * c - ahead * s) / l, z: (-side * s - ahead * c) / l, run: on('ShiftLeft', 'ShiftRight'), walk: on('KeyZ'), block: on('KeyI'), cut: hit('KeyJ'), thrust: hit('KeyK'), roll: hit('KeyL'), jump: hit('Space'), draw: hit('KeyQ') });
    pressed.clear();
    pose(dt);
    place();
    cloth.update(dt);
    film(dt);
  }
  reset();
  for (let i = 0; i < 30; i++) film(1 / 30);
  $('load').hidden = true;
  $('keys').hidden = false;
  // the list goes away once he moves; H brings it back
  addEventListener('keydown', (e) => { if (/^Key[WASD]$/.test(e.code)) setTimeout(() => { $('keys').hidden = true; }, 6000); }, { once: true });

  // ?play=KeyW:2.2,KeyJ:0.6 holds one key after the other and stops there (KeyW+ShiftLeft:1 for two at once; a + may arrive as a space, -:1 to wait);
  // &yaw= &pitch= &back= place the camera. With &shot= the picture goes to whoever asked for it
  if (params.has('play')) {
    for (const part of params.get('play').split(',')) {
      const [keys, seconds] = part.split(':');
      for (const k of keys.split(/[+ ]/)) if (k !== '-') { held.add(k); pressed.add(k); if (k === 'KeyC') shown = showSolids(scene, solids, shown); }
      for (let t = 0; t < seconds; t += 1 / 60) step(1 / 60);
      held.clear();
    }
    for (const k of ['yaw', 'pitch', 'back']) if (params.has(k)) view[k] = +params.get(k);
    view.idle = -1e9;
    for (let i = 0; i < 60; i++) film(1 / 60);
    $('keys').hidden = true;
    if (params.has('shot')) {
      forests.forEach((f) => { f.update(camera, 1); });
      composer.render(); composer.render();
      renderer.domElement.toBlob(async (picture) => { const next = await (await fetch('/__shot', { method: 'POST', headers: { 'content-type': 'image/png' }, body: picture })).text(); if (next) location.href = next; });
    }
    return void (window.demo = { player, view });
  }

  let last = performance.now(), clock = 0, slow = 0, frames = 0, since = last, fps = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
    last = now; clock += dt;
    step(dt);
    forests.forEach((f) => f.update(camera, clock));
    composer.render();
    frames++;
    if (now - since > 500) {
      fps = Math.round((frames * 1000) / (now - since)); since = now; frames = 0;
      $('info').textContent = `${fps} pictures a second\n${player.clip.replace('_', ' ')}${shown ? `\nx ${player.p.x.toFixed(1)}  y ${player.p.y.toFixed(2)}  z ${player.p.z.toFixed(1)}` : ''}`;
      // a weak machine gets a coarser picture instead of a slow one
      slow = !document.hidden && fps < 45 ? slow + 1 : 0;
      if (slow > 5 && ratio > 0.65) { ratio *= 0.8; slow = 0; size(); }
    }
  }
  requestAnimationFrame(frame);
  if (import.meta.env.DEV) window.demo = { player, solids, view, cloth, camera, renderer, scene, step, forests, draw() { forests.forEach((f) => f.update(camera, clock)); composer.render(); }, get fps() { return fps; } };
}

function showSolids(scene, solids, shown) {
  if (shown) { scene.remove(shown); return null; }
  const group = new THREE.Group(), points = [];
  for (const [a, b, c, d, e, f] of solids.boxes) for (const [p, q] of [[[a, b, c], [d, b, c]], [[a, b, f], [d, b, f]], [[a, e, c], [d, e, c]], [[a, e, f], [d, e, f]], [[a, b, c], [a, e, c]], [[d, b, c], [d, e, c]], [[a, b, f], [a, e, f]], [[d, b, f], [d, e, f]], [[a, b, c], [a, b, f]], [[d, b, c], [d, b, f]], [[a, e, c], [a, e, f]], [[d, e, c], [d, e, f]]]) points.push(...p, ...q);
  for (const cell of solids.cells.values()) for (const [x, y, z, r] of cell) for (let k = 0; k < 10; k++) for (const n of [k, k + 1]) points.push(x + Math.sin(n * 0.6283) * r, y, z + Math.cos(n * 0.6283) * r);
  group.add(new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(points, 3)), new THREE.LineBasicMaterial({ color: 0x35ffd0, fog: false, depthTest: true })));
  scene.add(group);
  return group;
}

start().catch((e) => {
  if (params.has('shot')) fetch('/__shot', { method: 'POST', headers: { 'content-type': 'text/plain' }, body: e.message }); $('load').hidden = false; $('load').textContent = `Something is missing:\n${e.message}`; console.error(e); });
