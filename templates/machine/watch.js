// A mechanical watch made only of numbers, and it runs: spring, wheels, escapement and balance turn as in a real one, and the hands show the time.
//   const watch = await createWatch(); scene.add(watch.object); watch.set({ apart: 0.5, train: 0, pace: 1, bare: 0 }, dt);
// apart: 0 closed, 1 every part on its own. train: 1 brings the wheels back together while the rest stays away. clear: 1 slides the wheels
//     away that hide the tick. pace: 1 real time, 0.1 slow motion. bare: 0 to 1, how much of it is shown as bare triangles
// 1 unit is 40 mm. The face looks along +z, twelve o'clock is +y
import * as THREE from 'three';
import {
  at,
  bar,
  circle,
  disc,
  join,
  lathe,
  mesh,
  minus,
  move,
  pinion,
  pitch,
  poured,
  rod,
  slab,
  soft,
  spiral,
  wheel,
  windows,
} from '../../runtime/cut.js';

const { PI, sin, cos, floor, hypot, atan2, min, max } = Math,
  V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z),
  clamp = (x) => min(1, max(0, x)),
  ease = (t) => t * t * t * (t * (t * 6 - 15) + 10);
const dice = (seed) => () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  },
  rad = PI / 180;

// where the axles stand. The distances follow from the teeth: half of both, times their size
const THIRD = at(0, pitch(80, 0.1556) + pitch(10, 0.1556)),
  BARREL = at(130, pitch(78, 0.17) + pitch(12, 0.17)),
  ESCAPE = at(-62, pitch(72, 0.14) + pitch(6, 0.14)),
  BALANCE = [-4.2, -8.75];
const LINE = atan2(BALANCE[1] - ESCAPE[1], BALANCE[0] - ESCAPE[0]),
  PALLET = at(LINE / rad, 3.15, ...ESCAPE),
  BEATS = 6; // six ticks a second: 21,600 an hour

// ---- what it is made of. One shader for all metals: brushed, turned, striped, pearled or polished, worked out in millimetres
const FINISH = { polished: 0, brushed: 1, turned: 2, stripes: 3, pearls: 4, side: 5 };
function metal(color, roughness, finish = 'polished', more = {}) {
  const f = FINISH[finish],
    m = new THREE.MeshPhysicalMaterial({
      color,
      roughness,
      metalness: 1,
      anisotropy: f === 4 ? 0.6 : f ? 0.75 : 0,
      ...more,
    });
  m.defines = { ...m.defines, FINISH: f };
  m.customProgramCacheKey = () => `metal${f}${m.anisotropy > 0}`;
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vP,vL,vA,vB,vC;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
      {vP=position;vL=normal;mat3 q=mat3(modelViewMatrix);
      #ifdef USE_INSTANCING
      q=q*mat3(instanceMatrix);
      #endif
      vA=q[0];vB=q[1];vC=q[2];}`,
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `
          #include <common>
          varying vec3 vP,vL,vA,vB,vC; vec3 gT; float gOn;
          float h1(float x){ return fract(sin(x*91.345)*47453.5453); }
          float n1(float x){ float i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(h1(i),h1(i+1.),f); }
          // fine lines, only as long as the screen can show them
          float hair(float x){
            float w=fwidth(x);
            return (n1(x*14.)-.5)*(1.-smoothstep(.02,.09,w))+(n1(x*4.)-.5)*.7*(1.-smoothstep(.08,.35,w));
          }
        `,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `
          #include <normal_fragment_maps>
          {
            vec3 d=vec3(0.); gT=vec3(1.,0.,0.); gOn=smoothstep(.93,.98,abs(vL.z)); float r=length(vP.xy);
            vec2 o=r>1e-4?vP.xy/r:vec2(1.,0.);
            #if FINISH==1
            gT=vec3(0.,1.,0.); d.x=hair(vP.x)*.05;
            #elif FINISH==2
            gT=vec3(-o.y,o.x,0.); d.xy=o*hair(r)*.10;
            #elif FINISH==3
            vec2 u=vec2(.819,.574); float k=dot(vP.xy,u)/1.9,e=fract(k)-.5; gT=vec3(-u.y,u.x,0.);
            d.xy=u*(e*.30+hair(dot(vP.xy,u))*.05); float w=fwidth(k); d.xy*=1.-smoothstep(.25,.7,w);
            #elif FINISH==4
            // small round marks, each lying a little over the last, turned into the metal with a peg
            float w=fwidth(vP.x)+fwidth(vP.y); vec2 g=vec2(0.);
            for(int k=0;k<6;k++){
              vec2 c=vP.xy/1.5,s=vec2(mod(float(k),2.)*.5,floor(float(k)*.5)*.3333); c-=s; vec2 e=(fract(c)-.5);
              if(dot(e,e)<.145)g=e;
            }
            float l=length(g); vec2 v=g/max(l,.001);
            d.xy=(v*sin(l*90.)*.025*(1.-smoothstep(.02,.07,w))+v*.012)*(1.-smoothstep(.25,1.,w));
            gT=vec3(-v.y,v.x,0.);
            #elif FINISH==5
            gT=vec3(-o.y,o.x,0.); gOn=1.; d.z=hair(vP.z)*.12;
            #endif
            normal=normalize(normal+(normalize(vA)*d.x+normalize(vB)*d.y+normalize(vC)*d.z)*gOn);
          }
        `,
      )
      .replace(
        '#include <lights_physical_fragment>',
        `
          #include <lights_physical_fragment>
          #ifdef USE_ANISOTROPY
          {
            vec3 t=normalize(normalize(vA)*gT.x+normalize(vB)*gT.y+normalize(vC)*gT.z);
            t=normalize(t-normal*dot(t,normal)); material.anisotropy*=gOn; material.roughness*=mix(.55,1.,gOn);
            material.alphaT=mix(pow2(material.roughness),1.,pow2(material.anisotropy)); material.anisotropyT=t;
            material.anisotropyB=cross(normal,t);
          }
          #endif
        `,
      );
  };
  return m;
}
// clear glass shows only what it mirrors: the picture behind it stays as it is
function glass() {
  const m = new THREE.MeshPhysicalMaterial({
    color: 0x05070a,
    roughness: 0.02,
    metalness: 0,
    transparent: true,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
    ior: 1.77,
    envMapIntensity: 1,
  });
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <dithering_fragment>',
      '#include <dithering_fragment>\ngl_FragColor.rgb*=.8;gl_FragColor.a=clamp(max(gl_FragColor.r,max(gl_FragColor.g,gl_FragColor.b))*.9+.015,0.,1.);',
    );
  };
  return m;
}

export async function createWatch({
  now = () => {
    const d = new Date();
    return d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds() + d.getMilliseconds() / 1000;
  },
} = {}) {
  const object = new THREE.Group(),
    body = new THREE.Group(),
    next = dice(77),
    cut = [new THREE.Plane(V(-1, 0, 0), 99)],
    rest = [new THREE.Plane(V(1, 0, 0), -99)];
  body.scale.setScalar(1 / 40);
  object.add(body);
  const M = {
      steel: metal(0xc2c6cc, 0.16),
      brushed: metal(0xb4b8bf, 0.3, 'brushed'),
      side: metal(0x94989f, 0.3, 'side'),
      turned: metal(0xc6cad0, 0.24, 'turned'),
      stripes: metal(0xc3c5c8, 0.24, 'stripes'),
      pearls: metal(0x73767c, 0.3, 'pearls'),
      gold: metal(0xe3ae52, 0.2, 'turned'),
      goldStripes: metal(0xdda54a, 0.22, 'stripes'),
      rose: metal(0xeaa27c, 0.22, 'turned'),
      blue: metal(0x1637b8, 0.14),
      dial: metal(0x12305f, 0.3, 'turned', { clearcoat: 1, clearcoatRoughness: 0.03 }),
      spring: metal(0x2a4fd0, 0.2),
      white: metal(0xf4f6f8, 0.45, 'polished', { metalness: 0.1 }),
      pale: metal(0xf1f3f5, 0.3, 'polished', { metalness: 0.75 }),
      ruby: new THREE.MeshPhysicalMaterial({
        color: 0xb0062e,
        roughness: 0.06,
        clearcoat: 1,
        clearcoatRoughness: 0.02,
        emissive: 0x4a0010,
      }),
      glass: glass(),
    },
    wire = new THREE.MeshBasicMaterial({
      color: 0x8fd0ff,
      wireframe: true,
      transparent: true,
      opacity: 0.2,
      depthWrite: false,
      clippingPlanes: rest,
    });
  for (const m of Object.values(M)) m.clippingPlanes = cut;
  const uTwist = { value: 0 };
  {
    const old = M.spring.onBeforeCompile;
    M.spring.customProgramCacheKey = () => 'hairspring';
    M.spring.onBeforeCompile = (s) => {
      old(s);
      s.uniforms.uTwist = uTwist;
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nattribute float aAlong;uniform float uTwist;')
        .replace(
          '#include <project_vertex>',
          '{float a=uTwist*(1.-aAlong),c=cos(a),s=sin(a);transformed.xy=mat2(c,s,-s,c)*transformed.xy;}\n#include <project_vertex>',
        );
    };
  }

  const parts = [],
    sets = [],
    wires = [];
  let count = 0,
    triangles = 0;
  const shadow = (m) => {
    m.castShadow = m.receiveShadow = m.material !== M.glass;
    return m;
  };
  // one part: pieces that never leave each other. home: its axle. fly: where it goes when the watch is open. when: the part of the way on
  //     which it travels
  function part(name, pieces, home, fly, when, { train = false, tip = 0, turn = null, tilt = null, number = 1 } = {}) {
    const node = new THREE.Group(),
      spin = new THREE.Group();
    node.add(spin);
    for (const [g, m] of pieces) {
      const o = shadow(new THREE.Mesh(g, m));
      spin.add(o);
      triangles += g.index.count / 3;
      if (m !== M.glass) {
        const w = new THREE.Mesh(g, wire);
        w.visible = false;
        spin.add(w);
        wires.push(w);
      }
    }
    body.add(node);
    count += number;
    const p = {
      name,
      node,
      spin,
      home: V(...home),
      fly: V(...fly),
      when,
      train,
      tip,
      turn,
      axis: tilt ? V(...tilt).normalize() : V(1, 0, 0),
    };
    parts.push(p);
    return p;
  }
  // many of the same: drawn in one go. each: { home, fly, when, turn: how far it unscrews, base: how it lies }
  function many(name, pieces, list, { train = false } = {}) {
    const meshes = pieces.map(([g, m]) => {
      const o = shadow(new THREE.InstancedMesh(g, m, list.length));
      o.frustumCulled = false;
      triangles += (g.index.count / 3) * list.length;
      const w = new THREE.InstancedMesh(g, wire, list.length);
      w.instanceMatrix = o.instanceMatrix;
      w.visible = false;
      w.frustumCulled = false;
      wires.push(w);
      body.add(o, w);
      return o;
    });
    count += list.length;
    sets.push({
      name,
      meshes,
      train,
      list: list.map((i) => ({
        base: new THREE.Quaternion(),
        size: 1,
        turn: 0,
        axis: V(0, 0, 1),
        ...i,
        home: V(...i.home),
        fly: V(...i.fly),
      })),
    });
  }
  const breathe = () => new Promise((go) => setTimeout(go));

  // ---- the works
  const Z = { barrel: -0.2, escape: 0.1, third: 0.45, centre: 0.75, balance: 1.15, fourth: 1.32, bridge: 1.75 };
  part(
    'Main plate',
    [
      [
        slab(
          circle(14.4),
          [
            circle(0.7),
            circle(0.7, ...THIRD),
            circle(0.6, ...ESCAPE),
            circle(0.7, ...BALANCE),
            circle(1.6, ...BARREL),
            circle(2.6, 7.6, 8.2),
            circle(1.5, -10.6, -3.4),
          ],
          -1.6,
          -0.4,
          0.1,
        ),
        M.pearls,
      ],
      [
        lathe([
          [14.4, -1.6],
          [15, -1.6],
          [15, -0.9],
          [14.4, -0.9],
        ]),
        M.steel,
      ],
    ],
    [0, 0, 0],
    [0, 0, -4],
    [0.5, 0.9],
    { train: true },
  );
  const third0 = mesh(10, 75, 0),
    centre0 = mesh(10, 80, PI) - (third0 * 10) / 80,
    wayB = 130 * rad,
    barrel0 = mesh(12, 78, wayB) - (centre0 * 12) / 78,
    wayE = -62 * rad,
    escape0 = mesh(72, 6, wayE);
  part(
    'Mainspring barrel',
    [
      [
        join([
          wheel(78, 0.17, Z.barrel, 0.24, { arms: 1, hub: 0.5, rim: 4.9, width: 1, hole: 0.45 }),
          lathe([
            [5.1, Z.barrel + 0.24],
            [5.5, Z.barrel + 0.24],
            [5.5, 0.6],
            [5.1, 0.6],
            [5.1, Z.barrel + 0.24],
          ]),
        ]),
        M.gold,
      ],
    ],
    [...BARREL, 0],
    [0, 0, 3],
    [0.68, 0.98],
    { train: true, turn: (g) => barrel0 - (g.centre * 12) / 78 },
  );
  part('Mainspring', [[spiral(0.9, 4.9, 11, 0.08, 0.5, 0.07), M.steel]], [...BARREL, 0], [0, 0, 7], [0.64, 0.95], {
    train: true,
    turn: (g) => barrel0 - (g.centre * 12) / 78,
  });
  part(
    'Barrel lid',
    [
      [
        slab(circle(5.45), [circle(0.45), ...[0, 120, 240].map((a) => circle(0.9, ...at(a, 3.2)))], 0.6, 0.72, 0.04),
        M.gold,
      ],
      [rod(0.44, -0.3, 2.3), M.steel],
    ],
    [...BARREL, 0],
    [0, 0, 11.5],
    [0.6, 0.92],
    { train: true, turn: (g) => barrel0 - (g.centre * 12) / 78 },
  );
  part(
    'Centre wheel',
    [
      [wheel(80, 0.1556, Z.centre, 0.18), M.gold],
      [join([pinion(12, 0.17, Z.barrel, 0.75), rod(0.34, -0.7, 1.2)]), M.steel],
    ],
    [0, 0, 0],
    [0, 0, 8],
    [0.62, 0.94],
    { train: true, turn: (g) => centre0 + g.centre },
  );
  await breathe();
  part(
    'Third wheel',
    [
      [wheel(75, 0.16475, Z.third, 0.16), M.gold],
      [join([pinion(10, 0.1556, 0.62, 0.5), rod(0.2, -0.6, 2.1)]), M.steel],
    ],
    [...THIRD, 0],
    [2, 0, 12],
    [0.58, 0.9],
    { train: true, turn: (g) => third0 + g.third },
  );
  part(
    'Seconds wheel',
    [
      [wheel(72, 0.14, Z.fourth, 0.16), M.gold],
      [join([pinion(10, 0.1647, 0.42, 0.24), rod(0.22, 0.3, 3)]), M.steel],
    ],
    [0, 0, 0],
    [0, 0, 16],
    [0.55, 0.88],
    { train: true, turn: (g) => g.fourth },
  );
  const club = [];
  for (let i = 0; i < 15; i++)
    for (const [a, r] of [
      [-7.6, 1.92],
      [-1.4, 2],
      [1.2, 2.4],
      [2, 2.56],
      [4.6, 2.66],
      [5.1, 2.5],
      [4.4, 2],
    ])
      club.push(at(i * 24 + a, r));
  const lock = LINE / rad - 30 - 5.4 - 4.8;
  part(
    'Escape wheel',
    [
      [
        slab(club, [...windows(4, 0.6, 1.55, 0.3), circle(0.16)], Z.escape, Z.escape + 0.14, 0.03).rotateZ(lock * rad),
        M.turned,
      ],
      [join([pinion(6, 0.14, 1.1, 0.5).rotateZ(escape0), rod(0.16, -0.6, 2.1)]), M.steel],
    ],
    [...ESCAPE, 0],
    [3, -2, 9],
    [0.6, 0.9],
    { train: true, turn: (g) => g.escape },
  );
  const fork = soft(
      0.5,
      disc([0, 0], 0.5),
      bar([0, 0], [-0.55, 1.22], 0.3, 0.24),
      bar([0, 0], [-0.55, -1.22], 0.3, 0.24),
      bar([0, 0], [3.35, 0], 0.32, 0.17),
      bar([3.35, 0], [3.98, 0.44], 0.17, 0.11),
      bar([3.35, 0], [3.98, -0.44], 0.17, 0.11),
    ),
    stone = (s) => {
      const g = slab(
        [
          [-0.5, -0.2],
          [0.42, -0.2],
          [0.5, 0.2],
          [-0.5, 0.2],
        ],
        [],
        0,
        0.3,
        0.03,
      );
      g.rotateZ(PI + s * 30 * rad);
      return move(g, -0.92, s * 1.26, Z.escape - 0.05);
    };
  part(
    'Pallet fork',
    [
      [poured(fork, [-1.4, -2, 4.6, 2], Z.escape, Z.escape + 0.2, 0.04, 0.06), M.steel],
      [join([stone(1), stone(-1)]), M.ruby],
      [rod(0.13, -0.6, 1.2), M.steel],
    ],
    [...PALLET, 0],
    [-1.5, -3, 13],
    [0.56, 0.88],
    { train: true, number: 3, turn: (g) => LINE + g.fork },
  );
  part(
    'Balance wheel',
    [
      [
        join([
          slab(circle(4.5), [...windows(3, 0.85, 3.95, 0.5), circle(0.2)], Z.balance, Z.balance + 0.42, 0.06),
          ...Array.from({ length: 12 }, (_, i) => {
            const g = rod(0.2, 0, 0.42, 14);
            g.rotateY(PI / 2);
            g.translate(4.45, 0, Z.balance + 0.21);
            return g.rotateZ((i * 30 + 15) * rad);
          }),
        ]),
        M.rose,
      ],
      [
        join([
          rod(0.16, -0.7, 2.6),
          lathe(
            [
              [0.1, 0.5],
              [0.85, 0.5],
              [0.85, 0.66],
              [0.1, 0.66],
            ],
            40,
          ),
        ]),
        M.steel,
      ],
      [move(rod(0.13, 0.12, 0.6, 14), 0.66, 0, 0), M.ruby],
    ],
    [...BALANCE, 0],
    [-3, -4, 19],
    [0.5, 0.82],
    { train: true, number: 14, turn: (g) => LINE + PI + g.balance },
  );
  part(
    'Hairspring',
    [
      [spiral(0.42, 2.7, 11, 1.95, 0.26, 0.035), M.spring],
      [
        lathe(
          [
            [0.16, 1.9],
            [0.42, 1.9],
            [0.42, 2.2],
            [0.16, 2.2],
          ],
          32,
        ),
        M.gold,
      ],
    ],
    [...BALANCE, 0],
    [-4, -5, 24],
    [0.46, 0.8],
    { train: true },
  );
  await breathe();

  // when the tick is shown, the wheels that lie over it slide away
  for (const [name, x, y, z] of [
    ['Seconds wheel', 21, 15, 3],
    ['Centre wheel', 19, 13, 0],
    ['Third wheel', 14, 12, 0],
  ])
    parts.find((p) => p.name === name).aside = V(x, y, z);

  // ---- the bridges that hold the upper ends of the axles
  const foot = (a, r = 12.9) => at(a, r),
    feet = { barrel: [92, 131, 168], train: [48, -22, -48], cock: [-148] },
    b0 = Z.bridge,
    post = (a, z) => move(rod(0.95, -0.4, z, 28), ...foot(a), 0);
  part(
    'Barrel bridge',
    [
      [
        poured(
          minus(
            soft(
              1.7,
              minus(disc(BARREL, 5.2), disc(BARREL, 4)),
              disc(BARREL, 2.3),
              ...[10, 130, 250].map((a) => bar(BARREL, at(a, 4.6, ...BARREL), 0.65)),
              ...feet.barrel.map((a) => bar(at(a, 9.6), foot(a), 0.9, 1.25)),
              bar(foot(92, 12.6), foot(131, 12.6), 0.7),
              bar(foot(131, 12.6), foot(168, 12.6), 0.7),
            ),
            disc(BARREL, 0.55),
          ),
          [-15, -2, 3, 15],
          b0,
          b0 + 0.55,
          0.14,
        ),
        M.stripes,
      ],
      [join(feet.barrel.map((a) => post(a, b0))), M.steel],
    ],
    [0, 0, 0],
    [-3, 3, 20],
    [0.4, 0.72],
  );
  part(
    'Train bridge',
    [
      [
        poured(
          soft(
            2,
            disc([0, 0], 1.7),
            disc(THIRD, 1.5),
            disc(ESCAPE, 1.35),
            bar([0, 0], THIRD, 0.75),
            bar(THIRD, foot(48), 0.75, 1.2),
            bar(THIRD, foot(-22), 0.75, 1.2),
            bar([0, 0], ESCAPE, 0.7),
            bar(ESCAPE, foot(-48), 0.7, 1.2),
            disc(foot(48), 1.4),
            disc(foot(-22), 1.4),
            disc(foot(-48), 1.4),
          ),
          [-3, -13, 15.4, 12.6],
          b0,
          b0 + 0.55,
          0.14,
        ),
        M.stripes,
      ],
      [join(feet.train.map((a) => post(a, b0))), M.steel],
    ],
    [0, 0, 0],
    [4, 0, 23],
    [0.38, 0.7],
  );
  await breathe();
  part(
    'Balance cock',
    [
      [
        poured(
          soft(2, disc(BALANCE, 1.55), bar(BALANCE, foot(-148), 0.85, 1.7), disc(foot(-148), 1.9)),
          [-15, -11, -1.5, -4],
          2.4,
          2.95,
          0.14,
        ),
        M.stripes,
      ],
      [
        join([
          move(rod(1.5, -0.4, 2.4, 32), ...foot(-148), 0),
          slab(
            [at(40, 1.2, ...BALANCE), at(48, 3.6, ...BALANCE), at(56, 3.6, ...BALANCE), at(80, 1.2, ...BALANCE)],
            [],
            2.96,
            3.1,
            0.03,
          ),
        ]),
        M.steel,
      ],
    ],
    [0, 0, 0],
    [-4, -5, 30],
    [0.36, 0.68],
  );
  part(
    'Ratchet wheel',
    [[wheel(48, 0.14, b0 + 0.58, 0.28, { arms: 1, hub: 0.6, rim: 1.9, width: 0.9, hole: 0.4 }), M.turned]],
    [...BARREL, 0],
    [-3, 3, 25],
    [0.34, 0.66],
  );
  part(
    'Click',
    [
      [
        poured(
          soft(0.5, disc([0, 0], 0.55), bar([0, 0], [1.7, 0.5], 0.4, 0.16)),
          [-1, -1, 2.6, 1.4],
          b0 + 0.58,
          b0 + 0.82,
          0.04,
          0.07,
        ),
        M.blue,
      ],
    ],
    [...at(212, 4.75, ...BARREL), 0],
    [-5, 2, 27],
    [0.33, 0.64],
  );

  // ---- face and hands
  part(
    'Dial',
    [
      [slab(circle(16.7, 0, 0, 220), [circle(11.4, 0, 0, 180)], 2.98, 3.3, 0.05), M.dial],
      [
        lathe(
          [
            [11.1, 3],
            [11.45, 3],
            [11.45, 3.4],
            [11.1, 3.4],
            [11.1, 3],
          ],
          128,
        ),
        M.steel,
      ],
    ],
    [0, 0, 0],
    [0, 0, 36],
    [0.16, 0.48],
  );
  part(
    'Minute ring',
    [
      [
        lathe(
          [
            [16.95, 4.5],
            [16.1, 3.32],
            [16.4, 3.32],
          ],
          160,
        ),
        M.turned,
      ],
      [
        join(
          Array.from({ length: 60 }, (_, i) =>
            slab(
              [
                [-0.05, 15.2],
                [0.05, 15.2],
                [0.05, i % 5 ? 15.75 : 16],
                [-0.05, i % 5 ? 15.75 : 16],
              ],
              [],
              3.29,
              3.33,
              0.004,
            ).rotateZ(-i * 6 * rad),
          ),
        ),
        M.white,
      ],
    ],
    [0, 0, 0],
    [0, 0, 41],
    [0.13, 0.45],
    { number: 1 },
  );
  const quarter = (i) => i % 3 === 0,
    index = (w, l) =>
      slab(
        [
          [-w, -l],
          [w, -l],
          [w, l],
          [-w, l],
        ],
        [],
        0,
        0.42,
        0.16,
      ),
    lie = (a) => new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), a);
  const marks = Array.from({ length: 13 }, (_, i) => {
    const n = i === 12 ? 0 : i,
      side = i === 12 ? 0.62 : n === 0 ? -0.62 : 0,
      a = PI / 2 - n * 30 * rad,
      r = 13.3;
    return {
      home: [cos(a) * r - sin(a) * side, sin(a) * r + cos(a) * side, 3.3],
      fly: [cos(a) * 5, sin(a) * 5, 39 + n * 0.4],
      when: [0.12 + n * 0.006, 0.44 + n * 0.006],
      base: lie(a - PI / 2),
      turn: 1.2,
      axis: V(cos(a), sin(a), 0.4).normalize(),
      size: quarter(n) ? 1.1 : 1,
    };
  });
  many('Hour marks', [[index(0.38, 1.35), M.steel]], marks);
  const hand = (l, w, tail, z, t, hub, hole, slope) => [
    slab(
      [
        [-w * 0.35, -tail],
        [w * 0.35, -tail],
        [w * 0.5, 0],
        [w, l * 0.62],
        [0, l],
        [-w, l * 0.62],
        [-w * 0.5, 0],
      ],
      [],
      z,
      z + t,
      slope,
    ),
    slab(circle(hub), [circle(hole)], z - 0.02, z + t + 0.02, 0.04),
  ];
  part(
    'Hour hand',
    [[join(hand(8.4, 0.78, 1.2, 3.62, 0.22, 1.05, 0.5, 0.1)), M.pale]],
    [0, 0, 0],
    [0, 0, 45],
    [0.1, 0.4],
    { turn: (g) => (g.time * -PI) / 21600 },
  );
  part(
    'Minute hand',
    [[join(hand(13.6, 0.6, 1.6, 3.92, 0.2, 0.85, 0.36, 0.09)), M.pale]],
    [0, 0, 0],
    [0, 0, 49],
    [0.08, 0.37],
    { turn: (g) => (g.time * -PI) / 1800 },
  );
  part(
    'Seconds hand',
    [
      [
        join([
          slab(
            [
              [-0.1, -4],
              [0.1, -4],
              [0.05, 15],
              [-0.05, 15],
            ],
            [],
            4.2,
            4.28,
            0.02,
          ),
          slab(circle(0.62), [], 4.18, 4.36, 0.05),
          slab(circle(0.75, 0, -4), [circle(0.45, 0, -4)], 4.2, 4.28, 0.02),
        ]),
        M.rose,
      ],
    ],
    [0, 0, 0],
    [0, 0, 53],
    [0.06, 0.34],
    { turn: (g) => g.fourth },
  );
  await breathe();

  // ---- case, crown, rotor, glass
  const bow = (points, n = 40) =>
      new THREE.SplineCurve(points.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(n).map((p) => [p.x, p.y]),
    horn = [
      ...bow([
        [15.5, 2.9],
        [19.4, 2.5],
        [23.2, -0.6],
        [25, -4.4],
      ]),
      ...bow([
        [24.4, -5.6],
        [21.6, -4.4],
        [18, -3.7],
        [15.5, -3.6],
      ]),
    ],
    stand = new THREE.Matrix4().makeBasis(V(0, 1, 0), V(0, 0, 1), V(1, 0, 0));
  const horns = join(
    [1, -1].flatMap((s) =>
      [1, -1].map((e) => {
        const g = slab(horn, [], s * 11.1 - 1.55, s * 11.1 + 1.55, 0.35).applyMatrix4(stand);
        return e < 0 ? g.rotateZ(PI) : g;
      }),
    ),
  );
  part(
    'Case',
    [
      [
        lathe(
          [
            [17, -3.9],
            [19, -3.9],
            [20.1, -3],
            [20.1, 2.7],
            [19.4, 3.5],
            [17, 3.5],
            [17, -3.9],
          ],
          160,
        ),
        M.side,
      ],
      [horns, M.steel],
    ],
    [0, 0, 0],
    [0, 0, -15],
    [0.1, 0.6],
    { tip: 0 },
  );
  part(
    'Bezel',
    [
      [
        lathe(
          [
            [16.95, 3.5],
            [19.35, 3.5],
            [19.55, 3.8],
            [18.5, 4.8],
            [17.5, 5.1],
            [16.95, 4.7],
            [16.95, 3.5],
          ],
          160,
        ),
        M.steel,
      ],
    ],
    [0, 0, 0],
    [0, 0, 58],
    [0.03, 0.3],
  );
  const dome = Array.from({ length: 15 }, (_, i) => {
    const r = 16.9 * (1 - i / 14);
    return [r, 4.95 + 0.7 * (1 - (r / 16.9) ** 2)];
  });
  part(
    'Sapphire glass',
    [
      [
        join([
          lathe(
            [
              [16.9, 4.4],
              [16.9, 4.95],
            ],
            128,
          ),
          lathe(dome, 128, true),
        ]),
        M.glass,
      ],
    ],
    [0, 0, 0],
    [0, 0, 66],
    [0, 0.26],
  );
  const crown = join([
    slab(
      circle(3, 0, 0, 8).length ? Array.from({ length: 120 }, (_, i) => at(i * 3, i % 4 < 2 ? 3.1 : 2.75)) : [],
      [],
      0,
      3,
      0.18,
    ),
    lathe(
      [
        [2.6, 3],
        [2.3, 3.35],
        [0, 3.45],
      ],
      48,
      true,
    ),
    rod(0.6, -7.5, 0.1),
  ]).rotateY(PI / 2);
  part('Crown and stem', [[crown, M.steel]], [20.3, 0, -0.3], [17, 0, -8], [0.2, 0.6], { tip: 2.4 });
  const weight = soft(
    1.6,
    disc([0, 0], 2.3),
    (x, y) => max(Math.abs(hypot(x, y) - 11.7) - 1.6, y - 0.4),
    ...[-155, -90, -25].map((a) => bar([0, 0], at(a, 10.6), 0.75)),
  );
  part(
    'Rotor',
    [
      [poured(minus(weight, disc([0, 0], 1.75)), [-14, -14, 14, 3], -3.35, -2.75, 0.16), M.goldStripes],
      [
        lathe(
          [
            [1.0, -3.3],
            [1.0, -2.6],
            [0.5, -2.6],
            [0.5, -3.3],
            [1, -3.3],
          ].reverse(),
          48,
        ),
        M.steel,
      ],
    ],
    [0, 0, 0],
    [0, 0, -30],
    [0.18, 0.62],
    { turn: (g) => g.rotor },
  );
  await breathe();
  part(
    'Case back',
    [
      [
        lathe(
          [
            [13.4, -4.7],
            [17.4, -4.7],
            [18.6, -3.9],
            [13.4, -3.9],
            [13.4, -4.7],
          ],
          160,
        ),
        M.turned,
      ],
      [
        join([
          lathe(
            [
              [0, -4.6],
              [13.4, -4.6],
            ],
            96,
          ),
          lathe(
            [
              [13.4, -4.3],
              [0, -4.3],
            ],
            96,
          ),
        ]),
        M.glass,
      ],
    ],
    [0, 0, 0],
    [0, 0, -40],
    [0.02, 0.4],
    { number: 2 },
  );

  // ---- the small things: screws, jewels, balls, links
  const half = (s) => {
      const p = [];
      for (let i = 0; i <= 20; i++) p.push(at(-82 + i * 8.2, 0.8));
      return slab(
        p.map(([x, y]) => [x * s, y]),
        [],
        0.2,
        0.46,
        0.05,
      );
    },
    thread = [];
  for (let i = 0; i < 12; i++) thread.push([0.3, -2.7 + i * 0.22], [0.42, -2.59 + i * 0.22]);
  const screw = [
      [join([slab(circle(0.8), [], 0, 0.22, 0.03), half(1), half(-1)]), M.blue],
      [lathe([[0, -2.75], ...thread, [0.3, 0]], 16), M.steel],
    ],
    S = (x, y, z, fly, when, size = 1) => ({
      home: [x, y, z],
      fly,
      when,
      size,
      turn: 15 + next() * 6,
      base: lie(next() * PI),
    });
  many('Screws', screw, [
    ...feet.barrel.map((a, i) => S(...foot(a), b0 + 0.55, [-3, 3, 29 + i], [0.28 + i * 0.01, 0.6])),
    ...feet.train.map((a, i) => S(...foot(a), b0 + 0.55, [4, 0, 31 + i], [0.27 + i * 0.01, 0.58])),
    S(...at(-148, 13.1), 2.95, [-4, -5, 36], [0.26, 0.56], 1.15),
    S(...BARREL, b0 + 0.86, [-3, 3, 31], [0.26, 0.58], 1.5),
    S(...at(212, 4.75, ...BARREL), b0 + 0.82, [-5, 2, 31], [0.27, 0.58], 0.62),
    ...Array.from({ length: 8 }, (_, i) => {
      const s = S(
        ...at(i * 45 + 22.5, 16.4),
        -4.7,
        [cos((i * 45 + 22.5) * rad) * 3, sin((i * 45 + 22.5) * rad) * 3, -52 - (i % 2) * 2],
        [0.01 * i, 0.32 + i * 0.01],
        1.05,
      );
      s.base = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), PI).multiply(s.base);
      return s;
    }),
    ...Array.from({ length: 6 }, (_, i) => {
      const s = S(
        ...at(i * 60 + 5, 13.4),
        -1.6,
        [cos((i * 60 + 5) * rad) * 2, sin((i * 60 + 5) * rad) * 2, -15 - i * 0.4],
        [0.42, 0.8],
        0.8,
      );
      s.base = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), PI).multiply(s.base);
      return s;
    }),
  ]);
  const J = (c, z, fly, when, size = 1) => ({ home: [...c, z], fly, when, size });
  const jewel = [
    [
      lathe(
        [
          [0.14, -0.2],
          [0.14, 0.02],
          [0.24, 0.16],
          [0.46, 0.17],
          [0.62, 0.05],
          [0.62, -0.2],
        ].reverse(),
        40,
        true,
      ),
      M.ruby,
    ],
    [
      lathe(
        [
          [0.62, -0.2],
          [0.62, 0.08],
          [0.7, 0.17],
          [0.9, 0.17],
          [0.96, 0.08],
          [0.96, -0.2],
        ].reverse(),
        40,
      ),
      M.gold,
    ],
  ];
  many('Jewels', jewel, [
    J([0, 0], b0 + 0.58, [4, 0, 28], [0.32, 0.64], 1.25),
    J(THIRD, b0 + 0.58, [4, 0, 29], [0.32, 0.64]),
    J(ESCAPE, b0 + 0.58, [4, 0, 30], [0.32, 0.64], 0.9),
    J(BALANCE, 2.98, [-4, -5, 34], [0.3, 0.62], 1.15),
    J(BARREL, 2.42, [-3, 3, 23], [0.5, 0.86], 0.9),
  ]);
  many(
    'Lower jewels',
    jewel,
    [
      ...[[0, 0], THIRD, ESCAPE, BALANCE, PALLET, at(75, 9), at(-100, 4.2)].map((c, i) =>
        J(c, -0.36, [0, 0, 0.5 + i * 0.1], [0.6, 0.95], 0.85),
      ),
    ],
    { train: true },
  );
  many(
    'Bearing balls',
    [[new THREE.SphereGeometry(0.33, 20, 14), M.steel]],
    Array.from({ length: 7 }, (_, i) => ({
      home: [...at(i * 51.4, 1.38), -3.05],
      fly: [...at(i * 51.4, 2.4), -24],
      when: [0.3, 0.75],
    })),
  );
  const rounded = (w, l, r = 0.5) => [
      [w - r, -l],
      [w, -l + r],
      [w, l - r],
      [w - r, l],
      [-w + r, l],
      [-w, l - r],
      [-w, -l + r],
      [-w + r, -l],
    ],
    rows = [],
    ring = (f) => [30 * cos(f), -23 + 27 * sin(f)],
    f0 = 0.675;
  let long = 0;
  const STEPS = 900,
    walk = Array.from({ length: STEPS + 1 }, (_, i) => {
      const f = f0 - ((PI + 2 * f0) * i) / STEPS,
        p = ring(f);
      if (i) {
        const q = ring(f0 - ((PI + 2 * f0) * (i - 1)) / STEPS);
        long += hypot(p[0] - q[0], p[1] - q[1]);
      }
      return { f, long };
    });
  const ROWS = 24,
    gap = long / ROWS,
    link = (s, x, i) => {
      const w = walk.find((q) => q.long >= s) ?? walk.at(-1),
        [y, z] = ring(w.f),
        l = hypot(30 * sin(w.f), 27 * cos(w.f)),
        t = V(0, (30 * sin(w.f)) / l, (-27 * cos(w.f)) / l),
        out = V(0, -t.z, t.y),
        late = 0.12 + 0.3 * Math.abs(i / ROWS - 0.5) * 2,
        k = next();
      return {
        home: [x, y, z],
        fly: [x * (0.5 + k), out.y * (11 + k * 12), out.z * (11 + k * 12)],
        when: [0.42 - late + 0.12, 0.98 - late],
        base: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(1, 0, 0), t, out)),
        turn: (next() - 0.5) * 3.4,
        axis: V(next() - 0.5, next() - 0.5, next() - 0.5).normalize(),
      };
    };
  many(
    'Outer links',
    [[slab(rounded(2.55, gap * 0.47), [], -1.3, 1.1, 0.35), M.brushed]],
    Array.from({ length: ROWS * 2 }, (_, i) => link((floor(i / 2) + 0.5) * gap, i % 2 ? 6.55 : -6.55, floor(i / 2))),
  );
  many(
    'Middle links',
    [[slab(rounded(3.85, gap * 0.47), [], -1.3, 1.35, 0.55), M.steel]],
    Array.from({ length: ROWS - 1 }, (_, i) => link((i + 1) * gap, 0, i + 0.5)),
  );
  many(
    'Link pins',
    [[rod(0.42, -9, 9, 12).rotateY(PI / 2), M.steel]],
    Array.from({ length: ROWS }, (_, i) => {
      const l = link((i + 0.5) * gap, 0, i);
      l.fly = [22 + (i % 2) * -44, l.fly[1] * 0.75, l.fly[2] * 0.75];
      return l;
    }),
  );

  // ---- how it runs
  const g = { time: 0 },
    q = new THREE.Quaternion(),
    r = new THREE.Quaternion(),
    m = new THREE.Matrix4(),
    p3 = V(),
    s3 = V();
  let clock = now(),
    key = '',
    wound = 0,
    swing = 0.5,
    speed = 0,
    last = 0;
  const smooth = (t) => t * t * (3 - 2 * t);
  function set({ apart = 0, train = 0, clear = 0, pace = 1, bare = 0, turn = 0 } = {}, dt = 1 / 60) {
    // slow motion falls behind; afterwards the wheels run until they have caught up with the day
    const real = now();
    let behind = real - clock - dt;
    if (behind < -43200) behind += 86400;
    clock += dt * pace;
    if (pace > 0.98) {
      if (Math.abs(behind) > 7200) clock = real;
      else clock += behind * (1 - Math.exp(-dt * 2.4));
    }
    // the balance swings through its middle and pushes the fork over; one tooth of the escape wheel slips by, then all stands still again
    const beat = clock * BEATS,
      whole = floor(beat),
      part_ = beat - whole,
      slip = smooth(clamp(part_ / 0.17)),
      steps = whole + slip,
      side = whole % 2 ? 1 : -1;
    g.escape = (steps % (30 * 720 * 12)) * 12 * rad;
    g.fourth = -g.escape / 12;
    g.third = (-g.fourth * 10) / 75;
    g.centre = (-g.third * 10) / 80;
    g.time = steps / BEATS;
    g.balance = 2.1 * sin(PI * beat);
    g.fork = side * (1 - 2 * slip) * -6 * rad;
    uTwist.value = g.balance;
    // the weight at the back hangs down and lags behind every turn
    speed += (-swing * 26 - speed * 1.5) * dt - (turn - last) * 5;
    last = turn;
    swing += speed * dt;
    g.rotor = swing;
    const state = `${apart.toFixed(4)} ${train.toFixed(4)} ${clear.toFixed(4)}`,
      still = state === key;
    key = state;
    const way = (a, b) => ease(clamp((apart - a) / (b - a))),
      far = 1 + train * 20;
    for (const p of parts) {
      if (!still) {
        const e = way(...p.when) * (p.train ? 1 - train : 1);
        p.node.position.copy(p.home).addScaledVector(p.fly, e * (p.train ? 1 : far));
        if (p.aside) p.node.position.addScaledVector(p.aside, clear);
        if (p.tip) p.node.quaternion.setFromAxisAngle(p.axis, p.tip * e);
      }
      if (p.turn) p.spin.rotation.z = p.turn(g);
    }
    if (!still)
      for (const s of sets) {
        s.list.forEach((i, n) => {
          const e = way(...i.when) * (s.train ? 1 - train : 1);
          p3.copy(i.home).addScaledVector(i.fly, e * far);
          q.copy(i.base);
          if (i.turn) {
            if (i.turn > 8) q.multiply(r.setFromAxisAngle(i.axis, i.turn * min(1, e * 1.4)));
            else q.premultiply(r.setFromAxisAngle(i.axis, i.turn * e));
          }
          m.compose(p3, q, s3.setScalar(i.size));
          for (const o of s.meshes) o.setMatrixAt(n, m);
        });
        for (const o of s.meshes) o.instanceMatrix.needsUpdate = true;
      }
    const open = bare > 0.002;
    if (open !== wound) {
      wound = open;
      for (const w of wires) w.visible = open;
    }
    const x = open ? 0.95 - bare * 1.9 : 99;
    cut[0].constant = x;
    rest[0].constant = -x;
  }
  // where a part is now, for a label on the page
  const spot = V(),
    where = (name) => {
      const p = parts.find((x) => x.name === name);
      if (p) return p.node.getWorldPosition(spot);
      const s = sets.find((x) => x.name === name);
      s.meshes[0].getMatrixAt(0, m);
      return spot.setFromMatrixPosition(m).applyMatrix4(body.matrixWorld);
    };
  set({ apart: 0.001 });
  set({});
  return { object, set, where, parts, sets, count, triangles: Math.round(triangles), materials: M, gears: g };
}
