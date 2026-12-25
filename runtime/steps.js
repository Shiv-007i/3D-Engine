// Walking, running, stopping and turning like a real person: motion matching.
// Ten times a second it looks through a few minutes of recorded people for the moment that fits best to how he stands now and to where he
//     wants to go,
// jumps there, and lets the difference die away on a spring. After "Learned Motion Matching" and orangeduck's example code (MIT License,
//     Copyright (c) 2021 Daniel Holden).
//   const steps = new Steps(await (await fetch('/steps/steps.steps.bin')).arrayBuffer(), places);      places: where the joints were built, by name
//   steps.update(dt, { x, z, toX, toZ, turn, toTurn });
//       speeds now and wanted in m/s, seen from him; turning now in rad/s and how far he still has to turn
import * as THREE from 'three';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z),
  Q = () => new THREE.Quaternion(),
  clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const AHEAD = [10, 20, 30],
  WEIGHT = [
    ...Array(6).fill(0.75),
    ...Array(6).fill(1),
    ...Array(3).fill(1),
    ...Array(6).fill(1.15),
    ...Array(6).fill(1.4),
  ],
  SIZE = WEIGHT.length;
const SEARCH = 0.1,
  HALF = 0.09; // seconds between searches; how fast a jump dies away

// a value on a spring that only wants to be 0
const damp = (half, dt) => {
  const y = (4 * 0.69314718) / half / 2,
    e = Math.exp(-y * dt);
  return (x, v) => {
    const j = v + x * y;
    return [e * (x + j * dt), e * (v - j * y * dt)];
  };
};
const log = (q, out) => {
  const s = q.w < 0 ? -1 : 1,
    l = Math.hypot(q.x, q.y, q.z),
    a = l < 1e-8 ? 2 : (2 * Math.atan2(l, q.w * s)) / l;
  return out.set(q.x * s * a, q.y * s * a, q.z * s * a);
};
const exp = (v, out) => {
  const a = v.length(),
    s = a < 1e-8 ? 0.5 : Math.sin(a / 2) / a;
  return out.set(v.x * s, v.y * s, v.z * s, Math.cos(a / 2));
};

// Half a file, a web page that says 404, or another skeleton: say so here and not in the middle of a step.
function unpack(buffer, places) {
  const no = (why) => {
    throw new Error(`steps file: ${why}`);
  };
  if (!(buffer?.byteLength > 4)) no('it is empty');
  const long = new DataView(buffer).getUint32(0, true);
  if (long + 4 > buffer.byteLength) no('this is no steps file, or only part of one');
  let h;
  try {
    h = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, long)));
  } catch {
    no('its header cannot be read');
  }
  if (!Array.isArray(h.bones) || !Array.isArray(h.clips) || !(h.frames > 0))
    no('its header lacks bones, clips or frames');
  const rest = buffer.byteLength - 4 - long,
    want = h.frames * (6 + h.bones.length * 4) * 2;
  if (rest !== want) no(`${rest} bytes of movement, expected ${want}`);
  if (h.clips.some((c) => !(c.start >= 0 && c.count > 0 && c.start + c.count <= h.frames)))
    no('a clip lies outside the file');
  const lost = [...new Set([...h.bones, 'Hips', 'LeftFoot', 'RightFoot'])].filter((b) => !places[b]);
  if (lost.length) no(`the character has no ${lost.join(', ')}`);
  return { h, raw: new Int16Array(buffer.slice(4 + long)) };
}

export class Steps {
  constructor(buffer, places) {
    const { h, raw } = unpack(buffer, places);
    Object.assign(this, h);
    this.raw = raw;
    this.N = 6 + h.bones.length * 4;
    this.down = Uint8Array.from(atob(h.down), (c) => c.charCodeAt(0));
    this.index = Object.fromEntries(h.bones.map((b, i) => [b, i]));
    this.clipOf = new Uint16Array(h.frames);
    h.clips.forEach((c, i) => this.clipOf.fill(i, c.start, c.start + c.count));
    const d = (a, b) => places[b].clone().sub(places[a]);
    this.legs = ['Left', 'Right'].map((S) => [
      [0, d('Hips', `${S}UpLeg`)],
      [this.index[`${S}UpLeg`], d(`${S}UpLeg`, `${S}Leg`)],
      [this.index[`${S}Leg`], d(`${S}Leg`, `${S}Foot`)],
    ]);
    // the hips stand as high as his own legs carry them: the lower foot of each clip rests on the ground
    this.lift = h.clips.map((c) => {
      const low = [];
      for (let i = c.start; i < c.start + c.count; i++) low.push(Math.min(this.foot(i, 0).y, this.foot(i, 1).y));
      low.sort((a, b) => a - b);
      return places.LeftFoot.y - low[Math.floor(low.length * 0.1)];
    });
    this.learn();
    this.at = 0;
    this.t = 0;
    this.wait = 0;
    this.pose = h.bones.map(Q);
    this.hip = V();
    this.last = h.bones.map(Q);
    this.spin = h.bones.map(() => V());
    this.off = h.bones.map(() => V());
    this.offSpin = h.bones.map(() => V());
    this.hipOff = V();
    this.hipSpin = V();
    this.lastHip = V();
    this.hipSpeed = V();
    this.stride = 1;
    this.jumps = 0;
    this.read(0, this.pose, this.hip);
    this.last.forEach((q, i) => q.copy(this.pose[i]));
    this.lastHip.copy(this.hip);
  }
  move(i) {
    const k = i * this.N;
    return [this.raw[k] / 3000, this.raw[k + 1] / 3000, this.raw[k + 2] / 3000];
  }
  turnAt(i, bone, out) {
    const k = i * this.N + 6 + bone * 4;
    return out
      .set(this.raw[k] / 32767, this.raw[k + 1] / 32767, this.raw[k + 2] / 32767, this.raw[k + 3] / 32767)
      .normalize();
  }
  hipAt(i, out) {
    const k = i * this.N + 3;
    return out.set(
      this.raw[k] / 10000,
      this.raw[k + 1] / 10000 + (this.lift ? this.lift[this.clipOf[i]] : 0),
      this.raw[k + 2] / 10000,
    );
  }
  foot(i, s) {
    const p = this.hipAt(i, V()),
      q = Q();
    for (const [bone, way] of this.legs[s]) p.add(way.clone().applyQuaternion(this.turnAt(i, bone, q)));
    return p;
  }

  // what every moment is like: feet, their speed, hips' speed, and the way ahead in a third, two thirds and one second
  learn() {
    const F = (this.F = new Float32Array(this.frames * SIZE)),
      feet = Array.from({ length: this.frames }, (_, i) => [this.foot(i, 0), this.foot(i, 1)]),
      hips = feet.map((_, i) => this.hipAt(i, V()));
    for (const c of this.clips)
      for (let i = c.start; i < c.start + c.count; i++) {
        const end = c.start + c.count - 1,
          a = Math.max(c.start, i - 1),
          b = Math.min(end, i + 1),
          s = this.rate / Math.max(1, b - a),
          m = this.move(i),
          f = i * SIZE;
        let k = f;
        for (const n of [0, 1]) for (const x of 'xyz') F[k++] = feet[i][n][x];
        for (const n of [0, 1])
          for (const x of 'xyz')
            F[k++] = (feet[b][n][x] - feet[a][n][x]) * s + (x === 'x' ? m[0] : x === 'z' ? m[1] : 0);
        F[k++] = m[0] + (hips[b].x - hips[a].x) * s;
        F[k++] = (hips[b].y - hips[a].y) * s;
        F[k++] = m[1] + (hips[b].z - hips[a].z) * s;
        let x = 0,
          z = 0,
          y = 0,
          n = 0;
        const ways = [];
        for (const to of AHEAD) {
          for (; n < to; n++) {
            const [mx, mz, w] = this.move(Math.min(end, i + n));
            x += (mx * Math.cos(y) + mz * Math.sin(y)) / this.rate;
            z += (mz * Math.cos(y) - mx * Math.sin(y)) / this.rate;
            y += w / this.rate;
          }
          F[k++] = x;
          F[k++] = z;
          ways.push(Math.sin(y), Math.cos(y));
        }
        for (const v of ways) F[k++] = v;
      }
    // each kind of number counts as much as it varies
    this.mean = new Float32Array(SIZE);
    this.scale = new Float32Array(SIZE);
    const groups = [
      [0, 3],
      [3, 6],
      [6, 9],
      [9, 12],
      [12, 15],
      [15, 21],
      [21, 27],
    ];
    for (let k = 0; k < SIZE; k++) {
      let m = 0;
      for (let i = 0; i < this.frames; i++) m += F[i * SIZE + k];
      this.mean[k] = m / this.frames;
    }
    for (const [a, b] of groups) {
      let v = 0;
      for (let k = a; k < b; k++) for (let i = 0; i < this.frames; i++) v += (F[i * SIZE + k] - this.mean[k]) ** 2;
      const s = Math.sqrt(v / this.frames / (b - a)) || 1;
      for (let k = a; k < b; k++) this.scale[k] = WEIGHT[k] / s;
    }
    for (let i = 0; i < this.frames; i++)
      for (let k = 0; k < SIZE; k++) F[i * SIZE + k] = (F[i * SIZE + k] - this.mean[k]) * this.scale[k];
    // a moment too close to the end of its recording leads nowhere
    this.usable = new Uint8Array(this.frames).fill(1);
    for (const c of this.clips) this.usable.fill(0, c.start + Math.max(1, c.count - 7), c.start + c.count);
  }

  search(w, over) {
    const q = new Float32Array(SIZE),
      now = this.at * SIZE,
      F = this.F;
    q.set(F.subarray(now, now + 12));
    const put = (k, v) => {
      q[k] = (v - this.mean[k]) * this.scale[k];
    };
    put(12, w.x);
    q[13] = F[now + 13];
    put(14, w.z);
    // where he will be: his speed goes over to the wanted one, he turns towards the wanted side
    let x = 0,
      z = 0,
      vx = w.x,
      vz = w.z,
      left = w.toTurn,
      n = 0,
      y = 0;
    const ways = [];
    AHEAD.forEach((to, a) => {
      for (; n < to; n++) {
        const e = 1 - Math.exp(-1 / this.rate / 0.16),
          d = left * (1 - Math.exp(-1 / this.rate / 0.13));
        y += d;
        left -= d;
        vx += (w.toX - vx) * e;
        vz += (w.toZ - vz) * e;
        x += vx / this.rate;
        z += vz / this.rate;
      }
      put(15 + a * 2, x);
      put(16 + a * 2, z);
      ways.push(Math.sin(y), Math.cos(y));
    });
    ways.forEach((v, k) => put(21 + k, v));
    const cost = (i, most) => {
      let c = 0;
      for (let k = 0, f = i * SIZE; k < SIZE && c < most; k++) {
        const d = F[f + k] - q[k];
        c += d * d;
      }
      return c;
    };
    // going on as he is costs a little less than jumping
    let best = this.at,
      least = this.usable[this.at] && !over ? cost(this.at, Infinity) * 0.9 - 0.1 : Infinity;
    for (let i = 0; i < this.frames; i++) {
      if (!this.usable[i] || (i > this.at - 6 && i < this.at + 6)) continue;
      const c = cost(i, least);
      if (c < least) {
        least = c;
        best = i;
      }
    }
    if (best !== this.at) this.jump(best);
  }

  read(at, pose, hip) {
    const i = Math.floor(at),
      end = this.clips[this.clipOf[i]],
      j = Math.min(end.start + end.count - 1, i + 1),
      f = at - i,
      q = (this.q1 ??= Q()),
      p = (this.p1 ??= V());
    for (let b = 0; b < this.bones.length; b++) {
      this.turnAt(i, b, pose[b]);
      pose[b].slerp(this.turnAt(j, b, q), f);
    }
    this.hipAt(i, hip).lerp(this.hipAt(j, p), f);
  }

  // the new moment begins with the pose and the speed of the old one
  jump(to) {
    const q = Q(),
      next = this.bones.map(Q),
      hip = V();
    this.read(to, next, hip);
    this.bones.forEach((_, b) => {
      log(q.copy(this.last[b]).multiply(next[b].invert()), this.off[b]);
      this.offSpin[b].copy(this.spin[b]).multiplyScalar(0.6);
    });
    this.hipOff.copy(this.lastHip).sub(hip);
    this.hipSpin.copy(this.hipSpeed).multiplyScalar(0.6);
    this.at = to;
    this.t = to;
    this.jumps++;
  }

  update(dt, want) {
    if (dt <= 0) return this;
    const sharp =
      Math.hypot(want.toX - (this.oldX ?? 0), want.toZ - (this.oldZ ?? 0)) > 1.2 ||
      (Math.abs(want.toTurn) > 0.9 && this.wait < SEARCH * 0.4);
    this.oldX = want.toX;
    this.oldZ = want.toZ;
    this.wait -= dt;
    const clip = this.clips[this.clipOf[this.at]],
      over = this.t >= clip.start + clip.count - 3;
    if (this.wait <= 0 || sharp || over) {
      this.search(want, over);
      this.wait = SEARCH;
    }
    // a recording is played a little faster or slower, and its steps made a little longer or shorter, to go exactly as fast as he does
    const [mx, mz] = this.move(this.at),
      own = Math.hypot(mx, mz),
      real = Math.hypot(want.x, want.z),
      ratio = own > 0.5 && real > 0.4 ? real / own : 1,
      rate = clamp(ratio, 0.85, 1.3);
    this.stride += (clamp(ratio / rate, 0.7, 1.4) - this.stride) * (1 - Math.exp(-dt * 10));
    const c = this.clips[this.clipOf[this.at]];
    this.t = Math.min(c.start + c.count - 1.001, this.t + dt * this.rate * rate);
    this.at = Math.floor(this.t);
    this.read(this.t, this.pose, this.hip);
    const fade = damp(HALF, dt),
      q = (this.q2 ??= Q()),
      inverse = (this.q3 ??= Q()),
      v = (this.v1 ??= V());
    const spring = (o, s) => {
      for (const k of 'xyz') [o[k], s[k]] = fade(o[k], s[k]);
    };
    this.pose.forEach((p, b) => {
      spring(this.off[b], this.offSpin[b]);
      p.premultiply(exp(this.off[b], q));
      log(q.copy(p).multiply(inverse.copy(this.last[b]).invert()), v)
        .multiplyScalar(1 / dt)
        .clampLength(0, 12);
      this.spin[b].lerp(v, 0.5);
      this.last[b].copy(p);
    });
    spring(this.hipOff, this.hipSpin);
    this.hip.add(this.hipOff);
    v.copy(this.hip)
      .sub(this.lastHip)
      .multiplyScalar(1 / dt)
      .clampLength(0, 3);
    this.hipSpeed.lerp(v, 0.5);
    this.lastHip.copy(this.hip);
    this.planted = [this.down[this.at] & 1, (this.down[this.at] >> 1) & 1];
    return this;
  }
}
