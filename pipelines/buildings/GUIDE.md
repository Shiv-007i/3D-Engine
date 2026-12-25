# Building pipeline

For houses, gates, walls, bridges, furniture and other built things. About 100 seconds for a new house, most of it baking.

| Step | Tool | Reads | Makes |
|---|---|---|---|
| model | Sculta | `3d/buildings/<id>.sculta` | shapes, one material name per surface |
| textures | sharp, Poly Haven | `materials` in `3d/buildings/<id>.json` | painted colour and relief |
| bake | Blender Cycles | `light`, `lightmap` in the job | soft sky and bounced light |
| pack | glTF-Transform | all of the above | `<id>.glb`, `<id>.far.glb` |
| check | glTF validator | `budget` in the job | problems, or none |
| preview | Three.js in Chrome | the finished files | the picture sheet |

Shapes are in the recipe; colours, light and budget in the job. `&light=0` in the viewer shows it without baked light.

## Faults

After every build `shared/faults.mjs` looks at each single piece: `floats`, `ends in air`, `pokes` (a little way through the roof), `flickers` (two materials in one plane), `hole`, `inside out`. It says which part, where, and by how many centimetres. Gaps under 2 cm are left alone.
Tried on ten broken houses it was tuned on (10 found) and on ten broken shrines it had not seen (9 found), with no false alarm. **It misses** a short post whose gap is hidden by a ring round its foot. Roof rules need a material with `roof` in its name.
Lists of parts share a number: `porch_post 3 of 4` is the third piece of that part.

## Another look without another shape

`texture` under `materials` takes the name of any of the 878 textures of [Poly Haven](https://polyhaven.com/textures), fetched once. Many are worn or mossy already, the cheapest way to make a house look old:

```json
"plaster": { "texture": "worn_mossy_plasterwall", "metres": 2.4, "tint": [232, 216, 186], "keep": 0.6, "contrast": 1.2 }
```

`keep` is how much of its own colour stays (0 only the tint, 1 all), `contrast` how strong its marks are. List of all names: https://api.polyhaven.com/assets?t=textures

![The same house, four names changed](../../docs/images/textures.webp)

## Sculta: what costs time if you do not know it

- `npx sculta spec` in the engine's folder is the whole language, about 700 words. `--topic curves|uv|scene|deform` for more.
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

`gltf.asset.extras.solid` holds what one can bump into: `boxes` for people, `roof` (roof and cloth) for cameras only, each
`[x0, y0, z0, x1, y1, z1]` in metres. `examples/demo/physics.js` shows how to walk among them. People need 1.9 m under every beam they
should pass, hat included: `house_01` was built a little low and stands at 1.25 times its size in the demo.

## Limits today

- Each building carries its own textures. A village needs one shared set.
- Baked light fits one time of day and a building that stands by itself.
- Hullyeah is installed but not used: its collision hulls for house_01 were far too full (91 % concavity).
