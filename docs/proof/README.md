# Proof

![Moments of the film](demo.webp)

A samurai at a shrine: hall, two gates, eight lanterns, 460 trees of five kinds, camellias, a meadow and one fighter with 44 moves, all made by this repo.
The pictures come from `node demo/pictures.mjs`; `node demo/pictures.mjs 3 6 9` shows other seconds of the film.

## What was checked

| Claim | How | Result |
|---|---|---|
| Nothing can be walked through | robots press random keys (run, sprint, jump, roll, guard, every combo), half of them round the hall, at 30, 60 and 144 pictures a second | never more than 1 cm inside anything, never under the ground |
| Nobody gets stuck | every robot must be able to leave the place where it stopped | all can |
| Path and steps | walked in a test, through both gates, up and down | free |
| Sword moves | every move is played; the hand must stay on the handle | it does |
| The film | played to its end in a test: every act, every shot | he ends on his knees before the hall |
| Grass, wind, tools, clips, cloth, trees, buildings | their own tests | pass |

Run them: `npm test`, 28 tests, some seconds. The robots found two faults while this was built: paper strips that blocked the steps, and a roll that ended inside a beam.

Speed on 25 December 2026, `node demo/speed.mjs`, RTX 4050 laptop, 1902 x 984: 5.4 to 5.8 ms for a picture, and 0.6 to 4.4 ms for movement and cloth (it varies with what else the computer does): 100 to 150 pictures a second. The meadow costs 1.3 ms of it, the trees 2.3 ms. 971,000 triangles, 158 draw calls.

## What was not checked, and known faults

- One machine only, Windows and Chrome. No weak laptop, phone, Firefox or Safari. Below 45 pictures a second the demo lowers its resolution by itself.
- The sheath and the drawn blade pass through walls, trunks and bushes; only his body is solid. Camellias are not solid.
- No sound, no water, no enemies.
- The open face is not in this film: he wears hat and mask. It is heavy, 120,000 triangles with hair.
- mesh-2-hair was run once on its own example head.
