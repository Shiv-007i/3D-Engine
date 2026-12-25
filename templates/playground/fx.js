// What a broken thing throws up: dust, sparks and paper. Three pools of little flat squares that turn to the eye.
import * as THREE from 'three';
import { soft } from './stall.js';

const { random, PI, cos, sin, exp, min } = Math;
export function createFx(scene) {
  const M = new THREE.Matrix4(),
    Q = new THREE.Quaternion(),
    S = new THREE.Vector3(),
    C = new THREE.Color(),
    spin = new THREE.Euler();
  function pool(most, material, { gravity, drag, grow = 0, flutter = false }) {
    const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), material, most),
      bits = Array.from({ length: most }, () => ({
        p: new THREE.Vector3(),
        v: new THREE.Vector3(),
        life: 0,
        all: 1,
        size: 1,
      }));
    let next = 0;
    mesh.frustumCulled = false;
    mesh.setColorAt(0, C);
    scene.add(mesh);
    for (let i = 0; i < most; i++) mesh.setMatrixAt(i, M.makeScale(0, 0, 0));
    return {
      add(at, colour, { speed = 2, up = 1, size = 0.1, life = 1 }) {
        const b = bits[next],
          a = random() * 2 * PI,
          u = random() * 2 - 1,
          r = (0.35 + random() * 0.65) * speed,
          w = Math.sqrt(1 - u * u);
        b.p.copy(at);
        b.v.set(cos(a) * w * r, u * r + up, sin(a) * w * r);
        b.life = b.all = life * (0.6 + random() * 0.6);
        b.size = size * (0.6 + random() * 0.8);
        mesh.setColorAt(next, C.set(colour));
        mesh.instanceColor.needsUpdate = true;
        next = (next + 1) % most;
      },
      update(dt, camera) {
        let any = false;
        bits.forEach((b, i) => {
          if (b.life <= 0) return;
          any = true;
          b.life -= dt;
          b.v.y -= gravity * dt;
          b.v.multiplyScalar(exp(-drag * dt));
          b.p.addScaledVector(b.v, dt);
          if (b.p.y < 0.02) {
            b.p.y = 0.02;
            b.v.set(0, 0, 0);
          }
          const age = 1 - b.life / b.all,
            s = b.life <= 0 ? 0 : b.size * (1 + grow * age) * min(1, (b.life / b.all) * 3);
          if (flutter) Q.setFromEuler(spin.set(b.life * 7 + i, b.life * 5 + i * 2, i));
          else Q.copy(camera.quaternion);
          mesh.setMatrixAt(i, M.compose(b.p, Q, S.setScalar(s)));
        });
        mesh.instanceMatrix.needsUpdate = any;
        mesh.visible = any;
      },
    };
  }
  const map = soft(),
    dust = pool(160, new THREE.MeshBasicMaterial({ map, transparent: true, opacity: 0.55, depthWrite: false }), {
      gravity: -0.2,
      drag: 3.5,
      grow: 2.2,
    }),
    spark = pool(
      260,
      new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
      { gravity: 5, drag: 1.4 },
    ),
    paper = pool(360, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), {
      gravity: 2.4,
      drag: 1.1,
      flutter: true,
    });
  const BRIGHT = ['#ff5a4e', '#ffc93c', '#3fd0c4', '#ff7ab8', '#9d7bff', '#ffffff'],
    any = () => BRIGHT[(random() * BRIGHT.length) | 0];
  return {
    hit(at, colour) {
      for (let i = 0; i < 12; i++) dust.add(at, '#e9cfa6', { speed: 2.2, up: 0.3, size: 0.32, life: 1.1 });
      for (let i = 0; i < 16; i++)
        spark.add(at, i % 3 ? '#ffd27a' : '#ffffff', { speed: 5, up: 1.5, size: 0.13, life: 0.7 });
      for (let i = 0; i < 14; i++) paper.add(at, colour, { speed: 3, up: 1.6, size: 0.07, life: 1.3 });
    },
    party(x) {
      const p = new THREE.Vector3();
      for (let i = 0; i < 260; i++)
        paper.add(p.set(x - 3 + random() * 7, 3 + random() * 1.2, random() * 1.6 - 0.4), any(), {
          speed: 1.2,
          up: 0,
          size: 0.12,
          life: 4.5,
        });
      for (let k = 0; k < 4; k++) {
        const colour = any();
        p.set(x - 2.4 + k * 1.7, 2.2 + (k % 2) * 0.7, -0.3);
        for (let i = 0; i < 50; i++) spark.add(p, colour, { speed: 4.5, up: 0.8, size: 0.2, life: 1.6 });
      }
    },
    drift(x) {
      const p = new THREE.Vector3(x - 3 + random() * 6, 3.6 + random(), random() * 2 - 0.6);
      paper.add(p, any(), { speed: 0.5, up: -0.3, size: 0.09, life: 3 });
    },
    update(dt, camera) {
      dust.update(dt, camera);
      spark.update(dt, camera);
      paper.update(dt, camera);
    },
  };
}
