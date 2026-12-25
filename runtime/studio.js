// A photo studio for one thing on a page: soft boxes that real materials mirror, a key light, a rim light, and a shadow where it stands.
// Nothing is downloaded: the surroundings are built from a few glowing boxes and blurred once, some milliseconds at the start.
//   const studio = createStudio(renderer, scene, { mood: 'soft', size: 2 });      size: metres, how large the thing is
//   studio.key, studio.rim: the lights; studio.ground(0.4): how dark the shadow on the floor is; studio.follow(x, z)
// more: own glowing boxes for mirrors and metal, [[[x, y, z], width, height, brightness, colour], ...]. The side of a metal thing that
//     looks at us shows what stands behind us: nothing there, and it is black
// mood: soft (glass, bottles, faces), hard (metal, machines), dusk (warm from one side, blue from the other), jewel (watches, rings,
//     chrome; with sharp: 512 for clear mirrors), night (a small light in the dark)
import * as THREE from 'three';

// each box: place, width and height, brightness, colour. Dark gaps between them give form; light from everywhere looks like plastic
const MOODS = {
  soft: {
    room: 0x30343c,
    key: [3, 0xfff4e6, [-2.4, 3.4, 2.6]],
    rim: [1.6, 0xdfe9ff, [2.2, 2.4, -2.8]],
    boxes: [
      [[-4, 3, 3], 3, 4, 9, 0xfff6ea],
      [[4.5, 2, 1], 1.2, 4, 6, 0xeaf1ff],
      [[0, 5, -1], 5, 2, 5, 0xffffff],
      [[1, 1.5, -5], 1, 3, 4, 0xffffff],
    ],
  },
  hard: {
    room: 0x0c0d10,
    key: [4, 0xffffff, [-3, 4, 1.5]],
    rim: [3.2, 0xbfd4ff, [2.8, 2, -2.4]],
    boxes: [
      [[-5, 2, 1], 0.6, 5, 26, 0xffffff],
      [[5, 2, -1], 0.5, 5, 20, 0xcfe0ff],
      [[0, 6, 0], 6, 0.5, 14, 0xffffff],
    ],
  },
  dusk: {
    room: 0x2a2234,
    key: [3.6, 0xffb478, [-3.2, 2.2, 2.4]],
    rim: [2.4, 0x7f97ff, [2.8, 2.8, -2.4]],
    boxes: [
      [[-5, 1.5, 2], 4, 2, 11, 0xff9a55],
      [[5, 3, -2], 3, 4, 4, 0x6d86ff],
      [[0, 6, 0], 5, 2, 1.6, 0xc9b4ff],
    ],
  },
  // for polished metal and jewels: long bright windows with dark walls between them, so that every edge gets a line of light
  jewel: {
    room: 0x1b1f25,
    key: [1.9, 0xfff3e2, [-2.2, 3.4, 3.2]],
    rim: [0.8, 0xcfdcff, [2.8, 1.6, -2.2]],
    boxes: [
      [[-3.4, 3.2, 3.4], 2.2, 5, 7, 0xfff5e8],
      [[3.8, 2.2, 3.2], 0.8, 5.5, 8, 0xf0f3fb],
      [[0.4, 5.6, 1.6], 5, 1.3, 9, 0xffffff],
      [[0.6, 1.2, 6], 3.2, 1.2, 2.6, 0xfff8f0],
      [[-5, 0.6, -1.5], 1.2, 4, 4, 0xffd9b0],
      [[4.6, 1, -3], 1.4, 4, 5, 0xd8e0f0],
      [[0, -3.6, 2.5], 4, 1, 2.2, 0x9fb4d8],
    ],
  },
  night: {
    room: 0x05060a,
    key: [2.6, 0xffd9a8, [-1.6, 3.6, 1.8]],
    rim: [2.2, 0x5a78ff, [2.4, 1.8, -2.6]],
    boxes: [
      [[-2, 4, 2], 0.9, 0.9, 30, 0xffcf96],
      [[5, 1.5, -3], 0.8, 4, 6, 0x4a68ff],
    ],
  },
};

export function createStudio(
  renderer,
  scene,
  { mood = 'soft', size = 2, shadow = 0.35, map = 1024, sharp = 256, more = [] } = {},
) {
  const m = MOODS[mood];
  if (!m) throw new Error(`studio: mood is ${Object.keys(MOODS).join(', ')}, not ${mood}`);
  const room = new THREE.Scene(),
    box = new THREE.PlaneGeometry(1, 1);
  room.background = new THREE.Color(m.room);
  for (const [at, w, h, power, colour] of [...m.boxes, ...more]) {
    const b = new THREE.Mesh(
      box,
      new THREE.MeshBasicMaterial({ color: new THREE.Color(colour).multiplyScalar(power), side: THREE.DoubleSide }),
    );
    b.position.set(...at);
    b.scale.set(w, h, 1);
    b.lookAt(0, 1, 0);
    room.add(b);
  }
  const maker = new THREE.PMREMGenerator(renderer),
    target = maker.fromScene(room, sharp > 256 ? 0.012 : 0.03, 0.1, 100, { size: sharp });
  maker.dispose();
  scene.environment = target.texture;
  const lamp = ([power, colour, at]) => {
      const l = new THREE.DirectionalLight(colour, power);
      l.position.set(...at).multiplyScalar(size);
      scene.add(l, l.target);
      return l;
    },
    key = lamp(m.key),
    rim = lamp(m.rim),
    half = size * 0.75;
  key.castShadow = true;
  key.shadow.mapSize.set(map, map);
  key.shadow.radius = 4;
  key.shadow.normalBias = 0.012 * size;
  Object.assign(key.shadow.camera, {
    left: -half,
    right: half,
    top: half * 1.4,
    bottom: -half,
    near: 0.1,
    far: size * 8,
  });
  // the shadow of the light, and a soft dark spot right under the thing: without it everything seems to float
  const floor = new THREE.Mesh(
      new THREE.CircleGeometry(size * 1.6, 64).rotateX(-Math.PI / 2),
      new THREE.ShadowMaterial({ depthWrite: false, opacity: shadow, transparent: true }),
    ),
    spot = new THREE.Mesh(
      new THREE.PlaneGeometry(size * 0.9, size * 0.9).rotateX(-Math.PI / 2),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { uDark: { value: shadow } },
        vertexShader:
          'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: `
            uniform float uDark; varying vec2 vUv;
            void main(){ float d=length(vUv-.5)*2.; gl_FragColor=vec4(0.,0.,0.,pow(max(0.,1.-d),2.2)*uDark); }
          `,
      }),
    );
  floor.receiveShadow = true;
  floor.position.y = 0.001;
  spot.position.y = 0.002;
  floor.renderOrder = -2;
  spot.renderOrder = -1;
  scene.add(floor, spot);
  return {
    key,
    rim,
    floor,
    spot,
    ground(dark) {
      floor.material.opacity = dark;
      spot.material.uniforms.uDark.value = dark;
    },
    follow(x, z) {
      for (const o of [floor, spot, key.target, rim.target]) {
        o.position.x = x;
        o.position.z = z;
      }
      key.position.set(m.key[2][0] * size + x, m.key[2][1] * size, m.key[2][2] * size + z);
      rim.position.set(m.rim[2][0] * size + x, m.rim[2][1] * size, m.rim[2][2] * size + z);
    },
    dispose() {
      target.dispose();
      scene.remove(key, rim, key.target, rim.target, floor, spot);
    },
  };
}
