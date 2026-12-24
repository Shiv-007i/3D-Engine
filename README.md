# 3D engine

Makes 3D assets for browser games from short text files, so that an AI coding agent spends its tokens on
decisions and not on meshes. One command, one line of results, one picture to look at.

| Pipeline | For | State |
|---|---|---|
| [Buildings](pipelines/buildings/GUIDE.md) | houses, gates, walls, bridges, props | works |
| [Trees](pipelines/trees/GUIDE.md) | trees, and forests of hundreds of them | works |
| [Characters](pipelines/characters/GUIDE.md) | people with fitted clothes, bones and moving cloth | works |
| [Animations](pipelines/animations/GUIDE.md) | walking, running, sword fighting for those characters | works |

![A house from the building pipeline](3d/out/house_01/house_01.webp)
![A samurai from the character pipeline](3d/out/crimson_ronin/crimson_ronin.webp)
![Clips from the animation pipeline](3d/out/ronin_moves/ronin_moves.webp)
![A cherry tree from the tree pipeline](3d/out/sakura_pink/sakura_pink.webp)

## Set up

Needs [Node.js](https://nodejs.org/) 22 or newer and Chrome or Edge, and [Blender](https://www.blender.org/) 5.1 for buildings and characters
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

The project keeps its own `3d/` folder: jobs in `3d/buildings`, `3d/trees`, `3d/characters` and `3d/animations`, finished files in `3d/out`.
Finished `.glb` files are not in this repo; run the examples to make them.

## What is where

```
cli.mjs               the one way in
pipelines/<kind>/     one folder for each pipeline, with its GUIDE.md
shared/               steps, textures, preview, glTF
runtime/              for the game: forests, anime shading, cloth, test movements
viewer/               the page that shows finished assets
3d/                   the examples
docs/licences.md      where everything comes from
```

`node --test` runs the tests.
