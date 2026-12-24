# Character pipeline

For people with clothes, bones and moving cloth. About 10 seconds a character. Examples: `crimson_ronin`, `azure_samurai`.

| Step | File | Makes |
|---|---|---|
| body | `build.py` | a body from MPFB in Blender, with Mixamo's bones and skin weights |
| clothes | `outfits/<outfit>.py` | about 60 pieces, each measured against the body so that it never cuts into it |
| paint | `paint.mjs` | one 2048 picture; every piece has its field in `regions.json` |
| pack, check | `pack.mjs`, `run.mjs` | one `.glb`, one draw call and one for the outline |
| preview | `viewer/character.js` | front, side, back, portrait, and two poses that bend every joint |

Needs the free MPFB add-on once: `blender --online-mode --command extension install -s -e mpfb`

## What to change

- **Another colour or crest:** only the job, `3d/characters/<id>.json`. `azure_samurai` is `crimson_ronin` with other colours.
- **Another build:** `body` in the job (all 0 to 1). The clothes fit themselves again.
- **Other clothes:** copy `outfits/ronin.py` and set `outfit` in the job. Its tools, all in `build.py`:
  `loft` (rings along a way: sleeves, trousers, robe), `ribbon` (a band laid on a surface), `panel` in the outfit (cloth from the belt),
  `piece` (turns a grid into cloth), `chain` and `hang` (bones for what swings), `like_body` (moves with the body below it).

Look at the plain shape before the colours. A new field in `regions.json` must not overlap another; the tests check it.

## Why it looks like anime

1. Two flat tones with a clean edge; where layers lie close together the shadow starts earlier.
2. A dark line round everything: the same mesh again, inside out and a little larger. Every piece has its own line width.
3. A light rim on the side of the sun, and soft light from sky and ground.
4. Folds, wear and brush marks are painted as sharp shapes, never as noise.

## In the game

```js
import { anime } from '<engine>/runtime/anime.js';
import { createSprings } from '<engine>/runtime/springs.js';
anime(gltf.scene, { sky, ground });            // no ambient light needed
const springs = createSprings(gltf.scene);     // before any animation is played
mixer.update(seconds); springs.update(seconds); // every frame, in this order
springs.settle();                               // after the character was put somewhere else
```

The sword has a bone of its own, `sword`, inside `sheath`; give it to the right hand to draw it.

## Limits today

- No animations yet. The bones have Mixamo's names, but no Mixamo clip has been tried.
- Faces are covered. Hair, open faces and expressions are not made yet.
- No simple version for far away. 33,000 triangles are fine for a few heroes, not for a crowd.
- Cloth keeps out of legs and trunk, not out of arms, sword or other cloth.
