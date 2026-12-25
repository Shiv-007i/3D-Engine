---
name: 3d-engine
description: >-
  Make game-ready 3D assets from short text files with one command, in any project folder, and build browser games with them.
  Buildings, trees and forests, grass, anime-shaded characters with moving cloth, sword-fighter movement, animation clips, wind.
  Also explains how the best sword fights, bosses, effects and movement of any kind (people, cars, jets, animals) are made.
  Use when a project needs a 3D building, prop, tree, forest, character, animation, fight or boss made, or a 3D browser game with physics and enemies that find their way.
---

# 3D engine

The engine is in `{ENGINE}`. Run it from the folder of the project that needs the asset; everything it makes goes into that project's `3d/` folder.

```
node "{ENGINE}/cli.mjs" list                          examples to start from
node "{ENGINE}/cli.mjs" new tree my_tree ginkgo_gold  copy an example into this project
node "{ENGINE}/cli.mjs" tree my_tree                  make it
node "{ENGINE}/cli.mjs" building my_house             make it
node "{ENGINE}/cli.mjs" character my_hero             make it
node "{ENGINE}/cli.mjs" grass my_field                make it
node "{ENGINE}/cli.mjs" animation my_moves            make it
node "{ENGINE}/cli.mjs" faults my_model.glb           what floats, stops short, flickers or has holes, in a few words
node "{ENGINE}/cli.mjs" check                         what works on this computer
node "{ENGINE}/cli.mjs" tools                         outside tools, with sizes and warnings
node "{ENGINE}/cli.mjs" view my_tree                  walk round it in the browser
```

`node "{ENGINE}/cli.mjs" demo` plays a small world made of the examples; `demo/` in the engine is the pattern for collision, player, camera and light in a real game.

Before changing a pipeline read `{ENGINE}/docs/story.md`: what was tried and why it was changed.

Choose one guide and read only that one:

- **a whole game, enemies that find their way, things that fall, or "why does it look cheap":** `{ENGINE}/docs/making-games.md`
- building, wall, gate, bridge, prop: `{ENGINE}/pipelines/buildings/GUIDE.md`
- tree, forest: `{ENGINE}/pipelines/trees/GUIDE.md`
- person: `{ENGINE}/pipelines/characters/GUIDE.md`
- grass, meadow: `{ENGINE}/pipelines/grass/GUIDE.md`
- a fighter with a sword: the head of `{ENGINE}/runtime/motion.js`; `{ENGINE}/demo/hero.js` shows it in use. An open face: the head of `{ENGINE}/runtime/face.js`
- movement of a person who does not fight: `{ENGINE}/docs/animation.md`, then `{ENGINE}/pipelines/animations/GUIDE.md`
- movement of anything else (car, jet, animal, door, camera): `{ENGINE}/docs/animation.md`. There is no pipeline for these; it says which way to make them
- designing a fight, a boss, an effect, a world or the sound of a hit: `{ENGINE}/docs/craft/README.md` first, then only the one page it names. Open `docs/craft/notes/` only for a detail
- **what must be downloaded, from where, and what must not:** `{ENGINE}/docs/downloads.md`
- simulated garments, realistic hair, or any outside tool, and lessons for big worlds: `{ENGINE}/docs/outside-tools.md` (what was tried, what to skip, licence traps)

## Rules that keep it cheap

1. The command prints one line of JSON: status, files, metrics, problems. Then look at one picture, `3d/out/<id>/<id>.webp`.
2. List every fault in it, fix them together, run again. After two failed rounds change the approach or ask for a reference picture.
3. Steps whose input has not changed are skipped. Read a log in `3d/.work/<id>/` only when a step fails.
4. Never print mesh data. Start from the nearest example, not from nothing.
5. **Outside tools only if this project needs them.** Read the tool's warning in `cli.mjs tools` first. Never fetch RGBMocap (about 20 GB) or use ml-Inbetweener (not for projects that earn money) without a clear yes from the owner.
6. Record every outside texture or model with its licence.
7. The engine is GPL-3.0-or-later. Models made with it belong to the user. Before you put files from `runtime/` into a game, tell the user that a game given to others must then share its source under the GPL too.
