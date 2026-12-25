// Things that fall, roll and are knocked over: barrels, crates, lanterns. Uses Rapier (npm: @dimforge/rapier3d-compat, Apache-2.0, 1.7 MB packed).
// Not for walking: examples/demo/physics.js is exact there and needs no library.
//   const physics = await createPhysics({ boxes, posts });         what stands still, as in gltf.asset.extras.solid
//   const barrel = physics.add(mesh, { shape: 'barrel', weight: 25 });
//   const hero = physics.person({ radius: 0.32, height: 1.84 });   he pushes things, nothing pushes him
//   hero.move(position); physics.update(seconds);                  every frame
//   physics.hit(point, { reach: 1.2, push: [0, 2, 6] });           a blow: returns what was struck
import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';

const STEP = 1 / 60,
  MOST = 5; // a slow computer gets slower things, never an explosion

// boxes: [x0, y0, z0, x1, y1, z1]; posts: [x, y, z, r]; all in metres, Y up
export async function createPhysics({ boxes = [], posts = [], ground = 0, gravity = 9.81 } = {}) {
  await RAPIER.init();
  const world = new RAPIER.World({ x: 0, y: -gravity, z: 0 }),
    things = new Set(),
    people = new Set(),
    q = new THREE.Quaternion(),
    v = new THREE.Vector3();
  world.timestep = STEP;
  const still = (shape, x, y, z) => world.createCollider(shape.setTranslation(x, y, z).setFriction(0.8));
  still(RAPIER.ColliderDesc.cuboid(1000, 5, 1000), 0, ground - 5, 0);
  for (const [x0, y0, z0, x1, y1, z1] of boxes)
    still(
      RAPIER.ColliderDesc.cuboid((x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2),
      (x0 + x1) / 2,
      (y0 + y1) / 2,
      (z0 + z1) / 2,
    );
  for (const [x, y, z, r] of posts) still(RAPIER.ColliderDesc.ball(r), x, y, z);
  let left = 0;

  // object: stands where it should begin, straight under the scene. shape: box, barrel (upright) or ball; size is measured
  function add(object, { shape = 'box', weight = 10, bounce = 0.1, grip = 0.7 } = {}) {
    object.updateWorldMatrix(true, true);
    const turn = object.quaternion.clone(),
      at = object.position.clone();
    object.quaternion.identity();
    object.updateWorldMatrix(false, true);
    const bounds = new THREE.Box3().setFromObject(object),
      size = bounds.getSize(new THREE.Vector3()),
      middle = bounds.getCenter(new THREE.Vector3()).sub(at);
    object.quaternion.copy(turn);
    if (!(size.x > 0 && size.y > 0 && size.z > 0))
      throw new Error(`physics.add: ${object.name || 'the object'} has no size`);
    const wide = Math.max(size.x, size.z) / 2;
    const make = {
      box: () => RAPIER.ColliderDesc.cuboid(size.x / 2, size.y / 2, size.z / 2),
      barrel: () => RAPIER.ColliderDesc.cylinder(size.y / 2, wide),
      ball: () => RAPIER.ColliderDesc.ball(Math.max(wide, size.y / 2)),
    }[shape];
    if (!make) throw new Error(`physics.add: shape is box, barrel or ball, not ${shape}`);
    const p = middle.clone().applyQuaternion(turn).add(at);
    // fast and small things may not pass through a wall between two steps
    const body = world.createRigidBody(
      RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(p.x, p.y, p.z)
        .setRotation(turn)
        .setCcdEnabled(true)
        .setAngularDamping(0.4),
    );
    world.createCollider(make().setMass(weight).setRestitution(bounce).setFriction(grip), body);
    const thing = {
      object,
      body,
      middle,
      was: { p: p.clone(), q: turn.clone() },
      now: { p: p.clone(), q: turn.clone() },
      remove() {
        if (things.delete(thing)) world.removeRigidBody(body);
      },
    };
    things.add(thing);
    return thing;
  }

  function person({ radius = 0.32, height = 1.84 } = {}) {
    const half = Math.max(0.01, height / 2 - radius),
      body = world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(0, -50, 0));
    world.createCollider(RAPIER.ColliderDesc.capsule(half, radius).setFriction(0.3), body);
    const one = {
      goal: null,
      move({ x, y, z }) {
        if (!one.goal) body.setTranslation({ x, y: y + height / 2, z }, true);
        one.goal = { x, y: y + height / 2, z };
      },
      body,
      remove() {
        if (people.delete(one)) world.removeRigidBody(body);
      },
    };
    people.add(one);
    return one;
  }

  // push: metres a second given to a thing of any weight, less towards the edge of the reach
  function hit(point, { reach = 1, push = [0, 0, 0] } = {}) {
    const out = [];
    for (const t of things) {
      const far = v.copy(t.now.p).sub(point).length();
      if (far > reach) continue;
      const m = t.body.mass() * (1 - (0.5 * far) / reach),
        p = t.body.translation();
      t.body.applyImpulseAtPoint(
        { x: push[0] * m, y: push[1] * m, z: push[2] * m },
        { x: p.x, y: p.y + 0.08, z: p.z },
        true,
      );
      out.push(t);
    }
    return out;
  }

  function update(seconds) {
    left = Math.min(left + Math.max(0, seconds), STEP * MOST);
    let steps = Math.floor(left / STEP + 1e-9);
    left = Math.max(0, left - steps * STEP);
    for (; steps > 0; steps--) {
      for (const one of people)
        if (one.goal) {
          const a = one.body.translation(),
            g = one.goal;
          one.body.setNextKinematicTranslation({
            x: a.x + (g.x - a.x) / steps,
            y: a.y + (g.y - a.y) / steps,
            z: a.z + (g.z - a.z) / steps,
          });
        }
      world.step();
      for (const t of things) {
        t.was.p.copy(t.now.p);
        t.was.q.copy(t.now.q);
        t.now.p.copy(t.body.translation());
        t.now.q.copy(t.body.rotation());
      }
    }
    // drawn between two steps, so it is smooth at any number of pictures a second
    const k = left / STEP;
    for (const t of things) {
      q.slerpQuaternions(t.was.q, t.now.q, k);
      t.object.quaternion.copy(q);
      t.object.position.lerpVectors(t.was.p, t.now.p, k).sub(v.copy(t.middle).applyQuaternion(q));
    }
  }

  return {
    add,
    person,
    hit,
    update,
    world,
    things,
    get awake() {
      let n = 0;
      for (const t of things) if (!t.body.isSleeping()) n++;
      return n;
    },
    dispose() {
      things.clear();
      people.clear();
      world.free();
    },
  };
}
