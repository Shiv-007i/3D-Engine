# How to make things move

For whoever animates next, whatever the game is. The animation pipeline of this repo makes *people*. A car, a jet, a dragon
or a door needs other tools, but the same way of working. Read this before the first key.

## The lesson this page comes from

The first clips of this pipeline passed every technical check: no sliding feet, no blade through the body, clean loops.
The player called them "janky" and "very boring", and liked older, hand-written moves much better. Measured, the difference was plain:

| | Liked | Called boring |
|---|---|---|
| Blade at its fastest | 45 to 54 m/s | about 20 m/s |
| First cut lands after | 0.21 s | 0.33 s |
| Player can act again after | 0.34 s | 0.5 s |
| Step into the cut | 0.9 m | 0.36 m |
| Walking | worked out from the real speed, every picture | one loop, over and over |
| At the hit | slash mark, stopped time, shake, a black picture | nothing |

(Blade speeds of the liked moves are averages between two keys, so their true peaks are higher still.)

**Correct is not the same as good.** A check finds what is broken. Only watching it move, in the game, with a hand on the keys, shows whether it is alive.

## Step 1: ask what moves it

This decides the tool. Choosing wrongly here cannot be repaired later with better keys.

| What moves it | Examples | Make it with |
|---|---|---|
| **A will of its own**: muscles, intention | people, animals, monsters | key poses or clips, with springs on top |
| **Forces**: it has weight and is pushed | cars, jets, boats, balls, debris | physics or springs from speed and steering. **No clips** |
| **A mechanism**: it can only go one way | doors, gears, landing gear, a gun's bolt | one number from 0 to 1 with a good curve |
| **What hangs on something else** | capes, hair, antennas, ropes, tails | simulation, or a spring for each piece |
| **A designer's wish** | menus, coins, cameras | curves and springs |

Most things are two of these. A rider is a will on top of a force. A tank's hull is a force, its turret a mechanism.

## Step 2: research, in this order

1. **Ask the person** which game, film or video moves the way they want, and what exactly they like in it. One link is worth more than ten articles. Ask what they do *not* like, too.
2. **Look at what the project already has.** If the player likes something in it, measure that first: speeds, seconds, distances. It is the best reference there is.
3. **Search for how it is made, not for how great it is.** Good words: `breakdown`, `GDC`, `frame data`, `animator`, `second order dynamics`, `weight transfer`, `suspension`, and the name of the trade (kenjutsu, drifting, basic fighter manoeuvres).
4. **Look at the real thing.** What starts first? What arrives last? What stays still? Real numbers are the starting point, and are then exaggerated.
5. **Write down numbers**, not adjectives. "Snappy" cannot be built. "Lands after 0.2 s, 3 pictures long, swings past by 10 degrees" can.
6. **Say what you did not find.** What this page says about Genshin comes from an outside breakdown; the one text by HoYoverse's own animators that we found is about another game, and is summed up in [Anime movement](craft/anime-motion.md). Never present a guess as the studio's method.

Learn the technique; never copy another game's clips, models or signature moves.

## Step 3: rules that hold for everything

1. **Slow in, sudden through, settle.** Wind up, a strike of two to four pictures, one picture too far, then back. Even speed from start to end is the surest way to make something dull.
2. **Things do not start or stop together.** The heavy part leads, the light part follows and arrives late.
3. **First the body gathers, then it lets go.** In a strong blow body and legs turn first and have nearly stopped when the weapon flies. The centre of mass moves smoothly even when the weapon does not.
4. **The pose must read as a black shape.** If you cannot tell the move from its outline, change the pose, not the detail.
5. **The player comes first.** Something must be visible within a tenth of a second of the key. Give control back before the move has ended; let the rest play only if no key is pressed. Enemies are the opposite: long wind-ups, so that one can react.
6. **What it does must fit how fast it goes.** Feet, wheels and wings follow the real speed. A loop at the wrong speed slides.
7. **A hit is more than a movement.** Stop time for 60 to 120 ms, throw sparks, shake the camera (squared, so small hits hardly shake), flash for one or two pictures, and play a sound. Without these even a perfect cut looks as if it missed. Offer a setting without shake and flashes.
8. **Nothing alive or running is ever quite still.** Breath, weight from foot to foot, an engine's tremble. But small.
9. **Never repeat exactly.** Vary time, size or side a little, or use two or three versions.

## Step 4: by subject

Numbers are starting points for a first try, not truth. Measure and adjust.

### People (this pipeline)
- Strikes: lands within 0.32 s, half-speed part no longer than 0.13 s, blade over 35 m/s, control back within 0.5 s, half a metre or more into it. `pipelines/animations/feel.mjs` checks exactly this and says what to change.
- Walking and running: best worked out from speed (stride, hip height, lean into curves and into braking). A loop is the cheap version.
- Hands: closed round what they hold. An open, stiff hand spoils a good move.
- Never: every joint moving at once; feet nailed down during a lunge; mocap put in unchanged beside anime poses.

### Cars
- No clips. Body, wheels and camera follow from speed, steering and braking.
- Wheels turn by distance divided by radius; front wheels steer; each wheel goes up and down with the ground on its own spring.
- The body leans **out** of a curve, dips its nose when braking and sits back when it pulls away. Real cars roll about 3 to 7 degrees for each g; arcade games show more, but clamp it. Predictable beats much.
- Speed is mostly camera: wider view, further back, a slight tremble near top speed, things rushing past close by.
- Weight is mostly delay: the body arrives after the wheels, springs once, and is calm.
- Never: a car turning round its middle like a toy (it turns about its rear axle); wheels that slide without smoke, sound or a mark; a body glued to the wheels.

### Fighter jets
- No clips for flying. It **banks first and then turns**: roll, then pull the nose round. Nose and flight path are not the same; let the path lag behind.
- Move the control surfaces from the stick: ailerons or tailplanes for roll, tailplanes for pitch, rudder for yaw. Exaggerate them, or nobody sees them.
- Mechanisms are curves from 0 to 1: landing gear, canopy, air brake, nozzle. Doors open before the wheels come out.
- Feel: the camera lags and rolls less than the jet; vapour on the wings in hard turns; a longer flame and a kick when the afterburner lights; everything trembles close to the ground.
- Never: flat turns without bank; stopping in the air; the camera bolted to the tail.

### Animals and monsters
- First the gait: which foot after which, and how it changes from walk to trot to gallop. Feet are placed on the ground by the code, the spine follows them.
- Size is time: something twice as long moves about 1.4 times as slowly. A giant with quick steps looks like a toy.
- Tail, ears and wings are springs, not keys.

### Machines, doors, menus
- One number from 0 to 1, a curve with a small overshoot, a stop with a sound. Heavy things start slowly and stop hard; light things do the opposite.
- In menus stay under 0.25 s, and never make anyone wait for an animation.

## Step 5: the tools, cheapest first

1. **A spring** (follows a value, with a speed of its own). Leaning, cameras, hats, suspension. Ten lines, and often enough by itself.
2. **A formula from the game's state**: strides from speed, wheels from distance, bank from the turn.
3. **Keys for the thing that matters** (the blade, the hand, the foot), and the rest follows by reaching: `act.mjs`.
4. **A free clip** put on another body: `retarget.mjs`. Good for everyday movements such as sitting, sweeping, falling. Weak for the hero.
5. **Simulation** for cloth and debris: `runtime/cloth.js`.

Layer them: walking from a formula, a cut from keys above it, breath and springs over both, cloth last.
All of it must depend on seconds, never on pictures: test at 30 and at 144 pictures a second.

## Step 6: how to know that it is good

1. Measure it against the reference: write a small script like `feel.mjs` for the subject. For a car: seconds until the body answers the wheel, degrees of roll, overshoot. For a jet: seconds from stick to bank, degrees by which the path lags.
2. Take a strip of pictures: wind-up, middle, contact, one too far, settled. Five clear and different shapes, or it is mush.
3. Watch it **in the game, moving, with effects and sound**, from the game's camera. Never judge it standing on a turntable. That mistake was made here twice.
4. Let the person play it early, one move, before making twenty. Ask which part and when, not "do you like it".
5. After two tries that did not help, change the tool or the reference, not the numbers.

## Do not

- Do not make a whole set before one move has been approved.
- Do not call it finished because the checks pass.
- Do not choose clips because they are quick to add.
- Do not fix a boring pose with more smoothing: smoothing is what makes it boring.
- Do not hide weak movement behind effects, and do not ship good movement without them.

## Sources

[Fluid and powerful animations](https://80.lv/articles/tips-on-making-fluid-and-powerful-animations) (Skullgirls, GDC) ·
[separation and compensation in strikes](https://80.lv/articles/separation-compensation-principle-in-strikes-animation/) (Shadow Fight) ·
[the 12 principles in games](https://www.gamedeveloper.com/production/the-12-principles-of-animation-in-video-games) ·
[Genshin effects breakdown](https://www.vfxapprentice.com/blog/genshin-impact-stylized-vfx-breakdown) (by outsiders) ·
[vehicle dynamics for racing games](https://storage.googleapis.com/google-code-archive-downloads/v2/code.google.com/transporter-game/VehicleDynamicsForRacingGames.pdf) ·
[arcade aeroplane](https://kidscancode.org/godot_recipes/4.x/3d/simple_airplane/index.html) ·
[shake and hit stop](https://dev.to/saltmire/godot-4-screen-shake-and-hit-stop-in-one-script-11eh).
Cars, jets, animals and machines are written from these and from general knowledge; nothing of that kind has been built with this repo yet.
