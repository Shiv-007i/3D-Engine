# Light, shadow and colour

For Three.js 0.188. Sources at the end; **(ours)** is tried in this engine.

## Something looks wrong: find it here

| You see | Usual cause | Repair |
|---|---|---|
| **washed out** | a colour picture without `colorSpace = SRGBColorSpace`; or colours converted twice | set it on `map` and `emissiveMap` only; one `OutputPass` or `createLook`, never both |
| **flat, cheap** | nothing to mirror, no shadow at the feet | `createStudio(renderer, scene)`; a soft dark spot under everything that stands |
| **metal is black** | no surroundings: ambient light gives metal nothing | `scene.environment` |
| **plastic** | one roughness everywhere, edges as sharp as knives | vary roughness, bevel edges, dark gaps between the lights |
| **shiny or lumpy for no reason** | sRGB set on a normal, roughness or metal picture | leave those at the default |
| **orange turns yellow, red turns pink** | `ACESFilmicToneMapping` | `NeutralToneMapping` or `AgXToneMapping` |
| **white patches** | no tone mapping, or a sun from Blender in lux | set one; divide that sun by 683 |
| **dark stripes on lit walls** | shadow offset too small | `shadow.normalBias = 0.02` |
| **shadow does not touch the foot** | offset too large | `bias` near 0: -0.0001, not -0.005 |
| **blocky shadow** | the shadow camera covers too much | shrink its box to what is seen |
| **thin things flicker** | they are thinner than a pixel | wider than one pixel where they are seen from; otherwise paint them |
| **glittering edges, cloth, gravel** | fine bumps and small highlights | more roughness far away, fade detail out with distance (`fabric.js` does) |

## Light that works at once

**One big soft light from the side, one narrow one from behind, something to mirror, dark gaps between.** Light from everywhere is what makes plastic.

```js
renderer.toneMapping = THREE.NeutralToneMapping;          // a thing for sale: colours stay true
const studio = createStudio(renderer, scene, { mood: 'dusk', size: 1.9 });   // soft, hard, dusk, night; nothing to download
```

Landscapes (ours): sun 2.5 to 3.5 warm, sky light 0.6 to 1.2 cool, **shadow never black but blue or violet**, haze in the colour of the sky at the horizon.

Since version 155 lights use real units: a point light at 3 m needs 15 to 50, not 1. Never add or remove lights while running (all materials are built again): set `intensity = 0`.

**Which tone mapping:** Neutral for products and flat anime colours. AgX for landscapes, and to match Blender. ACES only if you want its strong contrast and accept wrong hues. None for pure 2D. In one careful comparison with a Blender picture, AgX left 5 % of the pixels different and ACES 64 %.

## Light from a real place

The largest gain for the least work when things have wood, metal or plastic on them: a photographed sky or room as `scene.environment`. Fetch one with `agent-3d haven sky school_hall` (1.7 MB).

```js
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
const sky = await new HDRLoader().loadAsync('/skies/school_hall.hdr');
sky.mapping = THREE.EquirectangularReflectionMapping;
scene.environment = sky; // no ambient light beside it
```

![The same room twice: ambient light above, a real hall as light below](../images/real-light.webp)

It throws no shadows: keep one sun. Corners stay too bright without baked light or `n8ao`. Not for our own buildings, their light is baked already.

## Sun in a room

![A classroom, drawn live](../images/classroom.webp)

What made this room look real, in order of worth **(ours)**:

1. **Soft light baked, the sun live** ([`baked.js`](../../runtime/baked.js)). Smooth the baked picture before use (a median of 7 points): what looked like rough plaster was noise of the baking.
2. **A cool sky against a warm sun.** The first try had both warm and looked like brown soup.
3. **Beams with edges** ([`sunbeams.js`](../../runtime/sunbeams.js)). Our first beams were only fog: by a fault all the air was lit, and nobody saw it in the picture. Now a test measures how much air the sun reaches.
4. **A floor that mirrors the room** ([`mirror.js`](../../runtime/mirror.js)), blurred by its roughness.
5. Cloth that lets a little sun through, dust, glare. Less of each than one first thinks.

1600 x 900: 2.5 ms on an RTX 4050, 20 to 27 ms on Intel UHD. The smallest room with all of it: [`viewer/room.html`](../../viewer/room.html).

## Shadows, cheapest first

1. **A soft spot** under the thing: free. Fade it when the thing rises.
2. **Baked:** worked out once in Blender. Best for houses; our building pipeline does it.
3. **One moving shadow:** `PCFShadowMap`, 1024 (phone) or 2048, `radius` 3 to 4, `normalBias` 0.02, box as tight as possible. Softness comes from `radius`: `PCFSoftShadowMap` no longer exists since version 186.
4. **Still scene:** `shadowMap.autoUpdate = false`, and `needsUpdate = true` when something moved.

Never a shadow from a point light on a phone: it draws the scene six times.

**Darkness in corners** (ambient occlusion) weakens only the light from the surroundings. With nothing but a sun, `aoMap` does nothing. Bake it for what stands still. The old passes SSAO, GTAO and SSR were removed in version 188; [n8ao](https://github.com/N8python/n8ao) is the usual one now. Eight baked pictures for a whole kitchen came to 123 KB in one report.

**Not tried here yet, but worth knowing (December 2026):**
- Bounced light without a baking program: `LightProbeGridWebGL` in `three/addons/lighting/` works it out in the browser, once: `new LightProbeGridWebGL(10, 4, 10, 5, 2, 5)`, then `bake(renderer, scene, { cubemapSize: 8, bounces: 1 })`.
- N8AO, settings of its author: `halfRes`, intensity 2, distanceFalloff 1; 0.7 ms at 1920 x 1080 on a fast laptop, measured by him.
- Soft contact shadow, as in the example of Three.js: seen from below into 512 x 512, blurred by 3.5, then by 1.4.

## Colour

- **Judge in grey first.** Take five real pictures, remove the colour, look for two seconds. Can you find the player, the door, the enemy?
- **Give every layer its own lightness, 0 to 100:** far background 15 to 35, middle 25 to 50, ground 20 to 40, things to use 45 to 75, player 55 to 90. Nothing else enters the player's top 15. Is it a soup? Push the background down 15 before you brighten the player.
- Four to six colours with jobs. One accent, on what matters, nowhere else.
- Shadows lean to the cold, lights to the warm, or the other way round, but not both alike.
- 8 % of men confuse red and green: never tell things apart by that alone.
- A film grade at half strength is mostly enough.

## The last step of the picture

`createLook(renderer, { style: 'film' })` does contrast, colour, tint, vignette, glow and grain in **one** pass: 0.7 ms at 1920 x 1080 on an RTX 4050 (ours). Every separate pass costs again. Glow only on what really shines.

Sources: [Blender against Three.js, measured](https://paprika3d.com/docs/guides/threejs-looks-different-from-blender), [washed-out colours](https://www.akshaypachouri.com/blog/fix-threejs-washed-out-colors/), [shadows on phones](https://threejsresources.com/blog/three-js-shadows-mobile), [tone mapping compared](https://discourse.threejs.org/t/75204), [thin joints and baked corners](https://discourse.threejs.org/t/97444), [light settings](https://docs.mint.gg/guides/threejs-lighting-shadows-pbr-environment-maps-and-postprocessing-guide) (a seller's guide), [lightness bands](https://blog.makko.ai/value-structure-in-game-art/) (one studio's rule).
