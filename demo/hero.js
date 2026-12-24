// The samurai: what the keys make him do. Moves among solid things, and tells motion.js how. No graphics in here, so tests can use it.
import { B, Combos } from '../runtime/combos.js';

const BODY = { radius: 0.32, height: 1.84, step: 0.46 }, LOW = { ...BODY, height: 1.05 }, WALK = 1.5, RUN = 4, SPRINT = 5.8, GRAVITY = 15, JUMP = 5.6;
const lerp = (a, b, t) => a + (b - a) * t, towards = (a, b, most) => a + Math.max(-most, Math.min(most, b - a)), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export class Hero {
  constructor(solids, motion, at = { x: 0, y: 0, z: 0, yaw: 0 }) { this.solids = solids; this.motion = motion; this.combos = new Combos(); this.clock = 0; this.events = []; this.put(at); }
  put({ x, y = 0, z, yaw = 0 }) { this.p = { x, y, z }; this.yaw = yaw; this.vx = this.vz = this.vy = 0; this.onGround = true; this.show(); }
  get speed() { return Math.hypot(this.vx, this.vz); }
  get body() { return this.motion.rolling ? LOW : BODY; }
  show() { const m = this.motion; m.position.set(this.p.x, this.p.y, this.p.z); m.yaw = this.yaw; m.grounded = this.onGround; m.vy = this.vy; }

  // input: { x, z: where to go in the world, 0 to 1; run, walk, guard: held; roll, jump: pressed just now;
  // press: B.square or B.triangle pressed just now; held: directions held as bits of B; move: a move by name }
  update(dt, time, input, floorAt = (x, z, y) => this.solids.ground({ x, y, z }, { radius: 0.08, step: 0 })) {
    this.clock += dt;
    const m = this.motion, go = Math.min(1, Math.hypot(input.x, input.z)), heading = go > 0.1 ? Math.atan2(input.x, input.z) : this.yaw;
    if (input.move) { if (go > 0.1) this.yaw = heading; m.attack(input.move, input.urgent); }
    if (input.press) {
      const hit = this.combos.press(input.press, input.held ?? 0, this.clock, { air: !this.onGround, roll: m.rolling, guard: m.sword.guarding, busy: m.attacking });
      if (hit) { if (go > 0.1 && !m.attacking) this.yaw = heading; m.attack(hit.move, hit.urgent); }
    }
    m.guard(!!input.guard);
    if (input.roll && this.onGround && m.roll()) this.yaw = heading;
    if (input.jump && this.onGround && !m.rolling && !m.attacking) { this.vy = JUMP; this.onGround = false; }

    // where he wants to go: a cut carries him by itself, a roll straight on, otherwise as the keys say
    let tx = 0, tz = 0, grip = go > 0.1 ? 11 : 9; const s = Math.sin(this.yaw), c = Math.cos(this.yaw), before = this.yaw;
    if (m.rolling) { tx = s * 6; tz = c * 6; grip = 90; }
    else if (m.attacking) { grip = 60; if (go > 0.1 && m.sword.t < 0.12) this.yaw += Math.max(-9 * dt, Math.min(9 * dt, wrap(heading - this.yaw))); }
    else if (!m.resting && !m.bow) {
      const top = go * (input.walk ? WALK : input.run ? SPRINT : RUN); tx = Math.sin(heading) * top; tz = Math.cos(heading) * top;
      if (!this.onGround) grip = 4;
      if (go > 0.1) { const turn = (this.onGround ? lerp(9, 6, Math.min(1, this.speed / RUN)) : 4) * dt; this.yaw += Math.max(-turn, Math.min(turn, wrap(heading - this.yaw))); }
    }
    this.vx = towards(this.vx, tx, grip * dt * (Math.abs(tx - this.vx) > 3 ? 1.6 : 1)); this.vz = towards(this.vz, tz, grip * dt * (Math.abs(tz - this.vz) > 3 ? 1.6 : 1));
    const x = this.p.x, z = this.p.z, lunge = m.lunge, slide = m.slide;
    this.solids.walk(this.p, (this.vx + s * lunge + c * slide) * dt, (this.vz + c * lunge - s * slide) * dt, this.body);
    // what a wall takes away is gone: he does not run on the spot
    const real = Math.hypot(this.p.x - x, this.p.z - z) / dt;
    if (!m.attacking && real < this.speed * 0.8) { const k = real / (this.speed || 1); this.vx *= k + (1 - k) * 0.5; this.vz *= k + (1 - k) * 0.5; }

    const was = this.p.y, floor = this.solids.ground(this.p, this.onGround ? this.body : { ...this.body, step: 0.12 });
    if (this.onGround) {
      if (this.p.y - floor > 0.5) { this.onGround = false; this.vy = 0; } else { this.p.y = towards(this.p.y, floor, (floor > this.p.y ? 3.4 : 4.5) * dt); this.vy = 0; }
    } else {
      this.vy -= GRAVITY * dt; const roof = this.solids.ceiling(this.p, BODY) - BODY.height; this.p.y += this.vy * dt;
      if (this.vy > 0 && this.p.y > roof) { this.p.y = Math.max(floor, roof); this.vy = 0; }
      if (this.p.y <= floor) { this.p.y = floor; this.onGround = true; m.grounded = true; m.land(Math.min(0.5, -this.vy * 0.05)); this.vy = 0; }
    }
    // lower down, an edge he could step on a moment ago is a wall: it pushes him clear, or he stays up
    if (this.p.y < was && this.solids.depth(this.p, this.body) > 0) { this.solids.walk(this.p, 0, 0, this.body); if (this.onGround && this.solids.depth(this.p, this.body) > 0.004) this.p.y = was; }

    this.show();
    m.speed = m.attacking ? 0 : Math.min(this.speed, Math.max(real, 0.1) * 1.15); m.turn = wrap(this.yaw - before) / dt;
    { const free = !m.attacking && !m.rolling && !m.resting && !m.bow, a = this.yaw, cs = Math.cos(a), sn = Math.sin(a); m.want.set(free ? tx * cs - tz * sn : 0, 0, free ? tx * sn + tz * cs : 0); m.heading = free && go > 0.1 ? wrap(heading - a) : 0; }
    const low = m.rolling; m.update(dt, time, floorAt);
    // out of a roll he stands up: what was over him is now beside him
    if (low && !m.rolling) this.solids.walk(this.p, 0, 0, BODY);
    this.events = m.sword.events.splice(0);
  }
}
