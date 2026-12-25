// One wind for everything: grass, leaves, cloth, petals and fog ask the same field, so they always agree.
//   wind.update(time) once a frame, seconds since the start. In a shader: ${WIND_GLSL}, float g = gustAt(worldPosition.xz); In JavaScript:
//       wind.gust(x, z), 0 to strength.
import * as THREE from 'three';

const hash = (x, y) => {
  x = fract(x * 0.1031);
  y = fract(y * 0.103);
  const d = x * (y + 33.33) + y * (x + 33.33);
  x += d;
  y += d;
  return fract((x + y) * x);
};
const fract = (v) => v - Math.floor(v);
const noise = (x, y) => {
  const i = Math.floor(x),
    j = Math.floor(y);
  let f = x - i,
    g = y - j;
  f = f * f * (3 - 2 * f);
  g = g * g * (3 - 2 * g);
  const a = hash(i, j),
    b = hash(i + 1, j),
    c = hash(i, j + 1),
    d = hash(i + 1, j + 1);
  return (a + (b - a) * f) * (1 - g) + (c + (d - c) * f) * g;
};

export const WIND_GLSL = `
  uniform vec4 uBreeze; uniform float uBlown;
  float windHash(vec2 p){ p=fract(p*vec2(.1031,.103)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); }
  float windNoise(vec2 p){
    vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(windHash(i),windHash(i+vec2(1,0)),f.x),mix(windHash(i+vec2(0,1)),windHash(i+1.),f.x),f.y);
  }
  float gustAt(vec2 p){
    p+=500.-uBreeze.xy*uBlown; return smoothstep(.3,.75,windNoise(p*.06)*.7+windNoise(p*.17+9.)*.3)*uBreeze.z;
  }
`;

// direction: where it blows to. strength: 0 still, 1 a fresh evening breeze, 2 a storm. speed: metres a second that a gust travels
export class Wind {
  constructor({ direction = [0.83, 0.55], strength = 1, speed = 7 } = {}) {
    const l = Math.hypot(...direction);
    if (!(l > 1e-6 && Number.isFinite(l + strength + speed)))
      throw new Error(
        'Wind: direction must point somewhere, and strength and speed must be numbers. For no wind use strength 0',
      );
    this.uniforms = {
      uBreeze: { value: new THREE.Vector4(direction[0] / l, direction[1] / l, strength, speed) },
      uBlown: { value: 0 },
    };
  }
  update(seconds) {
    this.uniforms.uBlown.value = seconds * this.uniforms.uBreeze.value.w;
  }
  gust(x, z) {
    const b = this.uniforms.uBreeze.value,
      u = x + 500 - b.x * this.uniforms.uBlown.value,
      v = z + 500 - b.y * this.uniforms.uBlown.value;
    const t = Math.min(
      1,
      Math.max(0, (noise(u * 0.06, v * 0.06) * 0.7 + noise(u * 0.17 + 9, v * 0.17 + 9) * 0.3 - 0.3) / 0.45),
    );
    return t * t * (3 - 2 * t) * b.z;
  }
}
export const wind = new Wind();
