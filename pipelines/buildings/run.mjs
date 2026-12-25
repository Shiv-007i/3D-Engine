// recipe -> model -> textures + baked light -> small files -> check -> preview
import fs from 'node:fs';
import path from 'node:path';
import { preview } from '../../shared/preview.mjs';
import { faults } from '../../shared/faults.mjs';
import { BLENDER, ENGINE, need, open } from '../../shared/steps.mjs';
import { textures } from '../../shared/textures.mjs';
import { check } from './check.mjs';
import { pack } from './pack.mjs';
import { solid } from './solid.mjs';

const here = (name) => path.join(ENGINE, 'pipelines/buildings', name),
  shared = (name) => path.join(ENGINE, 'shared', name);

export async function run(project, id) {
  const { job, jobFile, root, file, out, step, tool, finish } = open(project, 'buildings', id);
  const recipe = path.join(root, 'buildings', job.recipe ?? `${id}.sculta`);
  const raw = file('raw.glb'),
    baked = file('baked.glb'),
    light = file('light'),
    paint = file('textures');
  await step('model', [recipe], 0, [raw], () =>
    tool('model', process.execPath, [
      path.join(need('sculta-3d'), 'bin/sculta.mjs'),
      'eval',
      '--strict',
      '--scene',
      '--out',
      raw,
      recipe,
    ]),
  );
  await step('textures', [shared('textures.mjs')], job.materials, [paint], () => textures(job.materials, paint));
  await step(
    'bake',
    [raw, here('bake.py')],
    [job.materials, job.light, job.lightmap, job.yardRadius],
    [baked, `${light}.png`, file('bake.json')],
    () => {
      const text = tool('bake', BLENDER, [
        '-b',
        '--factory-startup',
        '--python-exit-code',
        '1',
        '-P',
        here('bake.py'),
        '--',
        jobFile,
        raw,
        baked,
        light,
      ]);
      const result = text.match(/^RESULT (.*)$/m);
      if (!result) throw new Error(`Blender ended without a result, see ${file('bake.log')}`);
      fs.writeFileSync(file('bake.json'), result[1]);
    },
  );
  const { lightScale } = JSON.parse(fs.readFileSync(file('bake.json'), 'utf8'));
  const files = [`${out}.glb`, `${out}.far.glb`];
  await step(
    'pack',
    [
      raw,
      here('solid.mjs'),
      baked,
      `${light}.png`,
      here('pack.mjs'),
      ...fs.readdirSync(paint).map((f) => path.join(paint, f)),
    ],
    0,
    files,
    async () => pack({ baked, textures: paint, light: `${light}.png`, lightScale, solids: await solid(raw), out }),
  );
  const result = await check(job, out),
    wrong = await faults(raw);
  // looked for in the raw model, where every piece still has its name
  for (const { part, what, at, ...more } of wrong.faults)
    result.problems.push(`${part} ${what} at ${at.join(', ')} ${JSON.stringify(more)}`);
  await step(
    'preview',
    [files[0], path.join(ENGINE, 'viewer/main.js'), shared('preview.mjs')],
    0,
    [`${out}.webp`],
    () =>
      preview(
        root,
        `${out}.webp`,
        ['threequarter', 'front', 'roof', 'game'].map((v) => `asset=${id}&view=${v}`),
      ),
  );
  finish({ files, ...result });
}
