// Puts textures and baked light into the model, shrinks it and makes the far version.
// The light sits in the glTF occlusion slot (UV1, sRGB); the game reads it as a light map times asset.extras.lightScale.
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTTextureWebP, KHRMaterialsEmissiveStrength } from '@gltf-transform/extensions';
import { dedup, meshopt, prune, simplify, weld } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptDecoder, MeshoptSimplifier } from 'meshoptimizer';

const slug = (material) => material.getName();

export async function reader() {
  await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready, MeshoptSimplifier.ready]);
  return new NodeIO().registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
}

async function build(io, { baked, textures, light, lightScale, out, far }) {
  const doc = await io.read(baked), root = doc.getRoot();
  root.getAsset().extras = { lightScale };
  doc.createExtension(EXTTextureWebP).setRequired(true);
  const picture = async (name, file, size) => doc.createTexture(name).setMimeType('image/webp')
    .setImage(await sharp(file).resize(size, size, { withoutEnlargement: true }).webp({ quality: 84 }).toBuffer());
  const lightMap = await picture('light', light, far ? 512 : 2048);
  for (const material of root.listMaterials()) {
    const name = slug(material), colour = path.join(textures, `${name}.colour.webp`);
    material.setMetallicFactor(0).setOcclusionTexture(lightMap);
    material.getOcclusionTextureInfo().setTexCoord(1);
    if (fs.existsSync(colour)) {
      material.setBaseColorFactor([1, 1, 1, 1]).setBaseColorTexture(await picture(`${name}.colour`, colour, far ? 256 : 1024));
      if (!far) material.setNormalTexture(await picture(`${name}.normal`, path.join(textures, `${name}.normal.webp`), 512));
    }
    if (name === 'paper') material.setExtension('KHR_materials_emissive_strength',
      doc.createExtension(KHRMaterialsEmissiveStrength).createEmissiveStrength().setEmissiveStrength(2.4));
  }
  await doc.transform(weld(), dedup());
  if (far) await doc.transform(simplify({ simplifier: MeshoptSimplifier, ratio: 0.1, error: 0.012 }));
  await doc.transform(prune({ keepAttributes: true }), meshopt({ encoder: MeshoptEncoder, level: 'medium', quantizeTexcoord: 14, quantizePosition: 14 }));
  await io.write(out, doc);
}

export function count(doc) {
  let n = 0;
  for (const mesh of doc.getRoot().listMeshes()) for (const p of mesh.listPrimitives())
    n += (p.getIndices()?.getCount() ?? p.getAttribute('POSITION').getCount()) / 3;
  return n;
}

export async function pack(options) {
  const io = await reader();
  await build(io, { ...options, out: `${options.out}.glb` });
  await build(io, { ...options, out: `${options.out}.far.glb`, far: true });
}
