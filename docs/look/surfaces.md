# Surfaces and UV

## Cloth and armour in this engine

```js
import { anime } from './engine/anime.js'; import { WARDROBE } from './engine/fabric.js';
anime(gltf.scene, { fabric: WARDROBE });
```

[`fabric.js`](../../runtime/fabric.js) draws threads, woven patterns, stitched seams, laced plates, lacquer, metal, straw and cord **in the shader, in true centimetres**. No picture is loaded, it is sharp at 10 cm, and it fades before it could flicker. It reads how large each part really is from the model. In our demo at 1920 x 1080 the frame rate was the same with and without it: 144 a second, the limit of that screen.

![Threads, seams and laced armour](../images/cloth.webp)

**Another model:** name its fields in 16ths of its picture.
```js
anime(model, { fabric: { jacket: { at: [0, 0, 8, 8], of: 'twill', pattern: 'waves', size: 9, seam: 1 } } });
```
`of`: linen, twill, silk, laced, lacquer, metal, straw, cord. `pattern`: waves, rings, hemp, hexagons, stripes. `size`: one repeat in cm.

**What makes clothes look real (ours):** true thickness at the edge, a seam where two pieces meet, a pattern that follows the cloth, three sizes of detail (fold 20 cm, pattern 9 cm, thread 1 mm), and worn places where hands and straps rub. **Bumps must stay weak:** strong ones glitter.

## Painted pixels on 3D

How many game characters are made: a simple shape, and a small picture wrapped round it that already holds light, worn edges and grain. [`paint.js`](../../runtime/paint.js) does it by itself for any shape.

![The same shapes, bare and painted, and the picture that is wrapped round one of them](../images/painted.webp)

```js
const { pieces, material } = paint([[{ geometry, as: { kind: 'wood', colour: '#a8672f', plank: 8, nails: true } }]], { texel: 44 });
```
Kinds: wood, iron, clay, stone, cloth, straw, skin, rind, flesh. `stamp` puts a small drawing on one side: a face, a sign. Fields of [`things.js`](../../templates/playground/things.js) show all of them.

**What painters do, and the code after them**
1. **Light and dark first, colour later.** The sun stands above: tops light, undersides dark, and the whole thing a little darker towards the ground.
2. **The hue walks.** Dark steps lean to blue, light ones to yellow, some 20 degrees at most for each step. Only darker and lighter looks like mud.
3. **A sharp light line on worn edges,** broken here and there, a dark one on edges that look down. This does more than any grain.
4. **Dark corners** where two parts meet.
5. **Seven steps for one colour,** hardly any dither.
6. **One size of pixel for everything** in the scene: 32 to 48 for a metre in a small world, characters of 128 pixels in all.
7. Show it without smoothing (`NearestFilter`), in soft light: strong lamps fight against the painted light.
8. What does not change the outline is painted, not modelled.

**Limit:** made for simple shapes, up to a few hundred flat sides. A smooth sculpture has too many; use `fabric.js` or a picture from a painter there.

## Materials in numbers, for realistic scenes

Starting values, from guides and from us; judge them by eye.

| Material | `MeshPhysicalMaterial` |
|---|---|
| cloth, velvet | roughness 0.8 to 0.9, sheen 1, sheenRoughness 0.3 to 0.5, sheenColor lighter than the cloth |
| silk, satin | roughness 0.35, sheen 0.6, anisotropy 0.8 |
| lacquer | roughness 0.35, clearcoat 1, clearcoatRoughness 0.03 |
| brushed metal | metalness 1, roughness 0.35, anisotropy 0.8 |
| skin | roughness 0.45 to 0.6, sheen 0.2 to 0.4 pale red |
| glass | try a clear, very smooth surface first; `transmission` draws the scene once more |

Metal is 0 or 1, never between. Pictures: `anisotropy = 8`, otherwise floors blur.

## UV: laying the surface flat

**How sharp?** Pixels per metre = picture size x share of the picture / real length. A 2048 picture whose half covers 1 m gives 1024.

| What | Pixels per metre |
|---|---|
| seen in the hand, first person | 1024 to 2048 |
| player, seen from behind | 512 to 1024 |
| houses, ground, props | 256 to 512, tiled |
| far away | 64 to 256 |

Sources differ by a factor of two. **More important: neighbours must have the same sharpness.** Within one hero prop the sharpest and the coarsest part should differ by less than 1.5; the face may have more, hidden undersides half.

**Rules**
1. Apply the scale before unwrapping.
2. Every hard edge gets a cut; every cut goes where nobody looks: inside of the arm, under the belt, between two materials.
3. Belts, straps and bands become straight rectangles. Slanted ones show steps.
4. Space between islands: 8 px at 1024, 16 at 2048; the paint runs on over the edge by twice as much. Too little, and seams show from afar.
5. Left and right may share the same place in the first UV set. **Never in the second**, which holds baked light: nothing may overlap there or leave the square.
6. Three.js calls the second set `uv1`: `lightMap.channel = 1`, `flipY = false`.
7. Normal pictures: green points up (OpenGL) for glTF and Three.js. Bumps that look like dents mean it is turned round.

**Look at it:** put a chequered picture on the model. Squares must stay square and be equally large.

**Fewer pictures:** one narrow picture with strips of wood, stone and trim serves a whole village; one small palette picture serves every flat-coloured thing. Fewer materials means fewer draw calls.

## Anime shading: what the best do

- **Genshin Impact** (rebuilt by fans, translated from Chinese): besides colour, one picture holds four masks: shine, shadow lean, shine detail, and kind of material. The kind picks a row in a small ramp picture, with rows for day and night. So the shadow of skin is another colour than the shadow of cloth.
- **Faces** do not use real light. One picture says from which angle on each spot lies in shadow; compare it with the direction of the sun. Turn the light, not the picture. Load it as data, not as colour.
- **Guilty Gear Xrd** (talk at GDC 2015, Japanese report): about 40,000 polygons a fighter, **no normal pictures**; the makers set the light by hand and gave the face a lamp of its own. Lines inside the figure lie along polygon edges, so they stay clean at any size.
- **Light edge:** not a plain Fresnel, but where the depth behind is much greater. The band has the same width everywhere.
- **Outline:** a second, slightly larger body turned inside out, in a dark tone of the part's own colour, not black.
- **Shadow edge glows warm** by a little: `warm` in [`anime.js`](../../runtime/anime.js) (ours).

Learn the method. **Never use files taken out of those games.**

Sources: [a hand-painted character](https://80.lv/articles/modeling-and-texturing-an-interesting-hand-painted-game-ready-3d-character), [hue shifting](https://the-pixel.art/articles/hue-shifting-pixel-art-shading/), [sizes of small textures](https://lowbitlab.github.io/ps1-textures/), [UV and light maps](https://docs.mint.gg/guides/uv-unwrapping-texel-density-and-lightmaps-guide) (a seller's guide), [texel density](https://www.beyondextent.com/deep-dives/deepdive-texeldensity), [physical materials](https://threejsresources.com/guides/physical-material), [Genshin shading 1](https://juejin.cn/post/7206577654933569596), [2](https://juejin.cn/post/7207631397094948920), [Guilty Gear Xrd](https://game.watch.impress.co.jp/docs/news/20150307_691725.html), [toon character](https://80.lv/articles/breakdown-toon-style-character-with-inking-in-zbrush-substance-3d).
