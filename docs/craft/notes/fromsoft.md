# How FromSoftware enemies think

> Summed up by a Gemini worker from saved web pages on 25 December 2026, and only spot-checked. Links stand behind the facts: open them before you build on a number.

## How FromSoftware Enemy and Boss AI Is Built

FromSoftware’s enemy and boss logic is built as a pushdown automaton (a stack of states) rather than a planner or behavior tree [https://bittide.aicompass.dev/article/dcc29290-7ba6-4dd2-bbab-e6f4bb84f34b?locale=en]. Each state, called a Goal, is an immutable table of callbacks that can take parameters and read or write actor data [https://bittide.aicompass.dev/article/dcc29290-7ba6-4dd2-bbab-e6f4bb84f34b?locale=en]. A level designer assigns each actor a root "Top Level Goal" (for example, passive or combat), while the currently executing Goal sits at the active end of the stack [https://bittide.aicompass.dev/article/dcc29290-7ba6-4dd2-bbab-e6f4bb84f34b?locale=en]. Every frame, updating a Goal returns `Continue` (keep stack), `Success` (pop this Goal), or `Failure` (pop this Goal and unwind sibling sub-goals back to its parent) [https://bittide.aicompass.dev/article/dcc29290-7ba6-4dd2-bbab-e6f4bb84f34b?locale=en]. The article notes two caveats: scripts logically push sub-goals as a queue even though the explanation uses a stack, and the author is unsure whether only the top Goal updates or active Goals update recursively [https://bittide.aicompass.dev/article/dcc29290-7ba6-4dd2-bbab-e6f4bb84f34b?locale=en].

Decision-making lives mostly in the `activate` callback, which runs when a Goal first updates and again whenever all its sub-goals finish [https://bittide.aicompass.dev/article/dcc29290-7ba6-4dd2-bbab-e6f4bb84f34b?locale=en]. Battle Goals pick an action function via weighted random selection, using a per-actor RNG and adjusting weights dynamically by target distance, HP thresholds, random rolls, and cooldown checks against the actor’s last-played animation timers [https://bittide.aicompass.dev/article/dcc29290-7ba6-4dd2-bbab-e6f4bb84f34b?locale=en]. In the article’s *illustrative* boss snippet (not extracted game tables; comparison symbols were stripped in the saved copy), range thresholds sit at `6.0` and `1.5`, an approach triggers at `2.0`, a combo extends on a `0.2` roll, and example cooldowns zero out R1 for `8.0` seconds and R2 for `10.0` seconds [https://bittide.aicompass.dev/article/dcc29290-7ba6-4dd2-bbab-e6f4bb84f34b?locale=en].

For instant reactions, Goals define an `interrupt` callback that bubbles up from the active Goal to its parents until one returns `true` to consume the event [https://bittide.aicompass.dev/article/dcc29290-7ba6-4dd2-bbab-e6f4bb84f34b?locale=en]. Dynamic spatial watch regions on actors also fire interrupts when players move behind or under a boss [https://bittide.aicompass.dev/article/dcc29290-7ba6-4dd2-bbab-e6f4bb84f34b?locale=en]. As a concrete example, the Bell Bearing Hunter detects spell casting or item use and has an 85% chance to cancel its current action and attack [https://bittide.aicompass.dev/article/dcc29290-7ba6-4dd2-bbab-e6f4bb84f34b?locale=en].

Goals also carry a lifetime in seconds to escape stuck states, and child progress can extend a parent’s lifetime [https://bittide.aicompass.dev/article/dcc29290-7ba6-4dd2-bbab-e6f4bb84f34b?locale=en]. Instead of named blackboards, actors store an indexed array of floats reset by `Initialise` [https://bittide.aicompass.dev/article/dcc29290-7ba6-4dd2-bbab-e6f4bb84f34b?locale=en]. Aggro and targeting happen outside these scripts, heavy Goals like `Attack` and `MoveToSomewhere` are likely C++, and AI is split between shared "logic" scripts and bespoke "battle" scripts [https://bittide.aicompass.dev/article/dcc29290-7ba6-4dd2-bbab-e6f4bb84f34b?locale=en]. Execution is animation-driven: Goals request PlayStation-style animation IDs shifted by a per-actor offset (allowing moveset swaps), while animation events carry hitboxes, projectiles, effects, and faster combo-link windows [https://bittide.aicompass.dev/article/dcc29290-7ba6-4dd2-bbab-e6f4bb84f34b?locale=en]. Encounter scripting uses a separate, restricted custom VM [https://bittide.aicompass.dev/article/dcc29290-7ba6-4dd2-bbab-e6f4bb84f34b?locale=en]. In Dark Souls 3 modding, Lua alone cannot set specific targets or read attack-timing events; modders pair Lua with Emevd scripts (triggers, targeting, TAE timing listeners) and Msb waypoints [https://github.com/TuriansNotBad/NPCs_vs_DS3].

**Disagreement on scripting language:** The Elden Ring article calls FromSoftware’s AI scripts Havok Script (a discontinued Lua dialect) [https://bittide.aicompass.dev/article/dcc29290-7ba6-4dd2-bbab-e6f4bb84f34b?locale=en], whereas DSLuaDecompiler states that AI scripts in almost all FromSoftware games use Lua 5.0, and HavokScript (`.hks`) is used for character control logic in Bloodborne, Dark Souls 3, Sekiro, and Elden Ring [https://github.com/katalash/DSLuaDecompiler].

## Algorithm Pseudocode (Rebuild Guide)

This captures the pushdown automaton pattern described in the Elden Ring breakdown [https://bittide.aicompass.dev/article/dcc29290-7ba6-4dd2-bbab-e6f4bb84f34b?locale=en]:

```text
state Actor:
 stack = [Goal(topLevelBattle)] // each Goal has lifetime, params, subgoalQueue
 floats[] // indexed actor memory, cleared on Initialise
 lastPlayed[animId] // timestamps for cooldown checks
 rng // per-actor PRNG

function tick(actor, dt):
 g = top(actor.stack)
 if g.subgoalQueue is empty and not g.activeStarted:
 g.activate(actor) // also called again after children finish
 g.activeStarted = true
 g.lifetime -= dt
 if g.lifetime <= 0:
 pop(actor.stack); return

 status = g.update(actor, dt) // leaf goals drive animations / movement
 if status == SUCCESS:
 pop(actor.stack)
 else if status == FAILURE:
 popThroughParent(actor.stack, g.parent)

function onEvent(actor, event): // item use, spell cast, damage, watch zone
 for g in reverse(actor.stack): // bubble active -> root
 if g.interrupt(actor, event) == true:
 break // handler may clearSubgoals() and push reaction

function battleActivate(actor):
 d = distanceToTarget(actor)
 weights = pickBandWeights(d) // e.g. far, mid, close bands
 adjustForHpAndRng(weights, actor)
 for each action i:
 if now - actor.lastPlayed[action.animId] < action.cooldown:
 weights[i] = 0
 chosen = weightedRandomChoice(actor.rng, weights)
 chosen(actor) // pushes queued sub-goals (approach, combo hits)
```

## How Other Designs Compare (and Disagree)

Monster Hunter World uses `THKLst` tables mapping situations to `THK` instruction files (Behemoth’s list has 72 entries) rather than a resumable Goal stack [https://github.com/Ezekial711/MonsterHunterWorldModding/wiki/Monster-AI-Editing-Tutorial]. Whenever an interrupt or status switch occurs, execution jumps straight to node 0 of the new `THK` with no return point [https://github.com/Ezekial711/MonsterHunterWorldModding/wiki/Monster-AI-Editing-Tutorial]. State lives in 21 registers (19 regular, 2 extended), and each node must explicitly jump to another node or stall [https://github.com/Ezekial711/MonsterHunterWorldModding/wiki/Monster-AI-Editing-Tutorial]. Capcom’s typical template checks incidentals, runs a target controller (including cheap shots on stunned players), handles flight/aura states, picks an action range, checks enraged/fatigued state, and commits to a combo rarely interrupted by distance changes [https://github.com/Ezekial711/MonsterHunterWorldModding/wiki/Monster-AI-Editing-Tutorial]. Actions wrap `On_Execute`, `On_Update`, and `On_End` hooks across animation (LMT), collision (COL), executable, and shell (SHLP) data; calling unintended actions can crash the game [https://github.com/Ezekial711/MonsterHunterWorldModding/wiki/Monster-AI-Editing-Tutorial].

In *FireFight*, Cody Olivier replaced brittle per-attack behavior subtrees with a timer decorator plus a Random Selector that shuffles attack leaves and runs the first one whose conditions pass [https://gamedeveloper.com/programming/using-behavior-trees-to-create-retro-boss-ai]. That avoids checking every criterion every frame and isolates single attacks for testing [https://gamedeveloper.com/programming/using-behavior-trees-to-create-retro-boss-ai]. By contrast, the Elden Ring analysis argues a stack automaton beats behavior trees (frequent top-down re-evaluation) and planners like GOAP, STRIPS, or HTN (expensive search) on speed and designer control [https://bittide.aicompass.dev/article/dcc29290-7ba6-4dd2-bbab-e6f4bb84f34b?locale=en].

## How Others Read the Scripts

- **DSLuaDecompiler:** Converts Lua 5.0 and HavokScript bytecode into an AST-like intermediate representation across multiple passes, partitioning each function into basic blocks in a control flow graph (CFG) and applying SSA form (labeled single static analysis in the README) to reconstruct expressions, locals, `if` blocks, and loops; upvalues resolve late [https://github.com/katalash/DSLuaDecompiler].
- **FromSoft modding references:** The Elden Ring breakdown relies on existing extracted scripts, chiefly `https://eladidu.github.io/readable-ds-lua/` [https://bittide.aicompass.dev/article/dcc29290-7ba6-4dd2-bbab-e6f4bb84f34b?locale=en]. NPCs_vs_DS3 splits work across Lua logic/battle files, Emevd scripts, and Msb waypoints [https://github.com/TuriansNotBad/NPCs_vs_DS3].
- **Monster Hunter World tooling:** `ABCompiler.exe` decompiles `.thklst`/`.thk` projects into `.fand`/`.nack` files; project mode is mandatory to preserve cross-file links [https://github.com/Ezekial711/MonsterHunterWorldModding/wiki/Monster-AI-Editing-Tutorial]. Flags `-analyze`, `-keepRegisters`, and `-indeShow` report orphan nodes, per-THK register reads/writes, and used actions [https://github.com/Ezekial711/MonsterHunterWorldModding/wiki/Monster-AI-Editing-Tutorial].

## What Miyazaki and Combat Designers Say

Hidetaka Miyazaki frames difficulty around fairness and learning rather than raw tuning: when players die, they should grasp why and feed that lesson into the next try [https://gameinformer.com/interview/2024/06/24/from-softwares-hidetaka-miyazaki-discusses-his-approach-to-difficulty]. He designs stages closely to guide players holding fragmented information and preserve tension and surprise, while admitting some players disagree on fairness and skilled players routinely beat expected walls [https://gameinformer.com/interview/2024/06/24/from-softwares-hidetaka-miyazaki-discusses-his-approach-to-difficulty]. In his *Edge* interview, he emphasizes pacing and rhythm so open-world events do not collide, notes player freedom drove debug/QA delays, and credits procedural systems with roughly 80% of repetitive vegetation placement before artist polish [https://www.gamesradar.com/elden-ring-fromsoftware-hidetaka-miyazaki-interview]. That piece also notes Elden Ring’s removal of fog-gate contrivances in open-field boss intros like Flying Dragon Agheel [https://www.gamesradar.com/elden-ring-fromsoftware-hidetaka-miyazaki-interview].

Mike Birkhead (Vigil Games) adapts five Disney animation principles to bosses [https://gamedeveloper.com/design/opinion-boss-design---tips-from-a-combat-designer]:
1. **Anticipation:** Wind-ups need distinct, non-overlapping visual and audio reads; similar claw motions (80-frame raise vs. 60-frame pullback) blur together in peripheral vision [https://gamedeveloper.com/design/opinion-boss-design---tips-from-a-combat-designer].
2. **Staging:** Show only what matters and visibly gate inactive interactables (e.g., railing around Scylla’s crane wheel until she falls prone) [https://gamedeveloper.com/design/opinion-boss-design---tips-from-a-combat-designer].
3. **Timing:** Wind-ups help only up to roughly 2 seconds (1–1.5 seconds is optimal); beyond that players count rather than react by feel [https://gamedeveloper.com/design/opinion-boss-design---tips-from-a-combat-designer]. Vulnerability windows ("holds") must fit at least one full player combo plus travel time [https://gamedeveloper.com/design/opinion-boss-design---tips-from-a-combat-designer].
4. **Exaggeration:** Spectacle should feel deadlier than the damage actually dealt [https://gamedeveloper.com/design/opinion-boss-design---tips-from-a-combat-designer].
5. **Appeal:** Weak points should look inviting rather than spiky or threatening, like the *DMC4* frog’s exposed tongue [https://gamedeveloper.com/design/opinion-boss-design---tips-from-a-combat-designer].

**Design tension:** Birkhead favors making players feel hammered without dying frequently [https://gamedeveloper.com/design/opinion-boss-design---tips-from-a-combat-designer], whereas Miyazaki treats player death as a central feedback loop [https://gameinformer.com/interview/2024/06/24/from-softwares-hidetaka-miyazaki-discusses-his-approach-to-difficulty] backed by harsh punish interrupts like the Bell Bearing Hunter’s 85% heal/cast counter [https://bittide.aicompass.dev/article/dcc29290-7ba6-4dd2-bbab-e6f4bb84f34b?locale=en].

## What to Copy for a Browser Samurai Game

1. Use a tiny Goal stack (PDA) where `Failure` unwinds queued combo follow-ups back to the parent battle Goal.
2. Split reusable movement/aggro logic from per-enemy battle scripts.
3. Choose moves by distance band weights, HP phase, per-actor RNG, and per-move cooldowns stored as timestamps.
4. Add a short `lifetime` timeout on every Goal so stuck states self-recover.
5. Bubble interrupts (player heals, heavy charges, getting behind the enemy) up the stack with a tunable punish probability.
6. Put spatial watch zones behind and beside bosses to trigger quick turn-around or sweep attacks.
7. Drive hitboxes, VFX, and combo-cancel windows from animation timestamps instead of AI loops.
8. Add a debug mode or criteria override that isolates one attack at a time, like *FireFight*’s Random Selector pattern.
9. Keep wind-ups visually and aurally distinct, aiming for 1–1.5 s on heavy telegraphs and never past 2 s without a deliberate reason.
10. Guarantee recovery windows long enough for travel plus at least one full player combo, so every death teaches a readable lesson.

## Best Pages

- `https://bittide.aicompass.dev/article/dcc29290-7ba6-4dd2-bbab-e6f4bb84f34b?locale=en` (source L1–L217): Best breakdown of FromSoftware’s Goal stack, `activate`, weights, cooldowns, interrupts, timeouts, and float storage.
- `https://gamedeveloper.com/design/opinion-boss-design---tips-from-a-combat-designer` (source L1–L133): Best practical boss combat tuning (reads, staging, 1–1.5 s / 2 s timing, holds, exaggeration, appeal).
- `https://gamedeveloper.com/programming/using-behavior-trees-to-create-retro-boss-ai` (source L1–L134): Best minimal alternative pattern (timer + Random Selector for testable condition-based attacks).
- `https://github.com/katalash/DSLuaDecompiler` (source L1–L81): Clarifies Lua 5.0 vs. HavokScript split and explains how FromSoftware bytecode is decompiled via IR/CFG/SSA.
- `https://github.com/Ezekial711/MonsterHunterWorldModding/wiki/Monster-AI-Editing-Tutorial` (source L1–L224): Great comparison showing non-stack `THK` AI, 21 registers, project-mode decompilation, and action hooks (saved file ends mid-sentence at line 224).
- `https://gameinformer.com/interview/2024/06/24/from-softwares-hidetaka-miyazaki-discusses-his-approach-to-difficulty` (source L1–L141): Miyazaki’s clearest statement on fair, understandable deaths and level-guided tension.
- `https://github.com/TuriansNotBad/NPCs_vs_DS3` (source L1–L64): Shows where DS3 Lua stops and Emevd/TAE/Msb take over.
- `https://www.gamesradar.com/elden-ring-fromsoftware-hidetaka-miyazaki-interview` (source L1–L181): High-level world pacing, Agheel open-field staging, QA delays, and 80% procedural vegetation (saved file ends mid-word at line 181).

*(Read-only digest completed directly from the 8 saved files; no files modified and no shell or web tools used.)*
