// Physics for websites and small games: pick up, throw, tie together, let float, and break. Uses crashcat (npm: crashcat, MIT, 0.06 MB packed; Rapier is 1.7).
// For a whole game with hundreds of things take physics.js (Rapier): about twice as quick, thirty times as heavy.
//   const play = createPlay(scene, { onBreak(thing, where) {} });
//   const thing = play.add(kind, { at: [0, 1, 0], turn: 0.3, asleep: true });
//   play.shoot([0, 1, 5], [0, 0, -1], { speed: 18, kind: ball });   play.update(dt);
//   const hold = play.grab(raycaster);  hold.to(point);  hold.drop();            the mouse: pick up, drag, let go
// kind   { name (each kind its own), whole: geometry, material, shape: 'box' | 'barrel' | 'ball' | 'hull', size: [x, y, z], weight,
//     strength, parts, joints }
//          strength: the sudden change of speed in m/s that it survives. A fall of 1 m gives 4.4. parts: what it falls into, see shatter.js
//          joints: [[a, b, [x, y, z], swing], ...] ties the parts together instead: a puppet, a chain, a lamp
import {
  addBroadphaseLayer,
  addObjectLayer,
  box,
  convexHull,
  createCollisionEstimationResult,
  createWorld,
  createWorldSettings,
  cylinder,
  enableCollision,
  estimateCollisionResponse,
  MotionQuality,
  MotionType,
  registerConstraints,
  registerShapes,
  rigidBody,
  sphere,
  swingTwistConstraint,
  updateWorld,
} from 'crashcat';
import * as THREE from 'three';

const STEP = 1 / 60,
  V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
let ready = false;

export function createPlay(scene, { gravity = 9.81, ground = 0, most = 150, onBreak = () => {} } = {}) {
  if (!ready) {
    registerShapes([box.def, sphere.def, cylinder.def, convexHull.def]);
    registerConstraints([swingTwistConstraint.def]);
    ready = true;
  }
  const s = createWorldSettings(),
    moving = addObjectLayer(s, addBroadphaseLayer(s)),
    still = addObjectLayer(s, addBroadphaseLayer(s));
  enableCollision(s, moving, still);
  enableCollision(s, moving, moving);
  s.gravity = [0, -gravity, 0];
  const world = createWorld(s),
    things = new Set(),
    byBody = new Map(),
    loose = [],
    broken = [],
    hits = createCollisionEstimationResult(),
    zones = [],
    q = new THREE.Quaternion(),
    v = V(),
    w = V();
  let left = 0,
    hold = null,
    count = 0,
    family = 0;
  const wall = (half, at) =>
    rigidBody.create(world, {
      shape: box.create({ halfExtents: half }),
      motionType: MotionType.STATIC,
      objectLayer: still,
      position: at,
      friction: 0.8,
    });
  if (ground !== null) wall([400, 2, 60], [0, ground - 2, 0]);

  const shapes = new Map(),
    form = (key, shape, size, geometry) => {
      if (shapes.has(key)) return shapes.get(key);
      const [x, y, z] = size.map((k) => Math.max(0.02, k)),
        points = () => {
          const p = geometry.attributes.position,
            seen = new Map();
          for (let i = 0; i < p.count; i++) {
            const a = [p.getX(i), p.getY(i), p.getZ(i)];
            seen.set(a.map((k) => k.toFixed(3)).join(), a);
          }
          return [...seen.values()].flat();
        };
      const make = {
        box: () =>
          box.create({ halfExtents: [x / 2, y / 2, z / 2], convexRadius: Math.min(0.02, x / 8, y / 8, z / 8) }),
        barrel: () => cylinder.create({ halfHeight: y / 2, radius: Math.max(x, z) / 2, convexRadius: 0.02 }),
        ball: () => sphere.create({ radius: Math.max(x, y, z) / 2 }),
        hull: () => convexHull.create({ positions: points() }),
      }[shape];
      if (!make) throw new Error(`play: shape is box, barrel, ball or hull, not ${shape}`);
      let f;
      try {
        f = make();
      } catch {
        f = box.create({ halfExtents: [x / 2, y / 2, z / 2], convexRadius: 0.005 });
      }
      shapes.set(key, f);
      return f;
    }; // a sliver too thin for a hull becomes a small box

  function body(
    key,
    geometry,
    material,
    shape,
    size,
    {
      at,
      quaternion = new THREE.Quaternion(),
      weight,
      asleep = false,
      fast = false,
      grip = 0.65,
      bounce = 0.08,
      kin = 0,
    },
  ) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.position.copy(at);
    mesh.quaternion.copy(quaternion);
    scene.add(mesh);
    const b = rigidBody.create(world, {
      shape: form(key, shape, size, geometry),
      motionType: MotionType.DYNAMIC,
      objectLayer: moving,
      position: at.toArray(),
      quaternion: quaternion.toArray(),
      mass: weight,
      friction: grip,
      restitution: bounce,
      angularDamping: 0.25,
      linearDamping: 0.03,
      motionQuality: fast ? MotionQuality.LINEAR_CAST : MotionQuality.DISCRETE,
    });
    const t = {
      mesh,
      body: b,
      weight,
      kin,
      strength: Infinity,
      kind: null,
      was: { p: at.clone(), q: quaternion.clone() },
      now: { p: at.clone(), q: quaternion.clone() },
      fade: 0,
      gone: false,
    };
    things.add(t);
    byBody.set(b.id, t);
    if (asleep) rigidBody.sleep(world, b);
    return t;
  }
  function add(kind, { at = [0, 1, 0], turn = 0, asleep = false, fast = false, bounce } = {}) {
    const place = V(...at),
      quaternion = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), turn);
    if (!kind.joints) {
      const t = body(kind.name, kind.whole, kind.material, kind.shape, kind.size, {
        at: place,
        quaternion,
        weight: kind.weight,
        asleep,
        fast,
        bounce,
      });
      t.kind = kind;
      t.strength = kind.strength ?? Infinity;
      return t;
    }
    const kin = ++family,
      all = kind.parts.map((p, i) => {
        const t = body(
          `${kind.name}:${i}`,
          p.geometry,
          kind.material,
          'box',
          p.size.map((k, d) => (d === 1 ? k * 0.96 : k)),
          {
            at: p.middle.clone().applyQuaternion(quaternion).add(place),
            quaternion,
            weight: kind.weight / kind.parts.length,
            asleep: false,
            kin,
            bounce: 0.15,
          },
        );
        t.kind = kind;
        return t;
      });
    for (const [a, b, spot, swing = 1] of kind.joints) {
      const p = V(...spot)
          .applyQuaternion(quaternion)
          .add(place)
          .toArray(),
        down = [0, -1, 0],
        side = V(1, 0, 0).applyQuaternion(quaternion).toArray();
      swingTwistConstraint.create(world, {
        bodyIdA: all[a].body.id,
        bodyIdB: all[b].body.id,
        position1: p,
        position2: p,
        twistAxis1: down,
        twistAxis2: down,
        planeAxis1: side,
        planeAxis2: side,
        normalHalfConeAngle: swing,
        planeHalfConeAngle: swing,
        twistMinAngle: -0.5,
        twistMaxAngle: 0.5,
        maxFrictionTorque: 0.4,
      });
    }
    if (asleep) for (const t of all) rigidBody.sleep(world, t.body);
    all[0].family = all;
    return all[0];
  }
  function remove(t) {
    if (t.gone) return;
    t.gone = true;
    things.delete(t);
    byBody.delete(t.body.id);
    scene.remove(t.mesh);
    rigidBody.remove(world, t.body);
    if (hold?.t === t) hold = null;
  }
  // whatever leaned on it or lay on top must notice that it is gone
  const wake = (p, r) => rigidBody.wakeInAABB(world, [p.x - r, p.y - r, p.z - r, p.x + r, p.y + r, p.z + r]);

  function shatter(t, from = null) {
    if (t.gone || !t.kind?.parts || t.kind.parts.length < 2 || t.kind.joints) return [];
    const { kind } = t,
      p = V(...t.body.position),
      turn = new THREE.Quaternion(...t.body.quaternion),
      speed = V(...t.body.motionProperties.linearVelocity),
      spin = V(...t.body.motionProperties.angularVelocity),
      sum = kind.parts.reduce((a, x) => a + x.size[0] * x.size[1] * x.size[2], 0),
      out = [];
    remove(t);
    kind.parts.forEach((part, i) => {
      const off = part.middle.clone().applyQuaternion(turn),
        b = body(`${kind.name}/${i}`, part.geometry, kind.material, 'hull', part.size, {
          at: p.clone().add(off),
          quaternion: turn,
          weight: Math.max(0.15, (kind.weight * part.size[0] * part.size[1] * part.size[2]) / sum),
        });
      const go = speed.clone().add(spin.clone().cross(off)).add(off.clone().normalize().multiplyScalar(0.9));
      if (from) go.addScaledVector(off.clone().add(p).sub(from).normalize(), 1.1);
      rigidBody.setLinearVelocity(world, b.body, go.toArray());
      rigidBody.setAngularVelocity(
        world,
        b.body,
        spin
          .clone()
          .add(V(off.z, 0, -off.x).multiplyScalar(6))
          .toArray(),
      );
      loose.push(b);
      out.push(b);
    });
    wake(p, Math.max(...kind.size) + 0.35);
    count++;
    onBreak(t, p);
    while (loose.length > most) {
      const old = loose.shift();
      if (!old.gone) old.fade = Math.max(old.fade, 1e-3);
    }
    return out;
  }

  const listener = {
    onBodyPairValidate: (a, b) => {
      const x = byBody.get(a.id),
        y = byBody.get(b.id);
      return !(x && y && x.kin && x.kin === y.kin);
    }, // the limbs of one puppet do not push each other
    onContactAdded: (a, b, manifold, settings) => {
      const x = byBody.get(a.id),
        y = byBody.get(b.id);
      if (!(x?.strength < Infinity) && !(y?.strength < Infinity)) return;
      estimateCollisionResponse(hits, a, b, manifold, settings);
      let push = 0;
      for (let i = 0; i < hits.numImpulses; i++) push += hits.contactImpulse[i];
      for (const t of [x, y]) if (t && push / t.weight > t.strength) broken.push([t, V(...manifold.baseOffset)]);
    },
  };

  function step() {
    if (hold && !hold.t.gone) {
      const { t } = hold,
        b = t.body;
      rigidBody.wake(world, b);
      v.copy(hold.local).applyQuaternion(q.fromArray(b.quaternion));
      w.fromArray(b.position).add(v);
      const pull = hold.goal.clone().sub(w).multiplyScalar(11);
      pull.clampLength(0, 15);
      rigidBody.setLinearVelocity(world, b, pull.toArray());
      const a = b.motionProperties.angularVelocity;
      rigidBody.setAngularVelocity(world, b, [a[0] * 0.93, a[1] * 0.93, a[2] * 0.93]);
    }
    // in a zone things lose their weight and gather at a height
    for (const z of zones)
      if (z.on > 0.01)
        for (const t of things) {
          const p = t.body.position;
          if (p[0] < z.from || p[0] > z.to || t === hold?.t) continue;
          const u = t.body.motionProperties.linearVelocity,
            high = z.high + Math.sin(t.body.id * 2.4) * z.spread + Math.sin(clock * 0.6 + t.body.id) * 0.08,
            m = t.weight * z.on;
          rigidBody.addForce(
            world,
            t.body,
            [-u[0] * m * 0.5, m * (gravity + (high - p[1]) * 2.2 - u[1] * 1.8), -u[2] * m * 0.5],
            true,
          );
        }
    updateWorld(world, listener, STEP);
    clock += STEP;
    for (const t of things) {
      t.was.p.copy(t.now.p);
      t.was.q.copy(t.now.q);
      t.now.p.fromArray(t.body.position);
      t.now.q.fromArray(t.body.quaternion);
    }
    if (broken.length) {
      for (const [t, from] of broken.splice(0)) shatter(t, from);
    }
  }
  let clock = 0;

  return {
    world,
    things,
    get broken() {
      return count;
    },
    get loose() {
      return loose.length;
    },
    get awake() {
      let n = 0;
      for (const t of things) if (!t.body.sleeping) n++;
      return n;
    },
    add,
    remove,
    shatter,
    wall,
    shoot(from, way, { speed = 18, kind }) {
      const t = add(kind, { at: from, fast: true, bounce: 0.25 });
      rigidBody.setLinearVelocity(
        world,
        t.body,
        V(...way)
          .normalize()
          .multiplyScalar(speed)
          .toArray(),
      );
      loose.push(t);
      return t;
    },
    // from, to: along x. on: 0 to 1
    zone({ from, to, high = 1.4, spread = 0.7 }) {
      const z = { from, to, high, spread, on: 0 };
      zones.push(z);
      return {
        set(on) {
          if (on < 0.01 && z.on >= 0.01) rigidBody.wakeInAABB(world, [from, -1, -50, to, 50, 50]);
          z.on = on;
        },
      };
    },
    under(ray) {
      const list = [];
      for (const t of things) list.push(t.mesh);
      const h = ray.intersectObjects(list, false)[0];
      if (!h) return null;
      for (const t of things) if (t.mesh === h.object) return { thing: t, point: h.point };
      return null;
    },
    grab(ray) {
      const h = this.under(ray);
      if (!h) return null;
      const { thing: t, point } = h,
        local = point
          .clone()
          .sub(V(...t.body.position))
          .applyQuaternion(new THREE.Quaternion(...t.body.quaternion).invert());
      hold = { t, local, goal: point.clone() };
      const mine = hold;
      wake(point, 0.9);
      return {
        thing: t,
        point,
        to(p) {
          mine.goal.copy(p);
        },
        drop() {
          if (hold === mine) hold = null;
        },
      };
    },
    update(seconds) {
      left = Math.min(left + Math.max(0, seconds), STEP * 4);
      while (left >= STEP - 1e-9) {
        step();
        left -= STEP;
      }
      const k = Math.max(0, left / STEP);
      for (const t of [...things]) {
        t.mesh.position.lerpVectors(t.was.p, t.now.p, k);
        t.mesh.quaternion.slerpQuaternions(t.was.q, t.now.q, k);
        if (t.now.p.y < ground - 6) t.fade = 1;
        if (t.fade) {
          t.fade += seconds * 3;
          t.mesh.scale.setScalar(Math.max(0.001, 1 - t.fade));
          if (t.fade >= 1) remove(t);
        }
      }
    },
    clear() {
      for (const t of [...things]) remove(t);
      loose.length = broken.length = 0;
      hold = null;
      count = 0;
    },
  };
}
