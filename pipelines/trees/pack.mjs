// <id>.glb: trunk, simple trunk, leaves (each vertex knows its card's middle and place in the order). <id>.far.glb: one card with the sixteen pictures.
import { Document } from '@gltf-transform/core';
import { EXTMeshoptCompression, EXTTextureWebP } from '@gltf-transform/extensions';
import { gltf } from '../../shared/gltf.mjs';
import { COLUMNS, VIEWS } from './photograph.mjs';

const colours = (list) => {
  const n = list.length / 3,
    o = new Uint8Array(n * 4).fill(255);
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) o[i * 4 + k] = Math.round(Math.min(1, list[i * 3 + k]) * 255);
  return o;
};

function start() {
  const doc = new Document(),
    buffer = doc.createBuffer(),
    scene = doc.createScene();
  doc.createExtension(EXTTextureWebP).setRequired(true);
  const accessor = (type, array, normalized = false) =>
    doc.createAccessor().setBuffer(buffer).setType(type).setArray(array).setNormalized(normalized);
  const picture = (name, bytes) => doc.createTexture(name).setMimeType('image/webp').setImage(bytes);
  return { doc, scene, accessor, picture };
}

export async function pack({ tree, bark, barkRelief, leaf, far, out }) {
  const io = await gltf(),
    near = start(),
    { doc, scene, accessor } = near;
  const wood = doc
    .createMaterial('bark')
    .setMetallicFactor(0)
    .setRoughnessFactor(0.95)
    .setBaseColorTexture(near.picture('bark', bark))
    .setNormalTexture(near.picture('bark relief', barkRelief));
  const green = doc
    .createMaterial('leaves')
    .setMetallicFactor(0)
    .setRoughnessFactor(0.9)
    .setBaseColorTexture(near.picture('leaves', leaf))
    .setAlphaMode('MASK')
    .setAlphaCutoff(0.45)
    .setDoubleSided(true);
  doc.getRoot().getAsset().extras = { solid: tree.solid };
  for (const [name, m, material] of [
    ['trunk', tree.trunk, wood],
    ['trunk_simple', tree.trunkSimple, wood],
    ['leaves', tree.leaves, green],
  ]) {
    const part = doc
      .createPrimitive()
      .setMaterial(material)
      .setIndices(
        accessor('SCALAR', m.position.length / 3 > 65535 ? new Uint32Array(m.index) : new Uint16Array(m.index)),
      )
      .setAttribute('POSITION', accessor('VEC3', new Float32Array(m.position)))
      .setAttribute('NORMAL', accessor('VEC3', new Float32Array(m.normal)))
      .setAttribute('TEXCOORD_0', accessor('VEC2', new Float32Array(m.uv)))
      .setAttribute('COLOR_0', accessor('VEC4', colours(m.colour), true));
    if (m.card.length) part.setAttribute('_CARD', accessor('VEC4', new Float32Array(m.card)));
    scene.addChild(doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(part)));
  }
  doc
    .createExtension(EXTMeshoptCompression)
    .setRequired(true)
    .setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
  await io.write(`${out}.glb`, doc);

  const last = start(),
    w = far.wide;
  const material = last.doc
    .createMaterial('far')
    .setMetallicFactor(0)
    .setRoughnessFactor(0.95)
    .setAlphaMode('MASK')
    .setAlphaCutoff(0.5)
    .setDoubleSided(true)
    .setBaseColorTexture(last.picture('sides', far.colour))
    .setEmissiveTexture(last.picture('facing', far.facing));
  const card = last.doc
    .createPrimitive()
    .setMaterial(material)
    .setIndices(last.accessor('SCALAR', new Uint16Array([0, 1, 2, 0, 2, 3])))
    .setAttribute(
      'POSITION',
      last.accessor('VEC3', new Float32Array([-w, far.bottom, 0, w, far.bottom, 0, w, far.top, 0, -w, far.top, 0])),
    )
    .setAttribute('NORMAL', last.accessor('VEC3', new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1])))
    .setAttribute('TEXCOORD_0', last.accessor('VEC2', new Float32Array([0, 1, 1, 1, 1, 0, 0, 0])));
  last.scene.addChild(
    last.doc
      .createNode('far')
      .setMesh(last.doc.createMesh('far').addPrimitive(card).setExtras({ views: VIEWS, columns: COLUMNS })),
  );
  await io.write(`${out}.far.glb`, last.doc);
}
