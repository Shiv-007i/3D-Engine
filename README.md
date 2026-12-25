# 3D engine

**Free, open tools that let an AI agent make 3D websites, games and films: you say what you want, the agent writes a short text file, one command makes it.**

![The playable proof](docs/proof/demo.webp)

The aim: anyone can make their own 3D models, characters and movement, without paying for a service and with as few AI tokens as possible.
It works with Claude Code, or any agent that can write a file and run a command. You can also write the files yourself.

## A 3D website in five minutes

```
git clone https://github.com/Shiv-007i/3D-Engine.git
cd 3D-Engine
npm ci --ignore-scripts
node cli.mjs new site my_shop      # copies a finished, good-looking page into my_shop/
cd my_shop
npm install
npm run dev                        # opens at http://localhost:5173
```

Then change the words, put **your own 3D model** (any `.glb` file) into `public/`, and write its name into one line. `my_shop/README.md` tells the rest. You may sell what you make.
Only [Node.js](https://nodejs.org/) 22.12 or newer and a browser are needed.

![A tea bowl, broken into twelve pieces and mended with gold as you scroll; laptop and phone](docs/proof/bowl.webp)

**Want to see what is possible?** `node cli.mjs site watch`: a mechanical watch that really runs and shows your time. While you scroll it comes apart into 193 pieces, shows its tick in slow motion, shows the triangles it is drawn with, and closes again. Every part is cut by code, all of it weighs 0.28 MB: [cut.js](runtime/cut.js), [watch.js](sites/watch/watch.js).

![A watch that takes itself apart: seven scenes](docs/proof/watch.webp)

**Physics and painted pixels:** `node cli.mjs site play` opens a stall where you may throw, lift and break everything: crates, barrels, pots, melons and three puppets with real joints. The small pixel pictures on them are painted by the engine, with light and worn edges in them, as on game characters. 0.33 MB, and 144 pictures a second on our laptop with 215 pieces in the air.

![A stall where everything can be broken](docs/proof/play.webp)

**The page clients ask for most, a product configurator:** `node cli.mjs site keys`. A keyboard of 68 keys, true to size. Type on your own keyboard and this one types along, look at its seven layers, choose keycaps, case and switches, save a picture, send the link. The choices, the price, the link and the picture come from [`configure.js`](runtime/configure.js).

![Tact 68: typed on, taken apart, in walnut and at night, on the phone](docs/proof/keys.webp)

**A ski game in painted 2.5D:** `node cli.mjs site lift`. "Last Lift": one button, one mountain, from sunset to the northern lights; every lantern you bring lights a window in the village. Paintings that never end ([`layers.js`](runtime/layers.js), `endless`), a course, a rider and a scarf ([`slope.js`](runtime/slope.js)).

![Last Lift: title, four hours of one run, on a phone](docs/proof/lift.webp)

**Dust that takes shapes:** `node cli.mjs site dust`. 72,000 grains are a star, a supernova, a galaxy, a planet, a tree and two people looking up, while people scroll; one draw call, about 1 ms a picture. [`cloud.js`](runtime/cloud.js) also turns any model you have built into dust (`fromObject`).

![Dust: star, supernova, galaxy, planet, tree, two people, seats under a dome](docs/proof/dust.webp)

**Flowers that live:** `node cli.mjs site flowers`. A peony opens, ages and lets its petals fall while people scroll; then they tie their own bouquet from nine kinds, with paper and ribbon. Every petal hangs on its own hinge, one kind is one draw call: [`flowers.js`](runtime/flowers.js).

![Tuesday: a bouquet, day one, day four, day nine, a bouquet to tie](docs/proof/flowers.webp)

**A driving game:** `node cli.mjs site warm`. "Still Warm": pizzas through the evening town before they go cold, with drifting, traffic, tyre marks, a shift of two and a half minutes. The same town as below, one more file: [`drive.js`](runtime/drive.js), a car that grips, slides and bumps without a physics library.

![Still Warm: title, three moments of a shift, on a phone](docs/proof/warm.webp)

**3D letters, foil balloons:** `node cli.mjs site balloon`. Type any word and it inflates in front of you; push the letters, burst one. [`letters.js`](runtime/letters.js) makes balloons and cut-out blocks from any font the page has loaded, in any script, emoji too.

![Huff: words of foil, flat and full](docs/proof/balloon.webp)

**Apps, maps, delivery, in isometric 2.5D:** `node cli.mjs site courier`. A small town that works: click a house and the nearest rider sets off, close the busiest street and the ways bend. Streets, houses and shortest ways: [`town.js`](runtime/town.js); riders, cars, people and orders: [`traffic.js`](runtime/traffic.js). Good for city and tower-defence games too.

![Kerbo: a town by day, near, in the evening, at night](docs/proof/courier.webp)

**Drinks, food, cosmetics:** `node cli.mjs site soda`. A cold can whose flavour changes while you scroll: label and page along one and the same wavy edge. Printed aluminium, drops of dew that hang and run, slices of fruit, ice, a six-pack to fill: [`can.js`](runtime/can.js). You draw the label on an ordinary 2D canvas.

![Pomp: three flavours, the opening, a six-pack](docs/proof/soda.webp)

**Real estate:** `node cli.mjs site house`. A house with three furnished flats, built from [three floor plans](sites/house/plan.js). Lift the floors off, look into every room, move the hour and see where the true sun falls, in June or in December; at night the lamps go on. The sizes in the table are counted from the plan. Walls, windows, twenty kinds of furniture and the sun: [`rooms.js`](runtime/rooms.js).

![Hill Street 9: roof flat, middle flat by day and by night, December, phone](docs/proof/house.webp)

**2.5D, for places, hotels, travel, books:** `node cli.mjs site cabin`. Fourteen flat paintings stand in real space, the camera walks between them, and scrolling moves the sun from the morning mist to the northern lights. The paintings hold light instead of colours, so one painting has every hour of the day. 19 draw calls, 6,000 triangles, no picture file: [`layers.js`](runtime/layers.js).

![Tarn: one day at a cabin, painted by code](docs/proof/cabin.webp)

**A whole small game:** `node cli.mjs site shoal`. Five hundred fish follow your hand out of the deep, up to the moon. Loading page, title, pause, end, keys, mouse, touch and gamepad come from the engine; the game itself is [a hundred lines](sites/shoal/main.js). `node cli.mjs new game my_game` copies it for you.

![Shoal: out of the dark, past the hunter, into the moonlight](docs/proof/shoal.webp)

**Films, too:** `node cli.mjs film <address> trailer.mp4 fps=60 blur=8` turns any page, game or scene into a real video, picture by picture, with motion blur as from a camera. This one, sixteen seconds, is [one file of code](films/kintsugi/main.js):

![Twelve moments of a film about a tea bowl](docs/proof/film.webp)

The bowl has no model file and no photograph: it is drawn by [a hundred lines of code](runtime/cup.js), which know four forms, six glazes and the steps of kintsugi. **With an AI agent,** say: *"Read SKILL.md in this folder, then make me a website for ..."*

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

### Websites with 3D

1. **An ordinary page** with real text, which people can read, search and use without any 3D.
2. **A fixed 3D picture behind it.** Scrolling moves the camera from one resting place to the next; colours and light change with it. [Code](runtime/stage.js)
3. **A photo studio** of soft lights that needs no download. [Code](runtime/studio.js)
4. **Test:** `visit` scrolls through the page like a strict visitor, on a laptop, on a slow phone, without motion and without 3D, and names what is wrong.

`node cli.mjs new site my_shop` copies the bowl from above; `new site my_hero wanderer` copies the page with the samurai: 1.9 MB with two figures. Both stand on their own. [How a page is built](docs/web/page.md)

![The example site: six pictures, one figure, laptop and phone](docs/proof/site.webp)

### The same world in another style

One line changes the whole picture: film, pixel art, brush strokes, or ink on paper. Try `?look=pixel`, `?look=paint` or `?look=ink` behind the demo's address. [Code](runtime/look.js), [how it is done](docs/look/pixel-and-2d.md)

![The shrine as pixel art](docs/proof/pixel.webp)

![The shrine as a painting](docs/proof/paint.webp)

### Sprite sheets for 2D games

The 3D character walks, runs or strikes, and is drawn as small pictures from eight sides, with a second sheet for light: `node cli.mjs sprites crimson_ronin walk,slant palette=dusk`. [Guide](pipelines/sprites/GUIDE.md)

![Above: a run from the side. Below: a walk from five of eight sides, a cut, a run, and the sheet for light](docs/proof/sprites.webp)

### Cloth seen from near

Threads, woven patterns, stitched seams, laced armour and lacquer are drawn by the shader in true centimetres. No picture is loaded, and it stays sharp at ten centimetres. [Code](runtime/fabric.js), [surfaces and UV](docs/look/surfaces.md)

![Scarf, robe, laced shoulder plates, belt and cloak](docs/proof/cloth.webp)

### In the game

[`runtime/`](runtime) holds what a Three.js game loads: moving cloth, one wind for everything, forests, grass, anime shading, sword light and petals.

- **Finding the way:** [`paths.js`](runtime/paths.js) lets enemies and villagers walk round houses and each other. It reads the collision boxes that every building brings along. 30 walkers cost 0.16 ms a picture.
- **Loose things in a big game:** [`physics.js`](runtime/physics.js) makes barrels and crates fall, roll and fly when struck (Rapier).
- **Throwing and breaking, light enough for a website:** [`play.js`](runtime/play.js) (crashcat, 0.06 MB). Pick up, throw, tie together, let float, break.
- **Thousands of hard things at once:** [`solid.js`](runtime/solid.js), our own browser build of Box3D: the quickest of six engines we measured, 0.23 MB
- **A living sea,** with sky, foam, floating ships and the beam of a lighthouse, in four moods: [`ocean.js`](runtime/ocean.js)

![Dusk, night and storm](docs/proof/sea.webp)

- **Japanese cups that break and are mended with gold,** step by step as the craft does it: [`cup.js`](runtime/cup.js)

![Four forms, six glazes; whole, cracked, broken, lacquer, gold](docs/proof/cups.webp)

- **Living things in great numbers:** shoals, flocks, butterflies that keep together and part: [`life.js`](runtime/life.js)
- **Hulls of any size, rocks, islands, railings, ropes:** [`parts.js`](runtime/parts.js); hundreds of parts become a few draw calls with [`merge.js`](runtime/merge.js)

![A trawler, a dinghy and a freighter from the same few numbers](docs/proof/parts.webp)

- **Smoke, spray, steam, dust, embers** that tear like real ones: [`drift.js`](runtime/drift.js)
- **Loading pages that are a scene:** [`curtain.js`](runtime/curtain.js). **Motion, shots, films:** [`timeline.js`](runtime/timeline.js). **The shell of a game:** [`game.js`](runtime/game.js). **No freezes:** [`warm.js`](runtime/warm.js)

![Loading pages: a horizon, a crack that fills with gold, a ring, folded paper](docs/proof/curtains.webp)

- **Breaking any solid thing into pieces that fit:** [`shatter.js`](runtime/shatter.js)
- **Painting pixel textures by themselves:** [`paint.js`](runtime/paint.js), in nine materials. [How painters think](docs/look/surfaces.md#painted-pixels-on-3d)

![Six samurai find their way round a shrine and knock barrels over](docs/proof/crowd.webp)

**Eyes for agents.** An agent cannot see what it writes. Three commands show it: `model lamp.js` (a model from every side, with its faults), `judge <address>` (all moments of a site or game on one sheet, with the true cost of a picture, every freeze, and every text that cannot be read against the 3D picture behind it), `monkey <address>` (an impatient child plays it: all keys, pause, window sizes, swipes).

![A lantern written in code, seen from every side](docs/proof/model.webp)

**Making a whole game?** [How an agent makes a 3D game with this engine](docs/making-games.md): the order of work, which tool for what, the traps, and what we learned.

## Try it

```
git clone https://github.com/Shiv-007i/3D-Engine.git
cd 3D-Engine
npm ci --ignore-scripts
node cli.mjs demo      # http://localhost:5200: a short film at a shrine; press any key and play yourself
node cli.mjs site      # http://localhost:5201: the example website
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

**Every outside repo in one place, which to install, which not, and how heavy: [All repos](docs/repos.md).** Programs: [what to download](docs/downloads.md).

`node cli.mjs tools` lists every outside tool we looked at, with size, licence and warnings. Nothing is fetched by itself.
**Take one only if your project needs it.** RGBMocap (about 20 GB), ml-Inbetweener (not for projects that earn money) and NeXus (paid) are links only: ask the owner of the project first.

## Read more

- **[Handbook](docs/handbook.md): what are you making? One line, one page.** Websites, light, colour, UV, cloth, pixel art, game feel, prices.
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

Free for everyone, also for work that earns money.

| What | Licence | In plain words |
|---|---|---|
| **what goes into your game or website:** [`runtime/`](runtime/LICENSE) and the example sites [`sites/bowl/`](sites/bowl/LICENSE), [`sites/watch/`](sites/watch/LICENSE), [`sites/keys/`](sites/keys/LICENSE), [`sites/cabin/`](sites/cabin/LICENSE), [`sites/house/`](sites/house/LICENSE), [`sites/soda/`](sites/soda/LICENSE), [`sites/courier/`](sites/courier/LICENSE), [`sites/balloon/`](sites/balloon/LICENSE), [`sites/warm/`](sites/warm/LICENSE), [`sites/flowers/`](sites/flowers/LICENSE), [`sites/dust/`](sites/dust/LICENSE), [`sites/lift/`](sites/lift/LICENSE), [`sites/play/`](sites/play/LICENSE), [`sites/shoal/`](sites/shoal/LICENSE), [`sites/wanderer/`](sites/wanderer/LICENSE) | MIT | sell it, keep your code closed; only leave the licence text with the files |
| **the tools that make things:** everything else | [GNU GPL, version 3 or later](LICENSE) | use it freely; if you give a changed version to others, give them its source too |
| **models you make** with the pipelines | yours | |

- The finished examples in `3d/out`, the two samurai of the example site among them, belong to the engine and are there to learn from. Put your own thing in their place before you sell a page. The tea bowl and the watch are code and MIT, so they may stay.
- Parts by other people keep their own licences: [docs/licences.md](docs/licences.md).
