// Reads a .bvh recording. A joint's turn is measured from the T-pose in which every joint is unturned.
import fs from 'node:fs';
import * as THREE from 'three';

export function bvh(file) {
  const lines = fs.readFileSync(file, 'utf8').split('\n'),
    joints = [],
    stack = [];
  let i = 0,
    end = false;
  for (; !/^MOTION/.test(lines[i]); i++) {
    const w = lines[i].trim().split(/\s+/);
    if (w[0] === 'ROOT' || w[0] === 'JOINT') {
      joints.push({ name: w[1], parent: stack.at(-1) ?? null });
    } else if (w[0] === 'End') end = true;
    else if (w[0] === '{') stack.push(end ? 'end' : joints.at(-1));
    else if (w[0] === '}') {
      if (stack.pop() === 'end') end = false;
    } else if (w[0] === 'OFFSET' && !end)
      joints.at(-1).offset = new THREE.Vector3(...w.slice(1).map(Number)).multiplyScalar(0.01);
    else if (w[0] === 'CHANNELS') joints.at(-1).channels = w.slice(2);
  }
  const frames = +lines[i + 1].split(':')[1],
    dt = +lines[i + 2].split(':')[1],
    first = i + 3,
    turn = new THREE.Quaternion(),
    axis = { X: new THREE.Vector3(1, 0, 0), Y: new THREE.Vector3(0, 1, 0), Z: new THREE.Vector3(0, 0, 1) };
  return {
    joints,
    frames,
    dt,
    length: frames * dt,
    // where every joint is at a frame, and how it is turned in the world
    pose(frame) {
      const v = lines[first + Math.max(0, Math.min(frames - 1, Math.round(frame)))].trim().split(/\s+/);
      let k = 0;
      for (const j of joints) {
        const q = new THREE.Quaternion(),
          p = j.offset.clone();
        for (const c of j.channels) {
          const x = +v[k++];
          if (c.endsWith('position')) p['xyz'['XYZ'.indexOf(c[0])]] = x * 0.01;
          else q.multiply(turn.setFromAxisAngle(axis[c[0]], (x * Math.PI) / 180));
        }
        if (j.parent) {
          j.p = p.applyQuaternion(j.parent.q).add(j.parent.p);
          j.q = j.parent.q.clone().multiply(q);
        } else {
          j.p = p;
          j.q = q;
        }
      }
      return joints;
    },
  };
}
