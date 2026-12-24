# Code: sekiroslop

> Summed up by a Gemini worker from saved web pages on 25 December 2026, and only spot-checked. Links stand behind the facts: open them before you build on a number.

All 16 saved files are TypeScript/TSX modules from `Ichiroulol/sekiroslop` (`HEAD`) covering shared constants, server AI and combat resolution, procedural combat clips, enemy models, and VFX [https://github.com/Ichiroulol/sekiroslop/blob/HEAD/shared/src/constants.ts].

## Licence

None of the 16 provided files state a licence, copyright notice, or SPDX identifier.

## How Enemies and Bosses Choose Their Next Attack

The server ticks at 33 ms (30 Hz) and defines 11 archetypes in `ENEMY_ARCHETYPES`: `skirmisher`, `legionary`, `assassin`, `champion`, `dread_knight`, `dragon`, `pyromancer`, `stun_drone`, `mist_shinobi`, `dire_wolf`, and `aegis_mech` (four marked `isBoss`: `champion`, `dread_knight`, `dragon`, `aegis_mech`) [https://github.com/Ichiroulol/sekiroslop/blob/HEAD/shared/src/constants.ts].

- **No HP-based boss phases:** None of these files implement per-boss phase transitions [https://github.com/Ichiroulol/sekiroslop/blob/HEAD/server/src/ai/SkeletonAI.ts]. Escalation uses wave rosters (`getWavePlan`, scaling HP by +0.1 per wave past Wave 4) and five `BOSS_RUSH_TRIALS` [https://github.com/Ichiroulol/sekiroslop/blob/HEAD/shared/src/constants.ts].
- **Spawn and targeting:** Enemies march south from the North Gate until within 0.4 m of `z = -20.5` at `1.15×` move speed, then always chase the nearest living player [https://github.com/Ichiroulol/sekiroslop/blob/HEAD/server/src/ai/SkeletonAI.ts]. `stun_drone` is locked at `y = 1.55` m [https://github.com/Ichiroulol/sekiroslop/blob/HEAD/server/src/ai/SkeletonAI.ts].
- **Range overrides:** Trigger distance expands from `attackRange` for `assassin`/`dire_wolf` (3.65 m when `dist >= 2.2`), `dragon` (6.4 m when `dist >= 3.8`), and `aegis_mech` (16.5 m) [https://github.com/Ichiroulol/sekiroslop/blob/HEAD/server/src/ai/SkeletonAI.ts].
- **Selection rules (no weighted table):** Enemies increment `attackCounter` and pick attacks using modulo cadence, range thresholds, and two small random rolls [https://github.com/Ichiroulol/sekiroslop/blob/HEAD/server/src/ai/SkeletonAI.ts]:
 - `assassin`: `enemy_lunge` on hit 1, every 3rd attack, or `dist >= 2.25`; else `enemy_fast`.
 - `dire_wolf`: `enemy_wolf_pounce` on odd counts or `dist >= 2.4`; else `enemy_wolf_bite`.
 - `pyromancer` / `stun_drone`: always `enemy_fireball` or `enemy_stun_bolt`.
 - `mist_shinobi`: `enemy_lunge` every 3rd attack; else `enemy_mist_slash`.
 - `aegis_mech`: `enemy_stun_volley` (3 bolts at −0.18/0/+0.18 rad, speed 28) if `dist > 4.4`; else `enemy_mech_slash`.
 - `champion`: `enemy_slam` every 3rd attack or 25% chance at `dist <= 2.9`; else `enemy_cleave`.
 - `dread_knight`: `enemy_shockwave_slam` every 3rd attack or 28% chance at `dist <= 3.2`; else `enemy_dread_cleave`.
 - `dragon`: `enemy_dive_lunge` if `dist >= 4.2` and odd count; else `enemy_tail_whip` if `dist <= 3.1` or every 3rd attack; else `enemy_fire_breath`.
 - `skirmisher` / `legionary`: heavy attack every 3rd attack; else primary.
- **Reactions and cooldowns:** Electro-shock cancels non-boss attacks; posture break cancels all attacks (including bosses) and resets posture to 0 when finished [https://github.com/Ichiroulol/sekiroslop/blob/HEAD/server/src/ai/SkeletonAI.ts]. Hurt stun (160 ms) cancels non-heavy attacks only [https://github.com/Ichiroulol/sekiroslop/blob/HEAD/server/src/ai/SkeletonAI.ts]. `mist_shinobi` teleports 2.1 m behind targets at `4.6 < dist < 14.0` every 4800 ms [https://github.com/Ichiroulol/sekiroslop/blob/HEAD/server/src/ai/SkeletonAI.ts].
- **Reactive guard:** Five archetypes can block (`legionary`, `champion`, `dread_knight`, `mist_shinobi`, `aegis_mech`) within `attackRange + 1.35` m, rolled every tick (0.10–0.18 if player attacks; 0–0.025 otherwise), held 500–1100 ms, then on cooldown 3600–5000 ms (`champion`/`dread_knight`) or 2200–3400 ms (others) [https://github.com/Ichiroulol/sekiroslop/blob/HEAD/server/src/ai/SkeletonAI.ts]. Post-attack pause ranges from 300–550 ms (`skirmisher`/`dire_wolf`) up to 950–1400 ms (`pyromancer`/`stun_drone`), with `dread_knight`/`aegis_mech` at 720–1200 ms and `dragon` at 600–1020 ms [https://github.com/Ichiroulol/sekiroslop/blob/HEAD/server/src/ai/SkeletonAI.ts].
- **Spacing:** Enemies repel neighbors inside 2.2 m; ranged foes backpedal under 5.5 m and hold at 9.5 m; flankers (`assassin`, `mist_shinobi`, `dragon`) blend 0.48–0.78 perpendicular strafe weight while closing [https://github.com/Ichiroulol/sekiroslop/blob/HEAD/server/src/ai/SkeletonAI.ts].

## Timing Numbers

Hit stop duration is **not defined** in these 16 files; both enemy model files only call `getHitStopAnimationDelta(dt)` from an external `../lib/hitStop` module [https://github.com/Ichiroulol/sekiroslop/blob/HEAD/client/src/scene/BossEnemyModel.tsx] [https://github.com/Ichiroulol/sekiroslop/blob/HEAD/client/src/scene/CreatureEnemyModel.tsx].

| System / Move | Timing / Window | Unit | Notes / Cooldown / Range | Source |
| :--- | :--- | :--- | :--- | :--- |
| Server tick | 33 | ms | 30 Hz authoritative sim | [constants.ts](https://github.com/Ichiroulol/sekiroslop/blob/HEAD/shared/src/constants.ts) |
| Deflect / Riposte counter | 240 / 800 | ms | Facing `dot >= 0.1` | [constants.ts](https://github.com/Ichiroulol/sekiroslop/blob/HEAD/shared/src/constants.ts) |
| Dodge dur / i-frames / CD | 320 / 280 / 540 | ms | 41.25 u/s dash | [constants.ts](https://github.com/Ichiroulol/sekiroslop/blob/HEAD/shared/src/constants.ts) |
| Combo / Hurt stun / Stagger | 480 / 160 / 2500 | ms | Stagger hit ×1.5 dmg | [constants.ts](https://github.com/Ichiroulol/sekiroslop/blob/HEAD/shared/src/constants.ts) |
| Posture decay delay / rate | 1600 / 18 | ms / s⁻¹ | ×0.45 delay on tonic; ×1.65 blocking; min ×0.25 HP scale | [CombatEngine.ts](https://github.com/Ichiroulol/sekiroslop/blob/HEAD/server/src/combat/CombatEngine.ts) |
| Shock stun (player / drone / mech) | 950 / 650 / 550 | ms | Cancels non-boss swings | [constants.ts](https://github.com/Ichiroulol/sekiroslop/blob/HEAD/shared/src/constants.ts) |
| Pilum flight lifetime | 1400 | ms | 25 u/s, 0.85 m hit r, 26 HP / 36 post | [constants.ts](https://github.com/Ichiroulol/sekiroslop/blob/HEAD/shared/src/constants.ts) |
| `punch` / `light1` / `light2` | 160/120/360; 160/150/210; 150/150/220 | ms | windup/active/recovery | [constants.ts](https://github.com/Ichiroulol/sekiroslop/blob/HEAD/shared/src/constants.ts) |
| `heavy` / `aerial_slam` / `counter` | 340/180/310; 160/210/280; 100/170/200 | ms | `counter` 30 HP / 60 post | [constants.ts](https://github.com/Ichiroulol/sekiroslop/blob/HEAD/shared/src/constants.ts) |
| `whirlwind` / `thrust` | 210/260/270; 240/200/260 | ms | CD 6000 / 5000 ms; 360° / 5.5 m | [constants.ts](https://github.com/Ichiroulol/sekiroslop/blob/HEAD/shared/src/constants.ts) |
| `enemy_fast` / `enemy_light` / `enemy_heavy` | 320/140/300; 440/160/380; 650/180/520 | ms | 9/13/24 HP dmg | [constants.ts](https://github.com/Ichiroulol/sekiroslop/blob/HEAD/shared/src/constants.ts) |
| `enemy_lunge` / `enemy_cleave` / `enemy_slam` | 500/170/440; 560/200/480; 740/210/580 | ms | `lunge` 11.5 u/s | [constants.ts](https://github.com/Ichiroulol/sekiroslop/blob/HEAD/shared/src/constants.ts) |
| `enemy_dread_cleave` / `enemy_shockwave_slam` | 620/220/520; 820/240/640 | ms | 4.35 / 4.9 m (360° slam) | [constants.ts](https://github.com/Ichiroulol/sekiroslop/blob/HEAD/shared/src/constants.ts) |
| `enemy_fire_breath` / `enemy_tail_whip` / `enemy_dive_lunge` | 680/280/540; 580/220/500; 640/220/540 | ms | 6.2 / 4.8 (360°) / 4.5 m | [constants.ts](https://github.com/Ichiroulol/sekiroslop/blob/HEAD/shared/src/constants.ts) |
| `enemy_wolf_bite` / `pounce` / `mist_slash` | 360/150/340; 480/200/420; 420/180/400 | ms | `pounce` 12.5 u/s | [constants.ts](https://github.com/Ichiroulol/sekiroslop/blob/HEAD/shared/src/constants.ts) |
| `enemy_mech_slash` / `stun_volley` | 580/220/500; 680/180/540 | ms | 4.2 / 18.0 m | [constants.ts](https://github.com/Ichiroulol/sekiroslop/blob/HEAD/shared/src/constants.ts) |
| `enemy_fireball` / `stun_bolt` | 620/140/520; 540/120/460 | ms | 16.0 / 18.0 m | [constants.ts](https://github.com/Ichiroulol/sekiroslop/blob/HEAD/shared/src/constants.ts) |
| Exp. arts (14 moves, e.g., `sakura_dance`, `mortal_draw`, `one_mind`) | 950–1950 total; 5500–12000 CD | ms | Hit windows 160–1360 ms; active span 180–1000 ms | [config.ts](https://github.com/Ichiroulol/sekiroslop/blob/HEAD/client/src/experimental/special-moves/config.ts) [config.ts](https://github.com/Ichiroulol/sekiroslop/blob/HEAD/client/src/experimental/sword-vfx-hitbox/config.ts) |

## How Blades Hit

Two separate hit systems exist:

1. **Authoritative server sector check:** `resolveMeleeSwing` gates on `|Δy| <= 1.85` m, `dist <= spec.range`, and `fwd · dir >= spec.arcDot` (bypassed under 0.45 m; `arcDot <= -0.99` is 360°), deduplicated via `attack.hitIds` [https://github.com/Ichiroulol/sekiroslop/blob/HEAD/server/src/combat/CombatEngine.ts]. Priority is: dodge i-frames, facing + deflect (caps defender posture at `maxPosture - 1` so deflects never self-break), block (chip cannot kill), then direct hit (`×1.5` on staggered target, then resets stagger/posture) [https://github.com/Ichiroulol/sekiroslop/blob/HEAD/server/src/combat/CombatEngine.ts].
2. **Client experimental swept capsule:** `sweptHitbox.ts` runs Ericson segment-to-segment distance across 4 interpolated blade substeps against upright capsules (`h = 1.8` m, `r = 0.52` m, blade `r = 0.06` m) after AABB rejection [https://github.com/Ichiroulol/sekiroslop/blob/HEAD/client/src/experimental/sword-vfx-hitbox/sweptHitbox.ts]. `WeaponBladeTrail` reads live `ExpSwordBaseAnchor` (`y = 0.22`) and `ExpSwordTipAnchor` (`y = 1.33`) world positions, flushing world matrices immediately, and skips swept math unless `onSweptHit` or debug overlay is active [https://github.com/Ichiroulol/sekiroslop/blob/HEAD/client/src/experimental/sword-vfx-hitbox/WeaponBladeTrail.tsx].

## Trails, Slashes, Cloth, Camera, and Post Effects

- **Trails & Aura:** `WeaponBladeTrail` keeps an 18-sample ring buffer updating a 36-vertex dynamic ribbon portal-mounted in world space, resets on >3 m teleports, wraps a flattened cylinder aura shell around `RomanGladius`, and emits 48 pooled tip sparks (95/s normal, 140/s arts) [https://github.com/Ichiroulol/sekiroslop/blob/HEAD/client/src/experimental/sword-vfx-hitbox/WeaponBladeTrail.tsx].
- **Slashes & Bursts:** `SlashVFX` pools 12 slots of vertex-shaded tapered crescents, rings, and lances [https://github.com/Ichiroulol/sekiroslop/blob/HEAD/client/src/scene/SlashVFX.tsx]. `ExperimentalVFX` pools 4 slots with 90 instanced petals, 48 sparkles, 64 embers, and 3-layer Mortal waves (normal-blended black shadow rim behind additive crimson/core arcs) [https://github.com/Ichiroulol/sekiroslop/blob/HEAD/client/src/experimental/special-moves/ExperimentalVFX.tsx]. `CombatBurstVFX` renders 12 bursts (288 diamond streaks, rings, core flashes, ground rings) in 4 `InstancedMesh` draw calls using analytical exponential-drag kinematics [https://github.com/Ichiroulol/sekiroslop/blob/HEAD/client/src/experimental/sword-vfx-hitbox/CombatBurstVFX.tsx]. `AbilityAndSpellVFX`, `FlightVFX`, and `ArenaAtmosphereVFX` add golden-angle feathers, Fresnel fire/arcane spheres, twin-nozzle exhaust, canvas glow textures, instanced petals, and Fresnel sunbeam cones [https://github.com/Ichiroulol/sekiroslop/blob/HEAD/client/src/scene/AbilityAndSpellVFX.tsx] [https://github.com/Ichiroulol/sekiroslop/blob/HEAD/client/src/scene/FlightVFX.tsx] [https://github.com/Ichiroulol/sekiroslop/blob/HEAD/client/src/scene/ArenaAtmosphereVFX.tsx].
- **Procedural clips:** `sekiroCombatClips.ts` compiles 12 custom `AnimationClip`s onto Knight.glb's 41-bone rig using custom easings (`snapCut`, `coil`, `whip`, `hold`), quaternion hemisphere alignment, and Euler-space interpolation for `hips` yaw >95° [https://github.com/Ichiroulol/sekiroslop/blob/HEAD/client/src/scene/sekiroCombatClips.ts].
- **Cloth, camera, post effects:** No cloth simulation, camera controller, or post-processing composer exists in these files. Effects only orient billboards via `state.camera.quaternion` and set `toneMapped: false` with RGB multipliers up to 2.0 for HDR bloom [https://github.com/Ichiroulol/sekiroslop/blob/HEAD/client/src/experimental/sword-vfx-hitbox/CombatBurstVFX.tsx].

## Disagreements Across Files

- **Heavy-move lists differ:** `SkeletonAI.ts` treats `enemy_mech_slash`, `enemy_stun_volley`, and `enemy_wolf_pounce` as heavy (uninterruptible) but omits `enemy_dread_cleave` and `enemy_fire_breath`; `CombatEngine.ts` does the exact opposite [https://github.com/Ichiroulol/sekiroslop/blob/HEAD/server/src/ai/SkeletonAI.ts] [https://github.com/Ichiroulol/sekiroslop/blob/HEAD/server/src/combat/CombatEngine.ts].
- **Mortal Draw vs. Empowered:** Comments say the second wave is empowered-only, yet `ExperimentalVFX.tsx` sets `isEmpowered = isMortal` and `config.ts` gives both identical hit windows (only cooldown differs: 10000 vs. 12000 ms) [https://github.com/Ichiroulol/sekiroslop/blob/HEAD/client/src/experimental/special-moves/ExperimentalVFX.tsx] [https://github.com/Ichiroulol/sekiroslop/blob/HEAD/client/src/experimental/special-moves/config.ts].
- **Unmapped arts & minor drift:** `config.ts` defines 14 arts, but `EXPERIMENTAL_ART_ORDER` only binds 9 hotkeys [https://github.com/Ichiroulol/sekiroslop/blob/HEAD/client/src/experimental/special-moves/config.ts]. `SkeletonAI.ts` comments 60% windup tracking while coding `0.65` [https://github.com/Ichiroulol/sekiroslop/blob/HEAD/server/src/ai/SkeletonAI.ts]. `sekiroCombatClips.ts` comments 11 clips but builds 12 [https://github.com/Ichiroulol/sekiroslop/blob/HEAD/client/src/scene/sekiroCombatClips.ts]. `ExperimentalVFX.tsx` ends truncated mid-call on line 1451 [https://github.com/Ichiroulol/sekiroslop/blob/HEAD/client/src/experimental/special-moves/ExperimentalVFX.tsx].

## What Is Clever and What Is Weak

**Clever:** Zero-allocation hot loops across trails, bursts, and swept hitboxes; 4-draw-call instanced impact bursts with exact analytical drag; deflect capping self-posture at `maxPosture - 1`; runtime `AnimationClip` synthesis preserving stock rigs; explicit color resets when reusing pooled VFX slots.

**Weak:** No boss phase logic, threat system, or weighted move tables; tick-rate-dependent `Math.random()` block checks; client swept hitbox disconnected from server sector hits; duplicated lock-on dot JSX in `CreatureEnemyModel.tsx`; `resolvePilumHit` omits projectile reflection unlike `resolveProjectileHit`; `aegis_mech` / `mist_shinobi` inherit generic guard cooldowns/durations; no hit-stop numbers, cloth, or camera controller in this set.

## What to copy for a browser samurai game

1. Cap defender posture at `maxPosture - 1` on perfect deflect so timed parries never self-stagger.
2. Separate server sector hit validation from client swept-blade contact points for crisp spark placement.
3. Sub-sample blade segments (4 steps) between frames with AABB broadphase so fast cuts never tunnel.
4. Pack concurrent sparks, rings, flashes, and ground waves into a few `InstancedMesh` pools (4 draw calls).
5. Use closed-form analytical drag integration so particle arcs remain frame-rate independent.
6. Put a dark `NormalBlending` rim mesh behind additive slash cores so bright arcs stay readable against sunlit scenes.
7. Reset pooled VFX material colors every frame before reuse to stop tint leakage across moves.
8. Generate procedural clips from shared `ATTACK_SPECS` timing constants so animation and hit windows never drift.
9. Interpolate >95° hip spins in Euler space and align consecutive quaternions (`dot < 0` flip) to avoid spin glitches.
10. Gate enemy tracking to the first 60–65% of windup, then lock heading so sidesteps reward reading telegraphs.

## Best pages

- `https://github.com/Ichiroulol/sekiroslop/blob/HEAD/shared/src/constants.ts` — Single source of truth for arena bounds, combat rules, attack timings, and enemy archetypes.
- `https://github.com/Ichiroulol/sekiroslop/blob/HEAD/server/src/combat/CombatEngine.ts` — Complete melee/projectile deflect, block, posture decay, and stagger resolution rules.
- `https://github.com/Ichiroulol/sekiroslop/blob/HEAD/client/src/experimental/sword-vfx-hitbox/sweptHitbox.ts` — Clean zero-allocation swept segment-to-capsule collision with substepping.
- `https://github.com/Ichiroulol/sekiroslop/blob/HEAD/client/src/experimental/sword-vfx-hitbox/CombatBurstVFX.tsx` — Four-draw-call instanced impact bursts with analytical ballistic drag.
- `https://github.com/Ichiroulol/sekiroslop/blob/HEAD/client/src/experimental/sword-vfx-hitbox/WeaponBladeTrail.tsx` — World-space ring-buffer blade ribbon, aura shell, and live anchor tracking.
- `https://github.com/Ichiroulol/sekiroslop/blob/HEAD/client/src/scene/sekiroCombatClips.ts` — Data-driven procedural swordsmanship `AnimationClip` synthesis synced to attack specs.
