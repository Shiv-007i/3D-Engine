// The last step of every picture: how the whole thing looks. One pass, no library.
//   const look = createLook(renderer, { style: 'film' });
//       film: for websites and films. pixel: real pixel art from 3D. ink: a drawing, for games that look 2D. paint: brush strokes, as in
//       painted backgrounds of anime films
//   look.render(scene, camera, dt);                          instead of renderer.render
//   look.set({ grain: 0 });  look.size(width, height, ratio);
// film   shade, light: colours the darks and the lights lean to. contrast, colour (saturation), vignette, grain, glow round bright things
// pixel  high: rows of pixels, 180 to 360. palette: list of colours, or a name of PALETTES. dither 0 to 1. line: dark outline; edge: light
//     inner edge. focus: metres to what must not shimmer
// paint  brush: half the width of a stroke far away, in pixels; detail: how much of it near the eye, 0 to 1; focus: metres that stay fine.
//     colour, canvas (weave), edge (darker rims on the dark side)
// ink   line: width in pixels. tones: steps of light. hatch: strokes in the dark. dots: printed dots (with hatch: 0 instead of the
//     strokes). paper: colour of the sheet
import * as THREE from 'three';

export const PALETTES = {
  dusk: [
    '#0d0a14',
    '#1f1626',
    '#3a2036',
    '#5a2a3c',
    '#7d2f36',
    '#a83a33',
    '#d4543a',
    '#ee8350',
    '#f7b47a',
    '#fbdcb0',
    '#fff6e2',
    '#2a2f52',
    '#44518a',
    '#6d7fb8',
    '#a3b2d8',
    '#173036',
    '#27514f',
    '#4a7a5e',
    '#86a566',
    '#c9c77e',
    '#4a3226',
    '#74503a',
    '#a37a55',
    '#cfa97c',
  ],
  night: [
    '#05060f',
    '#0e1230',
    '#1c2350',
    '#33407d',
    '#5a6fae',
    '#93a8d6',
    '#d3def2',
    '#2b1330',
    '#5b1f3f',
    '#9c3246',
    '#e0655a',
    '#f7b26a',
    '#ffe7a8',
    '#0f2b33',
    '#1f5555',
    '#4f8f77',
  ],
  pocket: ['#10261b', '#2f5a37', '#7fa04a', '#d2dc8a'],
};
const DEFAULTS = {
  film: {
    shade: '#1a2340',
    light: '#ffe2bd',
    tint: 0.25,
    contrast: 1.04,
    colour: 1.05,
    vignette: 0.24,
    grain: 0.03,
    glow: 0.35,
  },
  pixel: { high: 240, palette: 'dusk', dither: 0.5, line: 0.75, edge: 0.35, focus: 8 },
  paint: { brush: 6, detail: 0.35, focus: 7, colour: 1.12, canvas: 0.05, edge: 0.5 },
  ink: { line: 1.6, tones: 4, hatch: 0.5, dots: 0, paper: '#f3e9d6', ink: '#17121c', wash: 0.85 },
};
const COMMON = `
  uniform sampler2D tPicture,tDepth; uniform vec2 uSize,uNearFar; uniform float uTime,uOrtho; varying vec2 vUv;
  float deep(vec2 uv){
    float d=texture2D(tDepth,uv).x;
    return uOrtho>.5?mix(uNearFar.x,uNearFar.y,d):uNearFar.x*uNearFar.y/(uNearFar.y-d*(uNearFar.y-uNearFar.x));
  }
  float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
  float grey(vec3 c){ return dot(c,vec3(.2126,.7152,.0722)); }
  // how far this point lies behind or before a plane laid through its two neighbours: 0 on every flat thing, however steep
  vec2 bends(vec2 uv,vec2 s){
    float c=deep(uv),l=deep(uv-vec2(s.x,0.)),r=deep(uv+vec2(s.x,0.)),d=deep(uv-vec2(0.,s.y)),u=deep(uv+vec2(0.,s.y));
    return vec2(max(l+r-2.*c,u+d-2.*c),min(l+r-2.*c,u+d-2.*c))/c;
  }
`;
const FINAL = {
  film: `
    uniform vec3 uShade,uLight; uniform float uTint,uContrast,uColour,uVignette,uGrain,uGlow;
    // light that spills: the picture's own small copies, softened by four samples each
    // one point without a number, or an endless one, would become a black hole and spoil the glow round it: it takes the colour of its neighbour
    bool sound(vec3 c){ float s=c.r+c.g+c.b; return s>=0.&&s<3e4; }
    vec3 over(vec2 uv,float l){
      vec3 c=textureLod(tPicture,uv,l).rgb; return sound(c)?min(max(c-.9,0.),24.):vec3(0.);
    }
    vec3 soft(float l){
      vec2 s=exp2(l)*.6/uSize;
      return (over(vUv+s,l)+over(vUv-s,l)+over(vUv+vec2(s.x,-s.y),l)+over(vUv+vec2(-s.x,s.y),l))*.25;
    }
    void main(){
      gl_FragColor=textureLod(tPicture,vUv,0.);
      for(int i=1;i<5;i++)if(!sound(gl_FragColor.rgb))gl_FragColor=textureLod(tPicture,vUv+vec2(i%2==0?-1.:1.,
          i>2?1.:-1.)*float(i)*1.5/uSize,0.);
      if(!sound(gl_FragColor.rgb))gl_FragColor.rgb=vec3(0.);
      gl_FragColor.rgb+=(soft(2.)*.4+soft(4.)*.5+soft(5.5)*.6)*uGlow;
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      vec3 c=gl_FragColor.rgb; c=(c-.5)*uContrast+.5; float g=grey(c); c=mix(vec3(g),c,uColour);
      c=mix(c,c*mix(vec3(1.),uShade*2.2+.35,1.-smoothstep(0.,.5,g)),uTint);
      c=mix(c,1.-(1.-c)*(1.-uLight*.35),uTint*smoothstep(.45,1.,g));
      vec2 v=(vUv-.5)*vec2(min(1.4,uSize.x/uSize.y),1.); c*=1.-uVignette*smoothstep(.35,1.05,length(v)*1.35);
      // grain hides the steps in soft skies; it changes 12 times a second, as film does
      c+=(hash(gl_FragCoord.xy+floor(uTime*12.)*17.)-.5)*uGrain*(1.-.6*g); gl_FragColor=vec4(c,1.);
    }
  `,
  pixel: `
    uniform vec2 uLow,uShift,uWalk; uniform vec3 uPalette[32]; uniform float uColours,uDither,uLine,uEdge;
    float bayer(vec2 p){
      p=mod(floor(p),4.); float m=p.x+p.y*4.;
      return (m<8.?(m<4.?(m<2.?(m<1.?0.:8.):(m<3.?2.:10.)):(m<6.?(m<5.?12.:4.):(m<7.?14.:6.))):(m<12.?(m<10.?(m<9.?
          3.:11.):(m<11.?1.:9.)):(m<14.?(m<13.?15.:7.):(m<15.?13.:5.))))/16.-.47;
    }
    void main(){
      vec2 cell=floor(vUv*uLow+uShift)+.5,uv=clamp(cell/uLow,0.,1.),s=1./uLow; gl_FragColor=texture2D(tPicture,uv);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      vec3 c=gl_FragColor.rgb; vec2 b=bends(uv,s); float far=(1.-smoothstep(uNearFar.y*.2,uNearFar.y*.5,deep(uv)));
      // a neighbour lies far behind: dark line on this side. A ridge towards the eye: light line
      c=mix(c,c*.22,step(.045,b.x)*uLine*far);
      c=mix(c,min(vec3(1.),c*1.35+.05),step(.0035,b.x)*(1.-step(.045,b.x))*step(b.y,.002)*uEdge*far);
      // the dots belong to the world, not to the glass of the screen
      c+=bayer(cell+uWalk)*uDither*.13; vec3 best=c; float near=1e9;
      for(int i=0;i<32;i++){
        if(float(i)>=uColours)break; vec3 d=(uPalette[i]-c); d*=vec3(.55,.77,.4);
        float l=dot(d,d)+.35*pow(grey(uPalette[i])-grey(c),2.);
        if(l<near){ near=l; best=uPalette[i]; }
      }
      gl_FragColor=vec4(best,1.);
    }
  `,
  // the picture is smoothed along its own lines, never across them (anisotropic Kuwahara filter, after Kyprianidis and others, 2009 to 2010)
  paint: `
    uniform float uBrush,uDetail,uFocus,uColour,uCanvas,uEdge,uRatio;
    vec3 low(vec3 c){ return c/(1.+c); }
    vec3 lean(vec2 uv,vec2 s){
      vec3 x=low(textureLod(tPicture,uv+vec2(s.x,0.),1.5).rgb)-low(textureLod(tPicture,uv-vec2(s.x,0.),1.5).rgb),
          y=low(textureLod(tPicture,uv+vec2(0.,s.y),1.5).rgb)-low(textureLod(tPicture,uv-vec2(0.,s.y),1.5).rgb);
      return vec3(dot(x,x),dot(y,y),dot(x,y));
    }
    void main(){
      float d=deep(vUv),r=uBrush*uRatio*mix(uDetail,1.,smoothstep(uFocus*.7,uFocus*3.,d));
      vec2 px=1./uSize,s=px*(1.5+r*.35);
      // which way do the lines run here, and how clearly
      vec3 t=lean(vUv,s)*2.+lean(vUv+s*2.,s)+lean(vUv-s*2.,s)+lean(vUv+vec2(s.x,-s.y)*2.,s)+lean(vUv+vec2(-s.x,
          s.y)*2.,s);
      float q=sqrt(max(0.,(t.x-t.y)*(t.x-t.y)+4.*t.z*t.z)),big=.5*(t.x+t.y+q),clear=q/(t.x+t.y+1e-5);
      vec2 along=vec2(-t.z,big-t.x); along=dot(along,along)>1e-9?normalize(along):vec2(0.,1.); float longer=1.+clear;
      mat2 brush=mat2(along.x,along.y,-along.y,along.x); vec3 m[8]; vec3 v[8]; float w[8];
      for(int k=0;k<8;k++){ m[k]=vec3(0.); v[k]=vec3(0.); w[k]=0.; }
      // eight slices of the stroke; the calmest one gives the colour
      for(int j=-3;j<=3;j++)for(int i=-3;i<=3;i++){
        vec2 p=vec2(float(i),float(j))/3.; float l=dot(p,p); if(l>1.12)continue;
        vec2 o=brush*vec2(p.x*r*longer,p.y*r/longer); vec3 c=low(textureLod(tPicture,vUv+o*px,0.).rgb);
        float g=exp(-2.*l);
        for(int k=0;k<8;k++){
          float a=float(k)*.785398,e=l<.001?.125:max(0.,dot(p/sqrt(l),vec2(cos(a),sin(a)))-.55)*g; m[k]+=c*e;
          v[k]+=c*c*e; w[k]+=e;
        }
      }
      vec3 sum=vec3(0.); float all=0.;
      for(int k=0;k<8;k++){
        vec3 c=m[k]/w[k],u=abs(v[k]/w[k]-c*c); float a=1./(1.+pow(900.*(u.r+u.g+u.b),2.)); sum+=c*a; all+=a;
      }
      vec3 c=sum/all; gl_FragColor=vec4(c/max(vec3(.004),1.-c),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      c=gl_FragColor.rgb; c=mix(vec3(grey(c)),c,uColour);
      // colour gathers where a stroke ends, and the weave of the canvas shows through
      float rim=smoothstep(.0,.12,grey(low(textureLod(tPicture,vUv,3.).rgb))-grey(sum/all));
      c*=1.-uEdge*.45*rim*smoothstep(.02,.2,sqrt(big)); vec2 at=gl_FragCoord.xy/uRatio;
      c+=(sin(at.x*1.9)*sin(at.y*1.9)*.5+hash(floor(at))-.5)*uCanvas*.5; gl_FragColor=vec4(c,1.);
    }
  `,
  ink: `
    uniform vec3 uPaper,uInk; uniform float uLine,uTones,uHatch,uDots,uWash,uRatio;
    float blot(vec2 p){
      vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
    }
    void main(){
      vec2 at=gl_FragCoord.xy/uRatio;
      // the hand is not quite steady, and changes six times a second
      float beat=floor(uTime*6.)*3.7;
      vec2 shake=(vec2(blot(at*.045+beat),blot(at*.045+9.+beat))-.5)*1.6,uv=vUv+shake/uSize*uRatio;
      gl_FragColor=texture2D(tPicture,uv);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      vec3 c=gl_FragColor.rgb; float g=grey(c),d=deep(uv),sky=(1.-smoothstep(uNearFar.y*.3,uNearFar.y*.6,d));
      float tone=floor(sqrt(clamp(g,0.,1.))*uTones+.35+blot(at*.02)*.12)/uTones; tone*=tone;
      vec3 flat_=c*(tone+.06)/(g+.06); float grain=blot(at*.9)*.5+blot(at*.31)*.5; vec3 paper=uPaper*(.93+.1*grain);
      vec3 wet=paper*mix(vec3(1.),clamp(flat_*1.12+.04,0.,1.),uWash*(.86+.2*blot(at*.012)));
      vec2 px=uLine*uRatio*.5/uSize; vec2 b1=bends(uv,px*1.5); float press=.55+.45*blot(at*.03+4.);
      vec2 q=vec2(1.,1.)*px;
      vec3 l=texture2D(tPicture,uv-vec2(q.x,0.)).rgb-texture2D(tPicture,uv+vec2(q.x,0.)).rgb,u=texture2D(tPicture,
          uv-vec2(0.,q.y)).rgb-texture2D(tPicture,uv+vec2(0.,q.y)).rgb;
      float line=max(smoothstep(.012,.05,b1.x)*press*1.15,smoothstep(.16,.5,length(l)+length(u))*.55*press)*mix(.25,
          1.,sky);
      float dark=1.-smoothstep(.05,.34,g);
      float s1=sin((at.x+at.y)*.95+blot(at*.05)*2.)*.5+.5,s2=sin((at.x-at.y)*.95)*.5+.5;
      line=max(line,uHatch*dark*sky*smoothstep(.62,.8,s1)*.7);
      line=max(line,uHatch*(1.-smoothstep(.0,.1,g))*sky*smoothstep(.65,.8,s2)*.6);
      if(uDots>0.){
        mat2 m=mat2(.7071,-.7071,.7071,.7071); vec2 k=fract(m*at/5.)-.5; float r=sqrt(clamp(.62-g,0.,1.))*.62;
        wet=mix(wet,wet*mix(vec3(1.),uInk*1.4+.25,.55),uDots*(1.-smoothstep(r-.08,r+.08,length(k))));
      }
      gl_FragColor=vec4(mix(wet,uInk,clamp(line,0.,1.)),1.);
    }
  `,
};

export function createLook(renderer, { style = 'film', ...given } = {}) {
  if (!FINAL[style]) throw new Error(`look: style is ${Object.keys(FINAL).join(', ')}, not ${style}`);
  const o = { ...DEFAULTS[style] },
    u = {
      tPicture: { value: null },
      tDepth: { value: null },
      uSize: { value: new THREE.Vector2(1, 1) },
      uNearFar: { value: new THREE.Vector2(0.1, 100) },
      uTime: { value: 0 },
      uOrtho: { value: 0 },
      uLow: { value: new THREE.Vector2(1, 1) },
      uShift: { value: new THREE.Vector2() },
      uWalk: { value: new THREE.Vector2() },
      uRatio: { value: 1 },
    };
  const material = new THREE.ShaderMaterial({
    uniforms: u,
    depthTest: false,
    depthWrite: false,
    vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: COMMON + FINAL[style],
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material),
    flat = new THREE.Scene().add(quad),
    one = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  quad.frustumCulled = false;
  const small = style === 'film' || style === 'paint',
    picture = new THREE.WebGLRenderTarget(1, 1, {
      type: THREE.HalfFloatType,
      samples: style === 'pixel' ? 0 : 4,
      minFilter: style === 'pixel' ? THREE.NearestFilter : small ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter,
      generateMipmaps: small,
      magFilter: style === 'pixel' ? THREE.NearestFilter : THREE.LinearFilter,
      depthTexture: new THREE.DepthTexture(1, 1),
    });
  u.tPicture.value = picture.texture;
  u.tDepth.value = picture.depthTexture;
  let seconds = 0;
  const home = new THREE.Vector3(),
    step = new THREE.Vector3(),
    turn = new THREE.Quaternion();

  const look = {
    options: o,
    picture,
    set(more) {
      for (const k of Object.keys(more))
        if (!(k in o)) throw new Error(`look ${style}: ${k} is not known; there are ${Object.keys(o).join(', ')}`);
      Object.assign(o, more);
      const c = (v) => new THREE.Color(v).convertLinearToSRGB(); // the last shader works in the colours of the screen
      for (const [k, v] of Object.entries(o)) {
        const name = `u${k[0].toUpperCase()}${k.slice(1)}`;
        if (k === 'palette') {
          const list = PALETTES[v] ?? v;
          if (!Array.isArray(list) || list.length < 2 || list.length > 32)
            throw new Error(`look pixel: palette is a list of 2 to 32 colours, or ${Object.keys(PALETTES).join(', ')}`);
          u.uPalette = {
            value: Array.from({ length: 32 }, (_, i) => {
              const q = c(list[i % list.length]);
              return new THREE.Vector3(q.r, q.g, q.b);
            }),
          };
          u.uColours = { value: list.length };
        } else u[name] = { value: typeof v === 'string' ? c(v) : v };
      }
      return look;
    },
    size(width, height, ratio = renderer.getPixelRatio()) {
      const w = Math.max(1, Math.floor(width * ratio)),
        h = Math.max(1, Math.floor(height * ratio));
      u.uSize.value.set(w, h);
      u.uRatio.value = ratio;
      if (style === 'pixel') {
        const high = Math.min(h, Math.round(o.high));
        u.uLow.value.set(Math.max(1, Math.round((high * w) / h)), high);
        picture.setSize(u.uLow.value.x, u.uLow.value.y);
      } else picture.setSize(w, h);
      return look;
    },
    render(scene, camera, dt = 0) {
      seconds += dt;
      u.uTime.value = seconds;
      u.uNearFar.value.set(camera.near, camera.far);
      u.uOrtho.value = camera.isOrthographicCamera ? 1 : 0;
      u.uShift.value.set(0, 0);
      if (style === 'pixel') {
        // the camera moves in whole pixels, so edges do not crawl; what is left over is made good when the picture is enlarged
        const texel =
          (camera.isOrthographicCamera
            ? (camera.top - camera.bottom) / camera.zoom
            : 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2) * o.focus) / u.uLow.value.y;
        home.copy(camera.position);
        step.copy(home).applyQuaternion(turn.copy(camera.quaternion).invert());
        const x = Math.round(step.x / texel) * texel,
          y = Math.round(step.y / texel) * texel;
        u.uShift.value.set((step.x - x) / texel, (step.y - y) / texel);
        u.uWalk.value.set(((Math.round(x / texel) % 4) + 4) % 4, ((Math.round(y / texel) % 4) + 4) % 4);
        step.x = x;
        step.y = y;
        camera.position.copy(step.applyQuaternion(camera.quaternion));
        camera.updateMatrixWorld();
      }
      const before = renderer.getRenderTarget();
      renderer.setRenderTarget(picture);
      renderer.clear();
      renderer.render(scene, camera);
      renderer.setRenderTarget(before);
      renderer.render(flat, one);
      if (style === 'pixel') {
        camera.position.copy(home);
        camera.updateMatrixWorld();
      }
    },
    dispose() {
      picture.dispose();
      material.dispose();
      quad.geometry.dispose();
    },
  };
  return look.set(given).size(renderer.domElement.clientWidth || 1, renderer.domElement.clientHeight || 1);
}
