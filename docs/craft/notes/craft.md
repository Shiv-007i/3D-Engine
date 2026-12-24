# Craft of weapon animation; IK in Three.js

> Summed up by a Gemini worker from saved web pages on 25 December 2026, and only spot-checked. Links stand behind the facts: open them before you build on a number.

## Sword Attack Phases, Timing, and Frame Numbers

A sword swing is broken into five sequential phases: idle ready stance, anticipation (wind-up/telegraph), active swing, follow-through, and recovery `[https://mocaponline.com/blogs/mocap-news/sword-melee-animation-guide]`. At 30 fps, a light swing phase lasts 6–12 frames (0.2–0.4 seconds) and a heavy swing phase lasts 12–24 frames (0.4–0.8 seconds) `[https://mocaponline.com/blogs/mocap-news/sword-melee-animation-guide]`. Including wind-up and recovery, a full light attack spans 20–35 frames and a full heavy attack spans 45–80 frames `[https://mocaponline.com/blogs/mocap-news/sword-melee-animation-guide]`.

Weight and timing rules govern each class and phase:

- **One-handed swords:** swings complete in 0.4–0.8 seconds, with full arm extension, a wrist snap at peak swing, and a relaxed off-hand `[https://mocaponline.com/blogs/mocap-news/sword-melee-animation-guide]`.
- **Two-handed swords:** both hands stay gripped, full trunk rotation drives power, heavy recovery lasts 0.8–1.5 seconds, and momentum carries the blade past the target `[https://mocaponline.com/blogs/mocap-news/sword-melee-animation-guide]`.
- **Dual wield:** hands alternate in choreography while the off-hand weapon holds guard; finishers often swing both together `[https://mocaponline.com/blogs/mocap-news/sword-melee-animation-guide]`.
- **Anticipation:** minimal for light attacks at 0.1–0.2 seconds, full coil or high raise for heavy attacks `[https://mocaponline.com/blogs/mocap-news/sword-melee-animation-guide]`.
- **Velocity curve:** peak blade speed hits roughly 60–70% through the swing arc rather than at the end `[https://mocaponline.com/blogs/mocap-news/sword-melee-animation-guide]`. To make a sword feel heavy without sluggishness, wind up briskly, accelerate into contact, then slow the post-contact deceleration `[https://mocaponline.com/blogs/mocap-news/sword-melee-animation-guide]`.
- **Follow-through and recovery:** horizontal slashes overshoot past center by 30–60 degrees before slowing; missed heavy attacks in souls-like games leave a 1–2 second recovery window matched to gameplay exposure `[https://mocaponline.com/blogs/mocap-news/sword-melee-animation-guide]`.
- **Katana idle stance:** one hand on grip, relaxed hang at mid-thigh, slight forward lean `[https://mocaponline.com/blogs/mocap-news/sword-melee-animation-guide]`.

Hitboxes, trails, combos, defense, and distance variants tie directly to animation frames:

- **Event-driven hitboxes and trails:** fire `HitboxStart` and `HitboxEnd` animation notifies rather than fixed timers so slow-motion or speed buffs stay synced `[https://mocaponline.com/blogs/mocap-news/sword-melee-animation-guide]`. Weapon trails turn on at swing start (not anticipation) and shut off as velocity drops in follow-through, with length and brightness scaling to blade-bone world velocity delta `[https://mocaponline.com/blogs/mocap-news/sword-melee-animation-guide]`.
- **Swept collision:** test a capsule or swept sphere from the previous frame's blade-tip bone position to the current frame's position to stop fast katana slashes from tunneling through thin targets in one frame `[https://mocaponline.com/blogs/mocap-news/sword-melee-animation-guide]`.
- **Combos and cancels:** open the next-attack input window around 70% through recovery, paired with a brief input buffer and dodge/block cancel transitions `[https://mocaponline.com/blogs/mocap-news/sword-melee-animation-guide]`. A minimal library covers 6 strings: 3-hit light, 2-hit heavy, light-to-heavy finisher, dodge attack, jump attack, and falling attack `[https://mocaponline.com/blogs/mocap-news/sword-melee-animation-guide]`. A 3-hit chain escalates from fast minimal slash to slower reverse slash with torso rotation to a high-commitment finisher `[https://mocaponline.com/blogs/mocap-news/sword-melee-animation-guide]`.
- **Defense:** block idles must stay visually comfortable for 5–10 seconds; parry deflection motions last 0.2–0.3 seconds maximum with a 4–8 frame active parry window `[https://mocaponline.com/blogs/mocap-news/sword-melee-animation-guide]`.
- **Impact feedback:** directional hit reactions (left, right, front, back) run 0.3–0.5 seconds and remain interruptible `[https://mocaponline.com/blogs/mocap-news/sword-melee-animation-guide]`. At contact, slow the attacker's weapon for 2–4 frames and trigger a 1–4 frame zero-time hit stop `[https://mocaponline.com/blogs/mocap-news/sword-melee-animation-guide]`.
- **Range variants:** close light attacks target 1–1.5 m, mid heavy swings target 1.5–2.5 m, and root-motion lunges close 2.5–4 m `[https://mocaponline.com/blogs/mocap-news/sword-melee-animation-guide]`.

## Studio Approaches: Weight, Readability, and Staging

### God of War: Weapon Readability

Animator Avery Adams (Insomniac Games; previously God of War: Ragnarök) recommends adding sideways rotation—called "adding English"—to blades during swings `[https://80.lv/articles/tips-on-weapon-attack-animation-from-god-of-war-animator]`. Even when rotating a blade flat to the camera feels odd in isolation, showing its broader face creates a bigger, clearer silhouette during gameplay `[https://80.lv/articles/tips-on-weapon-attack-animation-from-god-of-war-animator]`. No frame numbers are provided `[https://80.lv/articles/tips-on-weapon-attack-animation-from-god-of-war-animator]`.

### Guilty Gear: Stepped Posing, VFX Sync, and Camera Framing

In a 70-hour Maya study modeled on Guilty Gear Strive, animator Minh Nguyen built combos using low frame rates and fully stepped animation without in-between polish `[https://80.lv/articles/animating-guilty-gear-inspired-fighting-game-combo-in-maya/]`. Because stepped poses without smears can read stiff, he added scarf secondary motion and 2D effects—speed lines, rim light, impact frames, sparks, and smoke—time-remapped to hit stops `[https://80.lv/articles/animating-guilty-gear-inspired-fighting-game-combo-in-maya/]`. Holding anticipation longer sells heavy blows, delayed follow-through suits upper-body-heavy rigs, and reusing finger, mouth, and scarf clips via Studio Library saves time `[https://80.lv/articles/animating-guilty-gear-inspired-fighting-game-combo-in-maya/]`. He added a practice dummy solely to tune hit-stop timing and deliberately slid the character across the ground to mimic classic 2D fighters `[https://80.lv/articles/animating-guilty-gear-inspired-fighting-game-combo-in-maya/]`.

Strive environment artist Genki Mamada notes that a fixed lateral camera limits visible 3D background depth and requires stages not to outshine fighters so incoming attacks stay readable `[https://dexerto.com/gaming/guilty-gear-strive-artists-explain-biggest-challenges-bringing-fighting-games-to-life-2839342]`. Producer Ken Miyauchi adds that stage lighting, such as leaf shadows falling across fighters, integrates characters while preserving contrast; 2D artist Shoichi Kitazono starts key character art from a personality-driven pose shape `[https://dexerto.com/gaming/guilty-gear-strive-artists-explain-biggest-challenges-bringing-fighting-games-to-life-2839342]`.

### Hi-Fi Rush: Sketch-to-Game and 60 FPS Toon Pipeline

Neither Hi-Fi Rush page contains weapon frame numbers `[https://80.lv/articles/a-look-at-animations-made-for-hi-fi-rush]` `[https://80.lv/articles/the-making-of-hi-fi-rush-s-3d-toon-rendering-style]`. One article simply points to animator David GM's Instagram demos progressing from rough sketches to finalized game animations `[https://80.lv/articles/a-look-at-animations-made-for-hi-fi-rush]`. The second summarizes a GDC 2024 talk on Tango Gameworks' Unreal Engine 4 deferred toon renderer, combining customized and added passes—comic shader, toon light, static shadow map, global illumination, and toon face shadow—inside deferred post-process volumes for both characters and environments at 60 FPS native resolution `[https://80.lv/articles/the-making-of-hi-fi-rush-s-3d-toon-rendering-style]`.

### Black Myth: Wukong: Mocap Plus Keyframe Handoff

Black Myth: Wukong recorded martial arts motion capture over 6 years inside a roughly 5-meter-tall room lined with dozens of cameras and performers in reflective-dot suits `[https://www.globaltimes.cn/page/202408/1318458.shtml?id=11]`. Revision shoots sometimes ran from 10 a.m. to 2 a.m. the next day `[https://global.chinadaily.com.cn/a/202409/01/WS66d3ad1aa3108f29c1fc96bb.html]`. Before filming, performers briefed directors on each character's personality, signature weapon, and moves, blending Chinese martial arts (monkey-style staff, swordplay for Daoist Mi) with traditional opera rather than copying routines mechanically `[https://global.chinadaily.com.cn/a/202409/01/WS66d3ad1aa3108f29c1fc96bb.html]` `[https://www.globaltimes.cn/page/202408/1318458.shtml?id=11]`. Superhuman actions like multiple mid-air somersaults were handed off to animators `[https://www.globaltimes.cn/page/202408/1318458.shtml?id=11]`.

## Three.js Inverse Kinematics Tools

- **`CCDIKSolver` (official addon):** imported from `three/addons/animation/CCDIKSolver.js` (source `examples/jsm/animation/CCDIKSolver.js`) to solve CCD inverse kinematics on a `SkinnedMesh` `[https://threejs.org/docs/pages/CCDIKSolver.html.md]`. Construct with `new CCDIKSolver(mesh, iks)` (default `[]`), inspect with `createHelper(sphereSize)`, and run `update(globalBlendFactor = 1.0)` or `updateOne(ik, overrideBlend = 1.0)` `[https://threejs.org/docs/pages/CCDIKSolver.html.md]`. Each `IK` config holds `target` and `effector` bone indices, `links`, `iteration` (default `1`; lower is faster, less precise), `minAngle`, `maxAngle`, and `blendFactor` `[https://threejs.org/docs/pages/CCDIKSolver.html.md]`. Each `BoneLink` specifies `index` (into `Skeleton.bones`), `limitation` (documented as `number`, rotation axis), `rotationMin`, `rotationMax`, and `enabled` (default `true`) `[https://threejs.org/docs/pages/CCDIKSolver.html.md]`.
- **FABRIK showcase thread:** a November–December 2026 Three.js forum post by `3Th` previews a work-in-progress FABRIK solver ("full ik" / "DINO IK") `[https://discourse.threejs.org/t/ik-fabrik-next-level/97878]`. The saved page contains no code, API, constraints, benchmarks, or repo URL; related forum links show prior community topics covering Fullik, FK/IK, and GLTF/GLB hand IK `[https://discourse.threejs.org/t/ik-fabrik-next-level/97878]`.

## Disagreements, Gaps, and Documentation Quirks

- **Hit-stop implementation (internal mismatch):** MoCap Online defines hit stop as a 1–4 frame zero-time pause in prose, but its UE5 blueprint recommends setting Global Time Dilation to `0.02` for 3–5 frames `[https://mocaponline.com/blogs/mocap-news/sword-melee-animation-guide]`.
- **Heavy recovery window (scope difference):** MoCap Online gives 0.8–1.5 s recovery for two-handed heavy swings, and 1–2 s for a missed heavy attack in souls-like games `[https://mocaponline.com/blogs/mocap-news/sword-melee-animation-guide]`.
- **Motion style contrast:** MoCap Online emphasizes smooth arcs, realistic physics, and mocap flow, whereas the Guilty Gear-inspired workflow intentionally uses low-fps stepped poses and character sliding `[https://mocaponline.com/blogs/mocap-news/sword-melee-animation-guide]` `[https://80.lv/articles/animating-guilty-gear-inspired-fighting-game-combo-in-maya/]`.
- **Frame-rate baseline mismatch:** MoCap Online specifies attack frames at 30 fps, while Hi-Fi Rush renders at 60 FPS native `[https://mocaponline.com/blogs/mocap-news/sword-melee-animation-guide]` `[https://80.lv/articles/the-making-of-hi-fi-rush-s-3d-toon-rendering-style]`.
- **Wukong credit scope:** China Daily states Yin Kai did most protagonist action work, while Global Times says he embodied nearly 70% of all characters (including bosses and the old monkey guide) `[https://global.chinadaily.com.cn/a/202409/01/WS66d3ad1aa3108f29c1fc96bb.html]` `[https://www.globaltimes.cn/page/202408/1318458.shtml?id=11]`.
- **`CCDIKSolver` doc quirk:** both `minAngle` and `maxAngle` carry identical text labeling them the minimum rotation angle per step in radians `[https://threejs.org/docs/pages/CCDIKSolver.html.md]`.

## What to copy for a browser samurai game

1. Convert the 30 fps baseline (double frames at 60 fps): light swings ~6–12 frames, full light 20–35, heavy swings 12–24, full heavy 45–80 `[https://mocaponline.com/blogs/mocap-news/sword-melee-animation-guide]`.
2. Build 6 core attack strings: 3-hit light, 2-hit heavy, light-to-heavy finisher, dodge attack, jump attack, and falling attack `[https://mocaponline.com/blogs/mocap-news/sword-melee-animation-guide]`.
3. Put peak blade speed at 60–70% of the swing, overshoot horizontally by 30–60 degrees, and slow post-contact deceleration to convey weight `[https://mocaponline.com/blogs/mocap-news/sword-melee-animation-guide]`.
4. Drive hitboxes and blade trails from animation events—not timers—starting trails at swing start and shutting off during follow-through `[https://mocaponline.com/blogs/mocap-news/sword-melee-animation-guide]`.
5. Use swept blade-tip collision from previous-frame to current-frame bone position so fast katana slashes do not tunnel `[https://mocaponline.com/blogs/mocap-news/sword-melee-animation-guide]`.
6. Open combo-chain input windows at ~70% through recovery with an input buffer and dodge/block cancels `[https://mocaponline.com/blogs/mocap-news/sword-melee-animation-guide]`.
7. Tune parries tightly: 0.2–0.3 s deflect motion, 4–8 frame active parry window (at the guide's 30 fps baseline), plus 5–10 s comfortable block idle `[https://mocaponline.com/blogs/mocap-news/sword-melee-animation-guide]`.
8. Layer impact feedback: 1–4 frame hit stop (or 3–5 frames at 0.02 time scale), 2–4 frame blade slowdown, and 0.3–0.5 s directional enemy reactions `[https://mocaponline.com/blogs/mocap-news/sword-melee-animation-guide]`.
9. Tilt the katana face toward the camera during swings for a larger silhouette, adding rim light, sparks, and scarf motion time-synced to hit stops `[https://80.lv/articles/tips-on-weapon-attack-animation-from-god-of-war-animator]` `[https://80.lv/articles/animating-guilty-gear-inspired-fighting-game-combo-in-maya/]`.
10. Keep background contrast subordinate to fighters so telegraphs remain readable `[https://dexerto.com/gaming/guilty-gear-strive-artists-explain-biggest-challenges-bringing-fighting-games-to-life-2839342]`.
11. For grounded katana feet/two-handed grip correction in Three.js, use `CCDIKSolver` with bone-angle limits and low `iteration` tuning plus `createHelper` for debugging `[https://threejs.org/docs/pages/CCDIKSolver.html.md]`.

## Best pages

- `[https://mocaponline.com/blogs/mocap-news/sword-melee-animation-guide]` — core timing numbers, 5 attack phases, swept hitboxes, trails, combo windows, parries, hit stop, and distance variants.
- `[https://80.lv/articles/animating-guilty-gear-inspired-fighting-game-combo-in-maya/]` — stepped posing, anticipation holds, scarf secondary motion, pose-library reuse, sliding, and hit-stop-synced 2D VFX.
- `[https://threejs.org/docs/pages/CCDIKSolver.html.md]` — exact Three.js `CCDIKSolver` import, constructor, methods, and `IK`/`BoneLink` schema.
- `[https://80.lv/articles/tips-on-weapon-attack-animation-from-god-of-war-animator]` — rotating blades toward the camera for silhouette readability.
- `[https://dexerto.com/gaming/guilty-gear-strive-artists-explain-biggest-challenges-bringing-fighting-games-to-life-2839342]` — fixed-camera framing, background restraint, lighting contrast, and silhouette-first key art.
- `[https://80.lv/articles/the-making-of-hi-fi-rush-s-3d-toon-rendering-style]` — high-level overview of UE4 60 FPS deferred toon rendering passes.
- `[https://www.globaltimes.cn/page/202408/1318458.shtml?id=11]` & `[https://global.chinadaily.com.cn/a/202409/01/WS66d3ad1aa3108f29c1fc96bb.html]` — martial-arts mocap production scale, director briefings, and keyframe handoff for impossible moves.
- `[https://80.lv/articles/a-look-at-animations-made-for-hi-fi-rush]` — stub pointing to external Instagram animation demos.
- `[https://discourse.threejs.org/t/ik-fabrik-next-level/97878]` — minimal showcase notice of a community FABRIK solver with links to related IK threads.
