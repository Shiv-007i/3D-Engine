// Smoke, steam, spray, dust, embers: torn clouds that open, stretch and fade. One draw call for all of them, no textures. Never round balls.
//   const smoke = createDrift({ kind: 'smoke' });  scene.add(smoke.object);
//   smoke.blow([x, y, z], [vx, vy, vz], 2);
//       sets free two puffs here, with this speed;  smoke.update(seconds, { wind: [2, 0, 1], light: 0.6 })
// kind    smoke (from a funnel), steam (white, short), spray (water thrown up, falls back), dust (low, slow), embers (glowing dots that rise)
// light   0 to 1 and more: how bright the air is now; colour: another colour
import * as THREE from 'three';

const KINDS = {
  // life in seconds, size at the start and how much it opens per second, rise and fall, drag, how much the wind takes it, thickness, how torn, glow
  smoke: {
    colour: '#5b5a5c',
    life: 5.5,
    size: 0.55,
    open: 0.75,
    up: 0.6,
    drag: 0.7,
    wind: 1,
    thick: 0.4,
    torn: 0.95,
    glow: 0,
  },
  steam: {
    colour: '#e8edf0',
    life: 2.6,
    size: 0.35,
    open: 0.9,
    up: 0.9,
    drag: 1.1,
    wind: 0.9,
    thick: 0.5,
    torn: 0.95,
    glow: 0,
  },
  spray: {
    colour: '#e4eef2',
    life: 1.5,
    size: 0.45,
    open: 1.2,
    up: -7.5,
    drag: 0.6,
    wind: 0.35,
    thick: 0.95,
    torn: 1,
    glow: 0,
  },
  dust: {
    colour: '#b29a78',
    life: 3.5,
    size: 0.4,
    open: 0.8,
    up: 0.08,
    drag: 1.8,
    wind: 0.6,
    thick: 0.4,
    torn: 0.9,
    glow: 0,
  },
  embers: {
    colour: '#ff8a3a',
    life: 2.4,
    size: 0.07,
    open: -0.01,
    up: 1.1,
    drag: 0.6,
    wind: 0.8,
    thick: 1,
    torn: 0,
    glow: 1,
  },
};
export function createDrift({ kind = 'smoke', most = 160, colour = null, size = 1 } = {}) {
  const k = KINDS[kind];
  if (!k) throw new Error(`drift: kind is ${Object.keys(KINDS).join(', ')}, not ${kind}`);
  const g = new THREE.InstancedBufferGeometry(),
    a = new THREE.InstancedBufferAttribute(new Float32Array(most * 4).fill(-99), 4),
    b = new THREE.InstancedBufferAttribute(new Float32Array(most * 4), 4);
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute('aFrom', a);
  g.setAttribute('aGo', b);
  g.instanceCount = most;
  const U = {
      uTime: { value: 0 },
      uWind: { value: new THREE.Vector3() },
      uColour: { value: new THREE.Color(colour ?? k.colour) },
      uLight: { value: 1 },
    },
    F = (x) => Number(x).toFixed(4);
  const object = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      uniforms: U,
      transparent: true,
      depthWrite: false,
      blending: k.glow ? THREE.AdditiveBlending : THREE.NormalBlending,
      vertexShader: `
        attribute vec4 aFrom,aGo; uniform float uTime; uniform vec3 uWind; varying vec2 vAt; varying float vAge,vSeed;
        void main(){
          float t=uTime-aFrom.w; vAge=t/${F(k.life)}; vSeed=aGo.w; vAt=position.xy;
          if(vAge<0.||vAge>1.){ gl_Position=vec4(2.,2.,2.,1.); return; }
          float d=(1.-exp(-t*${F(k.drag)}))/${F(k.drag)};
          vec3 p=aFrom.xyz+aGo.xyz*d+uWind*${F(k.wind)}*(t-d)+vec3(0.,${F(k.up)}*${k.up < -1 ? '.5*t*t' : 't'},0.);
          float s=(${F(k.size)}+t*${F(k.open)})*${F(size)}*(.7+.6*fract(vSeed*7.3)); vec4 v=viewMatrix*vec4(p,1.);
          vec2 go=(viewMatrix*vec4(aGo.xyz*exp(-t*${F(k.drag)})+uWind*${F(k.wind)},0.)).xy; float l=length(go);
          vec2 w=l>.01?go/l:vec2(0.,1.); float r=vSeed*6.28+t*(fract(vSeed*3.7)-.5)*.9;
          vec2 q=mat2(cos(r),sin(r),-sin(r),cos(r))*position.xy; float along=dot(q,w); q+=w*along*min(.9,l*.07);
          v.xy+=q*s; gl_Position=projectionMatrix*v;
        }
      `,
      fragmentShader: `
        varying vec2 vAt; varying float vAge,vSeed; uniform vec3 uColour; uniform float uLight;
        float dh(vec2 p){ p=fract(p*vec2(123.34,345.45)); p+=dot(p,p+34.345); return fract(p.x*p.y); }
        float dn(vec2 p){
          vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
          return mix(mix(dh(i),dh(i+vec2(1,0)),f.x),mix(dh(i+vec2(0,1)),dh(i+1.),f.x),f.y);
        }
        void main(){
          float r=length(vAt); if(r>1.)discard; vec2 q=vAt*2.4+vSeed*41.;
          float n=dn(q+vAge*.8)*.55+dn(q*2.3-vAge)*.3+dn(q*5.1)*.15; n=clamp((n-.5)*1.9+.5,0.,1.);
          float body=smoothstep(1.,.15,r+(n-.5)*.9*${F(k.torn > 0 ? 1 : 0)});
          float hole=smoothstep(vAge*.75*${F(k.torn)}+.02,vAge*.75*${F(k.torn)}+.4,n+.12);
          float a=body*mix(1.,hole,${F(k.torn)})*smoothstep(0.,.08,vAge)*pow(max(1.-vAge,0.),1.3)*${F(k.thick)};
          if(a<.004)discard; vec3 c=uColour*${k.glow ? '3.' : 'uLight*(.6+.75*n+.2*vAt.y)'}; gl_FragColor=vec4(c,a);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
    }),
  );
  object.frustumCulled = false;
  object.renderOrder = 5;
  object.name = kind;
  let next = 0;
  const drift = {
    object,
    blow([x, y, z], [vx, vy, vz] = [0, 0, 0], count = 1, spread = 0.35) {
      const s = Math.hypot(vx, vy, vz) * spread + 0.15,
        j = () => (Math.random() - 0.5) * 2 * s;
      for (let i = 0; i < count; i++) {
        a.setXYZW(next, x, y, z, U.uTime.value - Math.random() * 0.03);
        b.setXYZW(next, vx + j(), vy + j(), vz + j(), Math.random());
        next = (next + 1) % most;
      }
      a.needsUpdate = b.needsUpdate = true;
    },
    update(dt, { wind = null, light = null } = {}) {
      U.uTime.value += dt;
      if (wind) U.uWind.value.set(...wind);
      if (light !== null) U.uLight.value = light;
    },
  };
  return drift;
}
