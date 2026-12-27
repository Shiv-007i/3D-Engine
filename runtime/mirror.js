// A floor that shines: waxed wood, wet stone, marble. It mirrors the true room, soft where the floor is rough, and more the flatter one looks.
//   const mirror = createMirror(renderer, scene, camera, floorMesh, { hide: [dust] });
//   every picture, before the scene is drawn:  mirror.update();
// floorMesh    lies flat, with a MeshStandardMaterial; its roughness (0.2 wet, 0.5 waxed) and normalMap decide how clear the mirror is
// height   where the floor lies (y = 0);  strength (1.15);  hide: things that need not be in the mirror
// mirror.size(width, height)   of the mirrored picture: half of the screen is plenty;  mirror.on = false saves the second drawing
import * as THREE from 'three';
import { also } from './baked.js';

export function createMirror(renderer, scene, camera, floorMesh, { height = 0, strength = 1.15, hide = [] } = {}) {
  const target = new THREE.WebGLRenderTarget(4, 4, {
      type: THREE.HalfFloatType,
      generateMipmaps: true,
      minFilter: THREE.LinearMipmapLinearFilter,
    }),
    uniforms = {
      uMirror: { value: target.texture },
      uMirrorM: { value: new THREE.Matrix4() },
      uMirrorOn: { value: 0 },
      uMirrorHow: { value: strength },
    };
  also(floorMesh.material, 'mirror', (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vMirrorW;')
      .replace(
        '#include <project_vertex>',
        '#include <project_vertex>\nvMirrorW=(modelMatrix*vec4(transformed,1.)).xyz;',
      );
    // right before the reflections are used, whatever other changes the material has
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec3 vMirrorW;uniform sampler2D uMirror;uniform mat4 uMirrorM;uniform float uMirrorOn,uMirrorHow;',
      )
      .replace(
        '#include <lights_fragment_end>',
        `if(uMirrorOn>.5){
          vec4 mq=uMirrorM*vec4(vMirrorW,1.);vec2 mu=mq.xy/mq.w+(normal.xz-(viewMatrix*vec4(0.,1.,0.,0.)).xz)*.035;
          float rr=material.roughness,n=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2831853;vec3 a=vec3(0.);
          for(float i=0.;i<12.;i++){float g=sqrt((i+.5)/12.),t=i*2.39996+n;
            a+=min(textureLod(uMirror,mu+vec2(cos(t)*.35,sin(t))*g*rr*.075,rr*3.2).rgb,vec3(14.));}
          radiance=a/12.*uMirrorHow;}
        #include <lights_fragment_end>`,
      );
  });
  const under = new THREE.PerspectiveCamera(),
    clip = new THREE.Vector4(),
    q = new THREE.Vector4(),
    plane = new THREE.Plane(),
    up = new THREE.Vector3(),
    look = new THREE.Vector3(),
    p = new THREE.Vector3(),
    half = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1),
    away = [floorMesh, ...hide];
  const mirror = {
    on: true,
    uniforms,
    size: (w, h) => target.setSize(Math.max(1, Math.round(w)), Math.max(1, Math.round(h))),
    update() {
      uniforms.uMirrorOn.value = 0;
      camera.updateMatrixWorld();
      camera.getWorldPosition(p);
      // from below there is no mirror
      if (!mirror.on || p.y <= height) return;
      camera.getWorldDirection(look);
      up.set(0, 1, 0).applyQuaternion(camera.quaternion);
      under.position.set(p.x, 2 * height - p.y, p.z);
      under.up.set(up.x, -up.y, up.z);
      under.lookAt(p.x + look.x, 2 * height - p.y - look.y, p.z + look.z);
      under.projectionMatrix.copy(camera.projectionMatrix);
      under.updateMatrixWorld();
      uniforms.uMirrorM.value.copy(half).multiply(under.projectionMatrix).multiply(under.matrixWorldInverse);
      // nothing below the floor may get into the picture: its near plane is laid into the floor
      plane.set(up.set(0, 1, 0), -height).applyMatrix4(under.matrixWorldInverse);
      clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
      const e = under.projectionMatrix.elements;
      q.set((Math.sign(clip.x) + e[8]) / e[0], (Math.sign(clip.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]);
      clip.multiplyScalar(2 / clip.dot(q));
      e[2] = clip.x;
      e[6] = clip.y;
      e[10] = clip.z + 1;
      e[14] = clip.w;
      under.projectionMatrixInverse.copy(under.projectionMatrix).invert();
      const seen = away.map((o) => o.visible),
        before = renderer.getRenderTarget();
      for (const o of away) o.visible = false;
      renderer.setRenderTarget(target);
      renderer.clear();
      renderer.render(scene, under);
      renderer.setRenderTarget(before);
      away.forEach((o, i) => (o.visible = seen[i]));
      uniforms.uMirrorOn.value = 1;
    },
    dispose: () => target.dispose(),
  };
  const s = renderer.getDrawingBufferSize(new THREE.Vector2());
  mirror.size(s.x / 2, s.y / 2);
  return mirror;
}
