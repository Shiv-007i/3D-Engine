# Proof

![Six pictures from the demo](demo.webp)

One house, 520 trees of four kinds and the ronin with 20 clips, all made by the pipelines of this repo and played in one small world.
Every picture above was taken by `node demo/pictures.mjs`, which plays written key presses: anybody can take them again.

## What was checked

| Claim | How | Result |
|---|---|---|
| Nothing can be walked through | 600 robots press random keys for 14 seconds each: run, sprint, jump, roll, cut, block; half of them round and in the house; at 30, 60 and 144 pictures a second | never more than 1 cm inside anything, never under the ground |
| Nobody gets stuck | every robot must be able to leave the place where it stopped | all can |
| Trunks are solid | up to 12 trees of each kind, from eight sides, running and sprinting | none is entered |
| The door is the only way in | 72 directions, running and sprinting | only through the door |
| Step, porch, door, room and back | walked in a test | works |
| Sword | draw, three cuts in a row, guard, block, sheathe | in the right order |
| Clips | feet, blade, loops, and the feel of strikes: measured when they are made | no problems reported |
| Cloth | run, stop and spin at 30 and 144 pictures a second | strips stay within 30 %, under 4.5 cm inside a leg |

Run them: `node --test`. On 24 December 2026 all 24 tests passed, and three longer robot runs, 5.6 million steps together, found nothing.

Speed on that day: 144 pictures a second, the limit of the screen; 3.6 ms for one picture at 680 x 975 on an RTX 4050 laptop.

## What was not checked, and known faults

- Only on one machine: RTX 4050 laptop, Windows, Chrome. No weak laptop, phone, Firefox or Safari.
- A curtain in the door is cloth without collision: he walks through it.
- The sheath on his back and the drawn blade pass through walls and trunks; only his body is solid.
- Boxes stand for round things: the barrel and the stepping stones have square edges.
- A knee may show through the front of the robe for a moment.
- Indoors the camera comes very close.
- The movements are technically clean, but the first version was called stiff and boring by the player. The strikes were reworked since and not judged again; walking and running are simple loops.
- There is no sound, no slash mark, no stopped time at a hit, no enemy and nothing to do yet. It is a proof of the assets, not a game.
