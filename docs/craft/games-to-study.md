# Open browser games worth studying

Sword games and boss fights in Three.js whose code can be read. Found on 25 December 2026; code read by Gemini workers, the numbers below checked in the files.
**Play the first one before you design a boss.** Then read its `Boss.ts`.

## 1. Shinobi Duel

[Play](https://starknightt.github.io/shinobi-duel/) · [Code](https://github.com/StarKnightt/shinobi-duel) · code MIT; its people and movements are Mixamo's and may not be passed on

One duel on a snowy castle roof, after Sekiro's rules, by one person. The best browser sword fight we found, and proof that this level is possible with Three.js.

**The boss is a table.** Seconds from the start of the move to the blade's touch:

| Blow | Touches at | Whole move | Damage of 100 (hard; 70 % of it on medium) | Closes in by | |
|---|---|---|---|---|---|
| Three cuts | 0.59, 0.96, 1.33 | 2.2 | 14, 14, 18 | 2.2 m | an even beat, 0.37 s |
| Three cuts, last one late | 0.59, 0.96, **1.81** | 2.7 | 14, 14, 20 | same | same start as above |
| From above | 1.28 | 2.25 | 24 | 2 m | two glints as a warning |
| Leap | 1.22 | 2.25 | 22 | flies 0.82 s | |
| Thrust, danger | 0.90 | 1.85 | 26 | 4.8 m | |
| Sweep, danger | 0.80 | 1.95 | 24 | 1.4 m | |
| Grab, danger | 0.80 | 2.3 | 30 | 3.2 m | |
| Five cuts, phase 2 | 0.41, 0.71, 1.01, 1.31, **1.87** | 2.9 | 11 × 4, 18 | | |

**How often** at sword's length, phase 1: three cuts 30 %, from above 22, thrust 16, three with a late last 10, sweep 10, grab 6, nothing 6.
Farther than 6.5 m: leap 60, thrust 25. Two danger blows never follow each other. A repeated choice is thrown again 6 times in 10.

**What makes it fair, medium level**

| | Easy | Medium | Hard |
|---|---|---|---|
| Parry window before the touch | 0.30 s | 0.25 s | 0.20 s |
| The same after five hasty taps | 0.20 | 0.16 | 0.10 |
| Open after his own attack, phase 1 / 2 | 1.05 / 0.85 s | 0.85 / 0.65 s | 0 |
| Pause before the next attack, phase 1 / 2 | 0.8 to 1.8 / 0.5 to 1.2 s | 0.6 to 1.4 / 0.35 to 0.9 s | shorter |
| Reacts to healing after | 0.5 s | 0.4 s | 0.2 s |

Worth taking as *ideas*:

- **The first six attacks are fixed** (leap, three cuts, thrust, late three, from above, sweep). Everybody gets the same lesson; the dice come after.
- Three hits in one opening, then he frees himself. No endless beating.
- He parries your third cut in 15 %, the fourth in 40 %, the fifth in 70 % of cases. So mashing loses by itself.
- **Robots play it**: one perfect, one that is 55 ms off and misses one blow in eight, one that only hammers. The second must win within two tries, the third must lose. We have robots for walking; this is the next step for us.
- 19 small scenes, one for each fault once found: sparks in the air, a blade through a body, a leap that goes too far.
- A hidden simple figure carries the exact timing; the pretty body is bent and stretched in time to follow it. So timing and looks can be changed separately.
- The trail ignores pictures in which the blade stands still, so a hit stop does not make it collapse.
- The camera's shake runs on real time and does not freeze with the hit.
- All sounds are calculated, no files.

**Its price**: made for a strong desktop card (4096 shadows, 13 lamps, light rays, shade in corners). In our app's browser window, on a laptop with an RTX 4050, it showed 30 to 32 pictures a second; that window may itself be limited to 30, so take it as a hint and not as a measurement. For weak laptops take the *fight*, not the picture settings.

## 2. The others

| Game | Licence | Learn from it |
|---|---|---|
| [Rotten Souls](https://github.com/igorjohn/rotten-souls), [play](https://rottensouls.com) | MIT | a boss in 12 kB: three blows, dice by distance, roar and second phase at half health (22 % faster, pauses of 1.15 to 1.85 s instead of 1.9 to 2.9). When pictures take over 21 ms for 3 s it lowers the quality one step, and never raises it again |
| [Lost Cathedral](https://github.com/Rabneba/lost-cathedral), [play](https://genex.games/lost-cathedral) | none stated: **read only** | wind-up 0.6 / 0.8 / 1.15 s, rest 0.7 / 0.85 / 1.25 s: the heavier, the longer both. Blade flares 0.3 s before the hit. Stop: 0.11 s for a heavy blow, 0.055 s for a broken guard |
| [The Lost Storm](https://github.com/marginsystems/the-lost-storm) | MIT, assets apart | bosses as data files: phases with weights, sentences, helpers, one opening move for each phase. A phase never goes back, even if the boss heals. If everything is on cooldown, take what is ready soonest. Enemies place themselves round the hero by the golden angle, so nobody stands on another |
| [The Ronin](https://github.com/StavrosKa/ronin-wind), [see](https://stavroska.github.io/ronin-wind/) | MIT, apart from Mixamo parts | a samurai as a live ink painting: light cut into steps with ragged borders, brush strokes in the half-tones, outline of changing width, silver only on steel. No fight |
| [Ashen Coil](https://github.com/Schmiedey/ashen-coil) | MIT | a whole small boss in one file of 21 kB |
| [sekiroslop](https://github.com/Ichiroulol/sekiroslop) | none stated: **read only** | eleven kinds of enemies as numbers; parry 0.24 s; the server decides hits |

"None stated" means all rights stay with the author. Reading and learning is fine, copying is not.

## What they have in common

1. Attacks are **data**, the mind is small, and movement carries the times.
2. Light enemy blows touch after 0.3 to 0.6 s, medium after 0.6 to 0.9, heavy after 0.9 to 1.3.
3. Parry windows from 0.2 to 0.3 s.
4. A fixed step of 1/60 or 1/120 s for the fight, apart from the pictures.
5. Second phase: 2 to 22 % faster, pauses about half as long. **Shorter rests, not shorter signs, make it hard.**

More: [notes/repo_shinobiduel.md](notes/repo_shinobiduel.md) and its neighbours beginning with `repo_`.
