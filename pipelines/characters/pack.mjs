import fs from 'node:fs';
import { EXTMeshoptCompression, EXTTextureWebP } from '@gltf-transform/extensions';
import { dedup, prune, quantize, weld } from '@gltf-transform/functions';
import { gltf } from '../../shared/gltf.mjs';

export async function pack({ model, picture, out }) {
  const io = await gltf(),
    doc = await io.read(model),
    root = doc.getRoot();
  doc.createExtension(EXTTextureWebP).setRequired(true);
  const texture = doc.createTexture('clothes').setMimeType('image/webp').setImage(fs.readFileSync(picture));
  for (const m of root.listMaterials())
    m.setBaseColorTexture(texture).setBaseColorFactor([1, 1, 1, 1]).setMetallicFactor(0).setRoughnessFactor(0.9);
  // places stay exact: the outline is measured in metres
  await doc.transform(weld(), dedup(), prune(), quantize({ pattern: /^(COLOR_0|WEIGHTS_0|TEXCOORD_0)$/ }));
  doc
    .createExtension(EXTMeshoptCompression)
    .setRequired(true)
    .setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
  await io.write(out, doc);
}
