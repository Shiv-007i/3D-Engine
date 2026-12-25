// For realistic projects: a head with sculpted hair (.glb, its skin painted green) -> hair cards (.glb) and a picture, with mesh-2-hair.
import fs from 'node:fs';
import path from 'node:path';
import { preview } from '../../shared/preview.mjs';
import { slashes } from '../../shared/steps.mjs';
import { need } from '../../shared/tools.mjs';

export async function run(project, head, cards = 180) {
  need('mesh-2-hair');
  if (!head || !fs.existsSync(head))
    throw new Error(
      'hair <head.glb> [cards]: a head with sculpted hair, its skin painted green. An example is in tools/mesh-2-hair/example',
    );
  const id = path
      .basename(head, '.glb')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_'),
    out = path.join(project, '3d/out', `hair_${id}`),
    file = path.join(out, `hair_${id}.glb`);
  fs.mkdirSync(out, { recursive: true });
  fs.copyFileSync(head, path.join(out, 'head.tmp.glb'));
  try {
    await preview(
      path.join(project, '3d'),
      file.replace('.glb', '.webp'),
      [`head=/hair_${id}/head.tmp.glb&cards=${+cards}`],
      { path: 'hair.html', columns: 1, take: file, patience: 150 },
    );
  } finally {
    fs.rmSync(path.join(out, 'head.tmp.glb'));
  }
  console.log(
    JSON.stringify({
      asset: `hair_${id}`,
      files: [slashes(path.relative(project, file))],
      megabytes: +(fs.statSync(file).size / 1e6).toFixed(2),
    }),
  );
}
