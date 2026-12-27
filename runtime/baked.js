// Light that was baked into a picture, and reflections beside it, without counting the soft light twice.
//   baked(material, { map: lightPicture, scale: 14.2 });      a MeshStandardMaterial; its model needs a second set of UVs
//   material.envMap = roomSeen(renderer, scene, [4.5, 1.4, -3]);      what shiny things mirror: the room itself, seen from its middle
// scale    what full white in the picture stands for; our bakes write it into their report
// three.js adds the soft light of the surroundings to every material. A baked picture holds that light already: with both, everything is
//     too bright and flat. Here the surroundings only mirror, and only as much as there is light at that place: no shine in a dark corner
// also(material, name, change) hangs one more change on a material's shader; several get on with each other
import * as THREE from 'three';

export function also(material, name, change) {
  const before = material.onBeforeCompile,
    key = material.customProgramCacheKey();
  material.onBeforeCompile = (shader, renderer) => {
    before.call(material, shader, renderer);
    change(shader);
  };
  material.customProgramCacheKey = () => `${key}|${name}`;
  material.needsUpdate = true;
  return material;
}

const TWICE = /irradiance \+= getIBLIrradiance\([^;]*;/;
export function baked(material, { map, scale = 1 }) {
  map.flipY = false;
  map.channel = 1;
  material.lightMap = map;
  material.lightMapIntensity = scale;
  return also(material, 'baked', (shader) => {
    const maps = THREE.ShaderChunk.lights_fragment_maps;
    if (!TWICE.test(maps)) throw new Error('baked: three.js has changed, soft light would count twice');
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <lights_fragment_maps>',
      `${maps.replace(TWICE, '')}
      #ifdef USE_LIGHTMAP
        radiance*=clamp(dot(lightMapIrradiance,vec3(.3,.5,.2))*.55,0.,1.);
      #endif`,
    );
  });
}

export function roomSeen(renderer, scene, [x, y, z], { size = 256, far = 400 } = {}) {
  const cube = new THREE.WebGLCubeRenderTarget(size, {
      type: THREE.HalfFloatType,
      generateMipmaps: true,
      minFilter: THREE.LinearMipmapLinearFilter,
    }),
    eye = new THREE.CubeCamera(0.1, far, cube),
    maker = new THREE.PMREMGenerator(renderer);
  eye.position.set(x, y, z);
  eye.updateMatrixWorld();
  eye.update(renderer, scene);
  const { texture } = maker.fromCubemap(cube.texture);
  cube.dispose();
  maker.dispose();
  return texture;
}
