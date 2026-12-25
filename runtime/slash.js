// The light a fast blade leaves behind.
//   const slash = createSlash({ tint: 0xff6b1f }); scene.add(slash.mesh); each picture slash.update(dt, guard, tip, cutting), in world space.
import * as THREE from 'three';
const LIFE = 0.2,
  MOST = 160,
  STEPS = 8;
export function createSlash({ tint = 0xff6b1f } = {}) {
  const geometry = new THREE.BufferGeometry(),
    position = new THREE.BufferAttribute(new Float32Array(MOST * 6), 3),
    fade = new THREE.BufferAttribute(new Float32Array(MOST * 4), 2),
    index = [],
    past = [];
  let was = null;
  for (let i = 0; i < MOST - 1; i++) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  geometry.setAttribute('position', position);
  geometry.setAttribute('aFade', fade);
  geometry.setIndex(index);
  const mesh = new THREE.Mesh(
    geometry,
    new THREE.ShaderMaterial({
      uniforms: { uTint: { value: new THREE.Color(tint) } },
      side: THREE.DoubleSide,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader:
        'attribute vec2 aFade;varying vec2 vFade;void main(){vFade=aFade;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      // a drawn crescent: white-hot at the edge, colour behind it, torn into brush streaks as it dies
      fragmentShader: `
        uniform vec3 uTint; varying vec2 vFade;
        float h(float n){ return fract(sin(n*91.7)*4375.5); }
        void main(){
          float a=vFade.x,across=vFade.y,inner=1.-a*.85,streak=mix(1.,step(1.-a*1.5,h(floor(across*22.))),
              (1.-smoothstep(.2,.75,a)));
          float body=smoothstep(inner,1.,across),core=smoothstep(.8,.95,across)*(1.-smoothstep(.985,1.,across));
          gl_FragColor=vec4((mix(uTint,mix(uTint,vec3(1.),.55),body)*body*.6+vec3(1.1,1.02,
              .95)*core)*streak*smoothstep(0.,.25,a),1.);
        }
      `,
    }),
  );
  mesh.frustumCulled = false;
  mesh.visible = false;
  const curve = (a, b, c, d, u, o) => {
      for (const k of ['x', 'y', 'z'])
        o[k] =
          0.5 *
          (2 * b[k] +
            (c[k] - a[k]) * u +
            (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u * u +
            (3 * b[k] - a[k] - 3 * c[k] + d[k]) * u * u * u);
      return o;
    },
    p = new THREE.Vector3();
  return {
    mesh,
    update(dt, guard, tip, cutting) {
      for (const q of past) q.age += dt;
      while (past.length && past.at(-1).age > LIFE) past.pop();
      const speed = was ? tip.distanceTo(was) / Math.max(dt, 1e-3) : 0;
      was = tip.clone();
      if (cutting && speed > 7)
        past.unshift({ tip: tip.clone().lerp(guard, -0.04), base: guard.clone().lerp(tip, 0.1), age: 0 });
      mesh.visible = past.length > 1;
      if (!mesh.visible) return;
      const at = (i) => past[Math.min(past.length - 1, Math.max(0, i))];
      let n = 0;
      for (let i = 0; i < past.length - 1; i++)
        for (let j = 0; j < STEPS && n < MOST; j++, n++) {
          const u = j / STEPS,
            f = Math.max(0, 1 - (at(i).age + (at(i + 1).age - at(i).age) * u) / LIFE);
          curve(at(i - 1).tip, at(i).tip, at(i + 1).tip, at(i + 2).tip, u, p);
          position.setXYZ(n * 2, p.x, p.y, p.z);
          curve(at(i - 1).base, at(i).base, at(i + 1).base, at(i + 2).base, u, p);
          position.setXYZ(n * 2 + 1, p.x, p.y, p.z);
          fade.setXY(n * 2, f, 1);
          fade.setXY(n * 2 + 1, f, 0);
        }
      geometry.setDrawRange(0, Math.max(0, n - 1) * 6);
      position.needsUpdate = fade.needsUpdate = true;
    },
  };
}
