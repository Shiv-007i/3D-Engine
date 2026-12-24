# Code: Rotten Souls

> Summed up by a Gemini worker from saved web pages on 25 December 2026, and only spot-checked. Links stand behind the facts: open them before you build on a number.

These six saved files cover the README, Vite config, animation rig, camera rig, combat definitions, and boss AI of **Rotten Souls**, a WebGPU Souls-like vertical slice built with TypeScript, Vite, Three.js r185, TSL post-processing, Rapier, raw Web Audio, and HTML/CSS UI [https://github.com/igorjohn/rotten-souls/blob/HEAD/README.md] (L3–L8, L83–L87).

## Licence

The README states the source code is MIT-licensed and third-party assets are CC0 with sources listed in credit files [https://github.com/igorjohn/rotten-souls/blob/HEAD/README.md] (L168–L169). It credits ambientCG for textures, Poly Haven for the night sky, and Quaternius for placeholder character animations [https://github.com/igorjohn/rotten-souls/blob/HEAD/README.md] (L99–L102). The other five files contain no licence headers [https://github.com/igorjohn/rotten-souls/blob/HEAD/vite.config.ts] (L1–L63).

## Boss Attack Selection and Reactions

The sole enemy here is **Vharen, Vigil of the Ruins** (`boss`), a seven-state machine: `dormant`, `idle`, `approach`, `attack`, `hit`, `roar`, and `dead` [https://github.com/igorjohn/rotten-souls/blob/HEAD/src/entities/boss.ts] (L8–L10). He spawns `dormant`, wakes when the player crosses the fog gate with an initial cooldown of `1.8` s (reset uses `1.2` s), and tracks `distance` and `angleToPlayer` on the horizontal plane every physics step [https://github.com/igorjohn/rotten-souls/blob/HEAD/src/entities/boss.ts] (L170–L179, L234–L244).

When `cooldown <= 0`, `pickAttack` checks distance thresholds rather than weighted pools over all moves [https://github.com/igorjohn/rotten-souls/blob/HEAD/src/entities/boss.ts] (L290–L321):

- Beyond `9.5` m (`THRUST_RANGE`): returns no attack; boss charges forward at `4.6` m/s using `Jog_Fwd_Loop` [https://github.com/igorjohn/rotten-souls/blob/HEAD/src/entities/boss.ts] (L37, L48, L303–L308, L316).
- Beyond `overhead.reach + 1.2` m (`5.1` m) up to `9.5` m: always picks `thrust` [https://github.com/igorjohn/rotten-souls/blob/HEAD/src/entities/boss.ts] (L317) [https://github.com/igorjohn/rotten-souls/blob/HEAD/src/entities/combat.ts] (L139).
- At or below `5.1` m: `58%` chance of `overhead`, `42%` chance of `sweep` [https://github.com/igorjohn/rotten-souls/blob/HEAD/src/entities/boss.ts] (L318–L320).

If waiting on cooldown or returning no attack, he walks at `2.4` m/s beyond `5.2` m (`STRIKE_RANGE`) and decelerates in place within it [https://github.com/igorjohn/rotten-souls/blob/HEAD/src/entities/boss.ts] (L36, L47, L302–L313). While idle or approaching, he turns toward the player at `3.4` rad/s; during an attack, tracking drops to `0.5` rad/s so side-dodges stay fair [https://github.com/igorjohn/rotten-souls/blob/HEAD/src/entities/boss.ts] (L38–L44, L283, L345).

Two phases govern tempo and damage [https://github.com/igorjohn/rotten-souls/blob/HEAD/src/entities/boss.ts] (L77–L80):

- **Phase 1** (`phase = 0`): speed `1.0x`, damage `1.0x`, cooldown `1.9–2.9` s, combo-chain chance `14%` [https://github.com/igorjohn/rotten-souls/blob/HEAD/src/entities/boss.ts] (L78).
- **Phase 2** (`phase = 1`, triggered once at `healthRatio <= 0.5`, i.e., `<= 210` of `420` HP): plays `Interact` roar at `0.85x` speed for `2.1` s while invulnerable, refills poise, then sets speed `1.22x`, damage `1.15x`, cooldown `1.15–1.85` s, and combo chance `38%` [https://github.com/igorjohn/rotten-souls/blob/HEAD/src/entities/boss.ts] (L34, L79, L141–L143, L211–L215, L381–L390).

A combo chain triggers at most once per sequence (`!this.combo`), setting the next cooldown to `0.12` s [https://github.com/igorjohn/rotten-souls/blob/HEAD/src/entities/boss.ts] (L368–L376). On damage, `poise` (max `34`) decreases; at `<= 0` it resets, cancels the active attack, applies `1.6` m/s horizontal knockback damped by `min(1, 8 * dt)`, plays `Hit_Chest`, and staggers for `0.32` s before clamping cooldown to at least `0.45` s [https://github.com/igorjohn/rotten-souls/blob/HEAD/src/entities/boss.ts] (L50, L56, L218–L231, L261–L269). Death plays `Death01` and fires `onDeath` once after `2.6` s [https://github.com/igorjohn/rotten-souls/blob/HEAD/src/entities/boss.ts] (L201–L208, L246–L253).

## Timing, Parry, Posture, and Hit Stop

Attack windows are normalized clip fractions (`0` to `1`) rather than seconds, so changing speed keeps hitboxes synced [https://github.com/igorjohn/rotten-souls/blob/HEAD/src/entities/combat.ts] (L7–L9).

| Item | Value | Unit | Notes / Source |
|---|---|---|---|
| Player `light` (`Sword_Attack`) | `2.4x` speed; `0.625` s total (`0.63` comment); window `0.26–0.46` (`0.16–0.29` s derived); `recovery` `0.08` | multiplier / s / fraction | `17` dmg, `20` stamina, `2.1` m reach, `1.25` m radius, `3.2` m/s lunge [https://github.com/igorjohn/rotten-souls/blob/HEAD/src/entities/combat.ts] (L95–L109) |
| Player `heavy` (`Sword_Attack`) | `1.35x` speed; `1.11` s total; window `0.42–0.62` (`0.47–0.69` s derived); `recovery` `0.18` | multiplier / s / fraction | `34` dmg, `34` stamina, `2.5` m reach, `1.45` m radius, `4` m/s lunge [https://github.com/igorjohn/rotten-souls/blob/HEAD/src/entities/combat.ts] (L110–L123) |
| Boss `overhead` (`Sword_Attack`) | `0.62x` P1 (`0.756x` P2); `2.42` s P1 derived; window `0.46–0.63`; `recovery` `1.05` | multiplier / s / fraction | `22` dmg P1 (`25` rounded P2), `3.9` m reach, `2.1` m radius, `2.6` m/s lunge [https://github.com/igorjohn/rotten-souls/blob/HEAD/src/entities/combat.ts] (L133–L145) [https://github.com/igorjohn/rotten-souls/blob/HEAD/src/entities/boss.ts] (L78–L79, L359) |
| Boss `sweep` (`Punch_Cross`) | `0.85x` P1 (`1.037x` P2); clip length unstated; window `0.34–0.55`; `recovery` `0.75` | multiplier / fraction / s | `16` dmg P1 (`18` P2), `3.4` m reach, `2.7` m radius, `1.6` m/s lunge [https://github.com/igorjohn/rotten-souls/blob/HEAD/src/entities/combat.ts] (L147–L159) |
| Boss `thrust` (`Punch_Jab`) | `1.05x` P1 (`1.281x` P2); clip length unstated; window `0.28–0.44`; `recovery` `0.55` | multiplier / fraction / s | `14` dmg P1 (`16` P2), `4.2` m reach, `1.9` m radius, `5.4` m/s lunge [https://github.com/igorjohn/rotten-souls/blob/HEAD/src/entities/combat.ts] (L161–L173) |
| Boss cooldowns & combo | P1 `1.9–2.9`; P2 `1.15–1.85`; combo `0.12`; wake `1.8`; reset `1.2`; post-roar `0.5`; post-hit min `0.45` | s | [https://github.com/igorjohn/rotten-souls/blob/HEAD/src/entities/boss.ts] (L78–L79, L173, L183, L258, L266, L371) |
| Boss roar / death delay | `2.1` roar; `2.6` death callback | s | [https://github.com/igorjohn/rotten-souls/blob/HEAD/src/entities/boss.ts] (L249, L384) |
| Boss poise / posture & stagger | `34` HP threshold; `0.32` stagger | HP / s | One heavy or two lights stagger [https://github.com/igorjohn/rotten-souls/blob/HEAD/src/entities/boss.ts] (L50–L56) |
| Camera shake | `0.28` | s | Decays linearly [https://github.com/igorjohn/rotten-souls/blob/HEAD/src/entities/camera-rig.ts] (L62–L65, L130–L135) |
| Anim cross-fade | `0.18` default; `0.12` attack; `0.08` hit; `0.15` death/roar; `0.14` post-hit | s | [https://github.com/igorjohn/rotten-souls/blob/HEAD/src/entities/anim/rig.ts] (L123) [https://github.com/igorjohn/rotten-souls/blob/HEAD/src/entities/boss.ts] (L206, L230, L267, L329, L387) |
| Parry / block window | None | n/a | Cut when weapon became shieldless greatsword [https://github.com/igorjohn/rotten-souls/blob/HEAD/README.md] (L164) |
| Hit stop | Not present | n/a | Absent from all six files |

## How Blades Hit

Hit detection ignores blade meshes and bones [https://github.com/igorjohn/rotten-souls/blob/HEAD/src/entities/combat.ts] (L43–L46). Instead, `sweepHit` places a sphere at `reach` metres ahead of the attacker's facing and at `0.55` times attacker height, testing squared distance against `(attack.radius + target.hitRadius)^2` [https://github.com/igorjohn/rotten-souls/blob/HEAD/src/entities/combat.ts] (L48–L65). Targets ignore hits when dead or invulnerable [https://github.com/igorjohn/rotten-souls/blob/HEAD/src/entities/combat.ts] (L55). The boss separates his physics capsule radius (`0.85` m) from `HIT_RADIUS` (`1.4` m) so collision tuning never shrinks combat reach; his `hitCenter` sits at `0.45 * HEIGHT` [https://github.com/igorjohn/rotten-souls/blob/HEAD/src/entities/boss.ts] (L22–L28, L128–L133). `AttackRun` tracks `hitLanded` so each swing damages at most once, while moving the boss forward at `lunge` blended by `14 * dt` during the active window [https://github.com/igorjohn/rotten-souls/blob/HEAD/src/entities/combat.ts] (L68–L88) [https://github.com/igorjohn/rotten-souls/blob/HEAD/src/entities/boss.ts] (L347–L363).

## Trails, Slashes, Cloth, Camera, and Post Effects

These six files contain **no code** for blade trails, slash meshes, or cloth simulation. The only visual-effect hook visible here is the boss `telegraph` getter (ramps `0→1` up to `windowStart`, then `1→0`, or `1` during `roar`), which the README explains drives glowing armour embers that charge up and burst on impact [https://github.com/igorjohn/rotten-souls/blob/HEAD/src/entities/boss.ts] (L145–L161) [https://github.com/igorjohn/rotten-souls/blob/HEAD/README.md] (L17–L19).

**Camera:** `CameraRig` is an over-the-shoulder rig pivoting at `1.55 * (height / 1.85)` m [https://github.com/igorjohn/rotten-souls/blob/HEAD/src/entities/camera-rig.ts] (L5, L102–L103). Free-cam uses `0.62` m shoulder offset and `4.3` m distance; lock-on widens shoulder offset to `1.05` m, adjusts distance to `min(5.4, 3.6 + flat * 0.12)` m, lerps yaw (`7 * dt`) and pitch (`6 * dt`, clamped `-0.52` to `0.95` radians), blends look target `40%` toward `target.y + 1.4` m, and adds the shoulder offset *after* blending [https://github.com/igorjohn/rotten-souls/blob/HEAD/src/entities/camera-rig.ts] (L6–L12, L105–L156). World collision casts a Rapier ray from pivot to desired camera against `LAYER.player | LAYER.world`, clamping `0.34` m short of hits with a `1.5` m floor [https://github.com/igorjohn/rotten-souls/blob/HEAD/src/entities/camera-rig.ts] (L13–L14, L177–L196). Cinematics interpolate with smoothstep `t^2 * (3 - 2t)` [https://github.com/igorjohn/rotten-souls/blob/HEAD/src/entities/camera-rig.ts] (L161–L174).

**Post effects and rendering:** The README describes `WebGPURenderer` with TSL post-processing and automatic WebGL2 fallback with reduced effects [https://github.com/igorjohn/rotten-souls/blob/HEAD/README.md] (L30–L32, L83–L84). Three quality profiles (`alto`, `medio`, `baixo`) step down one way if frame intervals stay over `21` ms for `3` s: `medio` caps DPR at `1.25`, `1024` shadows, `6` AO samples, and `8` pooled brazier point lights; `baixo` caps DPR at `1.0`, drops AO and normals MRT, uses plain PCF shadows, and `6` lights, making pixels `2.4x` cheaper than high [https://github.com/igorjohn/rotten-souls/blob/HEAD/README.md] (L58–L73).

## Disagreements Across Files

- **Boss height:** README says four and a half metres; `boss.ts` uses `HEIGHT = 4.62` m [https://github.com/igorjohn/rotten-souls/blob/HEAD/README.md] (L4) [https://github.com/igorjohn/rotten-souls/blob/HEAD/src/entities/boss.ts] (L13).
- **Shared rig:** `rig.ts` says one CC0 GLB serves both player and boss, whereas the README lists 47.5 Higgsfield credits for the rigged boss model and `?mannequim` to swap in the placeholder [https://github.com/igorjohn/rotten-souls/blob/HEAD/src/entities/anim/rig.ts] (L51–L52) [https://github.com/igorjohn/rotten-souls/blob/HEAD/README.md] (L91–L93, L102–L104).
- **Documentation language:** README is English yet says all documentation is in Portuguese; code comments are Portuguese [https://github.com/igorjohn/rotten-souls/blob/HEAD/README.md] (L136) [https://github.com/igorjohn/rotten-souls/blob/HEAD/src/entities/combat.ts] (L4–L10).

## What Is Clever and What Is Weak

**Clever:**
- Cloning each `AnimationClip` into a pair of `AnimationAction`s lets `crossFadeFrom` blend repeated identical attacks, fixing a `125` cm single-frame hand snap during light combos [https://github.com/igorjohn/rotten-souls/blob/HEAD/src/entities/anim/rig.ts] (L89–L112).
- Normalized clip-fraction hit windows keep variable-speed attacks synced without retiming data [https://github.com/igorjohn/rotten-souls/blob/HEAD/src/entities/combat.ts] (L7–L9).
- Fixed-size point-light pooling avoids Three.js shader recompiles when braziers enter range [https://github.com/igorjohn/rotten-souls/blob/HEAD/README.md] (L71–L73).
- Decoupled capsule radius (`0.85` m) and `HIT_RADIUS` (`1.4` m) plus a dev-only `POST /__shot` screenshot endpoint streamline tuning [https://github.com/igorjohn/rotten-souls/blob/HEAD/src/entities/boss.ts] (L22–L28) [https://github.com/igorjohn/rotten-souls/blob/HEAD/vite.config.ts] (L9–L37).

**Weak:**
- `AttackDef.recovery`, `AttackRun.advance`, and `AttackRun.time` are never used by `boss.ts` [https://github.com/igorjohn/rotten-souls/blob/HEAD/src/entities/combat.ts] (L26, L74–L91) [https://github.com/igorjohn/rotten-souls/blob/HEAD/src/entities/boss.ts] (L337–L379).
- `boss.reset()` forgets to reset `this.combo = false` [https://github.com/igorjohn/rotten-souls/blob/HEAD/src/entities/boss.ts] (L177–L194).
- `updateCinematic` never syncs `yaw`, `pitch`, or `distance` on exit, contradicting its comment about seamless return [https://github.com/igorjohn/rotten-souls/blob/HEAD/src/entities/camera-rig.ts] (L72–L76, L161–L174).
- Camera collision raycast includes `LAYER.player`, and shake uses unsmoothed per-frame random jitter [https://github.com/igorjohn/rotten-souls/blob/HEAD/src/entities/camera-rig.ts] (L130–L135, L190).
- `STRIKE_RANGE` (`5.2` m) slightly exceeds `overhead.reach + 1.2` (`5.1` m), creating a `0.1` m gap where `thrust` fires inside strike range [https://github.com/igorjohn/rotten-souls/blob/HEAD/src/entities/boss.ts] (L47, L317).
- Frame time jumped from `5.2` ms to `14.6` ms with skinned meshes, untested on weak laptops, and no KTX2 textures [https://github.com/igorjohn/rotten-souls/blob/HEAD/README.md] (L156–L163).

## What to Copy for a Browser Samurai Game

1. Define every attack's active window as normalized clip progress (`0–1`), not seconds.
2. Keep two cloned `AnimationAction` instances per clip so combo chains cross-fade cleanly.
3. Separate physics collision radius from combat `hitRadius`.
4. Use simple forward chest-height sphere checks (`once` per swing) before adding bone-level hitboxes.
5. Expose a single `telegraph` scalar (`0→1→0`) driving VFX cues aligned to `windowStart`.
6. Cut enemy turn rate sharply during active swings (`0.5` vs `3.4` rad/s) so side-steps reward timing.
7. Pool point lights at a fixed count per quality tier to prevent shader recompiles.
8. Add one-way automatic quality step-down when frame time exceeds budget for `3` s.
9. Offset lock-on shoulder camera *after* blending between player and enemy positions.
10. Add a Vite dev-only screenshot endpoint and URL query flags (`?stats`, quality overrides) for fast debugging.

## Best Pages

- [https://github.com/igorjohn/rotten-souls/blob/HEAD/src/entities/boss.ts] — Full boss state machine, distance bands, phase multipliers, poise stagger, and telegraph scalar.
- [https://github.com/igorjohn/rotten-souls/blob/HEAD/src/entities/combat.ts] — Normalized attack definitions, player/boss numbers, and sphere-overlap hit detection.
- [https://github.com/igorjohn/rotten-souls/blob/HEAD/src/entities/anim/rig.ts] — Action-pair cloning trick to fix repeated-clip cross-fade snaps.
- [https://github.com/igorjohn/rotten-souls/blob/HEAD/src/entities/camera-rig.ts] — Over-the-shoulder lock-on framing, right-vector math, and Rapier raycast wall clamping.
- [https://github.com/igorjohn/rotten-souls/blob/HEAD/README.md] — Architecture, licence, quality-profile step-down rules, light pooling, and performance budget.
- [https://github.com/igorjohn/rotten-souls/blob/HEAD/vite.config.ts] — Minimal chunking for Three.js/Rapier and dev-only screenshot capture middleware.
