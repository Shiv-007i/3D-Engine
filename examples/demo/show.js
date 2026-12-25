// The little film the demo plays by itself: what he does, and where the camera is. Any key ends it.
// do: [seconds, input] one after the other. go: walk to a place. A shot: [from, to second, camera at start, camera at end, looked at (height), lens]
// Camera places are measured from him: to his right, up, in front of him; with `world` they are places in the world.
const face = (a) => ({ x: Math.sin(a) * 0.12, z: Math.cos(a) * 0.12, walk: true });
export const ACTS = [
  {
    until: ({ p }) => p.z < 10.2,
    input: ({ p }) => ({ x: -p.x * 0.2, z: -1, walk: p.z > 34 || p.z < 13.5 }),
    most: 13,
  },
  { most: 0.8 },
  { most: 2.6, bow: 1 },
  { most: 0.9 },
  { most: 0.5, input: () => face(Math.PI * 0.5) },
  { most: 0.35 },
  ...[
    ['draw', 0.62],
    ['slant', 0.36],
    ['rise', 0.34],
    ['whirl', 0.5],
    ['cross', 0.72],
    ['thrust', 0.6],
    ['heaven', 1.25],
  ].map(([move, most]) => ({ move, most })),
  { most: 0.55 },
  { most: 0.42, input: () => ({ x: -1, z: 0.1, run: true }) },
  { roll: true, most: 0.62, input: () => ({ x: -1, z: 0, run: true }) },
  ...[
    ['sweep', 0.5],
    ['petal', 1.0],
    ['cleave', 0.95],
  ].map(([move, most]) => ({ move, most })),
  { most: 3.4 },
  {
    until: ({ p }) => Math.abs(p.x) < 0.25 && Math.abs(p.z - 9) < 0.4,
    input: ({ p }) => {
      const x = -p.x,
        z = 9 - p.z,
        l = Math.hypot(x, z) || 1;
      return { x: x / l, z: z / l, walk: true };
    },
    most: 7,
  },
  { most: 0.7, input: () => face(Math.PI) },
  { most: 6, rest: true },
];
// one shot after the other; `act` says with which act it begins
export const SHOTS = [
  { act: 0, long: 4.4, world: true, from: [3.4, 0.55, 41.5], to: [1.6, 0.9, 38], look: 1.5, lens: 38 },
  { act: 0, long: 20, from: [-1.5, 1.9, -5.4], to: [0.8, 1.7, -4.4], look: 1.75, lens: 46 },
  { act: 1, long: 6, world: true, from: [-4.7, 1.0, 9.0], to: [-3.9, 1.2, 8.5], look: 1.3, lens: 40 },
  { act: 4, long: 2.4, world: true, from: [1.0, 0.8, 15.4], to: [2.0, 1.05, 14.9], look: 1.35, lens: 46 },
  { act: 8, long: 1.6, from: [3.4, 0.9, 2.0], to: [4.0, 1.25, 1.2], look: 1.2, lens: 50 },
  { act: 11, long: 3.2, from: [4.1, 1.0, 2.8], to: [4.7, 1.3, 0.8], look: 1.35, lens: 52 },
  { act: 13, long: 5, world: true, from: [3.4, 0.9, 14.6], to: [-1.6, 1.2, 14.9], look: 1.15, lens: 48 },
  { act: 19, long: 4, from: [-2.0, 1.2, 2.1], to: [-1.3, 1.35, 1.7], look: 1.4, lens: 38 },
  { act: 20, long: 7, world: true, from: [4.6, 1.3, 15.2], to: [3.2, 1.8, 14.8], look: 1.4, lens: 46 },
  { act: 22, long: 8, world: true, from: [0.0, 1.1, 13.6], to: [0.0, 4.6, 29], look: 1.6, lens: 42 },
];

export class Show {
  constructor(hero) {
    this.hero = hero;
    this.begin();
  }
  begin() {
    this.act = 0;
    this.t = 0;
    this.shot = 0;
    this.since = 0;
    this.over = false;
    this.fresh = true;
  }
  // what he does now, as input for hero.update
  input(dt) {
    let a = ACTS[this.act];
    if (this.t >= (a.most ?? 99) || a.until?.(this.hero)) {
      this.act++;
      this.t = 0;
      this.fresh = true;
      if (this.act >= ACTS.length) {
        this.act = ACTS.length - 1;
        this.over = true;
      }
      a = ACTS[this.act];
    }
    this.t += dt;
    this.since += dt;
    const next = SHOTS[this.shot + 1];
    if (
      next &&
      (this.act > next.act ||
        (this.act === next.act && (next.act !== SHOTS[this.shot].act || this.since > SHOTS[this.shot].long)))
    ) {
      this.shot++;
      this.since = 0;
    }
    const m = this.hero.motion,
      on = a.bow ? Math.min(1, this.t * 1.4, (a.most - this.t) * 1.6) : 0;
    m.bow = Math.max(0, on * on * (3 - 2 * on));
    m.resting = !!a.rest;
    const out = { x: 0, z: 0, ...a.input?.(this.hero) };
    if (this.fresh) {
      if (a.move) {
        out.move = a.move;
        out.urgent = true;
      }
      if (a.roll) out.roll = true;
      this.fresh = false;
    }
    return out;
  }
  camera(eye, look) {
    const s = SHOTS[this.shot],
      u = Math.min(1, this.since / s.long),
      e = u * u * (3 - 2 * u),
      at = s.from.map((v, i) => v + (s.to[i] - v) * e),
      { p, yaw } = this.hero;
    if (s.world) eye.set(...at);
    else {
      const y = this.yaw ?? yaw;
      if (this.shot !== this.held) {
        this.yaw = yaw;
        this.held = this.shot;
      }
      const q = this.yaw ?? y,
        sn = Math.sin(q),
        cs = Math.cos(q);
      eye.set(p.x + sn * at[2] - cs * at[0], p.y + at[1], p.z + cs * at[2] + sn * at[0]);
    }
    look.set(p.x, p.y + s.look + this.hero.motion.sword.body.hop * 0.75, p.z);
    return s;
  }
}
