---
name: 3d-engine
description: Make game-ready 3D assets from short text files with one command, in any project folder. Has a building pipeline (houses, gates, walls, props with painted textures and baked light), a tree pipeline (cherry, ginkgo, pine and others, with wind and cheap forests of hundreds of trees for Three.js), a character pipeline (anime-shaded people with fitted clothes, Mixamo bones and moving cloth), and an animation pipeline (walking, running, rolling, katana moves; free clips and moves made from a short text). Also explains how to research and make good movement for any game: cars, jets, animals, machines. Use when a project needs a 3D building, prop, tree, forest, character or character animation made, changed or checked.
---

# 3D engine

The engine is in `{ENGINE}`. Run it from the folder of the project that needs the asset; everything it makes goes into that project's `3d/` folder.

```
node "{ENGINE}/cli.mjs" list                          examples to start from
node "{ENGINE}/cli.mjs" new tree my_tree ginkgo_gold  copy an example into this project
node "{ENGINE}/cli.mjs" tree my_tree                  make it
node "{ENGINE}/cli.mjs" building my_house             make it
node "{ENGINE}/cli.mjs" character my_hero             make it
node "{ENGINE}/cli.mjs" animation my_moves            make it
node "{ENGINE}/cli.mjs" view my_tree                  walk round it in the browser
```

`node "{ENGINE}/cli.mjs" demo` plays a small world made of the examples; `demo/` in the engine is the pattern for collision, player, camera and light in a real game.

Choose one guide and read only that one:

- building, wall, gate, bridge, prop: `{ENGINE}/pipelines/buildings/GUIDE.md`
- tree, forest: `{ENGINE}/pipelines/trees/GUIDE.md`
- person: `{ENGINE}/pipelines/characters/GUIDE.md`
- movement of a person: `{ENGINE}/docs/animation.md`, then `{ENGINE}/pipelines/animations/GUIDE.md`
- movement of anything else (car, jet, animal, door, camera): `{ENGINE}/docs/animation.md`. There is no pipeline for these; it says which way to make them
- grass, open faces, simulated garments, or any outside tool, and lessons for big worlds: `{ENGINE}/docs/outside-tools.md` (what was tried, what to skip, licence traps)

## Rules that keep it cheap

1. The command prints one line of JSON: status, files, metrics, problems. Then look at one picture, `3d/out/<id>/<id>.webp`.
2. List every fault in it, fix them together, run again. After two failed rounds change the approach or ask for a reference picture.
3. Steps whose input has not changed are skipped. Read a log in `3d/.work/<id>/` only when a step fails.
4. Never print mesh data. Start from the nearest example, not from nothing.
5. Record every outside texture or model with its licence.
