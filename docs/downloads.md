# What to download, where, and how

For AI agents and people. **Begin with `agent-3d check`:** it says what is here, what is missing, and how to get it. Then take only the rows your task needs.
Sizes were measured on Windows on 25 December 2026, unless marked "about".

## 1. Always

| What | From | How | Size |
|---|---|---|---|
| this engine | https://github.com/Shiv-007i/3D-Engine | `git clone https://github.com/Shiv-007i/3D-Engine.git` | 21 MB packed |
| Node.js 22.12 or newer | https://nodejs.org | installer | |
| the engine's packages | npm | in its folder: `npm ci --ignore-scripts` | 136 MB |
| Chrome or Edge | usually there already | set `CHROME` to its path if it is not found | |

Now the demo, all finished examples and everything in `runtime/` work. **For using the finished models nothing else is needed.**

## 2. Only for making this

| To make | Download | From | How | Size |
|---|---|---|---|---|
| buildings, characters | Blender **5.1**, the tested version | https://www.blender.org/download/ | installer; set `BLENDER` to its path if it is not found | 977 MB installed |
| characters | the add-on MPFB | Blender's own add-on site | `blender --online-mode --command extension install -s -e mpfb` | |
| grass, maple, bamboo, bushes | ProcThreeTree | https://github.com/SamG-Coder/ProcThreeTree | `agent-3d tools add procthreetree` | 8 MB |
| a new build of the open face | Humanoit, head only | https://github.com/azakhary/humanoit | `agent-3d tools add humanoit` | 5 MB |
| hair cards for a sculpted head | mesh-2-hair | https://github.com/vibegameengine/mesh-2-hair | `agent-3d tools add mesh-2-hair` | 22 MB |

Trees such as sakura, ginkgo and pine need nothing more. `tools add` always takes the exact version that was looked at.

## 3. Comes by itself

Do not fetch these by hand; the pipelines do it once and keep them.

| What | From | When | Licence |
|---|---|---|---|
| textures | [Poly Haven](https://polyhaven.com/textures), 878 to choose from | `building`, for each name under `materials` | CC0 |
| ready-made models and skies | [Poly Haven](https://polyhaven.com) | `haven model <name>`, `haven sky <name>` | CC0 |
| everyday movements | [Mesh2Motion](https://github.com/Mesh2Motion/mesh2motion-app) | `animation <id>` | CC0 |
| recorded steps | [100STYLE](https://www.ianxmason.com/100style/) and [Carnegie Mellon](http://mocap.cs.cmu.edu) | only `animation steps` | CC BY 4.0, name them; free |

## 4. In your game, not in the engine

| For | In the game's folder |
|---|---|
| everything in `runtime/` | `npm i three@0.188.0` |
| `runtime/physics.js` | `npm i @dimforge/rapier3d-compat@0.21.0` |
| `runtime/play.js` | `npm i crashcat@0.0.6` |
| `runtime/paths.js` | `npm i @recast-navigation/core@0.44.0 @recast-navigation/generators@0.44.0` |

Copy the files you need from `runtime/`, and `runtime/LICENSE` with them. They are MIT: your game may be sold and its code stay closed.

## 5. Everything else

**[All repos in one place](repos.md):** more than 90 projects, which to install, which only to read, which to leave alone, and how heavy each is.
Never fetch anything over 1 GB, anything paid, or anything with a contract without the owner's clear yes.
