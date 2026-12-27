// The sun in a room: beams in the air, dust that glitters in them, glow round bright things, and the glare of a lens. One call instead of renderer.render.
//   const air = createSunbeams(renderer, scene, camera, { sun, room: [0, 0, -7, 9, 3, 0] });
//   air.look();                 once when all stands, and again when something that throws shadow has moved
//   every picture:  air.render(dt);      window resized:  air.size(innerWidth, innerHeight, ratio);
// sun      a DirectionalLight whose shadow camera covers the room;  its colour and strength colour the beams
// room     where there is air: [x0, y0, z0, x1, y1, z1] in metres. Outside it nothing is drawn
// thick    how full of dust the air is (1; 3 is a cathedral, 0.3 a clean hall);  dust: number of motes (900)
// bright   like the exposure of a camera (0.74);  glow (0.16);  glare: 0 to 1, what the sun does to the lens
// hide     things that throw no shadow worth a beam: sky, panes, far hills; also air.look([more, of, them])
// air.low = true for weak graphics cards; with steady: true (it is) it chooses that by itself, and then fewer points
// air.uniforms and SUNLIT let other materials ask `sunlit(place, towardsTheSun)`: curtains, leaves. The last step also turns light into
//     colours for the screen: leave the renderer's toneMapping alone
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

export const SUNLIT = `
  uniform sampler2D uSunDepth; uniform mat4 uSunM; uniform vec3 uToSun, uSunCol; uniform float uTime;
  float sunlit(vec3 p, float away){ vec4 q=uSunM*vec4(p+uToSun*away,1.); vec3 s=q.xyz*.5+.5; if(s.x<0.||s.x>1.||s.y<0.||s.y>1.)return 0.; return step(s.z-.0006,textureLod(uSunDepth,s.xy,0.).r); }`;

const V = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
  pass = (fragmentShader, uniforms) =>
    new FullScreenQuad(
      new THREE.ShaderMaterial({ vertexShader: V, fragmentShader, uniforms, depthTest: false, depthWrite: false }),
    );

export function createSunbeams(
  renderer,
  scene,
  camera,
  { sun, room, thick = 1, dust = 900, bright = 0.74, glow = 0.16, glare = 1, hide = [], steady = true } = {},
) {
  if (!sun?.isDirectionalLight || room?.length !== 6)
    throw new Error('sunbeams: a DirectionalLight as sun, and room: [x0, y0, z0, x1, y1, z1]');
  renderer.toneMapping = THREE.NoToneMapping;
  const HF = THREE.HalfFloatType,
    target = (o = {}) => new THREE.WebGLRenderTarget(4, 4, { type: HF, depthBuffer: false, ...o }),
    main = target({ depthBuffer: true, samples: 4 }),
    beamA = target(),
    beamB = target(),
    sum = target(),
    sunDepth = new THREE.WebGLRenderTarget(2048, 2048);
  main.depthTexture = new THREE.DepthTexture(4, 4, THREE.FloatType);
  sunDepth.depthTexture = new THREE.DepthTexture(2048, 2048, THREE.FloatType);
  const shared = {
      uTime: { value: 0 },
      uSunDepth: { value: sunDepth.depthTexture },
      uSunM: { value: new THREE.Matrix4() },
      uToSun: { value: new THREE.Vector3() },
      uSunCol: { value: new THREE.Color() },
    },
    eye = {
      uInv: { value: new THREE.Matrix4() },
      uEye: { value: new THREE.Vector3() },
      uDepth: { value: main.depthTexture },
      uLow: { value: new THREE.Vector3(...room.slice(0, 3)) },
      uTop: { value: new THREE.Vector3(...room.slice(3)) },
      uThick: { value: thick },
    };

  // dust: the same motes every time
  let seed = 3;
  const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647,
    seat = new Float32Array(dust * 4);
  for (let i = 0; i < dust; i++)
    seat.set([...[0, 1, 2].map((k) => room[k] + rnd() * (room[k + 3] - room[k]) * (k === 1 ? 0.9 : 1)), rnd()], i * 4);
  const shape = new THREE.BufferGeometry();
  shape.setAttribute('position', new THREE.BufferAttribute(new Float32Array(dust * 3), 3));
  shape.setAttribute('seat', new THREE.BufferAttribute(seat, 4));
  const motes = new THREE.Points(
    shape,
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { ...shared, uHigh: { value: 900 } },
      vertexShader: `attribute vec4 seat;varying float vL,vB;uniform float uHigh;${SUNLIT}
        void main(){vec3 p=seat.xyz;float t=uTime*.05+seat.w*40.;p+=vec3(sin(t*1.3+seat.y*5.),sin(t+seat.x*3.)*.7,cos(t*1.1+seat.z*4.))*.16;
        vec4 v=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;float z=max(.12,-v.z);
        // what is not in focus becomes a large pale disc
        float blur=abs(1./z-1./3.2)*.0045;float s=.0016+seat.w*seat.w*.0022+blur;gl_PointSize=clamp(s*uHigh/z*1.1+blur*uHigh*.35,1.2,20.);
        vB=clamp(.0032/s,.03,1.);vec3 e=normalize(p-cameraPosition);float c=max(dot(e,uToSun),0.);vL=sunlit(p,0.)*(.12+2.6*pow(c,5.));}`,
      fragmentShader: `varying float vL,vB;uniform vec3 uSunCol;void main(){float d=length(gl_PointCoord-.5)*2.;if(d>1.||vL<.01)discard;
        gl_FragColor=vec4(uSunCol*vL*vB*(1.-smoothstep(.55,1.,d))*(.75+.4*d)*.42,1.);}`,
    }),
  );
  motes.frustumCulled = false;
  scene.add(motes);

  const beams = pass(
    `varying vec2 vUv;uniform sampler2D uDepth;uniform mat4 uInv;uniform vec3 uEye,uLow,uTop;uniform float uSteps,uThick;${SUNLIT}
    float h(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
    float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
    void main(){float d=texture2D(uDepth,vUv).r;vec4 q=uInv*vec4(vUv*2.-1.,d*2.-1.,1.);vec3 e=q.xyz/q.w-uEye;float far=length(e);e/=far;
      // only the air of the room counts
      vec3 lo=(uLow-uEye)/e,hi=(uTop-uEye)/e,b=max(lo,hi),a=min(lo,hi);float in_=max(0.,max(a.x,max(a.y,a.z)));far=min(far,min(b.x,min(b.y,b.z)));if(far<=in_){gl_FragColor=vec4(0.,0.,0.,far);return;}
      float g=.56,c=dot(e,uToSun),phase=(1.-g*g)/pow(1.+g*g-2.*g*c,1.5)*.0796;
      float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))+fract(uTime*7.13)),s=(far-in_)/uSteps,l=0.;
      for(float i=0.;i<uSteps;i++){vec3 p=uEye+e*(in_+s*(i+j));float v=sunlit(p,0.);if(v>0.)l+=v*(.55+.9*n3(p*1.7+vec3(uTime*.05,-uTime*.03,uTime*.02)));}
      gl_FragColor=vec4(uSunCol*l*s*(phase+.012)*.0135*uThick,far);}`,
    { ...shared, ...eye, uSteps: { value: 44 } },
  );

  const soften = pass(
    `varying vec2 vUv;uniform sampler2D map;uniform vec2 step1;void main(){vec4 m=texture2D(map,vUv);vec3 a=m.rgb;float w=1.;
      for(float i=1.;i<=4.;i++)for(float s=-1.;s<=1.;s+=2.){vec4 t=texture2D(map,vUv+step1*i*s*1.4);float k=exp(-i*i*.12)*exp(-abs(t.a-m.a)*3.);a+=t.rgb*k;w+=k;}gl_FragColor=vec4(a/w,m.a);}`,
    { map: { value: null }, step1: { value: new THREE.Vector2() } },
  );

  const join = pass(
    `varying vec2 vUv;uniform sampler2D a,b;void main(){gl_FragColor=vec4(min(texture2D(a,vUv).rgb,vec3(26.))+texture2D(b,vUv).rgb,1.);}`,
    { a: { value: main.texture }, b: { value: beamA.texture } },
  );

  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), glow, 0.7, 2.2);
  const last = pass(
    `varying vec2 vUv;uniform sampler2D map,uDepth;uniform vec4 uSunAt;uniform vec3 uSunCol;uniform float uTime,uRatio,uExposure,uGlare;
    vec3 aces(vec3 v){v=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*v;vec3 a=v*(v+.0245786)-.000090537,b=v*(.983729*v+.4329510)+.238081;v=a/b;return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*v,0.,1.);}
    float r1(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
    void main(){vec2 c=vUv-.5;float r2=dot(c,c);
      // a real lens bends red and blue a little differently at its edge
      vec3 v=vec3(texture2D(map,vUv-c*r2*.006).r,texture2D(map,vUv).g,texture2D(map,vUv+c*r2*.006).b);
      if(uSunAt.w>.5){float open=0.;for(int i=0;i<9;i++){vec2 o=vec2(cos(float(i)*2.4),sin(float(i)*2.4))*.0045*sqrt(float(i));open+=step(.99999,texture2D(uDepth,uSunAt.xy+o*vec2(1./uRatio,1.)).r);}
        open/=9.;vec2 inside=step(vec2(0.),uSunAt.xy)*step(uSunAt.xy,vec2(1.));open*=inside.x*inside.y;
        vec2 d=(vUv-uSunAt.xy)*vec2(uRatio,1.);float l=length(d),a=atan(d.y,d.x);
        vec3 f=uSunCol*(.020/(l*9.+.05)*exp(-l*1.6)+.05*exp(-l*26.));
        f+=uSunCol*.02*pow(abs(cos(a*3.+.4)),90.)*exp(-l*4.5);
        f+=vec3(1.,.55,.25)*.35*(1.-smoothstep(.0,.012,abs(l-.31)))*.25;
        for(int i=0;i<5;i++){float k=float(i);vec2 p=(.5-uSunAt.xy)*(.55+k*.42);vec2 q=(vUv-.5-p*(k<2.?.6:1.))*vec2(uRatio,1.);float s=.018+.022*fract(k*.37+.2)+.012*k,g=length(q);f+=mix(vec3(1.,.6,.3),vec3(.45,.8,.65),fract(k*.61))*.075*(1.-smoothstep(s*.72,s,g))*(.35+g/s);}
        v+=f*open*uGlare;}
      v*=uExposure*(1.-r2*.62);
      v=aces(v*1.45);
      // warm lights, a little green-blue in the dark
      float y=dot(v,vec3(.2126,.7152,.0722));v=mix(v*vec3(.93,.995,1.09)+vec3(0.,.004,.012),v*vec3(1.03,1.,.955),smoothstep(.05,.7,y));v=mix(vec3(y),v,1.09);
      v=pow(max(v,0.),vec3(1./2.2));v+=(r1(vUv*917.+fract(uTime))-.5)*.012;gl_FragColor=vec4(v,1.);}`,
    {
      ...shared,
      map: { value: sum.texture },
      uDepth: { value: main.depthTexture },
      uSunAt: { value: new THREE.Vector4() },
      uRatio: { value: 1 },
      uExposure: { value: bright },
      uGlare: { value: glare },
    },
  );

  const from = new THREE.Vector3(),
    to = new THREE.Vector3(),
    at = new THREE.Vector3(),
    ahead = new THREE.Vector3();
  let wide = 1,
    high = 1,
    ratio = 1,
    low = false,
    slow = 0,
    count = 0;
  const air = {
    uniforms: shared,
    dust: motes,
    materials: { beams: beams.material, last: last.material },
    get low() {
      return low;
    },
    set low(v) {
      low = !!v;
      air.size(wide, high, ratio);
    },
    size(w, h, r = ratio) {
      [wide, high, ratio] = [w, h, r];
      renderer.setPixelRatio(r);
      renderer.setSize(w, h);
      const a = Math.max(1, Math.round(w * r)),
        b = Math.max(1, Math.round(h * r)),
        k = low ? 4 : 2;
      main.setSize(a, b);
      sum.setSize(a, b);
      for (const t of [beamA, beamB]) t.setSize(Math.max(1, Math.round(a / k)), Math.max(1, Math.round(b / k)));
      bloom.setSize(a, b);
      motes.material.uniforms.uHigh.value = b;
      last.material.uniforms.uRatio.value = a / b;
      beams.material.uniforms.uSteps.value = low ? 20 : 44;
      air.onsize?.(a, b, low);
    },
    look(more = []) {
      sun.updateMatrixWorld();
      sun.target.updateMatrixWorld();
      sun.shadow.updateMatrices(sun);
      const c = sun.shadow.camera;
      shared.uSunM.value.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse);
      shared.uToSun.value
        .copy(from.setFromMatrixPosition(sun.matrixWorld))
        .sub(to.setFromMatrixPosition(sun.target.matrixWorld))
        .normalize();
      shared.uSunCol.value.copy(sun.color).multiplyScalar(sun.intensity);
      const away = [motes, ...hide, ...more],
        seen = away.map((o) => o.visible),
        before = renderer.getRenderTarget(),
        { autoUpdate, needsUpdate } = renderer.shadowMap;
      // three.js would draw its own shadows in the middle of this and leave an empty picture: all air lit, beams that are only fog
      renderer.shadowMap.autoUpdate = renderer.shadowMap.needsUpdate = false;
      for (const o of away) o.visible = false;
      renderer.setRenderTarget(sunDepth);
      renderer.clear();
      renderer.render(scene, c);
      renderer.setRenderTarget(before);
      away.forEach((o, i) => (o.visible = seen[i]));
      Object.assign(renderer.shadowMap, { autoUpdate, needsUpdate });
      sun.shadow.needsUpdate = true;
    },
    render(dt = 0) {
      shared.uTime.value += dt;
      camera.updateMatrixWorld();
      renderer.setRenderTarget(main);
      renderer.clear();
      renderer.render(scene, camera);
      eye.uInv.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse);
      eye.uEye.value.setFromMatrixPosition(camera.matrixWorld);
      renderer.setRenderTarget(beamA);
      beams.render(renderer);
      for (const [a, b, x, y] of [
        [beamA, beamB, 1 / beamA.width, 0],
        [beamB, beamA, 0, 1 / beamA.height],
      ]) {
        soften.material.uniforms.map.value = a.texture;
        soften.material.uniforms.step1.value.set(x, y);
        renderer.setRenderTarget(b);
        soften.render(renderer);
      }
      renderer.setRenderTarget(sum);
      join.render(renderer);
      bloom.render(renderer, null, sum, 0, false);
      at.copy(eye.uEye.value).addScaledVector(shared.uToSun.value, 200).project(camera);
      const seen = camera.getWorldDirection(ahead).dot(shared.uToSun.value) > 0.05;
      last.material.uniforms.uSunAt.value.set(at.x * 0.5 + 0.5, at.y * 0.5 + 0.5, 0, seen ? 1 : 0);
      renderer.setRenderTarget(null);
      last.render(renderer);
      // a weak card gets less work instead of fewer pictures
      if (steady && dt > 0 && ++count > 40 && !document.hidden) {
        slow += dt > 0.024 ? 1 : slow > 0 ? -0.5 : 0;
        if (slow > 45) {
          slow = 0;
          if (!low) air.low = true;
          else if (ratio > 0.55) air.size(wide, high, ratio * 0.85);
        }
      }
    },
    dispose() {
      motes.removeFromParent();
      shape.dispose();
      motes.material.dispose();
      for (const t of [main, beamA, beamB, sum, sunDepth]) t.dispose();
      for (const q of [beams, soften, join, last]) {
        q.material.dispose();
        q.dispose();
      }
      bloom.dispose();
    },
  };
  return air;
}
