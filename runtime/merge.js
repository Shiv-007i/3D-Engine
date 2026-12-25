// Hundreds of parts, a few draw calls. Build freely with as many meshes and materials as you like; call this once at the end.
//   const ship = still(group, { keep: [radar, propeller] });      group stays the same object; what moves goes into keep and stays as it is
// Parts of one plain material kind become one mesh; their colours move into the points. Glowing, see-through and textured parts are
//     joined only if they share the very same material: make it once.
// Lights, sprites, points, lines, instanced and skinned meshes, and everything under a kept object are not touched. After this the joined
//     parts cannot be moved on their own
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

const step = (v) => Math.round((v ?? 0) * 5) / 5; // roughness and metal in five steps: the eye does not see the difference, the graphics card does
const plain = (m) =>
  m.isMeshStandardMaterial &&
  !m.isMeshPhysicalMaterial &&
  !m.map &&
  !m.normalMap &&
  !m.roughnessMap &&
  !m.metalnessMap &&
  !m.emissiveMap &&
  !m.alphaMap &&
  !m.transparent &&
  m.emissive.getHex() === 0 &&
  m.onBeforeCompile === THREE.Material.prototype.onBeforeCompile;

export function still(group, { keep = [] } = {}) {
  group.updateMatrixWorld(true);
  const back = group.matrixWorld.clone().invert(),
    kept = new Set(keep),
    piles = new Map(),
    used = [];
  const walk = (o) => {
    if (kept.has(o) || !o.visible) return;
    if (
      o.isMesh &&
      !o.isSkinnedMesh &&
      !o.isInstancedMesh &&
      !o.morphTargetInfluences?.length &&
      !Array.isArray(o.material)
    )
      used.push(o);
    for (const c of o.children) walk(c);
  };
  walk(group);
  const before = used.length;
  for (const o of used) {
    const m = o.material,
      easy = plain(m),
      key = `${easy ? `plain ${step(m.roughness)} ${step(m.metalness)} ${m.side} ${m.flatShading} ${m.envMapIntensity}` : m.uuid} ${o.castShadow} ${o.receiveShadow} ${o.renderOrder}`;
    let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    if (!g.attributes.normal) g.computeVertexNormals();
    g.applyMatrix4(back.clone().multiply(o.matrixWorld));
    if (o.matrixWorld.determinant() < 0)
      for (const a of Object.values(g.attributes))
        for (let i = 0; i < a.count; i += 3)
          for (let k = 0; k < a.itemSize; k++) {
            const x = a.getComponent(i, k);
            a.setComponent(i, k, a.getComponent(i + 1, k));
            a.setComponent(i + 1, k, x);
          } // a mirrored part would show its inside
    g.morphAttributes = {};
    for (const n of Object.keys(g.attributes))
      if (!['position', 'normal', ...(easy ? ['color'] : ['uv', 'uv1', 'color'])].includes(n)) g.deleteAttribute(n);
    if (easy) {
      const n = g.attributes.position.count,
        c = new Float32Array(n * 3),
        own = m.vertexColors && g.attributes.color;
      for (let i = 0; i < n; i++) {
        c[i * 3] = m.color.r * (own ? own.getX(i) : 1);
        c[i * 3 + 1] = m.color.g * (own ? own.getY(i) : 1);
        c[i * 3 + 2] = m.color.b * (own ? own.getZ(i) : 1);
      }
      g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    }
    if (!piles.has(key)) piles.set(key, { easy, m, o, list: [] });
    piles.get(key).list.push(g);
  }
  for (const { easy, m, o, list } of piles.values()) {
    const names = Object.keys(list[0].attributes).filter((n) =>
      list.every((g) => g.attributes[n] && g.attributes[n].itemSize === list[0].attributes[n].itemSize),
    );
    for (const g of list) for (const n of Object.keys(g.attributes)) if (!names.includes(n)) g.deleteAttribute(n);
    let material = m;
    if (easy) {
      material = m.clone();
      material.color.set(0xffffff);
      material.vertexColors = true;
    }
    const mesh = new THREE.Mesh(mergeVertices(mergeGeometries(list)), material);
    mesh.castShadow = o.castShadow;
    mesh.receiveShadow = o.receiveShadow;
    mesh.renderOrder = o.renderOrder;
    mesh.name = 'joined';
    group.add(mesh);
  }
  for (const o of used)
    if (o.children.length) {
      const empty = new THREE.Group();
      empty.position.copy(o.position);
      empty.quaternion.copy(o.quaternion);
      empty.scale.copy(o.scale);
      empty.name = o.name;
      for (const c of [...o.children]) empty.add(c);
      (o.parent ?? group).add(empty);
      o.removeFromParent();
    } else if (o !== group) o.removeFromParent();
  group.userData.joined = { before, after: piles.size };
  return group;
}
