# Grass pipeline

One tile of real blades, repeated round the camera. Made with ProcThreeTree: `node cli.mjs tools add procthreetree` once (6 MB). The finished `meadow` is in the repo and needs nothing.

`node cli.mjs new grass my_field`, then `node cli.mjs grass my_field`. In the job: `tile` goes to ProcThreeTree (`preset` lawn, meadow, pasture, tussock, prairie, sedge, woodland, alpine; `height`, `size`, `seed`), `colours` are ours: `root`, `tip`, `dry`.

```js
import { createGrass, loadGrass } from '<engine>/runtime/grass.js';
import { wind } from '<engine>/runtime/wind.js';
const grass = createGrass(await loadGrass(loader, '/meadow/meadow'), { grows: (x, z) => 1, area: 64 });
scene.add(grass.group);
wind.update(seconds); grass.update(camera, hero.position);     // each frame
```

`grows` says how thick it stands at a place, 0 to 1: that is how paths and courts are kept free (`demo/world.js`).

## Why it is cheap

- Blades are in random order: a far ring draws only the first part of the list. Those that stay are wider, so the meadow keeps its cover.
- Only the nearest 9 m have blades that bend; further out a blade is one triangle. That halved the triangles.
- Tiles outside the picture are not drawn. Grass takes shadows and throws none: shadows from grass cost a lot in every source we read.
- One draw call for each ring.

## Why it looks full

- Neighbours form clumps that share height and lean.
- A blade seen from its edge turns a little towards the eye.
- The ground has the colour of the grass from afar, so its end cannot be seen.
- Low sun shines through the tips; gusts brighten them, and the same gust moves trees and cloth.

Ideas from Ghost of Tsushima as others rebuilt them: [Unity-Grass](https://cainrademan.github.io/Unity-Grass/), [GodotGrass](https://github.com/2Retr0/GodotGrass), and [grass in Three.js with WebGPU](https://discourse.threejs.org/t/high-performance-grass-rendering-in-three-js-webgpu/94175). We found no first-hand description of the grass in Zelda or Genshin Impact.
