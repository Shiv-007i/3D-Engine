// node examples/demo/speed.mjs : how long one picture of the demo takes on this computer, and what its parts cost. Close other heavy programs first.
import fs from 'node:fs';
import path from 'node:path';
import { preview } from '../../shared/preview.mjs';
import { ENGINE } from '../../shared/steps.mjs';

const file = path.join(ENGINE, 'generated/speed.json');
fs.mkdirSync(path.dirname(file), { recursive: true });
await preview(path.join(ENGINE, 'examples/3d'), path.join(ENGINE, 'generated/speed.webp'), ['free=1&speed=1'], {
  page: 'examples/demo',
  columns: 1,
  tile: [1280, 720],
  window: [1920, 1080],
  take: file,
});
console.log(fs.readFileSync(file, 'utf8'));
process.exit();
