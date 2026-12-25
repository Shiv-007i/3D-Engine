// Draws a character of the pipeline the way anime is painted: two flat tones with a clean edge, a light rim, a dark line round everything.
//   fabric: WARDROBE of fabric.js shows threads, patterns, seams and metal; detail: how strongly, 0 to 1. warm: a glowing edge where light
//       turns to shadow
//   anime(gltf.scene, { sky, ground, line: 0.0032, ink, fabric, detail: 1, warm: 0.35 });      once, after loading
// The vertex colour holds the soft shade between the layers (red) and how thick the line is (alpha).
import * as THREE from 'three';
import { createFabric, FABRIC_GLSL } from './fabric.js';

export function anime(
  root,
  { sky = 0x8fa0c8, ground = 0x6b5a48, line = 0.0032, ink = 0x0d0b10, fabric = null, detail = 1, warm = 0.35 } = {},
) {
  const uniforms = {
    uSky: { value: new THREE.Color(sky) },
    uGround: { value: new THREE.Color(ground) },
    uLine: { value: line },
    uWarm: { value: warm },
  };
  const meshes = [];
  root.traverse((o) => {
    if (o.isMesh) meshes.push(o);
  });
  if (fabric) Object.assign(uniforms, createFabric(meshes, fabric, { strength: detail }));
  for (const mesh of meshes) {
    const toon = new THREE.MeshToonMaterial({ map: mesh.material.map, vertexColors: true });
    toon.map.anisotropy = 8;
    toon.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms);
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>\nuniform vec3 uSky,uGround;uniform float uWarm;${fabric ? FABRIC_GLSL : ''}`,
        )
        // where layers lie close together the shadow starts earlier
        .replace(
          '#include <gradientmap_pars_fragment>',
          `
            vec3 getGradientIrradiance(vec3 n,vec3 l){
              float lit=dot(n,l)-(1.-smoothstep(.15,.8,vColor.r))*.75+.02;
              // painters let the colour glow where light turns to shadow
              return vec3(smoothstep(-.025,.025,lit))+vec3(1.,.32,.12)*uWarm*smoothstep(-.16,-.02,
                  lit)*(1.-smoothstep(-.02,.02,lit));
            }
          `,
        )
        .replace(
          '#include <color_fragment>',
          `
            diffuseColor.rgb*=mix(.62,1.,smoothstep(.1,.75,vColor.r));
            ${fabric ? 'fabricAt(vMapUv,vColor.r);diffuseColor.rgb*=fabTone;diffuseColor.rgb+=max(0.,fabTone-1.)*.02;' : ''}
          `,
        )
        .replace(
          '#include <normal_fragment_maps>',
          fabric
            ? `#include <normal_fragment_maps>
          { vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition),r1=cross(dy,normal),r2=cross(normal,dx);float det=dot(dx,r1);
            normal=normalize(abs(det)*normal-sign(det)*(dFdx(fabHigh)*r1+dFdy(fabHigh)*r2)*.01*fabFade); }`
            : '#include <normal_fragment_maps>',
        )
        .replace(
          '#include <lights_fragment_maps>',
          `#include <lights_fragment_maps>
          vec3 upward=inverseTransformDirection(normal,viewMatrix);
          irradiance+=mix(uGround,uSky,smoothstep(-.5,.6,upward.y))*PI;`,
        )
        .replace(
          '#include <opaque_fragment>',
          `
            #if NUM_DIR_LIGHTS>0
            float edge=1.-abs(dot(normal,normalize(vViewPosition)));
            float toLight=smoothstep(-.1,.5,dot(normal,directionalLights[0].direction));
            outgoingLight+=smoothstep(.66,.74,
                edge)*toLight*vColor.r*directionalLights[0].color*(diffuseColor.rgb*.35+.018);
            ${
              fabric
                ? `
                  vec3 fv=normalize(vViewPosition),fh=normalize(fv+directionalLights[0].direction);
                  float fn=max(dot(normal,fh),0.),lit=smoothstep(0.,.1,dot(normal,
                      directionalLights[0].direction))*vColor.r;
                  // silk: a broad soft band; lacquer: a small hard one; metal: bright and dark bands like a mirror of the sky
                  outgoingLight+=diffuseColor.rgb*directionalLights[0].color*fabShine.x*smoothstep(.86,.97,
                      fn)*.16*lit;
                  outgoingLight+=directionalLights[0].color*fabShine.y*(smoothstep(.975,.982,fn)*.1+smoothstep(.93,
                      .96,fn)*.02)*lit;
                  vec3 fr=inverseTransformDirection(reflect(-fv,normal),viewMatrix);
                  float band=smoothstep(-.05,.05,fr.y)*.55+smoothstep(.35,.42,fr.y)*(1.-smoothstep(.62,.7,fr.y))*.9;
                  outgoingLight=mix(outgoingLight,
                      diffuseColor.rgb*(uSky*band*1.4+directionalLights[0].color*(.08+smoothstep(.93,.95,fn)*.55)),
                      fabShine.z);
                `
                : ''
            }
            #endif
            #include <opaque_fragment>
          `,
        );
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
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          float away=length((modelViewMatrix*vec4(0.,1.,0.,1.)).xyz);
          transformed+=normalize(normal)*color.a*uLine*clamp(away*.22,.35,3.);`,
        );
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
