# How it was tested

![Moments of the film](images/demo.webp)

A samurai at a shrine: hall, two gates, eight lanterns, 460 trees of five kinds, camellias, a meadow and one fighter with 44 cuts and seven minutes of recorded steps, all made by this repo.
The pictures come from `node examples/demo/pictures.mjs`; `node examples/demo/pictures.mjs 3 6 9` shows other seconds of the film.

## What was checked

| Claim | How | Result |
|---|---|---|
| Nothing can be walked through | robots press random keys (run, sprint, jump, roll, guard, every combo), half of them round the hall, at 30, 60 and 144 pictures a second | never more than 1 cm inside anything, never under the ground |
| Nobody gets stuck | every robot must be able to leave the place where it stopped | all can |
| Path and steps | walked in a test, through both gates, up and down | free |
| Sword moves | every move is played; the hand must stay on the handle | it does |
| The film | played to its end in a test: every act, every shot | he ends on his knees before the hall |
| Grass, wind, tools, clips, cloth, trees, buildings | their own tests | pass |

Run them: `npm test`, about half a minute. GitHub runs them on Windows and Linux after every change. The robots found two faults while this was built: paper strips that blocked the steps, and a roll that ended inside a beam.

Speed on 25 December 2026, `node examples/demo/speed.mjs`, RTX 4050 laptop, 1902 x 984: 4.2 to 5.8 ms for a picture, about 1.8 ms for movement and cloth (more when the computer is busy): 130 to 165 pictures a second. The meadow costs about 1.2 ms of it, the trees 2 ms. 980,000 triangles, 158 draw calls.

## Website, styles and sprites

![The example site](images/site.webp)

| Claim | How | Result |
|---|---|---|
| The site is quick | `agent-3d visit` on the finished build: laptop, slowed phone, no motion, no 3D | no problem named; 1.9 MB, 6.9 ms a picture on this laptop. Starting blocks the slowed phone for 0.3 s |
| Pixel art does not crawl | the camera moves by quarters of a pixel, `viewer/looks.html?test=crawl` | 0 % of the pixels, 3.1 % without the method |
| Styles are cheap | 1920 x 1080, `?test=cost` | film 0.7 ms, pixel 0.4, ink 0.8, paint 2.6 |
| Sprite sheets work in a real 2D engine | loaded in Phaser 4.3 with movement and light | no error |
| Cloth detail is free enough | the demo with and without it | both reach the screen's 144 pictures a second |

## What was not checked, and known faults

- One machine only, Windows and Chrome. No weak laptop, phone, Firefox or Safari. Below 45 pictures a second the demo lowers its resolution by itself.
- The sheath and the drawn blade pass through walls, trunks and bushes; only his body is solid. Camellias are not solid.
- The demo has no sound, no water and no enemies.
- The open face is not in this film: he wears hat and mask. It is heavy, 120,000 triangles with hair.
- mesh-2-hair was run once on its own example head.
