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
| **new clothes for a character** | **19,500 letters of Python** | the weak spot, see step 2 below |

These are sizes of the example files in `3d/`, not measured tokens.

## What is built

| | Pipeline | Makes | How, in short | State |
|---|---|---|---|---|
| **Modelling** | [Buildings](pipelines/buildings/GUIDE.md) | houses, gates, walls, bridges, props | text recipe → Sculta makes the shape → painted textures → soft light baked in Blender → packed and checked | works, needs Blender |
| | [Trees](pipelines/trees/GUIDE.md) | trees and forests of hundreds | leaf clouds placed in the crown, a branch grown back from each | works |
| | [Grass](pipelines/grass/GUIDE.md) | meadows that bend in wind and under feet | tiles from ProcThreeTree, sorted so that far grass is cheap | works |
| | Sculpting | animals, rocks, soft shapes | | **not built yet**, tried once: step 1 |
| **Characters** | [Characters](pipelines/characters/GUIDE.md) | people with bones and moving cloth | body from MPFB, about 60 pieces of clothing cut to it, painted, packed, tested while moving | works for bodies close to the example |
| | [Open faces](runtime/face.js) | an anime face that blinks, smiles and talks | from Humanoit | works, heavy: one or two at a time |
| **Animation** | [Sword fighting](runtime/motion.js) | 44 cuts, combos, walking, running, jumping | written by hand, computed from the real speed | works, best movement here |
| | [Clips](pipelines/animations/GUIDE.md) | everyday movement | free clips moved onto our bones | works, rather plain |
| **For the game** | [runtime/](runtime) | cloth, wind, forests, grass, anime shading, sword light, petals | JavaScript for Three.js | works |

![A house from the building pipeline](3d/out/house_01/house_01.webp)
![A samurai from the character pipeline](3d/out/crimson_ronin/crimson_ronin.webp)
![A cherry tree from the tree pipeline](3d/out/sakura_pink/sakura_pink.webp)

## What is still to build, in this order

One step at a time. The next begins when the one before is used and liked.

### Step 1: modelling and sculpting (now)

![A fox made from one short text](docs/proof/sculpting.webp)

**No new modelling engine is needed.** [Sculta](https://github.com/wrong-nebula/sculta) is free, open, made for AI agents and already in here, but only the building pipeline uses it.
This fox came from [one text of 1,700 letters](docs/proof/fox.sculta), on the first try, in under 3 seconds, without Blender. It joins soft shapes together like clay (`smooth_add`).
What it lacks shows what to build: it has plain colours, no textures, no light version, no bones, and its white bib is just a ball stuck on.

To build: **`node cli.mjs model <id>`**, for any single thing, without Blender.

1. `3d/models/<id>.sculta` in, `<id>.glb` out, with a picture and a report like every other pipeline.
2. Finishing: UVs, small textures, a light version for far away, collision shape, a triangle budget.
3. The same finishing for a model from anywhere: `node cli.mjs finish some.glb`.
4. A small library of ready parts, placed by meaning and not by numbers: panel, handle, bolt row, leg, ear, tail, eye. Fewer letters, fewer mistakes.
5. Warnings from Sculta count as errors: a bevel that was far too big was once quietly changed, ruined the shape and still replaced the good file.

**Done when** a crate, an animal, a rock, a weapon and a piece of furniture each come out good enough to use, from under 2,000 letters each.

What it will not do: fine skin, wrinkles or realistic faces. For those, use a picture-to-3D tool or Blender, then `finish`.

### Step 2: characters

Today a person in known clothes takes 400 letters, but new clothes take 19,500, and they only fit one build.

1. Cut clothes from the body's own measurements, so that one outfit fits short, tall, slim and heavy people.
2. Turn the pieces in `outfits/ronin.py` into a wardrobe: coat, robe, trousers, belt, hat, cape, armour, each with a few settings.
3. Then an outfit is a short list in the character's file, under 1,000 letters, and no Python.
4. Hair and lighter faces; a simple version for crowds.
5. Bones for animals and creatures from step 1.

**Done when** four different bodies in three outfits pass the cloth test **and** look right in the picture.

### Step 3: animation

1. Describe a movement in a few lines (poses, timing, weight) instead of code.
2. Everyday movement as lively as the sword fighting: talk, sit, carry, work.
3. Walks for four legs, birds and creatures.
4. The same test pictures for every movement, so that old and new can be compared.

**Done when** a new move takes under 1,000 letters and the owner likes it in the game, not only in numbers.

### Not planned

A modelling engine of our own, an image-to-3D model of our own, a website. Good free ones exist: [Modly](https://github.com/lightningpixel/modly) is a desktop app that makes models from pictures (read about, not tried here).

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
runtime/              for the game: motion, combos, cloth, wind, grass, forests, petals, sword light, faces, anime shading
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
