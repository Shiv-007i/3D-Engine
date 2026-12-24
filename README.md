# 3D engine

Makes 3D assets for browser games from short text files, so that an AI coding agent spends its tokens on
decisions and not on meshes. One command, one line of results, one picture to look at.

| Pipeline | For | State |
|---|---|---|
| [Buildings](pipelines/buildings/GUIDE.md) | houses, gates, walls, bridges, props | works |
| [Trees](pipelines/trees/GUIDE.md) | trees, and forests of hundreds of them | works |
| Characters | people with a skeleton, clothes and movement | next |

![A house from the building pipeline](3d/out/house_01/house_01.webp)
![A cherry tree from the tree pipeline](3d/out/sakura_pink/sakura_pink.webp)

## Set up

Needs [Node.js](https://nodejs.org/) 22 or newer and Chrome or Edge, and [Blender](https://www.blender.org/) 5.1 for buildings
(set `BLENDER` to its path if it is not in the usual place on Windows).

```
npm ci --ignore-scripts
node cli.mjs install
```

`install` adds the engine to Claude Code as a personal skill, so every project on the computer can use it.

## Use

From any project's folder:

```
node <engine>/cli.mjs new tree my_tree sakura_pink
node <engine>/cli.mjs tree my_tree
node <engine>/cli.mjs view my_tree
```

The project keeps its own `3d/` folder: jobs in `3d/buildings` and `3d/trees`, finished files in `3d/out`.
Finished `.glb` files are not in this repo; run the examples to make them.

## What is where

```
cli.mjs               the one way in
pipelines/<kind>/     one folder for each pipeline, with its GUIDE.md
shared/               steps, textures, preview, glTF
runtime/forest.js     draws forests in a Three.js game
viewer/               the page that shows finished assets
3d/                   the examples
docs/licences.md      where everything comes from
```

`node --test` runs the tests.
