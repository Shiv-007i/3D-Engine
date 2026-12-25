// The showpiece: a samurai at a shrine, everything made by the pipelines of this repo. It plays a small film; any key takes over.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { anime } from '../../runtime/anime.js';
import { createCloth } from '../../runtime/cloth.js';
import { B } from '../../runtime/combos.js';
import { WARDROBE } from '../../runtime/fabric.js';
import { createForest, loadTree } from '../../runtime/forest.js';
import { createGrass, loadGrass } from '../../runtime/grass.js';
import { createLook } from '../../runtime/look.js';
import { createMotion } from '../../runtime/motion.js';
import { createPetals } from '../../runtime/petals.js';
import { createSlash } from '../../runtime/slash.js';
import { wind } from '../../runtime/wind.js';
import { Hero } from './hero.js';
import { Solids } from './physics.js';
import { Show } from './show.js';
import { COURT, EDGE, fill, GATES, grows, KINDS, LANTERNS, SHRINE, START } from './world.js';

const $ = (id) => document.getElementById(id),
  SUN = new THREE.Vector3(-9, 6.5, 11).normalize(),
  LIGHT = { sky: 0x8a8fc0, ground: 0x6d5a3a },
  params = new URLSearchParams(location.search);

async function start() {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder),
    get = (id) => loader.loadAsync(`/${id}/${id}.glb`);
  let ready = 0;
  const count = (p) =>
    p.then((v) => {
      $('load').textContent = `Loading ${Math.round((++ready / (5 + KINDS.length)) * 100)} %`;
      return v;
    });
  const [shrine, gate, lantern, body, meadow, ...trees] = await Promise.all([
      count(get('shrine_01')),
      count(get('torii_01')),
      count(get('lantern_01')),
      count(get('crimson_ronin')),
      count(loadGrass(loader, '/meadow/meadow')),
      ...KINDS.map((k) => count(loadTree(loader, `/${k}/${k}`))),
    ]),
    steps = params.has('recorded') ? await (await fetch('/steps/steps.steps.bin')).arrayBuffer() : null; // ?recorded: walks and runs as recorded people do, to compare

  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.NeutralToneMapping;
  document.body.prepend(renderer.domElement);
  const scene = new THREE.Scene(),
    camera = new THREE.PerspectiveCamera(48, 1, 0.1, 500);
  scene.fog = new THREE.FogExp2(0xffb98c, 0.0105);

  // ---------- light and sky: the sun must be the one the buildings were baked with
  const sun = new THREE.DirectionalLight(0xffc27a, 4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.normalBias = 0.03;
  Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 17, bottom: -17, near: 1, far: 90 });
  scene.add(sun, sun.target);
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(400, 32, 20),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: { uSun: { value: SUN }, uTime: { value: 0 } },
      vertexShader:
        'varying vec3 vDir;void main(){vDir=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `uniform vec3 uSun;uniform float uTime;varying vec3 vDir;
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
      float f(vec2 p){return n(p)*.5+n(p*2.1+3.)*.27+n(p*4.3+7.)*.15+n(p*8.9)*.08;}
      void main(){vec3 d=normalize(vDir);float up=clamp(d.y,0.,1.),s=max(dot(d,uSun),0.);
        vec3 c=mix(vec3(1.,.6,.36),vec3(.2,.27,.6),pow(up,.55));c+=vec3(1.,.7,.4)*pow(s,10.)*.28+vec3(1.,.9,.72)*(pow(s,160.)*.6+smoothstep(.9985,.9992,s)*2.);
        // long painted clouds, lit from below by the low sun
        vec2 q=d.xz/(up+.16)*vec2(1.5,3.1)+uTime*.006;float cloud=smoothstep(.5,.72,f(q))*smoothstep(.03,.2,up)*(1.-smoothstep(.55,.95,up)),thick=smoothstep(.5,.85,f(q+uSun.xz*.22));
        c=mix(c,mix(vec3(1.,.72,.55),vec3(.55,.42,.62),thick)+vec3(1.,.6,.3)*pow(s,6.)*.35,cloud*.85);
        gl_FragColor=vec4(c,1.);}`,
    }),
  );
  scene.add(sky);
  // hills one behind the other, each paler than the one before
  for (const [r, tall, colour, seed] of [
    [330, 62, 0xd99a8c, 3],
    [260, 40, 0xb87f7c, 8],
    [195, 24, 0x8f6a66, 5],
  ]) {
    const at = [],
      index = [],
      N = 180,
      high = (a) =>
        tall *
        (0.45 +
          0.3 * Math.sin(a * 3 + seed) +
          0.18 * Math.sin(a * 7 + seed * 2) +
          0.09 * Math.sin(a * 17 + seed) +
          0.04 * Math.sin(a * 41));
    for (let i = 0; i <= N; i++) {
      const a = (i / N) * Math.PI * 2;
      at.push(Math.sin(a) * r, -4, Math.cos(a) * r, Math.sin(a) * r, Math.max(2, high(a)), Math.cos(a) * r);
      if (i) index.push(i * 2 - 2, i * 2, i * 2 - 1, i * 2 - 1, i * 2, i * 2 + 1);
    }
    scene.add(
      new THREE.Mesh(
        new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(at, 3)).setIndex(index),
        new THREE.MeshBasicMaterial({ color: colour, fog: false, side: THREE.DoubleSide }),
      ),
    );
  }

  // ---------- buildings
  const build = (g, { x, z }, yard) => {
    const o = g.scene.clone();
    o.position.set(x, 0, z);
    o.traverse((m) => {
      if (!m.isMesh) return;
      m.castShadow = m.name !== 'yard';
      m.receiveShadow = true;
      const t = m.material;
      if (t.aoMap) {
        t.lightMap = t.aoMap;
        t.aoMap = null;
        t.lightMap.colorSpace = THREE.SRGBColorSpace;
        t.lightMap.needsUpdate = true;
        t.lightMapIntensity = g.asset.extras.lightScale;
      }
      if (m.name !== 'yard') return;
      if (!yard) {
        m.visible = false;
        return;
      }
      // the baked court melts into the meadow
      t.transparent = true;
      m.position.y += 0.012;
      m.renderOrder = 1;
      t.roughness = 1;
      t.normalScale.setScalar(0.35);
      t.onBeforeCompile = (s) => {
        s.vertexShader = s.vertexShader
          .replace('#include <common>', '#include <common>\nvarying vec2 vFrom;')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFrom=(modelMatrix*vec4(position,1.)).xz;');
        s.fragmentShader = s.fragmentShader
          .replace('#include <common>', '#include <common>\nvarying vec2 vFrom;')
          .replace(
            '#include <alphatest_fragment>',
            'vec2 q=max(abs(vFrom+vec2(0.,.3))-vec2(2.6,2.9),0.);diffuseColor.a*=1.-smoothstep(1.4,3.6,length(q)+.5*sin(vFrom.x*1.9)*sin(vFrom.y*1.6));',
          );
      };
    });
    scene.add(o);
    return o;
  };
  build(shrine, SHRINE, true);
  GATES.forEach((g) => build(gate, g));
  LANTERNS.forEach((l) => build(lantern, l));
  const glow = [[0, 1.9, -0.6, 9], ...LANTERNS.slice(0, 4).map((l) => [l.x, 1.45, l.z, 3])].map(([x, y, z, power]) => {
    const l = new THREE.PointLight(0xff9a45, power, 7, 1.8);
    l.position.set(x, y, z);
    scene.add(l);
    return l;
  });
  let earth, stone;
  shrine.scene.traverse((o) => {
    if (o.name === 'yard') earth = o.material.map;
    if (o.material?.name === 'stone') stone = o.material;
  });

  // ---------- meadow: the ground has the colour of the grass seen from afar, so blades can end without an edge
  const rgb = (c) => new THREE.Color().setRGB(...c.map((v) => v / 255), THREE.SRGBColorSpace),
    tint = rgb(meadow.colours.root).lerp(rgb(meadow.colours.tip), 0.42);
  const ground = new THREE.Mesh(
    new THREE.CircleGeometry(340, 72).rotateX(-Math.PI / 2),
    new THREE.MeshLambertMaterial({ map: earth }),
  );
  ground.receiveShadow = true;
  ground.material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, {
      uSky: { value: new THREE.Color(LIGHT.sky) },
      uGreen: { value: tint },
      uCourt: { value: new THREE.Vector3(COURT.x, COURT.z, COURT.r) },
    });
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vPlace;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPlace=position.xz;');
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform vec3 uSky,uGreen,uCourt;varying vec2 vPlace;float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
        float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}`,
      )
      .replace(
        '#include <map_fragment>',
        `
        vec3 soil=texture2D(map,vPlace/5.6).rgb*vec3(1.32,1.2,1.02);float big=n2(vPlace*.07),mid=n2(vPlace*.5),fine=n2(vPlace*vec2(6.,9.));
        vec3 green=uGreen*(.62+.5*big+.25*mid)*(.85+.3*fine);
        float way=(1.-smoothstep(1.3,2.,abs(vPlace.x)+mid*.45))*step(0.,vPlace.y)*(1.-smoothstep(48.,53.,vPlace.y));
        way=max(way,1.-smoothstep(uCourt.z-1.4,uCourt.z+.9,distance(vPlace,uCourt.xy)+mid*1.3));
        diffuseColor.rgb=mix(green,soil,way);`,
      )
      .replace(
        '#include <lights_fragment_maps>',
        '#include <lights_fragment_maps>\nirradiance+=mix(uSky,vec3(.5,.44,.34),.35)*1.05*PI;',
      );
  };
  scene.add(ground);
  const grass = createGrass(meadow, { grows, area: 64, sky: LIGHT.sky, height: 1.15 });
  scene.add(grass.group);
  // stepping stones, no two alike
  {
    let s = 5;
    const random = () => (s = (s * 16807) % 2147483647) / 2147483647,
      slab = new THREE.CylinderGeometry(0.5, 0.54, 0.09, 7).toNonIndexed();
    slab.computeVertexNormals();
    const N = 82,
      m = new THREE.InstancedMesh(
        slab,
        new THREE.MeshStandardMaterial({ map: stone?.map, color: 0xffe9cc, roughness: 0.95 }),
        N,
      ),
      o = new THREE.Object3D();
    m.material.onBeforeCompile = (q) => {
      q.uniforms.uSky = { value: new THREE.Color(LIGHT.sky) };
      q.fragmentShader = q.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform vec3 uSky;')
        .replace(
          '#include <lights_fragment_maps>',
          '#include <lights_fragment_maps>\nirradiance+=mix(uSky,vec3(.7,.56,.42),.75)*1.25*PI;',
        );
    };
    for (let i = 0; i < N; i++) {
      o.position.set(
        (i % 2 ? 0.52 : -0.52) + (random() - 0.5) * 0.2,
        0.012 + random() * 0.012,
        5 + i * 0.52 + (random() - 0.5) * 0.16,
      );
      o.rotation.set((random() - 0.5) * 0.03, (random() - 0.5) * 0.4, (random() - 0.5) * 0.03);
      o.scale.set(0.82 + random() * 0.26, 1, 0.42 + random() * 0.16);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    }
    m.receiveShadow = true;
    scene.add(m);
  }

  // ---------- trees, petals and everything solid
  const solids = new Solids({ edge: EDGE }),
    solid = (g) => g.asset.extras.solid,
    places = fill(solids, {
      shrine: solid(shrine),
      gate: solid(gate),
      lantern: solid(lantern),
      trees: Object.fromEntries(KINDS.map((k, i) => [k, trees[i].solid])),
    });
  const forests = KINDS.map((k, i) => {
    const f = createForest(trees[i], places[k], {
      ...LIGHT,
      ...(k === 'camellia' ? { full: 8, middle: 16, far: 30 } : { full: 12, middle: 26, far: 48 }),
    });
    scene.add(f.group);
    return f;
  });
  const petals = createPetals({ count: 460, size: 0.038 });
  scene.add(petals.mesh);

  // ---------- the samurai
  const model = body.scene,
    cloth = createCloth(model, { wind }),
    motion = createMotion(model, steps),
    hero = new Hero(solids, motion, START),
    show = new Show(hero),
    slash = createSlash();
  anime(model, { sky: 0xd2cee4, ground: 0xb8987a, fabric: params.has('plain') ? null : WARDROBE });
  scene.add(model, slash.mesh);

  // ---------- keys
  const held = new Set(),
    pressed = new Set(),
    view = { yaw: 0, pitch: 0.16, back: 4.8, idle: 0 };
  let playing = !params.has('play') && !params.has('free'),
    shown = null;
  const still = { x: 0, z: 0 },
    on = (...codes) => codes.some((c) => held.has(c)),
    hit = (c) => pressed.has(c);
  function reset(film) {
    hero.put(START);
    motion.bow = 0;
    motion.resting = false;
    motion.sword.move = null;
    motion.phase = 0;
    show.begin();
    playing = film;
    $('keys').hidden = film;
    $('hint').hidden = !film;
    Object.assign(view, { yaw: 0, pitch: 0.16 });
    motion.update(1 / 60, 0);
    cloth.settle();
  }
  addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) {
      if (/^(Arrow|Space)/.test(e.code)) e.preventDefault();
      return;
    }
    if (/^(Arrow|Space)/.test(e.code)) e.preventDefault();
    if (e.code === 'KeyP') return reset(true);
    if (playing) {
      playing = false;
      motion.bow = 0;
      motion.resting = false;
      view.yaw = Math.atan2(camera.position.x - hero.p.x, camera.position.z - hero.p.z);
      $('keys').hidden = false;
      $('hint').hidden = true;
      setTimeout(() => {
        $('keys').hidden = true;
      }, 9000);
    }
    held.add(e.code);
    pressed.add(e.code);
    if (e.code === 'KeyH') $('keys').hidden = !$('keys').hidden;
    if (e.code === 'KeyR') reset(false);
    if (e.code === 'KeyC') shown = showSolids(scene, solids, shown);
    if (e.code === 'KeyX') motion.resting = !motion.resting;
  });
  addEventListener('keyup', (e) => held.delete(e.code));
  addEventListener('blur', () => held.clear());
  function keys() {
    const side = (on('KeyD') ? 1 : 0) - (on('KeyA') ? 1 : 0),
      ahead = (on('KeyW') ? 1 : 0) - (on('KeyS') ? 1 : 0),
      l = Math.hypot(side, ahead) || 1,
      s = Math.sin(view.yaw),
      c = Math.cos(view.yaw);
    if (side || ahead || hit('KeyJ') || hit('KeyK')) motion.resting = false;
    return {
      x: (side * c - ahead * s) / l,
      z: (-side * s - ahead * c) / l,
      run: on('ShiftLeft', 'ShiftRight'),
      walk: on('KeyZ'),
      guard: on('KeyI'),
      roll: hit('KeyL'),
      jump: hit('Space'),
      short: !on('Space'),
      press: hit('KeyJ') ? B.square : hit('KeyK') ? B.triangle : 0,
      held: (ahead > 0 ? B.up : 0) | (ahead < 0 ? B.down : 0) | (side < 0 ? B.left : 0) | (side > 0 ? B.right : 0),
    };
  }

  // ---------- picture
  const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 }),
    composer = new EffectComposer(renderer, target);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(1, 1), 0.26, 0.6, 0.9));
  composer.addPass(new OutputPass());
  // ?look=pixel, ?look=paint, ?look=ink or ?look=film: another style for the same world
  const styled = params.has('look') ? createLook(renderer, { style: params.get('look') }) : null,
    picture = (dt = 0) => (styled ? styled.render(scene, camera, dt) : composer.render());
  let ratio = Math.min(devicePixelRatio, 1.5);
  const size = () => {
    renderer.setPixelRatio(ratio);
    renderer.setSize(innerWidth, innerHeight);
    composer.setPixelRatio(ratio);
    composer.setSize(innerWidth, innerHeight);
    styled?.size(innerWidth, innerHeight, ratio);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
  };
  addEventListener('resize', size);
  size();

  const eye = new THREE.Vector3(),
    look = new THREE.Vector3(),
    aim = new THREE.Vector3(),
    spot = new THREE.Vector3();
  let near = 1,
    clock = 0,
    hold = 0,
    shake = 0,
    knock = 1,
    punch = 0,
    wide = 0,
    duel = 0,
    turned = 0;
  const pivot = new THREE.Vector3(START.x, 1.4, START.z),
    ease = (rate, dt) => 1 - Math.exp(-rate * dt);
  function film(dt) {
    let lens = 48,
      tilt = 0;
    shake *= Math.exp(-dt * 9);
    punch *= Math.exp(-dt * 11);
    if (playing) lens = show.camera(eye, look).lens;
    else {
      const turning = (on('ArrowRight') ? -1 : 0) + (on('ArrowLeft') ? 1 : 0),
        tilting = (on('ArrowUp') ? -1 : 0) + (on('ArrowDown') ? 1 : 0);
      view.yaw += turning * 2.3 * dt;
      view.pitch = Math.min(1.1, Math.max(-0.12, view.pitch + tilting * 1.3 * dt));
      view.idle = turning || tilting ? 0 : view.idle + dt;
      // left alone it comes round behind him by itself, but never when he runs towards it
      const off = Math.atan2(Math.sin(hero.yaw + Math.PI - view.yaw), Math.cos(hero.yaw + Math.PI - view.yaw));
      if (view.idle > 1 && hero.speed > 2 && Math.abs(off) < 2.2) view.yaw += off * Math.min(1, dt * 0.9);
      // the camera trails him with weight, goes back and opens up when he runs, steps aside in a fight, and every cut knocks it
      const fast = Math.min(1, Math.max(0, (hero.speed - 2.6) / 2.9));
      wide = THREE.MathUtils.lerp(wide, fast, ease(3.2, dt));
      duel = THREE.MathUtils.lerp(duel, motion.attacking ? 1 : 0, ease(motion.attacking ? 5 : 1.6, dt));
      if (Math.hypot(pivot.x - hero.p.x, pivot.z - hero.p.z) > 4) pivot.set(hero.p.x, hero.p.y + 1.4, hero.p.z);
      const trail = ease(11 - 3.5 * fast, dt);
      pivot.x += (hero.p.x - pivot.x) * trail;
      pivot.z += (hero.p.z - pivot.z) * trail;
      pivot.y += (hero.p.y + 1.4 + motion.sword.body.hop * 0.62 - pivot.y) * ease(hero.onGround ? 7 : 4.5, dt);
      const aside = 0.3 + duel * 0.5;
      look.set(pivot.x + Math.cos(view.yaw) * aside, pivot.y, pivot.z - Math.sin(view.yaw) * aside);
      lens = 48 + wide * 10 - Math.abs(punch) * 4;
      tilt =
        Math.max(-0.03, Math.min(0.03, (-(view.yaw - turned) / Math.max(dt, 1e-3)) * 0.006 * (1 + fast))) +
        punch * 0.045;
      turned = view.yaw;
      const back = view.back * (1 + wide * 0.16 + duel * 0.12 + motion.sword.body.hop * 0.16),
        flat = Math.cos(view.pitch) * back;
      aim.set(
        look.x + Math.sin(view.yaw) * flat,
        Math.max(0.35, look.y + Math.sin(view.pitch) * back),
        look.z + Math.cos(view.yaw) * flat,
      );
      const free = Math.max(0.16, solids.sight(look, aim));
      near = free < near ? free : near + (free - near) * Math.min(1, dt * 4);
      eye.lerpVectors(look, aim, near);
    }
    if (Math.abs(camera.fov - lens) > 0.01) {
      camera.fov = lens;
      camera.updateProjectionMatrix();
    }
    camera.position.copy(eye);
    camera.position.x += Math.sin(clock * 91) * shake * 0.03;
    camera.position.y += Math.sin(clock * 77 + 1) * shake * 0.03;
    camera.lookAt(look);
    if (tilt) camera.rotateZ(tilt);
    model.visible = eye.distanceTo(look) > 0.7;
    sky.position.copy(eye);
    // the shadow's window moves in whole texels, or its edges would crawl
    const cell = (34 / 2048) * 16;
    spot.set(Math.round(hero.p.x / cell) * cell, 0, Math.round(hero.p.z / cell) * cell);
    sun.target.position.copy(spot);
    sun.position.copy(spot).addScaledVector(SUN, 45);
  }
  function step(real) {
    // a blade that lands stops time for a moment
    hold = Math.max(0, hold - real);
    const dt = hold > 0 ? real * 0.06 : real;
    clock += dt;
    const input = playing ? show.input(dt) : params.has('play') || document.hasFocus() || held.size ? keys() : still;
    pressed.clear();
    hero.update(dt, clock, input);
    wind.update(clock);
    cloth.update(dt);
    for (const e of hero.events) {
      if (e === 'cut') {
        hold = 0.045;
        shake = Math.max(shake, 0.35);
        punch = knock = -knock;
      }
      if (e === 'ring' || e === 'chop') {
        hold = 0.07;
        shake = 0.7;
      }
      if (e === 'slam') {
        hold = 0.09;
        shake = 1;
      }
      if (e === 'quake') {
        hold = 0.13;
        shake = 1.5;
      }
    }
    const { guard, tip } = motion.blade();
    slash.update(dt, guard, tip, motion.attacking || motion.sword.move === 'flick');
    glow.forEach((l, i) => {
      l.intensity = (i ? 2.6 : 9) * (0.92 + 0.08 * Math.sin(clock * 7 + i * 2) * Math.sin(clock * 3.1 + i));
    });
    sky.material.uniforms.uTime.value = clock;
    film(real);
    if (playing && show.over && show.t > 9) reset(true);
  }
  const around = () => {
    camera.updateMatrixWorld();
    forests.forEach((f) => f.update(camera, clock));
    grass.update(camera, hero.p);
    petals.update(camera, clock);
  };
  reset(playing);
  $('load').hidden = true;
  for (let i = 0; i < 30; i++) film(1 / 30);

  // ?play=KeyW:2.2,KeyJ:0.6 holds one key after the other and stops there (KeyW+ShiftLeft:1 for two at once; a + may arrive as a space, -:1 to wait);
  // ?film=12.5 stops the film at that second. &yaw= &pitch= &back= place the camera. With &shot= the picture goes to whoever asked for it
  if (params.has('play') || params.has('film')) {
    if (params.has('film')) {
      playing = true;
      for (let t = 0; t < +params.get('film'); t += 1 / 60) step(1 / 60);
    } else {
      for (const part of params.get('play').split(',')) {
        const [names, seconds] = part.split(':');
        for (const k of names.split(/[+ ]/))
          if (k !== '-') {
            held.add(k);
            pressed.add(k);
            if (k === 'KeyC') shown = showSolids(scene, solids, shown);
          }
        for (let t = 0; t < seconds; t += 1 / 60) step(1 / 60);
        held.clear();
      }
      for (const k of ['yaw', 'pitch', 'back']) if (params.has(k)) view[k] = +params.get(k);
      view.idle = -1e9;
      for (let i = 0; i < 60; i++) film(1 / 60);
    }
    $('keys').hidden = $('hint').hidden = true;
    around();
    picture();
    around();
    picture();
    if (params.has('shot'))
      renderer.domElement.toBlob(async (picture) => {
        const next = await (
          await fetch('/__shot', { method: 'POST', headers: { 'content-type': 'image/png' }, body: picture })
        ).text();
        if (next) location.href = next;
      });
    return void (window.demo = { hero, view, camera });
  }

  // ?speed measures one picture after another, as fast as they come: node examples/demo/speed.mjs
  if (params.has('speed')) {
    const gl = renderer.getContext(),
      wait = () => {
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
      },
      run = (f, n) => {
        f();
        wait();
        const t = performance.now();
        for (let i = 0; i < n; i++) f();
        wait();
        return +((performance.now() - t) / n).toFixed(2);
      };
    ratio = 1;
    size();
    for (let t = 0; t < 14; t += 1 / 60) step(1 / 60);
    for (let i = 0; i < 30; i++) {
      around();
      picture();
    }
    const all = () => {
        around();
        picture();
      },
      out = { size: [innerWidth, innerHeight], picture_ms: run(all, 90), thinking_ms: run(() => step(1 / 60), 120) };
    for (const [name, list] of [
      ['grass', [grass.group]],
      ['trees', forests.map((f) => f.group)],
      ['lamps', glow],
      ['shadows', [sun]],
    ]) {
      const cast = name === 'shadows';
      list.forEach((o) => {
        if (cast) o.castShadow = false;
        else o.visible = false;
      });
      out[`without_${name}_ms`] = run(all, 60);
      list.forEach((o) => {
        if (cast) o.castShadow = true;
        else o.visible = true;
      });
      all();
    }
    renderer.info.autoReset = false;
    renderer.info.reset();
    all();
    Object.assign(out, { triangles: renderer.info.render.triangles, draw_calls: renderer.info.render.calls });
    await fetch('/__file', { method: 'POST', body: JSON.stringify(out) });
    renderer.domElement.toBlob((b) =>
      fetch('/__shot', { method: 'POST', headers: { 'content-type': 'image/png' }, body: b }),
    );
    return;
  }
  let last = performance.now(),
    slow = 0,
    frames = 0,
    since = last,
    fps = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
    last = now;
    step(dt);
    around();
    picture(dt);
    frames++;
    if (now - since > 500) {
      fps = Math.round((frames * 1000) / (now - since));
      since = now;
      frames = 0;
      $('info').textContent = playing
        ? ''
        : `${fps} pictures a second${shown ? `\nx ${hero.p.x.toFixed(1)}  y ${hero.p.y.toFixed(2)}  z ${hero.p.z.toFixed(1)}` : ''}`;
      // a weak machine gets a coarser picture instead of a slow one
      slow = !document.hidden && fps < 45 ? slow + 1 : 0;
      if (slow > 5 && ratio > 0.65) {
        ratio *= 0.8;
        slow = 0;
        size();
      }
    }
  }
  requestAnimationFrame(frame);
  if (import.meta.env.DEV)
    window.demo = {
      hero,
      show,
      motion,
      view,
      camera,
      renderer,
      scene,
      grass,
      forests,
      step,
      draw() {
        around();
        picture();
      },
      get fps() {
        return fps;
      },
    };
}

function showSolids(scene, solids, shown) {
  if (shown) {
    scene.remove(shown);
    return null;
  }
  const points = [];
  for (const [a, b, c, d, e, f] of solids.boxes)
    for (const [p, q] of [
      [
        [a, b, c],
        [d, b, c],
      ],
      [
        [a, b, f],
        [d, b, f],
      ],
      [
        [a, e, c],
        [d, e, c],
      ],
      [
        [a, e, f],
        [d, e, f],
      ],
      [
        [a, b, c],
        [a, e, c],
      ],
      [
        [d, b, c],
        [d, e, c],
      ],
      [
        [a, b, f],
        [a, e, f],
      ],
      [
        [d, b, f],
        [d, e, f],
      ],
      [
        [a, b, c],
        [a, b, f],
      ],
      [
        [d, b, c],
        [d, b, f],
      ],
      [
        [a, e, c],
        [a, e, f],
      ],
      [
        [d, e, c],
        [d, e, f],
      ],
    ])
      points.push(...p, ...q);
  for (const cell of solids.cells.values())
    for (const [x, y, z, r] of cell)
      for (let k = 0; k < 10; k++)
        for (const n of [k, k + 1]) points.push(x + Math.sin(n * 0.6283) * r, y, z + Math.cos(n * 0.6283) * r);
  const lines = new THREE.LineSegments(
    new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(points, 3)),
    new THREE.LineBasicMaterial({ color: 0x35ffd0, fog: false }),
  );
  scene.add(lines);
  return lines;
}

start().catch((e) => {
  if (params.has('shot'))
    fetch('/__shot', { method: 'POST', headers: { 'content-type': 'text/plain' }, body: e.message });
  $('load').hidden = false;
  $('load').textContent = `Something is missing:\n${e.message}`;
  console.error(e);
});
