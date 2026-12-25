# Sprite sheets for 2D games

```
node cli.mjs sprites crimson_ronin walk,run,slant palette=dusk high=64 ways=8 frames=8
```

Takes a finished character (yours, or an example of the engine) and draws it as small pictures: rows are directions, columns are moments. Result in `3d/out/<id>/sprites/`: `walk.png`, `walk.normal.png` for light in a 2D engine, `walk.json` in the shape that Phaser and Aseprite use.

- **Movements:** `stand`, `walk`, `run`, or any move of `runtime/swordplay.js`. A wrong name prints the list.
- **Settings and what looks good:** [Pixel art, ink and 2D](../../docs/look/pixel-and-2d.md#sprite-sheets).
- **How:** `viewer/sprites.html` plays the movement with moving cloth, draws it at four times the size, takes the middle colour of each 4 x 4 points (not their mix, so edges stay hard), then palette, then a dark line outside. Light always comes from the upper left.
- `foot` in the JSON is where he stands in the cell, from 0 to 1: put it on the ground of your game.
- Row 0 looks at the camera; each next row the camera goes one step round him. With `ways=1` he is seen from the side and faces right; mirror the picture for left.
- **Limits:** characters only. Needs Chrome or Edge. The JSON was checked for its shape, not yet loaded in Phaser. Look at a walk loop by eye: the cloak swings freely, so its last picture may not meet the first exactly.
