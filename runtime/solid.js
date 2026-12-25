// Thousands of hard things that fall, pile up and hit each other: Box3D, compiled for the browser by us (MIT, 0.23 MB packed, nothing to install).
// The quickest of all we measured. play.js is lighter and has hands, joints and breaking; take this one for landslides, towers and big destruction.
//   const solid = await createSolid({ gravity: 9.81 });
//   const id = solid.add({ shape: 'box', size: [1, 1, 1], at: [0, 5, 0], density: 600 });
//       shape: box, ball, hull (points: [x, y, z, ...]); still: true for ground
//   const blows = solid.step(1 / 60);      [{ a, b, speed, at }] for every blow harder than `loud` m/s
//   solid.place(mesh, id);  solid.throw(id, [vx, vy, vz]);  solid.take(id);
import * as THREE from 'three';

let ready = null;
async function load(bytes) {
  const file = bytes ?? (await (await fetch(new URL('./vendor/box3d/box3d.wasm', import.meta.url))).arrayBuffer());
  let memory;
  const system = new Proxy(
    {
      clock_time_get: (id, precision, out) => {
        new DataView(memory.buffer).setBigUint64(out, BigInt(Math.round(performance.now() * 1e6)), true);
        return 0;
      },
      proc_exit: () => {
        throw new Error('solid: Box3D stopped');
      },
    },
    { get: (t, k) => t[k] ?? (() => 0) },
  );
  const { instance } = await WebAssembly.instantiate(file, { wasi_snapshot_preview1: system });
  memory = instance.exports.memory;
  instance.exports._initialize?.();
  return instance.exports;
}
export async function createSolid({ gravity = 9.81, loud = 1, bytes = null } = {}) {
  const e = await (ready = load(bytes)),
    f = (at, n) => new Float32Array(e.memory.buffer, at, n),
    q = new THREE.Quaternion();
  e.start(-gravity, loud);
  let live = 0; // every world has its own memory
  const where = (id) => f(e.places() + id * 32, 8);
  return {
    add({
      shape = 'box',
      size = [1, 1, 1],
      points = null,
      at = [0, 0, 0],
      turn = [0, 0, 0, 1],
      still = false,
      fast = false,
      density = 500,
      grip = 0.6,
      bounce = 0.05,
    }) {
      const rest = [...at, ...turn, still ? 0 : 1, fast ? 1 : 0, density, grip, bounce];
      let id;
      if (shape === 'box') id = e.box(...size.map((s) => s / 2), ...rest);
      else if (shape === 'ball') id = e.ball(size[0] / 2, ...rest);
      else if (shape === 'hull') {
        const n = Math.min(256, Math.floor(points.length / 3));
        f(e.points(), n * 3).set(points.length > n * 3 ? points.slice(0, n * 3) : points);
        id = e.hull(n, ...rest);
      } else throw new Error(`solid: shape is box, ball or hull, not ${shape}`);
      if (id === -1) throw new Error('solid: 8192 things are the most');
      if (id < 0) throw new Error('solid: these points have no volume');
      live++;
      f(e.places() + id * 32, 8).set([...at, ...turn, 1]);
      return id;
    },
    step(seconds = 1 / 60, parts = 4) {
      const n = e.step(seconds, parts),
        h = f(e.blows(), n * 7),
        out = [];
      for (let i = 0; i < n; i++)
        out.push({ a: h[i * 7], b: h[i * 7 + 1], speed: h[i * 7 + 2], at: [h[i * 7 + 3], h[i * 7 + 4], h[i * 7 + 5]] });
      return out;
    },
    place(object, id) {
      const p = where(id);
      object.position.set(p[0], p[1], p[2]);
      object.quaternion.set(p[3], p[4], p[5], p[6]);
      return object;
    },
    // for many of the same in an InstancedMesh
    matrix(out, id, scale = new THREE.Vector3(1, 1, 1)) {
      const p = where(id);
      return out.compose(new THREE.Vector3(p[0], p[1], p[2]), q.set(p[3], p[4], p[5], p[6]), scale);
    },
    where,
    awake: (id) => where(id)[7] > 0,
    throw(id, speed, spin = [0, 0, 0]) {
      e.speed(id, ...speed, ...spin);
    },
    push(id, force) {
      e.force(id, ...force);
    },
    sleep(id) {
      e.sleep(id, 0);
    },
    wake(id) {
      e.sleep(id, 1);
    },
    weight: (id) => e.weight(id),
    take(id) {
      e.take(id);
      live--;
    },
    get count() {
      return live;
    },
  };
}
