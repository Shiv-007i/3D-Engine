# How Genshin is built

> Summed up by a Gemini worker from saved web pages on 25 December 2026, and only spot-checked. Links stand behind the facts: open them before you build on a number.

This digest summarizes only the seven saved pages listed at the end (no files were modified and no shell or web tools were run). Inline URLs appear in brackets behind each fact; slide numbers come from the deck text itself, and note that `read_file` returned text without line-number prefixes, so source file paths and slide/section identifiers are cited instead of unverified line numbers.

## Overview, Pipelines, and Discrepancies

Zhenzhong Yi, Studio Technical Director and Head of Console Development at miHoYo (with over 10 years of prior console experience at Microsoft Xbox, Avalanche Studios, Zindagi Games, and Ubisoft Shanghai), joined in early 2019 to build a console team that started with one person and roughly 1.5 years to ship [https://www.docswell.com/s/UnityJapan/KWRPQ5-210617-unity-dojo20211mihoyozhenzhongyi]. His 86-slide talk—listed as a Japanese-dubbed version of his Unite Seoul 2020 presentation—focuses on a deeply customized Unity engine, excluding hardware, CPU, I/O, and low-level details under Sony NDA [https://www.docswell.com/s/UnityJapan/KWRPQ5-210617-unity-dojo20211mihoyozhenzhongyi] (slides 1–7).

miHoYo maintained two custom rendering pipelines developed simultaneously: a mobile pipeline (Android/iOS, the primary target) and a console pipeline (PC/console) [https://www.docswell.com/s/UnityJapan/KWRPQ5-210617-unity-dojo20211mihoyozhenzhongyi] (slide 9). PS4 Pro renders native 4K; base PS4 renders at 1440p and outputs 1080p, and over half of the console pipeline runs in compute shaders [https://www.docswell.com/s/UnityJapan/KWRPQ5-210617-unity-dojo20211mihoyozhenzhongyi] (slide 11).

**Discrepancies across the saved pages:**
- **Slide completeness and views:** The SlideShare copy lists 31,266 views and cuts off mid-sentence on slide 20 [https://www2.slideshare.net/UnityTechnologiesJapan/210617-unity-dojo20211mihoyozhenzhongyi], while Docswell reports 68.1K views and contains all 86 slides [https://www.docswell.com/s/UnityJapan/KWRPQ5-210617-unity-dojo20211mihoyozhenzhongyi].
- **GDC 2021 dates:** `gdconf.com` lists GDC 2021 as July 19–23 [https://gdconf.com/news/learn-about-making-genshin-impacts-open-world-gdc-2021], whereas both Famitsu reports list July 19–24 US local time [https://www.famitsu.com/news/202107/22228078.html] [https://www.famitsu.com/news/202107/23228135.html].
- **GDC Vault IDs:** Both `1027538/contactUs` and `1027539` are logged-out paywall pages displaying identical metadata for Haoyu Cai’s talk rather than distinct sessions [https://www.gdcvault.com/play/1027538/contactUs] [https://www.gdcvault.com/play/1027539].
- **NavMesh size vs. runtime memory:** One Famitsu article cites roughly 6 GB for the baked NavMesh and later cites 6.7 GB of runtime memory as the threshold for triggering server pathfinding [https://www.famitsu.com/news/202107/22228078.html].
- **Possible typo in Famitsu:** The character/world report writes `TOD（Time Over Deeath` where context clearly refers to time-of-day lighting changes [https://www.famitsu.com/news/202107/23228135.html].

## Art Goals and Engineering Principles

The console pipeline uses PBR-based stylized rendering that is not strictly energy-conservative; lighting models vary by material to suit art needs, while time-of-day and dynamic weather are computed in real time [https://www.docswell.com/s/UnityJapan/KWRPQ5-210617-unity-dojo20211mihoyozhenzhongyi] (slide 10). Two word groups guided every visual decision: avoid dirty, noisy, and dark imagery; target fresh, bright, clean, anime-like output [https://www.docswell.com/s/UnityJapan/KWRPQ5-210617-unity-dojo20211mihoyozhenzhongyi] (slide 12). Engineering followed three rules: skip excessive features that clash with the style, favor mature practical techniques with minimal trial and error, and combine interacting systems for a unified image [https://www.docswell.com/s/UnityJapan/KWRPQ5-210617-unity-dojo20211mihoyozhenzhongyi] (slide 14).

## Directional Shadows

Directional shadows use cascaded shadow maps (CSM) with Poisson-disc soft filtering and up to 8 cascades instead of 4 [https://www.docswell.com/s/UnityJapan/KWRPQ5-210617-unity-dojo20211mihoyozhenzhongyi] (slide 18). To limit CPU draw calls, caching updates the nearest 4 cascades every frame and interleaves the farthest 4, totaling 5 updates per frame so every cascade refreshes within 8 frames [https://www.docswell.com/s/UnityJapan/KWRPQ5-210617-unity-dojo20211mihoyozhenzhongyi] (slide 19).

On the GPU, a screen-space shadow pass took 11 rotated Poisson samples per pixel (preventing banding) at 2–2.6 ms [https://www.docswell.com/s/UnityJapan/KWRPQ5-210617-unity-dojo20211mihoyozhenzhongyi] (slide 20). To avoid filtering fully lit or fully shadowed interiors, a 1/4 × 1/4-resolution mask (one value per 4×4 pixel tile, sparsely sampled then blurred to widen penumbrae) tags shadow, non-shadow, and penumbra areas; running soft filtering only on penumbra pixels cut cost to 1.3–1.7 ms [https://www.docswell.com/s/UnityJapan/KWRPQ5-210617-unity-dojo20211mihoyozhenzhongyi] (slides 21, 23).

## Ambient Occlusion

Three AO methods prevent objects in shadow from looking ungrounded: HBAO for fine local detail, AO Volumes (offline local-space occlusion for large static casters like tabletops), and Capsule AO (skeletal-animation-driven directional occlusion for characters) [https://www.docswell.com/s/UnityJapan/KWRPQ5-210617-unity-dojo20211mihoyozhenzhongyi] (slides 26, 31, 34). AO renders at 1/2 × 1/2 resolution, applies bilateral Gaussian blur to stay noise-free, and bilaterally upsamples; merging two blur passes plus one upsample pass into one compute shader cuts redundant reads and writes [https://www.docswell.com/s/UnityJapan/KWRPQ5-210617-unity-dojo20211mihoyozhenzhongyi] (slide 35).

## Local Lights and Compressed Shadow Maps

Clustered deferred lighting supports 1,024 lights in view across 64×64 pixel screen tiles split into 16 depth clusters [https://www.docswell.com/s/UnityJapan/KWRPQ5-210617-unity-dojo20211mihoyozhenzhongyi] (slide 36). Nearly 100 visible lights can cast real-time shadows using dynamic resolution scaling by distance and priority, combining baked static shadows with dynamic object shadows [https://www.docswell.com/s/UnityJapan/KWRPQ5-210617-unity-dojo20211mihoyozhenzhongyi] (slide 38).

Static shadow textures are compressed offline (citing Li Bo, SIGGRAPH 2019) by encoding 2×2 blocks of depth values into 32 bits (plane-equation or packed float mode) or optional 64-bit high precision, then merging 16×16-block tiles via a quadtree [https://www.docswell.com/s/UnityJapan/KWRPQ5-210617-unity-dojo20211mihoyozhenzhongyi] (slides 40, 86). Typical indoor compression reaches 20:1–30:1 (high-precision yields 40–70% of that ratio): a 2k×2k map drops from 8 MB to 274.4 KB (29.85:1) at default precision or 583.5 KB (~14:1) at high precision [https://www.docswell.com/s/UnityJapan/KWRPQ5-210617-unity-dojo20211mihoyozhenzhongyi] (slides 41, 44). Runtime compute decompression of a 1k×1k map takes ~0.05 ms on base PS4 [https://www.docswell.com/s/UnityJapan/KWRPQ5-210617-unity-dojo20211mihoyozhenzhongyi] (slide 39).

## Volumetric Fog and God Rays

Volumetric fog uses camera-view voxels aligned to the lighting clusters, streaming area parameters from textures, reacting to local lights and projection textures, ray marching physically based scattering, and applying temporal filtering for under 1 ms GPU cost [https://www.docswell.com/s/UnityJapan/KWRPQ5-210617-unity-dojo20211mihoyozhenzhongyi] (slides 46–48). Because fog voxel resolution was too low and thicker fog looked dirty, god rays run as a separate 1/2 × 1/2-resolution ray-marched pass sampling up to 5 shadow cascades with independent artist controls [https://www.docswell.com/s/UnityJapan/KWRPQ5-210617-unity-dojo20211mihoyozhenzhongyi] (slides 50–51).

## Reflections, IBL, and HDR

Because lighting and weather change dynamically, reflection probes bake offline into mini G-buffers and update one probe at a time across frames in three compute steps: relight all six faces simultaneously, convolve mipmaps, and BC6H-compress (4×4 block to 128 bits) [https://www.docswell.com/s/UnityJapan/KWRPQ5-210617-unity-dojo20211mihoyozhenzhongyi] (slides 56–59). Ambient probes extract 3-band spherical harmonics (SH) automatically after each reflection update [https://www.docswell.com/s/UnityJapan/KWRPQ5-210617-unity-dojo20211mihoyozhenzhongyi] (slide 61). Because live relighting omits shadows, offline-baked shadow SH and local-light SH are added to prevent bright leaks, while artist-placed interior meshes separate indoor and outdoor probes [https://www.docswell.com/s/UnityJapan/KWRPQ5-210617-unity-dojo20211mihoyozhenzhongyi] (slides 62, 67).

Screen-space reflections (separate from water reflections) cost ~1.5 ms on PS4 Pro using Hi-Z acceleration, temporal filtering, and the previous frame’s color buffer; a deferred pass combines reflections, ambient light, and AO to limit leaking [https://www.docswell.com/s/UnityJapan/KWRPQ5-210617-unity-dojo20211mihoyozhenzhongyi] (slides 71, 74). Version 1.2 added HDR10 on PS4 (SMPTE ST 2084 up to 10,000 nits; Rec. 2020 covers 75.8% of CIE 1931 vs. Rec. 709’s 35.9%), skipping ACES tone mapping, applying a <0.05 ms wide-gamut LUT, adding an OOTF curve to match SDR brightness response, and baking shader hue-shift simulation into the LUT so existing assets stayed untouched [https://www.docswell.com/s/UnityJapan/KWRPQ5-210617-unity-dojo20211mihoyozhenzhongyi] (slides 75, 77–80).

## Character Shading, Stylized World, and AI

At GDC 2021, CEO Haoyu Cai outlined a 2014 meta-universe origin evolving from Houkai Gakuen and Honkai Impact 3rd toward a broader-audience open world (including male launch characters), aiming to release all 7 nations within 4 years, with 3 prepared around Inazuma’s launch and 33 playable characters rising to 36 in version 2.0 [https://www.famitsu.com/news/202107/23228135.html]. Designs emerge collectively across teams rather than from one director (exemplified by Xiao), balancing anime style with cultural elements like Guilin-inspired Liyue [https://www.famitsu.com/news/202107/23228135.html].

Characters and scenes render separately; bold facial shadows use a custom directional shadow mask rather than standard shading, operating under a 24-hour cycle with no fixed light where night streetlamps act as both direct and indirect lights [https://www.famitsu.com/news/202107/23228135.html]. Real-time ambient color and environment shadows (such as tree shade) fall onto walking characters [https://www.famitsu.com/news/202107/23228135.html]. Stylized world shortcuts include: 8 blendable terrain layers plus custom tinting; single-color grass models with randomized density and grouping for mobile speed; climbable rocks blending 3 textures across near/mid/far views; tree foliage using adjusted specular, a minimum light clamp against overly dark shade, and a dot-product leaf tweak; and clouds interpolated from artist keyframe silhouettes into gradient maps with main and rim light maps [https://www.famitsu.com/news/202107/23228135.html].

In a separate GDC 2021 talk, Lead AI Programmer Shuo Xu described over 200 launch AI types reorganized from Behavior Trees into a lightweight left-to-right Decision Tree plus Key State Manager driving animations [https://www.famitsu.com/news/202107/22228078.html]. A ~70 km² launch world with 2–3 m corridors baked at tile size 128 and voxel size 0.125 m yielded ~6 GB of NavMesh (vs. ~10 GB mobile app footprint), pushing pathfinding to a cloud server with temporary chunk rebuilds for dynamic obstacles [https://www.famitsu.com/news/202107/22228078.html]. Using 3-tier AI LOD (LOD0 combat, LOD1 visible non-combat, LOD2 off-screen paused) and multithreaded staggered updates cut 30-NPC AI cost at 60 FPS from a 2–3 ms target down to 0.5 ms CPU [https://www.famitsu.com/news/202107/22228078.html].

## What to copy for a browser samurai game

1. Lock down two style checklists early (e.g., avoid noisy/dark mud; keep crisp, readable silhouettes) and cut any flashy effect that fights readability.
2. Render characters with a separate material/pass from environments so faces and armor keep deliberate shadow shapes regardless of sun angle.
3. Use a custom directional shadow mask (or ramp) on samurai faces/helmets instead of pure Lambertian normals.
4. Clamp minimum foliage and canopy light intensity so bamboo/pine shadows stay atmospheric rather than crushing to black.
5. Keep foliage/grass assets single-colored in vertex or material data and tint variations per instance to minimize texture memory and bandwidth.
6. Blend three distance-tuned textures on cliffs and dojo walls to keep silhouettes clean up close and uncluttered afar.
7. Run soft shadow filtering only on detected penumbra edge tiles (low-res mask pass) instead of filtering every pixel.
8. Split distant shadows or ambient probes across frames (interleaved updates) rather than recomputing everything every tick.
9. Ground characters with lightweight directional Capsule AO under feet and robes rather than expensive full-screen AO.
10. Keep atmospheric fog clean and low-density; render crisp god rays through torii gates or forests in a separate half-resolution pass.

## Best pages

- `https://www.docswell.com/s/UnityJapan/KWRPQ5-210617-unity-dojo20211mihoyozhenzhongyi` — Full 86-slide console rendering deck: shadows, 3 AO methods, clustered lighting, compressed static shadows, fog/god rays, IBL/SSR, and HDR/LUT numbers.
- `https://www.famitsu.com/news/202107/23228135.html` — Detailed GDC 2021 report on Haoyu Cai’s talk: anime-style pillars, character shadow masks, terrain/grass/rock/tree/cloud hacks, and roadmap numbers.
- `https://www.famitsu.com/news/202107/22228078.html` — Detailed GDC 2021 report on Shuo Xu’s AI talk: Decision Tree/Key State pipeline, 6 GB NavMesh cloud offloading, AI LOD, and 0.5 ms CPU budget.
- `https://www2.slideshare.net/UnityTechnologiesJapan/210617-unity-dojo20211mihoyozhenzhongyi` — Truncated SlideShare mirror covering only slides 1–19 before cutting off on slide 20.
- `https://gdconf.com/news/learn-about-making-genshin-impacts-open-world-gdc-2021` — Short GDC 2021 event announcement.
- `https://www.gdcvault.com/play/1027538/contactUs` and `https://www.gdcvault.com/play/1027539` — Paywalled GDC Vault stubs repeating the session overview for Haoyu Cai’s talk (, ).
