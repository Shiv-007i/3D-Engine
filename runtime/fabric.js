// What cloth is made of, seen close: threads, woven patterns, seams with stitches, laced armour, lacquer, metal, straw.
// Drawn by the shader in true centimetres, so it stays sharp at any distance and costs no texture. Too fine for the screen, it fades out
//     and never flickers.
//   anime(gltf.scene, { fabric: WARDROBE });
//       WARDROBE: the fields of our characters' picture (pipelines/characters/regions.json) and what each is made of
//   anime(model, { fabric: { jacket: { at: [0, 0, 8, 8], of: 'twill', pattern: 'waves', size: 9 } } });
//       another model: its own fields, in 16ths of its picture
import * as THREE from 'three';

const OF = { none: 0, linen: 1, twill: 2, silk: 3, laced: 4, lacquer: 5, metal: 6, straw: 7, cord: 8 },
  PATTERN = { none: 0, waves: 1, rings: 2, hemp: 3, hexagons: 4, stripes: 5 };

// at: x, y, wide, high. pattern: woven in, tone on tone. size: one repeat in cm. show: how strongly. seam: stitches along the left and right edge
export const WARDROBE = {
  cape: { at: [0, 0, 5, 8], of: 'silk', pattern: 'waves', size: 9, show: 0.45, seam: 1 },
  torso: { at: [5, 0, 6, 3], of: 'twill', pattern: 'hemp', size: 9, show: 0.8, seam: 1 },
  scarf: { at: [11, 0, 5, 3], of: 'linen' },
  sleeve: { at: [5, 3, 4, 3], of: 'linen', pattern: 'hemp', size: 11, show: 0.55, seam: 1 },
  pants: { at: [9, 3, 5, 4], of: 'twill', pattern: 'stripes', size: 3, show: 0.7 },
  sash: { at: [5, 6, 4, 1], of: 'silk', pattern: 'rings', size: 4, show: 1 },
  obi: { at: [5, 7, 4, 1], of: 'silk', pattern: 'hexagons', size: 4, show: 1.2 },
  sode: { at: [9, 7, 3, 2], of: 'laced' },
  wrap: { at: [12, 7, 2, 2], of: 'linen' },
  apron: { at: [0, 8, 2, 3], of: 'linen', pattern: 'hexagons', size: 8, show: 0.7, seam: 1 },
  side: { at: [2, 8, 2, 3], of: 'linen', pattern: 'hexagons', size: 8, show: 0.7, seam: 1 },
  tail: { at: [4, 8, 3, 3], of: 'linen', pattern: 'hemp', size: 11, show: 0.5 },
  strip: { at: [7, 8, 1, 2], of: 'linen' },
  ribbon: { at: [8, 8, 1, 3], of: 'silk', pattern: 'rings', size: 5, show: 0.7, seam: 1 },
  saya: { at: [9, 9, 3, 1], of: 'lacquer' },
  tsuka: { at: [12, 9, 2, 2], of: 'cord' },
  hat: { at: [0, 11, 5, 5], of: 'straw' },
  hat_in: { at: [5, 12, 4, 4], of: 'straw' },
  gold: { at: [15, 5, 1, 1], of: 'metal' },
  steel: { at: [15, 6, 1, 1], of: 'metal' },
};

// how many metres of cloth lie under one field, measured on the model itself: right for any size and any body
function sizes(meshes, fields) {
  const sum = fields.map(() => [[], []]),
    p = [0, 1, 2].map(() => new THREE.Vector3()),
    t = [0, 1, 2].map(() => new THREE.Vector2()),
    a = new THREE.Vector3(),
    b = new THREE.Vector3();
  for (const m of meshes) {
    const { position, uv } = m.geometry.attributes,
      index = m.geometry.index,
      n = index ? index.count : position.count;
    if (!uv) continue;
    m.updateWorldMatrix(true, false);
    const scale = new THREE.Vector3().setFromMatrixScale(m.matrixWorld).x;
    for (let i = 0; i < n; i += 3) {
      for (let k = 0; k < 3; k++) {
        const j = index ? index.getX(i + k) : i + k;
        p[k].fromBufferAttribute(position, j);
        t[k].fromBufferAttribute(uv, j);
      }
      const u = ((t[0].x + t[1].x + t[2].x) * 16) / 3,
        v = ((t[0].y + t[1].y + t[2].y) * 16) / 3,
        f = fields.findIndex(({ at: [x, y, w, h] }) => u >= x && u < x + w && v >= y && v < y + h);
      if (f < 0) continue;
      const [, , w, h] = fields[f].at,
        x1 = ((t[1].x - t[0].x) * 16) / w,
        y1 = ((t[1].y - t[0].y) * 16) / h,
        x2 = ((t[2].x - t[0].x) * 16) / w,
        y2 = ((t[2].y - t[0].y) * 16) / h,
        d = x1 * y2 - x2 * y1;
      if (Math.abs(d) < 1e-9) continue;
      a.subVectors(p[1], p[0]);
      b.subVectors(p[2], p[0]);
      const area = a.clone().cross(b).length() * scale * scale;
      if (area < 1e-9) continue;
      sum[f][0].push([(a.clone().multiplyScalar(y2).addScaledVector(b, -y1).length() * scale) / Math.abs(d), area]);
      sum[f][1].push([(b.clone().multiplyScalar(x1).addScaledVector(a, -x2).length() * scale) / Math.abs(d), area]);
    }
  }
  const middle = (l) => {
    l.sort((q, r) => q[0] - r[0]);
    let half = l.reduce((s, e) => s + e[1], 0) / 2;
    for (const e of l) if ((half -= e[1]) <= 0) return e[0];
    return 0.3;
  };
  return sum.map(([u, v]) => [middle(u), middle(v)]);
}

export function createFabric(meshes, wardrobe, { strength = 1 } = {}) {
  const fields = Object.values(wardrobe),
    size = sizes(meshes, fields),
    A = new Float32Array(1024),
    B = new Float32Array(1024),
    C = new Float32Array(1024);
  fields.forEach((f, i) => {
    if (!(f.of in OF) || !((f.pattern ?? 'none') in PATTERN))
      throw new Error(`fabric: of is ${Object.keys(OF).join(', ')}; pattern is ${Object.keys(PATTERN).join(', ')}`);
    const [x, y, w, h] = f.at;
    for (let v = y; v < y + h; v++)
      for (let u = x; u < x + w; u++) {
        const k = (v * 16 + u) * 4;
        A.set(f.at, k);
        B.set([OF[f.of], size[i][0] * 100, size[i][1] * 100, f.seam ?? 0], k);
        C.set([PATTERN[f.pattern ?? 'none'], f.size ?? 8, f.show ?? 0.6, 0], k);
      }
  });
  const map = (d) => {
    const t = new THREE.DataTexture(d, 16, 16, THREE.RGBAFormat, THREE.FloatType);
    t.needsUpdate = true;
    return t;
  };
  return {
    uFieldA: { value: map(A) },
    uFieldB: { value: map(B) },
    uFieldC: { value: map(C) },
    uFabric: { value: strength },
  };
}

// gives: float fabTone (1 is unchanged), float fabHigh (height for the light), vec3 fabShine (x silk, y lacquer, z metal), float fabFade
export const FABRIC_GLSL = `
  uniform sampler2D uFieldA,uFieldB,uFieldC; uniform float uFabric; float fabTone=1.,fabHigh=0.,fabFade=0.;
  vec3 fabShine=vec3(0.);
  float fabLine(float d,float w,float px){ return 1.-smoothstep(w,w+px,abs(d)); }
  // the old Japanese patterns, as lines. p: one repeat is 1
  float fabWaves(vec2 p,float px){
    float l=0.; p.y*=2.; vec2 c=floor(p);
    for(int j=1;j>=-1;j--){
      float r=c.y+float(j),o=mod(r,2.)*.5; vec2 q=vec2(fract(p.x+o)-.5,(p.y-r)*.5-.0); float d=length(q);
      if(d<.5&&p.y>=r){ l=0.; for(int i=0;i<3;i++)l=max(l,fabLine(d-.47+float(i)*.15,.018,px)); }
    }
    return l;
  }
  float fabRings(vec2 p,float px){
    float l=0.;
    for(int i=0;i<2;i++){
      vec2 q=fract(p+float(i)*.5)-.5; l=max(l,fabLine(length(q)-.5,.02,px));
      for(int k=0;k<4;k++){
        vec2 o=vec2(k<2?float(k)*2.-1.:0.,k<2?0.:float(k)*2.-5.); l=max(l,fabLine(length(q-o)-.5,.02,px));
      }
    }
    return l;
  }
  vec4 fabHex(vec2 p){
    vec2 s=vec2(1.,1.7320508); vec4 c=floor(vec4(p,p-vec2(.5,1.))/s.xyxy)+.5; vec4 h=vec4(p-c.xy*s,p-(c.zw+.5)*s);
    return dot(h.xy,h.xy)<dot(h.zw,h.zw)?vec4(h.xy,c.xy):vec4(h.zw,c.zw);
  }
  float fabHexagons(vec2 p,float px){
    vec2 q=abs(fabHex(p).xy); float d=.5-max(dot(q,vec2(.5,.8660254)),q.x);
    return max(fabLine(d,.018,px),fabLine(d-.16,.012,px));
  }
  float fabHemp(vec2 p,float px){
    vec2 q=fabHex(p).xy; float a=atan(q.y,q.x),s=1.0471976; a=abs(mod(a,s)-s*.5);
    vec2 r=length(q)*vec2(cos(a),sin(a)); float l=fabLine(r.y,.014,px); l=max(l,fabLine(.5-r.x,.014,px));
    vec2 e=vec2(.5,.2886751); l=max(l,fabLine(r.x*e.y-r.y*e.x,.008,px*.5)); vec2 m=vec2(.3333333,0.),n=normalize(e-m);
    l=max(l,fabLine((r.x-m.x)*n.y-(r.y-m.y)*n.x,.014,px)*step(m.x,r.x)); return l;
  }
  void fabricAt(vec2 uv,float shade){
    ivec2 cell=ivec2(clamp(floor(uv*16.),0.,15.));
    vec4 A=texelFetch(uFieldA,cell,0),B=texelFetch(uFieldB,cell,0),C=texelFetch(uFieldC,cell,0); if(B.x<.5)return;
    vec2 q=(uv*16.-A.xy)/A.zw,cm=q*B.yz,w=max(fwidth(uv*16./A.zw)*B.yz,vec2(1e-5)); float px=max(w.x,w.y),kind=B.x;
    // threads are drawn a little thicker than life, or nobody would see them
    float t=kind<2.5?.55:.35,fine=(1.-smoothstep(.22,.5,px/t))*uFabric; fabFade=fine; vec2 p=cm/t;
    if(kind<1.5){
      float o=mod(floor(p.x)+floor(p.y),2.); float h=o>.5?sin(fract(p.x)*3.14159):sin(fract(p.y)*3.14159);
      float slub=fract(sin(dot(vec2(floor(p.y),floor(p.x*.07)),vec2(12.9,78.2)))*43758.5); fabHigh=h*.05;
      fabTone+=((h-.64)*.5+(slub-.5)*.22)*fine;
    }
    else if(kind<2.5){ float h=abs(fract((p.x+p.y)*.5)*2.-1.); fabHigh=h*.045; fabTone+=(h-.5)*.42*fine; }
    else if(kind<3.5){ float h=abs(fract(p.y*.8)*2.-1.); fabHigh=h*.01; fabTone+=(h-.5)*.12*fine; fabShine.x=1.; }
    else if(kind<4.5){
      // armour: cords in the shape of a V over lacquered plates
      vec2 c=vec2(cm.x/1.5,cm.y/1.1);
      float side=abs(fract(c.x)-.5)*2.,v=fract(c.y+side*.55),gap=smoothstep(.86,1.,side),big=(1.-smoothstep(.2,.5,
          px/1.1))*uFabric;
      float h=sin(v*3.14159)*(1.-gap); fabHigh=h*.02; fabTone+=(h-.5)*.95*big; fabShine.y=.12; fabFade=big;
    }
    else if(kind<5.5){ fabShine.y=1.; }
    else if(kind<6.5){ fabShine.z=1.; }
    else if(kind<7.5){
      vec2 r=q-.5;
      float a=atan(r.x,r.y)*22.,d=length(r)*2.*B.y*.5,k=(1.-smoothstep(.2,.55,max(fwidth(d)*1.1,
          length(w)*.8)))*uFabric;
      float h=mix(abs(fract(d*1.1)*2.-1.),abs(fract(a)*2.-1.),step(.5,fract(floor(d*1.1)*.5+floor(a)*.5)));
      fabHigh=h*.07; fabTone+=(h-.5)*.4*k; fabFade=k;
    }
    else{ float h=abs(fract((cm.x*1.2+cm.y*.7)*2.)*2.-1.); fabHigh=h*.05; fabTone+=(h-.5)*.35*fine; fabShine.x=.4; }
    // the woven pattern: lines a shade lighter, and they catch the light a little earlier
    if(C.x>.5){
      vec2 g=cm/C.y; float e=px/C.y,see=(1.-smoothstep(.05,.13,e))*uFabric*C.z;
      float l=C.x<1.5?fabWaves(g*vec2(1.,-1.),e*1.2):C.x<2.5?fabRings(g,e*1.2):C.x<3.5?fabHemp(g*1.7320508,
          e*2.):C.x<4.5?fabHexagons(g,e*1.2):fabLine(fract(g.x)-.5,.06,e);
      fabTone+=l*see*(.55+.25*fabShine.x); fabHigh+=l*.05*see;
    }
    // seams: a groove, and stitches beside it
    if(B.w>.5){
      float d=min(q.x-.03,.97-q.x)*B.y;
      float k=(1.-smoothstep(.12,.3,px))*uFabric,st=fabLine(d-1.1,.09,px)*step(.38,fract(cm.y/1.15));
      fabTone+=(st*.75-fabLine(d,.14,px)*.45)*k;
    }
  }
`;
