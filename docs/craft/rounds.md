# Better round by round: how an agent gets from "it runs" to "how was this made?"

The first version of anything is a sketch. What makes work good is the loop after it. This page is that loop, with what others measured and what we saw ourselves when eight works were built in one night by two kinds of builders **(ours)**.

## What is proven

| Finding | Source |
|---|---|
| New goals for every round, taken from pictures of the present state, made games better in all 55 tasks, by 14 points on average; 5.4 points more than a list of goals that never changes, with 32 percent fewer tokens | [PlayCompass, 2026](https://arxiv.org/abs/2611.36378) |
| Starting is not working: 99 percent of the games started, less than 60 percent of the tested behaviour was right | [UniGameBench, 2026](https://arxiv.org/abs/2612.10323) |
| Who only looks at pictures, or only reads code, is wrong about a third of the points (32 percent disagreement); code for a feature is often there and never runs | [WorldBench, 2026](https://arxiv.org/abs/2610.10622) |
| Remarks about one exact requirement help more than "look again at your work" (10.9 percent) | [A2Z GameSpec-Bench, 2026](https://arxiv.org/abs/2609.39564) |

## One round

1. **Look.** `agent-3d judge <address>`: all moments on one sheet, laptop and phone, with the cost of a picture, freezes, errors, and every text that cannot be read against what lies behind it (it photographs the page once with and once without its words). For a model: `agent-3d model <file.js>`.
2. **Play.** `agent-3d monkey <address>`, and the whole way with `?auto=1`. Is the end reached? A picture never tells.
3. **Write down five to eight observations as a visitor, not as a programmer.** What does one see, and what does it do to one? "The fish look like potatoes, each as large as the boat", not "adjust scale". First what is wonderful (so that it is not lost), then the weakest thing first.
4. **Give knowledge, not orders.** One exact fact changes more than ten adjectives: "a fish is 4 to 5 times as long as high, thickest at a third behind the nose, dark back, bright belly". After this one line the potatoes were herrings **(ours)**.
5. **Repair the weakest thing, then add one idea nobody asked for.**
6. **A fresh eye before the end.** Give one other agent only the brief and the sheet: not what you built, not what you repaired, not what you hope for. It names what it sees by place and moment, and three things that must stay. Your own look at your own work is not a review.
7. **Same view, before and after.** Same camera, same moment, same light, or you compare two pictures and not two versions.
8. Put the state away (`git commit`) and begin again. Three rounds are normal, five are good. Stop when a round only changes and no longer improves.

## When other agents build for you

- **Everyone needs his own teacher.** One prompt for all gives middling work from all. A shader artist gets wave mathematics, a page designer gets rhythm and type, a director gets shots. Same reference, same measure for everybody, but another lesson **(ours: the largest jump of all rounds came with this)**.
- Tell each what its strength is and what the others do better.
- Say plainly what is fixed (few things) and that all the rest is free. "You are the author" brought contour maps printed on paper hills and a loading page that is a porthole **(ours)**.
- They cannot see and cannot run anything: send the sheet, the error text and the numbers with every round.
- After every change by somebody else look first whether it still starts: 5 of the first 24 pieces of work did not start or lost half their picture, three through one wrong name, two through faults in this engine that are repaired since **(ours)**.

## Faults that come back again and again (ours, seen in eight works)

| Seen | Cure |
|---|---|
| words lie on the thing (the most common fault of all: seen in all eight works; `judge` names the lines) | the thing moves aside: `side` in `stage.js`, `camera.setViewOffset`; on a phone words get their own ground |
| always the same view and size | write the list of shots first, no two neighbours alike |
| everything grey, or everything black | one strongest contrast on the main thing; black gets a deep colour, haze only far away |
| a freeze when something new appears | `warm.js`; never change the number of lights |
| patterns of squares or stripes | turn and scale the layers of noise by odd numbers |
| the end is not good, or cannot be reached | build the end second, right after the beginning; let `?auto=1` reach it |
| looks like a kit: grey boxes, three cards, icons | let the overlay belong to the world: brass on a ship, stamps on a letter |
| invented facts | only what the brief gives, all the rest is plainly a demo |
