<div align="center">

# 3D Engine

**A 3D workshop for AI agents, and for people.**<br>
Describe what you want. Your agent builds the website, the game or the model, looks at it, and repairs what is weak.

[![test](https://github.com/Shiv-007i/3D-Engine/actions/workflows/test.yml/badge.svg)](https://github.com/Shiv-007i/3D-Engine/actions/workflows/test.yml)
![node 22.12 or newer](https://img.shields.io/badge/node-%E2%89%A5%2022.12-3c873a)
![three.js 0.188](https://img.shields.io/badge/three.js-0.188-black)
![runtime MIT, tools GPL](https://img.shields.io/badge/licence-runtime%20MIT%20%C2%B7%20tools%20GPL--3.0-1556c9)

<img src="docs/images/parts-wall.webp" alt="Twelve pictures made by the engine: a painted lake, a pop-up book, a glowing reef, a glass bottle, a little town, foil letters, the inside of a watch, a stall with crates, a bouquet, a house, a ship and a lighthouse at night, a cave of cut paper" width="100%">

<sub>Everything in these pictures is drawn by code: no model files, no photographs.</sub>

</div>

## Why

An AI agent can write three.js, but it starts from nothing each time and cannot see what it made. This engine gives it both:

- **Building blocks.** Fifty parts: sea, towns, flowers, glass, cut paper, physics, camera, light. Each file begins with its own short manual.
- **Eyes.** Commands that photograph a page or model, measure its speed, find text nobody can read, and play it like an impatient child.
- **Machines.** Short text files become houses, trees, grass and characters, ready for a game.
- **Taste.** Short guides on light, colour, movement, layout and speed, written for agents.

It runs on your own computer. No account, no key, no cloud.

## Install

```bash
npm install --allow-git=root github:Shiv-007i/3D-Engine
```

That puts it into your project under the name `agent-3d`. (npm 12 wants the flag for anything that comes from GitHub; older versions ignore it.) It takes about 140 MB on the disk. What you make does not carry that weight: a website made with it needs three.js, and one small physics package if things fall in it.

You need [Node.js](https://nodejs.org) 22.12 or newer and, for the pictures, Chrome or Edge.

**For Claude Code**, once for all projects:

```bash
npm install --global --allow-git=root github:Shiv-007i/3D-Engine
agent-3d install      # adds the skill "3d-engine"
```

Then just ask: *"Make me a 3D website for my coffee shop."*
**Any other agent** that can write files and run commands: tell it to read [`SKILL.md`](SKILL.md).

## Start in one minute

In the folder where you installed it:

```bash
npx agent-3d new site my_shop       # a finished 3D website to change
npx agent-3d new game my_game       # a small whole game to change
cd my_shop && npm install && npm run dev
```

| Template | What you get |
|---|---|
| `product` | one thing that turns, opens and changes while the page scrolls |
| `machine` | a machine of many parts that comes apart and closes again |
| `character` | a figure in moving clothes |
| `playground` | physics: pick up, throw, break |
| `game` | loading page, title, play, pause, end; keys, mouse, touch, gamepad |

Pick one with `new site my_shop machine`. The new folder stands on its own and you may sell what you make of it.

## Use the parts in your own code

<img src="docs/images/first-page.webp" alt="A tea bowl mended with gold, steam rising from it" width="380" align="right">

```js
import { createCup } from 'agent-3d/cup';
import { createDrift } from 'agent-3d/drift';
import { createStudio } from 'agent-3d/studio';

createStudio(renderer, scene, { mood: 'soft', size: 1 });

const cup = await createCup({ glaze: 'tenmoku' });
cup.set({ apart: 0, crack: 1, lacquer: 1, gold: 1 }, 0);
scene.add(cup.object);

const steam = createDrift({ kind: 'steam', most: 40 });
scene.add(steam.object);
```

The whole page, about 60 lines, is in [Getting started](docs/getting-started.md#or-your-own-page-from-single-parts).

<br clear="right">

| For | Parts |
|---|---|
| **websites** | scroll stage, studio light, loading pages, product choices with price and link, timeline and film |
| **worlds** | sea and sky, painted 2.5D landscapes, towns with traffic, rooms from floor plans, forests, grass, wind, smoke |
| **things** | bottles, cans, bowls that break and are mended with gold, flowers, pop-up books, foil letters, gears, cloth, reefs, shoals |
| **physics** | throw and break (small), Rapier (large), Box3D (thousands of bodies), path finding |
| **light** | sun beams in dusty air, shining floors, baked light |
| **portraits** | an anime face with long hair, rich eyes, cloth, gold and stones in one light |
| **games** | walking in the first person; shell with title, pause and end; sounds without files; hiding rooms nobody sees; driving; downhill courses |
| **characters** | movement, sword fighting, moving cloth, faces |

**[Full reference](docs/runtime.md)**, one line for each part.

## Let the agent see

```bash
npx agent-3d judge  http://localhost:5173     # every moment on one sheet, speed, stops, unreadable text
npx agent-3d monkey http://localhost:5173     # clicks, types, resizes and pauses without mercy
npx agent-3d watch  https://example.com/game  # plays a game you like, to learn from it
npx agent-3d visit  http://localhost:4173     # weight, slow phone, no motion, no 3D
npx agent-3d model  lamp.js                   # a model from all sides; finds holes and floating parts
npx agent-3d film   http://localhost:5173 trailer.mp4 seconds=15     # a video
```

![A lantern written in code, seen from every side](docs/images/model.webp)

## Make models from short text files

```bash
npx agent-3d new tree my_tree sakura_pink     # copy an example job
npx agent-3d tree my_tree                     # build it: model, far version, picture, report
```

| To make | Length of the text file | Also needed |
|---|---|---|
| a meadow | about 250 letters | one small tool, `agent-3d tools add procthreetree` |
| a tree | 650 letters | |
| a character in existing clothes | 400 letters | [Blender](https://www.blender.org) 5.1 and its MPFB add-on |
| a house with baked light | 8,600 letters | Blender 5.1 |

`agent-3d check` says what works on your computer. Guides: [buildings](pipelines/buildings/GUIDE.md), [trees](pipelines/trees/GUIDE.md), [grass](pipelines/grass/GUIDE.md), [characters](pipelines/characters/GUIDE.md), [animation](pipelines/animations/GUIDE.md), [sprite sheets](pipelines/sprites/GUIDE.md).

![Moments of the demo world](docs/images/demo.webp)

<sub>The demo world, built by these pipelines. Play it: `npx agent-3d demo`</sub>

## What it cannot do

- It does not turn a sentence or a photo into any model you like. It is a workshop, not an image generator.
- People and animals close to the camera still look like good toys.
- Clothes fit bodies near the example only.
- It has effects and wind (`sound.js`), but no music.
- It was tested on Windows and Linux with Chrome. Real phones, Safari and Firefox have not been tested yet.

## Read more

| | |
|---|---|
| [Getting started](docs/getting-started.md) | from an empty folder to a finished page |
| [Gallery](docs/gallery.md) | what the building blocks look like |
| [Handbook](docs/README.md) | one question, one page: light, colour, movement, websites, games |
| [Thinking with the engine](docs/hints.md) | two minutes every agent should spend first |
| [Every outside tool in one place](docs/repos.md) | which 3D repos and programs are worth it, how heavy, which licence |
| [How it was tested](docs/testing.md) | and what was not |
| [Contributing](CONTRIBUTING.md) | |

## Licence

- **What goes into your work** ([`runtime/`](runtime/LICENSE) and `templates/`): **MIT**. Sell it, keep your code closed, leave the licence text with the files.
- **The tools that make things** (everything else): **[GPL-3.0-or-later](LICENSE)**. Free to use, also for paid work.
- **Models you make** are yours. The example characters are for learning; replace them before you sell something.

Parts by other people keep their licences: [docs/licences.md](docs/licences.md).
