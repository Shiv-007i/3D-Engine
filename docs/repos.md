# All repos in one place

Every outside project we looked at: **install it, only sometimes, or not, and how heavy it is.** For AI agents and people. 25 December 2026.

**Short answer: a clone of this engine and `npm ci --ignore-scripts` is enough for almost everything.** Take one more thing only when your task is in the table.

**How to read it**
- **MB** is what really came down when we fetched the repo without its history, packed; on the disk it is more. *npm* is the unpacked package. "0" is less than 0.05 MB. AI models come on top and are named.
- **Tried** means run here. **Read** means only its pages or source were read: nobody here has run it. Read a stranger's code before you run it, and ask the owner of the project first.
- Pin the version you looked at. Write its licence into your project.

## 1. Comes with the engine: nothing to do

| Project | For | MB (npm) | Licence |
|---|---|---|---|
| [three.js](https://github.com/mrdoob/three.js) 0.188 | everything drawn in the browser. **Never clone it: 375 MB** | 19 | MIT |
| [glTF-Transform](https://github.com/donmccurdy/glTF-Transform) | packing models | 0.4 | MIT |
| [meshoptimizer](https://github.com/zeux/meshoptimizer) | smaller models | 0.4 | MIT |
| [Sculta](https://github.com/wrong-nebula/sculta) | building shapes from text | 3.4 | GPL-3.0 |
| [three-mesh-bvh](https://github.com/gkjohnson/three-mesh-bvh) | quick search in models: `faults` | 2.7 | MIT |
| [Rapier](https://github.com/dimforge/rapier) | things that fall: `runtime/physics.js` | 15 | Apache-2.0 |
| [crashcat](https://github.com/isaac-mason/crashcat) | throwing and breaking on websites: `runtime/play.js` | 4.8, a page gets 0.06 | MIT |
| [Box3D](https://github.com/erincatto/box3d) | thousands of falling things: `runtime/solid.js`. It has no version for browsers; we compiled one from its source | 6, a page gets 0.23 | MIT |
| [recast-navigation-js](https://github.com/isaac-mason/recast-navigation-js) | finding the way: `runtime/paths.js` | under 0.1, its parts more | MIT |

## 2. Install when you need it

| You need | Project | How | MB | Licence | State |
|---|---|---|---|---|---|
| grass, maple, bamboo | [ProcThreeTree](https://github.com/SamG-Coder/ProcThreeTree) | `agent-3d tools add procthreetree` | 8 (all of it: 112) | MIT | tried, in use. Looked at again on 27 December: 2.30.0 gives our maple and camellia the same triangles and sizes, so the older pinned version stays. Its [Studio](https://samg-coder.github.io/ProcThreeTree/) shows all 2,277 plants, good for choosing one |
| a new open anime face | [Humanoit](https://github.com/azakhary/humanoit), head only | `agent-3d tools add humanoit` | 5 (20) | MIT for this part. **Its bodies bring Epic's contract** | tried, in use |
| hair cards on a sculpted head | [mesh-2-hair](https://github.com/vibegameengine/mesh-2-hair) | `agent-3d tools add mesh-2-hair` | 22 | MIT | tried |
| one simple garment with real folds | [FashionCraft](https://github.com/opopina/fashioncraft) | `agent-3d tools add fashioncraft` | 52, program 65 more | MIT | tried |
| a building that collapses, for a film or as an animated model | [Physika](https://github.com/voyager-so/physika) 0.3.0 | in a folder of its own: `uv venv phys`, `uv pip install --python phys/Scripts/python.exe --only-binary :all: physika` | 51 with Python parts | MIT or Apache-2.0, its Blender part GPL-3.0 | tried: a concrete wall of 70 pieces struck by a weight, 0.8 s, saved as an animated GLB of 0.34 MB (`physika export wall.vsim --gltf wall.glb`). Worked out beforehand, never live. Young project: pin the version |
| UV for a model that has none | [foil](https://github.com/codepawl/foil) | `agent-3d tools add foil` | 4 | MIT | tried |
| darkness in corners, live | [n8ao](https://github.com/N8python/n8ao) 2.1.2 | `npm i n8ao --legacy-peer-deps` (it imports `postprocessing`, which refuses three 0.188; the test took the `Pass` of `three/addons` in its place) | 1 | CC0 | tried in a classroom, 1600 x 900: a small gain in the picture. RTX 4050: 0.6 ms more in half size, 1.8 in full. **Intel UHD: 12 and 22 ms more: only for strong cards, bake the light for the others** |
| a floor plan drawn by hand or scanned with an iPhone | [OpenPlan3D](https://github.com/laanlabs/openPlan3D) | nothing: [app.openplan3d.com](https://app.openplan3d.com/), then Export, JSON | 0 (34) | MIT | read. Its walls, doors and windows are given in centimetres along the wall, nearly what `createRooms` wants; it reads Apple RoomPlan scans |
| designs from Figma, or a design a person wants to move about by hand | [OpenPencil](https://github.com/open-pencil/open-pencil) 0.19 | `npm i -g @open-pencil/cli`, or its [web page](https://cloud.openpencil.dev/demo) | 0.7, with its parts 197 packages | MIT | tried: reads and writes .fig, draws, exports PNG and code. **Not as a judge of web pages:** it lost the dark ground of our test page and so missed the unreadable words on it; the check of words inside `agent-3d judge` names them (`judge` wants a page with 3D). In scripts close its input: `< /dev/null`, or it waits for ever |
| several players over the internet | [Colyseus](https://github.com/colyseus/colyseus) 0.18 | `npm i colyseus`, in the game's own server | 0.3, its parts more | MIT | read; much used. Needs a server that is always on. Only when the game is fun alone |
| many screen effects at once | [postprocessing](https://github.com/pmndrs/postprocessing) | `npm i postprocessing` | 2.8 | Zlib | **does not go with three 0.188:** 6.39.6 wants less than 0.188. Use `runtime/look.js`, or the passes in `three/addons` |
| a smoother wheel | [Lenis](https://github.com/darkroomengineering/lenis) | `npm i lenis` | 0.6 | MIT | read; much used. `stage.js` works without it |
| timelines for text and pages | [GSAP](https://github.com/greensock/GSAP) | `npm i gsap` | 6 | its own, free also for paid work. **Not for tools that let people build animations by clicking**; Webflow may end or change it | read |
| sharp text inside the 3D scene | [troika-three-text](https://github.com/protectwise/troika) | `npm i troika-three-text` | 0.9 | MIT | read; much used |
| a real place, scanned as a splat | [Spark](https://github.com/sparkjsdev/spark) | `npm i @sparkjsdev/spark` | 17 | MIT | read |
| **a real 2D game** | [Phaser](https://github.com/phaserjs/phaser) 4 | `npm i phaser` | 122 (the game gets 0.4) | MIT | tried with our sprites and light |
| 3D inside a React project | [React Three Fiber](https://github.com/pmndrs/react-three-fiber), [drei](https://github.com/pmndrs/drei) | `npm i @react-three/fiber @react-three/drei` | 2.4 and 1.8 | MIT | read; much used. Not needed without React |
| 303 game sounds | [plinkfx](https://github.com/maximilianfeix/plinkfx) | `npm i plinkfx` | 0.5 | MIT, sounds CC0 | read |

## 3. Open it, learn from it, do not install it

### Whole websites and scrolling

| Project | What to learn | MB | Licence |
|---|---|---|---|
| [folio-2025](https://github.com/brunosimon/folio-2025) | a prize-winning site as a game: order of the game loop, packing | 289 | MIT |
| [3d-world-building](https://github.com/haseeb090/3d-world-building) | **the best small find:** 6 stars, whole scroll sites made in code, 37 examples | 44 | MIT |
| [threejs-hero-starter](https://github.com/vladosskins178/threejs-hero-starter) | poster first, less for phones, no build step | 0.7 | MIT |
| [codrops-cinematic-scroll-animations](https://github.com/JosephASG/codrops-cinematic-scroll-animations) | camera and big letters by scrolling | 2.6 | MIT in its text |
| [codrops-depth-gallery](https://github.com/houmahani/codrops-depth-gallery) | a gallery in depth whose background follows the mood | 29 | MIT |
| [diorama](https://github.com/MasterKurosava/diorama) | 100 small effects in plain HTML | 10 | MIT |
| [scroll-3d-cinematic-stack](https://github.com/omarkhandji-commits/scroll-3d-cinematic-stack), [brief2motion](https://github.com/qualixar/brief2motion) | a brief turned into scenes | 0.1 and 15 | MIT |
| [liquid-cursor-reveal](https://github.com/philipnisevich/liquid-cursor-reveal), [webgl-fluid-cursor](https://github.com/qureshi-shahroz/webgl-fluid-cursor) | fluid round the pointer | 0.2 and 2.7 | MIT |
| [avoid-ai-design](https://github.com/funboy322/avoid-ai-design) | signs of machine-made design, with a checking script | 4 | MIT |
| [MotionSites skills](https://github.com/Motionsites-AI/claude-skill), only `walk-in` | a website one walks into: seven finished ones with their whole recipe. Copy `skills/walk-in` into `~/.claude/skills`. The other two overlap with `new site`, and one adds an advertisement to its answer | 27 | MIT, but the designs and films of its Web Builder are not |
| [ux-motion-teardown](https://github.com/JuHaoLi/ux-motion-teardown) | how to describe another site's movement | 0.1 | MIT |

### Looks: anime, pixels, light, water

| Project | What to learn | MB | Licence |
|---|---|---|---|
| [three-anime-style](https://github.com/xymeow/three-anime-style) | anime shading, hand-drawn lines, painted scenery | 11 | MIT |
| [cel-toon-3d](https://github.com/Jasbenben/cel-toon-3d) | ink lines, movement on twos | 3 | MIT |
| [shader-anime](https://github.com/ChetasLua/shader-anime) | a drawing brought to life in one shader | 0.2 | MIT |
| [dotta-experiments](https://github.com/aimrdy/dotta-experiments), [pixel-worlds](https://github.com/aimrdy/pixel-worlds) | crisp pixel art from 3D, in WebGPU | 1.7 and 0.8 | MIT |
| [texel-splatting](https://github.com/dylanebert/texel-splatting) | pixels that hold still while the camera turns | 1.4 | MIT |
| [three-look](https://github.com/zhaoyilun/three-look) | one call for shadows, glow, grading | 0 | MIT |
| [three-realtime-rt](https://github.com/GoldwinXS/three-realtime-rt) | real reflected light in the browser | 8 | MIT |
| [cortao.js](https://github.com/nilo-technologies/cortao.js), [gtao-kit](https://github.com/vibegameengine/gtao-kit) | new ways to darken corners | 0.7 and 0 | MIT |
| [noctil](https://github.com/lupodevelop/noctil) | thousands of lamps | 2.4 | Apache-2.0 |
| [three-lightmap-baker](https://github.com/Ibrahim-3d/three-lightmap-baker) | baked, bounced light worked out in the browser. Wants Three.js 0.185 | 40 | MIT |
| [fabric-shading](https://github.com/elx3020/fabric-shading) | woven and knitted cloth in WebGPU, the finest we saw; early work | 0.9 | MIT |
| [mesh](https://github.com/drawcall-ai/mesh) | joining a still scene and baking its light | 30 | MIT |
| [tsl-hex-tiling](https://github.com/crapthings/tsl-hex-tiling) | ground that does not repeat | 14 | MIT |
| [threejs-water-free](https://github.com/baditaflorin/threejs-water-free) | an ocean, and things that float | 0.1 | MIT |
| [map-of-middle-earth](https://github.com/earthwalker17/map-of-middle-earth), [IslandAS](https://github.com/ywsfAS/IslandAS), [NovelaShaders](https://github.com/NetherMite-Dev/NovelaShaders) | small landscapes. Method only: the first uses a protected world | 9, 19, 2.3 | MIT |
| [spell-vfx-pack](https://github.com/iamtechartist/spell-vfx-pack), [webgpu-vfx-playground](https://github.com/harnessgrid/webgpu-vfx-playground) | 18 magic effects | 3.5 and 0.2 | MIT |

### 2D and sprites

| Project | What to learn | MB | Licence |
|---|---|---|---|
| [SpriteKiln](https://github.com/LucasJRamos/spritekiln) | sprites from a text file, no 3D model needed; checks its own result. Needs Python 3.10 | 18 | code MIT, its show pictures all rights reserved |
| [pixel-pipeline](https://github.com/sparkskevin96-cell/pixel-pipeline) | a model turned into sprites, gives itself bones | 1.6 | **none named: look only** |
| [hd2d-world-builder](https://github.com/Return7-T/hd2d-world-builder) | **flat figures in a 3D world,** as an agent's skill: plan, walkable grey model, checks of the camera, Godot project. In Chinese | 3 | MIT |
| [xprite-lighter](https://github.com/rhinoc/xprite-lighter) | light for sprites that somebody drew: `npm i @xprite/lighter` | npm 0.1 | MIT |
| [RPGAtlas](https://github.com/DriftwoodGaming/RPGAtlas) | a maker for role-playing games | 38 | GPL-3.0 |
| [aseprite-colorcard](https://github.com/zalix816/aseprite-colorcard) | colour ramps for pixel art | 0.1 | MIT |

`agent-3d sprites` makes sheets from our own characters.

### Games, and skills for agents

| Project | What to learn | MB | Licence |
|---|---|---|---|
| [juice](https://github.com/ch3aly-jpg/juice) | game feel in 400 lines | 6 | MIT |
| [playable-game-skills](https://github.com/22nsuk/playable-game-skills), [gltf-gamedev-kit](https://github.com/pierrejochem/gltf-gamedev-kit) | how an agent tests its own game | 0.6 and 1.7 | MIT |
| [zero-asset-3d-game](https://github.com/qianyiai/zero-asset-3d-game), [ashmaw-realm](https://github.com/shxwat/ashmaw-realm) | games under 1 MB with nothing loaded | 0 and 0.7 | MIT |
| [net-forge](https://github.com/netnetdev/net-forge) | games for several players, made to be used by agents; bots test them | 20 | MIT |
| [fpp-tpp-shooter-starter](https://github.com/mshaheerz/fpp-tpp-shooter-starter) | **a whole shooter with bots that take cover,** peek and warn each other, recoil, rooms for ten players. Read `src/ai/`. Three 0.169 | 89 | code MIT; **not its models:** Mixamo, others, one map of unknown origin |
| [operation-ironhold](https://github.com/StarKnightt/operation-ironhold) | a shooter in one file, all of it made in code. Its best idea: never more than two enemies shoot at once | 1 | MIT |
| [Yuka](https://github.com/Mugen87/yuka) | sight, memory and states for enemies. npm version from 2022 | npm 1 | MIT |
| [spider-simulator](https://github.com/marginsystems/spider-simulator) | a whole good-looking browser game made with agents, less for phones | 63 | MIT |
| [godogen](https://github.com/htdt/godogen) | give an agent tools and traps, not orders | 0.1 | MIT |
| [Claude Code Game Studios](https://github.com/Donchitos/Claude-Code-Game-Studios) | one page of plan; far too large for a small game | 2.3 | MIT |
| [threejs-skills](https://github.com/CloudAI-X/threejs-skills) by CloudAI-X | **the one to trust for new Three.js names:** checked against 0.188 | 0.1 | MIT |
| [threejs-skills](https://github.com/cesartevisual/threejs-skills) by cesartevisual, [webgl-animation-skills](https://github.com/iart-ai/webgl-animation-skills), [Skill-Package](https://github.com/FreekHeijting/Three.js-Claude-Skill-Package), [claudedesignskills](https://github.com/freshtechbro/claudedesignskills), [motion3d-skills](https://github.com/maomyu/motion3d-skills), [web-shaders-agent-kit](https://github.com/owenob1/web-shaders-agent-kit) | long collections. Every installed skill costs tokens in every talk: take one, or none | 3.3, 9, 0.5, 3.4, 0.6, 0 | MIT |

### Making and checking models

| Project | What to learn | MB | Licence |
|---|---|---|---|
| [WeatherKit](https://github.com/LucasQ520/WeatherKit) | worn edges, cracks, algae in Blender 4.5 or later; the result must be baked | 13 | GPL-3.0 |
| [GLBForge](https://github.com/glbforge/glbforge) | any model made fit for a game | npm 0.1 | MIT |
| [glb-buildings-skill](https://github.com/hec-ovi/glb-buildings-skill) | modern houses and towers from a short text | 31 | MIT |
| [blender-export-three.js skill](https://github.com/RNT56/agent-skill-blender-export-three.js) | 40 traps between Blender and the browser | 220 | MIT |
| [glb-qa-studio](https://github.com/Pedro-Benitah/glb-qa-studio), [agent-threejs-turntable](https://github.com/gitRasheed/agent-threejs-turntable) | pictures of a model from all sides | 0.1 each | MIT |
| [foleykit](https://github.com/creatorops-studio/foleykit), [sfxwright](https://github.com/m4bwav/sfxwright) | sounds from settings; need Rust, Python | 0.3 and 1.5 | MIT |
| [Motion-Matching](https://github.com/orangeduck/Motion-Matching) | steps from recordings; the method is already in `runtime/steps.js` | 58 | MIT |
| [NeDO for Blender](https://github.com/Ni-zav/nedo-blender) | baked cloth for films | 5 | GPL-3.0 |
| [Jolt for the browser](https://github.com/jrouwe/JoltPhysics.js) | physics; look again for cars | npm 47 | MIT |
| [MakeHuman](https://github.com/makehumancommunity/makehuman) | where our human body comes from. The program itself has rested since August 2024; **we use its successor MPFB: its body has the same 19,158 points, compared one by one** | 73 | program AGPL, bodies CC0 |
| [Moonfang](https://github.com/ZeebStripe/moonfang), [Subcraft](https://github.com/Aalzard/subcraft) | programs for painting on 3D by hand | 2 and 502 | MIT, Apache-2.0 |

### Six physics engines, measured here

RTX 4050 laptop, Node 24, one thread, 25 December 2026. Middle and slow step in ms: 400 boxes falling into a pile, 250 broken pieces; how far the top of a tower of 14 boxes wandered in ten seconds; what a page has to load, packed.

| | Pile | Pieces | Tower | Load |
|---|---|---|---|---|
| **Box3D 0.1, our build** | **0.8 / 1.0** | **0.6 / 1.3** | 5 cm | 0.23 MB |
| Rapier 0.21, SIMD | 1.4 / 3.6 | 0.8 / 3.3 | 5 cm | 1.7 MB |
| Rapier 0.21, without | 0.2 / 5.9 | 2.1 / 4.2 | 5 cm | 1.7 MB |
| Jolt 1.1.2 | 2.3 / 7.1 | 2.0 / 5.9 | 3 cm | 0.96 MB |
| **crashcat 0.0.6** | 3.3 / 10.2 | 4.1 / 9.1 | 3 cm | **0.06 MB** |
| cannon-es 0.20 | 10.8 / 19.4 | not tried | fell over | 0.04 MB |

One run each: good for choosing, not for a ranking.

## 4. Stop: ask the owner first

| Project | Real weight | Why |
|---|---|---|
| [RGBMocap](https://github.com/toyxyz/toyxyz_RGBMocap) | code 106 MB, **with models about 20 GB** | some models not for sale |
| [Kimodo](https://github.com/nv-tlabs/kimodo) | code 48 MB, **with models about 20 GB** | wants over 16 GB of graphics memory |
| [TRELLIS](https://github.com/microsoft/TRELLIS) | code 36 MB, models many GB | 16 GB of graphics memory, Linux |
| [MapAnything](https://github.com/facebookresearch/map-anything) | code 7 MB, model 4.9 GB | a real room from photos, in metres. About 7 GB of graphics memory; the older V1 about 5. Only its "apache" models may earn money. How to use it: [real places](real-places.md) |
| [UniRig](https://github.com/VAST-AI-Research/UniRig) | code 22 MB, models 5.8 GB | gives bones to any figure. 8 GB of graphics memory; its successor [SkinTokens](https://github.com/VAST-AI-Research/SkinTokens) wants 14 |
| [Hunyuan3D 2.1](https://github.com/Tencent-Hunyuan/Hunyuan3D-2.1) | code 152 MB, models 14.9 GB | a model from a picture. 10 to 29 GB of graphics memory; **its results may not be used or shown in the EU, the United Kingdom and South Korea** |
| [Craft Anything](https://github.com/storytold/craft-anything) 0.7 | program 74 MB | studies a game, app or site and builds a first own version. Early; lets an agent run commands. First `agent-3d watch`: [learning from a game](craft/study-a-game.md) |
| [Reverse API Engineer](https://github.com/kalil0321/reverse-api-engineer) | code 52 MB | reads what data a site loads, not how a game plays. Its recordings can hold your logins |
| [ComfyUI](https://github.com/Comfy-Org/ComfyUI) | code 13 MB, **each model 2 GB and more** | every model has its own licence |
| [ACE-Step 1.5](https://github.com/ACE-Music/ACE-Step-1.5) | code 8 MB, models about 5 GB | the best hope for free music |
| [scroll-world](https://github.com/oso95/scroll-world) | 0 | 12,000 stars, but its pictures and films come from **paid** services |
| [Chatterbox](https://github.com/resemble-ai/chatterbox) | code 1.4 MB, models 3 to 4 GB | given up by its makers |

## 5. Do not take

| Project | Why |
|---|---|
| [HoyoToon](https://github.com/Hoyotoon/HoyoToon) | made for files taken out of other people's games |
| [ml-Inbetweener](https://github.com/lopezmauro/ml-Inbetweener) (27 MB) | its trained part may not be used for projects that earn money |
| [motion-web](https://github.com/feitangyuan/motion-web), [papercraft-scrollytelling](https://github.com/Raymondbuilt/papercraft-scrollytelling), [three-gtvbao](https://github.com/norio/three-gtvbao), [awwwards-skill](https://github.com/Z4YT0N/awwwards-skill) | no clear licence: you may read it, not use it |
| [mint-threejs-skills](https://github.com/mintdotgg/mint-threejs-skills) | leads to paid credits |
| [eidoverse-video](https://github.com/SkyeShark/eidoverse-video) (over 150 MB) | AGPL: a website that uses it must be opened; made for films |
| [agent-mesh-preflight](https://github.com/calverk/agent-mesh-preflight) | tried: found 3 of 10 faults, ours finds 10: `cli.mjs faults` |
| [shooter-asset-library](https://github.com/Touhid-HZ/shooter-asset-library) (268 MB) | tried: the blaster came grey, its colour picture is not in the repo. Take the same models from [Kenney](https://kenney.nl/assets/blaster-kit) himself |
| [speedball](https://github.com/cl0nazepamm/speedball), [three-lightmap-baker](https://github.com/Ibrahim-3d/three-lightmap-baker) as a part | light that bounces, live or baked in the browser: neither goes with three 0.188 yet, and speedball does not work with our `WebGLRenderer`. Bake in Blender |
| [astra-3d-studio](https://github.com/0xCodez/astra-3d-studio) (49 MB) | no licence named, so none of its code is here. Its best ideas are, in our own words and code: clay, mesh and stamp in `agent-3d model`, the fresh eye in [rounds](craft/rounds.md), cause and release in [sound](craft/sound.md) |
| [uberdesigner](https://uberdesigner.ai/library) | templates to look at. Free ones want an account, the others a plan |
| [Pascal Editor](https://github.com/pascalorg/editor) (218 MB) | a large building program for architects with React and WebGPU, for three 0.187. OpenPlan3D is enough for a level |
| [Material Maker](https://github.com/RodZill4/material-maker) (80 MB) | tried: fine for people, crashed as a command |
| [Blockbench](https://github.com/JannisX11/blockbench) | drawn by hand, no command line |
| [AtomicsPhysicsEngine](https://github.com/ncmmusicproductionz-del/AtomicsPhysicsEngine) (86 MB) | a finished Windows game in C++, not a part for others. New account; asks you to click past the warning of Windows. Its source looked clean, its program was not started |
| [Bloodshot](https://github.com/anomalyco/bloodshot) (36 MB) | films written in a language of its own, never live in a browser. Ready programs only for Mac and Linux, Windows is experimental; days old, version 0.1. `agent-3d film` makes our films |
| [Granularity](https://github.com/msa206/Granularity) (28 MB) | sand for films; needs an NVIDIA card and Windows. Its source looked clean, its program was not started |
| [cannon-es](https://github.com/pmndrs/cannon-es) | tried: slowest of five, a tower of 14 boxes fell over by itself; no change since January 2024 |
| [DigiHuman](https://github.com/Danial-Kord/DigiHuman) (125 MB) | a webcam on a Unity figure |
| [NeXus](https://insydium.ltd/products/nexus/), [Teya Conceptor](https://teyaconceptor.com/) | paid; no licence stated |

**Be careful with skills and MCP servers from strangers:** some were made only to run harmful code on the computer of whoever installs them. Read every file first, install nothing that asks for passwords or keys, and never paste "instructions for your agent" from a page.

## Free models, textures and movement

| What | From | Licence |
|---|---|---|
| toy blasters, foam darts, targets | [Kenney, Blaster Kit](https://kenney.nl/assets/blaster-kit) | CC0 |
| textures | [Poly Haven](https://polyhaven.com), fetched by the building pipeline by name | CC0 |
| 522 models, 1,087 skies | the same: `agent-3d haven find desk`, then `haven model` or `haven sky` | CC0 |
| 300 walls, roofs, doors | [Quaternius, Medieval Village](https://quaternius.com/packs/medievalvillagemegakit.html), 153 MB | CC0 |
| everyday movement | [Mesh2Motion](https://github.com/Mesh2Motion/mesh2motion-app) (47 MB; the pipeline takes only what it needs) | its clips CC0 |
| letters | [Fontsource](https://fontsource.org): one file for each weight, only the letters you use | mostly SIL OFL |

Why some were taken or left, with test results: [outside tools](outside-tools.md). Programs such as Blender, and what to install for each pipeline: [downloads](downloads.md).
