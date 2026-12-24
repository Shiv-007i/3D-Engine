# Bosses: how to design, build and test one

A link follows every fact taken from somewhere. Lines marked **(ours)** are our own judgement.

## What a boss is

One **question** put to the player, one **picture** nobody forgets, one **moment** they tell a friend about. If you cannot write these three in one line each, do not model anything yet.

Alex Kubodera's rules for Death's Gambit say the same with other words: one thing that makes each boss stand out, a fight that grows while it runs,
something to decide and not only to react to, hardly any deaths in one blow ([article](https://www.gamedeveloper.com/design/die-die-die-boss-battle-design-in-i-death-s-gambit-i-)).
Team Ninja starts a yokai with **one word** ("scary", "beautiful") and then turns it round during the fight: the beautiful one becomes ugly ([Siliconera](https://www.siliconera.com/interview-nioh-2-fumihiko-yasuda/); seen only as quotations in search results).

## Order of work

1. **Question**: which skill is tested? It must have been taught before, on something harmless.
2. **Word and story**: why is it here, what does it want?
3. **Outline**: a black shape, tested at the real camera distance.
4. **Five to eight attacks on paper**, each with sign, time, answer, rest.
5. **Grey boxes, and one new blow a day**: Bayonetta 2's animators made rough moves in minutes, with a programmer beside them, and fought an undying boss for hours. If that stays fun, it is good ([CEDEC 2017](https://cgworld.jp/feature/201709-cedec2017-platinum.html), Japanese). That is: the whole fight with a plain body in an empty test room. If it is not fun now, art will not save it.
6. **Then** the model, the movement, effects, sound, entrance and end.

Capcom works like that too: document, rough temporary movement shown to the directors, tuning in the game, only then polish ([Sunbreak](https://news.capcomusa.com/2023/04/07/animating-the-monsters-of-sunbreak)).
Shadow of the Colossus went from 48 ideas to 24 models to 16 bosses; whatever was beaten in the same way as another was cut ([making of](https://glitterberri.com/extended-developer-interview/making-of-the-colossi/)).

## One attack

`wait → sign → blow → rest`

| Part | Time | Rule |
|---|---|---|
| Sign, light blow | 0.45 to 0.65 s | never under 0.4 s |
| Sign, medium | 0.65 to 0.9 s | |
| Sign, heavy | 0.9 to 1.5 s | beyond two seconds people count instead of feeling |
| Blow | 0.05 to 0.15 s | sudden, one clear direction, drawn path = dangerous path |
| Rest | 0.5 to 1 s; after the big ones long enough for **one full combo of the player plus the way there** | this is the reward |

(ladder: [GamineAI](https://gamineai.com/blog/enemy-telegraph-shape-language-top-down-boss-fights-fast-visual-consistency-audit-2026); two seconds and the full combo: [Mike Birkhead, God of War](https://gamedeveloper.com/design/opinion-boss-design---tips-from-a-combat-designer); basic times: [Godot kit](https://pixelohm.itch.io/boss-game-starter-kit/devlog/1862415/how-to-make-a-boss-fight-feel-fair-telegraph-attack-recover-godot-4))

A whole boss with all its times, tuned and tested with robots: [Shinobi Duel](games-to-study.md).

**A sign has two halves** ([Final Fantasy XVI, CEDEC 2023](https://www.4gamer.net/games/529/G052958/20230825068/), Japanese): first a large, exaggerated wind-up that says *what* is coming; then, at the very start of the blow, a sudden change of the outline that says *now*. With only the first half people dodge too early.

**How to work out the sign**: 0.25 s to react + the time the player's own answer needs + a cushion. Make the cushion smaller later in the fight ([GDKeys](https://gdkeys.com/keys-to-combat-design-1-anatomy-of-an-attack/)).

- **Signs must differ from each other, not only be clear alone.** One claw raised and one claw pulled back look the same from the corner of the eye. Change the *whole* outline (Birkhead).
- Each sign has its own sound. Test the fight without sound and without picture.
- Colour and shape never change their meaning in a later phase. The *order* may surprise, the sign may not.
- One or two blows in each fight are slow on purpose: gifts for the one-cut counter. Onimusha puts them into every boss ([PC Gamer](https://www.pcgamer.com/games/action/onimusha-way-of-the-sword-proves-the-parry-formula-is-far-from-stale-you-just-need-to-get-freaky-with-it/)).
- A delayed third blow after two quick ones is fine once. Ten different delays are what people hate in late Elden Ring.

## The mind: how FromSoftware does it, and what to build

The best news of this whole search: **it is simple** ([reading of the Elden Ring scripts](https://nega.tv/posts/low-tech-ai-of-elden-ring.html)).

- A boss has a **list of things to do** (come closer, cut, cut again, finish). When the list is empty it chooses anew.
- It chooses by **dice with weights**. The weights depend on the distance, on health, and on how long ago the move was last used. A move on cooldown has weight zero.
- If one step fails, the rest of the combo is thrown away.
- **Interrupts**: some events may tear up the list at once: the player drinks, stands behind it, sets it on fire. Often only by chance; one hunter reacts to healing 85 times in 100.
- Each entry has a time limit, so nothing hangs for ever.
- The movement carries the danger: *when* the blade can wound is written in the animation, not in the mind.

In our own words, small enough for any browser game:

```js
// one entry: { move, needs: [near, far], weight, cool }     a "move" is a list of steps
function choose(boss, now, far) {
  const w = boss.moves.map(m => far < m.needs[0] || far > m.needs[1] || now - m.last < m.cool ? 0
    : m.weight * (m.phase?.[boss.phase] ?? 1) * (m === boss.before ? 0.3 : 1));   // rarely twice in a row
  let r = boss.dice() * w.reduce((a, b) => a + b, 0);
  return r > 0 ? boss.moves.find((m, i) => (r -= w[i]) <= 0) : boss.idle;          // idle: circle, threaten, breathe
}
function think(boss, now, far, dt) {
  const hit = boss.interrupts.find(i => i.when(boss));           // drinks? stands behind? parried three times?
  if (hit && boss.dice() < hit.chance * dt / hit.every) { boss.steps = hit.steps(boss); return; }
  if (!boss.steps.length) { const m = choose(boss, now, far); m.last = now; boss.before = m; boss.steps = [...m.steps]; }
  const s = boss.steps[0], done = s.run(boss, dt);               // 'go' | 'done' | 'failed'
  if (done === 'failed' || (s.left -= dt) < 0) boss.steps = []; else if (done === 'done') boss.steps.shift();
}
```

(Run for ten simulated minutes with moving distances: it chooses, waits for cooldowns, reacts to an interrupt and never hangs. It has not been in a game yet. Use seeded dice, so that a robot can replay a fight.)

Improvements worth taking:

- **Choose first, then walk.** Hollow Knight's bosses looked where you stand and then chose. Silksong's choose a blow and then jump to where it works ([Team Cherry](https://www.gamesradar.com/games/platformer/compared-to-hollow-knight-silksong-reworked-how-the-bosses-pick-their-attacks-and-suddenly-i-realize-why-i-got-crushed-so-often)). It feels far more like a will.
- **Same opening, different end.** Two or three strings share the first blow. This is how a boss stays alive after the twentieth try.
- **Start with a fixed lesson.** The first five or six attacks always come in the same order, then the dice take over (Shinobi Duel).
- **Little chance in the story, more in the hard modes**: with too much of it nobody can learn ([Ninja Gaiden 4, CEDEC 2026](https://www.4gamer.net/s/G087562.260730026)).
- **Block and answer.** Genichiro lets two of your cuts hit his guard and then does one of two things: a quick cut back or a hop away. An analyst counted about nine times in ten ([Chinese translation](https://www.gcores.com/articles/164889)). A simple rule, and it feels like a person.
- Driven into a corner, a boss should work its way back to the middle.
- **It answers you**: parried three times in a row → jump back and change the rhythm. Left alone → come with a leap. Heals → arrow. It should *talk* to the player.
- Behaviour trees and scoring systems are not needed for one duel. For many kinds of enemies see [behavior3js](https://github.com/behavior3/behavior3js) (MIT, no longer worked on) and [BehaviourTree-ai](https://github.com/esengine/BehaviourTree-ai) (MIT).

## Phases

- What really makes later phases harder in the games whose code we read: **shorter rests** (about half), hardly shorter signs.
- Two or three. **Each phase asks the same question in a harder way**, or turns it round. More health is not a phase.
- What may change: a second opening to a known string, shorter signs (by 10 to 20 %, not more (ours)), one or two new blows, the floor, the light, the music.
- Announce it: half a second of quiet, one great gesture, a blast that pushes everyone back. Give the player a breath here.
- The best turn is a **change of kind**: the Guardian Ape dies, the word of victory appears, and then the headless body stands up as a swordsman ([wiki](https://sekiroshadowsdietwice.wiki.fextralife.com/Guardian+Ape)).
- End each wave with something a little easier. Itay Keren compares it to the long bar in Tetris: relief one could see coming ([Boss Up, Chinese write-up](https://www.gcores.com/articles/103804)).
- After the last blow: nothing more to do. He regrets the puzzles he put after his own bosses.
- Breaking the balance may offer a **choice**: head for more damage, body for healing (Onimusha).

## Fair or unfair

| Fair | Unfair |
|---|---|
| I know why I died | I died of something off the screen |
| Early dodging is punished once, then learned | the blow follows me through my dodge |
| Every string has an end | thirty seconds without one opening |
| Boss and hero are equally fast | a fast boss against a slow hero |
| Rules of the game hold | the boss ignores what works everywhere else |
| Looks deadly, takes a fifth of the health | a small poke takes half |

([readability](https://www.gamedeveloper.com/game-platforms/designing-for-difficulty-readability-in-arpgs), [criticism of Elden Ring](https://www.gamedeveloper.com/game-platforms/the-cracks-in-elden-ring-s-combat-design), [Birkhead](https://gamedeveloper.com/design/opinion-boss-design---tips-from-a-combat-designer))

Miyazaki's own measure is that players understand why they died and can use it in the next try ([Game Informer](https://gameinformer.com/interview/2024/06/24/from-softwares-hidetaka-miyazaki-discusses-his-approach-to-difficulty)).
Critics disagree about how many tries are right; some call ten a fault, others love a boss that took thirty. For a story game: most people should win within three to six (ours), and the way back must take no more than five seconds.

## The look

1. **One or two big ideas in the outline.** A hunched back and one arm too long. Ten equal spikes are noise ([guide](https://gametyrant.com/news/why-great-video-game-monsters-are-recognizable-at-a-glance)).
2. **Shape promises behaviour.** Broad: heavy. Thin and leaning: fast. Then break the promise once, on purpose.
3. **Three brightnesses**: ground, figures, danger. Look at it in grey. If the boss disappears, repaint the ground, not the boss ([how to](https://gamedeveloper.com/design/how-to-reduce-visual-confusion-in-your-game)).
4. **The soft spot looks inviting**, not spiky: the tongue of the frog in Devil May Cry 4. Show it only in the rest.
5. **The attack comes from the design.** Nioh 3's director admired in Lies of P that every boss attacks with what makes it strange ([PC Gamer](https://www.pcgamer.com/games/action/nioh-3-director-says-lies-of-p-was-a-major-source-of-inspiration-while-crafting-the-samurai-soulslikes-yokai-bosses-it-was-great-stimulation)). A boss with long sleeves fights with its sleeves.
6. **Movement is half of the design**: how it stands, waits, turns its head. Nekki places each boss on five scales, such as power against agility and comical against menacing, so no two are alike ([Creative Bloq](https://creativebloq.com/3d/video-game-design/how-nekki-is-designing-visually-striking-boss-characters-for-video-game-spine)).
7. **Waiting must look like waiting.** Raised claws at rest look like an attack, and people dodge at nothing. Three clear states: calm, threat, opening (Bayonetta 2, same talk).
8. **Damage shows on the body**: a broken horn, a torn sleeve, a slower leg. Better than a bar.

Warning shapes on the ground, three to five in the whole game: lane, fan, circle, point, moving trail. One per blow.

## Big ones

- **Put the giant in a narrow place.** A huge animal in an open plain does not feel huge, says the director of The Last Guardian; in a tight room it does ([genDESIGN](https://gendesign.co.jp/qa_01/interview04en.html)).
- Slow start, enormous end. Weight is the time before it moves and what the ground does after.
- Order of the calculation in The Last Guardian: mind → animation → corrections → physics → fur. Corrections go body, legs, head, fingers ([slides](https://docs.google.com/presentation/d/1cYDabTQGYe09w3PyUU4XLrDn2fHy9X5eJIFUjVDt89U/htmlpresent)).
- Feet stay where they stand. When a foot lifts, find its landing place, refuse steep or blocked spots, look again half way.
- Mathematics carries it over the ground; **the great poses and the looks are made by hand**. They say so themselves.
- For legs in Three.js: the built-in [CCDIKSolver](https://threejs.org/docs/pages/CCDIKSolver.html), or a [small two-bone solution](https://github.com/Aditya02git/Leg-IK_In_ThreeJS_With_Rapier) (MIT). Spines, tails and necks: a chain where every link follows the one before it, as in our [cloth](../../runtime/cloth.js).
- Every body with a new number of legs costs a new skeleton and all new movement. Monster Hunter avoids spiders for that reason ([Vice](https://vice.com/en/article/the-developers-of-monster-hunter-explain-what-its-like-to-build-monsters)). Two-legged bosses can use everything this engine has.

## Camera

- Keep **both** in the picture; go back and a little down when the boss is big. Too high makes it small, too low hides distances.
- Never close to the hero's shoulder in a fight. What cannot be seen cannot be fair.
- Move the camera only when needed, softly, and never against the player's hand.
- Special angles only while the player has nothing to do: entrance, change of phase, last blow.

## Entrance, end, music

- Show it **before** the fight: a shadow, a sound, what it did to others.
- Entrance under eight seconds, skippable from the second try (ours). One gesture that says who it is. Then the name.
- Music in three parts, one for each phase, changing on a bar line; more in [sound](sound.md).
- **The end belongs to the feeling, not to the reward.** Shadow of the Colossus plays mourning music when you win, and the team first took it for a mistake ([Ueda](https://gamedeveloper.com/design/fumito-ueda-on-weaving-empathy-into-victory-in-i-shadow-of-the-colossus-i-)).

## Staging a duel, as in Ghost of Tsushima

Their director splits every duel in two: the calm before, and the fight ([interview](https://comicbook.com/gaming/news/ghost-of-tsushima-nate-fox-interview-duels)).

1. You see the other one waiting, alone, in a ring that nature has drawn.
2. A few words. Then nobody speaks. Then both draw, slowly.
3. **At certain points the blades lock**, face to face, and one says why they are fighting. It was built for the story; that one can breathe is a gift.
4. No tricks and no tools, only the sword.
5. **One strong picture for each duel**: red spider lilies, autumn leaves, falling water, floating lanterns, snow. One plant or one weather, never five.
6. Mist, empty space and a sound of its own before anything happens.

It costs little and does more for a boss than another attack.

## Famous fights and what to take from each

| Fight | Question | Take this |
|---|---|---|
| Genichiro (Sekiro) | can you stay and parry? | punishes healing with an arrow; his lightning can be struck back at him |
| Lady Butterfly | can you keep a rhythm? | she lets two cuts through and parries the third: the fight teaches its beat |
| Owl, Father | can you wait? | a slow blow that turns into another if you dodge too early; he uses *your* counter on you |
| Guardian Ape | can you change? | false victory, second body, other rules |
| Demon of Hatred | can you read a giant? | one leg to stay close to; fire says where not to be |
| Isshin | everything | sword, then spear and gun, then lightning: the final exam |
| Divine Dragon | can you use the place? | a fight that is a painting; lightning trees are your weapon |
| Raiden Shogun (Genshin) | can you find the safe spot? | a timer that everyone sees filling up |
| Signora | cold or hot? | the phase turns the danger round; lamps in the arena cure it |
| Maguu Kenki | which one is real? | a ghost repeats the blow; second sword appears in phase two |
| Ganryu, Rasho-gan (Onimusha 2026) | which answer fits? | long circling before the first cut; shoot what it is holding |
| Mantis Lords (Hollow Knight) | do you *really* know these three moves? | first one, then two together, with the same three moves. A new fight for free ([wiki](https://hollowknight.wiki.fextralife.com/Mantis+Lords)) |
| Pontiff Sulyvahn (Dark Souls 3) | can you read two? | his ghost makes every move half a beat *before* him: twice the danger, and also a warning |
| Rellana (Elden Ring) | when is it my turn? | quick blows mean more will come, a slow one means it is over. One rule for the whole fight |
| Lady Maria (Bloodborne) | the same dance, wider | same moves in all phases, first steel, then blood, then fire behind the blade |
| Kasha (Nioh 2) | where can I still stand? | its wheels leave fire; the boss redraws the floor |
| Malenia (Elden Ring) | can you avoid *everything*? | heals herself when she hits, even on a shield. Exciting, and the most hated rule of all |
| Takezo (Ghost of Yotei) | are you ready for the whole game? | a hidden, optional, nearly impossible one |

Full tables with every blow, sign and answer: [notes/bossfights.md](notes/bossfights.md), [notes/bosses3.md](notes/bosses3.md), [notes/bosses4.md](notes/bosses4.md), [notes/extra.md](notes/extra.md), [notes/latest.md](notes/latest.md).
Learn what they teach. **Never copy a boss, its moves in order, its music or its look.**

## Boss sheet, to fill in

```
Name, one word:                       The word turned round (phase 2):
Question (skill):                     Taught before by:
Picture (outline in one sentence):    Moment people will tell:
Place, light, weather:                What in the place takes part:
Health in player's blows:             Balance: how many good parries break it:

| Blow | Range | Sign: body / sound / shape | Sign s | Blow s | Rest s | Answer | Damage % | Weight near/mid/far | Cooldown |

Strings that share an opening:
It answers when I: heal / stand behind / parry 3x / stay away:
Gift (slow blow for the one-cut counter):
Phase 2: what turns round:            Phase change: gesture, sound:
Entrance (s):   Name shown:           End: last blow, last word, what stays in the world:
Body: which skeleton, how many new movements:
Cost: triangles, draw calls, effects at once:
```

## Test it

1. **Black outline** at the real distance: do I know it?
2. **Grey picture**: do I see the danger?
3. **No sound**, then **eyes half closed**: do I still know when?
4. One new person fights once and then names three signs. If not, the signs are weak.
5. A robot plays a thousand fights with fixed dice: how long, which blow kills most, which is never used, does anything hang?
6. Beat it without being hit once. Team Ninja calls a boss fair when a tester can win without armour (a quotation of [this interview](https://gamedeveloper.com/design/-i-nioh-i-director-makes-a-case-for-designing-difficult-games)).
7. Write down in which phase people die. A heap in one place is a fault.

## Free help, with licences

| What | Licence | Worth reading for |
|---|---|---|
| [The Lost Storm](https://github.com/marginsystems/the-lost-storm) (Three.js) | MIT, assets apart | the whole fight runs without graphics, so robots can test it; warning shapes on the ground in one shader |
| **[Shinobi Duel](https://github.com/StarKnightt/shinobi-duel)** (Three.js) | MIT, people from Mixamo | the best browser boss we know; read [our page](games-to-study.md) first |
| [Rotten Souls](https://github.com/igorjohn/rotten-souls) (Three.js, WebGPU) | MIT | a boss that fits into 12 kB |
| [annihilate](https://github.com/gonnavis/annihilate) (Three.js) | MIT | states of fighter and enemy as diagrams; launchers and air combos. Not touched since 2023 |
| [Unreal Melee Combat System](https://github.com/georgehuan1994/Unreal-Melee-Combat-System) | MIT, 958 MB, **read the README only** | blade traced from hilt to tip, each enemy hit once per swing |
| [Knight's Waltz](https://github.com/saomin0317/knight-duel) (Three.js) | **GPL-3.0: do not copy code** | swords as real weights |
| [Readable DS Lua and friends](https://github.com/katalash/DSLuaDecompiler) | tools for looking into a game you own | reading only. The scripts themselves belong to FromSoftware |
| [Quaternius monsters](https://quaternius.itch.io/lowpoly-animated-monsters) | CC0 | stand-ins while the fight is in grey boxes |

The Sketchfab page of Quaternius' larger pack carries two licences that contradict each other and a "no AI" mark. Take it from the maker's own site, or leave it.
