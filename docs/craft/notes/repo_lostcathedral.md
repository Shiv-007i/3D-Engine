# Code: Lost Cathedral

> Summed up by a Gemini worker from saved web pages on 25 December 2026, and only spot-checked. Links stand behind the facts: open them before you build on a number.

## Overview and licence

Lost Cathedral (formerly *Vesper — The Last Rite*, renamed 17 September 2026) is a Three.js and Vite third-person boss fight pitting Thorn Exile against Armored Death [https://github.com/Rabneba/lost-cathedral/blob/HEAD/README.md]. It uses Uthana skeletons/locomotion with Blender-solved combat poses, separate weapon/shield/cloth meshes, and dedicated desktop and mobile presets [https://github.com/Rabneba/lost-cathedral/blob/HEAD/README.md].

**Licence:** None of the 16 reviewed files states a software or asset licence; no SPDX tag, copyright grant, or permission text appears in any of them [https://github.com/Rabneba/lost-cathedral/blob/HEAD/README.md]. The reference-clip module only calls the bundled local files owned local files [https://github.com/Rabneba/lost-cathedral/blob/HEAD/src/preview/combat-reference-clips.js].

## How the boss chooses attacks

In the rule engine (`Encounter`), boss AI is a tiny deterministic state machine with no weights, no random selection, and no per-move range gating [https://github.com/Rabneba/lost-cathedral/blob/HEAD/src/game/combat.js].

- **Data:** `BOSS_ACTIONS` stores `windup`, `active`, `recovery`, `damage`, and `reach` for `sweep`, `slam`, and `thrust` [https://github.com/Rabneba/lost-cathedral/blob/HEAD/src/game/combat.js].
- **Distance trigger:** While idle, the boss decrements `bossCooldown` (initialized to `1.2` s) and attacks only when `bossCooldown <= 0` and `geometry.distance <= 7` m [https://github.com/Rabneba/lost-cathedral/blob/HEAD/src/game/combat.js].
- **Selection order:** It cycles modulo 3 using `bossAttackIndex`: phase 1 runs `sweep → slam → sweep`; phase 2 runs `thrust → sweep → slam` [https://github.com/Rabneba/lost-cathedral/blob/HEAD/src/game/combat.js].
- **Phases:** Crossing `boss.health <= 450` (half of `900`) flips `phase` from `1` to `2` and emits `phase-change` [https://github.com/Rabneba/lost-cathedral/blob/HEAD/src/game/combat.js]. Phase 2 multiplies action playback speed by `1.18×` and halves post-attack cooldown from `0.7` s to `0.35` s [https://github.com/Rabneba/lost-cathedral/blob/HEAD/src/game/combat.js].
- **Reactions:** The boss has no reactive AI, poise break, or punish-cancel logic inside `combat.js`; player hits only subtract health and emit `boss-hit` [https://github.com/Rabneba/lost-cathedral/blob/HEAD/src/game/combat.js]. By contrast, a landed boss hit clears `player.action = null` [https://github.com/Rabneba/lost-cathedral/blob/HEAD/src/game/combat.js].

## Timings, parry windows, posture, and hit stop

Neither **parry windows** nor a **posture/stagger meter** exists in any of these 16 files; `combat.js` implements blocking only outside this module (though `impact-effects.js` handles `block` and `guard-break` visual events) [https://github.com/Rabneba/lost-cathedral/blob/HEAD/src/game/combat.js] [https://github.com/Rabneba/lost-cathedral/blob/HEAD/src/game/impact-effects.js].

| Actor / System | Action or parameter | Timing / Value | Unit | Source |
|---|---|---|---|---|
| Rules | Fixed tick (`step`) / max frame clamp | `1/120` (`8.33 ms`) / `0.25` | s | [https://github.com/Rabneba/lost-cathedral/blob/HEAD/src/game/combat.js] |
| Player | Stamina pool / regen / regen delay | `100` / `25` s⁻¹ / `0.65` | pts, s | [https://github.com/Rabneba/lost-cathedral/blob/HEAD/src/game/combat.js] |
| Player | `light` (windup / active / recovery) | `0.18` / `0.14` / `0.32` (cost `22`, `65` dmg, `2.8` m) | s | [https://github.com/Rabneba/lost-cathedral/blob/HEAD/src/game/combat.js] |
| Player | `light2` (windup / active / recovery) | `0.12` / `0.14` / `0.30` (cost/dmg/reach in omitted `player-combo.js`) | s | [https://github.com/Rabneba/lost-cathedral/blob/HEAD/src/game/combat.js] |
| Player | `heavy` (windup / active / recovery) | `0.52` / `0.20` / `0.55` (cost `38`, `120` dmg, `3.1` m) | s | [https://github.com/Rabneba/lost-cathedral/blob/HEAD/src/game/combat.js] |
| Player | `dodge` (windup / active / recovery) | `0` / `0.48` / `0.16` (cost `28`) | s | [https://github.com/Rabneba/lost-cathedral/blob/HEAD/src/game/combat.js] |
| Player | `dodge` invulnerable window | `0.06` to `< 0.38` (`0.32` total) | s | [https://github.com/Rabneba/lost-cathedral/blob/HEAD/src/game/combat.js] |
| Player | `heal` (windup / active / recovery) | `0.85` / `0` / `0.45` (`3` flasks, `+45` HP) | s | [https://github.com/Rabneba/lost-cathedral/blob/HEAD/src/game/combat.js] |
| Boss | `sweep` (windup / active / recovery) | `0.80` / `0.20` / `0.85` (`26` dmg, `4.1` m) | s | [https://github.com/Rabneba/lost-cathedral/blob/HEAD/src/game/combat.js] |
| Boss | `slam` (windup / active / recovery) | `1.15` / `0.18` / `1.25` (`42` dmg, `4.8` m) | s | [https://github.com/Rabneba/lost-cathedral/blob/HEAD/src/game/combat.js] |
| Boss | `thrust` (windup / active / recovery) | `0.60` / `0.15` / `0.70` (`32` dmg, `6.2` m) | s | [https://github.com/Rabneba/lost-cathedral/blob/HEAD/src/game/combat.js] |
| Boss | Start cooldown / post-attack P1 / P2 | `1.20` / `0.70` / `0.35` (P2 speed `1.18×`) | s | [https://github.com/Rabneba/lost-cathedral/blob/HEAD/src/game/combat.js] |
| Boss | Pre-hit blade flare tell | `0.30` before `hitWindows[0][0]` / `windup` | s | [https://github.com/Rabneba/lost-cathedral/blob/HEAD/src/game/impact-effects.js] |
| Effects | Hit stop: player `heavy` / boss `slam` | `0.11` / `0.095` | s | [https://github.com/Rabneba/lost-cathedral/blob/HEAD/src/game/impact-effects.js] |
| Effects | Hit stop: `burst` / `phase-change` / `fissure` / `guard-break` | `0.09` / `0.08` / `0.06` / `0.055` | s | [https://github.com/Rabneba/lost-cathedral/blob/HEAD/src/game/impact-effects.js] |
| Effects | Trails: player / boss P1 / P2 / `flurry` | `0.20` / `0.24` / `0.30` / `0.34` | s | [https://github.com/Rabneba/lost-cathedral/blob/HEAD/src/game/impact-effects.js] |
| Effects | `FireCleave` life: `slam` / `burst` / `fissure` (track cap) | `0.62` / `0.66` / `0.60` (`0.26`) | s | [https://github.com/Rabneba/lost-cathedral/blob/HEAD/src/game/impact-effects.js] |
| Effects | `BossBurst` expand / total life | `0.24` / `1.05` | s | [https://github.com/Rabneba/lost-cathedral/blob/HEAD/src/game/boss-burst.js] |
| Effects | `BossFissure` default travel / total life | `0.44` / `1.90` | s | [https://github.com/Rabneba/lost-cathedral/blob/HEAD/src/game/boss-fissure.js] |
| Audit | `v52` slam armor-contact window (`120` Hz) | `1.778`–`2.016` (`0.238` span) | s | [https://github.com/Rabneba/lost-cathedral/blob/HEAD/scripts/audit-boss-armor-contact.mjs] |
| Audit | Fallback slam clip (`v76` script): windup / active / total | `2.50` / `0.40` / `6.57` (`197/30`) | s | [https://github.com/Rabneba/lost-cathedral/blob/HEAD/scripts/audit-boss-runtime-feet.mjs] |
| Assets | Boss idle clip / player run cycle / arm smoothing | `26.27` / `0.93` / `0.60` | s | [https://github.com/Rabneba/lost-cathedral/blob/HEAD/README.md] |

## How blades hit

In `combat.js`, hits are abstract: once `elapsed` enters `[windup, windup + active)`, the engine checks `geometry.distance <= spec.reach` and a boolean `playerFacing` or `bossFacing`, resolving damage at most once per action via `action.resolved` [https://github.com/Rabneba/lost-cathedral/blob/HEAD/src/game/combat.js].

For visuals, `impact-effects.js` tracks live `[inner, outer]` blade segments across steps [https://github.com/Rabneba/lost-cathedral/blob/HEAD/src/game/impact-effects.js]. During `slam`, `weaponGroundContact` detects floor crossings; if the clip stops short of the floor, impact fires when the tip rises `0.012` m above its lowest point or `0.05` s before the hit window ends, and a fire cleave bridges the gap to `y = 0.04` m [https://github.com/Rabneba/lost-cathedral/blob/HEAD/src/game/impact-effects.js]. During `fissure`, the crack starts `0.7` m ahead of the boss and follows `linearProgress(timing, bossAction)` [https://github.com/Rabneba/lost-cathedral/blob/HEAD/src/game/impact-effects.js].

Offline audit scripts perform real triangle geometry: the armor-contact audit clips scythe mesh edges to the forward blade (`z >= 2.1` m, `x >= 0.12` m) and runs double-sided `Ray.intersectTriangle` tests at `120` Hz against posed player armor and shield triangles culled by a `0.18` m spatial grid, guarded by a chest-crossing positive control [https://github.com/Rabneba/lost-cathedral/blob/HEAD/scripts/audit-boss-armor-contact.mjs]. The floor audit checks every scythe vertex at `240` Hz across butt (`< 0.35` m), shaft (`0.35–2.1` m), and curved-head (`> 2.1` m) bands [https://github.com/Rabneba/lost-cathedral/blob/HEAD/scripts/audit-boss-scythe-floor.mjs]. The foot audits evaluate every vertex with `≥ 0.5` Foot/ToeBase skin weight before and after sole lift (capped at `0.06 × worldScale`), failing penetration below `-0.003` m or contact events above `0.0081 × worldScale` [https://github.com/Rabneba/lost-cathedral/blob/HEAD/scripts/audit-boss-runtime-feet.mjs].

## Trails, slashes, cloth, camera, and post effects

- **Trails & embers:** `createCombatEffects` creates a `40`-sample boss `BladeTrail` and a `24`-sample player trail, emitting only when the tip moves over `0.008` m [https://github.com/Rabneba/lost-cathedral/blob/HEAD/src/game/impact-effects.js]. Both blades smoulder continuously via resting heat floors (boss `0.30`, phase 2 `0.42`; player `0.22`), with `110` boss embers and `36` player embers (`gain: 0.55`) [https://github.com/Rabneba/lost-cathedral/blob/HEAD/src/game/impact-effects.js].
- **Slashes & arena spells:** `FireCleave` crosses three noise-torn additive planes (`π/3` apart) buried `0.5` m into the floor and fades sheets seen edge-on [https://github.com/Rabneba/lost-cathedral/blob/HEAD/src/game/impact-effects.js]. `GroundImpacts` pools `2` additive hot rings, `2` normal-blended dust rings, `4` soot-dark crack decals (`polygonOffset -4`), and one light decaying as `exp(-11·dt)` [https://github.com/Rabneba/lost-cathedral/blob/HEAD/src/game/impact-effects.js]. `Effects` pools `240` sparks, `480` streak vertices, `280` noise-cut dust particles (raised from `168`), and `96` bouncing tetrahedron stone chips (`0.18` vertical bounce factor) [https://github.com/Rabneba/lost-cathedral/blob/HEAD/src/game/effects.js]. `BossBurst` pairs a floor coal warning ring with a `56`-segment flame cylinder and a `40`-segment near-black smoke shell at `1.05×` radius (`3.2` m default) [https://github.com/Rabneba/lost-cathedral/blob/HEAD/src/game/boss-burst.js]. `BossFissure` layers a coal warning seam, normal-blended soot (`sqrt(life)` fade), additive wandering crack with a white-hot front flash, camera-rolled flame tongues, and one tracking point light [https://github.com/Rabneba/lost-cathedral/blob/HEAD/src/game/boss-fissure.js].
- **Hood aura & reflections:** `createBossAura` mounts to `mixamorigHead` but simulates `4` additive indigo-flame billboards, `2` normal-blended smoke quads, `64` point wisps, and a violet light (`range 3.2 × scale`) in world space so flames always rise upward [https://github.com/Rabneba/lost-cathedral/blob/HEAD/src/game/boss-aura.js]. Additive fire, burst, and fissure meshes reflect in floor puddles; dust, smoke, warnings, decals, and wisps set `noPuddleReflection` [https://github.com/Rabneba/lost-cathedral/blob/HEAD/src/game/boss-aura.js] [https://github.com/Rabneba/lost-cathedral/blob/HEAD/src/game/boss-burst.js] [https://github.com/Rabneba/lost-cathedral/blob/HEAD/src/game/boss-fissure.js] [https://github.com/Rabneba/lost-cathedral/blob/HEAD/src/game/impact-effects.js].
- **Cloth:** `boss-cloth.js` builds a `22×16` torn cloak (`LENGTH 1.32` m) and a `7×10` shoulder mantle pinned along a curved `0.420` m half-span arc on `mixamorigSpine2`, colliding against `13` bone-driven capsules including the fauld, pauldrons, and upper arms [https://github.com/Rabneba/lost-cathedral/blob/HEAD/src/game/boss-cloth.js]. Fabric uses procedural twill normal maps (`repeat [9, 15]`, wool `0x15191d`, `sheen 0.10`, `roughness 1`) and baked crease vertex tinting (`0.70–1.24`) [https://github.com/Rabneba/lost-cathedral/blob/HEAD/src/game/boss-cloth.js].
- **Camera & post:** `sample()` returns `{ shake, hitStop, fov }` — e.g. `heavy` gives shake `0.4`, FOV `-4°`, plus `post.shock` (`0.6`) and warm `post.flash` (`[1, 0.72, 0.45]`, `0.14`); `slam` gives shake `0.46 × power`, FOV `+2.4°`; `burst` gives shake `0.58 × power`, FOV `+3°` [https://github.com/Rabneba/lost-cathedral/blob/HEAD/src/game/impact-effects.js]. Production rendering uses HDR, ACES tone mapping, MSAA, SMAA, bloom, High-only contact AO, puddle mirrors on High/Balanced, and pixel-ratio caps of `1.15` / `1.0` [https://github.com/Rabneba/lost-cathedral/blob/HEAD/README.md].

## Disagreements across the files

- **Title:** `README.md` uses *Lost Cathedral*, while `animation-review.html` and `src/preview/animation.js` still brand the studio *Vesper* [https://github.com/Rabneba/lost-cathedral/blob/HEAD/README.md] [https://github.com/Rabneba/lost-cathedral/blob/HEAD/animation-review.html] [https://github.com/Rabneba/lost-cathedral/blob/HEAD/src/preview/animation.js].
- **Boss move set & slam timing:** `combat.js` lists only `sweep`, `slam` (`2.58` s total), and `thrust`; `impact-effects.js` also expects `flurry`, `burst`, `fissure`, and `awaken`; `animation.js` omits `thrust`, `flurry`, `burst`, and `fissure`; and the audit scripts reference `v52` slam (`1.778–2.016` s contact), `v76` fallback slam (`6.57` s), and `v75` (`4.9` s in its method string) [https://github.com/Rabneba/lost-cathedral/blob/HEAD/src/game/combat.js] [https://github.com/Rabneba/lost-cathedral/blob/HEAD/src/game/impact-effects.js] [https://github.com/Rabneba/lost-cathedral/blob/HEAD/src/preview/animation.js] [https://github.com/Rabneba/lost-cathedral/blob/HEAD/scripts/audit-boss-armor-contact.mjs] [https://github.com/Rabneba/lost-cathedral/blob/HEAD/scripts/audit-boss-runtime-feet.mjs] [https://github.com/Rabneba/lost-cathedral/blob/HEAD/scripts/audit-boss-v75-runtime-feet.mjs].
- **Slam blade height above floor:** Inside `impact-effects.js`, one comment says the clip stops `~1.2 m` above the flagstones, while another says `~0.17 m` [https://github.com/Rabneba/lost-cathedral/blob/HEAD/src/game/impact-effects.js].
- **Dodge direction:** `README.md` and `combat-reference-clips.js` state the dodge is a forward shoulder roll, yet `animation.js` falls back to `'backward'` if `spec.direction` is missing [https://github.com/Rabneba/lost-cathedral/blob/HEAD/README.md] [https://github.com/Rabneba/lost-cathedral/blob/HEAD/src/preview/combat-reference-clips.js] [https://github.com/Rabneba/lost-cathedral/blob/HEAD/src/preview/animation.js].
- **Player run speed & shield size:** `README.md` lists V17 with `2.3` m/s run speed and a `0.95` m shield; `animation.js` falls back to `2.96` m/s and reviews V6; the armor audit scales the shield to `0.73` m [https://github.com/Rabneba/lost-cathedral/blob/HEAD/README.md] [https://github.com/Rabneba/lost-cathedral/blob/HEAD/src/preview/animation.js] [https://github.com/Rabneba/lost-cathedral/blob/HEAD/scripts/audit-boss-armor-contact.mjs].
- **Wool colour note:** `boss-cloth.js` logs `0x14181c` / sheen `0` in its tuning note but actually instantiates `0x15191d` / sheen `0.10` [https://github.com/Rabneba/lost-cathedral/blob/HEAD/src/game/boss-cloth.js].

## What is clever and what is weak

**Clever:** Normal-blended near-black smoke and soot layers are paired beneath every additive flame so silhouettes stay readable on dark stone [https://github.com/Rabneba/lost-cathedral/blob/HEAD/src/game/boss-aura.js] [https://github.com/Rabneba/lost-cathedral/blob/HEAD/src/game/boss-burst.js] [https://github.com/Rabneba/lost-cathedral/blob/HEAD/src/game/boss-fissure.js]. Edge-on fade rules hide intersecting plane seams [https://github.com/Rabneba/lost-cathedral/blob/HEAD/src/game/impact-effects.js] [https://github.com/Rabneba/lost-cathedral/blob/HEAD/src/game/boss-burst.js]. Headless audit scripts verify actual weighted boot vertices, raw weapon heights, and triangle-level blade intersections with a chest positive control [https://github.com/Rabneba/lost-cathedral/blob/HEAD/scripts/audit-boss-armor-contact.mjs] [https://github.com/Rabneba/lost-cathedral/blob/HEAD/scripts/audit-boss-runtime-feet.mjs]. The animation studio supports URL deep-links, a `TransformControls` shield gizmo outputting manifest JSON, and a headless capture-worker loop [https://github.com/Rabneba/lost-cathedral/blob/HEAD/src/preview/animation.js].

**Weak:** `combat.js` boss AI is purely cyclic with no range-aware branching, randomness, or stagger/parry system [https://github.com/Rabneba/lost-cathedral/blob/HEAD/src/game/combat.js]. Visual scripts and audit scripts drift out of sync with `combat.js` across multiple boss versions [https://github.com/Rabneba/lost-cathedral/blob/HEAD/src/game/impact-effects.js] [https://github.com/Rabneba/lost-cathedral/blob/HEAD/scripts/audit-boss-runtime-feet.mjs]. Armor contact checks are discrete static poses rather than swept volumes [https://github.com/Rabneba/lost-cathedral/blob/HEAD/scripts/audit-boss-armor-contact.mjs]. In `impact-effects.js`, `Math.random()` drives dust placement and seeds, making FX non-deterministic across runs [https://github.com/Rabneba/lost-cathedral/blob/HEAD/src/game/impact-effects.js].

## What to copy for a browser samurai game

1. Run encounter rules at a fixed `120` Hz step with delta clamping (`≤ 0.25` s) and zero renderer imports.
2. Separate `event()` shock/hit-stop accumulators from per-step `sample()` buffers so event impulses never get cleared before rendering.
3. Give every heavy move a crisp final `0.30` s pre-impact visual tell on top of the slower windup buildup.
4. Keep hit-stop short and stratified by weight: `~0.055` s guard break, `0.08–0.095` s boss slam/phase shift, `0.11` s player heavy strike.
5. Pair every bright additive slash or flame with a normal-blended dark smoke or soot layer so silhouettes pop.
6. Preallocate fixed particle pools (`Points`, `LineSegments`, `InstancedMesh`) and reuse one dynamic light per major hazard instead of spawning lights on hit.
7. Fade intersecting slash/fire quads when viewed edge-on, and bury vertical impact sheet bottoms below floor level.
8. Gate puddle/water reflections per effect with a flag so dense dust, decals, and UI-like warnings never dirty reflections.
9. Author one browser preview tool with URL deep-links, frame stepping (`1/60` s), facing lines, and a live weapon/mount gizmo that exports JSON.
10. Keep a single source of truth for move timing tables so gameplay rules, FX triggers, preview timelines, and audits never drift apart.

## Best pages

- `https://github.com/Rabneba/lost-cathedral/blob/HEAD/src/game/combat.js` — Minimal headless `120` Hz encounter loop, stamina/dodge/combo queuing, and boss phase scaling.
- `https://github.com/Rabneba/lost-cathedral/blob/HEAD/src/game/impact-effects.js` — Complete combat feel layer: hit stop, camera kick, FOV punches, blade trails, ground rings, soot decals, and `FireCleave`.
- `https://github.com/Rabneba/lost-cathedral/blob/HEAD/src/game/boss-fissure.js` — Procedural floor crack synchronized to gameplay progress with warning seam, soot gash, and camera-rolled flame wall.
- `https://github.com/Rabneba/lost-cathedral/blob/HEAD/src/game/boss-cloth.js` — Empirical capsule-colliding cloak anchored to measured armor surfaces with baked crease tinting.
- `https://github.com/Rabneba/lost-cathedral/blob/HEAD/src/game/effects.js` — Zero-allocation Three.js spark, streak, noise-cut dust, and bouncing chip pools.
- `https://github.com/Rabneba/lost-cathedral/blob/HEAD/scripts/audit-boss-armor-contact.mjs` — Triangle-level blade-to-armor intersection audit with spatial-grid culling and a chest positive control.
- `https://github.com/Rabneba/lost-cathedral/blob/HEAD/src/preview/animation.js` — Practical web animation studio with phase timeline, opponent spacing, mount gizmo, and headless capture worker.
