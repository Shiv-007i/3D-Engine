# Code: The Ronin, an ink painting

> Summed up by a Gemini worker from saved web pages on 25 December 2026, and only spot-checked. Links stand behind the facts: open them before you build on a number.

## Overview and Licence

*The Ronin* is not a playable combat game; it is an interactive 3D samurai model viewer rendered live as a monochrome sumi-e ink painting with Three.js, Vite, and meshopt compression (around 4 MB for `samurai.glb`) [https://github.com/StavrosKa/ronin-wind/blob/HEAD/README.md]. It pairs a 49-bone rigged model built in Blender 5.3 with four baked clips (`Idle`, `Walk`, `Draw`, `Wind`) [https://github.com/StavrosKa/ronin-wind/blob/HEAD/README.md].

Code, Blender scripts, shaders, and textures are stated as MIT-licensed, referencing a `LICENSE` file not included in these saved pages [https://github.com/StavrosKa/ronin-wind/blob/HEAD/README.md]. Third-party assets retain separate terms: the base body is Blender Studio's *Human Base Meshes* v1.4.1 (CC0), while the Mixamo skeleton and `Idle`/`Walk` animations—fetched from three.js r187's `Soldier.glb` and excluded from the MIT grant—use Mixamo's royalty-free terms [https://github.com/StavrosKa/ronin-wind/blob/HEAD/README.md]. Three.js, glTF Transform, and Vite are MIT [https://github.com/StavrosKa/ronin-wind/blob/HEAD/README.md].

## Enemy/Boss Selection, Combat State, and Blade Hits

None exist in these files. There is no enemy, boss, AI state machine, attack table, weight, range check, cooldown, phase transition, reaction, parry, posture meter, hit stop, slash ribbon, or weapon trail anywhere in the viewer [https://github.com/StavrosKa/ronin-wind/blob/HEAD/samurai-sumi-e/src/main.js] [https://github.com/StavrosKa/ronin-wind/blob/HEAD/samurai-sumi-e/src/animation.js].

There is also no blade hit detection or hitbox math. The katana and wakizashi exist only as named outfit meshes (`Katana_Blade`, `Katana_Hilt`, `Katana_Wrap`, `Katana_Saya`, `Wakizashi_*`) for hover labelling, and `Draw` is a baked Blender IK animation played on repeat [https://github.com/StavrosKa/ronin-wind/blob/HEAD/README.md] [https://github.com/StavrosKa/ronin-wind/blob/HEAD/samurai-sumi-e/src/garments.js] [https://github.com/StavrosKa/ronin-wind/blob/HEAD/samurai-sumi-e/src/animation.js].

## Timing Numbers

Attack, parry-window, posture, and hit-stop timings are absent. The table below lists every runtime timing constant present in the source.

| Mechanism | Value | Unit | Source |
|---|---:|---|---|
| Attack / parry / posture / hit stop | Not present | — | All 10 files |
| Clip crossfade default (`play`, L15) | 0.45 | s | [https://github.com/StavrosKa/ronin-wind/blob/HEAD/samurai-sumi-e/src/animation.js] |
| Camera reset ease (`flyHome`, L17) | 1.4 | s | [https://github.com/StavrosKa/ronin-wind/blob/HEAD/samurai-sumi-e/src/camera.js] |
| Frame delta cap (`1/20`, L99) | 0.05 | s | [https://github.com/StavrosKa/ronin-wind/blob/HEAD/samurai-sumi-e/src/main.js] |
| Garment pick throttle (L95) | 80 | ms | [https://github.com/StavrosKa/ronin-wind/blob/HEAD/samurai-sumi-e/src/garments.js] |
| Post grain refresh (`uTime * 12.0`, L72) | 12 | Hz | [https://github.com/StavrosKa/ronin-wind/blob/HEAD/samurai-sumi-e/src/effects.js] |
| Mist orbit speed (L99) | 0.015–0.035 | rad/s | [https://github.com/StavrosKa/ronin-wind/blob/HEAD/samurai-sumi-e/src/scene.js] |
| Mist bob angular speed (L110) | 0.2 | rad/s | [https://github.com/StavrosKa/ronin-wind/blob/HEAD/samurai-sumi-e/src/scene.js] |
| UI fade-in / delay (L20) | 1.6 / 0.4 | s | [https://github.com/StavrosKa/ronin-wind/blob/HEAD/samurai-sumi-e/index.html] |
| Button underline ease (L35) | 0.35 | s | [https://github.com/StavrosKa/ronin-wind/blob/HEAD/samurai-sumi-e/index.html] |
| Loading veil fade / drop pulse (L51, L54) | 1.4 / 2.6 | s | [https://github.com/StavrosKa/ronin-wind/blob/HEAD/samurai-sumi-e/index.html] |

## The Ink Shader

The core visual technique lives in `ink-shader.js` (L1–L124) [https://github.com/StavrosKa/ronin-wind/blob/HEAD/samurai-sumi-e/src/ink-shader.js]. Rather than replacing PBR lighting from scratch, `applyInk` clones each mesh's `MeshStandardMaterial` (keeping diffuse, normal map, normal scale, roughness, metalness, and colour) and patches it via `onBeforeCompile`, preserving skinning, normal maps, shadows, and fog [https://github.com/StavrosKa/ronin-wind/blob/HEAD/samurai-sumi-e/src/ink-shader.js].

Shared uniforms hold ink (`0x111113`), paper (`0xeee9de`), `uTime`, `uHatch`, `uRim`, and device pixel ratio `uPx` [https://github.com/StavrosKa/ronin-wind/blob/HEAD/samurai-sumi-e/src/ink-shader.js]. A shared `NOISE_GLSL` chunk defines a hash, trilinear value noise, and 4-octave fractal Brownian motion (`inkFbm`, lacunarity 2.03, offset 11.7, gain 0.5), reused by both the scene ink pool and post pass [https://github.com/StavrosKa/ronin-wind/blob/HEAD/samurai-sumi-e/src/ink-shader.js] [https://github.com/StavrosKa/ronin-wind/blob/HEAD/samurai-sumi-e/src/scene.js] [https://github.com/StavrosKa/ronin-wind/blob/HEAD/samurai-sumi-e/src/effects.js].

In the vertex shader, `vInkPos` records `transformed` immediately after `#include <skinning_vertex>`, so the 3D noise follows posed mesh-local geometry [https://github.com/StavrosKa/ronin-wind/blob/HEAD/samurai-sumi-e/src/ink-shader.js]. In the fragment shader, `#include <opaque_fragment>` is replaced with an ink pipeline [https://github.com/StavrosKa/ronin-wind/blob/HEAD/samurai-sumi-e/src/ink-shader.js]:

1. **Albedo-independent irradiance:** It computes Rec. 709 luminances for `totalDiffuse` (`L`), `totalSpecular` (`Sp`), and `diffuseColor.rgb` (`A`, floored at 0.004), then derives irradiance `E = L / A * pi` so dark lacquer and pale cloth receive comparable light cuts (L37–L40) [https://github.com/StavrosKa/ronin-wind/blob/HEAD/samurai-sumi-e/src/ink-shader.js].
2. **Noise-ragged wash quantization:** Two FBM layers (frequencies 22.0 and 3.5) perturb `E * 0.36` by amplitudes 0.26 and 0.22 (L41–L43). Three `smoothstep` thresholds (`0.10–0.15` weighted 0.30, `0.34–0.42` weighted 0.32, `0.78–0.90` weighted 0.38) sum into `t` (L45) [https://github.com/StavrosKa/ronin-wind/blob/HEAD/samurai-sumi-e/src/ink-shader.js]. **Disagreement between pages:** `README.md` says lit tone is quantised into three ink washes [https://github.com/StavrosKa/ronin-wind/blob/HEAD/README.md], whereas `ink-shader.js` comments and implements **four** discrete levels (`0.0`, `0.30`, `0.62`, `1.0`) via three transitions [https://github.com/StavrosKa/ronin-wind/blob/HEAD/samurai-sumi-e/src/ink-shader.js].
3. **Tone mapping to ink:** Albedo is converted roughly to display space (`pow(A, 1/2.2) * uTone`) and blended as `v = albD * 0.3 + t * (0.18 + 0.75 * albD)` (L46–L47) [https://github.com/StavrosKa/ronin-wind/blob/HEAD/samurai-sumi-e/src/ink-shader.js].
4. **Screen-space dry-brush hatching:** Pixel coordinates divided by `uPx` keep stroke width consistent across DPRs. A diagonal sine wave along `(0.52, 0.85)`, warped by both FBM octaves, darkens half-tones `(1.0 - t)` by up to 45% (L49–L52) [https://github.com/StavrosKa/ronin-wind/blob/HEAD/samurai-sumi-e/src/ink-shader.js].
5. **Fresnel rim and specular bypass:** Grazing angles (power 3.0) add up to 0.30 noise-broken pale rim light so dark robes separate from paper, and strong speculars (`Sp` across `0.18–0.90`) override `v` with silver flashes up to 0.90 (L54–L58) [https://github.com/StavrosKa/ronin-wind/blob/HEAD/samurai-sumi-e/src/ink-shader.js].
6. **Output and per-material presets:** `mix(uInk, uPaper, clamp(v, 0, 1))` is raised to power 2.2 before writing to the linear render target (L59–L60). A `MAT` table tunes tone, hatch, and rim for `M_Skin`, `M_ClothLight`, `M_Steel` (low hatch 0.2, rim 1.4), `M_Lacquer` (tone 1.6, rim 1.2), `M_LacquerWorn` (tone 1.3), and `M_Straw` (hatch 1.2), keyed in `customProgramCacheKey` (L63, L67–L74) [https://github.com/StavrosKa/ronin-wind/blob/HEAD/samurai-sumi-e/src/ink-shader.js].

Outlines are duplicated `SkinnedMesh` back-face hulls (`#0b0b0c`, `MeshBasicMaterial`, `BackSide`) sharing the original geometry, skeleton, and bind matrix [https://github.com/StavrosKa/ronin-wind/blob/HEAD/samurai-sumi-e/src/ink-shader.js]. Vertex extrusion happens in bind space at `#include <begin_vertex>`, pushing along `normal` by `uThick` scaled `0.35–1.65×` using `inkNoise(position * 18.0)` so skinning carries thick-and-thin brush width (L80–L83). Meshes under 2,500 vertices get thickness `0.0022`; larger ones get `0.0055` (L104–L107). Source meshes and hulls set `frustumCulled = false` so the drawn sword never vanishes outside bind bounds, and hulls disable shadow casting (L100, L111–L112) [https://github.com/StavrosKa/ronin-wind/blob/HEAD/samurai-sumi-e/src/ink-shader.js].

## Cloth, Scene, Camera, Picking, and Post Effects

**Cloth:** There is no runtime cloth solver. Torn strips (`Strip0`–`Strip2`) have dedicated Blender bone chains with baked secondary motion in the `Wind` clip, played through Three.js `AnimationMixer` [https://github.com/StavrosKa/ronin-wind/blob/HEAD/README.md] [https://github.com/StavrosKa/ronin-wind/blob/HEAD/samurai-sumi-e/src/garments.js] [https://github.com/StavrosKa/ronin-wind/blob/HEAD/samurai-sumi-e/src/animation.js].

**Scene and mist:** The WebGL renderer turns off canvas antialiasing, enables alpha, caps pixel ratio at 2, uses `SRGBColorSpace`, `NoToneMapping`, `PCFShadowMap`, and linear paper-coloured fog from 9 to 26 units [https://github.com/StavrosKa/ronin-wind/blob/HEAD/samurai-sumi-e/src/scene.js]. Three lights run: a key directional light (intensity 3.4, `2048×2048` shadow map tightly fitted to `[-1.4, 1.4]` × `[-1.0, 2.2]`, bias `-0.0005`, normal bias `0.025`), a hemisphere fill (`0.55`), and a back rim light (`1.5`) [https://github.com/StavrosKa/ronin-wind/blob/HEAD/samurai-sumi-e/src/scene.js]. A `40×40` `ShadowMaterial` plane (opacity 0.62) catches shadows on transparent ground above a `3.6×3.6` procedural ink pool with a drying tide-line edge [https://github.com/StavrosKa/ronin-wind/blob/HEAD/samurai-sumi-e/src/scene.js]. Fourteen mist sprites (from a `256×128` canvas of 60 radial blobs) orbit at radii `2.6–6.6` and fade between `0.85×` and `1.15×` camera distance so they never veil the samurai [https://github.com/StavrosKa/ronin-wind/blob/HEAD/samurai-sumi-e/src/scene.js].

**Camera and controls:** A 32° FOV perspective camera starts at `(-1.75, 1.2, 4.0)` looking at `(0, 0.92, 0)` [https://github.com/StavrosKa/ronin-wind/blob/HEAD/samurai-sumi-e/src/camera.js]. `flyHome` interpolates spherical radius, polar angle, and shortest-wrap azimuth with cubic ease-in-out so resets orbit around rather than through the figure [https://github.com/StavrosKa/ronin-wind/blob/HEAD/samurai-sumi-e/src/camera.js]. `OrbitControls` enables damping (`0.07`), limits distance to `1.3–9` and polar angle to `0.2–1.66`, forces target `x/z` back to zero, and clamps vertical pan to `0.25–1.75` (camera `y ≥ 0.08`) [https://github.com/StavrosKa/ronin-wind/blob/HEAD/samurai-sumi-e/src/controls.js]. On narrow screens, `resize()` widens vertical FOV up to 64° below aspect `0.75` [https://github.com/StavrosKa/ronin-wind/blob/HEAD/samurai-sumi-e/src/main.js].

**GPU garment picking:** Hover labels cover 23 entries across 34 meshes (`Mask` displays as `fukumen`) [https://github.com/StavrosKa/ronin-wind/blob/HEAD/samurai-sumi-e/src/garments.js]. Instead of a ~300 ms CPU raycast over skinned geometry, `garments.js` hides hulls, assigns flat 16-bit ID colours, restricts the camera with `setViewOffset` to a `1×1` render target, and reads back one pixel at most every 80 ms (L40–L81, L95–L96) [https://github.com/StavrosKa/ronin-wind/blob/HEAD/samurai-sumi-e/src/garments.js].

**Post pass (`effects.js`):** The scene renders with alpha into a `HalfFloatType` target with 4× MSAA [https://github.com/StavrosKa/ronin-wind/blob/HEAD/samurai-sumi-e/src/effects.js]. A full-screen shader generates warm paper with stretched fibres, cloudy variation, ink stains (`0.07`), specks (`0.10`), a tapered dry-brush ensō circle (opacity `0.34`, opening at lower left), and a low ground wash (`0.08`) [https://github.com/StavrosKa/ronin-wind/blob/HEAD/samurai-sumi-e/src/effects.js]. It un-premultiplies scene RGB, applies a `1/2.2` curve, adds an 8-tap silhouette ink-bleed halo (radius `3.5 px`, strength `0.45`), lets translucent shadows take paper tooth, then overlays 12 Hz animated grain (`0.035`) and a vignette darkening edges to `0.82` [https://github.com/StavrosKa/ronin-wind/blob/HEAD/samurai-sumi-e/src/effects.js].

## What Is Clever and What Is Weak

**Clever:**
- Computing `E = L / A * pi` separates lighting bands from albedo texture darkness [https://github.com/StavrosKa/ronin-wind/blob/HEAD/samurai-sumi-e/src/ink-shader.js].
- Sharing `NOISE_GLSL` keeps character shading, ground pool, and paper grain cohesive [https://github.com/StavrosKa/ronin-wind/blob/HEAD/samurai-sumi-e/src/ink-shader.js] [https://github.com/StavrosKa/ronin-wind/blob/HEAD/samurai-sumi-e/src/scene.js] [https://github.com/StavrosKa/ronin-wind/blob/HEAD/samurai-sumi-e/src/effects.js].
- The `1×1` GPU pick avoids ~300 ms CPU skinning raycasts [https://github.com/StavrosKa/ronin-wind/blob/HEAD/samurai-sumi-e/src/garments.js].
- Camera-distance mist fading preserves silhouette readability from any angle [https://github.com/StavrosKa/ronin-wind/blob/HEAD/samurai-sumi-e/src/scene.js].
- `?debug` exposes deterministic `window.__seek` screenshot stepping [https://github.com/StavrosKa/ronin-wind/blob/HEAD/samurai-sumi-e/src/main.js].

**Weak or quirky:**
- `uTime` is declared in `ink-shader.js` and updated every frame in `main.js`, yet never read in the ink shader [https://github.com/StavrosKa/ronin-wind/blob/HEAD/samurai-sumi-e/src/ink-shader.js] [https://github.com/StavrosKa/ronin-wind/blob/HEAD/samurai-sumi-e/src/main.js].
- `main.js` comments call aspect `0.75` "4:3" (it is 3:4 portrait), and `uPx` is only assigned at startup, not on resize [https://github.com/StavrosKa/ronin-wind/blob/HEAD/samurai-sumi-e/src/main.js].
- `ink-shader.js` and `effects.js` use approximate `2.2` / `1/2.2` power curves instead of exact sRGB transfer functions, and `samples: 4` has no fallback path [https://github.com/StavrosKa/ronin-wind/blob/HEAD/samurai-sumi-e/src/ink-shader.js] [https://github.com/StavrosKa/ronin-wind/blob/HEAD/samurai-sumi-e/src/effects.js].
- Duplicated outline hulls double skinned draw calls, `frustumCulled = false` disables culling on every mesh, and the 2,500-vertex outline threshold is an arbitrary proxy for part size [https://github.com/StavrosKa/ronin-wind/blob/HEAD/samurai-sumi-e/src/ink-shader.js].
- `readRenderTargetPixels` stalls the GPU pipeline synchronously whenever picking fires [https://github.com/StavrosKa/ronin-wind/blob/HEAD/samurai-sumi-e/src/garments.js].

## What to copy for a browser samurai game

1. Patch `MeshStandardMaterial` via `onBeforeCompile` to retain skinning, normal maps, and shadows under stylized rendering.
2. Divide diffuse luminance by albedo luminance (`E = L / A * pi`) before quantising tones so dark armour still reads.
3. Perturb wash thresholds with two octaves of mesh-local 3D noise to break flat cel bands.
4. Keep dry-brush hatching in screen space scaled by device pixel ratio for consistent stroke width.
5. Exempt specular highlights from ink clamping so steel blades flash crisply.
6. Vary inverted-hull outline width in bind space using vertex noise before skinning runs.
7. Fit your directional shadow frustum tightly around the fighter's play space with a `2048×2048` map.
8. Render characters with alpha onto a procedural paper post pass with an 8-tap silhouette bleed halo and translucent shadow tooth.
9. Fade atmospheric mist sprites around the camera-to-fighter distance so foreground fog never blinds combat.
10. Clamp `dt` to `0.05 s`, spherical-ease camera resets, and ship a deterministic `?debug` seek hook for frame checks.

## Best pages

- `https://github.com/StavrosKa/ronin-wind/blob/HEAD/samurai-sumi-e/src/ink-shader.js` — Complete sumi-e material patch, irradiance quantization, hatching, specular bypass, presets, and variable-width outlines.
- `https://github.com/StavrosKa/ronin-wind/blob/HEAD/samurai-sumi-e/src/effects.js` — Half-float MSAA post pass, procedural paper, ensō brush math, silhouette ink bleed, 12 Hz grain, and vignette.
- `https://github.com/StavrosKa/ronin-wind/blob/HEAD/samurai-sumi-e/src/scene.js` — Three-light rig, tight shadow frustum, `ShadowMaterial` ground, drying ink pool, and camera-aware mist sprites.
- `https://github.com/StavrosKa/ronin-wind/blob/HEAD/samurai-sumi-e/src/garments.js` — Fast `1×1` GPU pixel picking technique for skinned meshes.
- `https://github.com/StavrosKa/ronin-wind/blob/HEAD/README.md` — Blender-to-GLB asset pipeline, licensing boundaries, and Mixamo exclusion notes.
