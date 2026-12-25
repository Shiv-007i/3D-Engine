// Bottles and glasses with something in them: clear walls that bend what stands behind, a liquid with a level that sways when the bottle moves, a cap. For perfume, oil, cosmetics, drinks.
//   const b = createBottle({ form: 'square', liquid: '#ffb56b', level: 0.7, cap: '#1b1b1f' });  scene.add(b.object);  each picture: b.update(dt)
//   b.colour('#7fd0ff')  the liquid changes slowly;  b.level(0 to 1);  b.label(draw)      draw(c, w, h) on a canvas: printed on the front
// The liquid is not see-through itself: only then clear glass shows it (three.js draws solid things first and bends their picture)
// form   square, round, tall, drop. Every bottle is 1 high without its cap and stands on 0. Clear glass shows only what it can bend: give
//     the scene light boxes (createStudio, sharp 512) and something behind
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
const { exp, min, max } = Math,
  V2 = (l) => l.map(([a, b]) => new THREE.Vector2(a, b)),
  smooth = (l, n = 8) => new THREE.SplineCurve(V2(l)).getPoints(n * l.length),
  lathe = (l, n = 72) => new THREE.LatheGeometry(smooth(l), n);
const FORMS = {
  square: {
    out: () => new RoundedBoxGeometry(0.86, 1, 0.42, 8, 0.075).translate(0, 0.5, 0),
    in: () => new RoundedBoxGeometry(0.72, 0.84, 0.28, 6, 0.05).translate(0, 0.51, 0),
    neck: 0.15,
    face: 0.212,
    wide: 0.62,
  },
  round: {
    out: () =>
      lathe([
        [0, 0],
        [0.26, 0.0],
        [0.42, 0.1],
        [0.5, 0.36],
        [0.46, 0.66],
        [0.3, 0.9],
        [0.14, 0.98],
        [0, 1],
      ]),
    in: () =>
      lathe([
        [0, 0.09],
        [0.24, 0.1],
        [0.36, 0.18],
        [0.42, 0.38],
        [0.38, 0.62],
        [0.24, 0.83],
        [0.08, 0.9],
        [0, 0.91],
      ]),
    neck: 0.13,
    face: 0.5,
    wide: 0.5,
  },
  tall: {
    out: () => new THREE.CylinderGeometry(0.27, 0.27, 1, 72).translate(0, 0.5, 0),
    in: () => new THREE.CylinderGeometry(0.215, 0.215, 0.84, 60).translate(0, 0.51, 0),
    neck: 0.12,
    face: 0.272,
    wide: 0.36,
  },
  drop: {
    out: () =>
      lathe([
        [0, 0],
        [0.2, 0.0],
        [0.38, 0.12],
        [0.44, 0.32],
        [0.36, 0.56],
        [0.2, 0.8],
        [0.11, 0.95],
        [0, 1],
      ]),
    in: () =>
      lathe([
        [0, 0.08],
        [0.18, 0.09],
        [0.32, 0.18],
        [0.37, 0.33],
        [0.29, 0.54],
        [0.14, 0.77],
        [0.05, 0.86],
        [0, 0.87],
      ]),
    neck: 0.105,
    face: 0.44,
    wide: 0.42,
  },
};
export function createBottle({
  form = 'square',
  liquid = '#ffb56b',
  level = 0.72,
  cap = '#1b1b1f',
  metal = 0.2,
  tint = '#ffffff',
} = {}) {
  const f = FORMS[form];
  if (!f) throw new Error(`glass: form is ${Object.keys(FORMS).join(', ')}, not ${form}`);
  const object = new THREE.Group(),
    U = { uLevel: { value: level }, uTilt: { value: new THREE.Vector2() }, uT: { value: 0 } },
    goal = new THREE.Color(liquid),
    now = goal.clone();
  let want = level;
  const wall = new THREE.MeshPhysicalMaterial({
      color: tint,
      roughness: 0.02,
      transmission: 1,
      thickness: 0.35,
      ior: 1.46,
      clearcoat: 1,
      attenuationColor: tint,
      attenuationDistance: 3,
    }),
    juice = new THREE.MeshPhysicalMaterial({
      color: liquid,
      roughness: 0.08,
      side: THREE.DoubleSide,
      emissive: liquid,
      emissiveIntensity: 0.42,
      clearcoat: 1,
    });
  juice.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = `varying vec3 vIn;\n${s.vertexShader}`.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\nvIn=position;',
    );
    s.fragmentShader = `varying vec3 vIn;uniform float uLevel,uT;uniform vec2 uTilt;\n${s.fragmentShader}`
      .replace(
        '#include <clipping_planes_fragment>',
        '#include <clipping_planes_fragment>\nfloat top=.09+.82*uLevel+dot(vIn.xz,uTilt)+.004*sin(vIn.x*18.+uT*3.);if(vIn.y>top)discard;float line=(1.-smoothstep(0.,.03,top-vIn.y));',
      )
      .replace(
        '#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*line*.9;diffuseColor.rgb*=mix(.72,1.12,smoothstep(0.,1.,vIn.y));',
      );
  };
  const glass = new THREE.Mesh(f.out(), wall),
    inside = new THREE.Mesh(f.in(), juice),
    neck = new THREE.Mesh(
      new THREE.CylinderGeometry(f.neck * 0.72, f.neck * 0.78, 0.1, 40).translate(0, 1.04, 0),
      new THREE.MeshStandardMaterial({ color: '#d9dde2', metalness: 1, roughness: 0.22 }),
    ),
    lid = new THREE.Group(),
    capMat = new THREE.MeshPhysicalMaterial({ color: cap, metalness: metal, roughness: 0.28, clearcoat: 0.8 }),
    top =
      form === 'round' || form === 'drop'
        ? new THREE.Mesh(new THREE.SphereGeometry(f.neck * 1.75, 48, 32).translate(0, f.neck * 1.6, 0), capMat)
        : new THREE.Mesh(
            new RoundedBoxGeometry(
              form === 'square' ? 0.36 : 0.3,
              0.3,
              form === 'square' ? 0.3 : 0.3,
              6,
              0.045,
            ).translate(0, 0.15, 0),
            capMat,
          );
  lid.add(top);
  lid.position.y = 1.07;
  inside.renderOrder = 1;
  for (const m of [glass, neck, top]) m.castShadow = true;
  object.add(inside, glass, neck, lid);
  let last = null,
    swing = [0, 0],
    speed = [0, 0];
  const q = new THREE.Quaternion(),
    up = new THREE.Vector3(),
    at = new THREE.Vector3(),
    was = new THREE.Vector3();
  return {
    object,
    glass,
    lid,
    liquid: juice,
    cap: capMat,
    form,
    level(k) {
      want = k;
    },
    colour(c) {
      goal.set(c);
    },
    label(draw, { high = 0.4, y = 0.44, pixels = 512 } = {}) {
      const c = document.createElement('canvas'),
        w = f.wide;
      c.width = pixels;
      c.height = Math.round((pixels * high) / w);
      draw(c.getContext('2d'), c.width, c.height);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 8;
      const flat = form === 'square',
        g = flat
          ? new THREE.PlaneGeometry(w, high)
          : new THREE.CylinderGeometry(f.face + 0.004, f.face + 0.004, high, 40, 1, true, -w / f.face / 2, w / f.face),
        m = new THREE.Mesh(
          g,
          new THREE.MeshStandardMaterial({
            map: t,
            transparent: true,
            roughness: 0.5,
            polygonOffset: true,
            polygonOffsetFactor: -2,
          }),
        );
      m.position.set(0, y, flat ? f.face + 0.002 : 0);
      m.renderOrder = 4;
      object.add(m);
      return m;
    },
    // the surface stays level: it leans against the bottle and rocks on when the bottle stops
    update(dt) {
      U.uT.value += dt;
      U.uLevel.value += (want - U.uLevel.value) * (1 - exp(-dt * 2.5));
      now.lerp(goal, 1 - exp(-dt * 3));
      juice.color.copy(now);
      juice.emissive.copy(now);
      object.getWorldQuaternion(q).invert();
      up.set(0, 1, 0).applyQuaternion(q);
      object.getWorldPosition(at);
      if (!last) {
        was.copy(at);
        last = 1;
      }
      const push = dt ? [(at.x - was.x) / dt, (at.z - was.z) / dt] : [0, 0];
      was.copy(at);
      const rest = [-up.x / max(0.3, up.y), -up.z / max(0.3, up.y)];
      for (const i of [0, 1]) {
        speed[i] += ((rest[i] - swing[i]) * 60 - speed[i] * 3.2 + push[i] * -1.2) * min(dt, 0.03);
        swing[i] = min(0.8, max(-0.8, swing[i] + speed[i] * min(dt, 0.03)));
      }
      U.uTilt.value.set(swing[0], swing[1]);
    },
  };
}
export const forms = Object.keys(FORMS);
