// 2.5D: flat painted pictures that stand one behind the other in real space. The camera travels between them, light changes over all of them at once. Lighter than any 3D scene, and it looks like a painting.
//   const world = createLayers({ moods: { dawn: {...}, night: {...} }, layers: [{ z: -40, wide: 90, high: 22, y: 0, draw: (c, w, h, r) =>
//       ridge(c, w, h, r, { peaks: 5 }) , haze: 0.8, mirror: true }, ...] });
//   await world.paint((part) => ...);  scene.add(world.object);  world.mood('dawn', 'night', 0.4);  world.update(seconds, camera);
// The pictures hold no colours but LIGHT: red = how light (0 shade, 255 lit), blue = how much it glows by itself (windows, lamps), green =
//     its own hue, alpha = where it is. Use tone(light, glow, 1, warm); warm: 1 a red house, 0 no colour of its own, -1 moss and grass. The
//     colours come from the mood, so one painting has every hour of the day
// layer   z: where it stands (0 is the origin, further back is negative). x, y: middle and lower edge. wide, high: metres. haze: 0 near and
//     strong, 1 lost in the air. sway: metres the top moves in the wind. mirror: true if water lies before it
//         endless: true: goes on for ever with the camera (the painting is repeated in a mirror); y then counts from the height of the
//             camera. For walks, rides, side-scrolling games
//         tint: '#7fae4a', the layer's own colour in every light (a green meadow, a blue wood); without it the mood alone decides
//         rim: how strongly the sun draws its edge (default 1). pixels: width of the painting (1024). blur: 0 to 4, out of focus (very near
//             or very far things)
// cut   const fir = world.cut({ wide: 3, high: 5, draw: (c, w, h, r) => ... });  scene.add(fir()), scene.add(fir())   single things in the
//     same light; mesh.glow(0 to 1): its lamps
// mood   top, low: sky. sun: [x, y, size] in the sky, -1 to 1 and 0 to 1; glow: its colour; lit, shade: colours of near things; air: the
//     colour things fade into; star, aurora, cloud: 0 to 1; window: how bright lamps are; water: tint of the lake
// painters   ridge (mountains with faces), firs (a wood), birches, reeds, bank (near shore with grass and stones), branch (hangs into the
//     picture): (c, w, h, random, options). Write your own the same way
import * as THREE from 'three';

const { sin, cos, PI, min, max, abs, floor, pow, sqrt, exp, hypot } = Math,
  mix = (a, b, t) => a + (b - a) * t,
  smooth = (a, b, x) => {
    x = min(1, max(0, (x - a) / (b - a)));
    return x * x * (3 - 2 * x);
  };
export const tone = (light, glow = 0, alpha = 1, warm = 0) =>
  `rgba(${Math.round(min(1, max(0, light)) * 255)},${Math.round(128 + 127 * min(1, max(-1, warm)))},${Math.round(min(1, max(0, glow)) * 255)},${alpha})`;
const field = (r) => {
  const t = Float32Array.from({ length: 4096 }, r),
    at = (x, y) => t[(x * 73 + y * 151) & 4095];
  const n = (x, y) => {
    const i = floor(x),
      j = floor(y);
    let f = x - i,
      g = y - j;
    f = f * f * (3 - 2 * f);
    g = g * g * (3 - 2 * g);
    return mix(mix(at(i, j), at(i + 1, j), f), mix(at(i, j + 1), at(i + 1, j + 1), f), g);
  };
  return (x, y, o = 4) => {
    let s = 0,
      a = 0.5;
    for (let k = 0; k < o; k++) {
      s += a * n(x + k * 17.3, y + k * 9.1);
      x *= 2.03;
      y *= 2.03;
      a *= 0.5;
    }
    return s / (1 - pow(0.5, o));
  };
};

// mountains: every slope has a lit and a shaded side that run down from the ridge, snow lies high up
export function ridge(c, w, h, r, { peaks = 4, low = 0.35, rough = 0.5, snow = 0.45, soft = 0 } = {}) {
  const n = field(r),
    off = r() * 90,
    img = c.createImageData(w, h),
    d = img.data,
    line = new Float32Array(w + 2);
  for (let x = 0; x < w + 2; x++) {
    const u = x / w;
    let v = 0;
    for (let k = 0; k < 3; k++) {
      const f = u * peaks * (k * 0.8 + 1) + off + k * 7.7,
        i = floor(f),
        g = f - i,
        a = n(i * 3.7, k * 5),
        b = n(i * 3.7 + 3.7, k * 5);
      v += (1 - abs(mix(a, b, soft ? g * g * (3 - 2 * g) : g) * 2 - 1)) * [0.6, 0.28, 0.12][k];
    }
    line[x] =
      h *
      (1 -
        low -
        (1 - low) * v * (0.72 + 0.28 * n(u * 3 + off, 9)) -
        (n(u * 60 * rough + off, 3, 3) - 0.5) * 0.05 * rough);
  }
  for (let x = 0; x < w; x++) {
    const top = line[x],
      s = line[min(w, x + 4)] - line[max(0, x - 4)];
    for (let y = max(0, floor(top)); y < h; y++) {
      const q = y - top,
        i = (y * w + x) * 4,
        a = n(((x + q * 0.62) / w) * 14 + off, (q / h) * 3.2, 4),
        b = n(((x - q * 0.62) / w) * 14 + off + 40, (q / h) * 3.2, 4),
        face = smooth(-0.07, 0.07, a - b + s * 0.012 * exp((-q / h) * 5));
      const high = 1 - y / h,
        white = snow ? smooth(snow, snow + 0.16, high + (n((x / w) * 40, (y / h) * 22) - 0.5) * 0.3) : 0;
      let v = mix(0.18, 0.62, face) + (n((x / w) * 90, (y / h) * 60, 2) - 0.5) * 0.12;
      v = mix(v, mix(0.5, 1, face), white);
      d[i] = v * 255;
      d[i + 1] = 128;
      d[i + 2] = 0;
      d[i + 3] = min(1, y + 1 - top) * 255;
    }
  }
  c.putImageData(img, 0, 0);
}
function fir(c, x, y, tall, r, light) {
  const wide = tall * (0.15 + r() * 0.05),
    big = tall > 420,
    levels = big ? 34 : min(26, max(9, floor(tall / 8))),
    bend = (r() - 0.5) * tall * 0.02;
  c.fillStyle = tone(0.12 + light * 0.08);
  c.beginPath();
  c.moveTo(x - tall * 0.012, y);
  c.lineTo(x + bend - tall * 0.002, y - tall);
  c.lineTo(x + bend + tall * 0.002, y - tall);
  c.lineTo(x + tall * 0.012, y);
  c.fill();
  // the dark inside of the tree: without it one looks through it like through a comb
  c.fillStyle = tone(0.1 + light * 0.12);
  c.beginPath();
  c.moveTo(x + bend, y - tall * 0.985);
  const teeth = Math.max(7, floor(levels * 0.8));
  for (const s of [1, -1])
    for (let k = s > 0 ? 1 : teeth; s > 0 ? k <= teeth : k >= 1; k -= -s) {
      const t = k / teeth,
        half = wide * pow(t, 0.9) * (0.62 + r() * 0.2),
        cy = y - tall * (0.07 + 0.92 * (1 - t));
      const cx = x + bend * (1 - t);
      if (s > 0) {
        c.lineTo(cx + half, cy + tall * 0.03 * t);
        c.lineTo(cx + half * 0.72, cy - tall * 0.006);
      } else {
        c.lineTo(cx - half * 0.72, cy - tall * 0.006);
        c.lineTo(cx - half, cy + tall * 0.03 * t);
      }
    }
  c.closePath();
  c.fill();
  // boughs from the ground up, every one hangs a little and lies over the one below it; between them one sees through
  for (let l = levels; l >= 0; l--) {
    const t = l / levels,
      cy = y - tall * (0.07 + 0.92 * (1 - t)),
      cx = x + bend * (1 - t);
    for (const s of r() < 0.5 ? [-1, 1] : [1, -1]) {
      const half = wide * pow(t, 0.86) * (0.55 + r() * 0.65) + tall * 0.008,
        drop = tall * (0.012 + 0.05 * t) * (0.6 + r() * 0.8),
        thick = tall * (0.012 + 0.03 * t) * (0.7 + r() * 0.5),
        v = (s < 0 ? 0.42 : 0.17) + light * 0.24 + (r() - 0.5) * 0.16,
        g = c.createLinearGradient(cx, cy, cx + s * half, cy + drop);
      g.addColorStop(0, tone(v * 0.42));
      g.addColorStop(1, tone(v + (s < 0 ? 0.2 : 0.05)));
      const P = (u) => [cx + s * half * u, cy + drop * u * u];
      if (big) {
        const n = 90 + floor(t * 150);
        for (let k = 0; k < n; k++) {
          const u = pow(r(), 0.8),
            [a, b] = P(u),
            L = thick * (1.25 - u * 0.75) * (0.6 + r() * 0.7);
          c.strokeStyle = tone(v * (0.42 + 0.75 * u) + (r() - 0.45) * 0.22);
          c.lineWidth = 1.2 + tall * 0.0011;
          c.beginPath();
          c.moveTo(a, b);
          c.lineTo(a + s * L * (0.25 + r() * 0.5), b + L * (0.35 + r() * 0.75));
          c.stroke();
        }
      } else {
        c.fillStyle = g;
        c.beginPath();
        c.moveTo(cx, cy - thick * 0.5);
        const n = 3 + floor(t * 4);
        for (let k = 1; k <= n; k++) {
          const [a, b] = P(k / n),
            [a0, b0] = P((k - 0.45) / n);
          c.lineTo(a0, b0 + thick * 0.85);
          c.lineTo(a, b + thick * (0.25 + r() * 0.35));
        }
        c.lineTo(cx, cy + thick);
        c.fill();
      }
    }
  }
}
// the near shore: a bank of grass, stones and flowers that hides where trees and reeds begin
export function bank(c, w, h, r, { hump = 0.5, stones = 9, blades = 3600 } = {}) {
  const n = field(r),
    o = r() * 50,
    top = (x) => h * (1 - hump * (0.55 + 0.75 * n((x / w) * 3.2 + o, 2)));
  const g = c.createLinearGradient(0, h * (1 - hump), 0, h);
  g.addColorStop(0, tone(0.34));
  g.addColorStop(1, tone(0.05));
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(0, h);
  for (let x = 0; x <= w; x += 5) c.lineTo(x, top(x));
  c.lineTo(w, h);
  c.fill();
  for (let i = 0; i < stones; i++) {
    const x = r() * w,
      s = w * (0.012 + r() * 0.03),
      y = top(x) + s * 0.35 + r() * h * 0.1,
      q = c.createLinearGradient(x - s, y - s, x + s, y + s);
    q.addColorStop(0, tone(0.95));
    q.addColorStop(0.6, tone(0.42));
    q.addColorStop(1, tone(0.12));
    c.fillStyle = q;
    c.beginPath();
    for (let k = 0; k <= 9; k++) {
      const a = (k / 9) * 2 * PI,
        m = 0.8 + 0.3 * n(cos(a) * 2 + i * 5, sin(a) * 2);
      c.lineTo(x + cos(a) * s * m * 1.3, y + sin(a) * s * m * 0.75);
    }
    c.fill();
  }
  for (let i = 0; i < blades; i++) {
    const x = r() * w,
      d = r(),
      y = top(x) + d * d * h * hump * 1.1,
      L = h * (0.05 + r() * 0.13) * (0.8 + d),
      b = (r() - 0.45) * L * 0.8;
    c.strokeStyle = tone(0.12 + r() * 0.62 * (1 - d * 0.7));
    c.lineWidth = 1 + r() * w * 0.0011;
    c.beginPath();
    c.moveTo(x, y + L * 0.2);
    c.quadraticCurveTo(x + b * 0.2, y - L * 0.5, x + b, y - L);
    c.stroke();
    if (i % 60 === 0) {
      c.fillStyle = tone(1);
      c.beginPath();
      c.arc(x + b, y - L, w * 0.0021, 0, 7);
      c.fill();
    }
  }
}
// a wood of firs: small ones behind, tall ones before
export { fir };
export function firs(c, w, h, r, { count = 40, tall = [0.35, 0.95], ground = 0.06, gap = null } = {}) {
  const list = Array.from({ length: count }, () => ({ x: r() * w, s: r() })).sort((a, b) => a.s - b.s);
  for (const { x, s } of list) {
    if (gap && x / w > gap[0] && x / w < gap[1]) continue;
    fir(
      c,
      x,
      h * (1 - ground * 0.6) + s * h * ground * 0.5,
      h * mix(tall[0], tall[1], s * (0.6 + 0.4 * r())),
      r,
      0.25 + r() * 0.6 * (1 - s * 0.4),
    );
  }
  const n = field(r);
  c.beginPath();
  c.moveTo(0, h);
  for (let x = 0; x <= w; x += 6) c.lineTo(x, h * (1 - ground * (0.65 + 0.7 * n((x / w) * 9, 1))));
  c.lineTo(w, h);
  c.fillStyle = tone(0.24);
  c.fill();
  for (let i = 0; i < w * 0.9; i++) {
    const x = r() * w,
      y = h * (1 - ground * (0.75 * r()));
    c.strokeStyle = tone(0.16 + r() * 0.4);
    c.lineWidth = 1 + h / 900;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + (r() - 0.5) * 8, y - h * 0.012 - r() * h * 0.014);
    c.stroke();
  }
}
export function birches(c, w, h, r, { count = 7, thick = 0.012, leaves = 900 } = {}) {
  for (let i = 0; i < count; i++) {
    const x = w * (0.16 + (0.68 * (i + 0.2 + r() * 0.6)) / count),
      T = w * thick * (0.7 + r() * 0.7),
      lean = (r() - 0.5) * w * 0.05,
      g = c.createLinearGradient(x - T / 2, 0, x + T / 2, 0);
    g.addColorStop(0, tone(0.98));
    g.addColorStop(0.55, tone(0.72));
    g.addColorStop(1, tone(0.3));
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(x - T / 2, h);
    c.quadraticCurveTo(x - T * 0.4 + lean * 0.2, h * 0.5, x + lean - T * 0.22, 0);
    c.lineTo(x + lean + T * 0.22, 0);
    c.quadraticCurveTo(x + T * 0.4 + lean * 0.2, h * 0.5, x + T / 2, h);
    c.fill();
    for (let k = 0; k < 46; k++) {
      const y = r() * h,
        u = 1 - y / h,
        cx = x + lean * u * u;
      c.fillStyle = tone(0.04 + r() * 0.14);
      c.beginPath();
      c.ellipse(
        cx + (r() - 0.5) * T * 0.6,
        y,
        T * (0.1 + r() * 0.3),
        h * 0.0022 + r() * h * 0.004,
        (r() - 0.5) * 0.4,
        0,
        7,
      );
      c.fill();
    }
    for (let k = 0; k < 6; k++) {
      const y = h * (0.04 + r() * 0.42),
        s = r() < 0.5 ? -1 : 1,
        L = w * (0.05 + r() * 0.09),
        x0 = x + lean * pow(1 - y / h, 2);
      c.strokeStyle = tone(0.2);
      c.lineWidth = T * 0.14;
      c.beginPath();
      c.moveTo(x0, y);
      c.quadraticCurveTo(x0 + s * L * 0.5, y - h * 0.06, x0 + s * L, y + h * 0.03);
      c.stroke();
      for (let m = 0; m < leaves / count / 6; m++) {
        const t = r(),
          a = x0 + s * L * t + (r() - 0.5) * w * 0.045,
          b = y - h * 0.05 * sin(t * PI) + h * 0.03 * t + r() * h * 0.075;
        if (a < w * 0.01 || a > w * 0.99) continue;
        c.fillStyle = tone(0.35 + r() * 0.65);
        c.beginPath();
        c.ellipse(a, b, w * 0.0022 + r() * w * 0.002, w * 0.0034, r() * 3, 0, 7);
        c.fill();
      }
    }
  }
}
export function reeds(c, w, h, r, { count = 520, seeds = 0.18 } = {}) {
  for (let i = 0; i < count; i++) {
    const x = r() * w,
      s = 0.35 + r() * 0.65,
      L = h * s * 0.94,
      b = (r() - 0.4) * h * 0.3 * s;
    c.strokeStyle = tone(0.14 + r() * 0.62);
    c.lineWidth = 1 + r() * w * 0.0016;
    c.beginPath();
    c.moveTo(x, h);
    c.quadraticCurveTo(x + b * 0.15, h - L * 0.6, x + b, h - L);
    c.stroke();
    if (r() < seeds) {
      c.fillStyle = tone(0.3 + r() * 0.4);
      c.beginPath();
      c.ellipse(x + b, h - L, w * 0.0028, h * 0.055, b / L, 0, 7);
      c.fill();
    }
  }
}
export function branch(c, w, h, r, { from = 'left', twigs = 7 } = {}) {
  const s = from === 'left' ? 1 : -1,
    X = (u) => (s > 0 ? u * w : w - u * w);
  for (let i = 0; i < twigs; i++) {
    const y0 = h * r() * 0.34,
      L = 0.55 + r() * 0.42,
      sag = h * (0.12 + r() * 0.4),
      P = (t) => [X(t * L), y0 + sag * t * t];
    c.strokeStyle = tone(0.1);
    c.lineWidth = w * 0.004;
    c.beginPath();
    for (let t = 0; t <= 1; t += 0.05) c.lineTo(...P(t));
    c.stroke();
    for (let k = 0; k < 520; k++) {
      const t = 0.04 + r() * 0.96,
        [x, y] = P(t),
        a = (r() < 0.5 ? 1 : -1) * (0.7 + r() * 0.5),
        n = w * 0.032 * (1.15 - t * 0.6);
      c.strokeStyle = tone(0.08 + r() * 0.42);
      c.lineWidth = 1 + w * 0.0009;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + s * n * cos(a), y + n * sin(a) + n * 0.25);
      c.stroke();
    }
  }
}

const HEAD = `
    uniform vec3 uTop,uLow,uGlow,uLit,uShade,uAir,uWater; uniform vec4 uSun;
    uniform float uTime,uStar,uAurora,uCloud,uWindow;
    float lh(vec2 p){ p=fract(p*vec2(123.34,345.45)); p+=dot(p,p+34.345); return fract(p.x*p.y); }
    float ln(vec2 p){
      vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
      return mix(mix(lh(i),lh(i+vec2(1,0)),f.x),mix(lh(i+vec2(0,1)),lh(i+1.),f.x),f.y);
    }
    float lf(vec2 p){ return ln(p)*.5+ln(p*2.1+7.)*.27+ln(p*4.3+3.)*.15+ln(p*8.7)*.08; }
  `;
const SKY = `
  varying vec3 vD;
  void main(){
    vec3 d=normalize(vD); bool under=d.y<0.; float h=abs(d.y); vec2 q=vec2(d.x/max(-d.z,.15),h/max(-d.z,.15));
    if(under)q.x+=(ln(vec2(q.x*9.,q.y*60.-uTime*.5))-.5)*.05*smoothstep(0.,.2,q.y);
    vec3 c=mix(uLow,uTop,1.-exp(-q.y*2.4)); float s=length((q-uSun.xy)*vec2(1.,1.));
    c+=uGlow*(exp(-s*s*5.)*.42+exp(-s*1.6)*.16)*uSun.w;
    c=mix(c,uGlow*1.35,(1.-smoothstep(uSun.z-.004,uSun.z+.004,s+(ln(q*90.)-.5)*.07*uSun.z))*min(1.,uSun.w*1.6));
    float k=lf(vec2(q.x*1.5+uTime*.004,q.y*5.5)),band=smoothstep(.62-uCloud*.3,.75-uCloud*.22,
        k)*uCloud*smoothstep(.02,.14,q.y);
    float under2=lf(vec2(q.x*1.5+uTime*.004,q.y*5.5+.24));
    c=mix(c,mix(mix(uAir,uTop,.35),uLow*.55+uGlow*.55,smoothstep(-.02,.1,k-under2)),band*.8);
    if(uStar>.01){
      vec2 g=q*70.; vec2 i=floor(g); float r=lh(i); vec2 o=fract(g)-.5-(vec2(lh(i+3.),lh(i+9.))-.5)*.7;
      c+=vec3(.85,.92,1.)*step(.955,r)*smoothstep(.13*lh(i+5.)+.03,0.,
          length(o))*uStar*(.55+.45*sin(uTime*1.7+r*300.))*smoothstep(.05,.3,q.y)*(1.-band);
    }
    if(uAurora>.01){
      float a=0.; vec3 e=vec3(0.);
      for(int n=0;n<3;n++){
        float f=float(n),x=q.x*(1.1+f*.35)+f*2.7,w=(lf(vec2(x*.9+uTime*.02,f*3.+uTime*.01))-.5)*1.1,b=.34+f*.17+w*.55,
            y=q.y-b,ray=.45+.55*lf(vec2(x*9.+w*4.,uTime*.05+f));
        float v=smoothstep(-.02,.03,y)*exp(-max(y,0.)*(3.4-f*.5))*ray*(.5+.5*lf(vec2(x*1.2-uTime*.03,f)));
        e+=mix(vec3(.18,1.,.55),vec3(.55,.25,.95),smoothstep(.05,.5,y))*v;
      }
      c+=e*uAurora*(under?.42:.78)*(1.-.62*smoothstep(.75,1.5,q.y));
    }
    if(under)c=mix(c*.86,c*uWater,.45); gl_FragColor=vec4(c+(lh(gl_FragCoord.xy)-.5)/200.,1.);
    \n#include <colorspace_fragment>\n
  }
`;
const VERT = `
    uniform float uSway,uTime,uFlip,uPhase; varying vec2 vUv; varying float vRise;
    void main(){
      vUv=uv; vec3 p=position; float up=uv.y; vRise=up;
      p.x+=uSway*up*up*(sin(uTime*.9+uPhase+p.x*.22)+.45*sin(uTime*2.3+uPhase*2.+p.x*.7)); if(uFlip>.5)p.y=-p.y;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }
  `;
const FRAG = `
  uniform sampler2D tMap; uniform float uHaze,uFlip,uRim,uBlur,uAcross,uShift; uniform vec2 uPx; uniform vec3 uTint;
  varying vec2 vUv; varying float vRise;
  void main(){
    vec2 u=vUv; u.x+=uShift; if(uFlip>.5)u.x+=(ln(vec2(u.x*40.,u.y*90.+uTime*1.1))-.5)*.02*(.25+u.y);
    vec4 t=uBlur>.05?textureLod(tMap,u,uBlur):texture2D(tMap,u); if(t.a<.004)discard; t.rgb/=max(t.a,.001);
    float grit=(ln(u/uPx*.42)-.5)*.13+(ln(u/uPx*.09)-.5)*.1,l=clamp(t.r+grit,0.,1.);
    float wm=(t.g-.502)*2.,near=1.-uHaze*.6;
    vec3 own=mix(vec3(1.),uTint,near)*(wm>0.?mix(vec3(1.),vec3(1.7,.5,.4),wm*near):mix(vec3(1.),vec3(.72,1.2,.5),
        -wm*near));
    vec3 lit=mix(uLit,uAir*1.06,uHaze*.84),shade=mix(uShade,uAir*.74,uHaze*.86),c=mix(shade,lit,l)*own;
    // far things keep a darker side, otherwise the distance is fog
    float side=sign(uSun.x-uAcross+.0001),edge=texture2D(tMap,u+vec2(side*3.2,2.6)*uPx,uBlur).a;
    c+=uGlow*uSun.w*uRim*(1.-edge)*t.a*(.5+.5*l)*(1.-uHaze*.75)*.75;
    c=mix(c,uGlow,exp(-pow((uSun.x-uAcross)*1.4,2.)*2.)*uSun.w*uHaze*.16);
    c=mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,1.16);
    c=mix(c,mix(uAir,uLow,.5),(1.-smoothstep(0.,.34,vRise))*uHaze*.62); c+=vec3(1.,.68,.32)*t.b*uWindow*1.5;
    if(uFlip>.5)c=mix(c*.8,c*uWater,.4); gl_FragColor=vec4(c+(lh(gl_FragCoord.xy)-.5)/200.,t.a);
    \n#include <colorspace_fragment>\n
  }
`;

// a colour as a factor that leaves the brightness alone
const tinted = (v) => {
  if (!v) return new THREE.Color(1, 1, 1);
  const c = new THREE.Color(v),
    l = 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
  return c.setRGB(...[c.r, c.g, c.b].map((x) => 0.35 + 0.65 * min(2.2, x / (l || 1)))); // black has no brightness to divide by
};
export function createLayers({ layers, moods, seed = 7, detail = 1 } = {}) {
  const C = (v) => new THREE.Color(v),
    names = Object.keys(moods),
    full = {
      top: '#8fb7d6',
      low: '#f3dfc4',
      sun: [0, 0.3, 0.06],
      glow: '#ffe2a8',
      power: 1,
      lit: '#c9d3b8',
      shade: '#2b4038',
      air: '#c6d6dc',
      star: 0,
      aurora: 0,
      cloud: 0.5,
      window: 0,
      water: '#9fb8c4',
    },
    table = Object.fromEntries(
      names.map((n) => {
        const m = { ...full, ...moods[n] };
        return [
          n,
          {
            ...m,
            ...Object.fromEntries(['top', 'low', 'glow', 'lit', 'shade', 'air', 'water'].map((k) => [k, C(m[k])])),
          },
        ];
      }),
    );
  const U = {
      uTop: { value: C(0) },
      uLow: { value: C(0) },
      uGlow: { value: C(0) },
      uLit: { value: C(0) },
      uShade: { value: C(0) },
      uAir: { value: C(0) },
      uWater: { value: C(0) },
      uSun: { value: new THREE.Vector4() },
      uTime: { value: 0 },
      uStar: { value: 0 },
      uAurora: { value: 0 },
      uCloud: { value: 0 },
      uWindow: { value: 0 },
    },
    object = new THREE.Group(),
    made = [];
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(300, 48, 32),
    new THREE.ShaderMaterial({
      uniforms: U,
      side: THREE.BackSide,
      depthWrite: false,
      depthTest: false,
      vertexShader: `
          varying vec3 vD;
          void main(){
            vD=position; gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
            gl_Position.z=gl_Position.w*.99999;
          }
        `,
      fragmentShader: HEAD + SKY,
    }),
  );
  sky.renderOrder = -1000;
  sky.frustumCulled = false;
  object.add(sky);
  const sorted = [...layers].sort((a, b) => a.z - b.z);
  sorted.forEach((l, i) => {
    const own = {
        tMap: { value: null },
        uHaze: { value: l.haze ?? 0 },
        uSway: { value: l.sway ?? 0 },
        uFlip: { value: 0 },
        uRim: { value: l.rim ?? 1 },
        uBlur: { value: l.blur ?? 0 },
        uPhase: { value: i * 1.7 },
        uShift: { value: 0 },
        uAcross: { value: 0 },
        uTint: { value: tinted(l.tint) },
        uPx: { value: new THREE.Vector2() },
      },
      far = l.endless ? 7 : 1,
      g = new THREE.PlaneGeometry(l.wide * far, l.high, l.sway ? 40 * far : 1, l.sway ? 8 : 1).translate(
        0,
        l.high / 2,
        0,
      ),
      mat = (flip) =>
        new THREE.ShaderMaterial({
          uniforms: { ...U, ...own, uFlip: { value: flip } },
          vertexShader: VERT,
          fragmentShader: HEAD + FRAG,
          transparent: true,
          depthWrite: false,
          side: THREE.DoubleSide,
        }),
      put = (flip, y) => {
        const m = new THREE.Mesh(g, mat(flip));
        m.position.set(l.x ?? 0, y, l.z);
        m.renderOrder = i * 2 + (flip ? 0 : 1);
        m.frustumCulled = false;
        object.add(m);
        return m;
      };
    if (far > 1) {
      const q = g.attributes.uv;
      for (let k = 0; k < q.count; k++) q.setX(k, (q.getX(k) - 0.5) * far + 0.5);
    } // seen aslant, an endless picture must not show its end
    const front = put(0, l.y ?? 0);
    made.push({ l, own, front, back: l.mirror ? put(1, -(l.y ?? 0)) : null, seed: seed * 131 + i * 977 });
  });
  // one painted thing to stand anywhere, many times: a tree, a hut, a lamp. mesh() gives another copy; mesh.glow(0 to 1): its own lamps
  const cuts = [];
  function cut({
    wide,
    high,
    draw,
    haze = 0,
    sway = 0,
    rim = 1,
    pixels = 256,
    blur = 0,
    order = 380,
    tint,
    seed: s0 = 5,
  }) {
    const w = pixels,
      h = Math.round((w * high) / wide),
      c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    let s = s0 * 7919 + 1;
    const r = () => (s = (s * 16807) % 2147483647) / 2147483647,
      x = c.getContext('2d');
    x.lineCap = 'round';
    draw(x, w, h, r);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.NoColorSpace;
    t.premultiplyAlpha = true;
    t.anisotropy = 4;
    const g = new THREE.PlaneGeometry(wide, high, sway ? 6 : 1, sway ? 6 : 1).translate(0, high / 2, 0);
    return () => {
      const own = {
          tMap: { value: t },
          uHaze: { value: haze },
          uSway: { value: sway },
          uFlip: { value: 0 },
          uRim: { value: rim },
          uBlur: { value: blur },
          uPhase: { value: cuts.length * 1.7 },
          uAcross: { value: 0 },
          uShift: { value: 0 },
          uTint: { value: tinted(tint) },
          uPx: { value: new THREE.Vector2(1 / w, 1 / h) },
          uWindow: { value: 1 },
        },
        m = new THREE.Mesh(
          g,
          new THREE.ShaderMaterial({
            uniforms: { ...U, ...own },
            vertexShader: VERT,
            fragmentShader: HEAD + FRAG,
            transparent: true,
            depthWrite: false,
            side: THREE.DoubleSide,
          }),
        );
      m.renderOrder = order;
      m.frustumCulled = false;
      m.glow = (k) => {
        own.uWindow.value = k;
      };
      cuts.push(m);
      return m;
    };
  }
  const v = new THREE.Vector3(),
    world = {
      cut,
      object,
      sky,
      uniforms: U,
      layers: made,
      names,
      // one painting after the other with air between them, so that a loading page can go on moving
      async paint(tell = () => {}) {
        for (const [i, { l, own, seed: s0 }] of made.entries()) {
          const w = Math.round((l.pixels ?? 1024) * detail),
            h = Math.round((w * l.high) / l.wide),
            c = document.createElement('canvas');
          c.width = w;
          c.height = h;
          let s = (s0 % 2147483646) + 1;
          const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
          for (let k = 0; k < 5; k++) r();
          const x = c.getContext('2d', { willReadFrequently: false });
          x.lineCap = 'round';
          l.draw(x, w, h, r);
          const t = new THREE.CanvasTexture(c);
          t.colorSpace = THREE.NoColorSpace;
          t.premultiplyAlpha = true;
          t.anisotropy = 8;
          t.wrapS = l.endless ? THREE.MirroredRepeatWrapping : THREE.ClampToEdgeWrapping;
          t.wrapT = THREE.ClampToEdgeWrapping;
          own.tMap.value?.dispose();
          own.tMap.value = t;
          own.uPx.value.set(1 / w, 1 / h);
          tell((i + 1) / made.length, l);
          await new Promise((go) => setTimeout(go));
        }
        return world;
      },
      mood(a, b = a, k = 0) {
        const A = table[a],
          B = table[b];
        if (!A || !B) throw new Error(`layers: mood is ${names.join(', ')}`);
        for (const [u, n] of [
          ['uTop', 'top'],
          ['uLow', 'low'],
          ['uGlow', 'glow'],
          ['uLit', 'lit'],
          ['uShade', 'shade'],
          ['uAir', 'air'],
          ['uWater', 'water'],
        ])
          U[u].value.copy(A[n]).lerp(B[n], k);
        for (const [u, n] of [
          ['uStar', 'star'],
          ['uAurora', 'aurora'],
          ['uCloud', 'cloud'],
          ['uWindow', 'window'],
        ])
          U[u].value = mix(A[n], B[n], k);
        U.uSun.value.set(
          mix(A.sun[0], B.sun[0], k),
          mix(A.sun[1], B.sun[1], k),
          mix(A.sun[2], B.sun[2], k),
          mix(A.power, B.power, k),
        );
        return world;
      },
      update(dt, camera) {
        U.uTime.value += dt;
        if (camera)
          for (const c of cuts) {
            v.setFromMatrixPosition(c.matrixWorld);
            c.material.uniforms.uAcross.value = (v.x - camera.position.x) / max(1, camera.position.z - v.z);
          }
        if (camera)
          for (const { l, own, front } of made) {
            if (l.endless) {
              front.position.x = camera.position.x;
              front.position.y = (l.y ?? 0) + camera.position.y;
              own.uShift.value = camera.position.x / l.wide;
              front.updateMatrixWorld();
            }
            v.setFromMatrixPosition(front.matrixWorld);
            own.uAcross.value = (v.x - camera.position.x) / max(1, camera.position.z - v.z);
          }
        return world;
      },
    };
  return world.mood(names[0]);
}
