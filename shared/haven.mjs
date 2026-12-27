// Ready-made models, skies and textures from Poly Haven (https://polyhaven.com, all CC0), fetched by name and packed for the web.
//   agent-3d haven find school            names of models and skies
//   agent-3d haven model SchoolDesk_01    3d/out/schooldesk_01/schooldesk_01.glb
//   agent-3d haven sky <name> [2k]        3d/skies/<name>.hdr, for scene.environment
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { EXTMeshoptCompression } from '@gltf-transform/extensions';
import { dedup, prune, textureCompress, weld } from '@gltf-transform/functions';
import sharp from 'sharp';
import { gltf, standardErrors, triangles } from './gltf.mjs';
import { slashes } from './steps.mjs';

const API = 'https://api.polyhaven.com',
  // their terms: every program says its own name
  headers = { 'user-agent': 'agent-3d (https://github.com/Shiv-007i/3D-Engine)' },
  HEAVY = 50000;

async function ask(what) {
  const reply = await fetch(`${API}/${what}`, { headers });
  if (!reply.ok) throw new Error(`Poly Haven: ${reply.status} for ${what}`);
  return reply.json();
}
export const filesOf = (name) => ask(`files/${name}`);

export async function download({ url, md5 }) {
  const from = new URL(url);
  if (from.protocol !== 'https:' || from.hostname !== 'dl.polyhaven.org')
    throw new Error(`unexpected address ${from.origin}`);
  const reply = await fetch(from, { headers });
  if (!reply.ok) throw new Error(`Poly Haven: ${reply.status} for ${from.pathname}`);
  const bytes = Buffer.from(await reply.arrayBuffer());
  if (md5 && createHash('md5').update(bytes).digest('hex') !== md5)
    throw new Error(`${from.pathname} arrived damaged; try again`);
  return bytes;
}

async function find(words) {
  const lists = await Promise.all([ask('assets?t=models'), ask('assets?t=hdris')]);
  return ['model', 'sky'].flatMap((kind, i) =>
    Object.entries(lists[i])
      .filter(([name, a]) => {
        const text = [name, a.name, ...(a.tags ?? []), ...(a.categories ?? [])].join(' ').toLowerCase();
        return words.every((w) => text.includes(w.toLowerCase()));
      })
      .map(([name, a]) => `${kind} ${name}${a.polycount ? `  ${a.polycount} triangles` : ''}`),
  );
}

async function model(project, name, size) {
  const id = name.toLowerCase().replace(/[^a-z0-9_]/g, '_'),
    dir = path.join(project, '3d/out', id),
    file = path.join(dir, `${id}.glb`),
    reportFile = path.join(dir, 'report.json');
  if (fs.existsSync(dir)) {
    const kind = fs.existsSync(reportFile) && JSON.parse(fs.readFileSync(reportFile, 'utf8')).kind;
    if (kind !== 'haven') throw new Error(`${slashes(dir)} holds something else; move it first`);
  }
  const main = (await filesOf(name)).gltf?.[size]?.gltf;
  if (!main) throw new Error(`Poly Haven has no model ${name} in ${size}`);
  const json = JSON.parse(await download(main)),
    resources = Object.fromEntries(
      await Promise.all(Object.entries(main.include ?? {}).map(async ([uri, f]) => [uri, await download(f)])),
    );
  const io = await gltf(),
    doc = await io.readJSON({ json, resources });
  await doc.transform(dedup(), weld(), prune(), textureCompress({ encoder: sharp, targetFormat: 'webp', quality: 82 }));
  doc
    .createExtension(EXTMeshoptCompression)
    .setRequired(true)
    .setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
  const bytes = await io.writeBinary(doc);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(file, bytes);
  const n = triangles(doc),
    problems = await standardErrors(file);
  if (n > HEAVY) problems.push(`${n} triangles: too heavy to stand about in numbers in a web game`);
  const report = {
    asset: id,
    kind: 'haven',
    status: problems.length ? 'needs_work' : 'ok',
    files: [slashes(path.relative(project, file))],
    metrics: { triangles: n, megabytes: +(bytes.length / 1e6).toFixed(2) },
    problems,
    sources: [`https://polyhaven.com/a/${name}: CC0`],
  };
  fs.writeFileSync(reportFile, JSON.stringify(report, null, 2) + '\n');
  return report;
}

async function sky(project, name, size) {
  const entry = (await filesOf(name)).hdri?.[size]?.hdr;
  if (!entry) throw new Error(`Poly Haven has no sky ${name} in ${size}`);
  const bytes = await download(entry),
    file = path.join(project, '3d/skies', `${name}.hdr`);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, bytes);
  return {
    asset: name,
    kind: 'sky',
    status: 'ok',
    files: [slashes(path.relative(project, file))],
    metrics: { megabytes: +(bytes.length / 1e6).toFixed(2) },
    problems: [],
    sources: [`https://polyhaven.com/a/${name}: CC0`],
  };
}

export async function haven(project, [what, ...rest]) {
  if (what === 'find' && rest.length) return find(rest);
  const [name, size = '1k'] = rest,
    get = { model, sky }[what];
  if (!get || !name) throw new Error('haven find <words>, haven model <name> [2k], or haven sky <name> [2k]');
  if (!/^[\w-]+$/.test(name) || !/^\d+k$/.test(size)) throw new Error(`${name} ${size}: not a name of Poly Haven`);
  return get(project, name, size);
}
