import assert from 'node:assert/strict';
import test from 'node:test';
import { clipping } from '../pipelines/characters/clipping.mjs';

test('the clothes stay outside the body while he runs, rolls, jumps and fights, and hang still when he stands', async () => {
  const c = await clipping('examples/3d/out/crimson_ronin/crimson_ronin.glb', { every: 11 });
  assert.ok(c.cape.percent < 1.3, `cloak in the body: ${c.cape.percent} %`);
  assert.ok(clipping.cloakUnderCoat < 2, `cloak under the coat: ${clipping.cloakUnderCoat} %`);
  for (const k of ['coat', 'front', 'apron', 'tail'])
    assert.ok(c[k].percent < 1.5, `${k} in the body: ${c[k].percent} %`);
  assert.ok(clipping.tremble < 4, `trembles ${clipping.tremble} mm`);
});
