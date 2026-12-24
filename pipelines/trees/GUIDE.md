# Tree pipeline

For trees and forests. About 10 seconds a tree; no Blender. Examples: `sakura_pink`, `sakura_white`, `ginkgo_gold`, `pine_black`.

| Step | File | Makes |
|---|---|---|
| grow | `grow.mjs` | leaf clouds spread through the crown, then a branch from each back to the nearest wood |
| leaves | `leaves.mjs` | the picture on a leaf card: `blossom`, `ginkgo` or `needle` |
| photograph | `photograph.mjs` | the far tree: its picture from sixteen sides |
| pack, check, preview | `pack.mjs`, `run.mjs` | `<id>.glb`, `<id>.far.glb`, the picture sheet |

The sheet shows: the tree, the view from below, the three versions side by side, a grove of 900.

## The job, `3d/trees/<id>.json`

| Setting | Meaning |
|---|---|
| `seed` | another number, another tree of the same kind |
| `trunk` | `radius` and `fork` (height of the first branches) in metres, `lean`, `gnarl` (0 straight, 0.8 twisted), `arch` of the branches |
| `crown` | `centre` and `size` (half widths) in metres, number of `clouds`, their radius from-to in `cloud`, `flat` (0.3 pads as on a pine, 1 balls), `lowest` (-0.4 umbrella, -0.9 round), `hollow` |
| `leaves` | `shape`, number of `cards`, their `size` in metres, `colours` from shade to light |
| `bark` | a Poly Haven texture and the colour it is pulled to |

## Why a forest is cheap

1. **Few parts, used many times.** All trees of a kind are drawn in at most five calls, plus shadows.
2. **Leaves thin out without a jump.** Cards are stored in random order, so the first 40 % are a thinner tree of the same shape. With distance cards drop out one by one and the others grow by 1/sqrt(share), so the crown keeps its cover.
3. **Far trees are pictures.** Two triangles, with the way each point faces, so the sun still lights them. They fade in over 7 m.
4. **Nothing outside the view is drawn.**

Measured on an RTX 4050 laptop, 900 cherry trees, 1920 x 1080 with 4x smoothing and shadows:
1.6 ms a picture and 0.34 million triangles, against 6.6 ms and 12.8 million with all trees whole.

Rockstar has not published how GTA 6 draws its trees. These are known methods: stochastic simplification,
impostors, and reusing parts as in [Unreal's Nanite Foliage](https://dev.epicgames.com/documentation/en-us/unreal-engine/nanite-foliage).

## In the game

```js
import { createForest, loadTree } from '<engine>/runtime/forest.js';   // or copy the file into the project
const kind = await loadTree(gltfLoader, '/trees/sakura_pink');          // the loader needs the meshopt decoder
const forest = createForest(kind, [{ x, y, z, turn, size }], { sky, ground, wind });
scene.add(forest.group);
forest.update(camera, seconds);                                         // every frame
```

One forest for each kind of tree. It brings its own soft light (`sky`, `ground`), so no ambient light is needed.
`full`, `middle`, `far` and `blend` are the distances in metres; make them smaller for weak machines.

`kind.solid` holds the trunk as balls `[x, y, z, radius]`, thick wood below 2.4 m only.

## Limits today

- Leaves do not receive shadows from houses. Far trees throw none.
- Pictures are taken from a little above eye level; from high up far trees look flat.
- No falling petals, no bare or broken trees yet.
