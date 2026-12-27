// Rooms nobody can see are not drawn: from the room of the camera it looks through every open door, and through the doors behind it.
//   const sight = createSight({
//     rooms: [{ area: [0, 0, 9, 7], object: classFurniture }, { area: [0, 7, 30, 10], object: corridorThings }],
//     doors: [{ rooms: [0, 1], from: [5.4, 7], to: [6.4, 7] }],
//   });
//   sight.update(camera);      once a picture, before it is drawn;  sight.seen: a Set with the numbers of the rooms in sight
// area     [x0, z0, x1, z1] in metres, seen from above;  object: what stands in the room, it gets visible = false when out of sight
// doors    also windows and holes between two rooms: their two ends;  open: false shuts one, change it at any time
// Give it furniture and people, not walls and roofs: a wall that is not drawn throws no shadow, and the sun would shine through.
// For one storey. Whoever stands outside all rooms sees everything. three.js itself leaves out what lies beside the picture
const { atan2, hypot, max, min, abs, round, PI } = Math,
  wrap = (a) => a - 2 * PI * round(a / (2 * PI));

const inside = ([x0, z0, x1, z1], x, z) => x >= x0 && x <= x1 && z >= z0 && z <= z1;
function away([ax, az], [bx, bz], x, z) {
  const dx = bx - ax,
    dz = bz - az,
    k = max(0, min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
  return hypot(ax + dx * k - x, az + dz * k - z);
}

// the numbers of all rooms in sight from this point, whichever way one looks
export function seenFrom(rooms, doors, x, z) {
  const seen = new Set(rooms.flatMap((r, i) => (inside(r.area, x, z) ? [i] : [])));
  if (!seen.size) return new Set(rooms.keys());
  // view: the middle and half the width of what can be seen through the doors so far; null is all round
  const look = (room, view, way) => {
    for (const d of doors) {
      if (d.open === false || !d.rooms.includes(room)) continue;
      const next = d.rooms[0] === room ? d.rooms[1] : d.rooms[0];
      if (way.includes(next)) continue;
      let through = view;
      // in the door itself nothing is narrowed
      if (away(d.from, d.to, x, z) > 0.4) {
        const a = atan2(d.from[1] - z, d.from[0] - x),
          wide = wrap(atan2(d.to[1] - z, d.to[0] - x) - a),
          middle = a + wide / 2,
          half = abs(wide) / 2;
        through = { middle, half };
        if (view) {
          const off = wrap(middle - view.middle),
            low = max(-view.half, off - half),
            high = min(view.half, off + half);
          if (high <= low) continue;
          through = { middle: view.middle + (low + high) / 2, half: (high - low) / 2 };
        }
      }
      seen.add(next);
      look(next, through, [...way, next]);
    }
  };
  for (const room of [...seen]) look(room, null, [room]);
  return seen;
}

export function createSight({ rooms, doors }) {
  for (const d of doors)
    if (d.rooms.some((r) => !rooms[r]))
      throw new Error(`sight: a door joins ${d.rooms}, there are ${rooms.length} rooms`);
  const sight = {
    seen: new Set(rooms.keys()),
    update(camera) {
      camera.updateMatrixWorld();
      const e = camera.matrixWorld.elements;
      sight.seen = seenFrom(rooms, doors, e[12], e[14]);
      rooms.forEach((r, i) => r.object && (r.object.visible = sight.seen.has(i)));
    },
  };
  return sight;
}
