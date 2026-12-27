# How to think with this engine

For the agent that builds a site or a game. Two minutes to read; it saves hours.

## The idea

The engine gives you what is hard and always the same: water, cups, broken pieces, light, camera, physics, painted textures. **Your time belongs to what only this work needs:** the idea, the composition, the ship nobody has seen, the words. If you catch yourself writing water, a studio, a camera path or a crack, stop: it is there.

1. Read only the comment at the head of a file. It is the whole manual of that file.
2. Use it plainly first, with its own settings. Look at the picture. Only then change one thing at a time.
3. Do not lay your own copy over ours (a second moon, a second wake, a second fog). Two halves fight each other. If ours is too weak, change its settings.
4. The first version is a sketch. Look, name what a visitor would dislike, repair the weakest, again: [craft/rounds.md](craft/rounds.md).
5. Steer through the functions, not through `uniforms`. One number moves everything together: `ocean.mood('night', part)` changes sky, water, foam, haze and light at once, so they always fit.

## What it can do, and what it cannot

This is no AI that turns a sentence or a photo into a model. It is a workshop: parts and machines made of numbers, which you put together.

| It has it, use it | You put it together from its parts | It cannot; do not promise it |
|---|---|---|
| sea, sky, floating ships, lighthouse beam (`ocean.js`) | a whole ship: `hull` + boxes + `rail` + `rope` + `still` | a model from a photo or a sentence |
| Japanese cups that break and are mended (`cup.js`); cold cans, fruit, ice (`can.js`); words as balloons and blocks (`letters.js`); an isometric town with riders, cars, people (`town.js`, `traffic.js`); a car with drift, bumps, tyre marks (`drive.js`); flowers that open, age and fall, bouquets (`flowers.js`); 70,000 grains that take any shape (`cloud.js`); endless painted mountains, a course, a rider (`layers.js`, `slope.js`); cut paper with edges and shadows (`paper.js`); bottles with liquid (`glass.js`); glowing jellyfish and coral (`reef.js`); a cup that really falls (`cup.drop`) | an island with a lighthouse: `island` + a tower turned with `cut.lathe` | realistic people and faces; single animals near the eye |
| hulls, rocks, islands, railings, ropes (`parts.js`) | machines, watches, lamps: `cut.js` | cars, planes, dragons with their movement; hands and long hair that move with a running figure |
| breaking, throwing, tying together (`shatter.js`, `play.js`, `solid.js`) | rooms, flats and furniture from a floor plan: `rooms.js`; shops, streets from recipes: `building` | clothes that fit every body: only near the example |
| studio light, camera by scrolling, film look (`studio.js`, `stage.js`, `look.js`) | your own painted textures: `paint.js`; painted landscapes in 2.5D: `layers.js` | walking and running as good as a big game |
| shoals of fish, flocks of birds, butterflies (`life.js`); smoke, spray, steam, dust, embers (`drift.js`); steps, hits, blasters, wind, rain as sound without files (`sound.js`) | trees, meadows, sword fighters from job files | music |

What is missing you build yourself with plain three.js. That is fine: the engine never stands in the way.

## A page with one thing in the middle

- `createStage` reads the page: one `<section data-shot="name">` for each picture, one shot of the same name with `eye`, `look`, `lens` and `side`. `side` is where the words stand; the object moves to the other half by itself.
- **Put the state of the object into the shots.** Every number you add is blended between two sections and handed to `update(dt, now, camera)`: `{ eye, look, side: 'left', apart: 0.8, lacquer: 0, gold: 0, turn: 1.2, ground: '#24304a' }`. Then words and picture can never disagree, and scrolling back works by itself.
- One shot, one thought. Vary them like a film: wide, close, wide, very close at the climax, wide and calm at the end. `lens` 24 to 30 for calm pictures of things, `via` for a way round.
- Things of other scenes: `stage.only(object, 'gallery')` draws them only there. A neighbour looking into the wrong picture is the most common ugly surprise.
- `createStudio` is the photographer: start with `soft`, and give the page a background with a tone between the cup and the light. `night` and `jewel` are nearly black; take them only for a dark page.
- On phones the words need plain ground: leave the lower 45 percent of the shot empty. A wide thing needs its own phone camera: `tall: { eye, look, lens }` in the shot.
- Metal shows what stands round it. A side that is black mirrors nothing: give the studio a glowing wall there, `more: [[[0, 1, 7], 9, 3, 2.5, 0xffffff]]`.
- A thing to choose and put together: `createChoices` (`configure.js`) gives real radio buttons, one state, the price, a link that carries the choice and a large picture to save. Let everything answer a choice at once: the thing, the colour of the page, a small movement.

## Games in painted 2.5D

- Play it with numbers before you paint: `robot` rides twelve courses in half a second and tells falls, turns, time. Then paint.
- One button is enough: press, hold, let go. On a phone `tap: true` in `createGame`.
- The hour of the day follows the way (`world.mood`): sunset at the start, night at the end. Four painted layers are enough for a whole game: the change of light hides that they repeat.
- Something must fly behind the hero (`createScarf`): it shows speed, direction and joy.
- What was collected must change the last picture: in the template `game`, every light that was collected shines in the last picture.

## Cut paper

- Three to five layers a figure, 4 to 6 cm apart; `lay(c, size)` before each shape gives the soft shadow between them.
- White edges make everything look like a toy. Bright flat colours, large eyes, few details.
- Words before a busy picture: a thick edge of their own (`-webkit-text-stroke` with `paint-order: stroke fill`), like a sticker.
- Lamps belong to the audience: when the view turns round the stage, turn the lights with it.
- Seat holders, boards, frames: one instanced mesh each; every actor is one mesh because its layers share one picture.

## Glass

- Clear glass shows only solid things behind it: a liquid must not be transparent itself.
- Something large and plain behind the bottle (a disc of light) is what makes glass look like glass.

## Dust, particles

- `createCloud` with shapes in the order of the story; `cloud.morph(now.dust)` follows the scrolling. Five to seven shapes are a story, twenty are a screensaver.
- Light adds up: a shape seen edge-on turns white. Show flat things (a galaxy, a disc) from above, or make their colours darker.
- A few dozen huge, very pale grains inside a shape are its glow; no post effect is needed.
- `fromObject(anything)` lets a product, a house or a letter appear out of dust.
- End with something small and human. The last picture is the one people tell others about.

## Flowers

- `createFlowers` for heads you place yourself, `createBouquet` for a bunch in paper. `open` 0 to 1 is a week, `fall` 0 to 1 is its end; both follow the scrolling.
- One flower that fills the screen needs `fine: 2`; in a bouquet 1 is enough.
- Light from behind (`studio.rim`, dusk) makes petals glow; light from the front alone makes paper.
- Odd numbers, one large kind, one small, one green. Fifteen stems are a rich bouquet; nine look fresh.
- Pictures for buttons can be taken by the engine itself at the start (`toDataURL`): no image files, always the true thing.

## Driving

- Let a robot play first: `steerTo` along `town.route`. If it reaches 20 doors in 150 s with traffic, people can play. Such a robot finds faults that no picture shows: a corner that holds the car for good, an order that can never be reached.
- Thin things must give way. A lamp post that holds a car is never fun.
- A slide keeps most of its speed, or nobody slides.
- Seen from above, houses hide the car: draw it a second time with `GreaterDepth` before the car itself, and it glows through walls.
- On a phone the finger shows where to go on the screen (`steerTo`), not left and right of the car.
- One number that sinks (the heat of a pizza) makes a game out of a drive.

## Words as things

- `createType('"Font"')` after `document.fonts.load`. Fat round fonts for balloons; any bold font for `block`.
- One scene, one colour: red foil before red paper looks expensive, seven colours at once look like a toy shop (use that once, on purpose).
- Foil shows only what it mirrors: `createStudio` with mood `jewel`, `sharp: 512`, and one large pale box behind the camera, or the front stays black.
- Give things a soft shadow on the paper behind them. Without it they float nowhere.
- Let people type their own word. Nobody leaves before having seen their name.

## Isometric worlds

- The look is only a lens: 8 to 12 degrees, from far away, 45 to 58 degrees from above. `createStage` does it; set `camera.near` and `far` to fit.
- A town seen from its corner is a diamond. Put words into the free corners of the screen, or let a flat panel in the colour of the sky sweep in behind them.
- Houses hide streets. Near pictures need a steeper view; ways shine through houses a little.
- Let the thing work instead of telling about it: a visitor who clicked a house understands the app. Keep some riders free (`traffic.spare`), or the first click has to wait.
- A promise must be seen: "close a street" closes the busiest one in view (`traffic.busiest`), otherwise nothing bends.
- To follow somebody, move the world and not the camera: `world.position = -rider`.

## Things in cans

- `createCan` (`can.js`): draw the label on a 2D canvas, all the way round, the name twice. Three to five strong flat colours and one large word; the same colours on the page.
- Cold sells: `can.wet(1)`. Turn the can slowly, or drops and metal look painted.
- One change moves everything: `can.label(a, b, k)` and the paper of the page follow the same wavy edge.
- What flies round (slices, ice, berries) stays on the side of the can, never before the words; let it leave when something louder happens.

## Rooms, flats, houses

- `createRooms` (`rooms.js`) takes a floor plan in metres: walls with openings, floors, furniture by name. Everything else follows from it: put each storey into its own group, and the house can be opened.
- Look from 50 to 55 degrees above with a long lens (`fov` 20 to 24): one sees into all rooms, and lines stay calm.
- `sunAt(latitude, day, hour)` is the true sun. Nothing sells a flat like the evening sun on the kitchen table.
- At night let glass and lamps glow and put one warm point light into every storey, always there, at strength 0 by day.
- Sizes on the page come from the plan, never typed by hand.

## A painted place in 2.5D

- `createLayers` (`layers.js`): flat pictures, one behind the other, in metres. Take it for landscapes, places, stories, books, and when a page must be light as a feather. For things one turns in the hand take 3D.
- Paint light, not colour: `tone(0.9)` is lit, `tone(0.1)` is shade, `tone(0.1, 1)` is a lit window. The mood gives the colours, so the same painting has morning and night.
- Eight to fourteen layers: sky, two ridges (`haze` 0.7 and 0.6), far wood, near wood, **the thing** (`haze` under 0.2), reeds, bank, and near trees left and right as a frame. Hide every lower edge behind a `bank` that reaches far below the picture.
- Walk: give each shot another place between the layers (`eye`), do not only slide them.
- Words: dark on day skies, light at night, and at night a soft dark veil behind the menu.

## A cup that breaks and is mended

- `cup.set({ apart, crack, lacquer, gold }, seconds)`: whole is `0 0 0 0`; the break `apart 0 to 1, crack 1`; joined `apart 0`; then lacquer to 1; then gold to 1, a little behind it.
- Gold needs movement to be gold: turn the cup slowly, or let a light pass by, while gold goes from 0 to 1. Come nearer in that moment.
- Another `seed` breaks another way. Try three and take the most beautiful break.

## A model nobody has yet

Measure, outline, detail, and look after each step: `agent-3d model my_lamp.js` shows it from every side and names faults. The whole way, with the right tool for every shape: [look/models.md](look/models.md).

## A loading page and motion

- `createCurtain` (`curtain.js`) at once, before anything heavy: `scene: 'horizon' | 'crack' | 'iris' | 'sheet'` or your own small drawing. Build everything inside `await curtain.step(weight, () => ...)`; the progress is then true. `await curtain.open({ during(k) { camera moves in } })` leads into the first picture and sets `window.ready`.
- `createTimeline` for things that follow each other, `track` for one value along keys, `cue(i, n, k)` for groups that arrive one after the other, `EASE` for the right curves (`timeline.js`).
- `createFilm({ camera, shots })` for opening shots and trailers: every shot has seconds, eye, look, lens. `agent-3d film <address> out.mp4` makes a real video of it, picture by picture, and a sheet of twelve moments. It films any other page too, with `scroll=0:0,3:0,12:1`.
- Numbers for motion, loading pages, films: [motion.md](look/motion.md).

## A small game

- `createGame` (`game.js`) is the shell: title over the living world, start, pause, end with counted numbers, again; `input.x, input.y, input.to, input.go` are the same for keys, mouse, finger and gamepad; `?auto=1` starts at once so that a camera can watch. You write `begin`, `update(dt, input, game)` and `idle`. Example: `runtime/game.js`.
- The world behind the title is the first promise: let it live in `idle`.
- Earned something: a movement, a light, a short word (`game.say`), all at once.
- Before you show it: `agent-3d judge <address>`, then `agent-3d monkey <address>`.

## A sea with ships

- `ocean.float(ship, { long, wide, deep })` gives heave, roll, lean in turns, bow wave and wake. The bow looks along +x. Do not move the ship yourself: give `gas` and `helm`.
- A ship in ten minutes: `hull({ long, wide })` gives the body and `at(0 to 1)` gives the deck, so house, mast and `rail` find their place. Then spend an hour on what makes it *this* ship. `createDrift({ kind: 'smoke' })` for the funnel, `'spray'` for the bow.
- `ocean.shore(x, z, radius)` for every rock: ships slide along, never stick. Buoys: `y = ocean.height(x, z)`.
- `ocean.mood('dusk')`, then every picture `ocean.mood('night', small part)`, or set it in steps along the voyage. Wind 7 to 10 is alive, 12 and more is dangerous weather.
- `ocean.lighthouse({ at })` gives beam, haze and light on the water. Build the tower round it.
- Camera low and near the water makes waves large; high and far makes them a pattern. Half of the picture is sky: let clouds and lamp fill it.
- `look.js` last and little: contrast 1.05, vignette 0.2, no more. A veil over everything is the first sign of too much.

## Speed, in one line each

Merge what does not move: `still(group, { keep: [moving things] })` from `merge.js` does it in one line, 200 parts become 5. Never change the number of lights (never hide a light, set its intensity to 0). `await warm(renderer, scene, camera)` from `warm.js` builds hidden things before the start; `createStage` does it by itself. Pixel ratio at most 1.75.
