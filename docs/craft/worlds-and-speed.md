# Beautiful worlds that run on weak laptops

How Genshin, Ghost of Tsushima, Yotei and Sky look the way they do, and what a browser can take from it. **(ours)** marks our own judgement.
See also [Outside tools](../outside-tools.md), where we studied Genshin's and Zelda's grass, level of detail and Crimson Desert.

## Look

1. **Grey first.** Sky's artists judge a place almost without colour: brightest light, outline, open view. Colour comes after ([80.lv](https://80.lv/articles/how-to-design-emotional-game-environments-for-sky-children-of-the-light/)).
2. **Everything moves.** This was a goal from Tsushima's first day; at times 60,000 leaves are in the air ([VFX Voice](https://vfxvoice.com/creating-the-way-of-the-warrior-for-ghost-of-tsushima/)). One wind for trees, grass, cloth, smoke and sound.
3. **Few kinds, many of each.** A whole field of one flower, a whole wood of one tree. Variety makes noise, repetition makes a picture.
4. **Empty beside full.** Chinese landscape painting guided Genshin's marsh: reeds in front, water, peaks far away ([Liyue notes](https://animonlifeofficial.com/genshin-impact-info/1tsn2rgqwixckjr723bx8sb6fjdaj1)).
5. **Narrow, then wide.** Before every great view there is a gate, a tunnel, a narrow path.
6. **Clean.** Genshin's makers wrote two lists: avoid dirty, noisy, dark; aim for fresh, bright, clean ([slides, Japanese](https://www.docswell.com/s/UnityJapan/KWRPQ5-210617-unity-dojo20211mihoyozhenzhongyi)).
7. **Shadow is never black.** Leaves in shade get a lowest brightness ([Famitsu](https://www.famitsu.com/news/202107/22228078.html)).
8. **A colour for each part of the story.** Sky gives each age of life its light: pale violet morning to dark blue night ([CG World](https://cgworld.jp/feature/202008-gdcsky.html), Japanese).

## Lead without arrows

- Far: a mountain, a tower, one red tree on a hill. Middle: the path changes its ground, a gate frames the goal. Near: a lantern, a colour, a bird.
- Tsushima: wind, birds, foxes and flowers show the way. The wind became a compass only because the art director asked whether the leaves could point ([PlayStation Blog](https://blog.playstation.com/2021/01/12/how-stunning-visual-effects-bring-ghost-of-tsushima-to-life/), quoted from a search result, not read in full).
- When all alleys in Sky's market looked alike, they added tall things and coloured roofs *above* the tents.
- Houses follow the people who live in them: for an inn in Liyue the artists asked first where the porters rest and where the food comes from.

## How Genshin pays for it (PlayStation 4)

From the technical director's slides, linked above:

| What | Trick | Gain |
|---|---|---|
| Sun shadows | 8 rings; the near 4 every picture, one of the far 4 in turn | 5 instead of 8 drawings |
| Soft edges | a small mask finds where edges are; only there the costly filter | 2 to 2.6 ms → 1.3 to 1.7 ms |
| Shade in corners | half size, plus **simple capsules on the bones** for people | people stand on the ground instead of floating |
| Lights | the picture cut into tiles and depths; about a thousand lights | |
| Fog | under 1 ms, coarse; rays of light in a separate pass, because the fog alone looked dirty | |
| Enemies' minds | three levels: fighting, visible, out of sight | 30 people for 0.5 ms ([Famitsu](https://www.famitsu.com/news/202107/23228135.html)) |

Worth taking into a browser (ours): far shadows in turns, a capsule or soft blot under every person, minds that sleep when unseen. The rest needs more than a weak laptop has.

## Grass

Tsushima, as far as outsiders can describe it ([summary](https://threadreaderapp.com/scrolly/1688939411575119872), [Unity copy](https://cainrademan.github.io/Unity-Grass/), [Godot copy, MIT](https://github.com/2Retr0/GodotGrass)):

- Every blade is a curve of 15 points near, 7 far, and melts from one to the other.
- Blades stand in **clumps** that share height, colour and direction. This is what makes it look like a meadow and not like a carpet.
- Normals are tilted outwards, so a flat blade looks round. Blades seen from the edge are turned a little to the eye.
- Far away: fewer and wider blades, in the end only a painted ground.
- Far normals bend towards the ground's. This stops the glitter.
- Wind is a big noise picture sliding along; bend by the *square* of the height.

Our [`grass.js`](../../runtime/grass.js) does most of this. **Not done yet**: clumps with a common direction, and the melting between near and far blades. Both are worth trying next.

## Speed in Three.js

Order of work: **measure, then draw calls, then triangles, then your own JavaScript, then overdraw, then shaders** ([forum](https://discourse.threejs.org/t/when-is-it-actually-beneficial-to-use-lod-in-three-js-for-performance/87697)).

| | Aim |
|---|---|
| Time | 16.7 ms a picture, of which about 10 are yours ([web.dev](https://web.dev/articles/rendering-performance)) |
| Draw calls | about 100 on phones, a few hundred on laptops, never over 1000 ([R3F](https://r3f.docs.pmnd.rs/advanced/scaling-performance), [forum](https://discourse.threejs.org/t/what-are-your-best-practices-for-keeping-three-js-scenes-performant-on-mobile-devices/95775)) |
| Triangles | 1 to 2 million on laptops (sources range up to 6) |
| Sharpness | `Math.min(devicePixelRatio, 2)`, less on weak machines, and **lower while moving** |
| Shadows | one light that casts them |
| New objects during play | none |

This engine's demo: 158 draw calls, 980,000 triangles, 4.2 ms on the machine it was made on.

- **Lower the sharpness by itself.** Watch the time of a picture; go down a step when it is too long, up again slowly, and stop switching after a few times. It is the strongest single lever on a weak graphics chip.
- **Crowds**: far people share a skeleton for each movement, or have the movement baked into a picture. One forum user drew 1,000 people at 60 pictures a second on an old laptop by sharing skeletons ([thread](https://discourse.threejs.org/t/optimization-of-large-amounts-100-1000-of-skinned-meshes-cpu-bottlenecks/58196)); others in the same thread got far less. Update far ones every fourth picture.
- **Many different small things** in one call: `BatchedMesh`. Many equal ones: `InstancedMesh`; with sorting, hiding and levels: [instanced-mesh](https://github.com/agargaro/instanced-mesh) (MIT, alive).
- `THREE.LOD` does **not** lower draw calls, and one user measured it making things slower.
- **KTX2 pictures** save graphics memory four to eight times, but unpacking takes time: ten of them took 0.9 s against 0.35 s for JPG on one laptop ([thread](https://discourse.threejs.org/t/ktx-loading-seems-to-take-too-long/35873)). Good for many large pictures, pointless for a few small ones.
- `compileAsync()` behind the loading picture. Otherwise the first cut stutters.
- Never read anything back from the graphics chip while playing: a millisecond or more each time ([MDN](https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices)).

**WebGPU or WebGL?** Not faster by itself. In one test with thousands of single objects WebGL was two to four times faster ([thread, version 181](https://discourse.threejs.org/t/webgpu-performance-issue/87939)); with few, large calls Cinderwake runs 1,050 enemies at 144 pictures a second on WebGPU. Stay with WebGL until something needs computing on the graphics chip, and measure both.

Worth testing here one day, since this repo already uses a recent Three.js: its built-in upscaling (draw smaller, sharpen after) and hiding what stands behind houses ([what is new](https://www.utsubo.com/blog/threejs-2026-what-changed)).

## The usual words, and where they are here

| Word | Meaning | Here |
|---|---|---|
| frustum culling | what lies beside the picture is not drawn | three.js does it by itself. Do not join a whole world into one mesh, or nothing can be left out |
| occlusion culling | what stands behind a wall is not drawn | rooms: `runtime/sight.js` |
| batching, instancing | many things in one call to the graphics card | `runtime/merge.js`, `InstancedMesh` in many parts |
| level of detail | far things get simpler | trees, grass, buildings (`.far.glb`) |
| billboard, imposter | a far thing is a picture of itself | trees, from 16 sides |
| light baking | light worked out once and kept in a picture | the building pipeline, in Blender |
| object pooling | bullets and sparks are used again, never made anew while playing | `drift.js`, `templates/playground/fx.js` |
| mesh quantization | corners stored with fewer digits | every model of the pipelines and of `haven` |
| tree shaking | unused code stays out of the page | works: `still` alone is 3.1 kB |
| audio synthesis | sound from numbers | `runtime/sound.js` |
| procedural generation | worlds from rules and a seed | nearly everything here |
| trim sheet | one picture with strips of edges and mouldings, shared by many models | **not here:** it wants a person who lays out the UVs. Our buildings share materials instead |

## Plan speed into the place

Sky's artists use the place itself: bent streets, walls, hills and big houses hide what lies behind, so it need not be drawn ([80.lv](https://80.lv/articles/how-to-design-emotional-game-environments-for-sky-children-of-the-light/)). Spend detail where people stand, not where they look past. Decide this in the first sketch.
