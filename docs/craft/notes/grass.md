# Grass of Ghost of Tsushima

> Summed up by a Gemini worker from saved web pages on 25 December 2026, and only spot-checked. Links stand behind the facts: open them before you build on a number.

Source files live under : (`U`), (`G`), (`R`), (`F`), and (`T`).

## Generation and GPU Pipeline

Older foliage systems used crossed flat planes (star billboards) textured with grass, documented in *GPU Gems* (Pelzner, 2004, pp. 110–111) and used in *Minecraft* and *Skyrim*, which expose their star layout from above [https://ruby-dragon.github.io/FFT-Grass-Animation] (`F:L16`). Sucker Punch initially prototyped grass cards for *Ghost of Tsushima* but abandoned them because overdraw blocked the target density and wind motion [https://threadreaderapp.com/scrolly/1688939411575119872] (`T:L30-L33`).

Instead, *Ghost of Tsushima* uses GPU instancing to render millions of individual blades (Wohllaib, 2021, slide 14) [https://ruby-dragon.github.io/FFT-Grass-Animation; https://gdcvault.com/play/1027350/Blowing-from-the-West-Simulating] (`F:L17`, `G:L22`). Sucker Punch divides the island into tiles carrying textures for terrain height, terrain material, and grass type [https://threadreaderapp.com/scrolly/1688939411575119872] (`T:L35-L36`). A compute shader assigns blade positions with random offsets, applies frustum and distance culling, and samples tile textures for grass type and height [https://threadreaderapp.com/scrolly/1688939411575119872] (`T:L41-L43`). Vertex shaders read compute-shader outputs directly on the GPU without a CPU round-trip (Wohllaib, 2021, slide 22) [https://ruby-dragon.github.io/FFT-Grass-Animation] (`F:L49`). Non-grass assets like spider lilies and pampas grass use the same tile distribution, except artists model their meshes by hand [https://threadreaderapp.com/scrolly/1688939411575119872] (`T:L67-L68`).

Imitators differ in how compute feeds geometry:
- **Unity-Grass** runs one HLSL compute thread per blade over a heightmap terrain, jitters grid positions, performs frustum and distance culling, packs surviving blades into an `AppendBuffer`, copies its count with `ComputeBuffer.CopyCount()`, and draws via `Graphics.DrawProceduralIndirect()` [https://cainrademan.github.io/Unity-Grass/] (`U:L17-L30`). It notes `RWStructuredBuffer` as an alternative [https://cainrademan.github.io/Unity-Grass/] (`U:L27`).
- **GodotGrass** instances blades through `MultiMeshInstance`, which forces blade positions to be computed on the CPU rather than in a compute shader [https://raw.githubusercontent.com/2Retr0/GodotGrass/main/README.md] (`R:L4`, `R:L18`).
- **FFT-Grass** uses Godot 4.2 Forward+ `MultiMeshInstance3D` with 65,536 blades across a 30 m × 30 m plane (~72.8 blades/m²) with small random offset, rotation, and scale [https://ruby-dragon.github.io/FFT-Grass-Animation] (`F:L24`, `F:L28`). Because Godot 4.2 blocks vertex shaders from reading compute buffers directly, the FFT heightmap must sync to the CPU and re-upload to the GPU each frame [https://ruby-dragon.github.io/FFT-Grass-Animation] (`F:L49`). For reference, Garett Gunell (2021b) drew 360,000 instanced blades at 500 FPS [https://ruby-dragon.github.io/FFT-Grass-Animation] (`F:L17`).

## Blade Shape, Clumping, and Normals

**Disagreement on mesh origin:** *Ghost of Tsushima* generates blades procedurally from Bezier curves with no artist-modeled blade geometry [https://threadreaderapp.com/scrolly/1688939411575119872] (`T:L39-L40`). In contrast, Unity-Grass models a base mesh in Blender—storing vertical progress and blade side in vertex colors—then repositions its 15 vertices onto a cubic Bezier curve in the vertex shader [https://cainrademan.github.io/Unity-Grass/] (`U:L28`, `U:L35`). FFT-Grass uses a 7-vertex Blender mesh [https://ruby-dragon.github.io/FFT-Grass-Animation] (`F:L25`), and GodotGrass swaps hard-coded high- and low-quality meshes [https://raw.githubusercontent.com/2Retr0/GodotGrass/main/README.md] (`R:L17`).

In Unity-Grass, each cubic Bezier curve uses 4 control points driven by height, width, tilt, bend, and random variation, with tapering toward the tip [https://cainrademan.github.io/Unity-Grass/] (`U:L35`, `U:L50`). Its 12-field `GrassBlade` struct holds `position`, `rotAngle`, `hash`, `height`, `width`, `tilt`, `bend`, `surfaceNorm`, `color`, `windForce`, `sideBend`, and `clumpColorDistanceFade` [https://cainrademan.github.io/Unity-Grass/] (`U:L37-L49`). Vertices are redistributed toward the tip where curvature concentrates instead of wasted on the straight base [https://cainrademan.github.io/Unity-Grass/] (`U:L70-L71`). Normals come from crossing the Bezier tangent with the side-facing vector [https://cainrademan.github.io/Unity-Grass/] (`U:L31`). When grass is short enough, *Ghost of Tsushima* folds the blade in the middle to form 2 blades for 0 extra geometry cost [https://threadreaderapp.com/scrolly/1688939411575119872] (`T:L52-L54`); Unity-Grass leaves this unimplemented [https://cainrademan.github.io/Unity-Grass/] (`U:L89`).

To avoid uniform fields, all three clumping sources group blades—*Ghost of Tsushima* mimics soil nitrogen patches—changing height, color, bend, and direction [https://threadreaderapp.com/scrolly/1688939411575119872] (`T:L46-L48`). **Disagreement on clumping noise:** Unity-Grass uses procedural Voronoi cells indexing a 10-field `ClumpParametersStruct` (`pullToCentre`, `pointInSameDirection`, `baseHeight`, `heightRandom`, `baseWidth`, `widthRandom`, `baseTilt`, `tiltRandom`, `baseBend`, `bendRandom`) [https://cainrademan.github.io/Unity-Grass/] (`U:L55-L68`); GodotGrass uses a cellular noise texture for rotational offset, height, and max bend alongside a global density knob [https://raw.githubusercontent.com/2Retr0/GodotGrass/main/README.md] (`R:L12`); StylizedStation names only generic procedural noise for *Ghost of Tsushima* [https://threadreaderapp.com/scrolly/1688939411575119872] (`T:L48`).

Two normal/silhouette tricks recur across sources:
- **Curved normals:** Tilting blade normals outward/horizontally fakes rounded 3D blades without doubling vertex counts [https://threadreaderapp.com/scrolly/1688939411575119872; https://cainrademan.github.io/Unity-Grass/; https://raw.githubusercontent.com/2Retr0/GodotGrass/main/README.md] (`T:L60-L63`, `U:L72-L73`, `R:L7`).
- **Side-on thickening:** Blades nearly orthogonal to the camera are turned or stretched so they do not turn paper-thin [https://threadreaderapp.com/scrolly/1688939411575119872] (`T:L64-L66`). **Method mismatch:** Unity-Grass rotates vertices about the Bezier tangent [https://cainrademan.github.io/Unity-Grass/] (`U:L79-L80`), whereas GodotGrass stretches vertices horizontally in view space [https://raw.githubusercontent.com/2Retr0/GodotGrass/main/README.md] (`R:L8`).

## Lighting, Color, and Shadows

Unity-Grass shades blades with Phong lighting, a gloss map, fake length-based ambient occlusion, and color combined from a length gradient, clump color, and albedo texture [https://cainrademan.github.io/Unity-Grass/] (`U:L15-L16`, `U:L32`). At distance it blends blade normals toward the terrain surface normal to cut specular aliasing and grain (even under TAA), fades base ambient occlusion to avoid dark speckles, and blends distant terrain color toward the grass tip color [https://cainrademan.github.io/Unity-Grass/] (`U:L74-L78`). It lacks shadow-map receiving, terrain shadow casting (noting *Ghost of Tsushima* fakes shadows outside the shadow pass), and player deformation [https://cainrademan.github.io/Unity-Grass/] (`U:L85-L87`).

GodotGrass mixes base and tip colors vertically, darkens bases with model-space height AO, applies a static bend angle from vertex height and total blade height, boosts back-lit diffuse light with a power curve for ambient fill, adds subsurface scattering from the view-to-light angle, and keeps Godot's default specular [https://raw.githubusercontent.com/2Retr0/GodotGrass/main/README.md] (`R:L7-L9`). Grass shadow mapping works by default at very high cost, though tuning base and tip colors approximates it [https://raw.githubusercontent.com/2Retr0/GodotGrass/main/README.md] (`R:L7`). FFT-Grass uses only a dark-to-light gradient [https://ruby-dragon.github.io/FFT-Grass-Animation] (`F:L25`).

## Wind Motion, Numbers, and Formulas

Early games used sine/cosine swaying (*GPU Gems*, Pelzner, 2004, p. 112; seen in *Baldur's Gate 3*) or cheaper triangle waves in *Crysis* (Sousa, 2007, *GPU Gems 3*, p. 247) [https://ruby-dragon.github.io/FFT-Grass-Animation] (`F:L18`). In *Ghost of Tsushima*, Bill Rockenbeck's GDC 2021 Guiding Wind system drives thousands of cloth pieces, hundreds of thousands of particles, and millions of grass blades using fast GPU approximations [https://gdcvault.com/play/1027350/Blowing-from-the-West-Simulating] (`G:L22`). **Access note:** the GDC Vault page labels the talk free content while simultaneously blocking playback behind a logged-out expired-subscription prompt, so no wind formulas appear there [https://gdcvault.com/play/1027350/Blowing-from-the-West-Simulating] (`G:L11`, `G:L35`, `G:L73`).

**Disagreement on wind drivers:**
- *Ghost of Tsushima* (also Wohllaib, 2021, slide 31) and Unity-Grass scroll a 2D Perlin noise texture in the wind direction and combine it with sine modulation [https://threadreaderapp.com/scrolly/1688939411575119872; https://cainrademan.github.io/Unity-Grass/; https://ruby-dragon.github.io/FFT-Grass-Animation] (`T:L56-L59`, `U:L52`, `F:L51`).
- GodotGrass samples scrolling Perlin noise at different frequencies for direction and bend strength, then adds a high-frequency, low-amplitude simplex domain warp for tip jitter; global wind strength scales scroll speed and bend amplitude [https://raw.githubusercontent.com/2Retr0/GodotGrass/main/README.md] (`R:L13`).
- FFT-Grass repurposes Tessendorf's (2001) ocean FFT heightmap—rather than Gerstner waves—at 128×128 (the lowest resolution tested without noticeable quality loss), computed via `godot4-oceanfft` [https://ruby-dragon.github.io/FFT-Grass-Animation] (`F:L19`, `F:L31`). For historical context, Tessendorf ran 512×512 FFTs (262,144 total) on a 1+ GHz CPU, and Flügge (2017, p. 6) contrasted ~600 GFLOPS on Ivy Bridge CPUs with 11 TFLOPS on a GTX 1080 Ti [https://ruby-dragon.github.io/FFT-Grass-Animation] (`F:L20`).

FFT-Grass bends blades quadratically using two vertex-shader formulas (`y` = vertex height, `x, z` = horizontal coordinates, `d` = unit wind direction, `t` = time) [https://ruby-dragon.github.io/FFT-Grass-Animation] (`F:L32-L38`):
- FFT: `f(x, y, z) = y² × h(x, z) × a × d`, with `h(x, z)` sampled from the 128×128 FFT heightmap and `a = 0.1` [https://ruby-dragon.github.io/FFT-Grass-Animation] (`F:L33-L35`).
- Trig baseline: `f(x, y, z) = y² × (sin((x × dx + z × dy + t) × a) + 1) × b`, with `a` = wind speed and `b = 0.1` [https://ruby-dragon.github.io/FFT-Grass-Animation] (`F:L36-L38`).

Logged every 1/60 s for 60 s on a Ryzen 7 5800H, 16 GB RAM, RTX 3060 (6 GB) laptop, FFT averaged 176 FPS versus 203 FPS for trig—reported as 14.25% slower [https://ruby-dragon.github.io/FFT-Grass-Animation] (`F:L40`, `F:L42`). **Math mismatch:** `(203 − 176) / 203` is ~13.30%, whereas 14.25% matches the symmetric difference `(203 − 176) / 189.5`. Visually, FFT produced varied gust pockets instead of repeating wave lines, though only calm breezy wind was tested [https://ruby-dragon.github.io/FFT-Grass-Animation] (`F:L44`, `F:L50`).

## Distance Thinning and LODs

**Disagreement on LOD implementation:**
- *Ghost of Tsushima* uses 2 LODs—15 vertices (high) and 7 vertices (low)—morphing vertex positions smoothly near the switch distance to prevent popping under heavy bend [https://threadreaderapp.com/scrolly/1688939411575119872] (`T:L49-L51`). At island-wide distance, all foliage geometry disappears and an artist-authored texture replaces the underlying terrain material [https://threadreaderapp.com/scrolly/1688939411575119872] (`T:L69-L72`).
- GodotGrass assigns density and hard-swaps high/low meshes per camera-relative tile, causing visible popping and forcing a draw-call versus culling trade-off [https://raw.githubusercontent.com/2Retr0/GodotGrass/main/README.md] (`R:L17-L18`).
- Unity-Grass has no LODing, alpha fade, or occlusion culling yet, relying on distance culling plus terrain-color blending [https://cainrademan.github.io/Unity-Grass/] (`U:L7`, `U:L77`, `U:L82-L88`).

## What to copy for a browser samurai game

1. Instance individual tapered blades on the GPU instead of star-shaped grass cards to prevent overdraw and top-down artifacts (`T:L30-L33`, `F:L16-L17`).
2. Keep a 15-vertex near LOD and 7-vertex far LOD, biasing vertices toward the blade tip where curvature lives (`T:L49`, `U:L70-L71`).
3. Morph vertices between LODs near the threshold rather than hard-swapping tiles (`T:L50-L51`, `R:L17-L18`).
4. Fold short blades in half to double apparent short-grass density for zero extra vertices (`T:L52-L54`).
5. Use curved/tilted blade normals to fake rounded volume instead of doubling geometry (`T:L60-L63`, `U:L72-L73`, `R:L7`).
6. Turn or horizontally stretch blades nearly edge-on to the camera so fields stay full (`T:L64-L66`, `U:L79-L80`, `R:L8`).
7. Group blades with Voronoi or cellular noise clumps controlling height, bend, facing, and color (`U:L55-L68`, `R:L12`, `T:L46-L48`).
8. Drive wind with scrolling 2D Perlin noise plus a sine bob or simplex domain-warp jitter—reserve 128×128 FFT heightmaps for scenes that already compute ocean waves (`T:L56-L59`, `R:L13`, `F:L31`, `F:L46`).
9. Skip real grass shadow-map passes; darken bases with height AO, add cheap view-light subsurface glow, and fade AO out with distance (`R:L7-L9`, `U:L78`, `U:L86`).
10. Lerp distant blade normals toward the terrain normal, blend far ground color toward grass tips, and replace extreme-distance grass with a painted terrain texture (`U:L74-L77`, `T:L69-L72`).

## Best pages

- `https://cainrademan.github.io/Unity-Grass/` (`U`) — Complete GPU compute pipeline (`AppendBuffer`, `DrawProceduralIndirect`), `GrassBlade` and `ClumpParametersStruct` layouts, cubic Bezier shaping, tip vertex bias, and distance aliasing fixes.
- `https://threadreaderapp.com/scrolly/1688939411575119872` (`T`) — Best concise summary of *Ghost of Tsushima*'s tile setup, 15/7-vertex morphing LODs, short-blade folding, curved normals, and island-scale texture replacement.
- `https://ruby-dragon.github.io/FFT-Grass-Animation` (`F`) — Exact quadratic bend formulas, 65,536-blade 128×128 FFT benchmark (176 vs 203 FPS), historical context, and the compute-to-vertex sync lesson.
- `https://raw.githubusercontent.com/2Retr0/GodotGrass/main/README.md` (`R`) — Clear notes on simplex domain-warped Perlin wind, back-lit ambient/subsurface shading, and tile-LOD popping pitfalls.
- `https://gdcvault.com/play/1027350/Blowing-from-the-West-Simulating` (`G`) — Only a gated overview stub; confirms Bill Rockenbeck's GDC 2021 Guiding Wind scale targets, nothing more.
