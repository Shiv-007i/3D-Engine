# The craft book

How the best sword games are made, for people and AI agents who build one in a browser. Numbers and methods, not praise.

**Open one page, not all.**

| You are making | Read |
|---|---|
| attacks, parries, guards, groups of enemies | [Sword fights](sword-fights.md) |
| a boss | [Bosses](bosses.md), with a sheet to fill in and a small working mind |
| anything, and you want to see one that works | [Browser games to study](games-to-study.md): play Shinobi Duel first |
| **something like a game you love** | [Learning from a game you like](study-a-game.md): `agent-3d watch` plays it for you |
| movement that looks hand-drawn | [Anime movement](anime-motion.md) |
| cuts, sparks, trails, elements | [Effects](effects.md) |
| a jump, a button, a hit that feels good | [Game feel](game-feel.md) |
| a landscape, or a game that is too slow | [Worlds and speed](worlds-and-speed.md) |
| sounds and boss music | [Sound](sound.md) |

## Twelve rules, if you read nothing else

1. Decide what kind of fight it is: clash, answer the weapon, one cut, or dance.
2. The player's key answers within a tenth of a second. Enemies are the slow ones.
3. A parry too early is a block, never a wound. About 0.2 s is a good window to begin with.
4. Enemy: 0.5 to 1 s of sign, a sudden blow, 0.5 to 1 s of rest.
5. Every blow has its own outline, its own sound and one right answer. The meaning never changes.
6. The hit: stop, flash, sparks and sound on the same picture; push-back after the stop.
7. Long wait, two pictures of blow, long settling. Give the ending as much love as the cut.
8. A boss is one question, one picture, one moment. Each phase asks the same question in a harder way.
9. A boss thinks with weighted dice, distances, cooldowns and a few interrupts. It needs nothing cleverer.
10. Judge everything in grey, as a black outline, and without sound.
11. One wind moves everything. Few kinds of plants, many of each. Shadow is never black.
12. Measure first. Then fewer draw calls, then a lower sharpness while moving, then everything else.

## How far to trust it

- Collected on 25 December 2026 from about 330 saved web pages and the code of seven open games: makers' talks (English, Japanese, Chinese) and interviews, measured data by players, breakdowns, forum threads, repositories.
- The pages in this folder were written by Claude. The main numbers and the surprising claims were looked up again in the source; **not every line was**. What is our own judgement is marked **(ours)**.
- Where sources contradict each other, both are named.
- **Not looked at**: videos. The best talks on this subject exist only as video, among them *Honoring the Blade* (Ghost of Tsushima, GDC) and *Boss Up* (GDC, read here in a Chinese write-up). Watching them is the best next step for a person.
- Nothing here has been proven in this engine unless the page says so.

## What we did not find

- Real lengths of the bosses' blows in Sekiro. We have those of a browser game made after it instead.
- How HoYoverse builds and animates its bosses. Its people speak only about the heroes.

## Rules for using it

Learn methods. **Do not copy** another game's characters, moves in order, music, pictures, scripts or frame files. The same goes for modding tools: reading how something works is one thing, taking its data is another.

## Sources

These pages are the short form of a longer study of public talks, articles and open games. The raw notes, with the address behind every number, are kept in the history of this repo: [docs/craft/notes at 3ff2ebe](https://github.com/Shiv-007i/3D-Engine/tree/3ff2ebe/docs/craft/notes).
