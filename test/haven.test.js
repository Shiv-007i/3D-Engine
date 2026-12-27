// Poly Haven without the internet: a small model stands in for theirs.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { Document, NodeIO } from '@gltf-transform/core';
import sharp from 'sharp';
import { download, haven } from '../shared/haven.mjs';

const md5 = (b) => createHash('md5').update(b).digest('hex'),
  at = (name) => `https://dl.polyhaven.org/file/${name}`;

async function shelf(t) {
  const doc = new Document(),
    buffer = doc.createBuffer().setURI('Desk.bin'),
    put = (type, a) => doc.createAccessor().setBuffer(buffer).setType(type).setArray(new Float32Array(a)),
    picture = await sharp({ create: { width: 8, height: 8, channels: 3, background: '#a86' } })
      .jpeg()
      .toBuffer(),
    wood = doc
      .createMaterial()
      .setBaseColorTexture(
        doc.createTexture().setMimeType('image/jpeg').setImage(picture).setURI('textures/Desk_diff.jpg'),
      ),
    part = doc
      .createPrimitive()
      .setMaterial(wood)
      .setAttribute('POSITION', put('VEC3', [0, 0, 0, 1, 0, 0, 0, 1, 0]))
      .setAttribute('NORMAL', put('VEC3', [0, 0, 1, 0, 0, 1, 0, 0, 1]))
      .setAttribute('TEXCOORD_0', put('VEC2', [0, 0, 1, 0, 0, 1]));
  doc.createScene().addChild(doc.createNode().setMesh(doc.createMesh().addPrimitive(part)));
  const { json, resources } = await new NodeIO().writeJSON(doc),
    main = Buffer.from(JSON.stringify(json)),
    files = { 'Desk.gltf': main, ...resources },
    entry = (n) => ({ url: at(n), md5: md5(files[n]) }),
    include = Object.fromEntries(Object.keys(resources).map((n) => [n, entry(n)])),
    asked = [];
  t.mock.method(globalThis, 'fetch', async (url, { headers }) => {
    asked.push(headers['user-agent']);
    url = String(url);
    if (url.includes('assets?t=models'))
      return Response.json({ Desk_01: { name: 'Desk', tags: ['school'], polycount: 1 }, Cup: { name: 'Cup' } });
    if (url.includes('assets?t=hdris')) return Response.json({ hall: { name: 'Hall', tags: ['School'] } });
    if (url.endsWith('/files/Desk_01'))
      return Response.json({ gltf: { '1k': { gltf: { ...entry('Desk.gltf'), include } } } });
    const name = Object.keys(files).find((n) => url === at(n));
    return name ? new Response(files[name]) : new Response('', { status: 404 });
  });
  const project = fs.mkdtempSync(path.join(os.tmpdir(), 'haven-'));
  t.after(() => fs.rmSync(project, { recursive: true, force: true }));
  return { project, asked, files };
}

test('a model of Poly Haven is found, fetched and packed into one small file', async (t) => {
  const { project, asked } = await shelf(t);
  assert.deepEqual(await haven(project, ['find', 'school']), ['model Desk_01  1 triangles', 'sky hall']);
  for (let i = 0; i < 2; i++) {
    const got = await haven(project, ['model', 'Desk_01']); // twice: its own older copy may be replaced
    assert.deepEqual([got.status, got.metrics.triangles, got.files], ['ok', 1, ['3d/out/desk_01/desk_01.glb']]);
  }
  assert.ok(asked.every((a) => a.startsWith('agent-3d')));
});

test('damaged files, strange addresses and names, and work that is in the way are refused', async (t) => {
  const { project, files } = await shelf(t),
    mine = path.join(project, '3d/out/desk_01');
  await assert.rejects(haven(project, ['model', '../x']), /not a name/);
  await assert.rejects(haven(project, ['model', 'Nothing']), /404/);
  await assert.rejects(download({ url: 'https://example.com/a' }), /unexpected address/);
  fs.mkdirSync(mine, { recursive: true });
  fs.writeFileSync(path.join(mine, 'report.json'), '{"kind":"buildings"}');
  await assert.rejects(haven(project, ['model', 'Desk_01']), /something else/);
  fs.rmSync(mine, { recursive: true });
  files['Desk.bin'] = Buffer.from('half');
  await assert.rejects(haven(project, ['model', 'Desk_01']), /damaged/);
  assert.ok(!fs.existsSync(mine));
});
