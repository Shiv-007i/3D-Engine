// Draws a character of the pipeline the way anime is painted: two flat tones with a clean edge, a light rim, a dark line round everything.
// The vertex colour holds the soft shade between the layers (rgb) and how thick the line is (alpha).
import * as THREE from 'three';

export function anime(root, { sky = 0x8fa0c8, ground = 0x6b5a48, line = 0.0032, ink = 0x0d0b10 } = {}) {
  const uniforms = { uSky: { value: new THREE.Color(sky) }, uGround: { value: new THREE.Color(ground) }, uLine: { value: line } };
  const meshes = [];
  root.traverse((o) => { if (o.isMesh) meshes.push(o); });
  for (const mesh of meshes) {
    const toon = new THREE.MeshToonMaterial({ map: mesh.material.map, vertexColors: true });
    toon.map.anisotropy = 8;
    toon.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms);
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform vec3 uSky,uGround;')
        // where layers lie close together the shadow starts earlier
        .replace('#include <gradientmap_pars_fragment>', `
          vec3 getGradientIrradiance(vec3 n,vec3 l){
            float lit=dot(n,l)-(1.-smoothstep(.15,.8,vColor.r))*.75+.02;
            return vec3(smoothstep(-.025,.025,lit));
          }`)
        .replace('#include <color_fragment>', 'diffuseColor.rgb*=mix(.62,1.,smoothstep(.1,.75,vColor.r));')
        .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
          vec3 upward=inverseTransformDirection(normal,viewMatrix);
          irradiance+=mix(uGround,uSky,smoothstep(-.5,.6,upward.y))*PI;`)
        .replace('#include <opaque_fragment>', `
          #if NUM_DIR_LIGHTS>0
            float edge=1.-abs(dot(normal,normalize(vViewPosition)));
            float toLight=smoothstep(-.1,.5,dot(normal,directionalLights[0].direction));
            outgoingLight+=smoothstep(.66,.74,edge)*toLight*vColor.r*directionalLights[0].color*(diffuseColor.rgb*.35+.018);
          #endif
          #include <opaque_fragment>`);
    };
    mesh.material = toon;
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false;

    const dark = new THREE.MeshBasicMaterial({ color: ink, side: THREE.BackSide, vertexColors: true });
    dark.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float uLine;')
        // the line keeps about the same width on the screen, near or far
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          float away=length((modelViewMatrix*vec4(0.,1.,0.,1.)).xyz);
          transformed+=normalize(normal)*color.a*uLine*clamp(away*.22,.35,3.);`);
      shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', '');
    };
    const shell = mesh.isSkinnedMesh ? new THREE.SkinnedMesh(mesh.geometry, dark) : new THREE.Mesh(mesh.geometry, dark);
    if (mesh.isSkinnedMesh) shell.bind(mesh.skeleton, mesh.bindMatrix);
    shell.frustumCulled = false;
    shell.name = 'line';
    mesh.add(shell);
  }
  return uniforms;
}
