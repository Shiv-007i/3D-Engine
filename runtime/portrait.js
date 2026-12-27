// Light for an anime portrait: one lamp with true shadows (a strand of hair on a cheek), a cold edge from behind, and what it falls on: skin, eyes, cloth, gold, stones.
//   const key = createKey({ from: [-0.62, 0.62, 0.78], rim: [0.72, 0.38, -0.62], window: 1 });
//   const parts = lightFace(face, key, { eyes: 'amber' });      face: from createFace({ hair: null }) of face.js
//   const cape = new THREE.Mesh(shape, drapery(key, { day: '#26356f', dark: '#080b26', inner: '#7d2743', gloss: 0.2, stars: 1 }));
//   key.shadow(renderer, [...parts, hairMesh, cape]);           once when all stands, and again after somebody has moved
// from, rim   where lamp and edge light come from;  window: 1 lets the lamp fall through a tall window, in slanting bars
// lightFace   eyes: amber, sea, violet, rose, or [deep, middle, bright] as [r, g, b] each;  skin, brows: colours;  lids, lips: make-up, 0 to 1
// drapery     day, dark: colour in light and shade;  inner: the lining;  gloss;  stars: a woven pattern (wants UVs)
// goldOf(key), gemOf(key), skinOf(key): the other materials.  inkLine(width, colour): a dark outline, on a second mesh of the same shape
// Made for a head of 0.25 m at the origin, chin down, looking to +z. The colours are made for a renderer without tone mapping, drawn into
//     a HalfFloat target; add a little UnrealBloomPass and turn it into screen colours at the end. A picture, not a crowd: one or two people
import * as THREE from 'three';

// deep, middle, bright; above 1 it glows
export const EYES = {
  amber: [
    [0.16, 0.025, 0.02],
    [0.95, 0.36, 0.05],
    [1.35, 0.93, 0.3],
  ],
  sea: [
    [0.01, 0.06, 0.12],
    [0.03, 0.42, 0.55],
    [0.35, 1.2, 1.1],
  ],
  violet: [
    [0.06, 0.015, 0.14],
    [0.36, 0.14, 0.75],
    [1.0, 0.6, 1.35],
  ],
  rose: [
    [0.14, 0.01, 0.04],
    [0.8, 0.1, 0.24],
    [1.35, 0.55, 0.62],
  ],
};
export const LIGHT = `
  uniform vec3 uKey,uRim;uniform sampler2D uKeyDepth;uniform mat4 uKeyM;uniform float uTime,uBars;
  float lit(vec3 p,float bias){vec3 s=(uKeyM*vec4(p,1.)).xyz*.5+.5;float a=0.,n=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00583))))*6.283;
    for(float i=0.;i<16.;i++){float g=sqrt((i+.5)/16.)*.0024,t=i*2.4+n;a+=step(s.z-bias,texture2D(uKeyDepth,s.xy+vec2(cos(t),sin(t))*g).r);}return a/16.;}
  // the light comes through a tall window: soft bars across her
  float bars(vec3 p){float x=dot(p,normalize(vec3(.80,.56,.12)));return 1.-uBars*.87*(1.-(smoothstep(-.150,-.142,x)*(1.-smoothstep(.128,.137,x))+smoothstep(-.31,-.302,x)*(1.-smoothstep(-.178,-.170,x))));}`;

export function createKey({ from = [-0.62, 0.62, 0.78], rim = [0.72, 0.38, -0.62], window = 0, size = 4096 } = {}) {
  const target = new THREE.WebGLRenderTarget(size, size),
    lamp = new THREE.OrthographicCamera(-0.42, 0.42, 0.42, -0.62, 0.1, 6),
    way = new THREE.Vector3(...from).normalize();
  target.depthTexture = new THREE.DepthTexture(size, size, THREE.FloatType);
  lamp.position.copy(way).multiplyScalar(3);
  lamp.lookAt(0, 0, 0);
  lamp.updateMatrixWorld();
  return {
    uniforms: {
      uTime: { value: 0 },
      uBars: { value: window },
      uKey: { value: way },
      uRim: { value: new THREE.Vector3(...rim).normalize() },
      uKeyDepth: { value: target.depthTexture },
      uKeyM: { value: new THREE.Matrix4().multiplyMatrices(lamp.projectionMatrix, lamp.matrixWorldInverse) },
    },
    shadow(renderer, meshes) {
      const s = new THREE.Scene(),
        before = renderer.getRenderTarget();
      s.overrideMaterial = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
      for (const m of meshes) {
        const c = new THREE.Mesh(m.geometry);
        m.updateWorldMatrix(true, false);
        c.matrixAutoUpdate = false;
        c.matrix.copy(m.matrixWorld);
        s.add(c);
      }
      renderer.setRenderTarget(target);
      renderer.clear();
      renderer.render(s, lamp);
      renderer.setRenderTarget(before);
      s.overrideMaterial.dispose();
    },
    dispose: () => target.dispose(),
  };
}

const RELIGHT = `varying vec3 vW;${LIGHT}
  vec3 relight(vec3 c,vec3 n){vec3 V=normalize(cameraPosition-vW);float s=lit(vW+n*.0015,.0018)*bars(vW);
    vec3 night=c*vec3(.36,.29,.50)+c*c*vec3(.05,.0,.06);vec3 day=c*vec3(1.05,.955,.92);vec3 o=mix(night,day,s);
    o+=c*vec3(.42,.10,.06)*s*(1.-s)*1.3;
    float f=pow(1.-max(dot(n,V),0.),3.)*max(dot(n,uRim),0.);o+=vec3(.55,.8,1.2)*smoothstep(.12,.5,f)*.8;return o;}`;
const IRIS = `uniform vec3 uDeep,uMid,uBright;uniform vec2 gaze;uniform float side;varying vec2 localEye;varying float lid;varying float profile;${RELIGHT}
  float h(float x){return fract(sin(x*91.7)*43758.5);}
  float n1(float x){float i=floor(x),f=fract(x);return mix(h(i),h(i+1.),f*f*(3.-2.*f));}
  float oval(vec2 u,vec2 s){float r=length(u/s),a=max(.012,.6*fwidth(r));return 1.-smoothstep(1.-a,1.+a,r);}
  void main(){vec2 p=(localEye-vec2(-.096,.011)-gaze)/vec2(.61,.80);float R=length(p),an=atan(p.y,p.x),down=(1.-smoothstep(-.85,.55,p.y));
    float ray=n1(an*9.+20.)*.5+n1(an*23.+7.)*.3+n1(an*51.)*.2;
    vec3 dark=uDeep,amber=uMid,gold=uBright;
    vec3 i=mix(dark,amber,smoothstep(.0,.62,down+ (ray-.5)*.35));i=mix(i,gold,smoothstep(.52,1.02,down+(ray-.5)*.55)*(1.-smoothstep(.35,1.,R)));
    i+=uBright*vec3(.67,.45,.4)*pow(ray,3.)*smoothstep(.28,.6,R)*(1.-smoothstep(.62,.96,R))*(.25+.9*down);
    i=mix(i,uDeep*vec3(.28,.24,1.),oval(p-vec2(0.,.03),vec2(.27,.36)));
    i+=uBright*vec3(.89,.54,.53)*(1.-smoothstep(.0,.05,abs(length((p-vec2(0.,.03))/vec2(.27,.36))-1.12)))*.35*down;
    i*=mix(1.,.16,smoothstep(.80,1.0,R));
    i+=vec3(.25,.45,.9)*smoothstep(.5,.95,p.y)*.22;
    vec3 w=mix(vec3(.97,.93,.95),vec3(.50,.42,.56),smoothstep(.30,.98,lid));vec3 c=mix(w,i,oval(p,vec2(1.)));
    c*=1.-.62*smoothstep(.70,1.,lid);
    vec2 g=vec2(p.x*side,p.y);
    vec3 o=mix(c,relight(c,vec3(0.,0.,1.)),.42)*1.12;
    float a=oval(p-vec2(-.34,.40),vec2(.25,.21)),b=oval(p-vec2(.36,-.42),vec2(.115,.10)),d=oval(p-vec2(-.50,.05),vec2(.065,.06));
    o=mix(o,vec3(1.75,1.7,1.7),max(a,max(b*.8,d*.8)));gl_FragColor=vec4(o,1.);}`;

export function lightFace(face, key, { eyes = 'amber', skin = '#e6bcb4', brows = '#5b4c6e', lids = 1, lips = 1 } = {}) {
  if (!EYES[eyes] && !Array.isArray(eyes))
    throw new Error(`portrait: eyes are ${Object.keys(EYES).join(', ')}, or three colours`);
  const meshes = [];
  face.group.traverse((o) => {
    if (!o.isMesh) return;
    const m = (o.material = o.material.clone());
    if (o.name === 'Anime face' || / ear$/.test(o.name)) {
      meshes.push(o);
      Object.assign(m.uniforms, key.uniforms);
      m.uniforms.skin.value.set(skin);
      Object.assign(m.uniforms, { uLids: { value: lids }, uLips: { value: lips } });
      m.vertexShader = m.vertexShader.replace(
        'void main(){',
        'varying vec3 vW,vNw;\nvoid main(){vW=(modelMatrix*vec4(position,1.)).xyz;vNw=normalize(mat3(modelMatrix)*normal);',
      );
      m.fragmentShader = m.fragmentShader
        .replace('void main(){', `uniform float uLids,uLips;varying vec3 vNw;${RELIGHT}\nvoid main(){`)
        .replace(
          /#include <colorspace_fragment>/,
          (t) => `{
          vec3 c=gl_FragColor.rgb;vec2 e=vec2(abs(local.x)-.1855,local.y-.409)/.0905;float front=smoothstep(.0,.2,local.z);
          // lids: rose and smoke, stronger to the outside
          float lids=exp(-pow(max(0.,length((e-vec2(.32,.55))/vec2(1.05,.55))-.35)*1.9,2.));c*=mix(vec3(1.),vec3(.90,.60,.66),lids*.75*uLids*front);
          float under=exp(-pow(length((e-vec2(.55,-.72))/vec2(.62,.26)),2.));c*=mix(vec3(1.),vec3(.95,.66,.66),under*.6*uLids*front);
          vec2 l=vec2(local.x/.058,(local.y-.1475)/(local.y>.1475?.0135:.021));float cup=local.y>.1475?.0045*exp(-pow(local.x/.012,2.)):0.;
          float lips=(1.-smoothstep(.55,1.25,length(vec2(l.x,(local.y+cup-.1475)/(local.y>.1475?.0135:.021)))));c=mix(c,c*vec3(.93,.50,.52)+vec3(.04,.0,.01),lips*.82*uLips*front);
          c+=vec3(.5,.38,.38)*(1.-smoothstep(.0,.5,length((vec2(local.x,local.y)-vec2(-.008,.1365))/vec2(.020,.0038))))*.5*front;
          c+=vec3(.35,.25,.22)*(1.-smoothstep(.0,1.,length((vec2(local.x,local.y)-vec2(-.003,.268))/vec2(.006,.011))))*.45*front;
          gl_FragColor.rgb=relight(c*vec3(1.,.985,.99),normalize(vNw));}`,
        );
    } else if (/eye$/.test(o.name)) {
      Object.assign(m.uniforms, key.uniforms);
      m.vertexShader = m.vertexShader.replace(
        'void main(){',
        'varying vec3 vW;\nvoid main(){vW=(modelMatrix*vec4(position,1.)).xyz;',
      );
      m.fragmentShader = IRIS;
      const [deep, mid, bright] = EYES[eyes] ?? eyes;
      Object.assign(m.uniforms, {
        uDeep: { value: new THREE.Vector3(...deep) },
        uMid: { value: new THREE.Vector3(...mid) },
        uBright: { value: new THREE.Vector3(...bright) },
      });
    } else if (/brow$/.test(o.name)) m.color.set(brows);
    else if (/lid|lash/.test(o.name)) m.color.set(/crease/.test(o.name) ? '#a86f70' : '#1c0f1c');
    m.needsUpdate = true;
  });

  return meshes;
}

export const drapery = (key, o) =>
  new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: {
      ...key.uniforms,
      day: { value: new THREE.Color(o.day) },
      dark: { value: new THREE.Color(o.dark) },
      inner: { value: new THREE.Color(o.inner ?? o.dark) },
      gloss: { value: o.gloss ?? 0 },
      pattern: { value: o.stars ?? 0 },
    },
    vertexShader:
      'varying vec3 vN,vW;varying vec2 vU;void main(){vU=uv;vN=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `varying vec3 vN,vW;varying vec2 vU;uniform vec3 day,dark,inner;uniform float gloss,pattern;${LIGHT}
      float star(vec2 p,float s){p=abs(p);return 1.-smoothstep(s*.6,s,p.x+p.y+3.2*sqrt(p.x*p.y));}
      void main(){vec3 V=normalize(cameraPosition-vW),N=normalize(vN);bool back=!gl_FrontFacing;if(back)N=-N;
        float s=lit(vW+N*.002,.0018)*bars(vW),k=dot(N,uKey),d=smoothstep(.03,.17,k)*s;vec3 a=back?inner:day,b=back?inner*.4:dark;
        vec3 c=mix(b*(.7+.6*smoothstep(-.6,.5,k)),a*(.86+.22*k),d);c+=a*vec3(.8,.35,.3)*.35*smoothstep(-.02,.06,k)*(1.-smoothstep(.08,.2,k))*s;
        if(pattern>.5&&!back){vec2 q=vec2(vU.x*46.,vU.y*9.);q.x+=.5*mod(floor(q.y),2.);vec2 f=fract(q)-.5;float st=star(f*vec2(1.,1.15),.17);c+=vec3(1.,.74,.36)*st*(.10+.55*d)*smoothstep(.12,.4,vU.y);}
        vec3 H=normalize(uKey+V);c+=vec3(1.,.96,.95)*gloss*pow(max(dot(N,H),0.),38.)*(.2+.8*s);
        float f=pow(1.-max(dot(N,V),0.),2.5)*max(dot(N,uRim),0.);c+=vec3(.55,.8,1.25)*smoothstep(.10,.45,f)*.75;gl_FragColor=vec4(c,1.);}`,
  });
export const goldOf = (key) =>
  new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: key.uniforms,
    vertexShader:
      'varying vec3 vN,vW;void main(){vN=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `varying vec3 vN,vW;${LIGHT}void main(){vec3 V=normalize(cameraPosition-vW),N=normalize(vN);if(dot(N,V)<0.)N=-N;vec3 R=reflect(-V,N);float s=lit(vW+N*.002,.0018)*bars(vW);
    // what gold mirrors in a dark room: a window, the floor, a line of sky
    float w=smoothstep(.55,.9,dot(R,uKey)),h=smoothstep(-.12,.02,R.y)*(1.-smoothstep(.1,.42,R.y)),b=smoothstep(.3,.95,dot(R,uRim));
    vec3 c=vec3(.23,.105,.035)+vec3(.62,.36,.12)*smoothstep(-.5,.8,R.y)*.7+vec3(1.,.70,.30)*h*.6;c*=.45+.75*s;c+=vec3(2.3,1.75,1.05)*w*(.15+s)+vec3(.8,1.1,1.5)*b*.8;gl_FragColor=vec4(c,1.);}`,
  });
export const gemOf = (key, { low = [0.02, 0.1, 0.22], high = [0.1, 0.75, 1.05] } = {}) =>
  new THREE.ShaderMaterial({
    uniforms: {
      ...key.uniforms,
      uGem: { value: new THREE.Vector3(...low) },
      uGem2: { value: new THREE.Vector3(...high) },
    },
    vertexShader:
      'varying vec3 vN,vW;void main(){vN=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `uniform vec3 uGem,uGem2;varying vec3 vN,vW;${LIGHT}void main(){vec3 V=normalize(cameraPosition-vW),N=normalize(vN),R=reflect(-V,N);float f=pow(1.-max(dot(N,V),0.),2.);
    vec3 c=mix(uGem,uGem2,smoothstep(-.6,.7,-N.y+N.x*.3));c+=vec3(.4,.9,1.2)*f*.7+vec3(2.6)*smoothstep(.86,.95,dot(R,uKey));gl_FragColor=vec4(c,1.);}`,
  });
export const skinOf = (key) =>
  new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: key.uniforms,
    vertexShader:
      'varying vec3 vN,vW;void main(){vN=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `varying vec3 vN;${RELIGHT}void main(){vec3 n=normalize(vN);if(dot(n,cameraPosition-vW)<0.)n=-n;vec3 c=vec3(.93,.70,.61)*mix(vec3(.62,.44,.52),vec3(1.),smoothstep(-.06,-.035,-vW.y-.01+vW.z*.2)*smoothstep(.0,.2,dot(n,uKey)));gl_FragColor=vec4(relight(c,n),1.);}`,
  });
export const inkLine = (w = 0.0006, col = '#1a1430') =>
  new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: { w: { value: w }, col: { value: new THREE.Color(col) } },
    vertexShader:
      'uniform float w;void main(){vec4 v=modelViewMatrix*vec4(position,1.);vec3 n=normalize(normalMatrix*normal);v.xyz+=n*w;v.xyz+=normalize(v.xyz)*w*13.;gl_Position=projectionMatrix*v;}',
    fragmentShader: 'uniform vec3 col;void main(){gl_FragColor=vec4(col,1.);}',
  });
