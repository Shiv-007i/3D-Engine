# How anime fights get their look

> Summed up by a Gemini worker from saved web pages on 25 December 2026, and only spot-checked. Links stand behind the facts: open them before you build on a number.

This digest synthesizes six saved web pages on anime combat visuals and game feel, noting exact numbers and mechanisms where present. Three saved pages (80.lv, kotaku.com, and gamedeveloper.com) are brief previews or article pointers rather than full technical breakdowns, so no unstated techniques are extrapolated from them.

## Timing, Frame Rates, and Hitstop

Anime combat scenes normally separate key poses from filler motion: a key animator draws the core keyframes, while other animators supply inbetweens and specialized staff handle backgrounds and effects [https://nihonnarratives.substack.com/p/sakuga-animation]. In a *Demon Slayer* Season 2 Episode 9 sequence packing five attacks into eight seconds, Ufotable animates most character motion at 12 FPS—one drawing every two frames, called "on twos" [https://jbsiraudin.github.io/blog/demon-slayer-visual-grammar]. Frame rate shifts dynamically for select moments: a rapid body spin switches to 24 FPS ("on ones") with four drawings across four frames and drawn-in blur, and slow-motion cuts also run on ones for smoother pacing [https://jbsiraudin.github.io/blog/demon-slayer-visual-grammar].

Ufotable structures each blow in a three-step rhythm: a long preparation, a short strike, and a long relaxation [https://jbsiraudin.github.io/blog/demon-slayer-visual-grammar]. The actual strike frequently lands in a single frame with an abrupt pose shift, while the wind-up and follow-through hold much longer so the eye registers weight, occasionally aided by brief slow-motion breathing room [https://jbsiraudin.github.io/blog/demon-slayer-visual-grammar].

Games adapt this rhythm through hitstop—freezing or slowing action on contact—calibrated at 60 FPS gameplay even when sprites animate at 12 FPS, because hitstop should be sampled in game frames rather than art frames [https://gamineai.com/blog/pixel-art-combat-fx-hitstop-smear-frames-impact-timing-2026]. Recommended starting bands at 60 FPS are:
- **Light jabs:** 2–4 frames full stop, or 50–70% slow for 4–6 frames [https://gamineai.com/blog/pixel-art-combat-fx-hitstop-smear-frames-impact-timing-2026].
- **Heavy attacks:** 6–10 frames full stop, occasionally split between startup and contact [https://gamineai.com/blog/pixel-art-combat-fx-hitstop-smear-frames-impact-timing-2026].
- **Boss supers:** 12–18 frames total, typically paired with letterbox framing or color grading [https://gamineai.com/blog/pixel-art-combat-fx-hitstop-smear-frames-impact-timing-2026].

Reusing identical hitstop across every move flattens combat hierarchy [https://gamineai.com/blog/pixel-art-combat-fx-hitstop-smear-frames-impact-timing-2026]. Timings should survive a 1.25x game-speed debug test, and multiplayer hits should freeze only locally (attacker and target) or visually for observers [https://gamineai.com/blog/pixel-art-combat-fx-hitstop-smear-frames-impact-timing-2026]. Audio locks to this same beat: place the sharp transient (slice, click, clack) on the exact frame hitstop begins, letting the heavier body decay across the freeze [https://gamineai.com/blog/pixel-art-combat-fx-hitstop-smear-frames-impact-timing-2026]. Light hits run 80–150 ms total with an attack under 10 ms; heavy hits benefit from a 30–60 ms pre-echo or bass drop before impact; whiffs need a clearly different sound from blocks [https://gamineai.com/blog/pixel-art-combat-fx-hitstop-smear-frames-impact-timing-2026].

## Impact Frames and Hit-Flash

Impact frames are stylized, usually monochromatic accent frames dropped into peak moments like punches, gunshots, or explosions, designed around contrast, directionality, and expressionism [https://80.lv/articles/learn-how-to-add-accents-to-your-animations-with-impact-frames]. In *Demon Slayer*, some cuts darken regions conservatively on contact, whereas animator Nozomu Abe repeatedly builds high-contrast impact frames directly from character silhouettes [https://jbsiraudin.github.io/blog/demon-slayer-visual-grammar].

For interactive 2D games, readable impact must tell the player within one second who got hit, how hard, and what to do next [https://gamineai.com/blog/pixel-art-combat-fx-hitstop-smear-frames-impact-timing-2026]. Hit-flash—a brief palette swap or additive flash—should hold only 1–2 frames before reverting, since longer flashes read as stun states rather than impact [https://gamineai.com/blog/pixel-art-combat-fx-hitstop-smear-frames-impact-timing-2026]. Distinct tints can separate flesh, armor, and shields, while white flashes fail on snow or cluttered UI biomes [https://gamineai.com/blog/pixel-art-combat-fx-hitstop-smear-frames-impact-timing-2026].

**Disagreements and tensions across sources:**
- **Frequency and screen coverage:** *Demon Slayer* lets bright fabric lights invade the screen and features Nozomu Abe inserting silhouette impact frames continuously across action cuts [https://jbsiraudin.github.io/blog/demon-slayer-visual-grammar], whereas the game FX guide urges strict restraint—reserving full-screen chromatic effects for finishers so ongoing combat stays legible [https://gamineai.com/blog/pixel-art-combat-fx-hitstop-smear-frames-impact-timing-2026].
- **Color treatment:** The Blender tutorial frames impact frames as usually monochromatic [https://80.lv/articles/learn-how-to-add-accents-to-your-animations-with-impact-frames], while *Demon Slayer* pairs impact contrast with color-coded light flashes (blue, purple, gold) [https://jbsiraudin.github.io/blog/demon-slayer-visual-grammar].
- **Reference frame rates:** *Demon Slayer* analyzes 12 FPS animation under 24 FPS camera shake [https://jbsiraudin.github.io/blog/demon-slayer-visual-grammar], while the pixel-art guide specifies game-frame budgets at 60 FPS [https://gamineai.com/blog/pixel-art-combat-fx-hitstop-smear-frames-impact-timing-2026]; the two reflect cinema versus real-time play rather than conflicting rules.

## Smears, Particles, and Exaggeration

Because 2D combat lacks 3D camera motion blur, elongated in-between smear frames carry speed cleanly even at low resolution [https://gamineai.com/blog/pixel-art-combat-fx-hitstop-smear-frames-impact-timing-2026]. Studio Bones key animator Yutaka Nakamura is noted for smear-driven action, and *Naruto* animators intentionally bend physics rules to amplify hits [https://nihonnarratives.substack.com/p/sakuga-animation].

Concrete 2D smear and particle limits keep arcs clear:
- Draw one smear along a melee weapon arc or limb; add a second only for charged attacks [https://gamineai.com/blog/pixel-art-combat-fx-hitstop-smear-frames-impact-timing-2026].
- Keep smears to two colors (base plus highlight); more than three rarely reads around 320x180 resolution [https://gamineai.com/blog/pixel-art-combat-fx-hitstop-smear-frames-impact-timing-2026]. High-res art applies the same timing using motion trails or vector arcs [https://gamineai.com/blog/pixel-art-combat-fx-hitstop-smear-frames-impact-timing-2026].
- Spawn 3–8 debris pixels on light hits, saving large bursts for kills or breakables; cut melee particles in half when projectiles occupy the screen, and avoid emitting particles on every combo frame where cancel windows matter [https://gamineai.com/blog/pixel-art-combat-fx-hitstop-smear-frames-impact-timing-2026].
- If a smear clips a wall, shorten it or add one anticipation frame so it stays inside the collision box [https://gamineai.com/blog/pixel-art-combat-fx-hitstop-smear-frames-impact-timing-2026].

## Visual Grammar of *Demon Slayer* and *Sakuga*

Ufotable combines 2D characters inside 3D environments with smooth camera moves, layering 2D breathing-technique art over 3D renders via heavy compositing overseen by directors such as Yuichi Terao [https://jbsiraudin.github.io/blog/demon-slayer-visual-grammar]. Blending is imperfect—some poorly shaded 3D elements like flesh tentacles look disconnected from the frame [https://jbsiraudin.github.io/blog/demon-slayer-visual-grammar].

Three compositional rules drive readability inside chaotic exchanges:
1. **Center framing:** Storyboards compress action near the screen center (comparable to *Mad Max: Fury Road*) so the viewer's eyes travel less and fatigue slower [https://jbsiraudin.github.io/blog/demon-slayer-visual-grammar].
2. **24 FPS directional camera shake:** Camera shake updates at 24 FPS over 12 FPS characters, smoothing perceived motion, and bumps along the strike vector on contact to synthesize temporary blur [https://jbsiraudin.github.io/blog/demon-slayer-visual-grammar]. In games, melee shake should last 4–8 short, high-frequency frames, explosions 10–16 frames (slow wave plus quick tail), gated by focus/proximity and excluding off-screen projectiles; dropping horizontal shake first reduces motion sickness [https://gamineai.com/blog/pixel-art-combat-fx-hitstop-smear-frames-impact-timing-2026].
3. **Luminance and color telegraphing:** Desaturating the shot to black and white exposes sharp brightness spikes on every hit [https://jbsiraudin.github.io/blog/demon-slayer-visual-grammar]. Sword attacks telegraph with a blade glint followed by sharp light shapes and gold sparks; fabric attacks use softer, blurrier light; roles separate by color (blue sword, purple enemy, gold sparks) [https://jbsiraudin.github.io/blog/demon-slayer-visual-grammar].

The underlying goal is prioritizing physical feeling over exact geometric clarity—techniques that only amplify strong base animation rather than replace it [https://jbsiraudin.github.io/blog/demon-slayer-visual-grammar]. In broader *sakuga*, studios also layer post-inbetween digital detailing ("Makeup Animation" in *Attack on Titan* Season 2) or discard strict model sheets and shading for loose, expressive shapes (*Ping Pong: The Animation*) [https://nihonnarratives.substack.com/p/sakuga-animation]. Note the trade-off: high-effort *sakuga* depends more on animator skill, staff passion, and schedule than raw budget, and critics disagree with pure showcase spikes because stark quality jumps can break visual continuity [https://nihonnarratives.substack.com/p/sakuga-animation].

## Limited Animation in 3D

Arc System Works (*Guilty Gear Xrd*, *Dragon Ball FighterZ*) builds full-3D fighting games that transition seamlessly between 2D and 3D camera angles while retaining classic 2D presentation [https://www.gamedeveloper.com/art/see-i-guilty-gear-xrd-i-s-striking-2d-3d-art-deconstructed-at-gdc-2015]. Earlier *BlazBlue* production established part of the pipeline by posing 3D character models as reference before creating pixel art [https://kotaku.com/breaking-down-the-animation-of-guilty-gear-and-dragonba-1836849279]. In full 3D, ArcSys mimics anime limited animation—cutting extraneous intermediate frames for punchy, fluid poses paired with stylized attack visual effects [https://kotaku.com/breaking-down-the-animation-of-guilty-gear-and-dragonba-1836849279]. Neither saved source documents exact frame holds, custom normal edits, or shader equations.

## What to copy for a browser samurai game

1. Build sword attacks as **long wind-up, 1-frame snap strike, long recovery**; hold poses rather than over-animating transitions.
2. Sample **hitstop in simulation frames (60 FPS)**—2–4 light, 6–10 heavy, 12–18 finisher—never tie hitstop to 12 FPS art frames.
3. Align **contact frame, hitstop start, flash peak, and audio slice transient within 1 frame**, and verify with a 30-second frame-stepped capture.
4. Give **light hits <10 ms audio attack (80–150 ms total)**, **heavy hits a 30–60 ms pre-echo/bass drop**, and distinct whiff versus block sounds.
5. Draw **one 2-color smear arc per melee slash** (base + highlight), reserving a second smear for charged attacks and shortening arcs before walls.
6. Keep **hit-flash to 1–2 frames** with material-specific tints chosen for contrast against the brightest arena floor, not blind white.
7. Reserve **monochrome silhouette impact frames and full-screen color flashes** for heavy counters or finishers so normal duels stay readable.
8. Bump the camera **in the strike direction** on contact (4–8 frames melee shake, 10–16 explosions), dropping horizontal shake first if dizzying.
9. Code roles by **value and color** (blade glint before sharp blue/gold slash vs softer distinct enemy telegraph) and test legibility in grayscale.
10. Keep clashes **centered in the frame** and cap light-hit debris at 3–8 pixels; remove excess FX whenever double enemy count hurts clarity.

## Best pages

- `https://gamineai.com/blog/pixel-art-combat-fx-hitstop-smear-frames-impact-timing-2026` (file) — Concrete 60 FPS frame budgets for hitstop, smears, particles, flashes, directional shake, audio sync, and a repeatable one-hour testing pass.
- `https://jbsiraudin.github.io/blog/demon-slayer-visual-grammar` (file) — Frame-by-frame dissection of *Demon Slayer*'s 12/24 FPS pacing, prepare-strike-relax rhythm, center framing, directional shake, color/luminance coding, and silhouette impact frames.
- `https://nihonnarratives.substack.com/p/sakuga-animation` (file) — Keyframe/inbetween studio roles, named action animators (Nakamura, Kameda, Ando), physics-breaking hits, post-inbetween detailing, and schedule/continuity tradeoffs.
- `https://kotaku.com/breaking-down-the-animation-of-guilty-gear-and-dragonba-1836849279` (file) — Brief pointer noting ArcSys's *BlazBlue* 3D-reference history and emulation of limited animation in 3D fighters.
- `https://80.lv/articles/learn-how-to-add-accents-to-your-animations-with-impact-frames` (file) — Very short summary defining monochromatic impact frames around contrast, directionality, and expressionism.
- `https://www.gamedeveloper.com/art/see-i-guilty-gear-xrd-i-s-striking-2d-3d-art-deconstructed-at-gdc-2015` (file) — Minimal GDC 2015 event stub confirming *Guilty Gear Xrd* blends 2D/3D perspectives in full 3D; no implementation details.
