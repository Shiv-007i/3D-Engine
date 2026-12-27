# A real place as a game

A floor of a school, an office, a flat. **Do not play inside the scan. Measure from it and build the place clean.**

A scan is one lumpy skin: no separate doors, holes behind every table, millions of triangles, and a bullet or a foot catches on every bump. A floor plan gives straight walls and exact collision, and weighs almost nothing.

## The way

1. **Ask first.** Get written permission for the building. Leave out people, names, notice boards, cameras, locks and alarm systems. A shooter in a real school frightens people who do not know it is a game: take paint, foam or light instead of real guns, change the name, and show it to the school before you publish it.
2. **Measure.** The floor plan of the building is best; else a tape measure and photos of every wall. Draw it in [OpenPlan3D](https://app.openplan3d.com/), free and without an account; with an iPhone Pro it can also start from a scan. [MapAnything](https://github.com/facebookresearch/map-anything) turns photos into a rough model in metres to check against; read its warning in `agent-3d tools`.
   To walk in it: [`walk.js`](../runtime/walk.js). Aisles need twice `wide` and a little more, or nobody gets through: our first classroom put its visitor into a chair, and only a robot noticed.
3. **One room and one corridor in grey,** from `createRooms` ([`rooms.js`](../runtime/rooms.js)): walls as `from`, `to`, `open`, in metres. Walk and shoot in it. Widen corridors that are no fun; nobody counts.
4. **Collision from the same list of walls.** `createRooms` gives pictures, not collision boxes: make one box for each piece of wall between two openings and hand them to `createPhysics` and `createPaths` ([Making games](making-games.md#which-tool-for-what)).
5. **Furnish.** `agent-3d haven find school`, then `haven model SchoolDesk_01`. Many copies of one thing: `InstancedMesh`.
6. **More than one room:** give each room's furniture to `createSight` ([`sight.js`](../runtime/sight.js)). Ten classrooms with 120 desks, seen from inside one of them, Intel UHD, 1600 x 900: 10.8 ms a picture before, 4.2 after. From the corridor, with all doors open, it saves nothing: shut some doors.
7. **What makes people say "that is our corridor":** its own colours, floor, door signs and light. Photograph a wall straight on for a texture. Everything else may be ready-made.
8. **Light:** [light from a real place](look/light.md#light-from-a-real-place), one sun through the windows, then baked light.

## Only to look at, not to play

A website that shows the true place, photographed: a splat with [Spark](https://github.com/sparkjsdev/spark). It looks real and cannot be changed, lit or walked against.
