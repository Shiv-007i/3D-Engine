# 3D engine

**Free, open tools that let an AI agent make 3D things for games: you say what you want, the agent writes a short text file, one command makes the model.**

![The playable proof](docs/proof/demo.webp)

The aim: anyone can make their own 3D models, characters and movement, without paying for a service and with as few AI tokens as possible.
It works with Claude Code, or any agent that can write a file and run a command. You can also write the files yourself.

## How it works

```
your wish  ->  a short text file  ->  one command  ->  a model for the game  +  a report  +  a picture
```

The agent never sees the thousands of points of a model. It writes the short file, reads one line of results and looks at one picture. That is where tokens are saved:

| To make | The agent writes about | It gets |
|---|---|---|
| a meadow | 250 letters | a tile of 12,800 triangles that bends in the wind |
| a tree | 650 letters | a tree of about 7,000 triangles, and a version of 2 for far away |
| a character in clothes we already have | 400 letters | a person of 37,000 triangles with bones and moving cloth |
| a lantern | 2,100 letters | a painted model with baked light |
| a whole house | 8,600 letters | the same, with collision boxes |
| new clothes for a character | 19,500 letters of Python | an outfit of about 60 pieces, the dearest thing here |

These are sizes of the example files in `3d/`, not measured tokens.

## The pipelines

Every pipeline works the same way: it reads one job file, runs only the steps that changed, checks the result and prints one line: `ok`, `needs_work` with the problems, or `failed` with the reason.

### Buildings: houses, gates, walls, bridges, props

1. **Shape:** [Sculta](https://github.com/wrong-nebula/sculta), a free modelling program made for AI agents, turns the text recipe into a model.
2. **Textures:** free scans from Poly Haven, smoothed like brush work and tinted to the colours in the job.
3. **Light:** Blender works out the soft light once and stores it in a picture, so the game need not.
4. **Pack and check:** a near and a far version, boxes for collisions, a budget for triangles and file size.
5. **Look for faults:** parts that float, posts that stop short, beams through the roof, surfaces that flicker, holes. It names the part and the place, ten at most. Also for any other model: `node cli.mjs faults my_model.glb`

About 100 seconds for a house. Needs Blender. [Guide](pipelines/buildings/GUIDE.md)

![A house from the building pipeline](3d/out/house_01/house_01.webp)

### Trees and forests

1. **Grow:** clouds of leaves are spread through the crown, then a branch grows back from each.
2. **Leaves:** the picture for one leaf card is drawn.
3. **Far tree:** the tree is photographed from sixteen sides; far away it is only that picture.

About 10 seconds a tree, no Blender. Leaves are stored in random order, so distant trees simply draw fewer. [Guide](pipelines/trees/GUIDE.md)

![A cherry tree from the tree pipeline](3d/out/sakura_pink/sakura_pink.webp)

### Grass

One tile of real blades, made with ProcThreeTree and repeated round the camera. It bends in the wind and under feet. [Guide](pipelines/grass/GUIDE.md)

### Characters

1. **Body:** MPFB, a free Blender add-on, makes a body with bones.
2. **Clothes:** about 60 pieces are cut round that body.
3. **Paint:** all colours and folds go into one picture.
4. **Test:** the character runs, stops and spins without a browser, and the program measures whether the cloth goes through the body.

Clothes fit bodies close to the example; other builds are not solved. Needs Blender and MPFB. [Guide](pipelines/characters/GUIDE.md)

![A samurai from the character pipeline](3d/out/crimson_ronin/crimson_ronin.webp)

### Movement

- **Sword fighting:** 44 cuts written by hand, with combos. Steps, runs and jumps are worked out from the real speed. It fits any character with Mixamo's bones. [Code](runtime/motion.js)
- **Clips:** free recorded movements are moved onto our bones and checked for sliding feet. [Guide](pipelines/animations/GUIDE.md)

![Clips from the animation pipeline](3d/out/ronin_moves/ronin_moves.webp)

### Faces and hair

- **Open anime face** that blinks, smiles and talks, from Humanoit. Heavy: one or two at a time. [Code](runtime/face.js)
- **Hair cards** for realistic heads, with the outside tool mesh-2-hair: `node cli.mjs hair <head.glb>`

![Open faces](docs/proof/faces.webp)

### In the game

[`runtime/`](runtime) holds what a Three.js game loads: moving cloth, one wind for everything, forests, grass, anime shading, sword light and petals.

- **Finding the way:** [`paths.js`](runtime/paths.js) lets enemies and villagers walk round houses and each other. It reads the collision boxes that every building brings along. 30 walkers cost 0.16 ms a picture.
- **Loose things:** [`physics.js`](runtime/physics.js) makes barrels and crates fall, roll and fly when struck.

![Six samurai find their way round a shrine and knock barrels over](docs/proof/crowd.webp)

**Making a whole game?** [How an agent makes a 3D game with this engine](docs/making-games.md): the order of work, which tool for what, the traps, and what we learned.

## Try it

```
git clone https://github.com/Shiv-007i/3D-Engine.git
cd 3D-Engine
npm ci --ignore-scripts
node cli.mjs demo      # http://localhost:5200: a short film at a shrine; press any key and play yourself
```

This needs only [Node.js](https://nodejs.org/) 22.12 or newer and a browser. Everything in the demo was made by the pipelines here.

## Make something

From any project's folder:

```
node <engine>/cli.mjs new tree my_tree sakura_pink     # copy an example
node <engine>/cli.mjs tree my_tree                     # make it
node <engine>/cli.mjs view my_tree                     # walk round it
```

The project keeps its own `3d/` folder: your files in `3d/trees`, `3d/buildings`, `3d/grass`, `3d/characters` and `3d/animations`, finished models in `3d/out`.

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

**Links, commands and sizes for everything, and what to leave alone: [What to download](docs/downloads.md).**

`node cli.mjs tools` lists every outside tool we looked at, with size, licence and warnings. Nothing is fetched by itself.
**Take one only if your project needs it.** RGBMocap (about 20 GB), ml-Inbetweener (not for projects that earn money) and NeXus (paid) are links only: ask the owner of the project first.

## Read more

- **Want to help or change something?** [The story so far](docs/story.md) first: what went wrong and what was already tried. AI agents: [AGENTS.md](AGENTS.md).
- [How to make things move](docs/animation.md): a person, a car or a jet.
- [The craft book](docs/craft/README.md): how the best games build sword fights, bosses, anime movement, effects, worlds and sound.
- [Outside tools: what to use, what to skip](docs/outside-tools.md).
- [What was checked, and what was not](docs/proof/README.md).

## What is where

```
cli.mjs               the one way in
pipelines/<kind>/     one folder for each pipeline, most with a GUIDE.md
shared/               steps, textures, preview, glTF, outside tools
runtime/              for the game: motion, combos, cloth, wind, paths, physics, grass, forests, petals, sword light, faces, anime shading
tools.json            outside tools with versions and warnings; they land in tools/, which is not in the repo
viewer/               the page that shows finished assets
3d/                   the examples
demo/                 the shrine: film, hero, physics, camera, light
test/                 npm test: robots run, roll, jump and fight through the demo world
docs/                 guides, story, licences, proof
```

## Licence

Free for everyone under the [GNU GPL, version 3 or later](LICENSE). Use it, change it, share it, also for work that earns money. If you give a changed version to others, give them its source under the same licence.

- **Models you make with the pipelines are yours.** The GPL covers this code, not what you create with it.
- **`runtime/` is code.** A game that contains files from `runtime/` and is given to others, a web page included, must share its own source under the GPL too. A game that only loads models made here need not.
- Parts by other people keep their own licences: [docs/licences.md](docs/licences.md).
