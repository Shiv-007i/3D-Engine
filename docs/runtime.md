# Runtime reference

Every building block, one line each. **The first lines of each file are its manual:** what to call, all settings, an example. Open the file before you use it; nothing else needs to be read.

```js
import { createStage, createStudio } from 'agent-3d'; // the common parts
import { createOcean } from 'agent-3d/ocean'; // any part by its name
```

In all of them `dt` is the time since the last picture and `time` the time since the start, both in seconds. Lengths are metres, y is up.

Made by `npm run docs`; do not edit by hand.

## Websites and the stage

| Import | What it does | Main exports |
|---|---|---|
| [`agent-3d/stage`](../runtime/stage.js) | A 3D scene behind an ordinary web page: scrolling moves the camera from one still picture to the next. | `createStage`, `inkOn`, `place` |
| [`agent-3d/studio`](../runtime/studio.js) | A photo studio for one thing on a page: soft boxes that real materials mirror, a key light, a rim light, and a shadow where it stands. | `createStudio` |
| [`agent-3d/curtain`](../runtime/curtain.js) | The loading page as the first scene: it draws while the work is built, tells the truth about the progress, and opens into the first picture. | `createCurtain`, `curtains` |
| [`agent-3d/configure`](../runtime/configure.js) | The heart of a product configurator: choices that people click, one state that everything reads, a link that carries the choice, a picture to take home. | `createChoices`, `savePicture` |
| [`agent-3d/timeline`](../runtime/timeline.js) | Motion graphics: moments, shots and easing. Every moment can be asked for on its own, so the same scene can be played, scrubbed by scrolling, and filmed (agent-3d film). | `createTimeline`, `createFilm`, `mix`, `EASE`, `cue`, `track` and 1 more |
| [`agent-3d/warm`](../runtime/warm.js) | No freeze later: everything that will ever be seen is built and sent to the graphics card before the start, hidden things too. | `warm` |
| [`agent-3d/merge`](../runtime/merge.js) | Hundreds of parts, a few draw calls. Build freely with as many meshes and materials as you like; call this once at the end. | `still` |
| [`agent-3d/look`](../runtime/look.js) | The last step of every picture: how the whole thing looks. One pass, no library. | `createLook`, `PALETTES` |
| [`agent-3d/sunbeams`](../runtime/sunbeams.js) | The sun in a room: beams in the air, dust that glitters in them, glow round bright things, and the glare of a lens. One call instead of renderer.render. | `createSunbeams`, `SUNLIT` |
| [`agent-3d/mirror`](../runtime/mirror.js) | A floor that shines: waxed wood, wet stone, marble. It mirrors the true room, soft where the floor is rough, and more the flatter one looks. | `createMirror` |
| [`agent-3d/baked`](../runtime/baked.js) | Light that was baked into a picture, and reflections beside it, without counting the soft light twice. | `also`, `baked`, `roomSeen` |

## Worlds and weather

| Import | What it does | Main exports |
|---|---|---|
| [`agent-3d/ocean`](../runtime/ocean.js) | A living sea to the horizon, the sky over it, things that float on it, and the beam of a lighthouse. One draw for the water, no textures, no library. | `createOcean` |
| [`agent-3d/layers`](../runtime/layers.js) | 2.5D: flat painted pictures that stand one behind the other in real space. The camera travels between them, light changes over all of them at once. Lighter than any 3D scene, and it looks like a painting. | `createLayers`, `tone`, `ridge`, `bank`, `firs`, `birches` and 3 more |
| [`agent-3d/town`](../runtime/town.js) | A small town seen from above: streets on a grid, houses, shops with awnings, a park, a market, trees, lamps, windows that light up one after another. For isometric pages and for games (delivery, city building, tower defence). | `createTown`, `DAY`, `dice`, `pile`, `track` |
| [`agent-3d/traffic`](../runtime/traffic.js) | Life in the streets of a town (town.js): riders on bicycles who fetch and bring, cars that keep to their lane and wait for each other, people on the pavements, and the ways of the riders as coloured lines. | `createWay`, `createTraffic`, `RIDERS` |
| [`agent-3d/rooms`](../runtime/rooms.js) | Flats and houses from a floor plan: walls with windows and doors, floors, furniture, and the true sun. For real estate, architects, hotels, dolls' houses. | `createRooms`, `furniture`, `sunAt` |
| [`agent-3d/forest`](../runtime/forest.js) | Draws many trees cheaply in Three.js. | `loadTree`, `createForest` |
| [`agent-3d/grass`](../runtime/grass.js) | A meadow that goes with the camera: square tiles from the grass pipeline, thinner with distance, bending in the wind and under feet. | `loadGrass`, `createGrass` |
| [`agent-3d/wind`](../runtime/wind.js) | One wind for everything: grass, leaves, cloth, petals and fog ask the same field, so they always agree. | `Wind`, `WIND_GLSL`, `wind` |
| [`agent-3d/drift`](../runtime/drift.js) | Smoke, steam, spray, dust, embers: torn clouds that open, stretch and fade. One draw call for all of them, no textures. Never round balls. | `createDrift` |
| [`agent-3d/petals`](../runtime/petals.js) | Petals or leaves drifting round the camera on the wind of wind.js. All in the shader: petals.update(camera, time). | `createPetals` |
| [`agent-3d/parts`](../runtime/parts.js) | Parts that many games need and that take long to get right: hulls of boats and ships, rocks, islands, railings, ropes. Only numbers, no files; hulls, rocks and islands have their colours in their points. | `hull`, `rock`, `island`, `rail`, `rope` |

## Things and materials

| Import | What it does | Main exports |
|---|---|---|
| [`agent-3d/cup`](../runtime/cup.js) | Japanese cups made only of numbers: thrown, glazed, broken, and mended with gold (kintsugi) as the craft does it. | `createCup`, `forms` |
| [`agent-3d/can`](../runtime/can.js) | Drinks cans: printed aluminium, a lid that opens, cold drops that run down, and labels that change while one looks. For drinks, food, cosmetics: anything in a tin. | `createCan`, `slice`, `iceCube`, `forms` |
| [`agent-3d/glass`](../runtime/glass.js) | Bottles and glasses with something in them: clear walls that bend what stands behind, a liquid with a level that sways when the bottle moves, a cap. For perfume, oil, cosmetics, drinks. | `createBottle`, `forms` |
| [`agent-3d/flowers`](../runtime/flowers.js) | Flowers that open, sway, fade and let their petals fall: rose, ranunculus, peony, tulip, poppy, anemone, cosmos, daisy, and eucalyptus between them. Every petal is a curved leaf on its own hinge; one kind is one draw call, however many there are. | `createFlowers`, `createBouquet`, `PALETTE`, `petalMaterial`, `stalk`, `kinds` |
| [`agent-3d/paper`](../runtime/paper.js) | Cut paper: whatever you draw on a 2D canvas is cut out with a pair of scissors, gets a white edge, a thickness, a grain and real shadows. Several layers stand one before the other. For toy theatres, pop-up books, board games, posters with depth. | `createCut`, `lay`, `E`, `R`, `L`, `G` and 1 more |
| [`agent-3d/popup`](../runtime/popup.js) | A pop-up book: pages turn about the spine, and what is glued into them stands up and folds away by the true geometry of a V-fold. For children's books, invitations, menus, stories | `createBook`, `halves` |
| [`agent-3d/letters`](../runtime/letters.js) | Letters as things: inflated foil balloons and cut-out blocks, from any font the page has loaded, in any script. No font file is read: the letter is drawn on a hidden canvas and its outline is followed. | `createFoil`, `createType`, `outlines`, `thinned`, `plates`, `balloon` |
| [`agent-3d/cut`](../runtime/cut.js) | Cuts gears, plates, bridges, rings, rods and springs out of numbers: closed parts with a small bright slope on every edge. Used by templates/machine. | `at`, `circle`, `join`, `move`, `slab`, `lathe` and 13 more |
| [`agent-3d/paint`](../runtime/paint.js) | Paints 3D things the way artists paint game characters: a small picture of few pixels, with the light already in it. | `ramp`, `paint` |
| [`agent-3d/fabric`](../runtime/fabric.js) | What cloth is made of, seen close: threads, woven patterns, seams with stitches, laced armour, lacquer, metal, straw. | `createFabric`, `WARDROBE`, `FABRIC_GLSL` |
| [`agent-3d/cloud`](../runtime/cloud.js) | Dust that takes shapes: tens of thousands of glowing grains that are a star, then a galaxy, then a tree, then anything you have built. One draw call; everything moves on the graphics card, nothing is sent while the page runs. | `createCloud`, `star`, `burst`, `galaxy`, `planet`, `tree` and 3 more |
| [`agent-3d/reef`](../runtime/reef.js) | Life in the deep that glows by itself: jellyfish that pulse and drift, and a cliff full of coral. One draw call for all jellyfish, four for the cliff, bent on the graphics card. | `createJellies`, `createReef` |
| [`agent-3d/life`](../runtime/life.js) | Living things in great numbers: shoals of fish, flocks of birds. They keep together, turn as one, and part when something comes. One draw call for all of them; bodies are bent on the graphics card. | `createSwarm`, `loft`, `kinds` |

## Physics and breaking

| Import | What it does | Main exports |
|---|---|---|
| [`agent-3d/play`](../runtime/play.js) | Physics for websites and small games: pick up, throw, tie together, let float, and break. Uses crashcat (npm: crashcat, MIT, 0.06 MB packed; Rapier is 1.7). Uses `crashcat`. | `createPlay` |
| [`agent-3d/physics`](../runtime/physics.js) | Things that fall, roll and are knocked over: barrels, crates, lanterns. Uses Rapier (npm: @dimforge/rapier3d-compat, Apache-2.0, 1.7 MB packed). Uses `@dimforge/rapier3d-compat`. | `createPhysics` |
| [`agent-3d/solid`](../runtime/solid.js) | Thousands of hard things that fall, pile up and hit each other: Box3D, compiled for the browser by us (MIT, 0.23 MB packed, nothing to install). | `createSolid` |
| [`agent-3d/shatter`](../runtime/shatter.js) | Breaks a solid thing into pieces that fit together again: melons, stones, ice, blocks. For things without a hollow (convex). | `shatter` |
| [`agent-3d/paths`](../runtime/paths.js) | Finding the way: enemies and villagers walk round houses and trees, up steps, and round each other. Uses `@recast-navigation/core`, `@recast-navigation/generators`. | `createPaths` |

## Games

| Import | What it does | Main exports |
|---|---|---|
| [`agent-3d/game`](../runtime/game.js) | The shell of a small game: title over the living world, start, pause, end, again; keys, mouse, touch and gamepad as one; time that never jumps; fewer pixels instead of fewer pictures. | `createGame` |
| [`agent-3d/walk`](../runtime/walk.js) | Walking through a place with one's own eyes: keys, mouse, two thumbs on a phone, and nothing one can walk through or get stuck in. | `createWalk`, `settle`, `move` |
| [`agent-3d/sound`](../runtime/sound.js) | Sounds made of numbers: steps, blasters, hits, glass, coins, wind, rain. No files to load, nothing to license. | `createSound`, `kinds`, `sampled` |
| [`agent-3d/sight`](../runtime/sight.js) | Rooms nobody can see are not drawn: from the room of the camera it looks through every open door, and through the doors behind it. | `createSight`, `seenFrom` |
| [`agent-3d/drive`](../runtime/drive.js) | A car that is fun to drive, seen from above or behind: it grips, slides when asked to, bumps into things and leaves marks. Metres and seconds; no physics library. | `createDrive`, `createMarks`, `steerTo` |
| [`agent-3d/slope`](../runtime/slope.js) | Downhill from the side: an endless-looking course of snow (or sand, or roofs) with crests, gaps and stones, and somebody who glides over it, jumps, turns over in the air, lands or falls. For 2.5D games in front of painted layers (layers.js). | `createCourse`, `createRider`, `createGround`, `createScarf`, `robot` |

## Characters and fighting

| Import | What it does | Main exports |
|---|---|---|
| [`agent-3d/skeleton`](../runtime/skeleton.js) | Helpers for posing any skeleton with Mixamo's names: reach with two bones, hold a sword, close a fist. For Node and for the browser. | `spot`, `facing`, `setWorld`, `reach`, `basis`, `wearer` and 9 more |
| [`agent-3d/motion`](../runtime/motion.js) | Moves a sword fighter: he walks, runs, stops and turns as recorded people do (steps.js), and cuts from hand-set keys (swordplay.js). | `Motion`, `createMotion` |
| [`agent-3d/combos`](../runtime/combos.js) | Which presses in which order give which sword move of swordplay.js. | `Combos`, `B`, `COMBOS` |
| [`agent-3d/moves`](../runtime/moves.js) | Test movements for any character with Mixamo's bones: idle, run, a sudden stop, a full spin. No clips needed. | `createMoves` |
| [`agent-3d/steps`](../runtime/steps.js) | Walking, running, stopping and turning like a real person: motion matching. | `Steps` |
| [`agent-3d/cloth`](../runtime/cloth.js) | Moves everything that hangs on a character of the pipeline: bones called spring_<name><strip>_<number>. | `createCloth` |
| [`agent-3d/face`](../runtime/face.js) | An open anime face with eyes, brows, talking mouth and hair, for any character of the pipeline. | `createFace` |
| [`agent-3d/anime`](../runtime/anime.js) | Draws a character of the pipeline the way anime is painted: two flat tones with a clean edge, a light rim, a dark line round everything. | `anime` |
| [`agent-3d/slash`](../runtime/slash.js) | The light a fast blade leaves behind. | `createSlash` |
| [`agent-3d/swordplay`](../runtime/swordplay.js) | Forty-odd sword moves written by hand, and the state that plays them. | `Sword`, `SAYA`, `GUARD`, `MOVES` |
| [`agent-3d/hair`](../runtime/hair.js) | Long anime hair for the head of face.js: some two hundred locks grown from the scalp, parted, with a fringe, in the light of portrait.js. | `createHair` |
| [`agent-3d/portrait`](../runtime/portrait.js) | Light for an anime portrait: one lamp with true shadows (a strand of hair on a cheek), a cold edge from behind, and what it falls on: skin, eyes, cloth, gold, stones. | `createKey`, `EYES`, `LIGHT`, `lightFace`, `drapery`, `goldOf` and 3 more |
