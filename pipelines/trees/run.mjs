// job -> grown tree -> bark and leaf pictures -> sixteen photographs -> small files -> check -> preview
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { drawCalls, gltf, standardErrors, triangles } from '../../shared/gltf.mjs';
import { preview } from '../../shared/preview.mjs';
import { ENGINE, open } from '../../shared/steps.mjs';
import { textures } from '../../shared/textures.mjs';
import { grow } from './grow.mjs';
import { leafCard } from './leaves.mjs';
import { pack } from './pack.mjs';
import { photograph } from './photograph.mjs';
import { treegen } from './treegen.mjs';

const here = (name) => path.join(ENGINE, 'pipelines/trees', name);

async function check(job, files) {
  const io = await gltf(),
    problems = [],
    metrics = {};
  for (const [kind, file] of [
    ['near', files[0]],
    ['far', files[1]],
  ]) {
    const doc = await io.read(file);
    metrics[kind] = {
      triangles: triangles(doc),
      drawCalls: drawCalls(doc),
      megabytes: +(fs.statSync(file).size / 1e6).toFixed(2),
    };
    for (const e of await standardErrors(file)) problems.push(`${kind}: ${e}`);
  }
  const simple = (await io.read(files[0]))
    .getRoot()
    .listMeshes()
    .find((m) => m.getName() === 'trunk_simple')
    .listPrimitives()[0];
  metrics.near.triangles -= simple.getIndices().getCount() / 3;
  metrics.near.drawCalls -= 1;
  const megabytes = metrics.near.megabytes + metrics.far.megabytes;
  if (metrics.near.triangles > job.budget.triangles)
    problems.push(`near has ${metrics.near.triangles} triangles, budget ${job.budget.triangles}`);
  if (megabytes > job.budget.megabytes)
    problems.push(`files are ${megabytes.toFixed(1)} MB, budget ${job.budget.megabytes}`);
  return { metrics, problems };
}

export async function run(project, id) {
  const { job, root, file, out, step, finish } = open(project, 'trees', id);
  const paint = file('textures'),
    files = [`${out}.glb`, `${out}.far.glb`];
  await step('textures', [path.join(ENGINE, 'shared/textures.mjs')], job.bark, [paint], () =>
    textures({ bark: job.bark }, paint),
  );
  const scripts = ['grow.mjs', 'treegen.mjs', 'leaves.mjs', 'photograph.mjs', 'pack.mjs'].map(here),
    bark = path.join(paint, 'bark.colour.webp');
  await step(
    'tree',
    [...scripts, bark],
    [job.seed, job.trunk, job.crown, job.leaves, job.bark.metres, job.treegen],
    files,
    async () => {
      const tree = job.treegen ? await treegen(job) : grow(job),
        leaf = tree.leaf ?? (await (await leafCard(job.leaves.shape, job.seed)).png().toBuffer());
      const small = await sharp(bark).resize(512).webp({ quality: 82 }).toBuffer();
      const far = await photograph([
        { mesh: tree.trunk, picture: sharp(small) },
        { mesh: tree.leaves, picture: sharp(leaf), cut: true },
      ]);
      await pack({
        tree,
        far,
        out,
        bark: small,
        barkRelief: fs.readFileSync(path.join(paint, 'bark.normal.webp')),
        leaf: await sharp(leaf).webp({ quality: 88, alphaQuality: 95 }).toBuffer(),
      });
    },
  );
  const result = await check(job, files);
  await step(
    'preview',
    [
      ...files,
      path.join(ENGINE, 'viewer/main.js'),
      path.join(ENGINE, 'runtime/forest.js'),
      path.join(ENGINE, 'shared/preview.mjs'),
    ],
    0,
    [`${out}.webp`],
    () =>
      preview(
        root,
        `${out}.webp`,
        ['view=tree', 'view=under', 'view=stages', 'view=forest'].map((v) => `asset=${id}&${v}`),
      ),
  );
  finish({ files, ...result });
}
