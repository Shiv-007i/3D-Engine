---
name: 3d-engine
description: Build game-ready 3D buildings and props (GLB with painted textures, baked light, far version and preview sheet) from a short recipe with one command. Use when a game asset must be made, changed or checked.
---

# 3D engine

`npm run asset -- <id>` runs everything and prints one line of JSON: status, files, metrics, problems.
Then look at one picture: `assets/environments/<id>/<id>.webp`. Read a log in `generated/<id>/` only if a step fails.

| Step | Tool | Reads | Makes |
|---|---|---|---|
| model | Sculta | `pipeline/recipes/<id>.sculta` | shapes, one material name per surface |
| textures | sharp, Poly Haven | `materials` in `pipeline/jobs/<id>.json` | painted colour and relief |
| bake | Blender Cycles | `light`, `lightmap` in the job | soft sky and bounced light |
| pack | glTF-Transform | all of the above | `<id>.glb`, `<id>.far.glb` |
| check | glTF validator | `budget` in the job | problems, or none |
| preview | Three.js in Chrome | the finished files | the picture sheet |

Steps whose input has not changed are skipped. A changed shape or light means a new bake (about a minute);
a new texture does not, unless its settings in the job change.

## A new asset

1. Copy the recipe and job of `house_01`. Change shapes in the recipe; colours, light and budget in the job.
2. Run it, look at the sheet once, list every fault, fix them together, run again.
3. After two failed rounds change the approach or ask for a reference picture.

`npm run view` then `http://localhost:5190/?asset=<id>` to walk round it. `&light=0` shows it without baked light.

## Sculta: what costs time if you do not know it

- `npx sculta spec` is the whole language, about 700 words. `--topic curves|uv|scene|deform` for more.
- Z up, metres, front towards -Y, standing on 0.
- At most 8192 function calls in one recipe: work curves out once into lists, then index them.
- Write `axis="x"` in quotes. A loop variable called x outlives its loop.
- Names starting with `_` are not exported. Every other name becomes a part.
- Parts may touch and overlap, but a beam whose top is above the roof shows through it.

## In the game

The baked light lies in the occlusion slot (second UV, sRGB). After loading:

```js
material.lightMap = material.aoMap;
material.aoMap = null;
material.lightMap.colorSpace = THREE.SRGBColorSpace;
material.lightMapIntensity = gltf.asset.extras.lightScale;
```

Give baked things one sun with shadows and no ambient or hemisphere light. The sun's direction and colour
must be those of the job, or shadows and baked light disagree.

## Limits today

- Buildings and props only. No characters, skeletons, trees or terrain.
- Each asset carries its own textures. A village needs one shared set.
- Hullyeah is installed but not used: its collision hulls for house_01 were far too full (91 % concavity).
- Baked light fits one time of day and a building that stands by itself.
