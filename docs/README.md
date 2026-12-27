# Handbook

New here? [Getting started](getting-started.md). Looking for a part by name? [Runtime reference](runtime.md).

For AI agents and people. **Find your line, open that one page, close it again.** No page is longer than a few minutes; none needs another one first.

## What are you making?

| You want | Read | Start with |
|---|---|---|
| **a website with 3D** that a client pays for | [The idea and the taste](web/idea.md), then [the page](web/page.md) | `agent-3d new site my_shop` |
| **something in the spirit of a game you like** | [Learning from a game you like](craft/study-a-game.md) | `agent-3d watch <address>` |
| **a real place as a game: a school, an office, a flat** | [Real places](real-places.md) | `agent-3d haven find school` |
| **a product configurator** (what clients ask for most) | the head of [`configure.js`](../runtime/configure.js) | the example in its first lines |
| **anything cut from paper: theatre, board games, posters with depth** | the head of [`paper.js`](../runtime/paper.js) | draw on a canvas, it is cut out, gets a white edge, thickness and shadows |
| **a pop-up book: pages turn, cards stand up and fold away** | the head of [`popup.js`](../runtime/popup.js) | the cards are cuts of `paper.js` |
| **bottles, glasses, liquids** | the head of [`glass.js`](../runtime/glass.js) | with `createStudio`, mood `jewel`, `sharp: 512` |
| **the deep sea that glows: jellyfish, coral** | the head of [`reef.js`](../runtime/reef.js) | dark water only |
| **the page itself: index.html and style.css from a short text** | the head of [`shared/page.mjs`](../shared/page.mjs) | `agent-3d page my_site` |
| **2.5D: a painted place one walks into**, all hours of the day | the head of [`layers.js`](../runtime/layers.js) | the example in its first lines |
| **a house, a flat, a hotel room to look into** | the head of [`rooms.js`](../runtime/rooms.js) | the example in its first lines |
| **a side-scrolling game in painted 2.5D: ride, run, ski, fly** | the heads of [`slope.js`](../runtime/slope.js) and [`layers.js`](../runtime/layers.js) (`endless`, `cut`) | the example in its first lines |
| **particles that become things: science, music, technology, the invisible** | the head of [`cloud.js`](../runtime/cloud.js) | the example in its first lines |
| **flowers, bouquets, petals, anything that blooms** | the head of [`flowers.js`](../runtime/flowers.js) | the example in its first lines |
| **a driving game, delivery, chase, racing in streets** | the heads of [`drive.js`](../runtime/drive.js), [`town.js`](../runtime/town.js), [`traffic.js`](../runtime/traffic.js) | the example in its first lines |
| **words as 3D things: balloons, blocks, titles** | the head of [`letters.js`](../runtime/letters.js) | the example in its first lines |
| **an app, a map, delivery, a town seen from above (isometric)** | the heads of [`town.js`](../runtime/town.js) and [`traffic.js`](../runtime/traffic.js) | the example in its first lines |
| **a drink, food or cosmetics in a can** | the head of [`can.js`](../runtime/can.js) | the example in its first lines |
| to know if a website is good enough to hand over | [Numbers and checklist](web/numbers.md) | `agent-3d visit <address>` |
| prices, what juries count, what to hand over | [Selling](web/selling.md) | |
| **things to throw and break**, on a page or in a small game | [Physics on a page](web/page.md#physics-on-a-page) | `agent-3d site playground` |
| **pixel textures painted on 3D things** | [Painted pixels on 3D](look/surfaces.md#painted-pixels-on-3d) | `runtime/paint.js` |
| **how to think with this engine** (first of all) | [hints.md](hints.md) | - |
| **it runs, but it is not good yet** | [Better round by round](craft/rounds.md) | `agent-3d judge <address>` |
| **no freezes** | the head of [`warm.js`](../runtime/warm.js) | `runtime/warm.js` |
| **see all moments on one sheet** | - | `agent-3d judge <address>` |
| **hulls, rocks, islands, railings, ropes; smoke and spray** | the heads of [`parts.js`](../runtime/parts.js) and [`drift.js`](../runtime/drift.js) | `runtime/parts.js` |
| **hundreds of parts, but few draw calls** | the head of [`merge.js`](../runtime/merge.js) | `runtime/merge.js` |
| what this engine can and cannot do | [the table](hints.md#what-it-can-do-and-what-it-cannot) | - |
| **a 3D model written in code** | [Building 3D models from code](look/models.md) | `agent-3d model <file.js>` |
| **a loading page, motion, a film or trailer** | [Motion graphics](look/motion.md) | `agent-3d film <address> out.mp4` |
| **fish, birds, butterflies in great numbers** | the head of [`life.js`](../runtime/life.js) | `runtime/life.js` |
| **sea, ships, a lighthouse** | the head of [`ocean.js`](../runtime/ocean.js), then [a ship built from parts](../examples/sea/main.js) | `agent-3d demo sea` |
| **cups, bowls, glaze, gold in the cracks** | the head of [`cup.js`](../runtime/cup.js) | `runtime/cup.js` |
| **a small game with everything round it** | the head of [`game.js`](../runtime/game.js) | `agent-3d new game my_game` |
| to know if a game or page breaks when people play with it | - | `agent-3d monkey <address>` |
| **a 3D game** | [Making games](making-games.md) | `agent-3d demo` |
| **a game or film in pixel art, painted, or drawn with ink** | [Pixel art, ink, paint and 2D](look/pixel-and-2d.md) | `demo`, then `?look=pixel`, `paint` or `ink` |
| **sprite sheets for a 2D game** | [the same page](look/pixel-and-2d.md#sprite-sheets) | `agent-3d sprites crimson_ronin walk,slant` |
| it looks flat, washed out, plastic, or it flickers | [Light, shadow and colour](look/light.md) | the table at its top |
| cloth, armour, metal, skin, UV pictures | [Surfaces and UV](look/surfaces.md) | `runtime/fabric.js` |
| hits, jumps and buttons that feel good | [Game feel](craft/game-feel.md) | |
| a sword fight, a boss, an effect, a big world, sound | [The craft book](craft/README.md) | |
| a building, tree, person, meadow, movement | the guide of that pipeline, see [SKILL.md](../SKILL.md) | |
| **a tool or repo from outside: install it or not, how heavy** | [All repos in one place](repos.md) | |

## Three rules for everything

1. **Look at pictures, not at code.** `agent-3d photo <address>` shows a page as a visitor sees it, laptop or `phone`. List all faults, repair them together, look again.
2. **One idea, few colours, few things, each done to the end.** Every weak result we made had too much in it, not too little.
3. **Measure before you repair speed.** Guess and you will repair the wrong thing.

## How far to trust it

Written in December 2026 from about 180 public pages: measured award sites, makers' reports, forum threads, papers and repositories. AI agents read and summed them up; surprising claims were checked at the source, and what is marked **(ours)** was tried in this engine.
Many pages on this subject are advertisements. A number from a seller is marked as such. Reddit, Codrops and Medium refused automatic visits and X was seen only through search, so what is said there is missing here.
