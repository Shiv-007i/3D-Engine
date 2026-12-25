// job -> one square tile of grass, its tufts in random order -> small file -> check -> preview
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import fs from 'node:fs';
import { Document } from '@gltf-transform/core';
import { EXTMeshoptCompression } from '@gltf-transform/extensions';
import { gltf, standardErrors } from '../../shared/gltf.mjs';
import { preview } from '../../shared/preview.mjs';
import { ENGINE, open } from '../../shared/steps.mjs';
import { need } from '../../shared/tools.mjs';

// ProcThreeTree's blades, sorted so that any first part of the list is a thinner meadow, and each vertex knows its tuft's foot
export function sorted(position, normal, colour, uv, index, seed) {
  const n = position.length / 3,
    root = Int32Array.from({ length: n }, (_, i) => i),
    find = (i) => {
      while (root[i] !== i) i = root[i] = root[root[i]];
      return i;
    };
  for (let t = 0; t < index.length; t += 3) {
    root[find(index[t + 1])] = find(index[t]);
    root[find(index[t + 2])] = find(index[t]);
  }
  const blades = new Map();
  for (let t = 0; t < index.length; t += 3) {
    const k = find(index[t]);
    if (!blades.has(k)) blades.set(k, []);
    blades.get(k).push(index[t], index[t + 1], index[t + 2]);
  }
  let s = seed * 2 + 1;
  const random = () => (s = (s * 48271) % 2147483647) / 2147483647;
  const list = [...blades.values()].map((b) => ({ b, r: random() })).sort((a, c) => a.r - c.r),
    out = { position: [], normal: [], shade: [], foot: [], index: [], simple: [] };
  list.forEach(({ b }, order) => {
    const own = [...new Set(b)],
      low = own.filter((v) => uv[v * 2 + 1] < 0.01),
      fx = low.reduce((q, v) => q + position[v * 3], 0) / low.length,
      fz = low.reduce((q, v) => q + position[v * 3 + 2], 0) / low.length,
      at = new Map();
    const tone = random();
    for (const v of own) {
      at.set(v, out.position.length / 3);
      out.position.push(position[v * 3], position[v * 3 + 1], position[v * 3 + 2]);
      out.normal.push(normal[v * 3], normal[v * 3 + 1], normal[v * 3 + 2]);
      out.shade.push(uv[v * 2 + 1], tone);
      out.foot.push(fx, fz, order / list.length, 0);
    }
    for (const v of b) out.index.push(at.get(v));
    // from afar a blade is one triangle: its two feet and its tip
    const tip = own.reduce((q, v) => (position[v * 3 + 1] > position[q * 3 + 1] ? v : q));
    out.simple.push(at.get(low[0]), at.get(low[1]), at.get(tip));
  });
  return out;
}

export async function run(project, id) {
  const { job, root, out, step, finish } = open(project, 'grass', id),
    files = [`${out}.glb`];
  await step('grass', [path.join(ENGINE, 'pipelines/grass/run.mjs')], [job.tile, job.colours], files, async () => {
    const { createGrassTile } = await import(pathToFileURL(path.join(need('procthreetree'), 'src/index.js')));
    const blades = createGrassTile({ quality: 'mobile', ...job.tile }, 256).children[1].geometry,
      a = (n) => blades.attributes[n].array;
    const g = sorted(a('position'), a('normal'), a('color'), a('uv'), blades.index.array, job.tile.seed ?? 1);
    const doc = new Document(),
      buffer = doc.createBuffer(),
      put = (type, array) => doc.createAccessor().setBuffer(buffer).setType(type).setArray(array);
    const part = doc
      .createPrimitive()
      .setMaterial(doc.createMaterial('grass').setDoubleSided(true).setRoughnessFactor(1).setMetallicFactor(0))
      .setIndices(put('SCALAR', g.position.length / 3 > 65535 ? new Uint32Array(g.index) : new Uint16Array(g.index)))
      .setAttribute('POSITION', put('VEC3', new Float32Array(g.position)))
      .setAttribute('NORMAL', put('VEC3', new Float32Array(g.normal)))
      .setAttribute('TEXCOORD_0', put('VEC2', new Float32Array(g.shade)))
      .setAttribute('_FOOT', put('VEC4', new Float32Array(g.foot)));
    const far = part
      .clone()
      .setIndices(put('SCALAR', g.position.length / 3 > 65535 ? new Uint32Array(g.simple) : new Uint16Array(g.simple)));
    doc
      .createScene()
      .addChild(doc.createNode('grass').setMesh(doc.createMesh('grass').addPrimitive(part)))
      .addChild(doc.createNode('grass_far').setMesh(doc.createMesh('grass_far').addPrimitive(far)));
    doc.getRoot().getAsset().extras = { size: job.tile.size, colours: job.colours };
    doc
      .createExtension(EXTMeshoptCompression)
      .setRequired(true)
      .setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
    await (await gltf()).write(files[0], doc);
  });
  const triangles =
      (await (await gltf()).read(files[0])).getRoot().listMeshes()[0].listPrimitives()[0].getIndices().getCount() / 3,
    megabytes = +(fs.statSync(files[0]).size / 1e6).toFixed(2),
    problems = await standardErrors(files[0]);
  if (triangles > job.budget.triangles)
    problems.push(`${triangles} triangles in a tile, budget ${job.budget.triangles}`);
  await step(
    'preview',
    [files[0], path.join(ENGINE, 'runtime/grass.js'), path.join(ENGINE, 'viewer/meadow.html')],
    0,
    [`${out}.webp`],
    () =>
      preview(
        root,
        `${out}.webp`,
        ['view=eye', 'view=low', 'view=high', 'view=path'].map((v) => `asset=${id}&${v}`),
        { path: 'meadow.html' },
      ),
  );
  finish({ files, metrics: { triangles, megabytes }, problems });
}
