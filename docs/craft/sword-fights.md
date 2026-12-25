# Sword fights: how the best ones are built

Counts of pictures are at 60 a second unless a line says otherwise. A link follows every fact taken from somewhere.
Lines marked **(ours)** are our own judgement, not something a studio said.

## The short version

1. **The key comes first.** Something visible within a tenth of a second, and block, dodge or parry may cut off almost any attack of the player's.
2. **Defence is an attack.** In every admired sword game the parry moves the fight forward; it does not pause it.
3. **Pressing early must still help.** A parry that comes too soon becomes a block, not a wound.
4. **One danger, one sign, one answer**, the same in the whole game.
5. **The enemy winds up long and strikes suddenly.** The player winds up short and strikes suddenly.
6. **Hold the pose, not the movement.** Weight comes from the stop at the hit and from the slow end, never from a slow swing.
7. **Stillness is a weapon too.** The most famous duel in cinema is twenty seconds of nothing and one second of sword.

## Choose one kind of fight first

These do not mix well. Pick one, then borrow small things from the others.

| Kind | Model | How it is won | Needs |
|---|---|---|---|
| **Clash** | Sekiro | break the other's balance by parrying and pressing on | many readable enemy strings, a balance bar |
| **Answer the weapon** | Ghost of Tsushima | the right stance or weapon opens the guard | clearly different enemies |
| **One cut** | Bushido Blade, Katana Zero, samurai films | the first clean hit ends it | instant restart, very short rooms |
| **Dance** | Zenless Zone Zero, Genshin | speed, effects, dodge into counter | huge numbers of moves and effects |

Sucker Punch says plainly that when feel and physical truth disagree, feel wins, and that even heavy cuts can be broken off
([Glitched](https://www.glitched.online/ghost-of-tsushima-stances-the-deadliness-of-the-katana-revealed/)). Sekiro does the opposite and does not let
attacks be cancelled, which punishes mashing ([Bycer](https://www.gamedeveloper.com/design/how-i-broke-sekiro-shadows-die-twice)). Both work. Mixing them without a decision does not.

## Defence, in numbers

| Game | Window | What else |
|---|---|---|
| Sekiro | 12 pictures (0.2 s) | shrinks to 4, then 0, when the key is hammered; heals after 30 pictures or one good parry; early means block ([wiki](https://sekiroshadowsdietwice.wiki.fextralife.com/Deflection)) |
| Ghost of Tsushima | not published | three steps on one key: hold to block, tap to parry, later tap to parry perfectly ([Glitched](https://www.glitched.online/ghost-of-tsushima-stances-the-deadliness-of-the-katana-revealed/)) |
| Nine Sols | not published | an unclean parry still stops the blow, but leaves damage that heals by itself unless you are hit again ([review](https://entertainium.co/2024/06/19/dancing-on-a-knifes-edge-in-nine-sols/)) |
| Final Fantasy XVI | 13 pictures (0.22 s) | widened on purpose from 4 in the director's last game, so that more people succeed ([CEDEC 2023](https://www.4gamer.net/games/529/G052958/20230825068/), Japanese) |
| Shinobi Duel (browser) | 0.30 / 0.25 / 0.20 s by difficulty | five hasty taps cut it to about half ([code](https://github.com/StarKnightt/shinobi-duel/blob/main/src/game/difficulty.ts)) |
| Genshin, dodge | about 3 pictures to start, about 20 safe | measured by players ([KQM](https://library.keqingmains.com/evidence/combat-mechanics/frames)) |
| A general guide | 4 to 8 pictures **at 30** (0.13 to 0.27 s) | the parry movement itself 0.2 to 0.3 s ([MoCap Online](https://mocaponline.com/blogs/mocap-news/sword-melee-animation-guide)) |

Another wiki gives 30 pictures for Sekiro. We use 12: it comes with a full description of the penalty, and a second guide names the same number.
Nobody at FromSoftware has confirmed either.

**Balance (posture), as Sekiro does it** ([wiki](https://sekiroshadowsdietwice.wiki.fextralife.com/Posture)):

- A parry costs the attacker a lot and the defender a little, and a good parry can never break the defender, even with a full bar.
- The player waits about a second before the bar goes down; enemies do not wait. Nobody recovers while attacking or running.
- The more wounds, the slower it recovers: 100 %, 66 %, 33 % of the speed. So cutting health helps to break balance: two bars, one plan.
- Holding the guard makes it recover faster. So defending is resting, and running away is not.

## Danger signs

Sekiro has four kinds of blow that the guard cannot stop. All carry the same red sign, and **the body says which one it is**
([wiki](https://sekiroshadowsdietwice.wiki.fextralife.com/Perilous+Attacks)):

| Blow | What the body does | Answer |
|---|---|---|
| Thrust | weapon shoulder far back, point at you | step **into** it |
| Sweep | the other shoulder back, or a turn, then low | jump, then land on them |
| Grab | puts the weapon away first | step aside |
| Lightning | jumps and hangs in the air | be in the air yourself, then strike it back |

The sign says *that*, the pose says *what*. The designer of Death's Gambit defends such a sign for fast blade fights, as long as the pose always agrees
([article](https://www.gamedeveloper.com/game-platforms/designing-for-difficulty-readability-in-arpgs)); others would use only the world itself.

## Attacks, in numbers

| Move | Hit lands after | Next move possible after | Source |
|---|---|---|---|
| Genshin, Ayaka, first cut | 8 | 15 | [KQM](https://library.keqingmains.com/characters/cryo/kamisato-ayaka) |
| second, third | 10, 16 | 25, 39 | same |
| fourth: three quick cuts | 8, 15, 22 | 28 | same |
| fifth, the big one | 27 | 70 | same |
| Genshin, Raiden, first to third | 14, 9, 14 | 24, 19, 32 | [KQM](https://library.keqingmains.com/characters/electro/raiden-shogun) |
| Zenless Zone Zero, Miyabi | a whole action is 12 to 20 pictures | three to four skills a second | [HoYoverse](https://www.hoyolab.com/article/35641363) |
| This engine, first cut | 13 (0.21 s) | 20 (0.34 s) | `runtime/swordplay.js` |

What to learn from the table:

- A string **breathes**: quick, quick, medium, three tiny ones, then a long one with a long rest.
- Ayaka's last blow takes more than three times as long to land as her first, and nearly five times as long in all. That is where its weight comes from.
- The rest after a hit is about as long as the way to it, or longer. Nearly all of it can be cut off by the next key.

**When may the player go on?** Final Fantasy XVI opens the doors one after the other. One big lunge is 190 pictures long, but dodge and jump are free after 28, the next cut after 38, walking after 48, and the body begins to straighten just then, so the lock looks natural ([CEDEC 2023](https://www.4gamer.net/games/529/G052958/20230825068/)). So: **defence first, attack second, walking last.**

General shape of one swing ([MoCap Online](https://mocaponline.com/blogs/mocap-news/sword-melee-animation-guide)): fastest at 60 to 70 % of the way, not at the end; a flat cut swings 30 to 60 degrees past;
allow the next key from about 70 % of the recovery; check the blade's path between two pictures, or fast cuts jump through thin targets.

**Turn the flat of the blade a little towards the camera** in the swing. It looks odd alone and reads far better in the game
([Avery Adams, God of War](https://80.lv/articles/tips-on-weapon-attack-animation-from-god-of-war-animator)).

## The hit itself

The sources disagree, so here is the spread, and what we would start with:

| | Spread found | Start with (ours) |
|---|---|---|
| Stop, light cut | 2 to 4 pictures; fighting games more | 3 (50 ms) |
| Stop, heavy cut | 6 to 15 | 6 (100 ms) |
| Stop, parry | 10 to 16 | 7 (120 ms) |
| Stop, last blow | 12 to 20, often with slow motion | 14, then half speed for 0.4 s |
| White flash | 1 to 6 | 2 |
| Shake | 2 to 12, dying away | 6, along the cut |
| Sound | on the very first picture | same |

Sources: [GameDesignerX](https://gamedesignerx.com/blog/hit-feedback-in-frames-designing-impact-with-hit-stop-shake-and-knockback), [Sharik](https://sharik.fr/game-feel/blog/en/hit-stop-game-feel/) (calls more than 120 ms a stutter),
[VectraPlay](https://vectraplay.com/blog/hit-stop-impact-frames), [mygamedesign](https://mygamedesign.com/how-do-you-make-melee-combat-feel-crunchy-and-satisfying/) (its numbers contradict each other in places; do not lean on it).

Rules on which most of them agree:

- Stop, spark, flash and sound **together**; push-back and the falling health bar **after** the stop.
- Never stop listening to the keys during the stop. Count the stop in real time, not in slowed time.
- If a second hit comes during a stop, lengthen it; do not start again.
- Genshin slows the attacker to 1 % and leaves the world running, for 0.02 to 0.06 s on swords, and **0.06 s longer while the enemy still stands firm** ([KQM](https://library.keqingmains.com/combat-mechanics/frames)). So a hit against a strong guard feels different from one against a tired enemy, for free.
- The same stop for every blow is as flat as none.

## Several enemies at once

From Kingdoms of Amalur ([Game AI Pro, chapter 28](http://www.gameaipro.com/GameAIPro/GameAIPro_Chapter28_Beyond_the_Kung-Fu_Circle_A_Flexible_System_for_Managing_NPC_Attacks.pdf)):

- Eight places stand around the player. The ring has room for, say, 12 points: a soldier takes 4, a troll 8.
- Attacks have their own purse, say 10: a swing costs 3, a charge 6. An enemy must buy its attack, and gives the points back after.
- Whoever has no place waits further out. Harder means bigger purses, not other enemies.
- Enemies one cannot see should be held back; Devil May Cry 5 and Nier both do it ([GamesRadar](https://gamesradar.com/four-veteran-combat-designers-on-how-to-make-a-battle-system-memorable)).
- Final Fantasy XVI uses the same purse: 2, 4 or 8 tickets by difficulty; bosses need none. An enemy out of sight must first walk into the picture (same talk).
- One more dial: the time between one enemy's blow and the next one's. PlatinumGames usually takes about a second; Ninja Gaiden 4 took a quarter of that ([CEDEC 2026](https://www.4gamer.net/s/G087562.260730026), Japanese).
- Tsushima lets many wind up at once, but the blows land one after another ([analysis](https://www.gamedeveloper.com/game-platforms/ghost-of-tsushima-design-analysis)). It looks like a crowd and plays like a duel.

## Real swordsmanship worth stealing

| Guard | Picture | Says | Use for (ours) |
|---|---|---|---|
| Chudan | middle, point at the throat or eyes | balance; hides the blade's length | the hero at rest |
| Jodan | over the head, tip back | attack only, wrists and body open | proud bosses, heavy blows |
| Gedan | point low | looks weak, invites, lifts into a thrust | tricksters |
| Hasso | upright beside the shoulder | patience, comes down like jodan | soldiers |
| Waki | blade hidden behind the body | you cannot see how long it is | feints, late blows |

([Chudan](https://en.wikipedia.org/wiki/Ch%C5%ABdan-no-kamae), [Jodan](https://en.wikipedia.org/wiki/J%C5%8Ddan-no-kamae), [Gedan](https://en.wikipedia.org/wiki/Gedan-no-kamae), [Hasso](https://en.wikipedia.org/wiki/Hass%C5%8D-no-kamae), [Waki](https://en.wikipedia.org/wiki/Waki-gamae))

- **The draw uses both hands**: while the right pulls the sword, the left pulls the sheath back. One arm alone looks like a toy.
- **Every cut has a foot**: the front foot stamps as the blade lands, the back heel is a little up ([Kendo](https://en.wikipedia.org/wiki/Kendo)).
- **Four beats**: draw, cut, shake off the blood, put away ([Iaido](https://en.wikipedia.org/wiki/Iaido)). HoYoverse gave 25 of Miyabi's 130 pieces of movement to *endings* alone, mostly putting the sword away.
- **Remaining mind (zanshin)**: after the blow, stay ready, eyes on the fallen ([Zanshin](https://en.wikipedia.org/wiki/Zanshin)). Two calm seconds here are worth more than another spin (ours).
- **Distance**: about two metres is one step and one cut ([Maai](https://en.wikipedia.org/wiki/Maai)). Good fights live just outside it.
- **Three moments to strike**: first; as the other begins; after the other has missed. A complete fighter, or boss, uses all three.
- A slanting cut downwards is the easiest, a flat one the hardest ([Tameshigiri](https://en.wikipedia.org/wiki/Tameshigiri)). Choose the shape of light and heavy blows to match.

## Lessons from cinema

- **Sanjuro**: they look at each other for twenty seconds; it is over in one ([BFI](https://bfi.org.uk/sight-and-sound/features/last-duel-ending-sanjuro)). Earlier fights in the film were nearly bloodless, so the end is a shock. Save something for the end.
- **Rurouni Kenshin**: half the usual shutter time makes fast blades crisp without speeding up the film ([Tanigaki](https://mubi.com/es/notebook/posts/the-action-scene-choreographing-the-real-a-conversation-with-kenji-tanigaki)). In a game that means **no motion blur on the body, a drawn slash instead** (ours).
- The same choreographer leaves small faults in on purpose, shows the foot pushing off before a leap, and lets people in the background fight, not wait.
- **Seven Samurai**: fast cuts for the blows, wide pictures between them ([No Film School](https://nofilmschool.com/2014/04/how-to-edit-like-kurosawa-analysis-of-seven-samurai)).
- **Sifu**: the real master lands nine blows in under a second; nobody could see them, so they were slowed down ([Digital Trends](https://digitaltrends.com/gaming/sloclap-sifu-animation-interview)). Real speed is not readable speed.

## Mistakes others made for us

- Building first and thinking later. For Ninja Gaiden 4 every move was played through on paper: what is it for, what does another move already do, how hard, how rewarding ([CEDEC 2026](https://www.4gamer.net/s/G087562.260730026)). The player's numbers were fixed early, only the enemies' were tuned to the end.
- A finishing blow felt weak. They did not touch the blow; they made it harder to earn (same talk).
- Capcom found that the old one-blow counter flashed by too quickly to enjoy, and gave it about ten versions by angle ([Game Informer](https://gameinformer.com/exclusive-feature/2026/08/05/how-capcom-reinvented-and-updated-onimushas-combat-in-way-of-the-sword)).
- In Tsushima's early versions hammering the quick attack beat almost everyone. The answer was to change the enemies, not to slow the hero ([GamesRadar](https://www.gamesradar.com/uk/ghost-of-tsushima-combat-stances-parries-and-more-explained)).
- For Honor: if perfect defence is free, both wait for ever ([analysis](https://gamedeveloper.com/design/rock-paper-guard-breaks-a-mechanics-deep-dive-into-for-honor)). Defence must cost or pay something.
- Trek to Yomi is beautiful in black and white and was marked down for repeating itself ([Wikipedia](https://en.wikipedia.org/wiki/Trek_to_Yomi)). A look does not carry a fight.
- All or nothing timing frustrates; Devil May Cry 5 gives part of the reward for part of the timing ([Kotaku](https://kotaku.com/devil-may-cry-5s-director-tells-us-how-they-made-combat-1833642299)).

Next: [bosses](bosses.md), [anime movement](anime-motion.md), [effects](effects.md). More detail: [notes/sword.md](notes/sword.md), [notes/feel.md](notes/feel.md), [notes/kenjutsu.md](notes/kenjutsu.md), [notes/cinema.md](notes/cinema.md), [notes/flash.md](notes/flash.md), [notes/latest.md](notes/latest.md), [notes/cedec.md](notes/cedec.md), [notes/china.md](notes/china.md).
