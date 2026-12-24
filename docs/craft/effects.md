# Effects of a sword fight

Cuts, sparks, trails, lightning, fire. How they are layered, timed and kept cheap. **(ours)** marks our own judgement.

## Three beats, always

`gather → burst → fade`. Without the first the burst comes from nowhere, without the last it is switched off like a lamp ([Zelda-style study](https://80.lv/articles/creating-stylized-combat-vfx-in-the-zelda-style/), [VFX staples](https://80.lv/articles/vfx-staples-shape-color-and-motion/)).

- The burst has the most parts, the strongest contrast, the purest colour.
- The fade is short, pale and see-through. It must never cover the next sign of the enemy.
- If you can *hear* the effect while looking at it without sound, the timing is right (VFX staples).

## A cut, layer by layer

| Layer | Time (ours) | How |
|---|---|---|
| Glint on the blade | 0.08 s before | one small star, bright |
| Crescent, core | 0.03 s full, gone by 0.12 s | white, thin, hard edge |
| Crescent, colour | gone by 0.22 s | wider, behind the core, eaten away by noise from the tail |
| Air | gone by 0.35 s | very faint, bends what lies behind, or a few thin lines |
| Sparks | 0.15 to 0.4 s | stretched along their speed, falling, 6 to 12 |
| Leaves, dust, snow | 0.5 to 2 s | whatever lies there is blown along the cut |

**Shape** ([basics](https://itch.io/devlog/629732/tutorial-2-slash-shape-fundamentals.amp)): one smooth crescent, thick at the leading end and thin at the tail like a flag in the wind, following the real swing. The full shape stands for only one or two pictures.

**Shader**, which carries over to GLSL line by line ([Godot slash, CC0](https://godotshaders.com/shader/slash-shader/)):

- A curved strip, seen from both sides, unlit, added to the picture.
- Pull its texture with noise that runs at different speeds along and across (about 0.1 and 0.07 a second).
- Colour along the length in three steps: bright, middle, dark; a power function moves the border.
- Let it disappear with `smoothstep` over the noise, not by fading all of it. **Eaten away looks drawn, faded looks digital.**
- Drive everything by one number from 0 to 1. Then hit stop and slow motion just slow that number.
- Read noise as −1 to 1, so that it pulls both ways.

Our own version: [`runtime/slash.js`](../../runtime/slash.js).

## Trail or crescent?

| | Trail behind the blade | Drawn crescent |
|---|---|---|
| Follows the real blade | exactly | only roughly |
| Looks like anime | hardly | yes |
| Fast cuts | gets corners | clean |
| Use for | long, slow, turning moves; spears | every quick cut |

For a trail ([short guide](https://www.skills.sh/verekia/r3f-gamedev/weapon-trail)): keep hilt and tip of the last pictures in a ring, in world space, and write them into one strip. Add (ours): put curved points between them, because at 50 m/s two pictures lie almost a metre apart; store the time with each point, so that it fades by age and not by picture; start at the blow, not in the wind-up.

## Clash of two blades

1. Stop both, the loser two pictures longer.
2. White star at the point where they touch, one picture.
3. Sparks in a flat fan **away from the stronger blade**, gold, 12 to 20.
4. One thin ring, very fast.
5. Camera pushed along the blow.
6. Only for a perfect parry: one black picture with white outlines.

## Elements, so that they are more than another colour

HoYoverse's own warning about frost: it should not look like a recoloured flame ([making-of](https://www.hoyolab.com/article/35641363)). Give each its own **shape and time**:

| | Shape | Time | Colour, light to dark |
|---|---|---|---|
| Lightning | corners, branches, black gaps | flickers 2 or 3 times, dead in between | white, violet, deep blue |
| Fire | tongues torn off upwards | grows, tears, floats | pale yellow, orange, wine red |
| Frost | shards, comic edge, stars | bursts, then **stands still**, then breaks | ice blue, magenta, indigo |
| Wind | lines, spirals, leaves | long and soft | nearly nothing |
| Shadow, curse | ink, drops, writing | crawls, too slow | black with one bright edge |

- Cheap fire: three channels of one picture. Base, left edge, right edge, running upwards at different speeds (Zelda-style study).
- Cheap smoke: two pictures in one, the first is pulled apart until the second shows.
- A few **shapes made by hand** beat a thousand particles. Miyabi's frost has 150 of them.
- The surface scrolls, the shape stays. That costs less than particles and scales to any size.

## Light

- No real lamps for sparks, lanterns or fire. Glowing material and bloom do it; a browser game with over a thousand moving enemies has no point lights at all ([Cinderwake](https://discourse.threejs.org/t/cinderwake-a-survivors-style-arpg-in-the-browser-three-js-webgpu-tsl/96133)).
- One grey fire picture, coloured in the shader, gives fire, frost and shadow (same).
- One borrowed trick (ours): for the two pictures of a great blow, turn the *figure's* light towards the flash. No lamp needed.

## Keep it cheap and readable

- All sparks in one draw call, all crescents in a second. A pool of fixed size; nothing is created during the fight.
- Halve the sparks when more than three enemies fight. Drop the fade first, never the sign.
- Ask in grey: hero, danger, everything else. Nothing decorative may be as bright as danger.
- Behind a letter curtain, thin lines and pale smoke vanish. Use **large, bright, short** shapes there (ours).

## Libraries, only if your project needs them

| | Licence | For |
|---|---|---|
| [three.quarks](https://github.com/Alchemist0823/three.quarks) | MIT, alive | full particle system with editor, trails, both renderers |
| [tslfx](https://github.com/verekia/tslfx) | MIT, young | small effects in Three's new shader language |
| [wawa-vfx](https://github.com/wass08/wawa-vfx) | MIT | simple particles, also without React |

This engine uses none of them: `slash.js` and `petals.js` are smaller than any of the three. Take one when you need dozens of different effects.

More detail: [notes/vfx.md](notes/vfx.md), [notes/vfx2.md](notes/vfx2.md), [notes/trail.md](notes/trail.md), [notes/feel.md](notes/feel.md).
