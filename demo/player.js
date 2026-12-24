// The ronin: what the keys make him do, and which clip shows it. No graphics in here.
const BODY = { radius: 0.32, height: 1.84, step: 0.46 }, LOW = { ...BODY, height: 1.05 };
const WALK = 1.5, RUN = 4.8, SPRINT = 7, GRAVITY = 15, JUMP = 5.4;
const COMBO = ['cut_1', 'cut_2', 'cut_3'], LINK = { cut_1: 0.5, cut_2: 0.5, cut_3: 0.78, draw: 0.95, thrust: 0.55 };
const towards = (a, b, most) => a + Math.max(-most, Math.min(most, b - a));
const turnTo = (a, b, most) => { const d = Math.atan2(Math.sin(b - a), Math.cos(b - a)); return a + Math.max(-most, Math.min(most, d)); };

export class Player {
  constructor(solids, clips, at = { x: 0, y: 0, z: 0, yaw: 0 }) {
    this.solids = solids; this.clips = clips;
    this.p = { x: at.x, y: at.y ?? 0, z: at.z }; this.yaw = at.yaw ?? 0;
    this.vx = 0; this.vz = 0; this.vy = 0; this.onGround = true; this.armed = false;
    this.act = null; this.wish = {}; this.clip = 'idle'; this.time = 0; this.fade = 0.15; this.cuts = 0;
  }

  get body() { return this.act?.name === 'roll' ? LOW : BODY; }
  get speed() { return Math.hypot(this.vx, this.vz); }

  start(name, extra = {}) { this.act = { name, t: 0, ...extra }; this.show(name, name === 'roll' ? 0.08 : 0.1, 0); }
  show(name, fade, time) { if (this.clip === name && time === undefined) return; this.clip = name; this.fade = fade; if (time !== undefined || !this.clips[name].loop) this.time = time ?? 0; this.turnedOver = (this.turnedOver ?? 0) + 1; }

  // input: { x, z: where to go in the world, 0 to 1; run, walk, block: held; cut, thrust, roll, jump, draw: pressed just now }
  update(dt, input) {
    for (const k of ['cut', 'thrust', 'roll', 'jump', 'draw']) this.wish[k] = input[k] ? 0.28 : Math.max(0, (this.wish[k] ?? 0) - dt);
    const want = (k) => (this.wish[k] > 0 ? ((this.wish[k] = 0), true) : false);
    const go = Math.min(1, Math.hypot(input.x, input.z)), heading = go > 0.1 ? Math.atan2(input.x, input.z) : this.yaw;
    let tx = 0, tz = 0, grip = 16, rate = 1;
    const a = this.act, info = a && this.clips[a.name];

    if (a) {
      a.t += dt * (a.rate ?? 1);
      if (a.name === 'roll') {
        const v = 5.6 * Math.max(0, 1 - Math.max(0, a.t / info.seconds - 0.62) * 2.6);
        tx = Math.sin(this.yaw) * v; tz = Math.cos(this.yaw) * v; grip = 60;
        // he only gets up where there is room for him
        if (a.t >= info.seconds * 0.86) { if (this.solids.depth(this.p, BODY) <= 0.004 && this.solids.ceiling(this.p, BODY) - this.p.y >= BODY.height) this.act = null; else a.t = info.seconds * 0.86; }
      } else if (a.name === 'block') {
        if (input.block && a.t > 0.42) a.t = 0.42;
        if (a.t >= info.seconds) this.act = null;
      } else if (LINK[a.name]) {
        // a small step into the cut
        const lunge = a.name !== 'draw' && a.t > 0.18 && a.t < 0.42 ? 1.5 : 0;
        tx = Math.sin(this.yaw) * lunge; tz = Math.cos(this.yaw) * lunge; grip = 40;
        if (a.t < 0.15 && go > 0.1) this.yaw = turnTo(this.yaw, heading, 9 * dt);
        if (a.t >= LINK[a.name]) {
          const next = COMBO[(COMBO.indexOf(a.name) + 1) % 3];
          this.armed = true;
          if (want('cut')) { if (go > 0.1) this.yaw = turnTo(this.yaw, heading, 1.2); this.start(next); this.cuts++; }
          else if (want('thrust')) this.start('thrust');
          else if (want('roll')) { this.yaw = heading; this.start('roll', { rate: 1.6 }); }
          else if (go > 0.1 || input.block || a.t >= info.seconds) this.act = null;
        }
      } else if (a.t >= (a.until ?? info.seconds)) { if (a.name === 'sheathe') this.armed = false; this.act = null; }
    }

    if (!this.act) {
      const top = !go ? 0 : (input.walk ? WALK : input.run ? SPRINT : RUN) * go;
      tx = Math.sin(heading) * top; tz = Math.cos(heading) * top;
      if (!this.onGround) grip = 4;
      if (go > 0.1) this.yaw = turnTo(this.yaw, heading, (this.onGround ? 11 : 4) * dt);
      if (this.onGround) {
        if (want('roll')) { this.yaw = heading; this.start('roll', { rate: 1.6 }); }
        else if (want('jump')) { this.vy = JUMP; this.onGround = false; }
        else if (want('cut')) { this.start(this.armed ? 'cut_1' : 'draw'); this.cuts++; }
        else if (want('thrust')) this.start(this.armed ? 'thrust' : 'draw');
        else if (want('draw')) this.start(this.armed ? 'sheathe' : 'draw');
        else if (input.block && this.armed) this.start('block');
      }
    }

    this.vx = towards(this.vx, tx, grip * dt * (Math.abs(tx - this.vx) > 3 ? 1.6 : 1)); this.vz = towards(this.vz, tz, grip * dt * (Math.abs(tz - this.vz) > 3 ? 1.6 : 1));
    const x = this.p.x, z = this.p.z;
    this.solids.walk(this.p, this.vx * dt, this.vz * dt, this.body);
    // what a wall takes away is gone: he does not run on the spot
    const real = Math.hypot(this.p.x - x, this.p.z - z) / dt;
    if (real < this.speed * 0.8) { const k = Math.max(real / (this.speed || 1), 0); this.vx *= k + (1 - k) * 0.5; this.vz *= k + (1 - k) * 0.5; }

    const before = this.p.y, floor = this.solids.ground(this.p, this.onGround ? this.body : { ...this.body, step: 0.12 });
    if (this.onGround) {
      // down a step he walks, off an edge he falls
      if (this.p.y - floor > 0.5) { this.onGround = false; this.vy = 0; } else { this.p.y = towards(this.p.y, floor, (floor > this.p.y ? 3.4 : 4.5) * dt); this.vy = 0; }
    } else {
      this.vy -= GRAVITY * dt;
      const roof = this.solids.ceiling(this.p, BODY) - BODY.height;
      this.p.y += this.vy * dt;
      if (this.vy > 0 && this.p.y > roof) { this.p.y = Math.max(floor, roof); this.vy = 0; }
      if (this.p.y <= floor) {
        this.p.y = floor; this.onGround = true;
        if (this.vy < -5.1 && !this.act && go < 0.1) this.start('jump_land', { rate: 1.5, until: 0.9 });
        this.vy = 0;
      }
    }

    // lower down, an edge he could step on a moment ago is a wall: it pushes him clear, or he stays up
    if (this.p.y < before && this.solids.depth(this.p, this.body) > 0) {
      this.solids.walk(this.p, 0, 0, this.body);
      if (this.onGround && this.solids.depth(this.p, this.body) > 0.004) this.p.y = before;
    }

    if (this.act) this.time = this.act.t;
    else if (!this.onGround) { this.show('jump_air', 0.14); this.time += dt; }
    else {
      const v = Math.min(this.speed, Math.max(real, 0.1) * 1.15), now = this.clip, slow = /walk/.test(now) ? 2.9 : 2.5, fast = now === 'sprint' ? 5.6 : 6;
      const name = v < 0.25 ? (this.armed ? 'guard' : 'idle') : v < slow ? (this.armed ? 'armed_walk' : 'walk') : this.armed ? 'armed_run' : v < fast ? 'run' : 'sprint';
      // walking and running keep step when one follows the other
      if (name !== now) { const old = this.clips[now], phase = old.speed && this.clips[name].speed ? (this.time % old.seconds) / old.seconds : 0; this.show(name, 0.18, phase * this.clips[name].seconds); }
      const natural = this.clips[name].speed;
      rate = natural ? Math.min(1.6, Math.max(0.7, v / natural)) : 1;
      this.time += dt * rate;
    }
    const long = this.clips[this.clip];
    this.showTime = long.loop ? this.time % long.seconds : Math.min(this.time, long.seconds);
  }
}
