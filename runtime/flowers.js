// Flowers that open, sway, fade and let their petals fall: rose, ranunculus, peony, tulip, poppy, anemone, cosmos, daisy, and eucalyptus between them. Every petal is a curved leaf on its own hinge; one kind is one draw call, however many there are.
//   const bed = createFlowers({ rose: 6, tulip: 4 });  scene.add(bed.object);
//   bed.set('rose', 0, { at: [x, y, z], up: [0, 1, 0], turn: 0, size: 1, open: 0 to 1, fall: 0 to 1, colours: ['#base', '#tip'] })
//       size 1: a head about 1 wide when open. open 0: a bud
//   const b = createBouquet({ most: 15, paper: '#f4b6c2' });  b.fill(['rose', 'tulip', { kind: 'peony', colours: [...] }, 'eucalyptus',
//       ...]);  b.update(seconds)
//       heads on a dome, stems through one hand (at 0, 0, 0), paper round them; about 2.6 high
//   createFlowers(..., { floor: 0, fine: 1 })      floor: where fallen petals lie; fine: 2 or 3 for one flower that fills the screen
//   PALETTE   good pairs of colours for each kind. Petals let light through: put a light behind them (studio.rim), they glow
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const { sin, cos, PI, min, max, abs, floor, sqrt, pow } = Math,
  GOLD = PI * (3 - sqrt(5)),
  V = (x, y, z) => new THREE.Vector3(x, y, z),
  dice = (s) => () => (s = (s * 16807 + 7) % 2147483647) / 2147483647;
export const PALETTE = {
  rose: [
    ['#e8435a', '#ff8b8f'],
    ['#f6b9a6', '#ffe3d6'],
    ['#c2183c', '#ea3a55'],
  ],
  ranunculus: [
    ['#ff9a3d', '#ffc56b'],
    ['#ff6f61', '#ffa892'],
    ['#ffd84d', '#fff0a0'],
  ],
  peony: [
    ['#e85c95', '#ffc1d8'],
    ['#f7d9e4', '#ffffff'],
  ],
  tulip: [
    ['#ffb82e', '#ff5a36'],
    ['#f4e04a', '#fff3a6'],
    ['#7b2d8e', '#c06ad0'],
  ],
  poppy: [
    ['#7a0d14', '#ff3b26'],
    ['#ff7a2e', '#ffb25e'],
  ],
  anemone: [
    ['#e9ecff', '#ffffff'],
    ['#4a35c9', '#8b7bff'],
  ],
  cosmos: [
    ['#d23a8c', '#ff8cc6'],
    ['#ffffff', '#ffe6f3'],
  ],
  daisy: [['#ffffff', '#ffffff']],
  eucalyptus: [['#5f8f7c', '#a9cdb9']],
};
// rings of petals: n how many, r how far from the middle, y how high, shut and wide the two angles (0 upright, 1.57 flat), l and w the
//     size, cup how round, curl how the tip bends (minus: inwards), wave the ruffle, tip how pointed
const KINDS = {
  rose: {
    spiral: 38,
    make: (t) => ({
      r: 0.02 + 0.1 * t,
      y: 0.1 - 0.13 * t,
      shut: -0.1 + 0.32 * t,
      wide: 0.02 + 1.32 * pow(t, 1.35),
      l: 0.26 + 0.2 * t,
      w: 0.15 + 0.2 * t,
      cup: 1.35 - 0.75 * t,
      curl: -0.5 + 1.75 * t,
      wave: 0.012 + 0.02 * t,
      tip: 0.2,
    }),
  },
  ranunculus: {
    spiral: 60,
    make: (t) => ({
      r: 0.015 + 0.12 * t,
      y: 0.12 - 0.16 * t,
      shut: -0.25 + 0.4 * t,
      wide: -0.18 + 1.35 * pow(t, 1.15),
      l: 0.2 + 0.2 * t,
      w: 0.12 + 0.17 * t,
      cup: 1.5 - 0.8 * t,
      curl: -0.95 + 0.85 * t,
      wave: 0.006,
      tip: 0,
    }),
  },
  peony: {
    spiral: 56,
    make: (t, r) => ({
      r: 0.02 + 0.13 * t,
      y: 0.12 - 0.17 * t,
      shut: -0.2 + 0.4 * t,
      wide: 0.12 + 1.35 * pow(t, 1.2) + (r() - 0.5) * 0.26,
      l: 0.27 + 0.2 * t,
      w: 0.14 + 0.2 * t,
      cup: 1.1 - 0.5 * t,
      curl: -0.65 + 0.8 * t + (r() - 0.5) * 0.4,
      wave: 0.045 + 0.03 * r(),
      tip: -0.25,
    }),
  },
  tulip: {
    rings: [
      [3, 0],
      [3, 1],
    ],
    make: (t, r, k) => ({
      r: 0.075 + 0.025 * k,
      y: 0,
      shut: 0.02,
      wide: 0.42 + 0.12 * k,
      l: 0.68,
      w: 0.29,
      cup: 1.25,
      curl: -0.42,
      wave: 0.008,
      tip: 0.55,
    }),
    heart: 'pistil',
  },
  poppy: {
    rings: [
      [3, 0],
      [3, 1],
    ],
    make: (t, r, k) => ({
      r: 0.05,
      y: 0.02 - 0.02 * k,
      shut: 0.05,
      wide: 0.95 + 0.25 * k,
      l: 0.52,
      w: 0.4,
      cup: 0.85,
      curl: 0.12,
      wave: 0.05,
      tip: -0.35,
    }),
    heart: 'poppy',
  },
  anemone: {
    rings: [
      [5, 0],
      [5, 1],
    ],
    make: (t, r, k) => ({
      r: 0.06,
      y: 0.01 - 0.02 * k,
      shut: 0.05,
      wide: 1.12 + 0.2 * k,
      l: 0.45,
      w: 0.2,
      cup: 0.5,
      curl: -0.18,
      wave: 0.012,
      tip: 0.15,
    }),
    heart: 'dark',
  },
  cosmos: {
    rings: [[8, 0]],
    make: () => ({
      r: 0.075,
      y: 0,
      shut: 0.1,
      wide: 1.36,
      l: 0.44,
      w: 0.175,
      cup: 0.25,
      curl: 0.05,
      wave: 0.02,
      tip: -0.5,
    }),
    heart: 'gold',
  },
  daisy: {
    rings: [
      [13, 0],
      [13, 1],
    ],
    make: (t, r, k) => ({
      r: 0.13,
      y: 0 - 0.012 * k,
      shut: 0.15,
      wide: 1.42 + 0.1 * k,
      l: 0.36,
      w: 0.062,
      cup: 0.4,
      curl: 0.1,
      wave: 0,
      tip: 0.1,
    }),
    heart: 'gold',
    big: 1.35,
  },
  eucalyptus: { leaves: true },
};
// one petal along +y, its inner side to -z; bent across (cup) and along (curl)
function petal(p, seed, nx = 6, ny = 9) {
  const at = (u, v) => {
    const wide = p.w * 1.06 * pow(v + 0.035, 0.62) * sqrt(max(0, 1 - pow(v, 6.5 - 4.6 * max(0, p.tip)))),
      top = p.tip < 0 ? 1 + p.tip * 0.22 * (1 - abs(u)) * max(0, (v - 0.7) / 0.3) : 1 - 0.12 * u * u * v,
      a = p.curl * v * v;
    let x = u * wide,
      y = 0,
      z = 0;
    const n = 7;
    for (let i = 0; i < n; i++) {
      const q = p.curl * (((i + 0.5) / n) * v) ** 2;
      y += (cos(q) * v * p.l * top) / n;
      z += (sin(q) * v * p.l * top) / n;
    }
    const deep = ((p.cup * x * x) / (p.w || 1)) * (1.2 - 0.35 * v);
    z -= deep * cos(a);
    y += deep * sin(a);
    z += p.wave * v * v * sin(u * 7 + seed * 9) * (0.4 + abs(u));
    return [x, y, z];
  };
  const pos = [],
    nor = [],
    tone = [],
    index = [],
    a = V(0, 0, 0),
    b = V(0, 0, 0);
  for (let j = 0; j <= ny; j++)
    for (let i = 0; i <= nx; i++) {
      const u = (i / nx) * 2 - 1,
        v = 1 - pow(1 - j / ny, 1.75),
        e = 0.02,
        c = at(u, v),
        du = at(u + e, v),
        dv = at(u, min(1, v + e)),
        dw = at(u, max(0, v - e));
      pos.push(...c);
      a.set(du[0] - c[0], du[1] - c[1], du[2] - c[2]);
      if (a.length() < 1e-7) a.set(1, 0, 0);
      b.set(dv[0] - dw[0], dv[1] - dw[1], dv[2] - dw[2]);
      a.cross(b).normalize();
      nor.push(a.x, a.y, a.z);
      tone.push(v, u);
      if (i && j) {
        const q = j * (nx + 1) + i;
        index.push(q - nx - 2, q - nx - 1, q, q - nx - 2, q, q - 1);
      }
    }
  return { pos, nor, tone, index };
}
function head(kind, fine = 1) {
  const K = KINDS[kind],
    r = dice(kind.length * 77 + kind.charCodeAt(1)),
    P = { pos: [], nor: [], tone: [], hinge: [], swing: [], index: [] },
    put = (g, hinge, swing, tone) => {
      const from = P.pos.length / 3;
      P.pos.push(...g.pos);
      P.nor.push(...g.nor);
      P.tone.push(...(tone ?? g.tone));
      for (let i = 0; i < g.pos.length / 3; i++) {
        P.hinge.push(...hinge);
        P.swing.push(...swing);
      }
      for (const i of g.index) P.index.push(from + i);
    };
  const add = (t, phi, k, order) => {
    const p = K.make(t, r, k);
    put(
      petal(p, r(), 6 * fine, 9 * fine),
      [phi, p.r, p.y],
      [
        p.shut + (r() - 0.5) * 0.06,
        p.wide + (r() - 0.5) * 0.08,
        order,
        abs(sin(P.index.length * 12.9898) * 43758.5453) % 1,
      ],
    );
  };
  if (K.leaves) return P;
  if (K.spiral)
    for (let i = 0; i < K.spiral; i++) {
      const t = i / (K.spiral - 1);
      add(t, i * GOLD, 0, 1 - t);
    }
  else
    K.rings.forEach(([n], k) => {
      for (let i = 0; i < n; i++)
        add(0.5, ((i + (k ? 0.5 : 0)) / n) * 2 * PI + (r() - 0.5) * 0.08, k, 1 - (k + i / n) / K.rings.length);
    });
  // the heart: many small knobs; tone above 1 names their colour
  const knob = (x, y, z, s, tone, sy = s, order = -1) => {
    const g = new THREE.IcosahedronGeometry(1, 1),
      p = g.attributes.position,
      pos = [],
      nor = [],
      index = [];
    for (let i = 0; i < p.count; i++) {
      pos.push(p.getX(i) * s + x, p.getY(i) * sy + y, p.getZ(i) * s + z);
      nor.push(p.getX(i), p.getY(i), p.getZ(i));
      index.push(i);
    }
    put({ pos, nor, index }, [0, 0, 0], [0, 0, order, 0.5], Array.from({ length: p.count }, () => [tone, 0]).flat());
  };
  if (K.spiral) knob(0, 0.13, 0, 0.085, 0.55, 0.13, 1); // nobody looks through the middle
  const h = K.heart,
    big = K.big ?? 1;
  if (h === 'gold')
    for (let i = 0; i < 46; i++) {
      const q = sqrt(i / 46),
        a = i * GOLD;
      knob(
        cos(a) * q * 0.1 * big,
        0.035 + (1 - q * q) * 0.045 * big,
        sin(a) * q * 0.1 * big,
        0.019 * big,
        i % 5 ? 2 : 3,
      );
    }
  if (h === 'dark' || h === 'poppy') {
    knob(0, 0.06, 0, h === 'poppy' ? 0.075 : 0.07, h === 'poppy' ? 5 : 4, 0.07);
    for (let i = 0; i < 40; i++) {
      const a = i * GOLD,
        q = 0.11 + (i % 5) * 0.016;
      knob(cos(a) * q, 0.05 + (i % 3) * 0.014, sin(a) * q, 0.013, 4);
    }
  }
  if (h === 'pistil') {
    knob(0, 0.14, 0, 0.035, 5, 0.13);
    for (let i = 0; i < 6; i++) knob(cos((i * PI) / 3) * 0.075, 0.2, sin((i * PI) / 3) * 0.075, 0.014, 4, 0.055);
  }
  // green leaves under it
  for (let i = 0; i < 5; i++) {
    const p = { l: K.spiral ? 0.22 : 0.1, w: 0.05, cup: 0.8, curl: 0.5, wave: 0, tip: 0.9 };
    if (h !== 'poppy' && kind !== 'tulip')
      put(
        petal(p, 0, 2, 4),
        [(i / 5) * 2 * PI, 0.03, -0.04],
        [0.15, 1.75, -1, 0],
        petal(p, 0, 2, 4).tone.map((v, n) => (n % 2 ? v : 6)),
      );
  }
  return P;
}
// a sprig: round leaves in pairs along a twig of length 1.15
function sprig() {
  const P = { pos: [], nor: [], tone: [], hinge: [], swing: [], index: [] },
    r = dice(31);
  for (let i = 0; i < 18; i++) {
    const v = floor(i / 2) / 8,
      p = { l: 0.21 - 0.12 * v, w: 0.12 - 0.065 * v, cup: 0.5, curl: 0.25, wave: 0, tip: -0.05 },
      g = petal(p, 0, 4, 5),
      from = P.pos.length / 3;
    for (let k = 0; k < g.pos.length / 3; k++) {
      P.hinge.push((floor(i / 2) * PI) / 2 + 0.3 * v + (i % 2) * PI, 0.012, -0.95 + v * 1.1);
      P.swing.push(0.75 - 0.4 * v, 1.15 - 0.6 * v + r() * 0.1, -1, r());
    }
    P.pos.push(...g.pos);
    P.nor.push(...g.nor);
    P.tone.push(...g.tone);
    for (const k of g.index) P.index.push(from + k);
  }
  return P;
}
const made = new Map(),
  geometry = (kind, fine) => {
    const key = kind + fine;
    if (!made.has(key)) {
      if (!KINDS[kind]) throw new Error(`flowers: there are ${Object.keys(KINDS).join(', ')}, not ${kind}`);
      const p = KINDS[kind].leaves ? sprig() : head(kind, fine),
        g = new THREE.BufferGeometry();
      for (const [n, s, k] of [
        ['position', 3, 'pos'],
        ['normal', 3, 'nor'],
        ['tone', 2, 'tone'],
        ['hinge', 3, 'hinge'],
        ['swing', 4, 'swing'],
      ])
        g.setAttribute(n, new THREE.Float32BufferAttribute(p[k], s));
      g.setIndex(p.index);
      made.set(key, g);
    }
    return made.get(key);
  };

const MOVE = `
  float hold=aLife.x,lose=aLife.y; float mine=swing.z<0.?1.:smoothstep(0.,1.,clamp(hold*1.7-swing.z*.7,0.,1.));
  float bend=mix(swing.x,swing.y,mine)+(swing.z<0.?0.:.28*smoothstep(.0,.6,lose)*(1.-swing.z));
  bend+=.022*sin(uTime*1.7+hinge.x*3.+aLife.z*6.)*mine;
  float cb=cos(bend),sb=sin(bend),cp=cos(hinge.x),sp=sin(hinge.x);
  vec3 q=vec3(position.x*mix(.8,1.,mine),position.y,position.z*mix(1.5,1.,
      mine)-(swing.z<0.?0.:(1.-mine)*position.y*position.y*.95));
  if(swing.z>=0.){ q.x*=1.-.3*lose; }
  q=vec3(q.x,q.y*cb-q.z*sb,q.y*sb+q.z*cb); q.z+=hinge.y; q.y+=hinge.z; q=vec3(q.x*cp+q.z*sp,q.y,-q.x*sp+q.z*cp);
`,
  // a petal whose time has come sails down in curves and lies on the ground
  FALL = `
    float gone=swing.z<0.?0.:clamp(lose*2.6-.7-(1.-swing.z)*.85-swing.w*.25,0.,2.);
    if(gone>0.){
      vec4 w=modelMatrix*instanceMatrix*vec4(q,1.); vec4 h=modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
      float way=min(gone*gone*3.4,max(0.,h.y-uFloor-.015*swing.w)),k=clamp(way/max(.001,h.y-uFloor),0.,1.);
      vec3 rel=w.xyz-h.xyz;
      float s=sin(gone*7.+swing.w*20.)*.5*(1.-k),size=length(instanceMatrix[0].xyz),yaw=swing.w*40.+hinge.x,
          cy=cos(yaw),sy=sin(yaw);
      vec3 lie=vec3(position.x*cy-(position.y-.2)*sy,.03+abs(position.z)*.45,position.x*sy+(position.y-.2)*cy)*size;
      rel=mix(rel,lie,smoothstep(.15,.95,k)); float a=hinge.x+swing.w*3.;
      w.xyz=h.xyz+rel+vec3(cos(a),0.,sin(a))*(.12*gone+k*(.15+1.15*swing.w))+vec3(cos(a+1.57),0.,
          sin(a+1.57))*s*.35*min(1.,gone*3.);
      w.y-=way; w.y=max(w.y,uFloor+.004+.012*swing.w);
  `;
export function petalMaterial({ through = 0.75, roughness = 0.62, floor = 0 } = {}) {
  const U = { uTime: { value: 0 }, uFloor: { value: floor }, uThrough: { value: through } },
    m = new THREE.MeshPhysicalMaterial({
      roughness,
      side: THREE.DoubleSide,
      sheen: 0.6,
      sheenRoughness: 0.5,
      sheenColor: '#ffffff',
    }),
    patch = (s, depth) => {
      Object.assign(s.uniforms, U);
      s.vertexShader = `
          attribute vec2 tone; attribute vec3 hinge; attribute vec4 swing; attribute vec4 aLife; attribute vec3 aBase;
          attribute vec3 aTip; uniform float uTime,uFloor; varying vec2 vTone; varying vec3 vBase; varying vec3 vTip;
          varying float vOld; \n${s.vertexShader}
        `
        .replace(
          '#include <begin_vertex>',
          `${depth ? MOVE : ''}vec3 transformed=q;vTone=tone;vBase=aBase;vTip=aTip;vOld=aLife.y;`,
        )
        .replace(
          '#include <project_vertex>',
          `
            vec4 mvPosition=viewMatrix*modelMatrix*instanceMatrix*vec4(transformed,1.);
            ${FALL}mvPosition=viewMatrix*w;
            }
            gl_Position=projectionMatrix*mvPosition;
          `,
        );
      if (!depth) {
        s.vertexShader = s.vertexShader.replace(
          '#include <beginnormal_vertex>',
          `
            ${MOVE}vec3 objectNormal=normal;
            objectNormal=vec3(objectNormal.x,objectNormal.y*cb-objectNormal.z*sb,objectNormal.y*sb+objectNormal.z*cb);
            objectNormal=vec3(objectNormal.x*cp+objectNormal.z*sp,objectNormal.y,
                -objectNormal.x*sp+objectNormal.z*cp);
          `,
        );
        s.fragmentShader =
          `varying vec2 vTone;varying vec3 vBase;varying vec3 vTip;varying float vOld;uniform float uThrough;\n${s.fragmentShader}`
            .replace(
              '#include <color_fragment>',
              `
                vec3 petal=mix(vBase,vTip,smoothstep(.08,.95,vTone.x));
                float vein=sin(vTone.y*(16.+10.*vTone.x)+sin(vTone.x*5.)*.6); petal*=1.-.055*vein*vTone.x;
                petal*=mix(.62,1.,smoothstep(0.,.42,vTone.x));
                petal=mix(petal,petal*vec3(.72,.5,.34),smoothstep(.45,1.,vOld)*(.35+.65*vTone.x)); float hearts=0.;
                if(vTone.x>1.5){
                  hearts=1.;
                  petal=vTone.x<2.5?vec3(.95,.55,.04):vTone.x<3.5?vec3(1.,.72,.12):vTone.x<4.5?vec3(.018,.014,
                      .03):vTone.x<5.5?vec3(.42,.56,.16):vec3(.12,.3,.09);
                }
                diffuseColor.rgb=petal;
              `,
            )
            .replace(
              '#include <lights_fragment_end>',
              `
                #include <lights_fragment_end>\n#if NUM_DIR_LIGHTS>0\nif(hearts<.5){for(int i=0;i<NUM_DIR_LIGHTS;i++){vec3 L=directionalLights[i].direction;float b=pow(clamp(dot(-normal,L)*.6+.4,0.,1.),1.6);reflectedLight.directDiffuse+=directionalLights[i].color*diffuseColor.rgb*(.4+.6*diffuseColor.rgb)*b*uThrough*.32;}}\n#endif
              `,
            );
      }
    };
  m.onBeforeCompile = (s) => patch(s, false);
  const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });
  depth.onBeforeCompile = (s) => patch(s, true);
  m.userData.depth = depth;
  m.userData.U = U;
  return m;
}
export function createFlowers(counts, { floor = 0, through, fine = 1 } = {}) {
  const object = new THREE.Group(),
    mat = petalMaterial({ floor, through }),
    parts = {},
    m = new THREE.Matrix4(),
    q = new THREE.Quaternion(),
    t = new THREE.Quaternion(),
    Y = V(0, 1, 0),
    up = V(0, 1, 0),
    zero = new THREE.Matrix4().makeScale(0, 0, 0),
    c = new THREE.Color();
  for (const [kind, n] of Object.entries(counts)) {
    const g = geometry(kind, fine).clone(),
      mesh = new THREE.InstancedMesh(g, mat, n),
      a = {
        life: new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4),
        base: new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3),
        tip: new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3),
      };
    g.setAttribute('aLife', a.life);
    g.setAttribute('aBase', a.base);
    g.setAttribute('aTip', a.tip);
    mesh.customDepthMaterial = mat.userData.depth;
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    for (let i = 0; i < n; i++) {
      mesh.setMatrixAt(i, zero);
      a.life.setXYZW(i, 1, 0, (i * 0.618) % 1, 0);
      const p = PALETTE[kind][i % PALETTE[kind].length];
      c.set(p[0]).toArray(a.base.array, i * 3);
      c.set(p[1]).toArray(a.tip.array, i * 3);
    }
    parts[kind] = {
      mesh,
      a,
      n,
      s: Array.from({ length: n }, () => ({ at: [0, 0, 0], up: [0, 1, 0], turn: 0, size: 0 })),
    };
    object.add(mesh);
  }
  return {
    object,
    parts,
    material: mat,
    set(kind, i, o) {
      const p = parts[kind];
      if (!p || i >= p.n) throw new Error(`flowers: no ${kind} number ${i}`);
      const s = Object.assign(p.s[i], o);
      q.setFromUnitVectors(Y, up.set(...s.up).normalize()).multiply(t.setFromAxisAngle(Y, s.turn));
      p.mesh.setMatrixAt(i, m.compose(V(...s.at), q, V(s.size, s.size, s.size)));
      p.mesh.instanceMatrix.needsUpdate = true;
      if (o.open !== undefined) {
        p.a.life.setX(i, o.open);
        p.a.life.needsUpdate = true;
      }
      if (o.fall !== undefined) {
        p.a.life.setY(i, o.fall);
        p.a.life.needsUpdate = true;
      }
      if (o.colours) {
        c.set(o.colours[0]).toArray(p.a.base.array, i * 3);
        c.set(o.colours[1]).toArray(p.a.tip.array, i * 3);
        p.a.base.needsUpdate = p.a.tip.needsUpdate = true;
      }
    },
    hide(kind, i) {
      this.set(kind, i, { size: 0 });
    },
    update(dt) {
      mat.userData.U.uTime.value += dt;
    },
  };
}
// a round stalk along points, thinner to the top
export function stalk(points, { r = 0.018, colour = '#4f8a4b', parts = 14 } = {}) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => V(...p))),
    g = new THREE.TubeGeometry(curve, parts, r, 6, false);
  const c = new THREE.Color(colour),
    n = g.attributes.position.count;
  g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => c.toArray()).flat(), 3));
  return g;
}

export const kinds = Object.keys(KINDS),
  SIZE = {
    rose: 0.62,
    ranunculus: 0.5,
    peony: 0.8,
    tulip: 0.46,
    poppy: 0.62,
    anemone: 0.6,
    cosmos: 0.6,
    daisy: 0.42,
    eucalyptus: 0.95,
  };

// heads on a dome, all stems through one hand, paper and a ribbon. fill() may be called again and again: what stays only moves, what is new opens
export function createBouquet({ most = 15, paper = '#f4b6c2', ribbon = '#ffffff', wrap = true } = {}) {
  const bed = createFlowers(Object.fromEntries(kinds.map((k) => [k, most])), { floor: -99 }),
    object = new THREE.Group(),
    stalks = new THREE.Mesh(
      new THREE.BufferGeometry(),
      new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 }),
    ),
    sheet = new THREE.MeshStandardMaterial({
      color: paper,
      emissive: paper,
      emissiveIntensity: 0.22,
      roughness: 0.88,
      side: THREE.DoubleSide,
    }),
    band = new THREE.MeshStandardMaterial({ color: ribbon, roughness: 0.45, side: THREE.DoubleSide }),
    list = [];
  object.add(bed.object, stalks);
  stalks.castShadow = stalks.receiveShadow = true;
  if (wrap) {
    const p = [],
      ix = [],
      N = 120,
      R = 16;
    for (let j = 0; j <= R; j++)
      for (let i = 0; i <= N; i++) {
        const v = j / R,
          a = (i / N) * 2 * PI,
          front = pow(max(0, cos(a)), 2),
          corner = pow(abs(sin(a * 1.5 + 0.6)), 3),
          high = 1.16 - 0.36 * front + 0.2 * corner,
          y = v < 0.22 ? -0.52 * (1 - v / 0.22) : ((v - 0.22) / 0.78) * high,
          k = v < 0.22 ? 1 - v / 0.22 : (v - 0.22) / 0.78,
          r = v < 0.22 ? 0.105 + 0.3 * pow(k, 1.3) : 0.105 + 0.82 * pow(k, 0.92),
          fold = (0.018 + 0.05 * k) * (abs((((a * 11) / (2 * PI)) % 1) - 0.5) * 4 - 1) * min(1, k * 4);
        p.push(sin(a) * (r + fold), y, cos(a) * (r + fold));
        if (i && j) {
          const q = j * (N + 1) + i;
          ix.push(q - N - 2, q - N - 1, q, q - N - 2, q, q - 1);
        }
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.setIndex(ix);
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, sheet);
    m.castShadow = m.receiveShadow = true;
    object.add(m);
    const strip = (points, wide) => {
      const c = new THREE.CatmullRomCurve3(points.map((q) => V(...q))),
        q = [],
        x = [];
      for (let i = 0; i <= 30; i++) {
        const o = c.getPoint(i / 30),
          w = wide * (0.55 + 0.45 * sin((i / 30) * PI));
        q.push(o.x, o.y - w, o.z, o.x, o.y + w, o.z + 0.015);
        if (i) {
          const n = i * 2;
          x.push(n - 2, n - 1, n, n - 1, n + 1, n);
        }
      }
      const h = new THREE.BufferGeometry();
      h.setAttribute('position', new THREE.Float32BufferAttribute(q, 3));
      h.setIndex(x);
      h.computeVertexNormals();
      return h;
    };
    const ring = Array.from({ length: 13 }, (_, i) => [
      sin((i / 12) * 2 * PI) * 0.135,
      0,
      cos((i / 12) * 2 * PI) * 0.135,
    ]);
    for (const l of [
      ring,
      [
        [0, 0, 0.15],
        [0.16, 0.13, 0.25],
        [0.36, 0.1, 0.2],
        [0.3, -0.03, 0.2],
        [0, 0, 0.17],
      ],
      [
        [0, 0, 0.15],
        [-0.16, 0.13, 0.25],
        [-0.36, 0.1, 0.2],
        [-0.3, -0.03, 0.2],
        [0, 0, 0.17],
      ],
      [
        [0, 0, 0.16],
        [0.1, -0.2, 0.33],
        [0.13, -0.5, 0.42],
        [0.24, -0.78, 0.4],
      ],
      [
        [0, 0, 0.16],
        [-0.08, -0.22, 0.34],
        [-0.17, -0.46, 0.4],
        [-0.15, -0.7, 0.44],
      ],
    ]) {
      const b = new THREE.Mesh(strip(l, 0.048), band);
      b.castShadow = true;
      object.add(b);
    }
  }
  const place = (i, n, green) => {
    const t = sqrt((i + 0.5) / max(n, 3)),
      a = i * GOLD + 0.4,
      tilt = min(0.72, 0.16 + 0.125 * sqrt(n)) * t * (green ? 1.12 : 1),
      d = V(sin(a) * sin(tilt), cos(tilt), cos(a) * sin(tilt)),
      l = 1.66 - 0.2 * t * t + (green ? 0.2 : 0);
    return { at: d.clone().multiplyScalar(l), up: V(d.x * 1.35, d.y, d.z * 1.35 + 0.12).normalize() };
  };
  let time = 0;
  const own = {
    object,
    bed,
    list,
    sheet,
    band,
    fill(stems) {
      const wish = stems.slice(0, most).map((s) => (typeof s === 'string' ? { kind: s } : s)),
        next = [],
        used = {};
      const flowers = wish.filter((s) => s.kind !== 'eucalyptus'),
        greens = wish.filter((s) => s.kind === 'eucalyptus'),
        all = [...flowers, ...greens];
      for (const o of list) o.stay = false;
      all.forEach((s, i) => {
        const old = list.find(
            (o) => !o.stay && o.kind === s.kind && (!s.colours || String(o.colours) === String(s.colours)),
          ),
          green = s.kind === 'eucalyptus',
          to = green
            ? place(flowers.length ? i - flowers.length + max(4, flowers.length * 0.55) : i, max(all.length, 5), true)
            : place(i, max(all.length, 3), false),
          o = old ?? {
            kind: s.kind,
            colours: s.colours,
            at: to.at.clone().multiplyScalar(0.72),
            up: to.up.clone(),
            size: 0,
            open: 0.1,
            turn: i * 2.1,
            wish: s.size ?? 1,
          };
        o.stay = true;
        o.to = to;
        next.push(o);
      });
      list.splice(0, list.length, ...next);
      for (const o of list) {
        used[o.kind] = (used[o.kind] ?? -1) + 1;
        o.i = used[o.kind];
        if (o.colours) bed.set(o.kind, o.i, { colours: o.colours });
        else {
          const p = PALETTE[o.kind];
          o.colours = p[o.i % p.length];
          bed.set(o.kind, o.i, { colours: o.colours });
        }
      }
      for (const k of kinds) bed.parts[k].mesh.count = (used[k] ?? -1) + 1;
      own.busy = 1.6;
      return own;
    },
    busy: 0,
    update(dt) {
      time += dt;
      bed.update(dt);
      const k = 1 - Math.exp(-(dt || 1) * 5);
      for (const o of list) {
        o.at.lerp(o.to.at, k);
        o.up.lerp(o.to.up, k).normalize();
        o.size += (SIZE[o.kind] * 1.12 * o.wish - o.size) * k;
        o.open += (1 - o.open) * k * 0.6;
        bed.set(o.kind, o.i, {
          at: o.at.toArray(),
          up: o.up.toArray(),
          turn: o.turn + sin(time * 0.6 + o.turn) * 0.04,
          size: o.size,
          open: o.open,
        });
      }
      if (own.busy > 0) {
        own.busy -= dt || 2;
        const g = list.map((o) =>
          stalk(
            [
              o.at.toArray(),
              o.at
                .clone()
                .multiplyScalar(0.55)
                .add(V(0, -0.04, 0))
                .toArray(),
              [o.at.x * 0.03, 0, o.at.z * 0.03],
              [-o.at.x * 0.3, -0.62 - 0.1 * sin(o.turn * 7), -o.at.z * 0.3],
            ],
            {
              r: o.kind === 'eucalyptus' ? 0.011 : 0.017,
              colour: o.kind === 'eucalyptus' ? '#7d8f7a' : '#4f8a4b',
              parts: 12,
            },
          ),
        );
        stalks.geometry.dispose();
        stalks.geometry = g.length ? mergeGeometries(g) : new THREE.BufferGeometry();
        stalks.visible = g.length > 0;
      }
      return own;
    },
  };
  return own;
}
