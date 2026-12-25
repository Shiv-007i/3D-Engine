# Animation pipeline

**A person who walks, runs, stops and turns under a player's hand: use motion matching, not clips.** `3d/animations/steps.json` lists recordings; `agent-3d animation steps` fetches them and makes `steps.steps.bin` (2.5 MB). `runtime/steps.js` plays it, `runtime/motion.js` puts it under a sword fighter. The finished file is in the repo.
To add a recording, put `[source, name, from second, to second]` into the job and measure its speed first. Look at the result: `viewer/strip.html?do=run`.

Movements for **people** of the character pipeline. All 20 clips of `ronin_moves` take half a megabyte. No account, no Mixamo, no Blender.

**Read [How to make things move](../../docs/animation.md) first**, also when it is a car, a jet or a monster: those do not belong in this pipeline, and that page says what to do instead.

**State:** the player who ordered the first version found it stiff and boring. The cuts were then reworked by measured feel; nobody has judged them since. Walking and running are still plain loops, the weakest part. For a hero, work out the stride from his speed instead.

`agent-3d animation ronin_moves` makes them; the character named in the job must exist first.

## Two kinds of clip, both in `3d/animations/<id>.json`

**Copied:** `"walk": { "from": "walk", "loop": true, "moves": true }`
`from` is a clip of [Mesh2Motion](https://github.com/Mesh2Motion/mesh2motion-app/tree/main/static/assets/human/animations) (CC0, about 0.06 MB each, fetched once, over 200 to choose from). A list plays them one after the other.

| Setting | Meaning |
|---|---|
| `loop` | it repeats; the end is joined to the start |
| `moves` | it walks or runs: his speed is read from the feet, so they do not slide |
| `speed` | metres a second, if you want to set it yourself |
| `rate` | 1.3 plays it 1.3 times as fast |
| `sword`, `both` | the katana is in the right hand, in both hands |
| `clear` | 0 leaves the arms as they are; otherwise they keep outside the robe |
| `cuts` | a strike: its feel is measured and must pass |
| `free` | seconds until the player may act again |
| `step` | `[from, to, metres a second]`: how the game moves him into it |
| `feel` | other limits for this clip, such as `{ "blade": 16 }` for a thrust |
| `air`, `falls` | he is off the ground, he lies or rolls: the check of the feet is left out |

**Made here:** `"cut_1": { "keys": [...] }`
The keys say where the *katana* goes; hands, trunk and feet follow. Metres seen from him: x to his left, y up, z forward. A key only needs what changes.

| Setting | Meaning |
|---|---|
| `t` | seconds |
| `guard`, `blade`, `edge` | place of the guard, where the blade points, where its edge looks |
| `hips`, `yaw`, `lean`, `twist` | how the body goes along, degrees |
| `left`, `right`, `liftL`, `liftR`, `toeL`, `toeR` | the feet: x and z, height, degrees |
| `grip`, `both`, `mouth` | right hand on the handle, left hand on it too, left hand on the mouth of the sheath: 0 to 1 |
| `sheath`, `out` | 1: in the sheath, `out` metres drawn |

## What makes a cut good

1. Wind up (0.1 s), gather for a moment (0.05 s, going a little further back), cut in 0.1 s or less, go one picture too far, settle, hold, come back slowly.
2. The hips turn first and furthest; the arms only follow. A step of half a metre or more goes with every cut.
3. `edge` looks where the blade is going.
4. Every cut starts and ends in `guard`, so that any can follow any. A combo blends into the next cut at the hold.

## The check

Strikes that feel dull are reported with the reason and what to change (`feel.mjs`): blade under 35 m/s, strike over 0.13 s, landing after 0.32 s, control back after 0.5 s, less than half a metre forward.

A foot more than 4 cm in the ground, feet sliding more than 0.6 m/s, the blade more than 3 cm inside body or hat, or a loop that jumps is reported. Look at the sheet as well: four pictures of each clip.

## In the game

`examples/demo/player.js` is a complete example: which clip when, combos, rolling, jumping, blending in step.

```js
const moves = await loader.loadAsync('/ronin_moves.glb');           // bones and clips, no mesh
const mixer = new THREE.AnimationMixer(character.scene);
const run = mixer.clipAction(moves.animations.find((a) => a.name === 'run'));
const { speed, hit, free, step, seconds, loop } = moves.asset.extras.clips.cut_1;  // `hit` is the moment a cut lands
```

A cut of three pictures is hard to see by itself. The game must add what makes it land: a slash mark along the blade's way, stopped time, a shake, a sound. The demo has none of these.

Update the mixer, move him, then update the cloth. The sword needs nothing: the clips move it from the sheath to the hand and back.
See it: `?asset=ronin_moves&clip=guard,cut_1,cut_2,cut_3`; `&body=azure_samurai` puts it on somebody else of the same build.

## Limits today

- Clips fit one build. Another height or weight needs its own job with that `character`.
- During the fast part of `draw` the blade leaves the sheath a little early; at full speed it does not show.
- No fights between two people, no faces, no clips for villagers yet. Mesh2Motion has sitting, talking, farming, fishing and more to copy.
