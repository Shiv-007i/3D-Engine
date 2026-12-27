# Learning from a game you like

"Make something like that one" fails when nobody looked closely at that one. This page is how an agent looks.

**Take:** rules, timing, distances, the order of things, how it feels. These are free for everybody. **Do not take:** names, figures, pictures, music, levels, words, code without a licence. If a friend would say "that is a copy of ...", change more.

## 1. Watch it

```
agent-3d watch https://example.com/game/ strip.webp seconds=20 start="press to start"
```

It opens the game, begins, presses one key after the other, and gives a strip of twelve moments with the key that was held, the words on the screen as they change, and how the game is made: engine, draw calls, triangles, files. Then ask for what you want to know:

```
agent-3d watch <address> run.webp seconds=12 play="W@0-10 Shift@3-8 Space@5 Space@6.5"
agent-3d watch <address> fight.webp seconds=8 play="click@1 click@1.4 click@1.8 R@4"
```

- **Look at the strip, not only at the words.** Our first strip of a shooter gave good numbers and twelve pictures of its pause page **(ours)**.
- It works for games in the browser. For a game on a console or a computer ask the owner for a short film of ten seconds, or for five pictures.
- It cannot play well. What comes after the first minute a person must tell, or a film.

## 2. Write one page

| Question | Example, from [Operation Ironhold](https://github.com/StarKnightt/operation-ironhold) |
|---|---|
| What does the player do again and again, in one sentence? | look round a corner, shoot, hide, reload |
| What ends it, well and badly? | ten enemies in three minutes; health at zero |
| What does the first half minute teach, and how? | keys on the title page, then an enemy comes to you |
| What pushes back? | they go round you, and call it out so that you can answer |
| What is fair about it? | never more than two shoot at once; three seconds of rest at the start |
| Numbers | health 100, armour 50, magazine 30, from the strip and the code |
| What does one feel, and from what? | hunted: the red arc shows from where the shot came |
| **What would I do differently?** | this line is your game. Without it you are making a copy |

## 3. Build your own, grey first

[Making games](../making-games.md#order-of-work). Hold the strip of yours beside the strip of theirs, same length, same keys: `watch` works on `localhost` too. Compare the feeling, not the picture.

## When `watch` is not enough

| You want | Tool | Know before |
|---|---|---|
| a deeper study of a game, an app or a site, and a first rebuild | [Craft Anything](https://github.com/storytold/craft-anything) | a program for Windows, Mac and Linux, early and changing. Only for what you own or may examine |
| the data a website or an online game loads: scores, items, prices | [Reverse API Engineer](https://github.com/kalil0321/reverse-api-engineer) | it knows nothing about play. Many sites forbid it, and what it records can hold your logins |
| the code itself | the game's repository, if it has one and a licence: [games to study](games-to-study.md) | |

Both are in `agent-3d tools` with their warnings.
