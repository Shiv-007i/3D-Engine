// A car that is fun to drive, seen from above or behind: it grips, slides when asked to, bumps into things and leaves marks. Metres and seconds; no physics library.
//   const car = createDrive({ x: 0, z: 0, turn: 0, solids: town.solids });
//       each picture: car.update(seconds, { steer: -1 to 1, gas: -1 to 1, slide: true or false }, others)
//   car.x, car.z, car.turn (0 looks to +z), car.speed (forward, m/s), car.slip (sideways, m/s), car.steer; car.hit   how hard it bumped in
//       this picture, 0 if not
//   steerTo(car, x, z)     { steer, gas } towards a place: for fingers on a screen, for other drivers, for tests
//   const marks = createMarks({ most: 700 });  scene.add(marks.object);  marks.add(x, z, turn, dark 0 to 1)
//       black lines of tyres, the oldest go first
// solids  { x, z, hx, hz } boxes along the axes (half sizes) or { x, z, r } round ones; thin ones (r under 0.4: lamps, trunks) brake the
//     car but give way, or it would hang between a tree and a wall. others: things that move, { x, z, r }
import * as THREE from 'three';

const { sin, cos, PI, min, max, abs, exp, hypot, atan2 } = Math,
  clamp = (v, a, b) => min(b, max(a, v));
export function steerTo(car, x, z, eager = 2.2) {
  let d = (atan2(x - car.x, z - car.z) - car.turn) % (2 * PI);
  if (d > PI) d -= 2 * PI;
  if (d < -PI) d += 2 * PI;
  return { steer: clamp(-d * eager, -1, 1), gas: abs(d) > 2.3 ? 0.45 : 1 - 0.45 * min(1, abs(d)), off: d };
}

export function createDrive({
  x = 0,
  z = 0,
  turn = 0,
  solids = [],
  top = 17,
  pull = 15,
  brake = 26,
  grip = 8.5,
  loose = 2.4,
  nimble = 2.7,
  long = 1.25,
  wide = 0.95,
} = {}) {
  const car = {
    x,
    z,
    turn,
    vx: 0,
    vz: 0,
    speed: 0,
    slip: 0,
    steer: 0,
    hit: 0,
    solids,
    place(a, b, t = 0) {
      Object.assign(car, { x: a, z: b, turn: t, vx: 0, vz: 0, speed: 0, slip: 0, steer: 0, hit: 0 });
    },
    update,
  };
  // the car is three circles, front, back and middle (with two, a thin post gets stuck between them); what they touch pushes them out and
  //     turns the car
  let brush = false;
  function touch(o, dt) {
    for (const end of [long, -long, 0]) {
      const fx = sin(car.turn),
        fz = cos(car.turn),
        px = car.x + fx * end,
        pz = car.z + fz * end;
      let nx = 0,
        nz = 0,
        deep = 0;
      if (o.r !== undefined) {
        const dx = px - o.x,
          dz = pz - o.z,
          d = hypot(dx, dz),
          need = o.r + wide;
        if (d >= need) continue;
        nx = d > 1e-6 ? dx / d : 1;
        nz = d > 1e-6 ? dz / d : 0;
        deep = need - d;
      } else {
        const dx = px - o.x,
          dz = pz - o.z,
          cx = clamp(dx, -o.hx, o.hx),
          cz = clamp(dz, -o.hz, o.hz),
          ex = dx - cx,
          ez = dz - cz,
          d = hypot(ex, ez);
        if (d >= wide) continue;
        if (d > 1e-6) {
          nx = ex / d;
          nz = ez / d;
          deep = wide - d;
        } else {
          const sx = o.hx - abs(dx),
            sz = o.hz - abs(dz);
          if (sx < sz) {
            nx = Math.sign(dx) || 1;
            deep = sx + wide;
          } else {
            nz = Math.sign(dz) || 1;
            deep = sz + wide;
          }
        }
      }
      if (o.r < 0.4) {
        brush = true;
        continue;
      }
      car.x += nx * deep;
      car.z += nz * deep;
      const into = (car.vx - (o.vx ?? 0)) * nx + (car.vz - (o.vz ?? 0)) * nz;
      if (into < 0) {
        car.vx -= nx * into * 1.35;
        car.vz -= nz * into * 1.35;
        car.hit = max(car.hit, -into);
        car.turn +=
          clamp((fz * nx - fx * nz) * Math.sign(end) * min(1, -into * 0.16), -0.5, 0.5) * 0.3 * min(1, dt * 60);
      }
    }
  }
  function update(dt, { steer = 0, gas = 0, slide = false } = {}, others = []) {
    car.hit = 0;
    const steps = max(1, Math.ceil(dt / 0.012)),
      h = dt / steps;
    for (let n = 0; n < steps; n++) {
      car.steer += (clamp(steer, -1, 1) - car.steer) * (1 - exp(-h * 11));
      let fx = sin(car.turn),
        fz = cos(car.turn),
        f = car.vx * fx + car.vz * fz,
        s = car.vx * fz - car.vz * fx;
      const pace = clamp(abs(f) / 4.5, 0, 1);
      car.turn -= ((car.steer * nimble * pace * (f < 0 ? -1 : 1) * (slide ? 1.12 : 1)) / (1 + abs(f) * 0.022)) * h;
      fx = sin(car.turn);
      fz = cos(car.turn);
      f = car.vx * fx + car.vz * fz;
      s = car.vx * fz - car.vz * fx;
      const g = clamp(gas, -1, 1);
      if (g > 0) f += (f < 0 ? brake : pull * (1 - max(0, f) / top)) * g * h;
      else if (g < 0) f = f > 0.3 ? max(0, f + brake * g * h) : f + pull * 0.6 * g * (1 + min(0, f) / (top * 0.38)) * h;
      f *= exp(-h * (g ? 0.12 : 0.75));
      if (slide) f *= exp(-h * 0.55);
      const hold = slide ? loose : abs(s) > 5 ? grip * 0.42 : grip,
        before = abs(s);
      s *= exp(-h * hold);
      f += (before - abs(s)) * (slide ? 0.8 : 0.3) * (f > 0.5 ? 1 : 0); // a slide keeps part of its speed: drifting must be worth it
      car.vx = fx * f + fz * s;
      car.vz = fz * f - fx * s;
      car.x += car.vx * h;
      car.z += car.vz * h;
      for (const o of solids)
        if (abs(o.x - car.x) < (o.r ?? o.hx) + 4 && abs(o.z - car.z) < (o.r ?? o.hz) + 4) touch(o, h);
      for (const o of others) if (abs(o.x - car.x) < 6 && abs(o.z - car.z) < 6) touch(o, h);
      if (brush) {
        brush = false;
        const pace = hypot(car.vx, car.vz),
          k = exp(-h * 5);
        car.hit = max(car.hit, pace * 0.3);
        car.vx *= k;
        car.vz *= k;
      }
    }
    const fx = sin(car.turn),
      fz = cos(car.turn);
    car.speed = car.vx * fx + car.vz * fz;
    car.slip = car.vx * fz - car.vz * fx;
    return car;
  }
  return car;
}

export function createMarks({ most = 700, wide = 0.2, long = 0.62, y = 0.02, colour = '#12151d' } = {}) {
  const mat = new THREE.MeshBasicMaterial({
      color: colour,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -5,
      polygonOffsetUnits: -10,
    }),
    object = new THREE.InstancedMesh(new THREE.PlaneGeometry(wide, long).rotateX(-PI / 2), mat, most),
    dark = new THREE.InstancedBufferAttribute(new Float32Array(most), 1),
    m = new THREE.Matrix4();
  object.geometry.setAttribute('dark', dark);
  object.frustumCulled = false;
  object.renderOrder = 2;
  let next = 0;
  for (let i = 0; i < most; i++) object.setMatrixAt(i, m.makeScale(0, 0, 0));
  mat.onBeforeCompile = (s) => {
    s.vertexShader = `attribute float dark;varying float vDark;\n${s.vertexShader}`.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\nvDark=dark;',
    );
    s.fragmentShader = `varying float vDark;\n${s.fragmentShader}`.replace(
      '#include <color_fragment>',
      'diffuseColor.a*=vDark;',
    );
  };
  return {
    object,
    add(x, z, turn, k = 0.6) {
      object.setMatrixAt(next, m.makeRotationY(turn).setPosition(x, y, z));
      dark.setX(next, k);
      object.instanceMatrix.needsUpdate = dark.needsUpdate = true;
      next = (next + 1) % most;
    },
    clear() {
      for (let i = 0; i < most; i++) dark.setX(i, 0);
      dark.needsUpdate = true;
    },
  };
}
