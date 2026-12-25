// A ship's oil lantern, 32 cm high, built the way docs/look/models.md teaches
import * as THREE from 'three';
import { still } from '../../runtime/merge.js';
export default () => {
  const g = new THREE.Group(),
    brass = new THREE.MeshStandardMaterial({ color: '#b98a3e', metalness: 1, roughness: 0.32 }),
    dark = new THREE.MeshStandardMaterial({ color: '#2a2723', metalness: 0.8, roughness: 0.55 }),
    glass = new THREE.MeshPhysicalMaterial({
      color: '#fff4dc',
      roughness: 0.05,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
    }),
    fire = new THREE.MeshStandardMaterial({ color: '#ffb04a', emissive: '#ff9a2a', emissiveIntensity: 3 });
  const turn = (p, m, n = 48) => {
    const x = new THREE.Mesh(
      new THREE.LatheGeometry(
        p.map(([r, y]) => new THREE.Vector2(r, y)),
        n,
      ),
      m,
    );
    g.add(x);
    return x;
  };
  turn(
    [
      [0, 0],
      [0.062, 0],
      [0.066, 0.004],
      [0.066, 0.012],
      [0.058, 0.018],
      [0.058, 0.05],
      [0.052, 0.058],
      [0.03, 0.064],
      [0.026, 0.078],
      [0.034, 0.084],
      [0.034, 0.09],
      [0, 0.09],
    ],
    brass,
  );
  turn(
    [
      [0.034, 0.088],
      [0.05, 0.11],
      [0.054, 0.14],
      [0.05, 0.17],
      [0.036, 0.195],
    ],
    glass,
  );
  turn(
    [
      [0, 0.192],
      [0.044, 0.192],
      [0.05, 0.198],
      [0.05, 0.206],
      [0.038, 0.214],
      [0.034, 0.236],
      [0.042, 0.244],
      [0.03, 0.256],
      [0.012, 0.262],
      [0, 0.264],
    ],
    brass,
  );
  turn(
    [
      [0, 0.098],
      [0.007, 0.103],
      [0.009, 0.115],
      [0.005, 0.13],
      [0, 0.145],
    ],
    fire,
    16,
  );
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2,
      c = new THREE.CatmullRomCurve3(
        [
          [0.056, 0.05],
          [0.066, 0.09],
          [0.066, 0.17],
          [0.046, 0.202],
        ].map(([r, y]) => new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r)),
      );
    g.add(new THREE.Mesh(new THREE.TubeGeometry(c, 20, 0.0022, 8, false), dark));
  }
  for (const y of [0.11, 0.165]) {
    const r = new THREE.Mesh(new THREE.TorusGeometry(0.066, 0.002, 8, 48), dark);
    r.rotation.x = Math.PI / 2;
    r.position.y = y;
    g.add(r);
  }
  const b = new THREE.CatmullRomCurve3(
    [
      [-0.05, 0.2],
      [-0.066, 0.25],
      [-0.035, 0.305],
      [0, 0.318],
      [0.035, 0.305],
      [0.066, 0.25],
      [0.05, 0.2],
    ].map(([x, y]) => new THREE.Vector3(x, y, 0)),
  );
  g.add(new THREE.Mesh(new THREE.TubeGeometry(b, 40, 0.0028, 8, false), dark));
  return still(g);
};
