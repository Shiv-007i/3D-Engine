// node sites/poster.mjs <site>     the first picture as a still image, laptop and phone: it is there before the 3D is, and stays if there is none
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { openEye } from '../shared/photo.mjs';
import { serve } from '../shared/preview.mjs';
import { ENGINE } from '../shared/steps.mjs';

const id = process.argv[2] ?? 'wanderer', dir = path.join(ENGINE, 'sites', id), server = await serve(path.join(ENGINE, '3d'), 5241, `sites/${id}`), eye = await openEye();
for (const [name, width, height] of [['poster', 1600, 1000], ['poster-tall', 780, 1688]]) {
  const phone = height > width, r = await eye.photo(`http://localhost:${server.config.server.port}/?still=0`, { width: phone ? width / 2 : width, height: phone ? height / 2 : height, ratio: phone ? 2 : 1, phone, ready: 'document.documentElement.classList.contains("done")', then: 'document.querySelectorAll("header,main,footer").forEach(e=>e.style.visibility="hidden")', settle: 900 });
  await sharp(r.png).webp({ quality: 80 }).toFile(path.join(dir, `${name}.webp`)); console.log(name, `${Math.round(fs.statSync(path.join(dir, `${name}.webp`)).size / 1000)} KB`, r.errors.join(' | '));
}
await eye.close(); await server.close(); process.exit();
