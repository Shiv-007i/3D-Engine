// node demo/pictures.mjs [seconds of the film ...] : one sheet with moments of the film. Without seconds it renews docs/proof/demo.webp
import path from 'node:path';
import { preview } from '../shared/preview.mjs';
import { ENGINE } from '../shared/steps.mjs';

const wanted = process.argv.slice(2).map(Number), times = wanted.length ? wanted : [2.4, 10, 15.6, 14.0, 23, 38];
await preview(path.join(ENGINE, '3d'), path.join(ENGINE, wanted.length ? 'generated/film.webp' : 'docs/proof/demo.webp'), times.map((t) => `film=${t}`), { page: 'demo', columns: wanted.length ? 3 : 2, tile: wanted.length ? [640, 360] : [960, 540], window: [1280, 720], patience: 150 });
process.exit();
