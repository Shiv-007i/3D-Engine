# Makers of action games on their principles

> Summed up by a Gemini worker from saved web pages on 25 December 2026, and only spot-checked. Links stand behind the facts: open them before you build on a number.

### Scope and Missing Topics

This digest draws strictly from eight saved interviews and features covering *Devil May Cry 5*, *Dragon's Dogma 2*, *Bayonetta 2*, *Nier Automata*, *Star Wars Jedi: Fallen Order*, *Assassin's Creed Valhalla*, *Sifu*, and *Onimusha: Way of the Sword*. Four topics mentioned in the prompt are absent from these pages: Hideki Kamiya is never named (the *Bayonetta* piece interviews *Bayonetta 2* director Yusuke Hashimoto and mentions producer Atsushi Inaba) [https://gamedeveloper.com/design/-i-bayonetta-i-s-combat-design-philosophy-creating-a-direct-link-to-your-brain], *Hi-Fi Rush* is never mentioned, animation canceling is never explained as a mechanic, and camera systems are never directly discussed beyond limiting attacks from off-screen enemies [https://gamesradar.com/four-veteran-combat-designers-on-how-to-make-a-battle-system-memorable].

---

### Responsiveness, Framerate, and Feedback

Yusuke Hashimoto treats responsiveness as the top priority for *Bayonetta* and *Bayonetta 2*, aiming for zero gap between player intent and onscreen action [https://gamedeveloper.com/design/-i-bayonetta-i-s-combat-design-philosophy-creating-a-direct-link-to-your-brain]. He ties that responsiveness directly to maintaining 60 frames per second and relies on battle programmer Don-san to balance how a move feels against how cleanly it reads visually [https://gamedeveloper.com/design/-i-bayonetta-i-s-combat-design-philosophy-creating-a-direct-link-to-your-brain].

Hideaki Itsuno likewise defines a good-feeling game by expected response: a character should stop or jump immediately on command, and every button press should produce clear visual and audio feedback [https://kotaku.com/devil-may-cry-5s-director-tells-us-how-they-made-combat-1833642299]. To sell impact even on brief animations, Itsuno borrows hit-stop from the 1986 Famicom baseball game *Famista* and *Super Street Fighter II Turbo*, holding key contact frames slightly longer so a sword slash or punch feels heavy [https://kotaku.com/devil-may-cry-5s-director-tells-us-how-they-made-combat-1833642299].

Itsuno traces Capcom's action craft to arcade roots (he joined in 1994): spectators watching another player should understand the game and grasp the basics within 3 to 4 minutes after stepping up [https://www.pcgamer.com/au/games/rpg/dragons-dogma-2-director-says-the-secret-ingredient-to-the-sublime-action-combat-in-devil-may-cry-monster-hunter-and-dragons-dogma-is-simple-capcoms-arcade-dna/]. That discipline governs frame timing choices such as how long a punch pulls back, how long it holds straight before recovery, and how deeply legs bend before jumping [https://www.pcgamer.com/au/games/rpg/dragons-dogma-2-director-says-the-secret-ingredient-to-the-sublime-action-combat-in-devil-may-cry-monster-hunter-and-dragons-dogma-is-simple-capcoms-arcade-dna/]. Because real-life punches display muscle and tendon tension while game players may wait until the last instant to act, designers must still encode physical tension into attack motion [https://kotaku.com/devil-may-cry-5s-director-tells-us-how-they-made-combat-1833642299].

---

### Readability, Animation Craft, and a Disagreement on *Sifu*

In *Sifu*, the hero trains for 8 years to face 5 bosses in one life, aging on each defeat instead of dying outright; the Digital Trends reviewer finished in 30 hours [https://digitaltrends.com/gaming/sloclap-sifu-animation-interview]. Sloclap chose pak mei kung fu for speed, explosivity, and grounded combat—feet stay down except for kicks, with no jumping [https://digitaltrends.com/gaming/sloclap-sifu-animation-interview]. Because pak mei consultant Benjamin can land 9 strikes in under 1 second—too fast for viewers to parse—animation director Kevin Roger slowed moves down for readability while keeping authenticity [https://digitaltrends.com/gaming/sloclap-sifu-animation-interview].

**Where two pages disagree:** The two *Sifu* articles give conflicting accounts of both move count and animation method. Digital Trends reports roughly 200 movements documented on video and explicitly says they were keyframed rather than motion-captured, restricting mocap to rare synchronized-contact takedowns and finishers so designers can tune attack speeds around gameplay constraints [https://digitaltrends.com/gaming/sloclap-sifu-animation-interview]. GamesRadar instead reports about 160 moves for the protagonist alone and describes Roger saying Sloclap post-animates real-life performance capture data, syncing motion and adding impact because actors do not actually strike each other [https://www.gamesradar.com/sifu-developers-talk-about-its-160-moves-each-was-designed-for-a-particular-situation]. Consultant Benjamin Colussi also improvised edits during sessions, such as turning a stabbing finisher into a throat cut [https://www.gamesradar.com/sifu-developers-talk-about-its-160-moves-each-was-designed-for-a-particular-situation].

---

### Enemies, Hidden Tricks, Timing Windows, and Partial Success

Several veterans rely on unannounced systems to keep crowds fair and readable [https://gamesradar.com/four-veteran-combat-designers-on-how-to-make-a-battle-system-memorable]:

- **Attack throttling and positioning:** Gareth Glover (*Assassin's Creed Valhalla*) manages how many enemies attack, where they stand, and when they swing [https://gamesradar.com/four-veteran-combat-designers-on-how-to-make-a-battle-system-memorable]. Takahisa Taura (*Nier Automata*) likewise enforces a hard cap on simultaneous attackers [https://gamesradar.com/four-veteran-combat-designers-on-how-to-make-a-battle-system-memorable].
- **Off-screen restraint and forgiving hitboxes:** Both Itsuno and Taura restrict attacks from off-screen enemies [https://gamesradar.com/four-veteran-combat-designers-on-how-to-make-a-battle-system-memorable]. *Devil May Cry 5* also tunes dodge hit detection, while *Nier Automata* lets attacks catch enemies even without manual lock-on and switches background music automatically into combat [https://gamesradar.com/four-veteran-combat-designers-on-how-to-make-a-battle-system-memorable].
- **Frames, slow motion, and parry windows:** Jason de Heras (*Star Wars Jedi: Fallen Order*) warns that overly generous invulnerability frames make enemy behavior meaningless [https://gamesradar.com/four-veteran-combat-designers-on-how-to-make-a-battle-system-memorable]. His team tuned the parry window down to milliseconds against fast enemy swings and slowed time on successful parries to clarify rhythm [https://gamesradar.com/four-veteran-combat-designers-on-how-to-make-a-battle-system-memorable].
- **Graded success:** Instead of *Devil May Cry 4*'s binary pass/fail MAX-Act sword rev, *Devil May Cry 5* awards partial charge for mistimed presses and lets players spend orbs to revive mid-fight [https://kotaku.com/devil-may-cry-5s-director-tells-us-how-they-made-combat-1833642299].
- **Outside-system integration:** Taura merges combat with presentation—advancing story during fights, syncing boss attacks to music, and letting enemy hits damage the UI [https://gamesradar.com/four-veteran-combat-designers-on-how-to-make-a-battle-system-memorable]. *Onimusha: Way of the Sword* ties boss design to location lore: Yasui Konpiragu Shrine's fate-severing myth informs Rasho-gan's red threads, giant shears sword, and harvested limbs and eyes [https://www.rpgsite.net/interview/21046-onimusha-way-sword-interview-combat-difficulty-history-musashi].

---

### Swordplay, Controls, Environment, and Character

After a 20-year gap between mainline entries, *Onimusha: Way of the Sword* director Satoru Nihei and 30-year Capcom veteran Hiroshi Yugen set out to turn past cutscene action into playable combat, studying Edo-period swordsmanship, sword fight choreographers, Kurosawa films with Toshirō Mifune, and the 1950s *Samurai Trilogy* [https://gameinformer.com/exclusive-feature/2026/08/05/how-capcom-reinvented-and-updated-onimushas-combat-in-way-of-the-sword].

The returning *Issen* counter requires striking at the exact moment an enemy attacks, killing small mobs instantly and dealing heavy damage to larger foes [https://gameinformer.com/exclusive-feature/2026/08/05/how-capcom-reinvented-and-updated-onimushas-combat-in-way-of-the-sword]. Because older games' *Issen* flashed past too quickly to parse, *Way of the Sword* makes it more grounded and readable with roughly 10 angle-based variations, alongside Chain *Issen* and Blade Barrage [https://gameinformer.com/exclusive-feature/2026/08/05/how-capcom-reinvented-and-updated-onimushas-combat-in-way-of-the-sword]. Blocking supports dozens of directional animations—including high-behind, mid-behind, low-behind, high-left, and mid-high side—rather than pivoting in place [https://gameinformer.com/exclusive-feature/2026/08/05/how-capcom-reinvented-and-updated-onimushas-combat-in-way-of-the-sword].

Two control layouts serve different habits: default Aggressive maps main attacks to face buttons and block to Square, while Defensive moves block to L1 for easier parrying [https://gameinformer.com/exclusive-feature/2026/08/05/how-capcom-reinvented-and-updated-onimushas-combat-in-way-of-the-sword]. Environmental weapons drawn from old action movies include tatami mats flipped to block arrows or kicked at foes, carts pushed into crowds, and heavy stage props lifted via Oni strength [https://www.rpgsite.net/interview/21046-onimusha-way-sword-interview-combat-difficulty-history-musashi]. Character emotion also shapes movesets: in *DMC5*, Nero's anger (*kuyashii*) drives reckless charges, Dante embodies focused curiosity, and V plays calculatedly [https://kotaku.com/devil-may-cry-5s-director-tells-us-how-they-made-combat-1833642299].

---

### Structure, Tutorials, and Difficulty

*DMC5* finalized core combat first so levels, story, and puzzles could fit around it without costly rewrites [https://gamesradar.com/four-veteran-combat-designers-on-how-to-make-a-battle-system-memorable]. *Nier Automata* similarly built an orthodox combat core quickly, then layered distinguishing themes over it [https://gamesradar.com/four-veteran-combat-designers-on-how-to-make-a-battle-system-memorable]. Itsuno treats tutorials like riding a bicycle, spreading basics step by step without breaking tension; de Heras introduces moves only when immediately useful; Taura embeds them in story [https://gamesradar.com/four-veteran-combat-designers-on-how-to-make-a-battle-system-memorable].

For pacing, *DMC5* withholds Nero's Devil Trigger until the narrative climax after earlier defeats [https://kotaku.com/devil-may-cry-5s-director-tells-us-how-they-made-combat-1833642299], whereas open-world *Dragon's Dogma 2* uses subtle clue trails for observant players [https://www.pcgamer.com/au/games/rpg/dragons-dogma-2-director-says-the-secret-ingredient-to-the-sublime-action-combat-in-devil-may-cry-monster-hunter-and-dragons-dogma-is-simple-capcoms-arcade-dna/]. On *Onimusha*'s demo, producer Akihito Kadowaki noted Capcom made zero difficulty adjustments after feedback because the demo unlocks later-game moves in an early zone, while release ships multiple difficulty tiers [https://www.rpgsite.net/interview/21046-onimusha-way-sword-interview-combat-difficulty-history-musashi]. Switch 2 development prioritized matching PS5 and Steam feel across TV and portable play [https://www.rpgsite.net/interview/21046-onimusha-way-sword-interview-combat-difficulty-history-musashi].

---

### What to copy for a browser samurai game

1. Lock combat logic and rendering to a crisp 60 fps target so inputs feel immediate.
2. Add brief hit-stop frames plus synchronized visual and audio cues on sword hits.
3. Explicitly tune windup, active hold, and recovery frames instead of uniform attack speed.
4. Keep strikes slower than real speed when needed so players can read swings clearly.
5. Cap how many enemies can attack simultaneously and suppress attacks from off-screen foes.
6. Slow time briefly on a successful parry and tune parry/dodge windows in milliseconds—forgiving, not trivial.
7. Reward near-miss timing with partial benefit (like half charge or reduced chip) instead of binary failure.
8. Include directional block stances and one high-risk simultaneous counter (like *Issen*) with distinct angle visuals.
9. Let players interact with stage props (mats, carts, arrows) as quick tactical weapons.
10. Offer two simple input layouts—offense-first and dedicated block/parry—and make controls graspable within 3 to 4 minutes.

---

### Best pages

- **https://gamesradar.com/four-veteran-combat-designers-on-how-to-make-a-battle-system-memorable**: Best single overview of hidden enemy tricks, off-screen rules, millisecond parry tuning, action-first production, and tutorials.
- **https://kotaku.com/devil-may-cry-5s-director-tells-us-how-they-made-combat-1833642299**: Best for hit-stop, physical tension, visual/audio feedback, non-binary success (*MAX-Act*), and emotion-matched movesets.
- **https://gameinformer.com/exclusive-feature/2026/08/05/how-capcom-reinvented-and-updated-onimushas-combat-in-way-of-the-sword**: Most directly relevant to samurai duels—*Issen* variations, multi-angle blocking, and Aggressive vs. Defensive controls.
- **https://digitaltrends.com/gaming/sloclap-sifu-animation-interview**: Explains readability trade-offs (9 strikes/sec slowed down) and keyframing for gameplay timing control.
- **https://www.rpgsite.net/interview/21046-onimusha-way-sword-interview-combat-difficulty-history-musashi**: Covers environmental combat props, lore-driven boss silhouettes, difficulty tiers, and demo balancing.
- **https://www.pcgamer.com/au/games/rpg/dragons-dogma-2-director-says-the-secret-ingredient-to-the-sublime-action-combat-in-devil-may-cry-monster-hunter-and-dragons-dogma-is-simple-capcoms-arcade-dna/**: Sharpest summary of arcade onboarding (3–4 minutes), frame-phase timing, and linear vs. open-world pacing.
- **https://gamedeveloper.com/design/-i-bayonetta-i-s-combat-design-philosophy-creating-a-direct-link-to-your-brain**: Short note linking 60 fps responsiveness to tight designer-programmer iteration.
- **https://www.gamesradar.com/sifu-developers-talk-about-its-160-moves-each-was-designed-for-a-particular-situation**: Brief counterpoint on *Sifu*'s ~160 situational moves, performance-capture post-animation, and improvised finishers.
