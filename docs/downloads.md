# What to download, where, and how

For AI agents and people. **Begin with `node cli.mjs check`:** it says what is here, what is missing, and how to get it. Then take only the rows your task needs.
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
| grass, maple, bamboo, bushes | ProcThreeTree | https://github.com/SamG-Coder/ProcThreeTree | `node cli.mjs tools add procthreetree` | 8 MB |
| a new build of the open face | Humanoit, head only | https://github.com/azakhary/humanoit | `node cli.mjs tools add humanoit` | 5 MB |
| hair cards for a sculpted head | mesh-2-hair | https://github.com/vibegameengine/mesh-2-hair | `node cli.mjs tools add mesh-2-hair` | 22 MB |

Trees such as sakura, ginkgo and pine need nothing more. `tools add` always takes the exact version that was looked at.

## 3. Comes by itself

Do not fetch these by hand; the pipelines do it once and keep them.

| What | From | When | Licence |
|---|---|---|---|
| textures | [Poly Haven](https://polyhaven.com/textures), 878 to choose from | `building`, for each name under `materials` | CC0 |
| everyday movements | [Mesh2Motion](https://github.com/Mesh2Motion/mesh2motion-app) | `animation <id>` | CC0 |
| recorded steps | [100STYLE](https://www.ianxmason.com/100style/) and [Carnegie Mellon](http://mocap.cs.cmu.edu) | only `animation steps` | CC BY 4.0, name them; free |

## 4. In your game, not in the engine

| For | In the game's folder |
|---|---|
| everything in `runtime/` | `npm i three@0.188.0` |
| `runtime/physics.js` | `npm i @dimforge/rapier3d-compat@0.21.0` |
| `runtime/paths.js` | `npm i @recast-navigation/core@0.44.0 @recast-navigation/generators@0.44.0` |

Copy the files you need from `runtime/`. A game that is given to others with them must share its own source under the GPL.

## 5. Ready-made things worth knowing

Found by searching on 25 December 2026. **Only their pages and source were read, except where it says "run once".** Most are weeks old with few users. Read a tool before you start it, and ask the owner first.

| Need | Project | Licence | What it offers | Mind |
|---|---|---|---|---|
| sounds | [plinkfx](https://github.com/maximilianfeix/plinkfx) | MIT, sounds CC0 | 303 game sounds as code for the browser: sword clash, draw and hit, steps on ten grounds, wind, fire, doors | `npm i plinkfx` |
| sounds with settings | [foleykit](https://github.com/creatorops-studio/foleykit), [sfxwright](https://github.com/m4bwav/sfxwright) | MIT | steps, doors, swings from a line of settings | foleykit needs Rust on Windows, sfxwright Python |
| ageing | [WeatherKit](https://github.com/LucasQ520/WeatherKit) | GPL-3.0 | worn edges, cracks, algae, lost plaster on wood, stone and plaster, in Blender 4.5 or later | its guide says that export to a game is not included: the result must be baked |
| faults in a model | [agent-mesh-preflight](https://github.com/calverk/agent-mesh-preflight) | MIT | small gaps, open edges, surfaces that flicker; names the part; needs only Python. **Run once** on `house_01`: it works | its answer is far too long for an agent, tens of thousands of letters for a good house, mostly gaps of 1 to 12 mm nobody sees: shorten it first. A part that floats further away needs a list of pairs |
| faults, with pictures | [glb-qa-studio](https://github.com/Pedro-Benitah/glb-qa-studio), [agent-threejs-turntable](https://github.com/gitRasheed/agent-threejs-turntable) | MIT | floating parts, broken pictures, a sheet from all sides | |
| any model made fit for a game | [GLBForge](https://github.com/glbforge/glbforge) | MIT | far versions, small textures, a budget, a check of what changed | |
| buildings from a short text | [glb-buildings-skill](https://github.com/hec-ovi/glb-buildings-skill) | MIT | floors as JSON, for agents | modern houses and towers |
| old buildings, water, terrain | [blender-export-three.js skill](https://github.com/RNT56/agent-skill-blender-export-three.js) | MIT | farmhouse, teahouse, castle, textures, water, 40 traps | made for Blender 5.3 on a Mac |
| building parts | [Quaternius Medieval Village](https://quaternius.com/packs/medievalvillagemegakit.html) | CC0 | over 300 walls, roofs, doors, stairs as glTF | European; 153 MB for the free set |

## 6. Not without the owner's clear yes

| What | Why |
|---|---|
| [RGBMocap](https://github.com/toyxyz/toyxyz_RGBMocap), [Kimodo](https://github.com/nv-tlabs/kimodo) | about 20 GB each; some models not for sale |
| [ComfyUI](https://github.com/Comfy-Org/ComfyUI) with models, [TRELLIS](https://github.com/microsoft/TRELLIS), [ACE-Step 1.5](https://github.com/ACE-Music/ACE-Step-1.5) | 3 GB and far more; TRELLIS wants 16 GB of graphics memory |
| [ml-Inbetweener](https://github.com/lopezmauro/ml-Inbetweener) | not for projects that earn money |
| [NeXus](https://insydium.ltd/products/nexus/) | paid |

`node cli.mjs tools` prints the warnings in full. Why each was taken or left: [outside tools](outside-tools.md).
