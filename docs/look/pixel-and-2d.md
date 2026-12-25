# Pixel art, ink, paint and 2D

Three ways to a game that looks 2D. Choose by who has to draw.

| Way | Take it when | In this engine |
|---|---|---|
| **3D shown as pixels, ink or paint** | the world is 3D, the look is not; camera and light may move | `createLook`, style `pixel`, `ink` or `paint` |
| **3D turned into sprite sheets** | a real 2D game in Phaser, PixiJS, Godot | `node cli.mjs sprites` |
| **flat figures in a 3D world** (HD-2D) | the charm of old role-playing games | sprite sheets in Three.js, see below |

## 3D as pixel art

```js
const look = createLook(renderer, { style: 'pixel', high: 240, palette: 'dusk' });
look.render(scene, camera, seconds);          // instead of renderer.render
```

![The demo as pixel art](../proof/pixel.webp)

Try it: `node cli.mjs demo`, then add `?look=pixel` to the address.

What makes it real pixel art and not a mosaic (all of it is in [`look.js`](../../runtime/look.js)):
1. **Drawn small**, 180 to 360 rows, and enlarged without smoothing. A filter over a large picture flickers.
2. **The camera moves in whole pixels**, and the picture is pushed back by the rest, so it still glides. Without this 3.1 % of the pixels crawled in our test, with it 0.
3. **The dots of the dither stick to the world**, not to the glass.
4. **Few colours, chosen:** 16 to 24 in ramps that turn towards blue in the dark and yellow in the light. `PALETTES` has three.
5. **One dark line** outside, one light line on edges that face the light.
6. Best with an orthographic camera, 16 to 32 pixels a metre, turned by 45 degrees and looking down by 30.

Not solved, here or elsewhere: a freely turning perspective camera always crawls a little.

## Drawn with ink

`style: 'ink'`: outlines from depth and surface direction, light in steps, strokes or printed dots in the dark, paper grain. `?look=ink` in the demo. 0.8 ms at 1920 x 1080 on an RTX 4050.
Works best with few colours and large quiet areas. On leaves and grass lower `line`, or they turn black.

![The demo drawn with ink](../proof/ink.webp)

## Painted, like the backgrounds of anime films

`style: 'paint'`, or `?look=paint` in the demo. Broad strokes far away, fine ones near the hero, so he stays clear.

![The demo as a painting](../proof/paint.webp)

- **How:** a Kuwahara filter. Round every point lie eight slices; the calmest one gives the colour. So surfaces become strokes and edges stay sharp. The strokes follow the lines of the picture.
- `brush`: half the width of a stroke, 4 to 8. Above that small things vanish.
- `detail`: how fine it is near the eye. `focus`: metres that stay fine.
- **The dearest style:** 2.6 ms at 1920 x 1080 on an RTX 4050. On weak computers draw at three quarters of the size. Not tried on a phone.

## Sprite sheets

```
node cli.mjs sprites crimson_ronin walk,run,slant palette=dusk high=64 ways=8 frames=8
```

One sheet for each movement: **rows are directions, columns are moments.** Beside it a `.normal.png` (for light in a 2D engine) and a `.json` in the shape that Phaser and Aseprite use. About 9 seconds a movement.

![Walking in eight directions, a cut, and the sheet for light](../proof/sprites.webp)

| Setting | Meaning | Given |
|---|---|---|
| `high` | height of a cell in pixels, 16 to 256; cuts get a larger cell at the same scale | 64 |
| `ways` | directions, the first looks at you; 1 is the view from the side, facing right: add `tilt=0` | 8 |
| `frames` | moments; standing takes 4 at most | 8 |
| `tilt` | how far the camera looks down, in degrees | 28 |
| `palette` | dusk, night, pocket, or your own `#101018,#e0c080` | all colours |

Good at 64 and more (ours). **Under 48 pixels a person should go over it:** faces and hands become mush, in every tool. Works with characters that have our bones or Mixamo's.

**The same road as *Dead Cells*:** one artist drew a model sheet, built a simple 3D figure, moved it with few key poses, and drew it small without smoothing, with a normal picture for light. His hero is 50 pixels high. He put extra pictures only before and after the key poses, never between them, and let effects carry the speed. He found no cure for single flickering pixels and left them.

**In Phaser** (tried with 4.3; the lamp needs the normal sheet):
```js
this.load.atlas({ key: 'run', textureURL: 'run.png', normalMap: 'run.normal.png', atlasURL: 'run.json' });
// in create():
this.anims.create({ key: 'run', frames: this.textures.get('run').getFrameNames().map((frame) => ({ key: 'run', frame })), frameRate: 10, repeat: -1 });
this.add.sprite(200, 350, 'run').setOrigin(0.5, 0.974).play('run').setLighting(true);      // the second number is "foot" in the JSON
this.lights.enable().setAmbientColor(0x55608a); this.lights.addLight(400, 150, 600, 0xffc27a, 3);
```
This plays every row; with eight directions take only the names of one: `run_2_0`, `run_2_1` ...

**Light on sprites:** one lamp near the player, raised above the plane or everything stays dark, ambient as a tint and not as brightness. Test: does the figure stand out in grey?

## Flat figures in a 3D world

Named by Square Enix for *Octopath Traveler*. Sprites stand upright in a 3D world, cast real shadows, and the lens is almost a toy camera's. How we would build it; not built here yet:
- Figure: a plane that turns only round the upright axis, `alphaTest: 0.5`, not transparent, `NearestFilter`.
- Shadow: from the same picture, with a `customDepthMaterial`, or a soft spot.
- Pick the row by the angle between camera and figure.
- Blur near and far, strong soft glow, thick haze, warm lamps in blue evenings.
- All pictures share one number of pixels a metre. Mixed sizes are the first thing people notice.
Its producer says it costs more than people think: every surface is painted.

## Mistakes seen again and again

- Pixels of different size in one picture, or turned by other than 90 degrees.
- Soft shadows, smooth gradients or a normal font in a pixel world.
- Dither on moving 3D: it looked fine in *Kill Knight*'s drawings and became noise in the game.
- Outlines as strong far away as near: let them fade with distance, as *Sable* does; it gives depth.
- Black outlines on everything: use a dark tone of the part's own colour.
- Too many frames: six to eight good ones for a walk beat twenty-four smooth ones (ours).

Sources: [Dead Cells](https://www.gamedeveloper.com/production/art-design-deep-dive-using-a-3d-pipeline-for-2d-animation-in-i-dead-cells-i-), [painterly shaders](https://blog.maximeheckel.com/posts/on-crafting-painterly-shaders), [Kill Knight](https://unity.com/blog/how-playside-studios-built-kill-knight-visual-identity), [Sable](https://www.gamedeveloper.com/marketing/how-shedworks-refined-the-art-of-sable-in-pursuit-of-readability), [pixel art in Three.js](https://threejsresources.com/guides/pixel-art-rendering), [David Holland's 3D pixel art](https://www.davidhol.land/articles/3d-pixel-art-rendering/), [dithering](https://blog.maximeheckel.com/posts/the-art-of-dithering-and-retro-shading-web/), [HD-2D](https://en.wikipedia.org/wiki/HD-2D), [2D light and silhouettes](https://gamineai.com/blog/lighting-2d-action-game-silhouettes-rim-ambient-shader-basics-2026).
