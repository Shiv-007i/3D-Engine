# Code: Ashen Coil

> Summed up by a Gemini worker from saved web pages on 25 December 2026, and only spot-checked. Links stand behind the facts: open them before you build on a number.

## Overview and Licence

Ashen Coil is a procedural 3D Souls-like vertical slice built in TypeScript and Three.js with no downloaded models, textures, or audio files [https://github.com/Schmiedey/ashen-coil/blob/HEAD/README.md]. It contains one arena, one boss, and one weapon set, with no leveling, inventory, equipment, multiplayer, or saves [https://github.com/Schmiedey/ashen-coil/blob/HEAD/README.md]. Running locally requires Node.js 18+ [https://github.com/Schmiedey/ashen-coil/blob/HEAD/README.md]. The build configuration uses `vite-plugin-singlefile`, `base: "./"`, `assetsInlineLimit: 100000000`, and `cssCodeSplit: false` to bundle everything into one file [https://github.com/Schmiedey/ashen-coil/blob/HEAD/vite.config.ts]. Both dev and preview servers listen on port `8742` with `host: true` and `allowedHosts: true` [https://github.com/Schmiedey/ashen-coil/blob/HEAD/vite.config.ts]. The README separately warns not to use `localhost:4317` because BrowserOS often occupies it [https://github.com/Schmiedey/ashen-coil/blob/HEAD/README.md].

The README states the licence as MIT and links to a `LICENSE` file not included among the supplied pages [https://github.com/Schmiedey/ashen-coil/blob/HEAD/README.md]. Neither `boss.ts` nor `vite.config.ts` contains a licence header [https://github.com/Schmiedey/ashen-coil/blob/HEAD/src/game/boss.ts] [https://github.com/Schmiedey/ashen-coil/blob/HEAD/vite.config.ts].

The README lists eight modules under `src/game/`: `engine.ts`, `player.ts`, `boss.ts`, `world.ts`, `rig.ts`, `textures.ts`, `audio.ts`, and `input.ts` [https://github.com/Schmiedey/ashen-coil/blob/HEAD/README.md]. Only `boss.ts` is supplied here; no standard enemy AI exists in these files [https://github.com/Schmiedey/ashen-coil/blob/HEAD/src/game/boss.ts].

## Boss AI and Attack Selection

The boss (`Ashen Warden, Keeper of the Coil`) starts with `640` HP, `90` max poise, `3200` souls reward, and a `1.2` s initial attack cooldown [https://github.com/Schmiedey/ashen-coil/blob/HEAD/src/game/boss.ts] (, `Boss` fields). It runs a seven-state machine: `dormant`, `roar`, `chase`, `strafe`, `attack`, `stagger`, and `dead` [https://github.com/Schmiedey/ashen-coil/blob/HEAD/src/game/boss.ts] (, `BossState`). Awakening transitions `dormant` to a `2.6` s `roar`, then into `chase` [https://github.com/Schmiedey/ashen-coil/blob/HEAD/src/game/boss.ts].

During `chase`, the boss turns toward the player at `2.4` rad/s, walks at `2.7` world units/s in phase 1 or `3.5` in phase 2, advances when distance exceeds `3.6`, and backs up (`-0.4` multiplier) when closer or equal [https://github.com/Schmiedey/ashen-coil/blob/HEAD/src/game/boss.ts]. When the player is alive, cooldown is `<= 0`, and distance is `< 12`, it calls `chooseAttack` [https://github.com/Schmiedey/ashen-coil/blob/HEAD/src/game/boss.ts]. Otherwise, if cooldown is `> 0` and distance is `< 4.4`, it enters `strafe` with probability `delta * 0.7` per frame, circling left or right at `2.6` units/s while turning at `3` rad/s until `1.1` s elapses or cooldown hits `0` with probability `delta * 3` [https://github.com/Schmiedey/ashen-coil/blob/HEAD/src/game/boss.ts].

Attack selection builds a weighted candidate array: phase 1 puts `slam`, `sweep`, and `combo` once each (equal `1:1:1` weights); phase 2 appends `quake`, `charge`, and a second `combo`, doubling `combo`'s weight (`combo: 2`, others `1` each) [https://github.com/Schmiedey/ashen-coil/blob/HEAD/src/game/boss.ts] (`chooseAttack`). Each attack is kept only if phase requirements pass, distance is at least `minRange`, and distance does not exceed `range + lunge * 0.42 + 1.6` [https://github.com/Schmiedey/ashen-coil/blob/HEAD/src/game/boss.ts]:

- `slam`: `0` to `8.25` units (phase 1 and 2) [https://github.com/Schmiedey/ashen-coil/blob/HEAD/src/game/boss.ts].
- `sweep`: `0` to `8.09` units (phase 1 and 2) [https://github.com/Schmiedey/ashen-coil/blob/HEAD/src/game/boss.ts].
- `combo`: `0` to `7.94` units (phase 1 and 2, double weight in phase 2) [https://github.com/Schmiedey/ashen-coil/blob/HEAD/src/game/boss.ts].
- `quake`: `0` to `10.60` units (phase 2 only) [https://github.com/Schmiedey/ashen-coil/blob/HEAD/src/game/boss.ts].
- `charge`: `7.00` to `10.68` units (phase 2 only) [https://github.com/Schmiedey/ashen-coil/blob/HEAD/src/game/boss.ts].

If no attack is viable, `chooseAttack` returns silently without resetting cooldown, keeping the boss in `chase` [https://github.com/Schmiedey/ashen-coil/blob/HEAD/src/game/boss.ts]. Otherwise it picks uniformly from viable entries, clears hit flags, enters `attack`, and emits `onWindup` [https://github.com/Schmiedey/ashen-coil/blob/HEAD/src/game/boss.ts].

During an attack, the boss tracks the player at `1.9` rad/s only before `0.75 * firstWindow.from` [https://github.com/Schmiedey/ashen-coil/blob/HEAD/src/game/boss.ts] (`runAttack`). Non-charge attacks lunge only while distance exceeds `2.4` and scaled time is within `(window.from - 0.14, window.to)`; `charge` sets forward speed directly to `14` while `0.6 < t < 1.32` [https://github.com/Schmiedey/ashen-coil/blob/HEAD/src/game/boss.ts]. When `health <= 640 * 0.55` (`352` HP), the boss enters phase 2, clears poise, replays `roar`, and emits `onPhaseTwo` [https://github.com/Schmiedey/ashen-coil/blob/HEAD/src/game/boss.ts] (`takeDamage`). Reaching `90` accumulated poise enters a `2.2` s `stagger` and resets poise [https://github.com/Schmiedey/ashen-coil/blob/HEAD/src/game/boss.ts]. After each attack ends, cooldown becomes `0.95`–`1.85` s in phase 1 or `0.50`–`1.10` s in phase 2 [https://github.com/Schmiedey/ashen-coil/blob/HEAD/src/game/boss.ts].

## Timing, Poise, and Combat Numbers

In `boss.ts`, phase 2 multiplies attack elapsed time by `1.18`, compressing real-time durations by dividing by `1.18` [https://github.com/Schmiedey/ashen-coil/blob/HEAD/src/game/boss.ts]. Distances and lunge speeds carry no explicit unit labels in the code, only Three.js world units and radians [https://github.com/Schmiedey/ashen-coil/blob/HEAD/src/game/boss.ts].

| Mechanic / Attack | Phase 1 Value | Phase 2 Real-Time (÷1.18) | Unit | Source |
|---|---|---|---|---|
| `slam` total / active window | `1.72` / `0.88–1.04` | `1.46` / `0.75–0.88` | s | [https://github.com/Schmiedey/ashen-coil/blob/HEAD/src/game/boss.ts] |
| `slam` damage / range / arc / lunge | `24` / `4.8` / `1.15` / `4.4` | same | HP / u / rad / u/s | [https://github.com/Schmiedey/ashen-coil/blob/HEAD/src/game/boss.ts] |
| `sweep` total / active window | `1.58` / `0.72–0.96` | `1.34` / `0.61–0.81` | s | [https://github.com/Schmiedey/ashen-coil/blob/HEAD/src/game/boss.ts] |
| `sweep` damage / range / arc / lunge | `20` / `5.4` / `2.5` / `2.6` | same | HP / u / rad / u/s | [https://github.com/Schmiedey/ashen-coil/blob/HEAD/src/game/boss.ts] |
| `combo` total | `2.35` | `1.99` | s | [https://github.com/Schmiedey/ashen-coil/blob/HEAD/src/game/boss.ts] |
| `combo` hit 1 / 2 / 3 windows | `0.62–0.80` / `1.12–1.30` / `1.78–1.98` | `0.53–0.68` / `0.95–1.10` / `1.51–1.68` | s | [https://github.com/Schmiedey/ashen-coil/blob/HEAD/src/game/boss.ts] |
| `combo` hit 1 / 2 / 3 damage | `16` / `18` / `24` | same | HP | [https://github.com/Schmiedey/ashen-coil/blob/HEAD/src/game/boss.ts] |
| `combo` range / arc / lunge | `5` / `1.6` / `3.2` | same | u / rad / u/s | [https://github.com/Schmiedey/ashen-coil/blob/HEAD/src/game/boss.ts] |
| `quake` total / active window | phase 2 only | `1.78` (`2.1` scaled) / `0.98–1.10` (`1.16–1.30` scaled) | s | [https://github.com/Schmiedey/ashen-coil/blob/HEAD/src/game/boss.ts] |
| `quake` damage / range / arc / lunge | phase 2 only | `28` / `9` / `2π` / `0` | HP / u / rad / u/s | [https://github.com/Schmiedey/ashen-coil/blob/HEAD/src/game/boss.ts] |
| `charge` total / active window | phase 2 only | `1.57` (`1.85` scaled) / `0.56–1.10` (`0.66–1.30` scaled) | s | [https://github.com/Schmiedey/ashen-coil/blob/HEAD/src/game/boss.ts] |
| `charge` damage / range / arc / lunge | phase 2 only | `22` / `3.2` / `1.5` / `14` | HP / u / rad / u/s | [https://github.com/Schmiedey/ashen-coil/blob/HEAD/src/game/boss.ts] |
| Attack cooldown | `0.95–1.85` (`1.2` initial) | `0.50–1.10` | s | [https://github.com/Schmiedey/ashen-coil/blob/HEAD/src/game/boss.ts] |
| Roar / death animation | `2.6` / `2.6` | same | s | [https://github.com/Schmiedey/ashen-coil/blob/HEAD/src/game/boss.ts] |
| Boss poise threshold / stagger | `90` / `2.2` | same | poise / s | [https://github.com/Schmiedey/ashen-coil/blob/HEAD/src/game/boss.ts] |
| Stagger punish multiplier | `2.1` | same | × damage | [https://github.com/Schmiedey/ashen-coil/blob/HEAD/README.md] |
| Player roll i-frames | `0.05–0.42` | n/a | s | [https://github.com/Schmiedey/ashen-coil/blob/HEAD/README.md] |
| Player guard absorption / Estus | `84%` / `5` × `45` | n/a | % / charges × HP | [https://github.com/Schmiedey/ashen-coil/blob/HEAD/README.md] |
| Shockwave collision / max time | n/a | `0.55` / `0.9` | s | [https://github.com/Schmiedey/ashen-coil/blob/HEAD/src/game/boss.ts] |

**Missing from these files:** Parry windows, hit stop, player attack timings, player posture/stamina numbers, and Estus drink duration are absent from all three supplied files [https://github.com/Schmiedey/ashen-coil/blob/HEAD/README.md] [https://github.com/Schmiedey/ashen-coil/blob/HEAD/src/game/boss.ts] [https://github.com/Schmiedey/ashen-coil/blob/HEAD/vite.config.ts].

## How Blades Hit

`boss.ts` does not query the weapon mesh or run swept blade collision [https://github.com/Schmiedey/ashen-coil/blob/HEAD/src/game/boss.ts]. Instead, `attackProbe()` checks if any attack window matches the current scaled time and has not been consumed, then returns a polar-sector descriptor containing `origin`, `facing`, `range`, `arc`, and `damage` [https://github.com/Schmiedey/ashen-coil/blob/HEAD/src/game/boss.ts]. Calling `markWindowConsumed()` records that window index in `windowsHit` so one swing cannot hit twice [https://github.com/Schmiedey/ashen-coil/blob/HEAD/src/game/boss.ts]. Separately, `shockwaveRadius()` exposes an expanding ring radius (`1 + shockTime * 12`) while `shockTime <= 0.55` s [https://github.com/Schmiedey/ashen-coil/blob/HEAD/src/game/boss.ts]. How `engine.ts` resolves sector tests, blocking, dodging, or player-to-boss hits is outside these files [https://github.com/Schmiedey/ashen-coil/blob/HEAD/README.md].

## Trails, Slashes, Cloth, Camera, and Post Effects

No ribbon trails or slash meshes appear in these files [https://github.com/Schmiedey/ashen-coil/blob/HEAD/src/game/boss.ts]. Boss attack readability relies on procedural joint poses, an additive `THREE.Sprite` glow on `rig.weaponTip` (`makeGlowSprite` at `128` px, scale `3.4`), an orange `PointLight` aura (intensity `1.1` phase 1, `3.4` phase 2, `+4` on hurt flash), glowing eyes (`3` / `5.2`), and an additive horizontal `RingGeometry(0.6, 1.1, 48)` for `quake` [https://github.com/Schmiedey/ashen-coil/blob/HEAD/src/game/boss.ts].

Characters are low-poly capsule-and-box rigs animated procedurally with no skeletal clips; textures, sky, glow sprites, and fog sheets are canvas-generated [https://github.com/Schmiedey/ashen-coil/blob/HEAD/README.md]. Capes use `PlaneGeometry` with per-vertex displacement [https://github.com/Schmiedey/ashen-coil/blob/HEAD/README.md]. The lock-on camera orbits the player/boss midpoint when toggled with `Q`, and rendering uses `ACESFilmicToneMapping`, PCF soft shadows, exponential fog, and `UnrealBloomPass` intensifying in phase 2 [https://github.com/Schmiedey/ashen-coil/blob/HEAD/README.md] (README_md.txt:18,39,55). Implementation details of camera, cloth, and post passes live outside the supplied files [https://github.com/Schmiedey/ashen-coil/blob/HEAD/README.md].

## Disagreements Between Files

- **Cape displacement driver:** `README.md` says vertex displacement follows movement speed [https://github.com/Schmiedey/ashen-coil/blob/HEAD/README.md], whereas `boss.ts` calls `animateCape(this.rig, this.animTime, 0.4)` with a hardcoded `0.4` [https://github.com/Schmiedey/ashen-coil/blob/HEAD/src/game/boss.ts].
- **Phase-2 speedup:** `README.md` states the boss speeds up `18%` [https://github.com/Schmiedey/ashen-coil/blob/HEAD/README.md]. In `boss.ts`, attack time scales by `1.18`, while chase speed jumps from `2.7` to `3.5` (`+29.6%`), walk gait frequency jumps from `3.2` to `4.4` (`+37.5%`), and cooldown drops from `0.95–1.85` s to `0.50–1.10` s [https://github.com/Schmiedey/ashen-coil/blob/HEAD/src/game/boss.ts].
- **Boss name:** `README.md` uses "Ashen Warden" [https://github.com/Schmiedey/ashen-coil/blob/HEAD/README.md], while `boss.ts` uses "Ashen Warden, Keeper of the Coil" [https://github.com/Schmiedey/ashen-coil/blob/HEAD/src/game/boss.ts].

## What Is Clever and What Is Weak

**Clever:** Calling `resetPose()` every frame before applying procedural rotations prevents pose drift across transitions [https://github.com/Schmiedey/ashen-coil/blob/HEAD/src/game/boss.ts]. Scaling attack time uniformly with one `speedScale` multiplier cleanly accelerates windups, lunges, and windows together [https://github.com/Schmiedey/ashen-coil/blob/HEAD/src/game/boss.ts]. Stopping rotation tracking at `0.75 * firstWindow.from` makes attacks dodgeable by strafing [https://github.com/Schmiedey/ashen-coil/blob/HEAD/src/game/boss.ts]. Packaging zero-asset code with `vite-plugin-singlefile` yields one portable HTML build [https://github.com/Schmiedey/ashen-coil/blob/HEAD/vite.config.ts] (,20-21).

**Weak:**
- `finalizeTransform()` overwrites `rig.root.position.y` with `this.position.y` every frame, erasing both the `quake` leap and the `dead` kneel/fall drop written during animation [https://github.com/Schmiedey/ashen-coil/blob/HEAD/src/game/boss.ts].
- `takeDamage()` runs the phase-2 check before checking `health <= 0`; one hit taking health from above `352` directly to `0` triggers a phase-2 roar instead of death [https://github.com/Schmiedey/ashen-coil/blob/HEAD/src/game/boss.ts].
- `onSwing()` fires only inside `w.from <= t <= w.from + 0.03` (`~25.4` ms real time in phase 2), so frame spikes silently drop swing sounds [https://github.com/Schmiedey/ashen-coil/blob/HEAD/src/game/boss.ts].
- `stagger` velocity damping (`* 0.82`) and `weaponGlow` fade (`- 0.05`) ignore `delta` and become frame-rate dependent [https://github.com/Schmiedey/ashen-coil/blob/HEAD/src/game/boss.ts].
- In `combo`, after hit 3 ends (`t >= 1.98`), `findIndex` returns `-1` and clamps to `0`, snapping recovery toward hit 1's pose [https://github.com/Schmiedey/ashen-coil/blob/HEAD/src/game/boss.ts].
- `weaponGlow` charges only against `windows[0].from`, leaving combo hits 2 and 3 unlit [https://github.com/Schmiedey/ashen-coil/blob/HEAD/src/game/boss.ts].
- `vite.config.ts` enables `host: true` and `allowedHosts: true` on dev and preview servers [https://github.com/Schmiedey/ashen-coil/blob/HEAD/vite.config.ts].
- `README.md` has an empty `Troubleshooting` section [https://github.com/Schmiedey/ashen-coil/blob/HEAD/README.md].

## What to copy for a browser samurai game

1. Define every attack as data with total time, active windows, damage, range, arc, lunge, and minRange.
2. Freeze enemy turn tracking before impact (for example `75%` of windup) so side-steps work fairly.
3. Track consumed hit windows and sound cues separately, firing sound on `t >= w.from` with a boolean flag, not a narrow band.
4. Keep enemy damage checks ordered: test `health <= 0` before phase transitions.
5. Apply vertical animation offsets on a child body/torso node, never on the root overwritten by physics position.
6. Scale all damping, glow fades, and cloth motion by `delta` and actual velocity.
7. Charge blade-tip telegraph glow before *every* window inside multi-hit combos, not only the first.
8. Gate attacks by `minRange` and `range + lunge * 0.42 + margin` to keep spacing readable.
9. Expose an attack probe (sector or capsule) and mark windows consumed once per hit to avoid multi-frame hits.
10. Use `vite-plugin-singlefile` plus procedural canvas/Web Audio assets when targeting instant single-file browser play.

## Best pages

- `https://github.com/Schmiedey/ashen-coil/blob/HEAD/src/game/boss.ts` — Full boss state machine, attack definitions, weighted selection, phase-2 scaling, poise, telegraphs, and probe interface.
- `https://github.com/Schmiedey/ashen-coil/blob/HEAD/README.md` — Controls, player combat numbers (i-frames, guard, Estus, stagger multiplier), procedural architecture, module map, and MIT licence.
- `https://github.com/Schmiedey/ashen-coil/blob/HEAD/vite.config.ts` — Single-file Vite bundling settings and dev/preview server configuration.
