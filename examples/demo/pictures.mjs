// node examples/demo/pictures.mjs [seconds of the film ...] : one sheet with moments of the film. Without seconds it renews docs/images/demo.webp
import path from 'node:path';
import { preview } from '../../shared/preview.mjs';
import { ENGINE } from '../../shared/steps.mjs';

const wanted = process.argv.slice(2).map(Number),
  times = wanted.length ? wanted : [3, 11, 16, 22, 25, 40];
await preview(
  path.join(ENGINE, 'examples/3d'),
  path.join(ENGINE, wanted.length ? 'generated/film.webp' : 'docs/images/demo.webp'),
  times.map((t) => `film=${t}`),
  {
    page: 'examples/demo',
    columns: wanted.length ? 3 : 2,
    tile: wanted.length ? [640, 360] : [960, 540],
    window: [1280, 720],
    patience: 150,
  },
);
process.exit();
