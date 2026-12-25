// Moves a sword fighter: he walks, runs, stops and turns as recorded people do (steps.js), and cuts from hand-set keys (swordplay.js).
// Without a library of steps every step is computed from how fast he really goes.
// Works on any character of the pipeline.
//   const motion = createMotion(gltf.scene, stepsFile);
//       before anything else poses the bones; stepsFile: ArrayBuffer of steps.steps.bin, or nothing
//   motion.speed = 4.8; motion.yaw = ...; motion.position.set(...); motion.attack('slant'); motion.update(dt, time, floorAt);
// position is where he stands; motion.lunge and motion.slide say how fast a cut carries him forwards and to his left.
import * as THREE from 'three';
import {
  bladeOf,
  clearArms,
  facing,
  fist,
  grasp,
  learnFist,
  placeSword,
  reach,
  setWorld,
  spot,
  wearer,
} from './skeleton.js';
import { Steps } from './steps.js';
import { GUARD, SAYA, Sword } from './swordplay.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z),
  Q = () => new THREE.Quaternion(),
  TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)),
  lerp = (a, b, t) => a + (b - a) * t,
  smooth = (a, b, x) => {
    const t = clamp((x - a) / (b - a));
    return t * t * (3 - 2 * t);
  };
const HIP = 0.965,
  ROLL = 0.6; // the body the keys were written for: hips at 0.965 m, legs 0.9 m

class Spring {
  v = 0;
  x = 0;
  constructor(k, d, most) {
    Object.assign(this, { k, d, most });
  }
  update(dt, push, to = 0) {
    for (let left = Math.min(dt, 0.07); left > 0; left -= 1 / 120) {
      const h = Math.min(left, 1 / 120);
      this.v += ((to - this.x) * this.k - this.v * this.d + push) * h;
      this.x += this.v * h;
      if (Math.abs(this.x) > this.most) {
        this.x = Math.sign(this.x) * this.most;
        this.v *= -0.3;
      }
    }
    return this.x;
  }
}

// smooth curve through [q, value] pairs
function track(keys, q) {
  let i = 0;
  while (i < keys.length - 2 && q > keys[i + 1][0]) i++;
  const [a, b] = [keys[i], keys[i + 1]],
    pre = keys[i - 1] ?? a,
    post = keys[i + 2] ?? b,
    h = b[0] - a[0],
    u = clamp((q - a[0]) / h);
  const m0 = ((b[1] - pre[1]) / (b[0] - pre[0])) * h,
    m1 = ((post[1] - a[1]) / (post[0] - a[0])) * h,
    u2 = u * u,
    u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * a[1] + (u3 - 2 * u2 + u) * m0 + (3 * u2 - 2 * u3) * b[1] + (u3 - u2) * m1;
}
// the free leg while running: heel snaps up behind, knee drives through, foot reaches and drops
const RUN = {
  z: [
    [0, -1],
    [0.22, -1.12],
    [0.52, 0.05],
    [0.82, 1.2],
    [1, 1],
  ],
  y: [
    [0, 0.1],
    [0.24, 0.46],
    [0.52, 0.36],
    [0.82, 0.17],
    [1, 0],
  ],
  pitch: [
    [0, 0.95],
    [0.24, 1.45],
    [0.55, 0.5],
    [0.85, -0.3],
    [1, -0.12],
  ],
};
const WALK = {
  z: [
    [0, -1],
    [0.3, -0.62],
    [0.7, 0.72],
    [1, 1],
  ],
  y: [
    [0, 0.06],
    [0.3, 0.11],
    [0.65, 0.05],
    [0.85, 0.06],
    [1, 0],
  ],
  pitch: [
    [0, 0.6],
    [0.3, 0.42],
    [0.7, -0.15],
    [1, -0.28],
  ],
};

export class Motion {
  position = V();
  yaw = 0;
  speed = 0;
  turn = 0;
  phase = 0;
  vy = 0;
  grounded = true;
  resting = false;
  bow = 0;
  gaze = null;
  drift = V(); // how he moves without turning, in his own directions
  #idle = 0;
  #dip = 0;
  #impact = 0;
  #rest = 0;
  #air = 0;
  #fight = 0;
  #skid = 0;
  #roll = 1;
  #tuck = 0;
  #later = null;
  #gazed = 0;
  #glide = V();
  #feet = [0, 1].map(() => ({ at: V(), from: V(), yaw: 0, t: 1 }));
  #whipSide = new Spring(170, 12, 0.5);
  #whipBow = new Spring(150, 12, 0.35);

  want = V();
  heading = 0; // for the recorded steps: the speed he wants in his own directions, and how far he still has to turn
  #locks = [0, 1].map(() => ({ on: false, at: V(), off: V(), yaw: 0 }));
  #real = 0;
  #drive = V();

  constructor(hero, steps) {
    hero.position.set(0, 0, 0);
    hero.rotation.set(0, 0, 0);
    hero.updateWorldMatrix(true, true);
    this.hero = hero;
    const w = (this.w = wearer(hero));
    learnFist(w);
    this.b = w.bones;
    this.list = [...w.rest].filter(([o]) => !/^spring_/.test(o.name));
    // hanging cloth is set by cloth.js afterwards: while he is posed its bones are out of the way, or every turn would drag them all along
    this.bare = this.list
      .filter(([o]) => o.children.some((c) => /^spring_/.test(c.name)))
      .map(([o]) => ({ o, all: o.children, some: o.children.filter((c) => !/^spring_/.test(c.name)) }));
    const at = (n) => w.rest.get(w.bones[n]).at;
    this.hip0 = at('Hips').clone();
    this.leg = (at('LeftUpLeg').y - at('LeftFoot').y) / 0.85;
    this.ankle = at('LeftFoot').y;
    this.arm =
      (at('LeftArm').distanceTo(at('LeftForeArm')) + at('LeftForeArm').distanceTo(at('LeftHand')) + 0.07) / 0.6;
    if (steps) {
      this.steps = new Steps(
        steps,
        Object.fromEntries(this.list.map(([o, r]) => [o.name.replace(/^mixamorig:?/, ''), r.at])),
      );
    }
    this.root = new THREE.Object3D();
    this.root.rotation.order = 'YXZ';
    this.saya = new THREE.Object3D();
    this.root.add(this.saya);
    this.sword = new Sword(this.saya, this.root);
  }
  get attacking() {
    return this.sword.busy;
  }
  get rolling() {
    return this.#roll < 1;
  }
  get lunge() {
    return this.sword.lunge;
  }
  get slide() {
    return this.sword.slide;
  }
  attack(name, urgent) {
    if (this.rolling && !urgent) {
      this.#later = name;
      return;
    } // finishes the roll, then strikes out of it
    this.#roll = 1;
    if (this.grounded || name === 'comet') {
      this.resting = false;
      this.sword.attack(name, urgent);
    }
  }
  coil() {
    if (this.grounded) {
      this.resting = false;
      this.sword.coil();
    }
  }
  release() {
    this.sword.release();
  }
  guard(on, low) {
    if (this.grounded && !this.rolling) {
      if (on) this.resting = false;
      this.sword.guard(on, low);
    }
  }
  roll() {
    if (!this.grounded || this.rolling) return false;
    this.#roll = 0;
    this.resting = false;
    this.sword.tuck();
    return true;
  }
  land(force) {
    this.sword.touchdown();
    this.#impact = Math.max(this.#impact, 0.25 + force);
  }

  update(dt, time, floorAt = () => 0) {
    const soft = (rate) => 1 - Math.exp(-dt * rate),
      blade = this.sword.body,
      w = this.w,
      b = this.b,
      k = this.leg;
    const air = (this.#air = lerp(this.#air, this.grounded ? 0 : 1, soft(this.grounded ? 16 : 11))),
      leap = Math.max(air, smooth(0.12, 0.5, blade.hop));
    const rest = (this.#rest = lerp(this.#rest, this.resting ? 1 : 0, soft(4.5))),
      fight = (this.#fight = lerp(this.#fight, this.sword.busy ? 1 : 0, soft(this.sword.busy ? 26 : 7)));
    const glide = this.#glide.lerp(this.drift, soft(13)),
      across = Math.hypot(glide.x, glide.z),
      sliding = this.speed < 0.4 && across > 0.15;
    const v = sliding ? across : this.speed,
      way = sliding ? Math.atan2(glide.x, glide.z) : 0,
      ahead_ = Math.cos(way),
      across_ = Math.sin(way);
    if (this.rolling) this.#roll = Math.min(1, this.#roll + dt / ROLL);
    if (this.#later && this.#roll > 0.8) {
      const name = this.#later;
      this.#later = null;
      this.attack(name, true);
    }
    const q = this.#roll,
      tuck = (this.#tuck = q < 1 ? smooth(0, 0.2, q) * (1 - smooth(0.7, 1, q)) : 0),
      over = q < 1 ? smooth(0.02, 0.86, q) * TAU : 0;
    const move = (1 - tuck) * smooth(0.05, 1.3, v) * (1 - air) * (1 - fight),
      run = smooth(2.6, 5.2, v),
      go = run * move;
    this.pace = lerp(this.pace ?? 0, v, soft(6));
    const push = clamp((v - this.pace) * 0.1, -0.24, 0.26); // digs in at the start, leans back to stop
    this.#skid = lerp(this.#skid, smooth(0.8, 2.2, this.pace - v), soft(12));
    this.bank = lerp(this.bank ?? 0, clamp(this.turn * v * 0.026, -0.36, 0.36), soft(7));
    const stride = lerp(lerp(1.0, 1.45, smooth(0.4, 2, v)), 3.3, run) * (1 - 0.3 * Math.abs(across_)) * k,
      duty = lerp(0.62, 0.31, run);
    if (this.grounded) this.phase = (this.phase + (v / stride) * dt) % 1;
    this.#impact *= Math.exp(-dt * 7.5);
    this.#dip = lerp(this.#dip, this.#impact, soft(24));

    // standing still he breathes, shifts his weight and looks around
    this.#idle = v < 0.1 && this.grounded && !this.sword.drawn && !this.resting ? this.#idle + dt : 0;
    const calm = smooth(0.4, 1.6, this.#idle),
      tired = 1 + smooth(3, 6, this.pace) * 1.5,
      breath = Math.sin(time * 1.5 * tired) * (1 - move) * tired,
      shift = Math.sin(time * 0.42) * 0.035 * calm;
    const glance = calm * Math.sin(time * 0.53) * 0.5 * smooth(0.2, 0.8, Math.abs(Math.sin(time * 0.21)));
    // the left foot lands in front at 0; `mid` peaks whenever a foot is right under him
    const c = this.phase * TAU,
      mid = Math.cos((c - Math.PI * duty) * 2),
      side = Math.cos(c - Math.PI * duty),
      rising = smooth(-3, 4, this.vy);
    this.root.position.copy(this.position);
    this.root.position.y += blade.hop;
    this.root.rotation.set(blade.flip + over, this.yaw + blade.spin + tuck * 0.35, tuck * 0.3);
    const belt = over ? 0.5 : 1;
    if (blade.flip || over) this.root.position.add(V(0, belt, 0).sub(V(0, belt, 0).applyEuler(this.root.rotation))); // somersaults turn around the belt
    this.root.updateMatrixWorld();
    // the spine follows the blade a beat late and swings past it, like a whip
    const heat = this.sword.busy && !this.sword.guarding ? 1 : 0,
      bend = this.#whipSide.update(dt, 0, -this.sword.dir.x * 0.34 * heat),
      bow = this.#whipBow.update(dt, 0, -this.sword.dir.y * 0.2 * heat);
    const alive = this.sword.ready && !this.sword.busy ? (1 - move) * (1 - air) : 0,
      bounce = Math.sin(time * 3.4) * alive,
      rock = Math.sin(time * 1.7) * alive;
    const lean =
      0.05 * move * ahead_ +
      go * ahead_ * (0.33 - 0.045 * mid) +
      push * (1 - fight) +
      this.#dip * 0.4 +
      rest * 0.04 +
      air * lerp(0.24, 0.05, rising) -
      this.#skid * 0.18 +
      tuck * 0.5;
    // walking rises over the standing leg; running sinks onto it and flies between steps
    const bob =
      move * lerp(0.018, -0.052, run) * mid -
      lerp(0.02, 0.055, run) * move +
      breath * 0.004 +
      bounce * 0.014 -
      alive * 0.03 -
      this.#dip * 0.42 -
      blade.drop -
      this.#skid * 0.1;
    const hip = V(
      side * 0.026 * move * (1 - run * 0.4) - this.bank * 0.12 + shift + rock * 0.022,
      lerp(HIP + bob, 0.34 + breath * 0.003, rest),
      -go * 0.05 - rest * 0.06 - blade.drop * 0.16 - this.bow * 0.13,
    );
    hip.lerp(V(0, 0.56, -0.08), tuck).lerp(V(0, 0.4, -0.08), blade.kneel);
    const twist =
      -Math.cos(c) * move * lerp(0.12, 0.3, run) * ahead_ +
      clamp(Math.abs(way) > 1.8 ? Math.sin(way) * 0.2 : way * 0.4, -0.5, 0.5) * move +
      rock * 0.05 +
      this.sword.hips * 0.6;
    const euler = (x, y, z) => new THREE.Euler(x, y, z, 'YXZ'),
      turned = (e) => Q().setFromEuler(e);
    const H = euler(
        lean * 0.45 + blade.pitch * 0.35 + this.bow * 0.42,
        twist,
        this.bank * 0.5 - side * 0.05 * move + shift * 0.8 - bend * 0.35,
      ),
      hipTurn = turned(H);
    const chestTurn = turned(
      euler(
        lean + breath * 0.012 + bounce * 0.012 + this.bow * 0.95 + blade.pitch + tuck * 0.75 + bow,
        Math.cos(c) * move * lerp(0.1, 0.24, run) + blade.yaw - rock * 0.04,
        this.bank * 0.9 - shift * 1.1 + side * 0.03 * move + bend,
      ),
    );
    this.look = lerp(this.look ?? 0, clamp(this.turn * 0.14, -0.6, 0.6) + glance, soft(5));
    if (this.gaze) {
      const to = Math.atan2(this.gaze.x - this.position.x, this.gaze.z - this.position.z) - this.root.rotation.y;
      this.#gazed = lerp(
        this.#gazed,
        clamp(Math.atan2(Math.sin(to), Math.cos(to)), -0.9, 0.9) * (this.sword.turning || tuck ? 0 : 1),
        soft(12),
      );
    } else this.#gazed = lerp(this.#gazed, 0, soft(5));
    const headTurn = turned(
      euler(
        this.bow * 0.8 +
          0.06 +
          lean * 0.15 +
          blade.pitch * 0.25 +
          breath * 0.01 +
          rest * 0.12 -
          air * 0.1 +
          tuck * 0.55 -
          blade.kneel * 0.2,
        this.look + this.#gazed,
        this.bank * 0.3 - bend * 0.4,
      ),
    );

    // recorded people carry him whenever he is on his feet and not in the middle of a cut
    const calmBlade = this.sword.drawn && !this.sword.busy ? 1 - smooth(0.3, 1.2, v) : 0,
      mine = this.steps
        ? (1 - fight) *
          (1 - leap) *
          (1 - tuck) *
          (1 - rest) *
          (1 - blade.kneel) *
          (1 - smooth(0, 0.5, this.bow)) *
          (1 - calmBlade)
        : 0;
    this.#real = lerp(this.#real, mine, dt > 0 ? soft(mine < this.#real ? 20 : 9) : 0);
    const M = this.#real,
      S0 = this.steps;
    if (S0 && dt > 0) {
      this.#drive.set(sliding ? glide.x : 0, 0, sliding ? glide.z : this.speed);
      S0.update(dt, {
        x: this.#drive.x,
        z: this.#drive.z,
        toX: this.want.x,
        toZ: this.want.z,
        turn: this.turn,
        toTurn: this.heading,
      });
    }

    // ---------- onto the bones, first as if he stood at the middle of the world looking forward
    const hero = this.hero,
      set = (n, q) => setWorld(b[n], q.multiply(w.rest.get(b[n]).world));
    hero.position.set(0, 0, 0);
    hero.quaternion.identity();
    for (const p of this.bare) p.o.children = p.some;
    for (const [o, r] of this.list) {
      o.position.copy(r.p);
      o.quaternion.copy(r.q);
    }
    b.Hips.position.copy(
      b.Hips.parent.worldToLocal(
        hip
          .clone()
          .sub(V(0, HIP, 0))
          .multiplyScalar(k)
          .add(this.hip0),
      ),
    );
    hero.updateWorldMatrix(false, true);
    set('Hips', hipTurn.clone());
    set('Spine', hipTurn.clone().slerp(chestTurn, 0.34));
    set('Spine1', hipTurn.clone().slerp(chestTurn, 0.68));
    set('Spine2', chestTurn.clone());
    set('Neck', chestTurn.clone().slerp(headTurn, 0.5));
    set('Head', headTurn.clone());
    const taken = (n) => S0.pose[S0.index[n]],
      mix = (n, k) => setWorld(b[n], facing(b[n]).slerp(taken(n).clone().multiply(w.rest.get(b[n]).world), k)),
      heavy = turned(euler(clamp(push * 0.55 - this.#skid * 0.1, -0.16, 0.16), 0, this.bank * 0.55)),
      at0 = [],
      turn0 = [];
    if (M > 0.001) {
      // weight: he leans into a start and into a curve, back when he stops
      const hipAt = S0.hip.clone();
      hipAt.x += this.bank * -0.05;
      b.Hips.position.copy(b.Hips.parent.worldToLocal(spot(b.Hips).lerp(hipAt, M)));
      b.Hips.updateWorldMatrix(false, true);
      for (const n of ['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head']) mix(n, M);
      const share = Q().slerp(heavy, M);
      for (const n of ['Spine', 'Spine1', 'Spine2']) setWorld(b[n], Q().slerp(share, 0.5).multiply(facing(b[n])));
      // he looks where he is going, and holds his head level
      const see = clamp(this.heading * 0.45 + this.look + this.#gazed, -0.9, 0.9) * M;
      setWorld(b.Neck, turned(euler(0, see * 0.4, 0)).multiply(facing(b.Neck)));
      setWorld(b.Head, turned(euler(0, see * 0.6, 0)).multiply(facing(b.Head)));
    }

    for (let i = 0; i < 2; i++) {
      const s = i ? -1 : 1,
        S = i ? 'Right' : 'Left',
        p = (this.phase + i * 0.5) % 1,
        A = (((stride / k) * duty) / 2) * smooth(0, 0.9, v),
        target = V(s * lerp(0.115, 0.055, run), 0, 0);
      let pitch,
        toe = 0;
      if (p < duty) {
        // planted: moves back exactly as fast as the body moves forward
        const q = p / duty;
        target.z = lerp(A, -A, q);
        pitch = lerp(lerp(-0.28, -0.12, run), 0, smooth(0, 0.2, q)) + smooth(0.55, 1, q) * lerp(0.6, 0.95, run);
        toe = smooth(0.55, 1, q);
        target.y = smooth(0.6, 1, q) * lerp(0.06, 0.1, run);
      } else {
        const q = (p - duty) / (1 - duty);
        target.z = A * lerp(track(WALK.z, q), track(RUN.z, q), run);
        target.y = lerp(track(WALK.y, q), track(RUN.y, q), run);
        pitch = lerp(track(WALK.pitch, q), track(RUN.pitch, q), run);
        toe = 1 - smooth(0, 0.3, q);
      }
      target.x += target.z * across_ + Math.abs(across_) * s * 0.05;
      target.z *= ahead_;
      pitch *= lerp(0.45, 1, Math.abs(ahead_)) * (ahead_ < 0 ? 0.6 : 1);
      target.z -= go * 0.09 * ahead_;
      // standing or fighting: feet stay planted in the world and step when the body has moved on
      const local = (p) => p.multiplyScalar(k),
        ready = Math.max(fight, this.sword.drawn ? 0.55 : 0),
        wide = 1 + blade.drop * 1.5,
        front = s === this.sword.lead ? 1 : -1,
        f = this.#feet[i],
        other = this.#feet[1 - i];
      const wish = this.root.localToWorld(
        local(V(s * lerp(0.115, 0.15 * wide, ready), 0, lerp(s * 0.05, (front > 0 ? 0.32 : -0.34) * wide, ready))),
      );
      if (move > 0.6 || leap > 0.3 || this.sword.turning || f.at.distanceTo(wish) > 1.2) {
        f.at.copy(this.root.localToWorld(local(target.clone()))).lerp(wish, 1 - Math.min(move, 1));
        f.yaw = this.root.rotation.y;
        f.t = 1;
      } else if (
        f.t >= 1 &&
        other.t > 0.55 &&
        Math.hypot(f.at.x - wish.x, f.at.z - wish.z) + Math.abs(Math.sin(f.yaw - this.yaw)) * 0.2 > 0.13
      ) {
        f.from.copy(f.at);
        f.t = 0;
      }
      if (f.t < 1) {
        f.t = Math.min(1, f.t + dt / lerp(0.26, 0.11, fight));
        f.at.lerpVectors(f.from, wish, f.t * f.t * (3 - 2 * f.t));
        f.yaw = this.yaw;
      }
      const stand = this.root.worldToLocal(f.at.clone()).multiplyScalar(1 / k);
      stand.y = (f.t < 1 ? Math.sin(Math.PI * f.t) * 0.07 : 0) - blade.hop * (1 - leap);
      target.lerp(stand, 1 - move);
      pitch = pitch * move + (1 - move) * (f.t < 1 ? 0.25 * Math.sin(Math.PI * f.t) : front < 0 ? ready * 0.35 : 0);
      const off = f.yaw - this.yaw - blade.spin,
        turnOut =
          clamp(Math.atan2(Math.sin(off), Math.cos(off)), -0.7, 0.7) * (1 - move) +
          s * lerp(0.12, front > 0 ? 0.05 : 0.55, ready * (1 - move));
      if (rest > 0.01) {
        target.lerp(V(s * 0.1, 0.0, -0.3), rest);
        pitch = lerp(pitch, 1.15, rest);
      }
      if (blade.kneel) {
        target.lerp(i ? V(-0.13, 0.03, -0.42) : V(0.19, 0, 0.26), blade.kneel);
        pitch = lerp(pitch, i ? 1.1 : 0, blade.kneel);
      }
      if (leap < 0.98) {
        const world = this.root.localToWorld(local(target.clone()));
        target.y +=
          (clamp(floorAt(world.x, world.z, this.position.y + 0.4) - this.position.y, -0.3, 0.38) / k) * (1 - leap);
      }
      // in the air: lead knee up while rising, both feet reaching for the ground while falling
      const lead = blade.hop > 0.1 || this.sword.move === 'comet' ? front : this.phase < 0.5 === (i === 0) ? 1 : -1,
        up = blade.hop > 0.1 ? 1 : rising;
      if (leap > 0.01) {
        target.lerp(
          lead > 0
            ? V(s * 0.1, lerp(0.075, 0.435, up), lerp(0.2, 0.3, up))
            : V(s * 0.1, lerp(0.015, 0.275, up), lerp(-0.12, -0.46, up)),
          leap,
        );
        pitch = lerp(pitch, lead > 0 ? 0.1 : lerp(0.5, 1.2, up), leap);
      }
      if (tuck) {
        target.lerp(V(s * 0.1, 0.315, 0.24), tuck);
        pitch = lerp(pitch, 0.5, tuck);
      }
      const foot = b[`${S}Foot`],
        bones = [b[`${S}UpLeg`], b[`${S}Leg`], foot];
      // he is a little wider built than the body the steps were written for
      const goal = V(target.x * k + s * 0.03, target.y * k + this.ankle, target.z * k),
        pole = V(s * lerp(0.16, 0.4, Math.max(rest, ready * 0.6)), rest * -0.35 - i * blade.kneel, 1);
      let ball = null;
      if (M > 0.001) {
        // the recorded foot, its step as long as his speed asks for. While it carries him it stays where it stands in the world
        const built = (n) => w.rest.get(b[n]).at,
          p = S0.hip.clone().add(
            built(S + 'UpLeg')
              .clone()
              .sub(built('Hips'))
              .applyQuaternion(taken('Hips')),
          ),
          knee = p.clone().add(
            built(S + 'Leg')
              .clone()
              .sub(built(S + 'UpLeg'))
              .applyQuaternion(taken(S + 'UpLeg')),
          ),
          at = knee.clone().add(
            built(S + 'Foot')
              .clone()
              .sub(built(S + 'Leg'))
              .applyQuaternion(taken(S + 'Leg')),
          );
        const bent = knee.clone().sub(p.clone().add(at).multiplyScalar(0.5));
        if (bent.z < 0.02) bent.z = 0.02;
        at.x = S0.hip.x + (at.x - S0.hip.x) * (sliding ? S0.stride : 1) + s * 0.022;
        at.z = S0.hip.z + (at.z - S0.hip.z) * S0.stride;
        at.y = Math.max(at.y, this.ankle * 0.8);
        const lock = this.#locks[i],
          out = this.root.localToWorld(at.clone()),
          hold = S0.planted[i] && M > 0.6 && this.grounded;
        if (hold && !lock.on) {
          lock.on = true;
          lock.at.copy(out).add(lock.off);
        } else if (lock.on && (!hold || lock.at.distanceTo(out) > 0.17)) {
          lock.on = false;
          lock.off.copy(lock.at).sub(out);
        }
        if (lock.on) {
          lock.at.y = out.y;
          out.copy(lock.at);
          lock.off.copy(lock.at).sub(this.root.localToWorld(at.clone()));
        } else {
          lock.off.multiplyScalar(Math.exp(-dt * 11));
          out.add(lock.off);
        }
        const own = this.root.worldToLocal(out.clone());
        own.y += clamp(floorAt(out.x, out.z, this.position.y + 0.4) - this.position.y, -0.3, 0.38) * 1;
        goal.lerp(own, M);
        pole.normalize().lerp(bent.normalize(), M);
        ball = taken(S + 'Foot');
      }
      reach(...bones, goal, pole);
      setWorld(
        foot,
        turned(euler(pitch, turnOut, 0))
          .slerp(ball ?? Q(), ball ? M : 0)
          .multiply(w.rest.get(foot).world),
      );
      if (ball)
        setWorld(
          b[`${S}ToeBase`],
          facing(b[`${S}ToeBase`]).slerp(
            taken(S + 'ToeBase')
              .clone()
              .multiply(w.rest.get(b[`${S}ToeBase`]).world),
            M,
          ),
        );
      if (pitch > 0 && M < 0.5)
        setWorld(
          b[`${S}ToeBase`],
          turned(
            euler(pitch * (1 - 0.8 * Math.max(toe * move, (1 - move) * (1 - leap) * (1 - rest * 0.6))), turnOut, 0),
          ).multiply(w.rest.get(b[`${S}ToeBase`]).world),
        );
    }

    // ---------- sword: the keys say where it is seen from the old body's shoulders; it goes to the same place seen from his own
    const chest = V(0, 0.15, 0).applyEuler(H).add(hip),
      oldShoulders = V(0, 0.34, 0).applyQuaternion(chestTurn).add(chest),
      shoulders = spot(b.LeftArm).add(spot(b.RightArm)).multiplyScalar(0.5);
    const place = (p) => p.clone().sub(oldShoulders).multiplyScalar(this.arm).add(shoulders);
    const back = (p) =>
      p
        .clone()
        .sub(shoulders)
        .multiplyScalar(1 / this.arm)
        .add(oldShoulders);
    const r = w.rest.get(b.sword),
      pull = blade.pull,
      go2 = Math.cos(c) * go;
    // the left hand draws the scabbard back and turns it as the blade leaves or returns
    b.sheath.position.copy(w.rest.get(b.sheath).p);
    b.sheath.quaternion.copy(w.rest.get(b.sheath).q);
    const lean2 = turned(euler(pull * 0.2 - go * 0.1, -pull * 0.18 - go2 * 0.06, 0));
    setWorld(b.sheath, hipTurn.clone().multiply(lean2).multiply(w.rest.get(b.sheath).world));
    const along = spot(b.sheathtip).sub(spot(b.sheath)).normalize();
    b.sheath.position.copy(b.sheath.parent.worldToLocal(spot(b.sheath).addScaledVector(along, pull * 0.1)));
    b.sheath.updateWorldMatrix(false, true);
    b.sword.position.copy(r.p);
    b.sword.quaternion.copy(r.q);
    setWorld(b.sword, hipTurn.clone().multiply(lean2).multiply(r.world));
    const home = bladeOf(w);
    home.guard = spot(b.sheath);
    // the sword's own reckoning asks where the scabbard is: its mouth and which way it lies
    const out = home.dir.clone().negate(),
      mouth = back(home.guard);
    this.saya.position.copy(mouth).addScaledVector(out, -SAYA / 2);
    this.saya.quaternion.setFromRotationMatrix(new THREE.Matrix4().lookAt(out, V(), V(0, 1, 0)));
    this.root.updateMatrixWorld(true);
    this.sword.update(dt);
    const inside = this.sword.move ? smooth(0, 1, this.sword.home) : 1,
      hand = place(this.sword.hand),
      dir = this.sword.dir.clone().normalize();
    const guard = hand
        .clone()
        .addScaledVector(dir, GUARD)
        .lerp(home.guard.clone().addScaledVector(out, this.sword.out), inside),
      edge = this.sword.edge.clone().lerp(home.edge, inside);
    // no arm is longer than it is
    const far = spot(b.RightArm),
      most = this.arm * 0.6 * 0.985,
      grip = guard.clone().addScaledVector(dir, -GUARD).sub(far);
    if (this.sword.reach > 0.5 && grip.length() > most) guard.addScaledVector(grip, most / grip.length() - 1);
    placeSword(
      w,
      guard,
      inside > 0.5
        ? home.dir
            .clone()
            .lerp(dir, 1 - inside)
            .normalize()
        : dir.lerp(home.dir, inside).normalize(),
      edge.normalize(),
    );

    // ---------- arms
    const swing = Math.cos(c) * move,
      grab = this.sword.reach,
      neck = V(0, 0.5, 0.012).applyQuaternion(chestTurn).add(chest);
    for (let i = 1; i >= 0; i--) {
      const s = i ? -1 : 1,
        S = i ? 'Right' : 'Left',
        free = i ? 1 - grab : rest;
      const target = i ? V(-0.29, 0.86 + Math.abs(swing) * 0.02, 0.04 + swing * 0.2) : V(0.15, 0.42, 0.2);
      if (i)
        target
          .lerp(V(-0.27 + swing * 0.09, 1.08 + swing * 0.13, 0.04 + swing * 0.34), run)
          .add(V(0, bob, lean * 0.35))
          .lerp(V(-0.56, lerp(1.15, 1.32, rising), -0.08), air)
          .lerp(V(-0.15, 0.42, 0.2), rest);
      else if (blade.kneel) target.set(0.3, 0.07, 0.42);
      if (tuck) target.lerp(V(s * 0.2, 0.74, 0.34), tuck);
      const upper = b[`${S}Arm`],
        fore = b[`${S}ForeArm`],
        wrist = b[`${S}Hand`],
        shoulder = spot(upper),
        goal = place(target),
        high = smooth(shoulder.y + 0.02, shoulder.y + 0.3, goal.y);
      reach(
        upper,
        fore,
        wrist,
        goal.addScaledVector(goal.clone().sub(shoulder).normalize(), -0.07),
        V(s * lerp(lerp(0.75, 0.4, go), 1.3, high), lerp(-0.2, 0.35, high), lerp(-1, -0.15, high)),
      );
      wrist.quaternion.copy(w.rest.get(wrist).q);
      wrist.updateWorldMatrix(false, true);
      // arms swing as the recorded ones do, except the one that holds the sword
      const swings = M * (i ? 1 - grab : 1);
      if (swings > 0.001) for (const n of ['Shoulder', 'Arm', 'ForeArm', 'Hand']) mix(S + n, swings);
      clearArms(w, S, (i ? free : 1) * (1 - rest) * (1 - tuck));
      if (i) {
        grasp(w, 'Right', GUARD, grab);
        fist(w, 'Right', Math.max(grab, 0.3 + run * 0.35));
      } else {
        // the left hand holds the scabbard, or joins the right on the grip
        const hold =
            (1 - rest) *
            (1 - blade.kneel) *
            (1 - tuck) *
            (1 - M * (this.sword.drawn ? 0.25 : 0.55 + 0.45 * smooth(1.8, 3, v))),
          two = clamp(blade.two),
          g = w.grips.Left,
          turn = facing(wrist);
        const at = home.guard
          .clone()
          .addScaledVector(home.dir, 0.075)
          .sub(g.at.clone().applyQuaternion(turn).multiplyScalar(0.8));
        reach(
          upper,
          fore,
          wrist,
          spot(wrist).lerp(at, hold),
          spot(fore)
            .sub(shoulder)
            .add(V(0.25, 0, -0.15)),
        );
        grasp(w, 'Left', GUARD + 0.12, two);
        fist(w, 'Left', Math.max(two, 0.75 * hold, 0.3));
      }
    }
    // and now to where he really is
    for (const p of this.bare) p.o.children = p.all;
    this.root.updateMatrixWorld();
    this.root.matrixWorld.decompose(hero.position, hero.quaternion, V());
    hero.updateWorldMatrix(false, true);
  }

  // where the blade is in the world: guard and point
  blade() {
    const { guard, dir } = bladeOf(this.w);
    return { guard, tip: guard.clone().addScaledVector(dir, 0.72), dir };
  }
}
export const createMotion = (hero, steps) => new Motion(hero, steps);
