# Outside tools: what to use, what to skip, and why

Only want to know whether to install something? [All repos in one place](repos.md). This page tells what happened when we tried them.

Each tool was looked at on 25 December 2026. "Tried" means it was run on an RTX 4050 laptop; "read" means only its code, documents and licence were read. Sizes, versions and warnings are in `tools.json`; `agent-3d tools` prints them. **Take a tool only if your project needs it.**

| Tool | Verdict | Licence | How far it was tested |
|---|---|---|---|
| [ProcThreeTree](https://github.com/SamG-Coder/ProcThreeTree) | **In use:** [grass](../pipelines/grass/GUIDE.md), maple, camellia | MIT | tried |
| [Humanoit](https://github.com/azakhary/humanoit), anime head only | **In use:** `runtime/face.js` | MIT (this part) | tried |
| [FashionCraft](https://github.com/opopina/fashioncraft) | **Use for one large simple garment**, not a whole outfit | MIT, bodies CC0 | tried |
| [foil](https://github.com/codepawl/foil) | **Worth using for light maps**, a small gain | MIT | tried |
| [mesh-2-hair](https://github.com/vibegameengine/mesh-2-hair) | **For realistic projects:** `agent-3d hair <head.glb>` | MIT | tried |
| [RGBMocap](https://github.com/toyxyz/toyxyz_RGBMocap) | Link only. **About 20 GB: never fetch it without the owner's yes** | code MIT, each AI model has its own | read |
| [ml-Inbetweener](https://github.com/lopezmauro/ml-Inbetweener) | Link only. **Not for projects that earn money** | code GPL-3.0, weights CC BY-NC 4.0 | read |
| [NeDO for Blender](https://github.com/Ni-zav/nedo-blender) | For films: baked layered cloth. Too slow for live cloth | add-on GPL-3.0 | read |
| [Teya Conceptor](https://teyaconceptor.com/) | Skip: drawn by hand, OBJ without UVs, no scripts, no licence stated | not stated | read |
| [Motion-Matching](https://github.com/orangeduck/Motion-Matching) with 100STYLE and CMU recordings | **In use:** `runtime/steps.js` | MIT; CC BY 4.0; free | tried |
| [Kimodo](https://github.com/nv-tlabs/kimodo) | Link only. **About 20 GB and more than 16 GB of memory** | see `tools.json` | read |
| [DigiHuman](https://github.com/Danial-Kord/DigiHuman) | Skip: copies a webcam onto a Unity character | GPL-3.0 | read |
| [NeXus](https://insydium.ltd/products/nexus/) | Skip | paid, needs internet to run | read |

![Left: our body and clothes with the anime face. Right: outside tools only.](images/two-characters.webp)

Left: our ronin with Humanoit's face. Right: FashionCraft's body and clothes with the same face. For a hero our own outfit wins easily. For a villager in plain clothes the right one is a fair start.

## Use

**ProcThreeTree.** `createGrassTile({ preset: 'meadow', quality: 'mobile', size: 4, seed })`, drawn as instances: 36 x 36 m took about 1 ms at 1024 x 768 (1.0 M triangles, 2 draws); `balanced` took 2.6 ms.
- Do keep our own sakura, ginkgo and pine: about 7,000 triangles against 60,000 to 160,000.
- Don't use its `anime` shader preset if the colours matter: it repaints every plant green, yellow and navy.

**Humanoit's anime head.** `createAnimeRig()` in `src/portrait/anime.js` runs with no download. `update({ blinkLeft, blinkRight, smile, jawOpen })` moves the face. `src/portrait/anime-hair.js` adds `bun` or `crop`; its test file shows the set-up.
- Do reduce it before using more than one: about 56,000 triangles bald, 120,000 with hair.
- Don't use its bodies or realistic faces without the owner's decision. They need Epic's MetaHuman files, whose agreement brings a 5 % royalty above $1 million, indemnity, audits, and rights for Epic over published changes.

**FashionCraft.** `fashioncraft-cli mcp --headless` works without a window: `avatar_maker`, `garment_spec`, `screenshot`, `export_garment` (glb).
- Do make one garment per run, in the background: a gathered skirt took 108 s, a long open coat 214 s.
- Do check the seams it reports: both garments kept gaps of 10 to 27 mm.
- Don't layer garments simulated apart: the skirt came through the coat.
- It has no kimono sleeves. The export has no bones, so the garment must be bound to a skeleton afterwards.

**foil.** On all of house_01 (16,710 triangles, 1.8 s) it filled 70 % of the light map against our 61 %, with 768 islands against 1,380.
- Do measure all parts that share a map together. Measured apart, our map looked five times worse than it is.

## Only in special cases

![Left: our own anime hair. Right: what mesh-2-hair made of it](images/hair-tools.webp)

- **Not for anime hair, tried on 27 December 2026.** Fed with the hair of `runtime/hair.js` it lost the waves, the fringe and the colour (400 cards, 1.4 to 2 minutes). Use `hair.js` for drawn characters.
- **mesh-2-hair** turns hair that is already sculpted on a head into strands or cards. It doesn't invent hair. Its sample took 24 s; the strands were 1.5 million triangles, and 90 cards (3,552 triangles, 5.1 MB) looked thin. With 180 cards and a head from Tripo, Meshy or ZBrush it is the right tool for a realistic project.
- **ml-Inbetweener** learned from walking and running, not from swords, and its trained weights are for non-commercial use. A free project may use it; before it earns money every animation made with it has to go.
- **NeXus** runs inside Blender or Cinema 4D (GBP 140), not in a browser. Water for the web is a shader.

## Not decided: RGBMocap

It turns a video into movement on bones, on your own computer. Before a test:
- Film the move yourself. Movement copied from someone else's video isn't yours.
- Plan for roughly 20 GB. GEM-X alone asks for 12 GB free during set-up and 7 GB of models, on top of the base install.
- GEM-X (NVIDIA Open Model License) fits 6 GB of graphics memory on paper, but the authors call its motion quality relatively low.
- FlowHMR lets you use the movement in a game, but its weights are for non-commercial use.
- A film gives honest timing, not anime timing. Push the poses and holds afterwards: see [How to make things move](animation.md).

## Eleven more, looked at for making whole games

Looked at on 25 December 2026. "Tried" means run on the laptop with an RTX 4050 (6 GB).

| Tool | Verdict | Licence | How far |
|---|---|---|---|
| [Rapier](https://github.com/dimforge/rapier) | **In use:** `runtime/physics.js`, things that fall and are pushed | Apache-2.0 | tried |
| [Recast](https://github.com/recastnavigation/recastnavigation), through [recast-navigation-js](https://github.com/isaac-mason/recast-navigation-js) | **In use:** `runtime/paths.js`, finding the way | Zlib, MIT | tried |
| [Jolt](https://github.com/jrouwe/JoltPhysics) | Good and fast. Rapier was simpler to use and more exact with our first settings. Look again for cars, or soft bodies | MIT | tried |
| [godogen](https://github.com/htdt/godogen) | **Learned from:** give an agent tools and traps, no step-by-step orders. Its author wrote those first and threw them away. Its local generators want about 130 GB of disk | MIT | read |
| [Claude Code Game Studios](https://github.com/Donchitos/Claude-Code-Game-Studios) | **Learned from:** one page of plan, see it before calling it done, "not assessed" instead of a guess. 49 agents and 75 skills are too much for a small game, as its own test shows | MIT | read |
| [Material Maker](https://github.com/RodZill4/material-maker) | Fine for people. As a command it wrote no file in five tries and crashed; its list of faults has others with the same | MIT | tried, 1.8 for Windows |
| [Blockbench](https://github.com/JannisX11/blockbench) | Skip: blocky models drawn by hand, no command line found. Sculta does this for agents | GPL-3.0 | read |
| [TRELLIS](https://github.com/microsoft/TRELLIS) | Link only: a picture becomes a model. Wants 16 GB of graphics memory and Linux | MIT, some parts their own | read |
| [ComfyUI](https://github.com/Comfy-Org/ComfyUI) | Link only: runs picture, sound and 3D models. Useful with a strong card; the models are many GB, each with its own licence | GPL-3.0 | read |
| [ACE-Step 1.5](https://github.com/ACE-Music/ACE-Step-1.5) | Link only, **the best hope for free music:** says it runs with 6 GB or less. The weights take 4.7 GB of memory; the download was not measured | MIT | read |
| [Chatterbox](https://github.com/resemble-ai/chatterbox) | Skip for new work: given up by its makers in August 2026, and every recording carries a hidden mark. 3 to 4 GB | MIT | read |

## Lessons from a big open world

Pearl Abyss explained at G-CON 2026 how Crimson Desert was built ([Inven Global](https://www.invenglobal.com/articles/28837/if-you-can-see-it-in-the-distance-you-should-be-able-to-go-there-the-unspoken-narrative-of-crimson-desert), [Digital Today](https://www.digitaltoday.co.kr/en/view/128096/pearl-abyss-reveals-how-it-built-200-sq-km-open-world-for-crimson-desert)). What carries over to a browser game:

| Their way | Ours |
|---|---|
| Build a small area by hand, then spread its rules | One finished street first, then the village |
| Forests thinned for paths and clear views, not real density | Leave gaps: cheaper and easier to read |
| Landmarks read as a shape from 1 km and have detail at 10 m | Check each landmark small and black first |
| Shapes checked at dawn, noon and in fog, from 3 or 4 sides | Same pictures for every landmark |
| Judge from the eye height of the player, not from above | All preview pictures at 1.6 m |
| Far trees are pictures chosen by view angle | Have it: `runtime/forest.js` |
| Several steps of detail, streaming in the background | Have it for trees, houses have one far model |
| One wind moves plants, cloth, fog and dust | Have it: `runtime/wind.js` |
| Water simulated near the player, baked flow far away | **Missing:** a flow-map shader would do for a stream or waterfall |
| Height fog separates near from far | **Missing** in the runtime |

Don't copy their ray tracing, 20,000 streamed pieces or 500,000 trees: a weak laptop in a browser is another problem.
