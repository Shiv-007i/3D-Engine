# Sound and music of a sword fight

Makers say a hit is 40 to 50 % sound. Nobody measured that, but switch the sound off and try. **(ours)** marks our own judgement.

**Need sounds now?** [`runtime/sound.js`](../../runtime/sound.js) makes steps, blasters, hits, metal, glass, wind and rain from numbers. Good enough for a small game; for swords and close combat take recordings, below.

## Rules

1. **On the very first picture.** Three pictures late, and it is a second event ([GameDesignerX](https://gamedesignerx.com/blog/hit-feedback-in-frames-designing-impact-with-hit-stop-shake-and-knockback)).
2. **Never one sound.** Air, metal, body, and a tail, as separate sounds. Vary the pitch by about 5 % each time.
3. **Miss, block, parry, wound** must be told apart with closed eyes.
4. **Sound goes on while the picture stops.** That is why the stop feels heavy and not broken.
5. **Quiet is part of it.** A master's sword is nearly silent, as Tsushima's team heard in a school for drawing the sword; they left out the film *shing* ([A Sound Effect](https://www.asoundeffect.com/ghost-of-tsushima-sound/)).
6. The parry has a sound nothing else has. People will play for it.

7. **The event makes the sound, not the clock.** Play it when foot meets floor, as strong as they meet: `sound.play('land', { strong: speed / 8 })`. Test for the crossing, not for the place, or a slow picture swallows the step.
8. **Watch it without sound first.** Can one say who did what, and what it changed? Cause, contact, release: what flies off afterwards goes its own way and does not stick to the hand.

## How others made them

- **Tsushima**: real blades beaten, scraped and hung up to ring; for flesh, knives through vegetables, fruit and cloth (same article).
- **Onimusha**: real swords sounded weak. They forged a thick, bent one and dragged it over a ribbed iron bar ([PC Gamer](https://www.pcgamer.com/games/action/a-special-weapon-was-forged-to-create-onimusha-way-of-the-swords-brutal-blade-sound-effects-we-wanted-that-very-raw-kind-of-rough-feel/)).
- **Assassin's Creed Shadows**: nothing recorded for it; 8 to 12 layers for each blow, four strengths, a sound for each *pair* of weapons ([A Sound Effect](https://www.asoundeffect.com/assassins-creed-shadows-game-audio/)).
- **Yotei**: when the player picked the right weapon, the same blow carries a special echo. A hint without a word ([A Sound Effect](https://www.asoundeffect.com/ghost-of-yotei-game-audio/)).

**Small version for a browser (ours)**: three swishes, three clashes, two body sounds, one ring, one click of the sheath. Mix them by strength, change pitch and loudness. Ten small files sound like a hundred.

## Three moods

| | Loud | Quiet |
|---|---|---|
| Walking | wind, birds, water | music, own steps |
| Before the fight | one long tone, cloth, breath | birds stop, all at once |
| Fighting | blades, drums | nature |

## Boss music

- Ask first how long the fight takes, and write that long.
- **Three parts for three phases**, changed on a bar line. Or layers that run together: drum, bass, melody, voices; switch them on one by one ([Winifred Phillips](https://www.gamedeveloper.com/game-platforms/hybrid-horizontal-vertical-structure-for-game-music-composers-from-spyder-to-sackboy-gdc-2021-)). Each layer must sound right without the others.
- Ways to rise: more instruments, higher key, faster, drums a hair *before* the beat ([Mack](https://www.gamedeveloper.com/audio/getting-making-game-music-that-fits-classic-genre-series-boss-music)).
- Use the melody of the title or of the place, in minor. The player should recognise whom they are fighting.
- Leave room: too much music breaks concentration ([Slater](https://www.techradar.com/gaming/boss-fights-have-just-got-to-be-badass-saros-composer-explains-how-he-writes-the-super-heavy-incredibly-exciting-boss-themes-and-the-moment-in-the-soundtrack-that-puts-a-huge-smile-on-my-face)).
- Save one instrument for bosses only.
- **Stop the music for the last blow** (ours). Blade, silence, wind.

## Free sounds with no conditions (CC0)

Read the page's own licence once more before you use one.

| | |
|---|---|
| [Weapon on weapon](https://opengameart.org/node/146863) | 48 pairs, ten with a katana, 156 MB in two files |
| [Metallic blades](https://muted.io/metallic-blades) | 21 in studio quality |
| [20 sword sounds](https://opengameart.org/content/20-sword-sound-effects-attacks-and-clashes) | 10 swings, 10 clashes, 300 kB |
| [Weapons and clothes](https://opengameart.org/content/fantasy-weapons-and-apparel-sfx-library) | 126, also belts, boots, sheaths, 13 MB |

Nothing was downloaded; nobody here has listened to them yet. Safari cannot play OGG everywhere; keep an AAC copy ([Knight's Waltz](https://discourse.threejs.org/t/knights-waltz-a-top-down-physics-sword-dueling-game-three-js-rapier-no-game-engine/93523)).
