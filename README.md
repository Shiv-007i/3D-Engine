# 3D engine

![The playable proof](docs/proof/demo.webp)

Makes 3D assets for browser games from short text files, so that an AI coding agent spends its tokens on
decisions and not on meshes. One command, one line of results, one picture to look at.

| Pipeline | For | State |
|---|---|---|
| [Buildings](pipelines/buildings/GUIDE.md) | houses, gates, walls, bridges, props | works |
| [Trees](pipelines/trees/GUIDE.md) | trees, and forests of hundreds of them; also maple, bamboo and bushes from ProcThreeTree | works |
| [Grass](pipelines/grass/GUIDE.md) | meadows that bend in the wind and under feet | works |
| [Characters](pipelines/characters/GUIDE.md) | people with fitted clothes, bones and moving cloth | works |
| [Sword fighting](runtime/motion.js) | 44 hand-made cuts over recorded steps (motion matching), for any character with Mixamo's bones | works, best movement here |
| [Clips](pipelines/animations/GUIDE.md) | everyday movement from free clips | works |
| [Open faces](runtime/face.js) | an anime face that blinks, smiles and talks, two haircuts | works, heavy: one or two at a time |

![A house from the building pipeline](3d/out/house_01/house_01.webp)
![A samurai from the character pipeline](3d/out/crimson_ronin/crimson_ronin.webp)
![Clips from the animation pipeline](3d/out/ronin_moves/ronin_moves.webp)
![Open faces](docs/proof/faces.webp)
![A cherry tree from the tree pipeline](3d/out/sakura_pink/sakura_pink.webp)

Making something move, a person, a car or a jet? Start with [How to make things move](docs/animation.md).

Making a game with fights? [The craft book](docs/craft/README.md) says how the best sword games, bosses, anime cuts, effects, worlds and sounds are built, with numbers and sources.

**New here? Read [the story so far](docs/story.md) first:** what went wrong, what we changed, and what was already tried.

Thinking of adding another tool, or building a big world? Read [Outside tools: what to use, what to skip](docs/outside-tools.md).

## See that it works

```
git clone https://github.com/Shiv-007i/3D-Engine.git
cd 3D-Engine
npm ci --ignore-scripts
node cli.mjs demo      # http://localhost:5200: a short film at a shrine; press any key and play yourself
npm test               # robots run, roll, jump and fight through the same world
```

This needs only [Node.js](https://nodejs.org/) 22.12 or newer and a browser. Everything in the demo was made by the pipelines here.
What was checked, and what was not: [docs/proof](docs/proof/README.md).

## Set up

```
node cli.mjs check      # says what works on this computer, and how to get what is missing
node cli.mjs install    # lets Claude Code use the engine in every project
```

| To make | You also need |
|---|---|
| trees, clips | Chrome or Edge, for the pictures |
| buildings | [Blender](https://www.blender.org/) 5.1 (set `BLENDER` to its path if it is not in the usual place) |
| characters | Blender and its free MPFB add-on |
| grass, outside plants | `node cli.mjs tools add procthreetree` (6 MB) |

## Outside tools

`node cli.mjs tools` lists every tool we looked at: what it is for, its size, its licence and its warnings.
**Take one only if your project needs it.** Nothing is fetched by itself. RGBMocap (about 20 GB), ml-Inbetweener (not for projects that earn money) and
NeXus (paid) are links only: ask the owner of the project first.

## Use

From any project's folder:

```
node <engine>/cli.mjs new tree my_tree sakura_pink
node <engine>/cli.mjs tree my_tree
node <engine>/cli.mjs view my_tree
```

The project keeps its own `3d/` folder: jobs in `3d/buildings`, `3d/trees`, `3d/grass`, `3d/characters` and `3d/animations`, finished files in `3d/out`.
The finished examples are in this repo, about 14 MB, so the demo runs without Blender.

## What is where

```
cli.mjs               the one way in
pipelines/<kind>/     one folder for each pipeline, with its GUIDE.md
shared/               steps, textures, preview, glTF, outside tools
runtime/              for the game: motion, combos, cloth, wind, grass, forests, petals, sword light, faces, anime shading
tools.json            outside tools with versions and warnings; they land in tools/, which is not in the repo
viewer/               the page that shows finished assets
3d/                   the examples
demo/                 the shrine: film, hero, physics, camera, light
docs/craft/           how the best games do it: sword fights, bosses, anime movement, effects, worlds, sound
docs/story.md         what went wrong and what we learned
docs/licences.md      where everything comes from
```

`npm test` runs the tests.

## Licence

Free for everyone under the [GNU GPL, version 3 or later](LICENSE). Use it, change it, share it, also for work that earns money. If you give a changed version to others, give them its source under the same licence.

- **Models you make with the pipelines are yours.** The GPL covers this code, not what you create with it.
- **`runtime/` is code.** A game that contains files from `runtime/` and is given to others, a web page included, must share its own source under the GPL too. A game that only loads models made here need not.
- Parts by other people keep their own licences: [docs/licences.md](docs/licences.md).
