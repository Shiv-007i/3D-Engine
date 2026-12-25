// What is solid, and how somebody moves among it. No graphics in here, so that tests can walk through the same world.
// boxes: [x0, y0, z0, x1, y1, z1]. posts: [x, y, z, r], pieces of trunks. A person is an upright cylinder.
export class Solids {
  constructor({ edge = 60 } = {}) {
    this.boxes = [];
    this.roofs = [];
    this.cells = new Map();
    this.edge = edge;
    this.near = [];
  }

  addBuilding({ boxes, roof }, { x = 0, z = 0, size = 1 } = {}) {
    const put = (b) => [b[0] * size + x, b[1] * size, b[2] * size + z, b[3] * size + x, b[4] * size, b[5] * size + z];
    this.boxes.push(...boxes.map(put));
    this.roofs.push(...roof.map(put));
  }

  addTree(balls, { x, z, turn = 0, size = 1 }) {
    const s = Math.sin(turn),
      c = Math.cos(turn);
    for (const [bx, by, bz, r] of balls) {
      const post = [x + (bx * c + bz * s) * size, by * size, z + (bz * c - bx * s) * size, r * size],
        key = `${Math.round(post[0] / 4)},${Math.round(post[2] / 4)}`;
      if (!this.cells.has(key)) this.cells.set(key, []);
      this.cells.get(key).push(post);
    }
  }

  postsNear(x, z) {
    const out = this.near;
    out.length = 0;
    const i = Math.round(x / 4),
      k = Math.round(z / 4);
    for (let a = i - 1; a <= i + 1; a++)
      for (let b = k - 1; b <= k + 1; b++) {
        const c = this.cells.get(`${a},${b}`);
        if (c) out.push(...c);
      }
    return out;
  }

  // how far the person stands inside something, 0 if free
  depth(p, { radius, height, step }) {
    let deep = 0;
    for (const b of this.boxes) {
      if (b[4] <= p.y + step || b[1] >= p.y + height) continue;
      const dx = Math.max(b[0] - p.x, 0, p.x - b[3]),
        dz = Math.max(b[2] - p.z, 0, p.z - b[5]),
        d = Math.hypot(dx, dz);
      if (d < radius)
        deep = Math.max(deep, d > 0 ? radius - d : radius + Math.min(p.x - b[0], b[3] - p.x, p.z - b[2], b[5] - p.z));
    }
    for (const [x, y, z, r] of this.postsNear(p.x, p.z))
      if (y + r > p.y + step && y - r < p.y + height) deep = Math.max(deep, radius + r - Math.hypot(p.x - x, p.z - z));
    return deep;
  }

  // the highest thing under his feet that he can stand on
  ground(p, { radius, step }) {
    let top = 0;
    for (const b of this.boxes) {
      if (b[4] > p.y + step + 1e-6 || b[4] <= top) continue;
      if (Math.hypot(Math.max(b[0] - p.x, 0, p.x - b[3]), Math.max(b[2] - p.z, 0, p.z - b[5])) < radius * 0.6)
        top = b[4];
    }
    return top;
  }

  ceiling(p, { radius, height, step }) {
    let low = Infinity;
    for (const b of this.boxes) {
      if (b[1] < p.y + Math.min(height * 0.6, step + 0.1) || b[1] >= low) continue;
      if (Math.hypot(Math.max(b[0] - p.x, 0, p.x - b[3]), Math.max(b[2] - p.z, 0, p.z - b[5])) < radius * 0.8)
        low = b[1];
    }
    return low;
  }

  // slide along whatever is in the way. Goes in short steps, so nothing is thin enough to jump through
  walk(p, dx, dz, body) {
    const parts = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.08));
    for (let n = 0; n < parts; n++) {
      const x = p.x,
        y = p.y,
        z = p.z;
      p.x += dx / parts;
      p.z += dz / parts;
      for (let round = 0; round < 5; round++) {
        let pushed = false;
        const push = (nx, nz, d) => {
          p.x += nx * d;
          p.z += nz * d;
          pushed = true;
        };
        for (const b of this.boxes) {
          if (b[4] <= p.y + body.step || b[1] >= p.y + body.height) continue;
          const cx = Math.min(b[3], Math.max(b[0], p.x)),
            cz = Math.min(b[5], Math.max(b[2], p.z)),
            d = Math.hypot(p.x - cx, p.z - cz);
          if (d < body.radius - 1e-7 && d > 1e-9) push((p.x - cx) / d, (p.z - cz) / d, body.radius - d);
        }
        for (const [tx, ty, tz, r] of this.postsNear(p.x, p.z)) {
          if (ty + r <= p.y + body.step || ty - r >= p.y + body.height) continue;
          const d = Math.hypot(p.x - tx, p.z - tz);
          if (d < body.radius + r - 1e-7 && d > 1e-9) push((p.x - tx) / d, (p.z - tz) / d, body.radius + r - d);
        }
        if (!pushed) break;
      }
      const far = Math.hypot(p.x, p.z);
      if (far > this.edge) {
        p.x *= this.edge / far;
        p.z *= this.edge / far;
      }
      // a step up only where he fits; a corner he does not fit into is not entered
      const up = this.ground(p, body);
      if (up > p.y && this.ceiling({ ...p, y: up }, body) - up < body.height) {
        p.x = x;
        p.z = z;
        p.y = y;
        return;
      }
      if (this.depth(p, body) > 0.004) {
        p.x = x;
        p.z = z;
        p.y = y;
        return;
      }
    }
  }

  // how far a camera can go back from a to b before something is in between
  sight(a, b, room = 0.2) {
    const d = [b.x - a.x, b.y - a.y, b.z - a.z];
    let free = 1;
    for (const list of [this.boxes, this.roofs])
      for (const c of list) {
        let t0 = 0,
          t1 = free;
        const from = [a.x, a.y, a.z];
        for (let k = 0; k < 3 && t0 <= t1; k++) {
          const lo = c[k] - room,
            hi = c[k + 3] + room;
          if (Math.abs(d[k]) < 1e-9) {
            if (from[k] < lo || from[k] > hi) t0 = 2;
            continue;
          }
          const p = (lo - from[k]) / d[k],
            q = (hi - from[k]) / d[k];
          t0 = Math.max(t0, Math.min(p, q));
          t1 = Math.min(t1, Math.max(p, q));
        }
        if (t0 <= t1 && t0 > 0) free = t0;
      }
    return free;
  }
}
