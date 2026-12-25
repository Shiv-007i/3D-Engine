# Character pipeline

For people with clothes, bones and moving cloth. About 10 seconds a character. Examples: `crimson_ronin`, `azure_samurai`.

| Step | File | Makes |
|---|---|---|
| body | `build.py` | a body from MPFB in Blender, with Mixamo's bones and skin weights |
| clothes | `outfits/<outfit>.py` | about 60 pieces, each measured against the body so that it never cuts into it |
| paint | `paint.mjs` | one 2048 picture; every piece has its field in `regions.json` |
| pack, check | `pack.mjs`, `run.mjs` | one `.glb`, one draw call and one for the outline |
| movement | `movement.mjs` | he runs, stops and spins without a browser; the cloth is measured |
| preview | `viewer/character.js` | front, side, back, portrait, running from two sides, spinning, a wide stance |

Needs the free MPFB add-on once: `blender --online-mode --command extension install -s -e mpfb`

## What to change

- **Another colour or crest:** only the job, `3d/characters/<id>.json`. `azure_samurai` is `crimson_ronin` with other colours.
- **Another build:** `body` in the job (all 0 to 1). **The outfit `ronin` only fits bodies close to the example (height 0.62, weight 0.42, muscle 0.62)**: it still has fixed measures in it. Tried: on a tall, heavy body (0.8 each) the hat hangs round the neck and the cloak goes through him, and the check says so; on a short, slim one (0.3, 0.25, 0.35) the numbers are fine but the shoulder plates sit at the elbows. Look at the picture.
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
import { createCloth } from '<engine>/runtime/cloth.js';
anime(gltf.scene, { sky, ground });            // no ambient light needed
const cloth = createCloth(gltf.scene);         // before any animation is played
mixer.update(seconds); cloth.update(seconds);  // every frame, in this order, after he was moved
cloth.settle();                                // after the character was put somewhere else
```

The sword has a bone of its own, `sword`; the clips of the animation pipeline move it from the sheath to the hand. Shoulder plates have `plateLeft` and `plateRight`, which `cloth.update` turns with the arm.

## Cloth

The game must really move the character through the world: cloth feels speed, and an animation on the spot has none.

- Strips of bones with one name (`cape0` to `cape5`) are woven into a sheet. It has weight, keeps its size, catches air on its flat side and lies on legs, trunk and arms.
- `KINDS` in `runtime/cloth.js`: `hold` is how much of the built shape stays (top, free end), `air` how strongly the wind takes it. More `hold` is stiffer, more `air` floats more.
- `createCloth(root, { breeze, follow, gravity, kinds })`: `breeze` in metres a second, `follow` how much of the body's movement the cloth gets for free (0 wild, 1 glued on).
- Judge it moving, never standing: `?asset=<id>&view=body&move=1&turn=125`. `&at=3.8` stops the picture there.
- New hanging cloth needs at least 3 strips and 4 links, or it swings like a board.

The check fails when strips come more than 30 % apart, cloth goes more than 4.5 cm into a leg, or it trembles more than 1 mm at rest, at 30 and at 144 pictures a second.
The first version (every strip a pendulum of its own) had 327 %, 9.3 cm and 3.5 mm.

## Limits today

- Animations come from the animation pipeline. The bones have Mixamo's names, but no Mixamo clip has been tried.
- Faces are covered. Hair, open faces and expressions are not made yet.
- No simple version for far away. 33,000 triangles are fine for a few heroes, not for a crowd.
- Cloth feels the sheath, but not the drawn blade or other cloth.
- About 0.4 ms a frame for one character at 60 pictures a second; leave it out for people far away.
