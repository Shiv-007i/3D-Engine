# How an agent makes a 3D game with this engine

For the AI agent that builds. You can plan and write code already; this page holds only what cost us time to find out.
**(ours)** marks experience from this repo, everything else has its source.

## Order of work

1. **One page before code:** what the player does, how it should feel, how it looks, the first minute, what is left for later. Not more. One project built the same game with 1 and with 30 planning documents: the 30 took 58 minutes, and two blind reviewers and a player put that game last ([Claude Code Game Studios](https://github.com/Donchitos/Claude-Code-Game-Studios), README).
2. **A grey game first:** boxes and capsules, real speeds, real distances. If running and hitting is no fun in grey, models will not save it.
3. **One finished corner** with final models, light and sound: one house, one character, one enemy. It decides the style and shows what a picture costs. Then the rest.
4. **Then many,** from the same parts and the same few materials.
5. **Play and look after every step.** A change that a player can see is done when you have seen it, not when the tests pass.

## Which tool for what

| Need | Use | Not |
|---|---|---|
| walk, slide along walls, stairs | `examples/demo/physics.js`: no library, exact, 0.02 ms a person | a physics engine |
| things that fall, roll, are pushed or struck, hundreds of them | `runtime/physics.js` (Rapier) | our own code |
| the same on a website or in a small game; throwing, breaking, rag dolls | `runtime/play.js` (crashcat, thirty times lighter) | Rapier, if 1.7 MB matter |
| enemies and villagers who find their way | `runtime/paths.js` (Recast) | "walk straight at the player" |
| a person who walks as fast as he moves | `runtime/motion.js`: give it the speed | a walking clip at a fixed rate |
| a building, a tree, grass, a person | the pipelines: see [README](../README.md) | shapes written by hand in Three.js |
| seeing with one's own eyes: first person | `runtime/walk.js` | a physics engine for the player |
| steps, hits, shots, wind, rain | `runtime/sound.js`: no files | hunting for free sounds first |
| a floor with many rooms | `runtime/sight.js`: only rooms in sight are drawn | drawing the whole school |
| a fight, a boss, an effect, a sound | [the craft book](craft/README.md), one page of it | guessing numbers |

`viewer/crowd.html` is the shortest example of the last three runtime parts together: six samurai walk round a shrine and knock barrels over. Copy its pattern:

```js
const { boxes } = shrine.asset.extras.solid;                       // every building brings its collision boxes along
const paths = await createPaths({ boxes, edge: 16 }), group = paths.group();
const physics = await createPhysics({ boxes });
const enemy = group.add({ x: 4, z: 9 }, { speed: 2.2 }), body = physics.person();
// every frame:
enemy.go(hero.position); group.update(dt);
motion.speed = Math.hypot(enemy.velocity.x, enemy.velocity.z); motion.position.copy(enemy.position); motion.update(dt, time);
body.move(enemy.position); physics.update(dt);
```

In a project that has `agent-3d` they are there already. In a copied template, install what you use: `npm i @dimforge/rapier3d-compat` or `npm i @recast-navigation/core @recast-navigation/generators`.

## Physics: what we measured

The demo's world, 985 boxes and 1,786 pieces of trunk, 8 people walking at random for 24,000 steps **(ours)**:

| | Time for one person and step | Deepest inside something | Size, packed |
|---|---|---|---|
| ours | 0.018 ms | 0 | none |
| Rapier 0.21 | 0.006 ms | 1.0 cm | 1.7 MB |
| Jolt 1.1.2 | 0.004 ms | 14.6 cm, in 61 steps | 0.9 MB |

Jolt may do better with other settings; these were our first. 100 falling crates cost Rapier 0.12 ms a step and Jolt 0.45, and Rapier gave the same result twice.
Recast needed 0.3 s to understand this world and 0.16 ms a picture for 30 walkers, who never touched a wall or each other.

- **Fixed steps.** Physics runs at 60 steps a second and is drawn between two of them. With the time of the picture as the step, a slow computer throws things about.
- **The hero is not a physical thing.** He pushes, nothing pushes him. A hero with weight and friction slides, hops and hangs on edges.
- **Collision boxes, not the model.** 985 boxes are nothing, 500,000 triangles are not.
- **Leave 1.9 m of height** for a person of 1.84 m with a hat, and 0.8 m of width.
- A way that ends at a wall is not a way: Recast returns the way to the *nearest* point it can reach. `paths.way` answers null then.

## Traps that give no error

- **Colour:** colour textures need `colorSpace = SRGBColorSpace`, or everything looks washed out. GLTFLoader does it, your own textures do not have it.
- **Copies of people:** use `clone` from SkeletonUtils. `model.clone()` keeps the bones of the first one.
- **Shadow** reaches 5 m round the light unless you widen its camera, and must move with the player.
- **Lamps** fade with the square of the distance. Numbers from old examples are nearly black.
- **Light twice:** our buildings bring baked light. Add one sun with shadow, no ambient light **(ours)**.
- **A hidden tab stands still:** no pictures are drawn, so tests in a hidden window see nothing. Compute the moment you want in one go (`?at=6`) and draw once **(ours)**.
- **Pictures by a robot:** wait for a sign from the page, not for some seconds. Otherwise an empty picture is called "ok" one day **(ours)**.
- **Sound** starts only after the first key or click.
- **Folders:** a missing model is often answered with a web page. "Unexpected token <" means a wrong path, not a broken model **(ours)**.

Half of these come from [godogen](https://github.com/htdt/godogen) (MIT), whose guides for Three.js, Babylon, Godot and Bevy are worth reading if you use one of those.

## What makes it look good (ours)

More on each: [light](look/light.md), [surfaces](look/surfaces.md), [pixel art and ink](look/pixel-and-2d.md), [game feel](craft/game-feel.md).

1. **Light before detail.** One low sun, soft baked light, coloured shadow. A plain house in good light beats a rich one in flat light.
2. **Outline before texture.** Look at it small and black. If one cannot tell what it is, no texture helps.
3. **Few materials, few colours, one accent.** Red only where the eye should go.
4. **Nothing quite straight or quite clean.** What looks like a toy is too even.
5. **Everything moves a little,** in the same wind.
6. **Copy speeds together with poses.** The same animation looked dead at 4 m/s and alive at 5.6.
7. Compare with a reference picture at the same angle, side by side. From memory one always finds it fine.

## Working habits that paid (ours)

- **Measure, then look. Always both.** A figure can pass every number with its shoulder plates at the elbows, and a cloak that looks torn may only be painted so **(ours)**.
- **Fix three faults at once,** then make one new picture. After two failed rounds change the way, not the numbers.
- **Look for a finished tool first** and give it one honest hour. Half of what we planned to build existed.
- **Say "not tested".** "Fits any body" is a guess until somebody tried another body.
- **Every number to tune in one place,** with a fixed random seed, so that a fault can be played again.
- **Show the owner early.** Their eye finds in seconds what tests do not.
- Write down what failed, not only what works: [the story so far](history.md).
