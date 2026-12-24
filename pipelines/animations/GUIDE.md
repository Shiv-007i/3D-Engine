# Animation pipeline

Movements for the characters of the character pipeline. All 18 clips of `ronin_moves` take half a megabyte. No account, no Mixamo, no Blender.

`node cli.mjs animation ronin_moves` makes them; the character named in the job must exist first.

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

1. Wind up slowly (0.2 s), cut fast (0.15 s), hold the end (0.15 s), come back slowly. Contact lies in the middle of the cut, not at its end.
2. The hips turn first and furthest; the arms only follow. A step goes with every cut.
3. `edge` looks where the blade is going.
4. Every cut starts and ends in `guard`, so that any can follow any. A combo blends into the next cut at the hold.

## The check

A foot more than 4 cm in the ground, feet sliding more than 0.6 m/s, the blade more than 3 cm inside body or hat, or a loop that jumps is reported. Look at the sheet as well: four pictures of each clip.

## In the game

`demo/player.js` is a complete example: which clip when, combos, rolling, jumping, blending in step.

```js
const moves = await loader.loadAsync('/ronin_moves.glb');           // bones and clips, no mesh
const mixer = new THREE.AnimationMixer(character.scene);
const run = mixer.clipAction(moves.animations.find((a) => a.name === 'run'));
const { speed, hit, seconds, loop } = moves.asset.extras.clips.run;  // move him by `speed`; `hit` is the moment a cut lands
```

Update the mixer, move him, then update the cloth. The sword needs nothing: the clips move it from the sheath to the hand and back.
See it: `?asset=ronin_moves&clip=guard,cut_1,cut_2,cut_3`; `&body=azure_samurai` puts it on somebody else of the same build.

## Limits today

- Clips fit one build. Another height or weight needs its own job with that `character`.
- During the fast part of `draw` the blade leaves the sheath a little early; at full speed it does not show.
- No fights between two people, no faces, no clips for villagers yet. Mesh2Motion has sitting, talking, farming, fishing and more to copy.
