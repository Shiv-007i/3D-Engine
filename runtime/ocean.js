// A living sea to the horizon, the sky over it, things that float on it, and the beam of a lighthouse. One draw for the water, no textures, no library.
//   const ocean = createOcean({ mood: 'dusk', wind: 9, from: 0.6 });  scene.add(ocean.object);
//       wind: m/s, 2 calm to 16 storm; from: its direction in radians
//   ocean.update(camera, dt);                                                                            every frame
//   const boat = ocean.float(ship, { long: 24, wide: 7, deep: 1.2 });  boat.update(dt, { gas: 1, helm: 0.2 });
//       it rides the waves, leaves foam behind, and can be steered
//   const lamp = ocean.lighthouse({ at: [80, 32, -140], every: 9 });                                     its light sweeps over water and haze
//   ocean.shore(x, z, radius)   rocks: a ship that touches them is pushed aside and slides along; boat.state.touch tells
//   ocean.height(x, z)   where the surface is now, at that very place
// Sun, moon and stars are in the sky already (at uniforms.uSunWay): do not add a second disc. Foam, bow wave and wake come from float(): do
//     not add meshes for them.
// Moods: noon, dusk, night, storm; ocean.mood('night', 0.5) walks there halfway. Its light for everything else is in ocean.object already.
// Shadows fall within 30 m of the last ship that floats; without one move ocean.sun.target. At dusk the sun stands low: what looks at us may need a small light of its own
// Waves after Gerstner: every drop goes in a circle, so crests are sharp and troughs flat. After GPU Gems 1, ch. 1, and measured seas; code
//     is our own.
import * as THREE from 'three';

const { sin, cos, sqrt, exp, PI, max, min, hypot, atan2 } = Math,
  G = 9.81,
  WAVES = 14,
  TRAIL = 48,
  V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z),
  C = (h) => new THREE.Color(h);
const MOODS = {
  // top and low: the sky. deep and shine: the water in the depth, and lit through a crest. sun: where it stands, in degrees
  noon: {
    top: '#2f6fb3',
    low: '#b9d6e6',
    deep: '#032b44',
    shine: '#1c9a96',
    sun: '#fff2d6',
    power: 3.4,
    high: 42,
    round: 40,
    haze: 0.0011,
    air: 1,
  },
  dusk: {
    top: '#1d2f5c',
    low: '#f0a26b',
    deep: '#04202f',
    shine: '#1f8a80',
    sun: '#ffb070',
    power: 2.6,
    high: 7,
    round: 200,
    haze: 0.0017,
    air: 0.75,
  },
  night: {
    top: '#050b1c',
    low: '#1d3350',
    deep: '#010a14',
    shine: '#0f4a55',
    sun: '#bcd2ff',
    power: 0.75,
    high: 26,
    round: 160,
    haze: 0.0019,
    air: 0.32,
  },
  storm: {
    top: '#2a343c',
    low: '#6d7c82',
    deep: '#08191d',
    shine: '#2d6d68',
    sun: '#dfe6e4',
    power: 1.1,
    high: 30,
    round: 120,
    haze: 0.0034,
    air: 0.6,
  },
};
const SKY = `
  uniform vec3 uTop,uLow,uSunWay,uSunColour,uLampAt,uLampWay,uLampColour; uniform float uHaze,uTime,uPower,uClouds;
  float h2(vec2 p){ p=fract(p*vec2(123.34,345.45)); p+=dot(p,p+34.345); return fract(p.x*p.y); }
  float n2(vec2 p){
    vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);
  }
  float cloud(vec2 p){
    float a=.5,s=0.;
    for(int i=0;i<4;i++){ s+=a*n2(p); p=p*2.03+vec2(17.,9.); a*=.5; }
    return s;
  }
  // the sky in one direction; the water mirrors the very same one, so they always fit
  vec3 sky(vec3 d,float fine){
    float h=max(d.y,0.); vec3 c=mix(uLow,uTop,1.-exp(-h*3.6)); float s=max(dot(d,uSunWay),0.);
    c+=uSunColour*(pow(s,8.)*.16+pow(s,64.)*.22)*min(1.,uPower*.5);
    if(fine>0.&&d.y>.015){
      vec2 p=d.xz/(d.y+.12)*1.15+uTime*vec2(.006,.003);
      float k=smoothstep(.62-uClouds*.34,.98-uClouds*.3,cloud(p)+.12*cloud(p*3.1));
      float lit=clamp(cloud(p+uSunWay.xz*.22)-cloud(p)+.55,0.,1.);
      vec3 body=mix(mix(uTop,uLow,.45)*.72,uLow*.75+uSunColour*.38*min(1.,uPower),lit);
      c=mix(c,body,k*.82*fine*smoothstep(.015,.14,d.y));
    }
    return c;
  }
`;

export function createOcean({ mood = 'dusk', wind = 9, from = 0.6, seed = 4, detail = 1 } = {}) {
  let s = seed * 7919 + 13;
  const next = () => (s = (s * 16807) % 2147483647) / 2147483647,
    waves = [],
    object = new THREE.Group();
  // long swell first, each next wave a bit over half as long; directions fan out from the wind, more for the short ones; no length divides
  //     another, so the pattern never comes back
  const longest = 5.5 * wind ** 1.15;
  for (let i = 0; i < WAVES; i++) {
    const l = max(1.4, longest * 0.71 ** i * (0.92 + next() * 0.16)),
      k = (2 * PI) / l,
      fan = (i % 2 ? 1 : -1) * (0.12 + i * 0.085) * (0.6 + next() * 0.7),
      a = from + fan,
      high = 0.0105 * l * min(1.25, wind / 9) * (i === 0 ? 0.85 : 1),
      steep = min(0.9 / (k * high * WAVES), 0.78);
    waves.push({ x: cos(a), z: sin(a), k, w: sqrt(G * k), high, steep, phase: next() * 6.28 });
  }
  const U = {
    uTime: { value: 0 },
    uWaveA: { value: waves.map((w) => new THREE.Vector4(w.x, w.z, w.k, w.w)) },
    uWaveB: { value: waves.map((w) => V(w.high, w.steep, w.phase)) },
    uCalm: { value: 1 },
    uTop: { value: C(0) },
    uLow: { value: C(0) },
    uDeep: { value: C(0) },
    uShine: { value: C(0) },
    uSunWay: { value: V(0, 1, 0) },
    uSunColour: { value: C(0) },
    uPower: { value: 1 },
    uHaze: { value: 0.001 },
    uClouds: { value: 0.5 },
    uWind: { value: wind },
    uDrift: { value: new THREE.Vector2(cos(from), sin(from)) },
    uLampAt: { value: V(0, -999, 0) },
    uLampWay: { value: V(1, 0, 0) },
    uLampColour: { value: C(0) },
    uTrail: { value: Array.from({ length: TRAIL }, () => new THREE.Vector4(0, 0, 0, 0)) },
    uHull: { value: new THREE.Vector4(0, 0, 0, 0) },
    uHullWay: { value: new THREE.Vector2(1, 0) },
    uHullOn: { value: 0 },
  };

  // rings round the camera: fine near, wide far away. The ground under every point stays the same while the camera moves, so nothing swims
  const RINGS = Math.round(210 * detail),
    PARTS = Math.round(300 * detail),
    p = [],
    index = [];
  for (let r = 0; r <= RINGS; r++) {
    const d = r === 0 ? 0 : 9 * (exp((r / RINGS) * 6.4) - 1) + r * 0.12;
    for (let a = 0; a < PARTS; a++) p.push(cos((a / PARTS) * 2 * PI) * d, 0, sin((a / PARTS) * 2 * PI) * d);
  }
  for (let r = 0; r < RINGS; r++)
    for (let a = 0; a < PARTS; a++) {
      const b = (a + 1) % PARTS,
        i = r * PARTS;
      index.push(i + a, i + b, i + PARTS + a, i + b, i + PARTS + b, i + PARTS + a);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setIndex(index);
  const sea = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      uniforms: U,
      side: THREE.DoubleSide,
      vertexShader: `
        uniform float uTime,uCalm; uniform vec4 uWaveA[${WAVES}]; uniform vec3 uWaveB[${WAVES}]; varying vec3 vAt;
        varying vec2 vFlat; varying float vFar;
        void main(){
          vec2 f=(modelMatrix*vec4(position,1.)).xz; vec3 o=vec3(f.x,0.,f.y); float far=distance(f,cameraPosition.xz);
          for(int i=0;i<${WAVES};i++){
            vec4 a=uWaveA[i]; vec3 b=uWaveB[i]; float keep=uCalm*(1.-smoothstep(9.,26.,far*a.z*.035));
            float t=a.z*dot(a.xy,f)-a.w*uTime+b.z,h=b.x*keep; o.y+=h*sin(t); o.xz+=a.xy*(b.y*h*cos(t));
          }
          vAt=o; vFlat=f; vFar=far; gl_Position=projectionMatrix*viewMatrix*vec4(o,1.);
        }
      `,
      fragmentShader: `
        ${SKY} uniform vec3 uDeep,uShine; uniform float uCalm,uWind,uHullOn; uniform vec2 uDrift,uHullWay;
        uniform vec4 uWaveA[${WAVES}],uTrail[${TRAIL}],uHull; uniform vec3 uWaveB[${WAVES}]; varying vec3 vAt;
        varying vec2 vFlat; varying float vFar;
        vec2 ripple(vec2 p,float s,float t){
          vec2 e=vec2(.14,0.); p*=s; float a=n2(p+t); return vec2(n2(p+e+t)-a,n2(p+e.yx+t)-a)/e.x;
        }
        void main(){
          // the slope of the sea is worked out anew for every pixel; J tells how far the surface is pressed together: there it breaks
          vec3 n=vec3(0.,1.,0.); float jx=1.,jz=1.,jm=0.;
          for(int i=0;i<${WAVES};i++){
            vec4 a=uWaveA[i]; vec3 b=uWaveB[i]; float keep=uCalm*(1.-smoothstep(5.,17.,vFar*a.z*.03));
            float t=a.z*dot(a.xy,vFlat)-a.w*uTime+b.z,wa=a.z*b.x*keep,c=cos(t),q=b.y*wa*sin(t); n.xz-=a.xy*wa*c;
            n.y-=q; jx-=a.x*a.x*q; jz-=a.y*a.y*q; jm-=a.x*a.y*q;
          }
          n=normalize(n); float J=jx*jz-jm*jm,near=exp(-vFar*.012),mid=exp(-vFar*.0035);
          vec2 w=uDrift*uTime,r=ripple(vFlat-w*.9,.55,0.)*.055*mid+ripple(vFlat*mat2(.8,.6,-.6,.8)-w*1.5,1.7,
              3.)*.05*mid+ripple(vFlat*mat2(.6,-.8,.8,.6)-w*2.1,5.1,7.)*.05*near;
          n=normalize(n+vec3(r.x,0.,r.y)*(.55+uWind*.055)); vec3 v=normalize(cameraPosition-vAt);
          float face=max(dot(n,v),0.);
          if(dot(n,v)<.04){ n=normalize(n+v*(.04-dot(n,v))); face=.04; }
          float rough=mix(.03,.32,1.-exp(-vFar*.004)),fresnel=.02+.98*pow(max(1.-face,0.),5.)*(1.-rough*.75);
          vec3 m=reflect(-v,n); m.y=abs(m.y); vec3 mirror=sky(normalize(m+vec3(0.,rough*.35,0.)),.55);
          // light that comes through the thin top of a wave, seen against the sun
          float crest=clamp(vAt.y*.32/(uWind*.11)+.32,0.,1.5),through=pow(max(dot(v,-uSunWay)*.5+.5,0.),
              3.)*crest*crest;
          vec3 body=uDeep+uShine*(through*.85*min(1.3,uPower*.6)+.075*crest*min(1.,uPower)+pow(max(1.-face,0.),
              2.)*.05*min(1.,uPower));
          vec3 c=mix(body,mirror,fresnel);
          // the path of sun or moon: many small mirrors, wider far away
          vec3 h=normalize(uSunWay+v);
          float nh=max(dot(n,h),0.),a2=pow(.045+rough*.5,2.),gl=a2/(3.14159*pow(nh*nh*(a2-1.)+1.,2.));
          c+=uSunColour*uPower*min(gl*.055,7.)*smoothstep(-.05,.12,uSunWay.y);
          // foam: on crests that break, in streaks along the wind, round the hull and in the trail
          vec2 fp=vFlat*.55;
          float net=1.-abs(n2(fp+w*.12)*2.-1.),fine=n2(vFlat*2.6-w*.3),lace=smoothstep(.35,.95,net*.62+fine*.5);
          float white=(1.-smoothstep(.3,max(.301,.82-.012*uWind),J+fine*.12))*lace*1.3+(1.-smoothstep(.0,.42,J))*.7+smoothstep(.62,1.,
              crest+fine*.16-.05)*lace*smoothstep(8.,14.,uWind)*.95*mid;
          float streak=smoothstep(.72,.95,n2(vec2(dot(vFlat,uDrift)*.05,dot(vFlat,vec2(-uDrift.y,
              uDrift.x))*.42)))*smoothstep(7.,15.,uWind)*.22*lace;
          white+=streak*mid;
          if(uHullOn>.5){
            vec2 d=vFlat-uHull.xy,q=vec2(dot(d,uHullWay),dot(d,vec2(-uHullWay.y,uHullWay.x)));
            float e=length(q/vec2(uHull.z*.56,uHull.w*.62));
            white+=(1.-smoothstep(.86,1.34,e+fine*.24-.12))*.9*lace*min(1.,.35+uHullOn-1.);
            // the bow wave: two arms that open behind the bow, thick at the hull, torn and thin further out
            float back=uHull.z*.5-q.x;
            if(back>0.){
              float go=uHullOn-1.,arm=uHull.w*.5*smoothstep(0.,uHull.z*.3,back)+back*.17,thick=.35+back*.045,
              off=(abs(q.y)-arm)/thick;
              white+=exp(-off*off)*exp(-back/(uHull.z*1.1))*go*(.3+1.1*lace)*smoothstep(0.,1.5,back);
            }
            // the foam of the trail is a fine net: closed and white behind the stern, then holes grow in it until only threads are left
            float tn=n2(vFlat*1.3-w*.1)*.5+n2(vFlat*3.7+7.)*.3+n2(vFlat*8.3)*.2,tw=1.-abs(n2(vFlat*2.1+3.)*2.-1.);
            float web=tn*.62+tw*.42;
            for(int i=0;i<${TRAIL}-1;i++){
              vec4 a=uTrail[i],b=uTrail[i+1]; if(a.w<=0.||b.w<=0.)continue; vec2 k=b.xy-a.xy,o=vFlat-a.xy;
              float t=clamp(dot(o,k)/max(dot(k,k),1e-4),0.,1.),dd=length(o-k*t),wd=mix(a.z,b.z,t),st=mix(a.w,b.w,t);
              float edge=exp(-pow((dd-wd)/(wd*.2+.35),2.))*.95,core=(1.-smoothstep(wd*.45,wd*1.05,dd))*.72;
              float hole=mix(.8,.36,st*st);
              white=max(white,min(1.,edge+core)*(.3+.55*st)*smoothstep(hole-.08,hole+.3,web)*smoothstep(0.,.12,st));
            }
          }
          white=clamp(white,0.,1.);
          vec3 foam=mix(uLow,uTop,.4)*.72+uSunColour*uPower*.17*(.55+.45*max(dot(n,uSunWay),0.));
          foam=mix(foam,vec3(dot(foam,vec3(.3,.5,.2))),.55)*1.45;
          // paler and brighter than the sky, or it vanishes in the mirror at dusk
          // the lamp: a cone that lies on the water and glitters towards the eye
          vec3 l=vAt-uLampAt; float ld=length(l); l/=ld;
          float cone=smoothstep(.9925,.9992,dot(normalize(l.xz),normalize(uLampWay.xz)))*exp(-ld*.0032);
          vec3 lh=normalize(v-l); float lg=pow(max(dot(n,lh),0.),90.); vec3 lamp=uLampColour*cone;
          c+=lamp*(min(lg*1.3,.6)+.05*pow(max(dot(n,-l),0.),2.)*(.25+crest)+.003); foam+=lamp*.2;
          c=mix(c,foam,white*.9); float hz=1.-exp(-pow(vFar*uHaze,1.35)); vec3 away=normalize(vec3(-v.x,.012,-v.z));
          c=mix(c,sky(away,0.),hz); if(!(c.r+c.g+c.b<1e4))c=uLow; gl_FragColor=vec4(clamp(c,0.,40.),1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
    }),
  );
  sea.frustumCulled = false;
  sea.name = 'sea';
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(4000, 48, 24),
    new THREE.ShaderMaterial({
      uniforms: U,
      side: THREE.BackSide,
      depthWrite: false,
      vertexShader: `
          varying vec3 vWay;
          void main(){
            vWay=position; gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
            gl_Position.z=gl_Position.w*.99999;
          }
        `,
      fragmentShader: `
        ${SKY} varying vec3 vWay;
        void main(){
          vec3 d=normalize(vWay); vec3 c=sky(vec3(d.x,max(d.y,.004),d.z),1.); float s=dot(d,uSunWay);
          c+=uSunColour*uPower*(smoothstep(.99955,.99975,s)*2.2+pow(max(s,0.),900.)*.5);
          float dark=1.-smoothstep(.005,.018,dot(uTop,vec3(.33)));
          if(dark>0.&&d.y>.02){
            vec2 p=vec2(atan(d.z,d.x)*90.,d.y*150.); float k=h2(floor(p)); vec2 f=fract(p)-.5;
            c+=vec3(.8,.88,1.)*step(.985,k)*(1.-smoothstep(.0,.22,length(f)))*dark*smoothstep(.02,.3,
                d.y)*(.6+.4*sin(uTime*2.+k*400.));
          }
          gl_FragColor=vec4(c,1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
    }),
  );
  dome.frustumCulled = false;
  dome.renderOrder = -10;
  dome.name = 'sky';
  object.add(dome, sea);

  const sun = new THREE.DirectionalLight(0xffffff, 1),
    air = new THREE.HemisphereLight(0xffffff, 0x000000, 1),
    lights = new THREE.Group().add(sun, sun.target, air),
    now = {};
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.normalBias = 0.05;
  Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 260 });
  object.add(lights);
  function setMood(name, part = 1) {
    const m = MOODS[name];
    if (!m) throw new Error(`ocean: mood is ${Object.keys(MOODS).join(', ')}, not ${name}`);
    const k = now.top ? part : 1,
      c = (key) => {
        now[key] = now[key] ? now[key].lerp(C(m[key]), k) : C(m[key]);
        return now[key];
      },
      x = (key) => (now[key] = now[key] === undefined ? m[key] : now[key] + (m[key] - now[key]) * k);
    U.uTop.value.copy(c('top'));
    U.uLow.value.copy(c('low'));
    U.uDeep.value.copy(c('deep'));
    U.uShine.value.copy(c('shine'));
    U.uSunColour.value.copy(c('sun'));
    U.uPower.value = x('power');
    U.uHaze.value = x('haze');
    const h = (x('high') * PI) / 180,
      a = (x('round') * PI) / 180,
      r = x('air');
    U.uSunWay.value.set(cos(h) * cos(a), sin(h), cos(h) * sin(a));
    U.uClouds.value = name === 'storm' ? 1 : 0.5;
    sun.color.copy(now.sun);
    sun.intensity = now.power;
    air.color.copy(now.low).lerp(now.top, 0.35);
    air.groundColor.copy(now.deep).lerp(now.shine, 0.3);
    air.intensity = 1.6 * r + 0.25;
    return ocean;
  }
  // which drop is now above this place? It was pushed sideways, so go back a few times. Without this a ship hangs in the air beside the crest
  const shift = (x, z, out) => {
      let ox = 0,
        oy = 0,
        oz = 0;
      const t = U.uTime.value,
        calm = U.uCalm.value;
      for (const w of waves) {
        const a = w.k * (w.x * x + w.z * z) - w.w * t + w.phase,
          h = w.high * calm;
        oy += h * sin(a);
        const c = w.steep * h * cos(a);
        ox += w.x * c;
        oz += w.z * c;
      }
      out[0] = ox;
      out[1] = oy;
      out[2] = oz;
      return out;
    },
    tmp = [0, 0, 0];
  const height = (x, z) => {
    let px = x,
      pz = z;
    for (let i = 0; i < 4; i++) {
      shift(px, pz, tmp);
      px = x - tmp[0];
      pz = z - tmp[2];
    }
    return shift(px, pz, tmp)[1];
  };

  let boat = null,
    lamp = null;
  const rocks = [];
  const shore = (x, z, radius) => {
    rocks.push({ x, z, radius });
    return ocean;
  }; // a ship slides along it, it is never held
  function float(ship, { long = 20, wide = 6, deep = 0, speed = 9, turn = 0.42 } = {}) {
    // long, wide in metres, the bow looks along +x. deep: metres it sinks in, if the waterline of the model is not at y = 0. speed: m/s at full gas
    const trail = [],
      state = {
        x: ship.position.x,
        z: ship.position.z,
        y: height(ship.position.x, ship.position.z),
        vy: 0,
        way: -ship.rotation.y,
        pitch: 0,
        vp: 0,
        roll: 0,
        vr: 0,
        speed: 0,
        helm: 0,
      };
    let since = 0;
    boat = {
      object: ship,
      state,
      long,
      wide,
      update(dt, { gas = 0, helm = 0 } = {}) {
        dt = min(dt, 0.05);
        const s = state,
          k = (r) => 1 - exp(-dt * r);
        s.speed += (gas * speed - s.speed) * k(gas ? 0.35 : 0.22);
        s.helm += (helm - s.helm) * k(1.6);
        s.way += s.helm * turn * (s.speed / speed) * dt;
        const cx = cos(s.way),
          cz = sin(s.way);
        s.x += cx * s.speed * dt;
        s.z += cz * s.speed * dt;
        s.touch = false;
        for (const r of rocks) {
          const dx = s.x - r.x,
            dz = s.z - r.z,
            d = hypot(dx, dz) || 1,
            keep = r.radius + wide * 0.5 + long * 0.32 * Math.abs((cx * dx + cz * dz) / d);
          if (d < keep) {
            s.touch = true;
            s.x = r.x + (dx / d) * keep;
            s.z = r.z + (dz / d) * keep;
            const head = -(cx * dx + cz * dz) / d;
            if (head > 0) {
              s.way += (cx * dz - cz * dx > 0 ? 1 : -1) * head * 1.1 * dt;
              s.speed *= exp(-head * 0.9 * dt);
            }
          }
        }
        // the sea is felt at bow, stern and both sides; the hull is heavy, so it follows late and swings on
        const L = long * 0.42,
          W = wide * 0.45,
          bow = height(s.x + cx * L, s.z + cz * L),
          stern = height(s.x - cx * L, s.z - cz * L),
          left = height(s.x + cz * W, s.z - cx * W),
          right = height(s.x - cz * W, s.z + cx * W),
          middle = height(s.x, s.z),
          want = (bow + stern + left + right + middle * 2) / 6,
          heavy = sqrt(20 / max(4, long));
        s.vy += ((want - s.y) * 7.5 * heavy - s.vy * 2.7 * heavy) * dt;
        s.y += s.vy * dt;
        const tp = atan2(bow - stern, L * 2) + (s.speed / speed) * 0.02,
          tr = atan2(left - right, W * 2) * 0.62 + ((s.helm * s.speed) / speed) * 0.13;
        s.vp += ((tp - s.pitch) * 5.5 * heavy - s.vp * 2.2 * heavy) * dt;
        s.pitch += s.vp * dt;
        s.vr += ((tr - s.roll) * 3.8 * heavy - s.vr * 1.15 * heavy) * dt;
        s.roll += s.vr * dt;
        ship.position.set(s.x, s.y - deep, s.z);
        ship.rotation.set(s.roll, -s.way, s.pitch, 'YZX');
        since += dt * max(0.3, s.speed);
        for (const q of trail) {
          q.age += dt;
          q.wide += dt * (0.55 + q.force * 0.9);
        }
        if (since > long * 0.16) {
          since = 0;
          trail.unshift({
            x: s.x - cx * long * 0.44,
            z: s.z - cz * long * 0.44,
            wide: wide * 0.42,
            age: 0,
            force: min(1, s.speed / speed),
          });
          if (trail.length > TRAIL - 1) trail.pop();
        }
        const list = U.uTrail.value;
        list[0].set(s.x - cx * long * 0.3, s.z - cz * long * 0.3, wide * 0.4, min(1, s.speed / speed));
        for (let i = 1; i < TRAIL; i++) {
          const q = trail[i - 1];
          if (q) list[i].set(q.x, q.z, q.wide, max(0, q.force * exp(-q.age * 0.075) * (1 - i / TRAIL)));
          else list[i].w = 0;
        }
        U.uHull.value.set(s.x, s.z, long, wide);
        U.uHullWay.value.set(cx, cz);
        U.uHullOn.value = 1 + min(1, s.speed / speed);
        sun.target.position.set(s.x, 0, s.z);
        sun.position.copy(sun.target.position).addScaledVector(U.uSunWay.value, 120);
        return s;
      },
    };
    return boat;
  }
  function lighthouse({ at = [60, 30, -120], every = 9, colour = '#ffe2a8', power = 5, far = 420, wide = 0.05 } = {}) {
    // at: the lamp itself. every: seconds for one turn
    const beam = new THREE.Group(),
      cone = new THREE.CylinderGeometry(far * wide, 0.5, far, 40, 1, true).translate(0, far / 2, 0).rotateZ(-PI / 2),
      m = new THREE.ShaderMaterial({
        uniforms: { uColour: { value: C(colour) }, uFar: { value: far }, uTime: U.uTime, uStrong: { value: 1 } },
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        vertexShader: `
            varying vec3 vP,vN,vV;
            void main(){
              vP=position; vec4 w=modelMatrix*vec4(position,1.); vN=normalize(mat3(modelMatrix)*normal);
              vV=normalize(cameraPosition-w.xyz); gl_Position=projectionMatrix*viewMatrix*w;
            }
          `,
        fragmentShader: `
          varying vec3 vP,vN,vV; uniform vec3 uColour; uniform float uFar,uTime,uStrong;
          float h(vec2 p){ p=fract(p*vec2(123.34,345.45)); p+=dot(p,p+34.345); return fract(p.x*p.y); }
          float n(vec2 p){
            vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
            return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);
          }
          void main(){
            float t=vP.x/uFar,edge=pow(abs(dot(normalize(vN),normalize(vV))),2.4),a=edge*pow(max(1.-t,0.),
                1.7)*smoothstep(0.,.012,t);
            a*=.72+.5*n(vec2(vP.x*.05-uTime*.6,vP.y*.12)); gl_FragColor=vec4(uColour*a*.34*uStrong,1.);
          }
        `,
      });
    for (const s of [0, PI]) {
      const c = new THREE.Mesh(cone, m);
      c.rotation.y = s;
      c.frustumCulled = false;
      beam.add(c);
    }
    beam.position.set(...at);
    const glow = new THREE.PointLight(colour, 900, 90, 2);
    glow.position.set(...at);
    const flare = new THREE.Mesh(
      new THREE.SphereGeometry(1.1, 16, 12),
      new THREE.MeshBasicMaterial({ color: C(colour).multiplyScalar(3) }),
    );
    flare.position.set(...at);
    // the light in the air round the lamp: small from the side, dazzling when the beam sweeps over us
    const halo = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({
        uniforms: { uColour: { value: C(colour) }, uHit: { value: 0 }, uStrong: m.uniforms.uStrong },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexShader: `
          varying vec2 vAt; uniform float uHit;
          void main(){
            vAt=position.xy; vec4 v=modelViewMatrix*vec4(0.,0.,0.,1.); v.xy+=position.xy*(7.+16.*uHit);
            gl_Position=projectionMatrix*v;
          }
        `,
        fragmentShader: `
          varying vec2 vAt; uniform vec3 uColour; uniform float uHit,uStrong;
          void main(){
            float r=length(vAt); float soft=pow(max(1.-r,0.),3.);
            float ray=exp(-abs(vAt.y)*46.)*pow(max(1.-abs(vAt.x),0.),2.)*uHit;
            gl_FragColor=vec4(uColour*(soft*(.35+1.5*uHit)+ray*.8)*uStrong,1.);
          }
        `,
      }),
    );
    halo.position.set(...at);
    halo.frustumCulled = false;
    halo.renderOrder = 6;
    object.add(beam, glow, flare, halo);
    lamp = {
      beam,
      glow,
      flare,
      halo,
      every,
      power,
      strong(v) {
        m.uniforms.uStrong.value = v;
        lamp.power = power * v;
      },
    };
    U.uLampAt.value.set(...at);
    U.uLampColour.value.copy(C(colour));
    return lamp;
  }
  function update(camera, dt = 1 / 60) {
    U.uTime.value += dt;
    sea.position.set(camera.position.x, 0, camera.position.z);
    if (lamp) {
      const a = (U.uTime.value / lamp.every) * 2 * PI;
      lamp.beam.rotation.y = -a;
      U.uLampWay.value.set(cos(a), 0, sin(a));
      const to = V().subVectors(camera.position, lamp.beam.position).setY(0).normalize(),
        hit = Math.abs(to.dot(U.uLampWay.value));
      if (to.dot(U.uLampWay.value) < 0) U.uLampWay.value.negate();
      U.uLampColour.value.copy(lamp.flare.material.color).multiplyScalar(lamp.power / 3);
      lamp.halo.material.uniforms.uHit.value = hit ** 90;
    }
  }
  const ocean = {
    object,
    sea,
    dome,
    sun,
    air,
    lights,
    waves,
    uniforms: U,
    height,
    float,
    shore,
    lighthouse,
    update,
    mood: setMood,
    moods: Object.keys(MOODS),
    calm(k) {
      U.uCalm.value = k;
    },
    get time() {
      return U.uTime.value;
    },
  };
  return setMood(mood);
}
