# Pixel art, ink and 2D

Three ways to a game that looks 2D. Choose by who has to draw.

| Way | Take it when | In this engine |
|---|---|---|
| **3D shown as pixels or ink** | the world is 3D, the look is not; camera and light may move | `createLook`, style `pixel` or `ink` |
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

`style: 'ink'`: outlines from depth and surface direction, light in steps, strokes or printed dots in the dark, paper grain. `?look=ink` in the demo. 0.9 ms at 1920 x 1080 on an RTX 4050.
Works best with few colours and large quiet areas. On leaves and grass lower `line`, or they turn black.

![The demo drawn with ink](../proof/ink.webp)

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
- Black outlines on everything: use a dark tone of the part's own colour.
- Too many frames: six to eight good ones for a walk beat twenty-four smooth ones (ours).

Sources: [pixel art in Three.js](https://threejsresources.com/guides/pixel-art-rendering), [David Holland's 3D pixel art](https://www.davidhol.land/articles/3d-pixel-art-rendering/), [dithering](https://blog.maximeheckel.com/posts/the-art-of-dithering-and-retro-shading-web/), [HD-2D](https://en.wikipedia.org/wiki/HD-2D), [2D light and silhouettes](https://gamineai.com/blog/lighting-2d-action-game-silhouettes-rim-ambient-shader-basics-2026).
