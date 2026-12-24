// recipe -> model -> textures + baked light -> small files -> check -> preview
import fs from 'node:fs';
import path from 'node:path';
import { preview } from '../../shared/preview.mjs';
import { ENGINE, open } from '../../shared/steps.mjs';
import { textures } from '../../shared/textures.mjs';
import { check } from './check.mjs';
import { pack } from './pack.mjs';

const BLENDER = process.env.BLENDER ?? 'C:/Program Files/Blender Foundation/Blender 5.1/blender.exe';
const here = (name) => path.join(ENGINE, 'pipelines/buildings', name), shared = (name) => path.join(ENGINE, 'shared', name);

export async function run(project, id) {
  const { job, jobFile, root, file, out, step, tool, finish } = open(project, 'buildings', id);
  const recipe = path.join(root, 'buildings', job.recipe ?? `${id}.sculta`);
  const raw = file('raw.glb'), baked = file('baked.glb'), light = file('light'), paint = file('textures');
  await step('model', [recipe], 0, [raw], () =>
    tool('model', process.execPath, [path.join(ENGINE, 'node_modules/sculta-3d/bin/sculta.mjs'), 'eval', '--strict', '--scene', '--out', raw, recipe]));
  await step('textures', [shared('textures.mjs')], job.materials, [paint], () => textures(job.materials, paint));
  await step('bake', [raw, here('bake.py')], [job.materials, job.light, job.lightmap, job.yardRadius], [baked, `${light}.png`, file('bake.json')], () => {
    const text = tool('bake', BLENDER, ['-b', '--factory-startup', '--python-exit-code', '1', '-P', here('bake.py'), '--', jobFile, raw, baked, light]);
    fs.writeFileSync(file('bake.json'), text.match(/^RESULT (.*)$/m)[1]);
  });
  const { lightScale } = JSON.parse(fs.readFileSync(file('bake.json'), 'utf8'));
  const files = [`${out}.glb`, `${out}.far.glb`];
  await step('pack', [baked, `${light}.png`, here('pack.mjs'), ...fs.readdirSync(paint).map((f) => path.join(paint, f))], 0, files,
    () => pack({ baked, textures: paint, light: `${light}.png`, lightScale, out }));
  const result = await check(job, out);
  await step('preview', [files[0], path.join(ENGINE, 'viewer/main.js'), shared('preview.mjs')], 0, [`${out}.webp`],
    () => preview(root, `${out}.webp`, ['threequarter', 'front', 'roof', 'game'].map((v) => `asset=${id}&view=${v}`)));
  finish({ files, ...result });
}
