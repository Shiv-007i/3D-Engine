# Building 3D models from code

For agents. You cannot see while you write, so work like a craftsman with a drawing: measure, rough shape, look, detail, look again. Everything here is **(ours)**: learned with a watch, tea bowls, ship hulls, rocks and a lantern.

## The way that works

1. **Measure first.** Write down true sizes before the first line: "oil lantern: 32 cm high with handle, foot 13 cm, glass 11 cm". Look them up. Wrong proportions are the first thing people feel and the last thing they can name.
2. **Outline first.** Three to six large parts, no detail. Run `agent-3d model lamp.js`. Is the thing clear from the black outline alone? If not, no detail will save it.
   The sheet shows it large and as small as a stamp: on a phone, or twenty metres away, only the stamp is left.
3. **Judge the shape in clay.** The sheet shows the same view in colour, in clay and as a mesh. Dull in clay is dull in gold: repair the shape before touching a material. In a whole scene: `scene.overrideMaterial = new THREE.MeshStandardMaterial({ color: '#b8b3a8' })`.
4. **Then the 70 / 25 / 5 rule.** 70 percent large quiet surfaces, 25 percent middle parts, 5 percent small things (screws, seams, a dent) in two or three places, not everywhere.
5. **Look again, from all sides,** and change one thing at a time. Three rounds are normal. A model nobody looked at is not finished.

## Which tool for which shape

| The shape | How | With |
|---|---|---|
| round about an axis: lamp, cup, tower, wheel, bottle | half outline as points `[radius, height]`, turned | `THREE.LatheGeometry`; `lathe` in `cut.js` with sharp edges |
| a plate with holes: gear, bracket, window frame, sign | outline and holes, thick, with a small slope on the edge | `slab`, `poured` in `cut.js` |
| follows a line: pipe, handle, rope, rail, branch, wire | curve through 4 to 8 points | `THREE.TubeGeometry`; `rail`, `rope` in `parts.js` |
| changes its section on the way: ship, plane, fish, car body, leaf | loft: a function `point(t along, s round)`, two triangles for each small field | as `hull` in `parts.js`: read it, it is 40 lines |
| broken or grown: rock, bread, ice | a ball cut by random planes, then a little noise | `rock` in `parts.js` |
| many of the same: rivets, bricks, leaves, windows | one shape, many places | `THREE.InstancedMesh` |
| walls, beams, roofs, whole houses | a recipe | `agent-3d new building` |

## What makes it look real

- **No edge in the world is sharp.** A slope of 1 to 3 percent of the size on every edge that light can reach. This one thing does more than any texture.
- Corners of a turned shape become soft and wobbly, because their normals are blended. Give the corner two points 1 mm apart, or use `lathe` of `cut.js`.
- **Things touch and overlap.** Let parts go 1 to 2 mm into each other; a gap of 0.1 mm flickers, floating parts look like a toy.
- **Two to four materials.** Metal: `metalness 1`, roughness 0.2 to 0.4. Painted or wooden things: `metalness 0`, roughness 0.5 to 0.8. Glass: thin, almost clear, seen by its edges. Nothing is pure black or pure white.
- Asymmetry in small doses: turn a repeated part by 1 to 2 degrees, vary its colour by 3 percent.
- Something must tell the size: a screw, a step, a handle a hand would fit.

## Numbers

- **Triangles belong where the camera comes near.** Ask how large a thing ever gets on the screen, on its whole way, also at the edge of the picture and in mirrors: that size decides, not how important it is.
- Thing in the hand 3,000 to 15,000 triangles; hero of a scene 20,000 to 50,000; far away 500. Round things: 24 sides far, 48 near, 96 only for a close-up.
- Build in metres, standing on y = 0, front to +z (ships and planes: bow to +x).
- Join at the end: `still(group, { keep: [what moves] })`. The lantern: 13 parts, 4 draw calls.

## The usual faults, and what the sheet shows

| You see | It is |
|---|---|
| pink in "faces" | triangles turned the wrong way: swap two corners, or the points of the outline run downwards |
| dark or shining stripes on a flat face | normals blended over a corner: give the corner its own points (`toNonIndexed` + `computeVertexNormals`, or `toCreasedNormals`) |
| flicker | two faces in the same place: move one by 1 mm |
| "NaN" | square root or power of something negative, a line of length zero |
| a hole at the pole of a turned shape | the outline must begin or end at radius 0 |
| it looks like plastic | one roughness everywhere, no slope on edges, light from all sides |

An example to read: [`examples/models/lantern.js`](../../examples/models/lantern.js).
