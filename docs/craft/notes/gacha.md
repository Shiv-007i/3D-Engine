# Genshin and Zenless Zone Zero: frames and rendering

> Summed up by a Gemini worker from saved web pages on 25 December 2026, and only spot-checked. Links stand behind the facts: open them before you build on a number.

These notes come only from the seven saved pages; no combat or animation data is present for HoYoverse games other than Genshin Impact and Zenless Zone Zero (Honkai: Star Rail v4.7 and Petit Planet appear only as sidebar link titles) [https://geekculture.co/hoyoverse-zenless-zone-zero-interview/].

## Frame Structure, Input Buffering, and Cancels

Genshin Impact frame counts use 60 fps as the baseline, because animations, timers, and some turrets scale with framerate [https://library.keqingmains.com/combat-mechanics/frames]. Because the wiki counts macro-perfect inputs, players should add roughly 10 frames per attack for human execution [https://library.keqingmains.com/combat-mechanics/frames]. Each attack contains three parts: start (first frame leaving neutral stance), hitmark (contact splash, or release frame for projectiles to ignore travel time), and recovery [https://library.keqingmains.com/combat-mechanics/frames].

Input triggers vary by weapon: Sword, Claymore, Polearm, and Catalyst N1 begin on button press, subsequent NAs begin on button release, holding triggers Charged Attack (CA), while Bow NAs and CAs all begin on release [https://library.keqingmains.com/combat-mechanics/frames]. Recognized input lag is 0–2 frames [https://library.keqingmains.com/combat-mechanics/frames]. Most NAs can be canceled at any frame—even before the hitmark—using Skill, Burst, dash, jump, or swap, while Skills and Bursts ignore or buffer those inputs so only recovery can be canceled [https://library.keqingmains.com/combat-mechanics/frames]. CAs gray out Skill and Burst icons (and Bow CAs gray out everything), though swaps can cut mid-CA when the swap frame nears the hitmark [https://library.keqingmains.com/combat-mechanics/frames]. Dash (~20 frames) and jump (~30 frames, ±1–3 frames) cancel similar recovery amounts [https://library.keqingmains.com/combat-mechanics/frames].

Follow-up NAs and CAs buffer (except Bow CAs), whereas post-swap actions do not buffer until the new model arrives [https://library.keqingmains.com/combat-mechanics/frames]. Empirical testing across 75 points (minus 2 outliers) puts swap latency at roughly `90 ms + ping`, correcting older references that claimed `ping + 50` or `2 × ping` [https://library.keqingmains.com/evidence/combat-mechanics/frames] [https://library.keqingmains.com/combat-mechanics/frames]. Catalyst N1 has three lengths depending on prior input: short (default), medium (after a prior NA string), and long (out of a dash or early walk frames), e.g., Barbara 10/22 frames, Kokomi 15/23, Klee 28/37, Lisa 20/30, Mona 15/24, Ningguang 54/60, Sucrose 15/25, and Yanfei 22/27 (Yae missing; Kokomi walk-N2 adds 6–9 frames) [https://library.keqingmains.com/evidence/combat-mechanics/frames].

For invulnerability, v1.0 testing measured dash i-frames at 3 startup frames plus ~20 active frames (±1) [https://library.keqingmains.com/evidence/combat-mechanics/frames]. Bursts also grant "idle i-frames" past the first switch frame (FSF) until any input cancels them: Keqing's total invulnerability reaches 347 frames (5.783 s), or 222 frames (3.7 s) past FSF [https://library.keqingmains.com/evidence/combat-mechanics/frames]. Note a disagreement: the v1.0 dash test concludes hit detection is client-side (startup under ping), whereas the v2.8 Burst test states damage taken is server-side [https://library.keqingmains.com/evidence/combat-mechanics/frames].

## Attack Frame Data: Ayaka and Raiden Shogun

All numbers below are at 60 fps and Talent Level 9 (T9%).

### Kamisato Ayaka [https://library.keqingmains.com/characters/cryo/kamisato-ayaka]

| Move | Hitmark (f) | Hitlag (s) | Next NA (f) | Cancel / Other (f) | T9% & MV/s |
| --- | --- | --- | --- | --- | --- |
| N1 | 8 | 0.03 | 15 | CA 28 | 84.01% (336.04%/s) |
| N2 | 10 | 0.03 | 25 | CA 26 | 89.44% (214.66%/s) |
| N3 | 16 | 0.06 | 39 | CA 39 | 115.05% (177.00%/s) |
| N4 | 8, 15, 22 | 0, 0, 0.03 | 28 | CA 29 | 41.61%×3 (267.49%/s) |
| N5 | 27 | 0 | 70 | CA N/A | 143.64% (123.12%/s) |
| CA | 27, 33, 39 | 0, 0, 0 | 71 (N1) | E 62, Q 63 | 101.28%×3 (256.77%/s) |
| Skill (E) | 33 | — | 49 | Q 48, Dash 30, Jump 32, Swap 48, CD 0 | 406.64% (10 s CD) |
| Burst (Q) | 104 | — | 124 | E 124, Dash 125, Jump 113, Swap 123, CD 0, Energy 8 | 190.91%×19 + 286.36% |
| Alt Dash | 20 | — | 35 | E 35, Q 35, Swap 34 | 10 stam + 15/s |

Combo totals: N1C 99 f, N2C 112 f, N3C 150 f, N4C 179 f [https://library.keqingmains.com/characters/cryo/kamisato-ayaka]. Ayaka's CA spawns a tracking gadget via hitscan that follows one target briefly, then executes 3 hitscans and multi-target cut hitboxes separated by ICD, hitting enemies above or below her plane [https://library.keqingmains.com/characters/cryo/kamisato-ayaka].

### Raiden Shogun [https://library.keqingmains.com/characters/electro/raiden-shogun]

| Move | Hitmark (f) | Hitlag (s) | Next NA (f) | Cancel / Other (f) | T9% & MV/s |
| --- | --- | --- | --- | --- | --- |
| N1 | 14 | 0.02 | 24 | CA 30 | 72.84% (182.10%/s) |
| N2 | 9 | 0.02 | 19 | CA 32 | 73% (230.53%/s) |
| N3 | 14 | 0.02 | 32 | CA 42 | 91.64% (171.83%/s) |
| N4 | 14, 27 | 0, 0 | 41 | CA 57 | 53.25%×2 (155.85%/s) |
| N5 | 34 | 0.02 | 56 | CA N/A | 120.24% (128.83%/s) |
| CA | 22 | 0 | 41 (N1) | E 41, Q 41, Swap 40 | 182.96% (267.75%/s) |
| Q-N1 | 12 | 0.02 | 25 | CA 30 | 75.24% +73.8% (357.7%/s) |
| Q-N2 | 13 | 0.02 | 22 | CA 32 | 73.93% +73.8% (402.9%/s) |
| Q-N3 | 11 | 0.02 | 22 | CA 40 | 90.52% +73.8% (448.15%/s) |
| Q-N4 | 22, 33 | 0, 0 | 44* | CA 67 | 51.95%+52.1% +73.8%×2 (343.16%/s) |
| Q-N5 | 33 | 0.02 | 65 | CA N/A | 124.36% +73.8% (182.92%/s) |
| Q-CA | 24, 32 | 0, 0.06 | 61* | E 61, Dash 39, Jump 39, Swap 60 | 103.6%+125.06% +73.8%×2 (352.74%/s) |
| Skill (E) | 51 | — | 51 | Q 37, Dash 17, Jump 17, Swap 36, CD 6 | 199.24% (coord. 71.4%/0.9 s) |
| Burst (Q) | 98 | — | 111 | E 111, Dash 111, Jump 112, Swap 111, CD 0, Energy 2 | 681.36% base |

Burst combos (at 60 Resolve): N1C 94 f, N2C 121 f, N3C 151 f, N4C 200 f [https://library.keqingmains.com/characters/electro/raiden-shogun]. *Disagreements: on Raiden's own page, the Burst stats table lists Q-N4 as 64 frames while the Frames table lists Next NA as 44 (the MV/s of 343.16%/s matches 44); Q-CA is 64 frames in the stats table and combos (matching 352.74%/s), versus 61 frames for N1/E cancels in the Frames table [https://library.keqingmains.com/characters/electro/raiden-shogun]. Also, the general frames page states MV/s adds `hitlag + 0.06 s` to total frames, yet both Ayaka's and Raiden's tables divide directly by listed `Frames` with no extra hitlag term [https://library.keqingmains.com/combat-mechanics/frames] [https://library.keqingmains.com/characters/cryo/kamisato-ayaka] [https://library.keqingmains.com/characters/electro/raiden-shogun].

## Hitlag

Hitlag slows the attacker and weapon animation to 1% (occasionally 5%) while enemies and the world keep moving [https://library.keqingmains.com/combat-mechanics/frames]. Defaults: Sword N1/N2 0.03 s, Sword/Polearm CA 0 s, Claymore spin/slash CA 0.03 s, Claymore final CA 0.15 s, Bow NA/CA 0 s (headshot 0.12 s, not poise-extendable), Catalyst 0 s [https://library.keqingmains.com/combat-mechanics/frames]. Seconds round up to integer frames; Attack Speed does not alter hitlag [https://library.keqingmains.com/combat-mechanics/frames]. Unbroken poise adds 0.06 s; broken poise adds 0 s [https://library.keqingmains.com/combat-mechanics/frames]. Raiden's Q-CA is an exception among Polearm CAs with 0.06 s hitlag on its second hit [https://library.keqingmains.com/characters/electro/raiden-shogun].

Poise-extendable hitlag lengthens timers on the attacker and struck enemy: Electro aura extended from 566 frames (9.43 s) to 11.41 s under heavy hitlag [https://library.keqingmains.com/evidence/combat-mechanics/frames]. Xiao's Burst and Raiden's Burst are extendable, whereas deployables (Bennett field, Chongyun field, Pyronado) are not—Xiangling's second melee startup hit adds 7 frames (~0.117 s) of delay, while NA spam does not extend Pyronado [https://library.keqingmains.com/combat-mechanics/frames] [https://library.keqingmains.com/evidence/combat-mechanics/frames]. Internal caveat: the evidence page says deployable buffs *are* extended (Chongyun's infusion lasted 0.16 s longer) yet advises ignoring extension for Bennett and Chongyun uptime [https://library.keqingmains.com/evidence/combat-mechanics/frames].

## Combat Feel and How Animators Work

Zenless Zone Zero's producer Zhenyu Li explains that Chain Attacks repurpose slow-motion camera speed (traditionally used on defensive dodges) as an offensive reward [https://dotgg.gg/zenless-zone-zero/?p=1540]. After Tuning Test feedback felt too offense-only, the Equalizing and Amplifying Tests raised enemy aggression and endurance and added Perfect Assist parries where teammates enter defensively [https://dotgg.gg/zenless-zone-zero/?p=1540]. Combat also relies on Daze, QTEs, and counterattacks alongside switching teammates who arrive beside the player [https://geekculture.co/hoyoverse-zenless-zone-zero-interview/] [https://dotgg.gg/zenless-zone-zero/?p=1540].

For animation workload, early ZZZ had ~10 team members, so they avoided heavy full-body animations inside menus and used stylized graphic packaging with minimal transitions, balanced layouts, and tailored camera angles [https://dotgg.gg/zenless-zone-zero/?p=1540]. Creating fantastical weapons with no real-life reference (such as Victoria Housekeepers' mops with spectral abilities) heavily increases production work, requiring teams to invent logical weapon mechanics [https://geekculture.co/hoyoverse-zenless-zone-zero-interview/]. Narrative segments mix dynamic comic panels, CG cutscenes, and interactive text; beta feedback drove shorter loads and extra comic panels [https://geekculture.co/hoyoverse-zenless-zone-zero-interview/].

## Rendering Tricks (Genshin Impact PS4, Custom Unity)

MiHoYo prioritized lean, mature, interacting features to meet a short schedule [https://nugglet.github.io/posts/2022/12/console_graphics_rendering_pipeline_genshin_impact]. Key techniques:

- **Shadows (800 m range):** 8-cascade CSM (vs. typical 4), caching updates to 4 near cascades plus 1 of 4 far cascades per frame (5 total) to slash draw calls [https://nugglet.github.io/posts/2022/12/console_graphics_rendering_pipeline_genshin_impact]. A penumbra mask runs 11-sample Poisson soft shadows only on edges, cutting GPU cost from 2–2.6 ms to 1.3–1.7 ms (~35%) [https://nugglet.github.io/posts/2022/12/console_graphics_rendering_pipeline_genshin_impact].
- **Ambient Occlusion:** Combines half-res HBAO (75% fewer pixels, temporal filtering), precomputed AO Volumes, and runtime Capsule AO attached to character rig nodes; bilateral blur and upsample merge into one async compute pass outputting 4 pixels/thread [https://nugglet.github.io/posts/2022/12/console_graphics_rendering_pipeline_genshin_impact].
- **Local Lighting & Fog:** Clustered deferred lighting supports 1024 tiles (64×64×16 cubes); baked shadow textures use custom offline compression with runtime compute decompression instead of BCn [https://nugglet.github.io/posts/2022/12/console_graphics_rendering_pipeline_genshin_impact]. Ray-marched god rays run in a separate higher-res pass from volumetric fog to prevent muddy edges [https://nugglet.github.io/posts/2022/12/console_graphics_rendering_pipeline_genshin_impact].
- **Reflections & HDR:** Reflection probes store mini G-buffers updated across frames (relight, convolve, BC6H compress 4×4 blocks to 128 bits) with 3-band SH ambient plus interpolated shadow/local-light SH to stop leaks; Hi-Z SSR costs ~1.4 ms on PS4 Pro [https://nugglet.github.io/posts/2022/12/console_graphics_rendering_pipeline_genshin_impact]. HDR (PQ/Rec. 2020) adds an OOTF curve and a LUT-baked tone-mapping hue shift so bright oranges still shift yellow like SDR fire [https://nugglet.github.io/posts/2022/12/console_graphics_rendering_pipeline_genshin_impact].

## What to Copy for a Browser Samurai Game

1. Lock combat logic and frame data to a fixed 60 fps tick so animations and timers stay consistent.
2. Separate start, hitmark, and recovery frames; let light attacks cancel into dash, jump, or parry at any frame.
3. Buffer the next combo attack cleanly, and keep dash-attack startup consistent to avoid unwanted long-startup variants.
4. Add 0.02–0.06 s hitlag (1–4 frames at 60 fps) on heavy sword hits, freezing only the attacker while enemies keep moving.
5. Scale hitlag with target guard/poise: add +0.06 s on unbroken guard, 0 s on staggered foes.
6. Give dodge ~3 startup frames and ~20 active i-frames at 60 fps; let parry/assist give feedback as strong as offensive finishers.
7. Trigger brief slow-motion on both offensive chain finishers and perfect parries so defense feels equally rewarding.
8. For multi-slash iaijutsu attacks, use a short hitscan lock plus timed cuts on a locked target marker.
9. Save animation budget in menus with crisp graphic panels, stylized poses, and minimal transitions instead of full animations.
10. For cheap lighting polish, bake a tone-mapping hue shift into color grading and feather shadow edges with a mask rather than blurring whole frames.

## Best Pages

- [https://library.keqingmains.com/combat-mechanics/frames]: Core definitions of 60 fps frame counting, cancels, buffering, hitlag tables, and swap latency.
- [https://library.keqingmains.com/evidence/combat-mechanics/frames]: Empirical tests for hitlag extension, deployable exceptions, dash/idle i-frames, Catalyst N1 lengths, and swap delay.
- [https://library.keqingmains.com/characters/cryo/kamisato-ayaka]: Complete sword hitmark/cancel frames and Ayaka's tracking hitscan Charged Attack gadget.
- [https://library.keqingmains.com/characters/electro/raiden-shogun]: Polearm vs. Burst-tachi frames, Resolve scaling, and frame-table inconsistencies.
- [https://dotgg.gg/zenless-zone-zero/?p=1540]: ZZZ slow-mo Chain Attacks, adding Perfect Assist parries, and low-headcount UI animation shortcuts.
- [https://geekculture.co/hoyoverse-zenless-zone-zero-interview/]: ZZZ Daze/QTE combat goals, non-realistic weapon workload, and comic-panel storytelling.
- [https://nugglet.github.io/posts/2022/12/console_graphics_rendering_pipeline_genshin_impact]: 8-cascade CSM caching, penumbra masks, Capsule AO, clustered deferred lighting, dynamic probes, and HDR hue shift.
