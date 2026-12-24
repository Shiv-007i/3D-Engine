# Sword trails

> Summed up by a Gemini worker from saved web pages on 25 December 2026, and only spot-checked. Links stand behind the facts: open them before you build on a number.

Both saved pages are very short captures, so they provide high-level architecture points rather than a complete WebGL recipe or numeric tuning values.

## Source Scope and Missing Context

The first file, (lines 1–20), saves an article published on 21 January 2025 by senior editor Amber Rutherford describing work by Ash Thornton [https://80.lv/articles/slow-motion-sword-trail-effect-recreated-with-three-js]. The body is a brief news summary referencing embedded demonstrations that are absent from the plain-text capture, plus site navigation, social links, and recruitment prompts (lines 4–6, 12–20) [https://80.lv/articles/slow-motion-sword-trail-effect-recreated-with-three-js].

The second file, (lines 1–31), saves a Skills registry listing first seen on Jan 21, 2026 for the `verekia/r3f-gamedev` repository (`weapon-trail`), showing an install command (`npx skills add`) and three passing security audit labels from Gen Agent Trust Hub, Socket, and Snyk (lines 3–7, 24–31) [https://www.skills.sh/verekia/r3f-gamedev/weapon-trail]. Install counts and GitHub star counts appear as empty headers without numbers (lines 22–25), and the `Usage` section is cut off behind a `"Show more"` toggle (lines 20–21) [https://www.skills.sh/verekia/r3f-gamedev/weapon-trail]. Neither file supplies shader code, geometry construction code, sample counts, durations, or performance metrics.

## Data Kept

To drive a weapon ribbon, the registry page specifies defining anchor points on the weapon—such as its base and its tip—and tracking them over time (line 14) [https://www.skills.sh/verekia/r3f-gamedev/weapon-trail]. Each frame, the implementation records those points in world space by calling `localToWorld()` on the target object (lines 12, 18) [https://www.skills.sh/verekia/r3f-gamedev/weapon-trail]. Rather than allocating unbounded arrays, it stores that position history inside a ring buffer for efficiency (lines 12, 15) [https://www.skills.sh/verekia/r3f-gamedev/weapon-trail].

The article confirms only that its trail follows specific points on a primary structure and can also operate on animated objects or a different mesh (lines 12–13) [https://80.lv/articles/slow-motion-sword-trail-effect-recreated-with-three-js]. It never discloses what backing structure, coordinate buffer, or per-point attributes it stores. Across both files, there are no numbers for ring-buffer capacity, sample rate, vertex stride, timestamps, velocity vectors, or weapon-swing thresholds [https://www.skills.sh/verekia/r3f-gamedev/weapon-trail] [https://80.lv/articles/slow-motion-sword-trail-effect-recreated-with-three-js].

## Spline

Neither saved file mentions splines, curve fitting, control-point smoothing, interpolation formulas, or subdivision between captured frames [https://80.lv/articles/slow-motion-sword-trail-effect-recreated-with-three-js] [https://www.skills.sh/verekia/r3f-gamedev/weapon-trail]. The registry description states only that historical positions are linked directly into a ribbon geometry (line 12) [https://www.skills.sh/verekia/r3f-gamedev/weapon-trail]. Any curve-smoothing method would have to come from outside these two captures.

## Mesh

The registry page bases its ribbon on a custom `BufferGeometry` connecting every position kept in the ring buffer (line 12) [https://www.skills.sh/verekia/r3f-gamedev/weapon-trail]. Every frame, it rewrites the geometry's vertex positions from the recorded world-space history and sets `positions.needsUpdate = true` so the updated buffer reaches the renderer (lines 12, 17) [https://www.skills.sh/verekia/r3f-gamedev/weapon-trail].

The article takes a different architectural framing: it notes that Thornton's trail is not screen-space, meaning it stays fixed at its world position even when the camera moves (line 11) [https://80.lv/articles/slow-motion-sword-trail-effect-recreated-with-three-js]. It adds that the effect executes entirely on the GPU and is usable with any object or alternate mesh (lines 11–12) [https://80.lv/articles/slow-motion-sword-trail-effect-recreated-with-three-js]. Neither source specifies triangle indexing, strip topology, face winding, double-sided culling, normals, or vertex colors [https://80.lv/articles/slow-motion-sword-trail-effect-recreated-with-three-js] [https://www.skills.sh/verekia/r3f-gamedev/weapon-trail].

## Texture Coordinates

Only the registry file addresses texture coordinates, stating that the custom geometry needs proper UVs to support texture mapping for a gradient fade (line 16) [https://www.skills.sh/verekia/r3f-gamedev/weapon-trail]. It omits which axis runs along the swing history versus across the weapon blade, whether UVs stretch or scroll as the ring buffer wraps, and what texture pattern is sampled. The article does not mention UVs, textures, or coordinate mapping at all [https://80.lv/articles/slow-motion-sword-trail-effect-recreated-with-three-js].

## Fading

The registry summary covers two fading mechanisms at a conceptual level: first, applying a gradient fade through UV-mapped texturing on the ribbon (line 16); second, supporting an enable/disable state that plays a fade-out animation when the trail is switched off (line 19) [https://www.skills.sh/verekia/r3f-gamedev/weapon-trail]. It supplies no decay curve, alpha threshold, blend mode, shader formula, or fade duration in seconds or frames. The article mentions adding user controls for customizing the trails (line 13), but it does not specify whether those controls affect fading, transparency, length, or color [https://80.lv/articles/slow-motion-sword-trail-effect-recreated-with-three-js].

## Slow Motion

There is a notable gap between the article's URL and its saved text. The address ends with `slow-motion-sword-trail-effect-recreated-with-three-js` (line 1), yet the body text never uses the phrases slow motion, sword, or Three.js [https://80.lv/articles/slow-motion-sword-trail-effect-recreated-with-three-js]. Instead, it cites Matrix-style bullet scenes as the target aesthetic, compares the inspiration to Blender's Ray Portal BSDF node, and notes experiments applying the trail to animated objects with customization controls (lines 10–11, 13) [https://80.lv/articles/slow-motion-sword-trail-effect-recreated-with-three-js].

The registry page likewise omits slow motion, time scaling, delta-time sampling, and pause behavior; it says only to record world positions each frame (line 12) [https://www.skills.sh/verekia/r3f-gamedev/weapon-trail]. Neither capture describes how to keep trail spacing or decay consistent when playback speed changes [https://80.lv/articles/slow-motion-sword-trail-effect-recreated-with-three-js] [https://www.skills.sh/verekia/r3f-gamedev/weapon-trail].

## Mistakes

Neither file includes a troubleshooting section or an explicit list of mistakes [https://80.lv/articles/slow-motion-sword-trail-effect-recreated-with-three-js] [https://www.skills.sh/verekia/r3f-gamedev/weapon-trail]. Reading their requirements strictly yields only three implicit contrasts worth avoiding: relying on a screen-space trail when the effect needs to stay anchored as the camera moves (article line 11) [https://80.lv/articles/slow-motion-sword-trail-effect-recreated-with-three-js]; failing to transform local anchor points into world coordinates with `localToWorld()` (registry line 18) [https://www.skills.sh/verekia/r3f-gamedev/weapon-trail]; and rewriting ribbon vertices without setting `positions.needsUpdate = true` (registry line 17) [https://www.skills.sh/verekia/r3f-gamedev/weapon-trail]. Common WebGL issues such as ribbon twisting, self-intersection, UV seam artifacts, ring-buffer wrap glitches, or frame-rate coupling are not discussed in either file.

## Where the Two Pages Disagree

The two pages describe different execution models and use cases, though they do not explicitly argue against each other. On execution, the registry page updates vertex positions per frame through a CPU-managed `BufferGeometry` flagged with `positions.needsUpdate = true` (lines 12, 17) [https://www.skills.sh/verekia/r3f-gamedev/weapon-trail], whereas the article states that its trail runs wholly on the GPU (line 11) [https://80.lv/articles/slow-motion-sword-trail-effect-recreated-with-three-js]. On scope, the registry targets a weapon-attached ribbon with explicit base/tip points and enable/disable fade-out behavior (lines 10, 14, 19) [https://www.skills.sh/verekia/r3f-gamedev/weapon-trail], while the article describes a general, Blender Ray Portal BSDF–inspired effect suited to any mesh and camera-moving bullet-time shots (lines 10–12) [https://80.lv/articles/slow-motion-sword-trail-effect-recreated-with-three-js].

## What to copy for a browser samurai game

1. Define two anchor points on the sword, such as its base and tip [https://www.skills.sh/verekia/r3f-gamedev/weapon-trail].
2. Convert those anchor points to world space every frame with `localToWorld()` [https://www.skills.sh/verekia/r3f-gamedev/weapon-trail].
3. Keep the sampled world-position history inside a ring buffer [https://www.skills.sh/verekia/r3f-gamedev/weapon-trail].
4. Build a custom `BufferGeometry` ribbon that links all recorded history positions [https://www.skills.sh/verekia/r3f-gamedev/weapon-trail].
5. Set `positions.needsUpdate = true` each frame after updating vertex positions [https://www.skills.sh/verekia/r3f-gamedev/weapon-trail].
6. Give the ribbon proper UV coordinates so a texture can provide a gradient fade [https://www.skills.sh/verekia/r3f-gamedev/weapon-trail].
7. Add an enable/disable flag that triggers a fade-out animation when swings end [https://www.skills.sh/verekia/r3f-gamedev/weapon-trail].
8. Avoid screen-space trails so sword arcs stay anchored during camera movement [https://80.lv/articles/slow-motion-sword-trail-effect-recreated-with-three-js].
9. Support attaching the trail to animated objects and alternate meshes [https://80.lv/articles/slow-motion-sword-trail-effect-recreated-with-three-js].
10. Expose customization controls for tuning trail behavior [https://80.lv/articles/slow-motion-sword-trail-effect-recreated-with-three-js].

## Best pages

- [https://www.skills.sh/verekia/r3f-gamedev/weapon-trail] , lines 1–31): Teaches the six concrete building blocks of a Three.js/R3F weapon ribbon trail—base/tip anchors, ring buffer history, custom `BufferGeometry`, `localToWorld()`, `positions.needsUpdate = true`, UV gradient fading, and enable/disable fade-out—plus the install command for the full `SKILL.md` whose usage section is truncated behind `"Show more"`.
- [https://80.lv/articles/slow-motion-sword-trail-effect-recreated-with-three-js] , lines 1–20): Teaches only the high-level design properties of Ash Thornton's effect—GPU-only execution, camera-independent world anchoring, Blender Ray Portal BSDF inspiration, compatibility with arbitrary/animated meshes, and adjustable controls—with no implementation mechanics or slow-motion math in the saved text.
