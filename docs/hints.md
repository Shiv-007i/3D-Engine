# How to think with this engine

For the agent that builds a site or a game. Two minutes to read; it saves hours.

## The idea

The engine gives you what is hard and always the same: water, cups, broken pieces, light, camera, physics, painted textures. **Your time belongs to what only this work needs:** the idea, the composition, the ship nobody has seen, the words. If you catch yourself writing water, a studio, a camera path or a crack, stop: it is there.

1. Read only the comment at the head of a file. It is the whole manual of that file.
2. Use it plainly first, with its own settings. Look at the picture. Only then change one thing at a time.
3. Do not lay your own copy over ours (a second moon, a second wake, a second fog). Two halves fight each other. If ours is too weak, change its settings.
4. Steer through the functions, not through `uniforms`. One number moves everything together: `ocean.mood('night', part)` changes sky, water, foam, haze and light at once, so they always fit.

## A page with one thing in the middle

- `createStage` reads the page: one `<section data-shot="name">` for each picture, one shot of the same name with `eye`, `look`, `lens` and `side`. `side` is where the words stand; the object moves to the other half by itself.
- **Put the state of the object into the shots.** Every number you add is blended between two sections and handed to `update(dt, now)`: `{ eye, look, side: 'left', apart: 0.8, lacquer: 0, gold: 0, turn: 1.2, back: '#24304a' }`. Then words and picture can never disagree, and scrolling back works by itself.
- One shot, one thought. Vary them like a film: wide, close, wide, very close at the climax, wide and calm at the end. `lens` 24 to 30 for calm pictures of things, `via` for a way round.
- Things of other scenes: `stage.only(object, 'gallery')` draws them only there. A neighbour looking into the wrong picture is the most common ugly surprise.
- `createStudio` is the photographer: start with `soft`, and give the page a background with a tone between the cup and the light. `night` and `jewel` are nearly black; take them only for a dark page.
- On phones the words need plain ground: leave the lower 45 percent of the shot empty.

## A cup that breaks and is mended

- `cup.set({ apart, crack, lacquer, gold }, seconds)`: whole is `0 0 0 0`; the break `apart 0 to 1, crack 1`; joined `apart 0`; then lacquer to 1; then gold to 1, a little behind it.
- Gold needs movement to be gold: turn the cup slowly, or let a light pass by, while gold goes from 0 to 1. Come nearer in that moment.
- Another `seed` breaks another way. Try three and take the most beautiful break.

## A sea with ships

- `ocean.float(ship, { long, wide, deep })` gives heave, roll, lean in turns, bow wave and wake. The bow looks along +x. Do not move the ship yourself: give `gas` and `helm`.
- `ocean.shore(x, z, radius)` for every rock: ships slide along, never stick. Buoys: `y = ocean.height(x, z)`.
- `ocean.mood('dusk')`, then every picture `ocean.mood('night', small part)`, or set it in steps along the voyage. Wind 7 to 10 is alive, 12 and more is dangerous weather.
- `ocean.lighthouse({ at })` gives beam, haze and light on the water. Build the tower round it.
- Camera low and near the water makes waves large; high and far makes them a pattern. Half of the picture is sky: let clouds and lamp fill it.
- `look.js` last and little: contrast 1.05, vignette 0.2, no more. A veil over everything is the first sign of too much.

## Speed, in one line each

Merge what does not move. Never change the number of lights (never hide a light, set its intensity to 0). `await warm(renderer, scene, camera)` from `warm.js` builds hidden things before the start; `createStage` does it by itself. Pixel ratio at most 1.75.
