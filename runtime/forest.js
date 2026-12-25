// Draws many trees cheaply in Three.js.
//   near    all leaves; with distance leaves drop out one by one and those that stay grow, so the crown keeps its fullness
//   middle  the same leaves, but only the first part of the list is sent, with the simple trunk
//   far     one card with a picture of the tree from the two nearest of sixteen sides
// Usage: const kind = await loadTree(loader, '/sakura_pink/sakura_pink');
//        const forest = createForest(kind, places, { sky, ground }); scene.add(forest.group); each frame: forest.update(camera, seconds);
import * as THREE from 'three';
import { WIND_GLSL, wind } from './wind.js';

const MIDDLE = 0.4; // part of the leaves that the middle version has
const NOISE = 'float grain(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}';

export async function loadTree(loader, base) {
  const [near, far] = await Promise.all([loader.loadAsync(`${base}.glb`), loader.loadAsync(`${base}.far.glb`)]);
  const part = (name) => near.scene.getObjectByName(name);
  return {
    trunk: part('trunk'),
    simple: part('trunk_simple'),
    leaves: part('leaves'),
    far: far.scene.getObjectByName('far'),
    solid: near.asset.extras?.solid ?? [],
  };
}

// places: [{ x, y, z, turn, size }]
export function createForest(
  kind,
  places,
  { sky = 0x8fa0c8, ground = 0x6b5a48, full = 14, middle = 30, far = 62, blend = 7, sway = 1 } = {},
) {
  const uniforms = {
    uEye: { value: new THREE.Vector3(1e9, 0, 0) },
    uTime: { value: 0 },
    uWind: { value: sway },
    ...wind.uniforms,
    uSky: { value: new THREE.Color(sky) },
    uGround: { value: new THREE.Color(ground) },
    uFull: { value: full },
    uMiddle: { value: middle },
    uFar: { value: far },
    uBlend: { value: blend },
  };
  const DECLARE = `uniform vec3 uEye;uniform float uTime,uWind,uFull,uMiddle,uFar,uBlend;varying float vLeave;`;
  const PLACE = `
    vec3 foot=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;
    float away=distance(foot,uEye);
    vLeave=clamp((away-uFar+uBlend)/uBlend,0.,1.);`;
  const SWAY = `
    float gust=gustAt(foot.xz);
    vec2 pushed=uBreeze.xy*(gust*.9+.16*sin(uTime*1.6+foot.x)*(.4+gust))*uWind*transformed.y*transformed.y*.0052;
    // the wind blows across the world, not across the tree
    transformed.xz+=vec2(dot(pushed,instanceMatrix[0].xz),dot(pushed,instanceMatrix[2].xz))/dot(instanceMatrix[0].xz,
        instanceMatrix[0].xz);
  `;
  const THIN = `
    float keep=away<uMiddle?mix(1.,${MIDDLE.toFixed(2)},smoothstep(uFull,uMiddle,away)):mix(${MIDDLE.toFixed(2)},.2,
        smoothstep(uMiddle,uFar,away));
    float stay=clamp((keep*1.06-_card.w)/.06,0.,1.);
    float flutter=sin(uTime*3.1+_card.w*91.+_card.x*2.)*(.02+.05*gustAt(foot.xz))*uWind;
    transformed=_card.xyz+(position-_card.xyz)*stay/sqrt(keep)+normal*flutter;
  `;
  const LEAVE = `if(grain(gl_FragCoord.xy)<vLeave)discard;`;
  // soft light from the sky above and the ground below; the crown's own shade is in the vertex colours
  const SOFT = `
    vec3 upward=inverseTransformDirection(normal,viewMatrix);
    irradiance+=mix(uGround,uSky,upward.y*.5+.5)*PI;`;
  // leaves let light through, so their undersides are never as dark as the ground
  const SOFT_LEAF = SOFT.replace('upward.y*.5+.5', 'upward.y*.3+.7');
  const THROUGH = `
    #if NUM_DIR_LIGHTS>0
      float behind=pow(max(dot(-geometryViewDir,directionalLights[0].direction),0.),4.);
      reflectedLight.directDiffuse+=diffuseColor.rgb*directionalLights[0].color*(behind*.35+.09);
    #endif`;

  const dress = (original, leaf, depthOnly) => {
    const m = original.clone();
    m.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `#include <common>\n${DECLARE}${WIND_GLSL}${leaf ? 'attribute vec4 _card;' : ''}`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>${PLACE}${leaf ? THIN : ''}${SWAY}`);
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>\n${DECLARE}uniform vec3 uSky,uGround;${NOISE}`)
        .replace(
          '#include <clipping_planes_fragment>',
          `#include <clipping_planes_fragment>\n${depthOnly ? '' : LEAVE}`,
        )
        .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>${leaf ? SOFT_LEAF : SOFT}`);
      if (leaf)
        shader.fragmentShader = shader.fragmentShader
          .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal);')
          .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>${THROUGH}`)
          // small mip levels lose cover, and crowns would thin out from afar
          .replace(
            '#include <alphatest_fragment>',
            `
              vec2 texels=vMapUv*512.;
              float level=max(0.,.5*log2(max(dot(dFdx(texels),dFdx(texels)),dot(dFdy(texels),dFdy(texels)))));
              diffuseColor.a*=1.+level*.22;
              ${depthOnly ? '' : '// a card seen from its edge is only a streak\n          vec3 flatly=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));\n          diffuseColor.a*=smoothstep(.12,.42,abs(dot(flatly,normalize(vViewPosition))));'}
              #include <alphatest_fragment>
            `,
          );
    };
    m.customProgramCacheKey = () => `tree-${leaf}-${depthOnly}`;
    return m;
  };

  const group = new THREE.Group(),
    count = places.length;
  const many = (geometry, material, shadow) => {
    const mesh = new THREE.InstancedMesh(geometry, material, count);
    mesh.frustumCulled = false;
    mesh.castShadow = shadow;
    group.add(mesh);
    return mesh;
  };
  const wood = dress(kind.trunk.material, false),
    green = dress(kind.leaves.material, true);
  const shade = (leaf) =>
    dress(
      new THREE.MeshDepthMaterial({
        depthPacking: THREE.RGBADepthPacking,
        side: THREE.DoubleSide,
        ...(leaf && { map: kind.leaves.material.map, alphaTest: 0.45 }),
      }),
      leaf,
      true,
    );
  const part = kind.leaves.geometry.clone();
  part.setDrawRange(0, Math.ceil((kind.leaves.geometry.index.count / 6) * Math.min(1, MIDDLE * 1.06)) * 6);
  const stages = [
    [many(kind.trunk.geometry, wood, true), many(kind.leaves.geometry, green, true)],
    [many(kind.simple.geometry, wood, true), many(part, green, true)],
    [many(kind.far.geometry, farMaterial(kind.far, uniforms, DECLARE, PLACE, SOFT_LEAF, THROUGH), false)],
  ];
  for (const [trunk, leaves] of stages.slice(0, 2)) {
    trunk.receiveShadow = true;
    trunk.customDepthMaterial = shade(false);
    leaves.customDepthMaterial = shade(true);
  }

  const matrices = places.map((p) =>
    new THREE.Matrix4().compose(
      new THREE.Vector3(p.x, p.y ?? 0, p.z),
      new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), p.turn ?? 0),
      new THREE.Vector3().setScalar(p.size ?? 1),
    ),
  );
  kind.far.geometry.computeBoundingBox();
  const tall = kind.far.geometry.boundingBox.max.y,
    reach = Math.max(tall, kind.far.geometry.boundingBox.max.x);
  const balls = places.map(
    (p) =>
      new THREE.Sphere(new THREE.Vector3(p.x, (p.y ?? 0) + (tall / 2) * (p.size ?? 1), p.z), reach * (p.size ?? 1)),
  );
  const frustum = new THREE.Frustum(),
    look = new THREE.Matrix4(),
    last = new THREE.Matrix4().makeScale(0, 0, 0),
    numbers = [0, 0, 0];

  return {
    group,
    uniforms,
    numbers,
    update(camera, seconds) {
      uniforms.uTime.value = seconds;
      camera.updateMatrixWorld();
      look.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      if (look.equals(last)) return;
      last.copy(look);
      frustum.setFromProjectionMatrix(look);
      uniforms.uEye.value.setFromMatrixPosition(camera.matrixWorld);
      numbers.fill(0);
      const put = (stage, i) => {
        for (const mesh of stages[stage]) mesh.setMatrixAt(numbers[stage], matrices[i]);
        numbers[stage]++;
      };
      for (let i = 0; i < count; i++) {
        const away = Math.hypot(
          places[i].x - uniforms.uEye.value.x,
          (places[i].y ?? 0) - uniforms.uEye.value.y,
          places[i].z - uniforms.uEye.value.z,
        );
        // a tree just outside the picture may still throw its shadow into it
        if (!frustum.intersectsSphere(balls[i]) && away > full * 2) continue;
        if (away < far) put(away < middle ? 0 : 1, i);
        if (away > far - blend) put(2, i);
      }
      stages.forEach((meshes, s) =>
        meshes.forEach((mesh) => {
          mesh.count = numbers[s];
          mesh.visible = numbers[s] > 0;
          mesh.instanceMatrix.needsUpdate = true;
        }),
      );
    },
  };
}

function farMaterial({ material, userData, geometry }, uniforms, DECLARE, PLACE, SOFT, THROUGH) {
  const { views, columns } = { ...userData, ...geometry.userData },
    rows = views / columns;
  const m = new THREE.MeshStandardMaterial({ map: material.map, roughness: 1, alphaTest: 0.5 }),
    facing = material.emissiveMap;
  facing.colorSpace = THREE.NoColorSpace;
  facing.needsUpdate = true;
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms, { uFacing: { value: facing } });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${DECLARE}varying vec2 vCard,vTurn;varying float vSide;`)
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>${PLACE}
        vec2 see=normalize(uEye.xz-foot.xz);
        vTurn=normalize(instanceMatrix[2].xz);
        float own=atan(see.x,see.y)-atan(vTurn.x,vTurn.y);
        vSide=fract(own/6.2831853+1.)*${views}.;
        vCard=uv;
        // the card faces the eye; instanceMatrix turns it again, so that turn is taken out first
        vec2 right=vec2(see.y,-see.x)*position.x;
        transformed=vec3(right.x*vTurn.y-right.y*vTurn.x,position.y,right.x*vTurn.x+right.y*vTurn.y);`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `
          #include <common>\n${DECLARE}uniform vec3 uSky,uGround;uniform sampler2D uFacing;varying vec2 vCard,vTurn;varying float vSide;vec2 sheet;${NOISE}
        `,
      )
      .replace(
        '#include <map_fragment>',
        `
        float dots=grain(gl_FragCoord.xy+17.);
        if(grain(gl_FragCoord.xy)>=vLeave)discard;
        float side=mod(floor(vSide)+step(dots,smoothstep(.3,.7,fract(vSide))),${views}.);
        sheet=(vec2(mod(side,${columns}.),floor(side/${columns}.))+clamp(vCard,.004,.996))/vec2(${columns}.,${rows}.);
        vec4 texel=textureGrad(map,sheet,dFdx(vCard)/vec2(${columns}.,${rows}.),dFdy(vCard)/vec2(${columns}.,${rows}.));
        diffuseColor*=vec4(texel.rgb,texel.a*1.25);`,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `
          vec3 faces=textureGrad(uFacing,sheet,dFdx(vCard)/vec2(${columns}.,${rows}.),dFdy(vCard)/vec2(${columns}.,
              ${rows}.)).xyz*2.-1.;
          faces=vec3(faces.x*vTurn.y+faces.z*vTurn.x,faces.y,faces.z*vTurn.y-faces.x*vTurn.x);
          normal=normalize((viewMatrix*vec4(faces,0.)).xyz);
        `,
      )
      .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>${SOFT}`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>${THROUGH}`);
  };
  return m;
}
