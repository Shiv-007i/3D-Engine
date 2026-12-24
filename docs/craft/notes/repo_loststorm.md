# Code: The Lost Storm

> Summed up by a Gemini worker from saved web pages on 25 December 2026, and only spot-checked. Links stand behind the facts: open them before you build on a number.

Four saved TypeScript files were reviewed from local paths under : `sim_content_boss-types_ts.txt` (`sim/content/boss-types.ts`), `sim_content_monster-types_ts.txt` (`sim/content/monster-types.ts`), (`sim/world/boss.ts`), and (`sim/world/monsters.ts`). None of these four files contains a licence notice or copyright header, so the repository's licence cannot be determined from them alone [https://github.com/marginsystems/the-lost-storm/blob/HEAD/sim/content/boss-types.ts] (L1–88) [https://github.com/marginsystems/the-lost-storm/blob/HEAD/sim/content/monster-types.ts] (L1–107) [https://github.com/marginsystems/the-lost-storm/blob/HEAD/sim/world/boss.ts] (L1–157) [https://github.com/marginsystems/the-lost-storm/blob/HEAD/sim/world/monsters.ts] (L1–641).

## How Bosses and Enemies Choose Their Next Attack

### Data, Phases, Weights, and Cooldowns
A boss definition holds `title`, `phases`, `poise` (`knockback`), `affinity` (`resists`, `resist`, `weakTo`, `weakness`), `drop`, `firstKill`, `barks` (`aggro`, `death`), `countBreak` (`stagger`, `open`, `damageTaken`), `yields`, and `presence` (`color`, `radius`, `glow`) [https://github.com/marginsystems/the-lost-storm/blob/HEAD/sim/content/boss-types.ts] (L33–88). Each phase declares a health threshold `below`, weighted `skills` (`skill`, `weight`), `barks`, a scripted `measure` list, `beat`, `holds`, `unseal`, an optional `anchor` (`monster`, `radius`), `support`, and `opener` [https://github.com/marginsystems/the-lost-storm/blob/HEAD/sim/content/boss-types.ts] (L5–26).

`phaseAt` walks `boss.phases` in order and picks the last index where the boss's life fraction is at or below `entry.below` [https://github.com/marginsystems/the-lost-storm/blob/HEAD/sim/world/boss.ts] (L20–26). `lifePhase` takes the maximum of `monster.phase` and `phaseAt`, so phases are latched and cannot regress even if the boss heals [https://github.com/marginsystems/the-lost-storm/blob/HEAD/sim/world/boss.ts] (L28–30). When `onHurt` detects a higher phase, it runs `phaseLesson` for every party hero, emits `boss_phase`, plays phase barks, calls `unseal`, queues the last non-null `opener` across the newly entered phases, updates `monster.phase`, resets `measureStep` to `0`, and clears `held` [https://github.com/marginsystems/the-lost-storm/blob/HEAD/sim/world/boss.ts] (L106–126).

Regular enemies always pick their single `monster.def.skill` [https://github.com/marginsystems/the-lost-storm/blob/HEAD/sim/world/monsters.ts] (L130–131). Bosses cache a chosen `nextSkill`, clearing it if `lifePhase` exceeds `monster.phase`, and calling `pickBossSkill` when empty [https://github.com/marginsystems/the-lost-storm/blob/HEAD/sim/world/monsters.ts] (L132–134). If the current phase defines a non-empty `measure`, `pickBossSkill` delegates to `measureSkill` in an external module (`./count.ts`) [https://github.com/marginsystems/the-lost-storm/blob/HEAD/sim/world/boss.ts] (L32–34). Otherwise it filters `phase.skills` to known skills whose cooldown is `0` or less and performs a weighted random draw [https://github.com/marginsystems/the-lost-storm/blob/HEAD/sim/world/boss.ts] (L35–49). If every skill is on cooldown, it falls back to the option with the lowest remaining cooldown [https://github.com/marginsystems/the-lost-storm/blob/HEAD/sim/world/boss.ts] (L37–43).

Before normal attacks, `support` may cast an ally-healing `nova` (when a wounded ally exists) or `revive` (when payable and a corpse qualifies), using the current boss phase's `support` or `monster.def.support` unless `openerQueued` is true [https://github.com/marginsystems/the-lost-storm/blob/HEAD/sim/world/monsters.ts] (L404–426). An attack only starts if `blockedReason` returns null, `attacksHeld` is false, and `onBeat` is true [https://github.com/marginsystems/the-lost-storm/blob/HEAD/sim/world/monsters.ts] (L116–117). If `needsPivot` is true, the enemy turns in place first; otherwise it starts the skill, clears `nextSkill`, and advances `stepMeasureAfter` [https://github.com/marginsystems/the-lost-storm/blob/HEAD/sim/world/monsters.ts] (L120–127). Only `ranged` enemies pass a non-zero target-velocity `lead` to `ledAim` [https://github.com/marginsystems/the-lost-storm/blob/HEAD/sim/world/monsters.ts] (L118).

### Distances and Movement Behaviours
Monster definitions support six behaviour types: `chaser`, `ranged` (`preferredRange`, `retreatRange`, `lead`), `fixed` (`sealed`, `collateral`, `strikes`), plus imported `stalker`, `swarm`, and `ambush` [https://github.com/marginsystems/the-lost-storm/blob/HEAD/sim/content/monster-types.ts] (L8–26).
- **`chaser`** engages when reachable within `engageRange` (staying engaged within `engageRange + 0.6` while blocked), otherwise calls `passOver` and approaches an `anchoredGoal`, stopping to face within `0.4` [https://github.com/marginsystems/the-lost-storm/blob/HEAD/sim/world/monsters.ts] (L137–150).
- **`ranged`** attacks inside `engageRange + foe.radius` with line of reach, retreats at `0.75` speed below `retreatRange` when a backward probe (`1.5`, or `3.0` before entering retreat) is walkable and inside the shell, leaves retreat past `retreatRange + 1.2`, and otherwise strafes at `0.45` speed at `±1.35` rad [https://github.com/marginsystems/the-lost-storm/blob/HEAD/sim/world/monsters.ts] (L152–190). Losing sight flips strafe direction and triggers a `0.6` rest; `0.1` of sight flicker holds aim, and `0.6` blind forces re-approach [https://github.com/marginsystems/the-lost-storm/blob/HEAD/sim/world/monsters.ts] (L152–188).
- **`stalker`** attacks within `engageRange` and otherwise orbits at `orbitRange` at `0.85` speed, pulling radially across a `1.5` band [https://github.com/marginsystems/the-lost-storm/blob/HEAD/sim/world/monsters.ts] (L192–209).
- **`swarm`** assigns each enemy a deterministic flank angle using `monster.id * 2.399963` (golden-angle spacing), approaches a walkable flank at `ring + foe.radius`, orbits toward its side, and rushes in when ready and aligned (`dot >= 0.75`) [https://github.com/marginsystems/the-lost-storm/blob/HEAD/sim/world/monsters.ts] (L211–250).
- **`ambush`** only wakes inside `min(aggroRadius, spring)`, retreats at `0.75` speed if closer than `spring` with room behind, attacks inside `engageRange`, and otherwise holds [https://github.com/marginsystems/the-lost-storm/blob/HEAD/sim/world/monsters.ts] (L252–278).
- **`fixed`** bypasses normal AI and ticks `stepClock` scaled by `monster.tempo` [https://github.com/marginsystems/the-lost-storm/blob/HEAD/sim/world/monsters.ts] (L498–501).

### Reactions, Targeting, and Spawning
Dormant monsters wake when `skill_impact`, `damage`, or `death` occurs within `dormant.noiseRadius`; others wake with line of sight to a fighting actor of a valid enemy faction inside `wakeRadius`, alerting their pack via `aggroPack` [https://github.com/marginsystems/the-lost-storm/blob/HEAD/sim/world/monsters.ts] (L323–330, L376–402). Enemies retain their current `foeId` while valid, otherwise pick the nearest hero or hostile monster within `aggroRadius * 1.5` (`feudReach`) [https://github.com/marginsystems/the-lost-storm/blob/HEAD/sim/world/monsters.ts] (L342–374). Aggroed non-summoned monsters with `summon` spawn up to `min(count, limit - called, (total ?? Infinity) - spent)` minions immediately aggroed [https://github.com/marginsystems/the-lost-storm/blob/HEAD/sim/world/monsters.ts] (L280–295). `alarm` diverts them to a pack point to call `wakePack` inside `cry` [https://github.com/marginsystems/the-lost-storm/blob/HEAD/sim/world/monsters.ts] (L541–548). Being shut out by a shell waits `LEASH.wait` before returning home [https://github.com/marginsystems/the-lost-storm/blob/HEAD/sim/world/monsters.ts] (L447–478). Being held in unison pauses actions while still allowing wake checks [https://github.com/marginsystems/the-lost-storm/blob/HEAD/sim/world/monsters.ts] (L502–505).

## Timing Numbers, Parry Windows, Posture, and Hit Stop

These files contain AI scheduling and state timers, mostly compared against `dt` without explicit unit comments (only `strandSeconds` names seconds). Attack windups, active frames, recovery, parry windows, posture bars, and hit stop are **not defined** in these four files.

| Constant / Field | Value | Unit / Basis | Source |
|---|---|---|---|
| `MONSTERS.repathInterval` | `0.45` | unnamed (subtracted from `dt`, likely s) | [https://github.com/marginsystems/the-lost-storm/blob/HEAD/sim/world/monsters.ts] (L41) |
| `MONSTERS.mendAfter` | `4` | unnamed (added via `dt` before regen, likely s) | [https://github.com/marginsystems/the-lost-storm/blob/HEAD/sim/world/monsters.ts] (L40, L492) |
| `MONSTERS.corpseTime` | `6` | unnamed (`deadTime` threshold, likely s) | [https://github.com/marginsystems/the-lost-storm/blob/HEAD/sim/world/monsters.ts] (L43, L586) |
| `MONSTERS.blindGrace` | `0.6` | unnamed (added via `dt`, likely s) | [https://github.com/marginsystems/the-lost-storm/blob/HEAD/sim/world/monsters.ts] (L52, L165) |
| `MONSTERS.sightFlicker` | `0.1` | unnamed (added via `dt`, likely s) | [https://github.com/marginsystems/the-lost-storm/blob/HEAD/sim/world/monsters.ts] (L53, L171) |
| `MONSTERS.stuckLimit` | `0.3` | unnamed (added via `dt`, likely s) | [https://github.com/marginsystems/the-lost-storm/blob/HEAD/sim/world/monsters.ts] (L55, L314) |
| `MONSTERS.restTime` | `0.6` | unnamed (subtracted via `local`, likely s) | [https://github.com/marginsystems/the-lost-storm/blob/HEAD/sim/world/monsters.ts] (L56, L557) |
| `MONSTERS.queuePatience` | `2` | unnamed (added via `local`, likely s) | [https://github.com/marginsystems/the-lost-storm/blob/HEAD/sim/world/monsters.ts] (L59, L298) |
| `MONSTERS.blockedGrace` | `0.1` | unnamed (compared to `stuckTime`, likely s) | [https://github.com/marginsystems/the-lost-storm/blob/HEAD/sim/world/monsters.ts] (L61, L87) |
| `MONSTERS.strandSeconds` | `2` | seconds (`dt` accumulated) | [https://github.com/marginsystems/the-lost-storm/blob/HEAD/sim/world/monsters.ts] (L66, L434) |
| Attack windup / active / recovery | absent | not in these files (delegated to `skills.ts`) | [https://github.com/marginsystems/the-lost-storm/blob/HEAD/sim/world/monsters.ts] (L123, L507) |
| Parry window | absent | not in these files | [https://github.com/marginsystems/the-lost-storm/blob/HEAD/sim/world/monsters.ts] (L1–641) |
| Posture / stagger / count-break | schema only | `CountBreak` (`stagger`, `open`, `damageTaken`), `poise.knockback`; values absent | [https://github.com/marginsystems/the-lost-storm/blob/HEAD/sim/content/boss-types.ts] (L33–37, L46–48) |
| Hit stop | absent | not in these files | [https://github.com/marginsystems/the-lost-storm/blob/HEAD/sim/world/boss.ts] (L1–157) |

## How Blades Hit

Hit detection, weapon arcs, and damage math are absent from these files. Attack execution is delegated to `startSkill` and `stepAction` from `./skills.ts`, and faction permission is delegated to `mayStrike` [https://github.com/marginsystems/the-lost-storm/blob/HEAD/sim/world/monsters.ts] (L19, L25, L123, L507). These files only handle reaching `engageRange` (with `foe.radius` adjustment), pivoting toward the target or led point, and dispatching skill start [https://github.com/marginsystems/the-lost-storm/blob/HEAD/sim/world/monsters.ts] (L116–128, L137–168).

## Trails, Slashes, Cloth, Camera, and Post Effects

Rendering code for slashes, cloth physics, camera shake/tracking, and post-processing does not appear here. The only relevant hooks are data fields and one simulation call: `MonsterDef` stores `rig`, `bodyMaterial` (`flesh`, `bone`, `hide`, `chitin`, `armour`), `color`, `tint`, `innerColor`, `gear`, `wear`, `crest`, `crust`, `shed`, and `trail` [https://github.com/marginsystems/the-lost-storm/blob/HEAD/sim/content/monster-types.ts] (L35–78); `BossPresence` stores `color`, `radius`, and `glow` [https://github.com/marginsystems/the-lost-storm/blob/HEAD/sim/content/boss-types.ts] (L84–88); and `stepMonster` calls `stepTrail(world, monster)` each tick [https://github.com/marginsystems/the-lost-storm/blob/HEAD/sim/world/monsters.ts] (L509).

## What Is Clever, What Is Weak, and Discrepancies

**Clever:** Latching boss phases prevents healing from looping phase transitions [https://github.com/marginsystems/the-lost-storm/blob/HEAD/sim/world/boss.ts] (L28–30). Golden-angle flank spacing (`2.399963` rad) spreads crowds around targets without central coordination [https://github.com/marginsystems/the-lost-storm/blob/HEAD/sim/world/monsters.ts] (L68, L211–213). Hysteresis bands (`holdBand`, `retreatBand`, `sightFlicker`) plus stuck/queue backoff (`queuePatience = 2`) stop ranged and melee units from jittering on walls or doorways [https://github.com/marginsystems/the-lost-storm/blob/HEAD/sim/world/monsters.ts] (L47–60, L152–175, L297–321). Separating `dt`, `controlDt`, and `dt * tempo` cleanly supports time-dilation and crowd-control rules [https://github.com/marginsystems/the-lost-storm/blob/HEAD/sim/world/monsters.ts] (L482–507).

**Weak / Discrepancies:**
- In `pickBossSkill`, when all skills are on cooldown, the fallback selects the soonest-ready skill without verifying `world.content.skills.has(option.skill)` and fires past cooldowns [https://github.com/marginsystems/the-lost-storm/blob/HEAD/sim/world/boss.ts] (L35–43).
- `openerQueued` checks all phases' openers rather than only the current phase, so reusing a prior opener as a normal weighted skill suppresses `support` casting [https://github.com/marginsystems/the-lost-storm/blob/HEAD/sim/world/boss.ts] (L101–104) [https://github.com/marginsystems/the-lost-storm/blob/HEAD/sim/world/monsters.ts] (L411).
- Regular boss drop gold multiplies by `1 + hero.stats.goldFind`, while first-kill bonus gold omits `goldFind` [https://github.com/marginsystems/the-lost-storm/blob/HEAD/sim/world/boss.ts] (L68, L82).
- `ranged` computes `gap` center-to-center (`reach = engageRange + foe.radius`), whereas `chaser`, `stalker`, `swarm`, and `ambush` subtract `foe.radius` from `gap` [https://github.com/marginsystems/the-lost-storm/blob/HEAD/sim/world/monsters.ts] (L138, L161, L193, L231, L253).
- `stepMonster` checks `shutOut` against `world.player.pos`, whereas `pickFoe` and `seesFight` consider all `world.heroes` [https://github.com/marginsystems/the-lost-storm/blob/HEAD/sim/world/monsters.ts] (L349–357, L392, L517).
- `stillBlocked` only tests alternate pursuit lanes for `chaser`, leaving `stalker`, `swarm`, and `ambush` blocked by direct-line checks [https://github.com/marginsystems/the-lost-storm/blob/HEAD/sim/world/monsters.ts] (L305–307).

## What to copy for a browser samurai game

1. Latch boss phases monotonically (`max(current, thresholdPhase)`) so heals never replay phase intros.
2. Give every boss phase an explicit `opener` and a fallback weighted skill table with cooldown tracking.
3. Require enemies to pivot in place before attacking when facing outside their strike arc.
4. Separate `dt`, control-timer `dt`, and `dt * tempo` so slow-motion, parries, and stuns stay coherent.
5. Space flanking ronin around the player with the golden angle (`2.399963` rad) instead of stacking straight-line chasers.
6. Gate melee engagements with a small hysteresis band (`0.6`) and sight-flicker grace (`0.1`) to avoid stance flicker.
7. Add stuck detection (`0.3` progress ratio for `0.3` s) that flips strafe direction and queues patience (`2` s).
8. Define a `CountBreak` schema (`stagger`, `open`, `damageTaken`) to reward breaking a boss's rhythm or posture.
9. Let archers lead moving targets with a tunable `lead` coefficient while keeping melee aim unled.
10. Separate body material enums (`flesh`, `bone`, `hide`, `chitin`, `armour`) to drive hit audio and sparks cleanly.

## Best pages

- `https://github.com/marginsystems/the-lost-storm/blob/HEAD/sim/world/monsters.ts` — Full enemy AI loop, all five active behaviours, hysteresis and stuck/queue constants, steering parameters, aggro, summoning, leashing, and surge resets.
- `https://github.com/marginsystems/the-lost-storm/blob/HEAD/sim/world/boss.ts` — Monotonic phase selection, weighted/cooldown skill picking, scripted `measure` hook, phase openers, event-driven transitions, and boss rewards.
- `https://github.com/marginsystems/the-lost-storm/blob/HEAD/sim/content/boss-types.ts` — Concise data schema for boss phases, weighted skills, poise, elemental affinities, `CountBreak`, and presence visuals.
- `https://github.com/marginsystems/the-lost-storm/blob/HEAD/sim/content/monster-types.ts` — Complete enemy definition schema including behaviour variants, body materials, visual/gear fields, and level scaling curves.
