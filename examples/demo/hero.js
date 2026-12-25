// The samurai: what the keys make him do. Moves among solid things, and tells motion.js how. No graphics in here, so tests can use it.
import { B, Combos } from '../../runtime/combos.js';

const BODY = { radius: 0.32, height: 1.84, step: 0.46 },
  LOW = { ...BODY, height: 1.05 },
  WALK = 2.2,
  RUN = 5.6,
  SPRINT = 7,
  JUMP = 6.1,
  RISE = 15,
  FALL = 25,
  GRACE = 0.12;
// The poses were made for the speeds above: at 4 m/s he hung between walking and running and looked like neither.
const lerp = (a, b, t) => a + (b - a) * t,
  towards = (a, b, most) => a + Math.max(-most, Math.min(most, b - a)),
  wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export class Hero {
  constructor(solids, motion, at = { x: 0, y: 0, z: 0, yaw: 0 }) {
    this.solids = solids;
    this.motion = motion;
    this.combos = new Combos();
    this.clock = 0;
    this.events = [];
    this.put(at);
  }
  put({ x, y = 0, z, yaw = 0 }) {
    this.p = { x, y, z };
    this.yaw = yaw;
    this.vx = this.vz = this.vy = this.v = this.spin = this.air = 0;
    this.wish = 9;
    this.onGround = true;
    this.show();
  }
  get speed() {
    return Math.hypot(this.vx, this.vz);
  }
  get body() {
    return this.motion.rolling ? LOW : BODY;
  }
  show() {
    const m = this.motion;
    m.position.set(this.p.x, this.p.y, this.p.z);
    m.yaw = this.yaw;
    m.grounded = this.onGround;
    m.vy = this.vy;
  }

  // input: { x, z: where to go in the world, 0 to 1; run, walk, guard: held; roll, jump: pressed just now;
  // press: B.square or B.triangle pressed just now; held: directions held as bits of B; move: a move by name }
  update(dt, time, input, floorAt = (x, z, y) => this.solids.ground({ x, y, z }, { radius: 0.08, step: 0 })) {
    this.clock += dt;
    const m = this.motion,
      go = Math.min(1, Math.hypot(input.x, input.z)),
      heading = go > 0.1 ? Math.atan2(input.x, input.z) : this.yaw;
    if (input.move) {
      if (go > 0.1) this.yaw = heading;
      m.attack(input.move, input.urgent);
    }
    if (input.press) {
      const hit = this.combos.press(input.press, input.held ?? 0, this.clock, {
        air: !this.onGround,
        roll: m.rolling,
        guard: m.sword.guarding,
        busy: m.attacking,
      });
      if (hit) {
        if (go > 0.1 && !m.attacking) this.yaw = heading;
        m.attack(hit.move, hit.urgent);
      }
    }
    m.guard(!!input.guard);
    if (input.roll && this.onGround && m.roll()) this.yaw = heading;
    // a jump asked for a moment too early or too late still counts; letting go of the key makes it a small hop
    this.wish = input.jump ? 0 : this.wish + dt;
    this.air = this.onGround ? 0 : this.air + dt;
    if (this.wish < GRACE && this.air < GRACE && this.vy <= 0 && !m.rolling && !m.attacking) {
      this.vy = JUMP;
      this.onGround = false;
      this.air = this.wish = 9;
    }
    if (input.short && this.vy > 2.4) this.vy *= 0.55;

    // where he wants to go: a cut carries him by itself, a roll straight on, otherwise as the keys say
    // He has weight: speed grows and fades, he turns along an arc, slows into sharp turns and steers less in the air.
    const before = this.yaw,
      hold = this.onGround ? 1 : 0.35,
      diff = go > 0.1 ? wrap(heading - this.yaw) : 0,
      running = Math.min(1, Math.max(0, (this.v - 2.6) / 2.9));
    let want = 0;
    if (m.rolling) {
      this.v = Math.max(this.v, 5.2);
      want = 6.4;
      this.spin = 0;
    } else if (m.attacking) {
      if (go > 0.1 && m.sword.t < 0.12) this.yaw += Math.max(-14 * dt, Math.min(14 * dt, diff));
      this.spin = 0;
    } else {
      if (!m.resting && !m.bow)
        want =
          go *
          (input.walk ? WALK : input.run ? SPRINT : RUN) *
          Math.max(0.22, Math.cos(Math.min(2.4, Math.abs(diff)) / 1.75));
      const turn = want ? Math.max(-8, Math.min(8, diff * lerp(9.5, 6.8, running))) * hold : 0;
      this.spin = lerp(this.spin, turn, 1 - Math.exp(-14 * dt));
      this.yaw = wrap(this.yaw + this.spin * dt);
    }
    this.v += Math.max(-(m.attacking ? 60 : 13) * hold * dt, Math.min((want > 3 ? 10 : 7) * hold * dt, want - this.v));
    const s = Math.sin(this.yaw),
      c = Math.cos(this.yaw),
      tx = s * want,
      tz = c * want;
    this.vx = s * this.v;
    this.vz = c * this.v;
    const x = this.p.x,
      z = this.p.z,
      lunge = m.lunge,
      slide = m.slide;
    this.solids.walk(this.p, (this.vx + s * lunge + c * slide) * dt, (this.vz + c * lunge - s * slide) * dt, this.body);
    // what a wall takes away is gone: he does not run on the spot
    const real = Math.hypot(this.p.x - x, this.p.z - z) / dt;
    if (!m.attacking && real < this.speed * 0.8) {
      const k = real / (this.speed || 1);
      this.v *= k + (1 - k) * 0.5;
      this.vx = s * this.v;
      this.vz = c * this.v;
    }

    const was = this.p.y,
      floor = this.solids.ground(this.p, this.onGround ? this.body : { ...this.body, step: 0.12 });
    if (this.onGround) {
      if (this.p.y - floor > 0.5) {
        this.onGround = false;
        this.vy = 0;
      } else {
        this.p.y = towards(this.p.y, floor, (floor > this.p.y ? 3.4 : 4.5) * dt);
        this.vy = 0;
      }
    } else {
      this.vy = Math.max(-22, this.vy - (this.vy > 0 ? RISE : FALL) * dt);
      const roof = this.solids.ceiling(this.p, BODY) - BODY.height;
      this.p.y += this.vy * dt;
      if (this.vy > 0 && this.p.y > roof) {
        this.p.y = Math.max(floor, roof);
        this.vy = 0;
      }
      if (this.p.y <= floor) {
        this.p.y = floor;
        this.onGround = true;
        m.grounded = true;
        m.land(Math.min(1, Math.max(0, (-this.vy - 2) / 9)));
        this.vy = 0;
      }
    }
    // lower down, an edge he could step on a moment ago is a wall: it pushes him clear, or he stays up
    if (this.p.y < was && this.solids.depth(this.p, this.body) > 0) {
      this.solids.walk(this.p, 0, 0, this.body);
      if (this.onGround && this.solids.depth(this.p, this.body) > 0.004) this.p.y = was;
    }

    this.show();
    m.speed = m.attacking ? 0 : Math.min(this.speed, Math.max(real, 0.1) * 1.15);
    m.turn = wrap(this.yaw - before) / dt;
    {
      const free = !m.attacking && !m.rolling && !m.resting && !m.bow,
        a = this.yaw,
        cs = Math.cos(a),
        sn = Math.sin(a);
      m.want.set(free ? tx * cs - tz * sn : 0, 0, free ? tx * sn + tz * cs : 0);
      m.heading = free && go > 0.1 ? wrap(heading - a) : 0;
    }
    const low = m.rolling;
    m.update(dt, time, floorAt);
    // out of a roll he stands up: what was over him is now beside him
    if (low && !m.rolling) this.solids.walk(this.p, 0, 0, BODY);
    this.events = m.sword.events.splice(0);
  }
}
