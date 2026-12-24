// Measures a finished asset against its job's budget and the glTF standard.
import fs from 'node:fs';
import { getBounds } from '@gltf-transform/core';
import validator from 'gltf-validator';
import { count, reader } from './pack.mjs';

export async function check(job, base) {
  const io = await reader(), problems = [], metrics = {};
  for (const [kind, file] of [['near', `${base}.glb`], ['far', `${base}.far.glb`]]) {
    const bytes = fs.readFileSync(file), doc = await io.read(file), root = doc.getRoot();
    const report = await validator.validateBytes(new Uint8Array(bytes), { ignoredIssues: ['UNSUPPORTED_EXTENSION', 'UNUSED_OBJECT'] });
    const solid = root.listNodes().filter((n) => n.getMesh() && n.getName() !== 'yard').map((n) => getBounds(n));
    const low = Math.min(...solid.map((b) => b.min[1])), high = Math.max(...solid.map((b) => b.max[1]));
    metrics[kind] = {
      triangles: count(doc),
      drawCalls: root.listMeshes().reduce((n, m) => n + m.listPrimitives().length, 0),
      megabytes: +(bytes.length / 1e6).toFixed(2),
      height: +(high - low).toFixed(2),
    };
    if (report.issues.numErrors) problems.push(`${kind}: ${report.issues.messages.filter((m) => m.severity === 0).slice(0, 3).map((m) => m.message).join('; ')}`);
    if (Math.abs(low) > 0.02) problems.push(`${kind}: stands ${low.toFixed(2)} m from the ground`);
    for (const m of root.listMaterials()) if (!m.getOcclusionTexture()) problems.push(`${kind}: ${m.getName()} has no baked light`);
    for (const m of root.listMeshes()) for (const p of m.listPrimitives())
      if (!p.getAttribute('TEXCOORD_1')) problems.push(`${kind}: ${m.getName()} has no light coordinates`);
  }
  const { near, far } = metrics, b = job.budget;
  if (near.triangles > b.triangles) problems.push(`near has ${near.triangles} triangles, budget ${b.triangles}`);
  if (far.triangles > b.farTriangles) problems.push(`far has ${far.triangles} triangles, budget ${b.farTriangles}`);
  if (near.megabytes + far.megabytes > b.megabytes) problems.push(`files are ${(near.megabytes + far.megabytes).toFixed(1)} MB, budget ${b.megabytes}`);
  if (near.drawCalls > b.drawCalls) problems.push(`${near.drawCalls} draw calls, budget ${b.drawCalls}`);
  return { metrics, problems };
}
