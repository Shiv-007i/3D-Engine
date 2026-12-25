// job -> measured body with fitted clothes and bones -> painted picture -> small file -> check -> preview
import fs from 'node:fs';
import path from 'node:path';
import { drawCalls, gltf, standardErrors, triangles } from '../../shared/gltf.mjs';
import { preview } from '../../shared/preview.mjs';
import { BLENDER, ENGINE, open } from '../../shared/steps.mjs';
import { createCloth } from '../../runtime/cloth.js';
import { clipping } from './clipping.mjs';
import { movement } from './movement.mjs';
import { pack } from './pack.mjs';
import { paint } from './paint.mjs';

const here = (name) => path.join(ENGINE, 'pipelines/characters', name);
const NEEDED = [
  'Hips',
  'Spine',
  'Spine1',
  'Spine2',
  'Neck',
  'Head',
  ...['Left', 'Right'].flatMap((s) =>
    ['Shoulder', 'Arm', 'ForeArm', 'Hand', 'HandThumb1', 'HandIndex1', 'UpLeg', 'Leg', 'Foot', 'ToeBase'].map(
      (b) => s + b,
    ),
  ),
];

// the outfit has fixed measures; outside this range numbers can look fine while plates hang at the elbows (tried, see GUIDE.md)
const FITS = { ronin: { height: 0.62, weight: 0.42, muscle: 0.62 } },
  LEEWAY = 0.13;
export const misfit = ({ outfit, body = {} }) =>
  Object.entries(FITS[outfit] ?? {})
    .filter(([k, v]) => body[k] !== undefined && Math.abs(body[k] - v) > LEEWAY)
    .map(
      ([k, v]) =>
        `the outfit ${outfit} is made for ${k} ${v}, this body has ${body[k]}: look at hat, cloak and shoulders in the picture`,
    );

export async function check(job, file) {
  const io = await gltf(),
    doc = await io.read(file),
    root = doc.getRoot(),
    problems = await standardErrors(file),
    b = job.budget;
  const skin = root.listSkins()[0],
    names = skin?.listJoints().map((j) => j.getName()) ?? [];
  const metrics = {
    triangles: triangles(doc),
    drawCalls: drawCalls(doc),
    megabytes: +(fs.statSync(file).size / 1e6).toFixed(2),
    bones: names.length,
    chains: new Set(names.filter((n) => n.startsWith('spring_')).map((n) => n.replace(/_\d+$/, ''))).size,
  };
  for (const n of NEEDED) if (!names.includes(`mixamorig:${n}`)) problems.push(`bone ${n} is missing`);
  let loose = 0,
    low = Infinity;
  for (const mesh of root.listMeshes())
    for (const p of mesh.listPrimitives()) {
      const w = p.getAttribute('WEIGHTS_0'),
        pos = p.getAttribute('POSITION'),
        one = [],
        at = [];
      for (let i = 0; i < pos.getCount(); i++) {
        if (Math.abs(w.getElement(i, one).reduce((a, c) => a + c, 0) - 1) > 0.02) loose++;
        low = Math.min(low, pos.getElement(i, at)[1]);
      }
    }
  if (loose) problems.push(`${loose} points do not hang on the bones properly`);
  if (Math.abs(low) > 0.01) problems.push(`stands ${low.toFixed(3)} m from the ground`);
  if (metrics.triangles > b.triangles) problems.push(`${metrics.triangles} triangles, budget ${b.triangles}`);
  if (metrics.megabytes > b.megabytes) problems.push(`${metrics.megabytes} MB, budget ${b.megabytes}`);
  if (metrics.bones > b.bones) problems.push(`${metrics.bones} bones, budget ${b.bones}`);
  // he runs, stops and spins, on a slow and on a fast screen
  for (const rate of [30, 144]) {
    const cloth = await movement(
      file,
      (r) => {
        const c = createCloth(r);
        c.settle();
        return c;
      },
      rate,
    );
    metrics[`cloth${rate}`] = cloth;
    if (cloth.apart > 30) problems.push(`cloth: strips come ${cloth.apart} % apart at ${rate} pictures a second`);
    if (cloth.inLegsCm > 4.5) problems.push(`cloth: ${cloth.inLegsCm} cm inside the legs at ${rate} pictures a second`);
    if (cloth.shakeMm > 2.5) problems.push(`cloth: trembles ${cloth.shakeMm} mm at rest at ${rate} pictures a second`);
  }
  // the real skin while he runs, rolls and fights
  const skinned = await clipping(file, { every: 11 });
  metrics.inBodyPercent = Object.fromEntries(Object.entries(skinned).map(([k, v]) => [k, v.percent]));
  if (skinned.cape?.percent > 1.3) problems.push(`cloth: ${skinned.cape.percent} % of the cloak goes through the body`);
  return { metrics, problems };
}

export async function run(project, id) {
  const { job, jobFile, root, file, out, step, tool, finish } = open(project, 'characters', id);
  const outfit = here(`outfits/${job.outfit}.py`),
    model = file('model.glb'),
    picture = file('clothes.webp'),
    done = `${out}.glb`;
  await step('model', [here('build.py'), here('regions.json'), outfit], [job.body, job.seed], [model], () =>
    tool('model', BLENDER, ['-b', '--python-exit-code', '1', '-P', here('build.py'), '--', jobFile, model]),
  );
  await step('paint', [here('paint.mjs'), here('regions.json')], [job.colours, job.crest], [picture], () =>
    paint(job, picture),
  );
  await step('pack', [model, picture, here('pack.mjs')], 0, [done], () => pack({ model, picture, out: done }));
  const result = await check(job, done);
  result.problems.push(...misfit(job));
  await step(
    'preview',
    [
      done,
      ...[
        'viewer/main.js',
        'viewer/character.js',
        'runtime/anime.js',
        'runtime/cloth.js',
        'runtime/moves.js',
        'shared/preview.mjs',
      ].map((f) => path.join(ENGINE, f)),
    ],
    0,
    [`${out}.webp`],
    () =>
      preview(
        root,
        `${out}.webp`,
        [
          'view=body&turn=0',
          'view=body&turn=90',
          'view=body&turn=180',
          'view=portrait',
          'view=body&turn=90&move=1&at=3.8',
          'view=body&turn=150&move=1&at=3.8',
          'view=body&turn=90&move=1&at=6.6',
          'view=body&turn=35&pose=guard',
        ].map((v) => `asset=${id}&${v}`),
      ),
  );
  finish({ files: [done], ...result });
}
