// Recorded people -> one small library for motion matching (runtime/steps.js).
// job: 3d/animations/<id>.json with "library": [[source, file, from second, to second], ...]. Sources: 100style (CC BY 4.0), cmu (free for any use).
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { ENGINE, open } from '../../shared/steps.mjs';
import { skeleton } from '../characters/movement.mjs';
import { wearer } from '../../runtime/skeleton.js';
import { bvh } from './bvh.mjs';
import { recording } from './recordings.mjs';

const RATE = 30,
  V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z),
  Q = () => new THREE.Quaternion(),
  UP = V(0, 1, 0);
const BONES = [
  'Hips',
  'Spine',
  'Spine1',
  'Spine2',
  'Neck',
  'Head',
  ...['Left', 'Right'].flatMap((S) =>
    ['Shoulder', 'Arm', 'ForeArm', 'Hand', 'UpLeg', 'Leg', 'Foot', 'ToeBase'].map((b) => S + b),
  ),
];
const side = (S, m) => Object.fromEntries(Object.entries(m).map(([k, v]) => [S + k, S + v]));
const NAMES = {
  '100style': {
    Hips: 'Hips',
    Spine: 'Chest',
    Spine1: 'Chest2',
    Spine2: 'Chest4',
    Neck: 'Neck',
    Head: 'Head',
    ...['Left', 'Right'].reduce(
      (o, S) => ({
        ...o,
        ...side(S, {
          Shoulder: 'Collar',
          Arm: 'Shoulder',
          ForeArm: 'Elbow',
          Hand: 'Wrist',
          UpLeg: 'Hip',
          Leg: 'Knee',
          Foot: 'Ankle',
          ToeBase: 'Toe',
        }),
      }),
      {},
    ),
  },
  cmu: {
    Hips: 'Hips',
    Spine: 'LowerBack',
    Spine1: 'Spine',
    Spine2: 'Spine1',
    Neck: 'Neck1',
    Head: 'Head',
    ...['Left', 'Right'].reduce(
      (o, S) => ({
        ...o,
        ...side(S, {
          Shoulder: 'Shoulder',
          Arm: 'Arm',
          ForeArm: 'ForeArm',
          Hand: 'Hand',
          UpLeg: 'UpLeg',
          Leg: 'Leg',
          Foot: 'Foot',
          ToeBase: 'ToeBase',
        }),
      }),
      {},
    ),
  },
};
const LIMBS = { Arm: 'ForeArm', ForeArm: 'Hand', UpLeg: 'Leg', Leg: 'Foot' }; // bones whose built direction differs between two skeletons

// smooths a list of numbers; at its ends the list goes on as straight as it was
function smooth(list, sigma) {
  const n = list.length,
    r = Math.ceil(sigma * 2.5),
    at = (i) =>
      i < 0
        ? 2 * list[0] - list[Math.min(n - 1, -i)]
        : i >= n
          ? 2 * list[n - 1] - list[Math.max(0, 2 * n - 2 - i)]
          : list[i];
  return list.map((_, i) => {
    let s = 0,
      w = 0;
    for (let k = -r; k <= r; k++) {
      const g = Math.exp(-(k * k) / (2 * sigma * sigma));
      s += at(i + k) * g;
      w += g;
    }
    return s / w;
  });
}

export function read(w, source, file, from = 0, to = Infinity) {
  const b = bvh(file),
    map = NAMES[source],
    j = Object.fromEntries(b.joints.map((x) => [x.name, x])),
    rest = (n) => w.rest.get(w.bones[n]);
  const reach = (n) => {
    let p = V(),
      x = j[n];
    const stop = j[map.LeftUpLeg];
    while (x !== stop) {
      p.add(x.offset);
      x = x.parent;
    }
    return p.length();
  };
  const k =
      (rest('LeftUpLeg').at.distanceTo(rest('LeftLeg').at) + rest('LeftLeg').at.distanceTo(rest('LeftFoot').at)) /
      (j[map.LeftLeg].offset.length() + j[map.LeftFoot].offset.length()),
    align = {};
  for (const n of BONES) {
    const m = n.match(/^(Left|Right)(.+)$/),
      next = m && LIMBS[m[2]];
    align[n] = next
      ? Q().setFromUnitVectors(
          rest(m[1] + next)
            .at.clone()
            .sub(rest(n).at)
            .normalize(),
          j[map[m[1] + next]].offset.clone().normalize(),
        )
      : Q();
  }
  const frames = [],
    end = Math.min(to, b.length);
  for (let t = from; t < end; t += 1 / RATE) {
    const p = b.pose(t / b.dt),
      g = Object.fromEntries(p.map((x) => [x.name, x])),
      left = g[map.LeftArm].p
        .clone()
        .sub(g[map.RightArm].p)
        .normalize()
        .add(g[map.LeftUpLeg].p.clone().sub(g[map.RightUpLeg].p).normalize());
    frames.push({
      hip: g.Hips.p.clone().multiplyScalar(k),
      face: Math.atan2(-left.z, left.x),
      turn: Object.fromEntries(BONES.map((n) => [n, g[map[n]].q.clone().multiply(align[n])])),
      toes: ['Left', 'Right'].map((S) => g[map[`${S}ToeBase`]].p.clone().multiplyScalar(k)),
    });
  }
  for (let i = 1; i < frames.length; i++) {
    const d = frames[i].face - frames[i - 1].face;
    frames[i].face -= Math.round(d / (2 * Math.PI)) * 2 * Math.PI;
  }
  const x = smooth(
      frames.map((f) => f.hip.x),
      5,
    ),
    z = smooth(
      frames.map((f) => f.hip.z),
      5,
    ),
    a = smooth(
      frames.map((f) => f.face),
      4,
    ),
    floor = Math.min(...frames.flatMap((f) => f.toes.map((t) => t.y)));
  const hipsBuilt = rest('Hips').at.y,
    legs = rest('LeftFoot').at.y;
  return frames
    .map((f, i) => {
      const back = Q().setFromAxisAngle(UP, -a[i]),
        o = V(f.hip.x - x[i], 0, f.hip.z - z[i]).applyQuaternion(back),
        n = Math.min(frames.length - 1, i + 1),
        l = Math.max(0, n - 1);
      const go = V(x[n] - x[l], 0, z[n] - z[l])
          .applyQuaternion(back)
          .multiplyScalar(RATE),
        y = f.hip.y - floor;
      const speed = (s) => {
        const u = frames[Math.max(0, i - 1)].toes[s],
          v = frames[Math.min(frames.length - 1, i + 1)].toes[s];
        return (u.distanceTo(v) * RATE) / (Math.min(frames.length - 1, i + 1) - Math.max(0, i - 1));
      };
      return {
        move: [go.x, go.z, (a[n] - a[l]) * RATE],
        hip: [o.x, y, o.z],
        turn: BONES.map((b) => back.clone().multiply(f.turn[b])),
        down: [0, 1].map((s) => +(speed(s) < 0.55 && f.toes[s].y - floor < 0.07)),
      };
    })
    .map((f) => ({ ...f, built: hipsBuilt, ankle: legs }));
}

export async function library(project, id) {
  const { job, root, out, step, finish } = open(project, 'animations', id),
    file = `${out}.steps.bin`;
  let clips = [],
    total = 0;
  await step('library', [path.join(ENGINE, 'pipelines/animations/library.mjs')], job.library, [file], async () => {
    const w = wearer(await skeleton(path.join(root, 'out', job.character, `${job.character}.glb`))),
      all = [];
    for (const [source, name, from, to] of job.library) {
      const f = read(w, source, recording(source, name), from, to);
      clips.push({ name, start: all.length, count: f.length });
      all.push(...f);
    }
    // the hips stand where his own legs put them: people differ a little in how high they were measured
    const N = 6 + BONES.length * 4,
      data = new Int16Array(all.length * N),
      put = (v, s) => Math.max(-32767, Math.min(32767, Math.round(v * s)));
    all.forEach((f, i) => {
      let k = i * N;
      for (const [v, s] of [
        [f.move[0], 3000],
        [f.move[1], 3000],
        [f.move[2], 3000],
        [f.hip[0], 10000],
        [f.hip[1], 10000],
        [f.hip[2], 10000],
      ])
        data[k++] = put(v, s);
      for (const q of f.turn) for (const v of [q.x, q.y, q.z, q.w]) data[k++] = put(v, 32767);
    });
    const head = Buffer.from(
        JSON.stringify({
          rate: RATE,
          bones: BONES,
          clips,
          frames: all.length,
          down: Buffer.from(all.map((f) => f.down[0] | (f.down[1] << 1))).toString('base64'),
        }),
      ),
      pad = Buffer.alloc((4 - (head.length % 4)) % 4, 32),
      size = Buffer.alloc(4);
    size.writeUInt32LE(head.length + pad.length);
    fs.writeFileSync(file, Buffer.concat([size, head, pad, Buffer.from(data.buffer)]));
  });
  const b = fs.readFileSync(file),
    h = JSON.parse(b.subarray(4, 4 + b.readUInt32LE(0)));
  total = h.frames;
  finish({
    files: [file],
    metrics: { clips: h.clips.length, seconds: Math.round(total / RATE), megabytes: +(b.length / 1e6).toFixed(2) },
    problems: total ? [] : ['no recordings'],
  });
}
