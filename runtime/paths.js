// Finding the way: enemies and villagers walk round houses and trees, up steps, and round each other.
// Uses Recast (npm: @recast-navigation/core and @recast-navigation/generators, MIT; Recast itself Zlib; 0.3 MB packed).
//   const paths = await createPaths({ boxes, posts, edge: 56 });   what is solid, as in gltf.asset.extras.solid; about 0.3 s for a shrine
//       with 460 trees
//   paths.way(from, to)                                            points to walk along, or null if there is no way
//   const group = paths.group(); const one = group.add(position, { speed: 2.2 });
//   one.go(hero.position); group.update(seconds);                  then draw him at one.position, and let motion.js step at one.velocity
import { Crowd, init, NavMeshQuery } from '@recast-navigation/core';
import { generateSoloNavMesh } from '@recast-navigation/generators';

const FIELD = 0.15,
  LAYER = 0.08; // metres: the size of the little boxes in which it thinks
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

export async function createPaths({
  boxes = [],
  posts = [],
  edge = 50,
  ground = 0,
  person: { radius = 0.32, height = 1.84, step = 0.46 } = {},
} = {}) {
  await init();
  const at = [],
    faces = [];
  const box = (x0, y0, z0, x1, y1, z1) => {
    const o = at.length / 3;
    for (let i = 0; i < 8; i++) at.push(i & 1 ? x1 : x0, i & 2 ? y1 : y0, i & 4 ? z1 : z0);
    for (const [a, b, c, d] of [
      [0, 4, 5, 1],
      [2, 3, 7, 6].reverse(),
      [0, 1, 3, 2],
      [4, 6, 7, 5],
      [0, 2, 6, 4],
      [1, 5, 7, 3],
    ])
      faces.push(o + a, o + b, o + c, o + a, o + c, o + d);
  };
  box(-edge, ground - 1, -edge, edge, ground, edge);
  for (const b of boxes) box(...b);
  // only the part of a trunk that a person can touch
  for (const [x, y, z, r] of posts)
    if (y - r < ground + height + 1 && Math.abs(x) < edge && Math.abs(z) < edge)
      box(x - r * 0.85, y - r, z - r * 0.85, x + r * 0.85, y + r, z + r * 0.85);
  const made = generateSoloNavMesh(at, faces, {
    cs: FIELD,
    ch: LAYER,
    walkableRadius: Math.ceil((radius + 0.02) / FIELD),
    walkableHeight: Math.ceil((height + 0.05) / LAYER),
    walkableClimb: Math.floor(step / LAYER),
    walkableSlopeAngle: 45,
  });
  if (!made.success) throw new Error(`paths: ${made.error}`);
  const query = new NavMeshQuery(made.navMesh);

  const near = (p, room = 2) => {
    const r = query.findClosestPoint({ x: p.x, y: p.y ?? ground, z: p.z }, { halfExtents: { x: room, y: 2, z: room } });
    return r.success ? r.point : null;
  };
  // Recast gives the way to the nearest place it can reach; for a closed courtyard that is no way at all
  function way(from, to) {
    const a = near(from),
      b = near(to);
    if (!a || !b) return null;
    const r = query.computePath(a, b),
      last = r.path?.at(-1);
    return r.success && last && flat(last, b) < 0.3 && Math.abs(last.y - b.y) < 1 ? r.path : null;
  }
  function group({ most = 40 } = {}) {
    const crowd = new Crowd(made.navMesh, { maxAgents: most, maxAgentRadius: Math.max(0.6, radius) }),
      all = new Set();
    return {
      all,
      add(position, { speed = 2.2, hurry = 10, size = radius } = {}) {
        const p = near(position);
        if (!p) throw new Error('paths: nobody can stand there');
        if (all.size >= most) throw new Error(`paths: this group holds ${most}`);
        const agent = crowd.addAgent(p, {
          radius: size,
          height,
          maxSpeed: speed,
          maxAcceleration: hurry,
          collisionQueryRange: size * 12,
          pathOptimizationRange: size * 30,
        });
        const one = {
          get position() {
            return agent.position();
          },
          get velocity() {
            return agent.velocity();
          },
          go(to) {
            const g = near(to);
            return g ? agent.requestMoveTarget(g) : false;
          },
          stop() {
            agent.resetMoveTarget();
          },
          set speed(s) {
            agent.maxSpeed = s;
          },
          remove() {
            if (all.delete(one)) crowd.removeAgent(agent);
          },
        };
        all.add(one);
        return one;
      },
      update(seconds) {
        if (seconds > 0) crowd.update(Math.min(seconds, 0.1));
      },
    };
  }
  return { way, near, group, navMesh: made.navMesh };
}
