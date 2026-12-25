// Petals or leaves drifting round the camera on the wind of wind.js. All in the shader: petals.update(camera, seconds).
import * as THREE from 'three';
import { WIND_GLSL, wind } from './wind.js';
export function createPetals({
  count = 500,
  room = [26, 7, 26],
  size = 0.05,
  colours = [0xf58fae, 0xe8708f, 0xffbccb],
} = {}) {
  const base = new THREE.PlaneGeometry(1, 0.72, 2, 1),
    at = base.attributes.position;
  for (let i = 0; i < at.count; i++) at.setZ(i, Math.abs(at.getX(i)) * 0.5);
  const g = new THREE.InstancedBufferGeometry().copy(base),
    seed = new Float32Array(count * 4),
    colour = new Float32Array(count * 3),
    c = new THREE.Color();
  g.instanceCount = count;
  for (let i = 0; i < count; i++) {
    for (let k = 0; k < 4; k++) seed[i * 4 + k] = Math.random();
    c.set(colours[i % colours.length]).toArray(colour, i * 3);
  }
  g.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seed, 4));
  g.setAttribute('aColour', new THREE.InstancedBufferAttribute(colour, 3));
  const uniforms = {
    ...wind.uniforms,
    uTime: { value: 0 },
    uEye: { value: new THREE.Vector3() },
    uRoom: { value: new THREE.Vector3(...room) },
    uSize: { value: size },
  };
  const mesh = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      uniforms,
      side: THREE.DoubleSide,
      vertexShader: `
        attribute vec4 aSeed; attribute vec3 aColour; uniform float uTime,uSize; uniform vec3 uEye,uRoom;
        varying vec3 vColour; ${WIND_GLSL}
        void main(){
          float t=uTime*(.75+.5*aSeed.w)+aSeed.w*60.; vec3 p=aSeed.xyz*uRoom;
          p.xz+=uBreeze.xy*t*1.5+vec2(sin(t*1.3+aSeed.x*9.),cos(t*1.1+aSeed.z*9.))*.5; p.y-=t*.55;
          vec3 corner=uEye-uRoom*vec3(.5,0.,.5); corner.y=0.; p=corner+mod(p-corner,uRoom);
          p.xz+=uBreeze.xy*gustAt(p.xz)*.8; float a=t*2.6+aSeed.y*6.,b=t*1.9; vec3 q=position*uSize*(.7+.6*aSeed.x);
          q.yz=mat2(cos(a),sin(a),-sin(a),cos(a))*q.yz; q.xz=mat2(cos(b),sin(b),-sin(b),cos(b))*q.xz;
          vColour=aColour*(.62+.3*abs(sin(a))); gl_Position=projectionMatrix*viewMatrix*vec4(p+q,1.);
        }
      `,
      fragmentShader:
        'varying vec3 vColour;void main(){gl_FragColor=vec4(vColour,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}',
    }),
  );
  mesh.frustumCulled = false;
  return {
    mesh,
    update(camera, seconds) {
      uniforms.uTime.value = seconds;
      uniforms.uEye.value.setFromMatrixPosition(camera.matrixWorld);
    },
  };
}
