// Drinks cans: printed aluminium, a lid that opens, cold drops that run down, and labels that change while one looks. For drinks, food, cosmetics: anything in a tin.
//   const can = createCan({ form: 'slim', labels: [(c, w, h) => { ...draw on a 2D canvas, the whole way round... }, ...] });  scene.add(can.object);
//   can.label(from, to, k)
//       k 0 to 1: a wavy edge runs down and the next label is behind it;  can.wet(0 to 1);  can.open(0 to 1);  can.update(dt)
// form   slim (0.25 l), classic (0.33 l), tall (0.5 l). Every can is 1 high and stands on 0; its radius is can.radius. The middle of a
//     label (w / 2) looks towards +z
// slice(kind)    a round cut of fruit, 1 wide: orange, lemon, lime, grapefruit, cucumber;  iceCube()    a clear lump of ice, 1 wide
import * as THREE from 'three';
import { slab } from './cut.js';

const { sin, cos, PI, min, max, abs } = Math,
  V2 = (x, y) => new THREE.Vector2(x, y),
  FORMS = { slim: 0.197, classic: 0.287, tall: 0.2 };
const turned = (points, n = 96) =>
  new THREE.LatheGeometry(
    points.map(([r, y]) => V2(r, y)),
    n,
  );
const curve = (list, steps = 7) => {
  const c = new THREE.SplineCurve(list.map(([a, b]) => V2(a, b)));
  return c.getPoints(steps * (list.length - 1)).map((p) => [Math.max(0, p.x), p.y]);
};
export function createCan({ form = 'slim', labels = [], pixels = 2048, metal = 0.55 } = {}) {
  const R = FORMS[form];
  if (!R) throw new Error(`can: form is ${Object.keys(FORMS).join(', ')}, not ${form}`);
  const object = new THREE.Group(),
    neck = R * 0.86,
    low = 0.052,
    high = 0.915,
    alu = new THREE.MeshStandardMaterial({ color: '#d5d8dc', metalness: 1, roughness: 0.28 }),
    dark = new THREE.MeshStandardMaterial({ color: '#15120f', roughness: 0.9 });
  const maps = labels.map((draw) => {
    const c = document.createElement('canvas');
    c.width = pixels;
    c.height = Math.round((pixels * (high - low)) / (2 * PI * R));
    const x = c.getContext('2d');
    x.translate(0, 0);
    draw(x, c.width, c.height);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = THREE.RepeatWrapping;
    t.anisotropy = 16;
    return t;
  });
  const U = {
      uB: { value: maps[1] ?? maps[0] ?? null },
      uWipe: { value: 0 },
      uWet: { value: 1 },
      uTime: { value: 0 },
      uRound: { value: 2 * PI * R },
    },
    print = new THREE.MeshPhysicalMaterial({
      map: maps[0] ?? null,
      metalness: metal,
      roughness: 0.3,
      clearcoat: 0.55,
      clearcoatRoughness: 0.16,
    });
  print.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = `varying vec3 vUpward;\n${s.vertexShader}`.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\nvUpward=normalize(normalMatrix*vec3(0.,1.,0.));',
    );
    s.fragmentShader = `
      varying vec3 vUpward; uniform sampler2D uB; uniform float uWipe,uWet,uTime,uRound;
      float ch(vec2 p){ p=fract(p*vec2(123.34,345.45)); p+=dot(p,p+34.345); return fract(p.x*p.y); }
      // one drop is a small lens: x how much water, yz which way its skin leans. The exact slope, so it is smooth at any distance
      vec3 lens(vec2 o,float s,vec3 best){
        float d=dot(o,o)/(s*s); if(d>=1.)return best; float z=sqrt(1.-d),h=z*s;
        return h>best.x?vec3(h,o/s*(.55+.6*d)):best;
      }
      // small drops sit still, larger ones hang and wait, a few run down and leave a wet way behind them
      vec3 drops(vec2 p){
        vec3 h=vec3(0.);
        for(int k=0;k<3;k++){
          float n=k==0?88.:k==1?47.:21.; vec2 q=p*n,i=floor(q);
          for(int a=-1;a<=1;a++)for(int b=-1;b<=1;b++){
            vec2 c=i+vec2(a,b); c.x=mod(c.x,floor(uRound*n)); float r=ch(c+float(k)*17.);
            if(r>(k==0?.5:k==1?.34:.24))continue; vec2 o=q-vec2(a,b)-i-.5-(vec2(ch(c+3.),ch(c+7.))-.5)*.6;
            float s=.13+.27*ch(c+11.); o.y*=.8+.22*ch(c+5.); vec3 m=lens(o,s,vec3(0.));
            if(m.x>0.&&m.x/n>h.x)h=vec3(m.x/n,m.yz);
          }
        }
        float w=p.x*8.,lane=floor(w),r=ch(vec2(lane,3.));
        if(r<.55){
          float t=fract(uTime*(.015+.03*r)+r*7.),y=1.08-t*1.3,x=.5+(ch(vec2(lane,8.))-.5)*.5+.05*sin(p.y*27.+lane);
          vec2 o=vec2((fract(w)-x)/8.,p.y-y); float s=.011+.006*r; if(o.y<0.)o.y*=1.15; else o.y*=.6; h=lens(o,s,h);
          float side=o.x/(s*.55);
          if(abs(side)<1.&&o.y>0.&&o.y<.3){
            float k=(1.-side*side)*(1.-smoothstep(0.,.3,o.y))*s*.4; if(k>h.x)h=vec3(k,side*.4*(1.-smoothstep(0.,.3,o.y)),0.);
          }
        }
        return h;
      }
      ${s.fragmentShader}
    `
      .replace(
        '#include <map_fragment>',
        `
            vec4 one=texture2D(map,vMapUv),two=texture2D(uB,vMapUv);
            float line=(1.-vMapUv.y)+.045*sin(vMapUv.x*18.85+uTime*1.6)+.02*sin(vMapUv.x*50.3-uTime*2.3),
                edge=uWipe*1.24-.12;
            vec3 hh=uWet>.01?drops(vec2(vMapUv.x*uRound,vMapUv.y)):vec3(0.); float water=step(.00001,hh.x)*uWet;
            diffuseColor*=mix(one,two,1.-smoothstep(edge-.004,edge+.004,line));
            diffuseColor.rgb*=1.+water*(.16-.34*hh.z);
          `,
      )
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(roughness+.13*uWet,.07,water);')
      .replace(
        '#include <normal_fragment_maps>',
        '#include <normal_fragment_maps>\nif(water>0.){vec3 across=normalize(cross(vUpward,normal));normal=normalize(normal+(across*hh.y+vUpward*hh.z)*water*.95);}',
      )
      .replace('#include <clearcoat_normal_fragment_begin>', 'vec3 clearcoatNormal=normal;');
  };
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(R, R, high - low, 160, 1, true).rotateY(PI).translate(0, (high + low) / 2, 0),
    print,
  );
  object.add(body);
  const foot = new THREE.Mesh(
      turned([
        ...curve([
          [0, 0.05],
          [R * 0.4, 0.04],
          [R * 0.72, 0.012],
        ]),
        ...curve([
          [R * 0.72, 0.012],
          [R * 0.77, 0],
          [R * 0.82, 0.008],
          [R * 0.94, 0.03],
          [R, low],
        ]),
      ]),
      alu,
    ),
    shoulder = new THREE.Mesh(
      turned(
        curve([
          [R, high],
          [R * 0.975, high + 0.022],
          [R * 0.9, high + 0.052],
          [neck, high + 0.066],
        ]),
      ),
      alu,
    ),
    lid = new THREE.Group(),
    y = high + 0.066;
  lid.add(
    new THREE.Mesh(
      turned([
        [neck, y],
        ...curve([
          [neck + 0.006, y + 0.004],
          [neck + 0.009, y + 0.013],
          [neck + 0.002, y + 0.019],
          [neck - 0.008, y + 0.014],
        ]),
        [neck - 0.013, y - 0.012],
        [neck - 0.022, y - 0.014],
        [neck - 0.028, y - 0.004],
        [0, y - 0.004],
      ]),
      alu,
    ),
  );
  const ring = (a, b, n = 28, cx = 0, cy = 0) =>
    Array.from({ length: n }, (_, i) => [cx + cos((i / n) * 2 * PI) * a, cy + sin((i / n) * 2 * PI) * b]);
  const mouth = new THREE.Mesh(slab(ring(R * 0.27, R * 0.21), [], 0, 0.003, 0.001).rotateX(-PI / 2), alu),
    hole = new THREE.Mesh(new THREE.CircleGeometry(1, 36).rotateX(-PI / 2).scale(R * 0.27, 1, R * 0.21), dark);
  hole.position.set(0, y - 0.0034, R * 0.4);
  const flap = new THREE.Group();
  flap.position.set(0, y - 0.004, R * 0.2);
  mouth.position.set(0, 0, R * 0.2);
  flap.add(mouth);
  const tab = new THREE.Group(),
    leaf = new THREE.Mesh(
      slab(
        [...ring(R * 0.17, R * 0.3)].map(([a, b]) => [a * (1 - 0.18 * (b > 0 ? b / R : 0)), b]),
        [ring(R * 0.1, R * 0.11, 20, 0, -R * 0.12).reverse()],
        0,
        0.007,
        0.002,
      ).rotateX(-PI / 2),
      alu,
    );
  leaf.position.z = -R * 0.2;
  tab.add(leaf, new THREE.Mesh(new THREE.CylinderGeometry(R * 0.055, R * 0.06, 0.008, 20), alu));
  tab.position.set(0, y + 0.002, R * 0.06);
  lid.add(hole, flap, tab);
  object.add(foot, shoulder, lid);
  object.traverse((o) => {
    if (o.isMesh) o.castShadow = o.receiveShadow = true;
  });
  const can = {
    object,
    radius: R,
    body,
    print,
    maps,
    material: alu,
    label(a, b = a, k = 0) {
      if (!maps[a] || !maps[b]) throw new Error(`can: there are ${maps.length} labels`);
      print.map = maps[a];
      U.uB.value = maps[b];
      U.uWipe.value = k;
    },
    wet(k) {
      U.uWet.value = k;
    },
    open(k) {
      const lift = min(1, k * 2.2),
        back = max(0, (k - 0.45) / 0.55);
      tab.rotation.x = 1.15 * lift * (1 - back * 0.92);
      flap.rotation.x = 1.25 * min(1, max(0, (k - 0.12) * 1.7));
      hole.visible = k > 0.1;
    },
    update(dt) {
      U.uTime.value += dt;
    },
  };
  can.open(0);
  return can;
}
const FRUIT = {
  orange: ['#f28a1c', '#fbd9a0', '#f9a23a', '#ffc45e', 10],
  lemon: ['#f3c61e', '#fdf3bf', '#f8dc58', '#fff0a0', 9],
  lime: ['#5d9a2c', '#e8f4c0', '#9fcf4e', '#cfe98a', 9],
  grapefruit: ['#e98a4a', '#fbe0c4', '#e4574e', '#f58f7c', 11],
  cucumber: ['#2f6a32', '#dff0b8', '#c4e08c', '#eaf6c8', 3],
};
export function slice(kind = 'orange') {
  const f = FRUIT[kind];
  if (!f) throw new Error(`can: fruit is ${Object.keys(FRUIT).join(', ')}, not ${kind}`);
  const [peel, white, flesh, light, parts] = f,
    c = document.createElement('canvas');
  c.width = c.height = 512;
  const x = c.getContext('2d');
  let s = 77;
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  x.translate(256, 256);
  x.fillStyle = peel;
  x.beginPath();
  x.arc(0, 0, 256, 0, 7);
  x.fill();
  x.fillStyle = white;
  x.beginPath();
  x.arc(0, 0, kind === 'cucumber' ? 240 : 234, 0, 7);
  x.fill();
  if (kind === 'cucumber') {
    const g = x.createRadialGradient(0, 0, 30, 0, 0, 225);
    g.addColorStop(0, light);
    g.addColorStop(0.55, flesh);
    g.addColorStop(1, light);
    x.fillStyle = g;
    x.beginPath();
    x.arc(0, 0, 226, 0, 7);
    x.fill();
    for (let i = 0; i < 3; i++)
      for (let k = 0; k < 9; k++) {
        const a = (i / 3) * 2 * PI + (k - 4) * 0.13,
          d = 92 + (k % 2) * 34;
        x.save();
        x.rotate(a);
        x.translate(d, 0);
        x.fillStyle = '#f6fbe2';
        x.beginPath();
        x.ellipse(0, 0, 21, 8, 0, 0, 7);
        x.fill();
        x.strokeStyle = 'rgba(120,150,60,.5)';
        x.lineWidth = 2;
        x.stroke();
        x.restore();
      }
  } else
    for (let i = 0; i < parts; i++) {
      x.save();
      x.rotate((i / parts) * 2 * PI);
      const w = PI / parts - 0.055,
        g = x.createRadialGradient(0, 0, 10, 0, 0, 215);
      g.addColorStop(0, light);
      g.addColorStop(0.5, flesh);
      g.addColorStop(1, flesh);
      x.fillStyle = g;
      x.beginPath();
      x.moveTo(22, 0);
      x.quadraticCurveTo(120, -120 * Math.tan(w) * 1.1, cos(w) * 206, -sin(w) * 206);
      x.arc(0, 0, 212, -w, w);
      x.quadraticCurveTo(120, 120 * Math.tan(w) * 1.1, 22, 0);
      x.fill();
      x.clip();
      for (let k = 0; k < 80; k++) {
        const a = (r() - 0.5) * 2 * w,
          d = 40 + r() * 170;
        x.save();
        x.rotate(a);
        x.fillStyle = r() < 0.5 ? `${light}88` : `${peel}44`;
        x.beginPath();
        x.ellipse(d, 0, 9 + r() * 15, 2 + r() * 4, 0, 0, 7);
        x.fill();
        x.restore();
      }
      x.restore();
    }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  const top = new THREE.MeshPhysicalMaterial({
      map: t,
      roughness: 0.32,
      clearcoat: 0.6,
      clearcoatRoughness: 0.2,
      emissive: '#ffffff',
      emissiveMap: t,
      emissiveIntensity: 0.1,
    }),
    side = new THREE.MeshStandardMaterial({ color: peel, roughness: 0.5 }),
    g = new THREE.CylinderGeometry(0.5, 0.5, 0.075, 64);
  const m = new THREE.Mesh(g, [side, top, top]);
  m.castShadow = m.receiveShadow = true;
  return m;
}
export function iceCube(seed = 1) {
  const g = new THREE.BoxGeometry(1, 1, 1, 12, 12, 12),
    p = g.attributes.position,
    v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const l = v.length();
    v.lerp(v.clone().multiplyScalar(0.62 / l), 0.24);
    v.multiplyScalar(1 + 0.035 * sin(v.x * 7 + seed * 5) * cos(v.y * 6 + v.z * 8 + seed));
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return new THREE.Mesh(
    g,
    new THREE.MeshPhysicalMaterial({
      color: '#eaf6fb',
      roughness: 0.08,
      metalness: 0,
      transparent: true,
      opacity: 0.38,
      clearcoat: 1,
      clearcoatRoughness: 0.05,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
}
export const forms = Object.keys(FORMS),
  fruits = Object.keys(FRUIT);
