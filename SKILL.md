---
name: 3d-engine
description: >-
  Make 3D websites, browser games and game-ready 3D assets from short text files with one command, in any project folder.
  Websites whose 3D picture moves with scrolling; loading pages, motion graphics, product films and trailers from code; the sea, ships, shoals of fish, flocks; buildings, trees, forests, grass, anime characters with moving cloth, sword fighting, animation, wind;
  the same 3D as pixel art, as a painting, as an ink drawing, or as sprite sheets for 2D games.
  Has a handbook on taste, light, shadow, colour, UV, cloth, pixel art, speed, prices, sword fights, bosses and movement of anything, and one list of outside repos: what to install, what not, how heavy.
  Use when a project needs a 3D or premium scroll website, a 3D or 2D-looking browser game, a loading page, a launch film or trailer, sprites, or a 3D building, prop, tree, character, animation, fight or boss, or when 3D looks flat, cheap or slow.
---

# 3D engine

The engine is in `{ENGINE}`. Run it from the folder of the project that needs the asset; models it makes go into that project's `3d/` folder, pictures and new projects beside it.

```
node "{ENGINE}/cli.mjs" list                          examples to start from
node "{ENGINE}/cli.mjs" new tree my_tree ginkgo_gold  copy an example into this project
node "{ENGINE}/cli.mjs" tree my_tree                  make it
node "{ENGINE}/cli.mjs" building my_house             make it
node "{ENGINE}/cli.mjs" character my_hero             make it
node "{ENGINE}/cli.mjs" grass my_field                make it
node "{ENGINE}/cli.mjs" animation my_moves            make it
node "{ENGINE}/cli.mjs" faults my_model.glb           what floats, stops short, flickers or has holes, in a few words
node "{ENGINE}/cli.mjs" haven find school desk        ready-made CC0 models and skies; then haven model <name>, haven sky <name>
node "{ENGINE}/cli.mjs" check                         what works on this computer
node "{ENGINE}/cli.mjs" tools                         outside tools, with sizes and warnings
node "{ENGINE}/cli.mjs" new site my_shop              a whole 3D website for one thing, in its own folder; put any .glb in its place
node "{ENGINE}/cli.mjs" new site my_hero character    the same for a figure in moving clothes
node "{ENGINE}/cli.mjs" new site my_machine machine    the same for a machine of many parts that opens and closes; runtime/cut.js cuts gears, plates, rings, screws
node "{ENGINE}/cli.mjs" new game my_game              a whole small game to change: loading page, title, pause, end, keys, mouse, touch
node "{ENGINE}/cli.mjs" model my_lamp.js             a 3D model written in code, seen from every side, with its faults
node "{ENGINE}/cli.mjs" judge <address>              all moments of a site or game on one sheet, errors, cost of a picture, freezes: your eyes
node "{ENGINE}/cli.mjs" monkey <address>             an impatient child plays it: keys, pause, window sizes, swipes
node "{ENGINE}/cli.mjs" film <address> out.mp4       a real video of any page, game or film scene; blur=8 for the final one
node "{ENGINE}/cli.mjs" poster my_shop                its still first picture, again after every change of the first scene
node "{ENGINE}/cli.mjs" watch <address> strip.webp   plays somebody else's browser game: a strip of moments, words, how it is made
node "{ENGINE}/cli.mjs" visit <address>               tests a website: weight, speed, phone, no motion, no 3D
node "{ENGINE}/cli.mjs" photo <address> [phone]       a picture of any page, and its errors
node "{ENGINE}/cli.mjs" sprites my_hero walk,run      sheets of small pictures for a 2D game
node "{ENGINE}/cli.mjs" view my_tree                  walk round it in the browser
```

`node "{ENGINE}/cli.mjs" demo` plays a small world made of the examples; `examples/demo/` in the engine is the pattern for collision, player, camera and light in a real game.

Before changing a pipeline read `{ENGINE}/docs/history.md`: what was tried and why it was changed.

**Making a website, a game or a film? Read `{ENGINE}/docs/hints.md` first:** two minutes on how to think with this engine, and what it can and cannot do. Then work in rounds, `{ENGINE}/docs/craft/rounds.md`: look, name the weakest thing, repair, again.

Read only the guides your task needs:

- **which building block for what:** `{ENGINE}/docs/runtime.md`, one line for each of fifty; then the first lines of that file
- **a room with sun, beams, shining floor, walking through it:** `{ENGINE}/viewer/room.html`, then the heads of `sunbeams.js`, `mirror.js`, `baked.js`, `walk.js` in `{ENGINE}/runtime/`
- **an anime portrait, long hair:** the heads of `{ENGINE}/runtime/portrait.js` and `hair.js`
- **"make something like that game":** `{ENGINE}/docs/craft/study-a-game.md`
- **a real place as a game or website, everyday things such as desks, light from a real sky:** `{ENGINE}/docs/real-places.md`
- **not sure which page:** `{ENGINE}/docs/README.md`, one line for each question
- **a website with 3D:** `{ENGINE}/docs/web/idea.md`, then `{ENGINE}/docs/web/page.md`; before handing over `{ENGINE}/docs/web/numbers.md`; prices and contracts `{ENGINE}/docs/web/selling.md`
- **pixel art, brush strokes, an ink drawing, sprites, a game that looks 2D:** `{ENGINE}/docs/look/pixel-and-2d.md`
- **flat, washed out, plastic, flickering; light, shadow, colour:** `{ENGINE}/docs/look/light.md`
- **things that fall, are thrown, break or hang together:** the head of `{ENGINE}/runtime/play.js` for websites and small games, of `physics.js` for large ones; `new site my_stall playground` shows the small one with painted pixel textures
- **sea, ships, lighthouse, sky:** the head of `{ENGINE}/runtime/ocean.js`. Do not write water yourself
- **a 3D model written in code** (lamp, machine, boat, prop): `{ENGINE}/docs/look/models.md`, and look with `model <file.js>`
- **hulls, rocks, islands, rails, ropes; joining parts; smoke, spray; fish, birds:** the heads of `{ENGINE}/runtime/parts.js`, `merge.js`, `drift.js`, `life.js`
- **a loading page, animated type, transitions, a film or trailer:** `{ENGINE}/docs/look/motion.md`; the heads of `{ENGINE}/runtime/curtain.js` and `timeline.js`
- **the shell of a small game:** the head of `{ENGINE}/runtime/game.js`
- **Japanese cups, kintsugi, glazes:** the head of `{ENGINE}/runtime/cup.js`
- **hundreds or thousands of falling things:** the head of `{ENGINE}/runtime/solid.js` (Box3D)
- **pixel textures painted on 3D things:** the head of `{ENGINE}/runtime/paint.js`, and `{ENGINE}/docs/look/surfaces.md`
- **cloth, armour, materials, UV:** `{ENGINE}/docs/look/surfaces.md`
- **a whole game, enemies that find their way, things that fall, or "why does it look cheap":** `{ENGINE}/docs/making-games.md`
- building, wall, gate, bridge, prop: `{ENGINE}/pipelines/buildings/GUIDE.md`
- tree, forest: `{ENGINE}/pipelines/trees/GUIDE.md`
- person: `{ENGINE}/pipelines/characters/GUIDE.md`
- grass, meadow: `{ENGINE}/pipelines/grass/GUIDE.md`
- a fighter with a sword: the head of `{ENGINE}/runtime/motion.js`; `{ENGINE}/examples/demo/hero.js` shows it in use. An open face: the head of `{ENGINE}/runtime/face.js`
- movement of a person who does not fight: `{ENGINE}/docs/animation.md`, then `{ENGINE}/pipelines/animations/GUIDE.md`
- movement of anything else (car, jet, animal, door, camera): `{ENGINE}/docs/animation.md`. There is no pipeline for these; it says which way to make them
- designing a fight, a boss, an effect, a world or the sound of a hit: `{ENGINE}/docs/craft/README.md` first, then only the one page it names
- **any repo from outside, install or not, how heavy:** `{ENGINE}/docs/repos.md`. Programs such as Blender: `{ENGINE}/docs/downloads.md`
- simulated garments, realistic hair, or any outside tool, and lessons for big worlds: `{ENGINE}/docs/outside-tools.md` (what was tried, what to skip, licence traps)

## Rules that keep it cheap

1. The command prints one line of JSON: status, files, metrics, problems. Then look at one picture, `3d/out/<id>/<id>.webp`.
2. List every fault in it, fix them together, run again. After two failed rounds change the approach or ask for a reference picture.
3. Steps whose input has not changed are skipped. Read a log in `3d/.work/<id>/` only when a step fails.
4. Never print mesh data. Start from the nearest example, not from nothing.
5. **Outside tools only if this project needs them.** Read the tool's warning in `cli.mjs tools` first. Never fetch RGBMocap (about 20 GB) or use ml-Inbetweener (not for projects that earn money) without a clear yes from the owner.
6. Record every outside texture or model with its licence.
7. Files from `runtime/` and the templates are MIT: they may go into games and websites that are sold; copy `runtime/LICENSE` along. Models made with the engine belong to the user. The rest is GPL-3.0-or-later. The example models are for learning: replace them before something is sold.
