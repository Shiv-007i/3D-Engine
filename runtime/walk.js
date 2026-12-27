// Walking through a place with one's own eyes: keys, mouse, two thumbs on a phone, and nothing one can walk through or get stuck in.
//   const walk = createWalk(camera, renderer.domElement, { solid: [[2, -3, 4, -2]], at: [8, -6], look: [2, -1] });
//   every picture:  walk.update(dt);      W A S D or arrows, shift to hurry, a click catches the mouse, Esc lets it go
// solid    what stands in the way, seen from above: [x0, z0, x1, z1] in metres; the list may change at any time
// at, look     where one begins, and the place one looks at: [x, z]. Whoever begins inside something is put beside it
// eye      height of the eyes (1.56);  wide: half the width of a person (0.13; doors want 0.3);  speed, hurry: metres a second (1.45, 2.7)
// floor    (x, z) => height, for steps and platforms;  step: (strength 0 to 1) => a sound, for each foot
// walk     x, z, yaw, pitch;  on: false stops it, for a menu;  dispose()
// move() and settle() are the same without any page: for people who are not the player, and for tests
const { sin, cos, min, max, hypot, exp, floor: whole, atan2, PI } = Math;

const fits = (solid, wide, x, z) =>
  solid.every(([a, b, c, d]) => hypot(max(a, min(c, x)) - x, max(b, min(d, z)) - z) > wide);

// the nearest free place, or null if there is none within twelve metres
export function settle(solid, wide, x, z) {
  for (let r = 0; r < 12; r += 0.05)
    for (let k = 0, n = max(1, whole(r * 40)); k < n; k++) {
      const a = (k / n) * 2 * PI,
        p = [x + cos(a) * r, z + sin(a) * r];
      if (fits(solid, wide, ...p)) return p;
    }
  return null;
}
// me: { x, z, yaw, vx, vz }; forward and side: -1 to 1
export function move(me, forward, side, dt, { solid = [], wide = 0.13, speed = 1.45 } = {}) {
  const l = max(1, hypot(forward, side)),
    k = 1 - exp(-dt * 9),
    s = sin(me.yaw),
    c = cos(me.yaw);
  me.vx += (((c * side - s * forward) / l) * speed - me.vx) * k;
  me.vz += (((-s * side - c * forward) / l) * speed - me.vz) * k;
  // in short steps, or somebody fast would pass through a thin wall on a slow computer
  const n = max(1, Math.ceil((hypot(me.vx, me.vz) * dt) / wide));
  for (let i = 0; i < n; i++) {
    const x = me.x + (me.vx * dt) / n,
      z = me.z + (me.vz * dt) / n;
    if (fits(solid, wide, x, me.z)) me.x = x;
    else me.vx = 0;
    if (fits(solid, wide, me.x, z)) me.z = z;
    else me.vz = 0;
  }
  return me;
}

export function createWalk(
  camera,
  canvas,
  {
    solid = [],
    at = [0, 0],
    look = null,
    eye = 1.56,
    wide = 0.13,
    speed = 1.45,
    hurry = 2.7,
    floor = () => 0,
    step = null,
  } = {},
) {
  const begin = settle(solid, wide, ...at);
  if (!begin) throw new Error('walk: no free place near the beginning');
  const keys = new Set(),
    fingers = new Map(),
    walk = {
      solid,
      on: true,
      x: begin[0],
      z: begin[1],
      yaw: look ? atan2(begin[0] - look[0], begin[1] - look[1]) : 0,
      pitch: -0.06,
      vx: 0,
      vz: 0,
      // half steps gone so far, and how high the floor is
      gone: 0,
      ground: floor(...begin),
    },
    turn = (dx, dy, k) => {
      walk.yaw -= dx * k;
      walk.pitch = max(-1.35, min(1.35, walk.pitch - dy * k));
    },
    held = (...list) => list.some((c) => keys.has(c));
  const does = {
    keydown(e) {
      if (!walk.on) return;
      keys.add(e.code);
      if (/Arrow|Space/.test(e.code)) e.preventDefault();
    },
    keyup: (e) => keys.delete(e.code),
    blur: () => keys.clear(),
    pointermove(e) {
      if (!walk.on) return;
      if (document.pointerLockElement === canvas) return turn(e.movementX, e.movementY, 0.0021);
      const f = fingers.get(e.pointerId);
      if (!f) return;
      if (!f.walks) turn(e.clientX - f.x, e.clientY - f.y, 0.0045);
      f.x = e.clientX;
      f.y = e.clientY;
    },
    pointerup: (e) => fingers.delete(e.pointerId),
    pointercancel: (e) => fingers.delete(e.pointerId),
  };
  function press(e) {
    if (!walk.on) return;
    if (e.pointerType === 'mouse') canvas.requestPointerLock?.()?.catch?.(() => {});
    fingers.set(e.pointerId, {
      x: e.clientX,
      y: e.clientY,
      x0: e.clientX,
      y0: e.clientY,
      walks: e.pointerType !== 'mouse' && e.clientX < innerWidth / 2,
    });
  }
  for (const [name, f] of Object.entries(does)) addEventListener(name, f);
  canvas.addEventListener('pointerdown', press);
  canvas.style.touchAction = 'none';

  walk.update = (dt) => {
    let forward = held('KeyW', 'ArrowUp') - held('KeyS', 'ArrowDown'),
      side = held('KeyD', 'ArrowRight') - held('KeyA', 'ArrowLeft');
    for (const f of fingers.values())
      if (f.walks) {
        forward = max(-1, min(1, (f.y0 - f.y) / 60));
        side = max(-1, min(1, (f.x - f.x0) / 60));
      }
    if (!walk.on) forward = side = 0;
    move(walk, forward, side, dt, { solid: walk.solid, wide, speed: held('ShiftLeft', 'ShiftRight') ? hurry : speed });
    const v = hypot(walk.vx, walk.vz),
      before = whole(walk.gone);
    walk.gone += v * dt * 1.35;
    if (step && v > 0.4 && whole(walk.gone) !== before) step(min(1, 0.16 + v * 0.07));
    walk.ground += (floor(walk.x, walk.z) - walk.ground) * (1 - exp(-dt * 9));
    camera.position.set(walk.x, eye + walk.ground + sin(walk.gone * PI * 2) * 0.011 * min(1, v), walk.z);
    camera.rotation.set(walk.pitch, walk.yaw, 0, 'YXZ');
  };
  walk.dispose = () => {
    for (const [name, f] of Object.entries(does)) removeEventListener(name, f);
    canvas.removeEventListener('pointerdown', press);
  };
  walk.update(0);
  return walk;
}
