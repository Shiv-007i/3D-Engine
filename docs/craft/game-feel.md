# Game feel

What makes a press of a button feel good. **Repair the answer first, then add effects:** no spark hides a late jump.

## 1. The answer

| What | Value |
|---|---|
| from key to first change on the screen | under 50 ms feels instant, over 150 slow |
| a key pressed too early is kept | 100 to 150 ms |
| a jump just after the edge still counts | 70 to 130 ms |
| full speed after | 4 to 8 pictures; the same to stop |

## 2. The hit, in this order

Add one, play, then the next. **Two or three together are enough for a small event.**

| Effect | Small: step, coin | Middle: a normal hit | Large: last blow, explosion |
|---|---|---|---|
| sound, pitch changed by up to 8 % | yes | yes | yes, with a deep layer |
| flash of the thing, not the screen | no | 60 to 100 ms | 100 ms |
| sparks | 0 to 4 | 6 to 12 | 20 to 40 |
| everything stops | no | 40 to 60 ms | 100 to 150 ms |
| shake | almost none | a third | full, up to 12 px |
| squash and stretch | 5 % | 10 to 20 % | 25 to 35 % |
| camera pushed along the blow | no | 5 px | 8 px |
| slow motion | no | no | only the last one: a third of the speed for up to 1 s |

- Strength of shake = trauma squared. Trauma rises with hits and sinks by itself, so small hits stay small.
- Shake with smooth noise, not with random jumps. Never shake the score and the buttons.
- Stops never add up. Keys pressed during a stop are kept.
- Shake and buttons fade in real time, not in stopped time, or they hang.
- Stretch only what is seen, never the shape used for collisions.
- Something stays behind: a mark, dust, a fallen leaf.

Sword fights need finer values: [sword fights](sword-fights.md).

## 3. For everyone

- Settings: shake 0 to 100 %, fewer flashes, camera at rest. Begin with the wish of the computer (`prefers-reduced-motion`).
- Never more than three flashes a second.
- Test: two hits within 30 ms. Does time run normally again, does the shake end?

These are working values from tutorials and from one small library, not measurements of players. Start there and change them by feel.

Sources: [juice](https://github.com/ch3aly-jpg/juice) (MIT, 400 lines, worth reading), [game feel skill](https://gamedev-skills.github.io/awesome-gamedev-agent-skills/disciplines/game-feel/), [GameMaker8](https://gamemaker8.com/design/game-feel-juice-what-makes-controls-feel-good-why-matters-more-than-graphics/).
