// A 3D scene behind an ordinary web page: scrolling moves the camera from one still picture to the next.
// The page scrolls as every page does; nothing is taken over. Text stays HTML, so it can be read, searched, copied and translated.
//   <section data-shot="hero"> ... </section>   one section for each picture
//   const stage = createStage({ canvas, shots: { hero: { eye: [0, 1.4, 4], look: [0, 1, 0], lens: 30, side: 'left' } }, update(dt, now) {}
//       , draw() {} });
//   await stage.start(scene);      makes the renderer itself; your own: stage.use(renderer) before. Later stage.renderer, stage.camera
// calm   stage.calm is true for people who asked for less motion: the camera then cuts instead of flying. Keep your own movement small there
// shot   eye, look: metres. lens: angle of view, 20 long to 60 wide. side: where the text stands; the subject moves to the other side. via:
//     points the camera passes on its way here
//        tall: { eye, look, lens, via } other values for phones and other tall screens. A wide thing needs them
//        anything else that is a number, a list of numbers or a '#colour' is blended too and handed to update(): now.turn, now.back ...
//            Missing in a shot: it keeps the value of the shot before
//        ground and ink, both '#colours': ground is blended, ink is not: halfway between dark on light and light on dark nobody could read.
//            The one that reads better on the present ground is taken, and made stronger if it must (4.5 to 1)
// only   stage.only(object, 'gallery', 'contact'): the object is drawn only near these pictures, so it never stands in the background of another one
// rest   0 to 0.45: the part of the way at each end where the camera stands still, so that people can read
import * as THREE from 'three';
import { warm } from './warm.js';

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)),
  smoother = (t) => t * t * t * (t * (t * 6 - 15) + 10),
  own = new Set(['eye', 'look', 'lens', 'side', 'via', 'tall']);
const read = (v) => (typeof v === 'string' && v[0] === '#' ? new THREE.Color(v) : Array.isArray(v) ? [...v] : v),
  mix = (a, b, t) =>
    a?.isColor
      ? a.clone().lerp(b, t)
      : Array.isArray(a)
        ? a.map((x, i) => x + (b[i] - x) * t)
        : typeof a === 'number'
          ? a + (b - a) * t
          : t < 0.5
            ? a
            : b;

const bright = (c) => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b,
  apart = (a, b) => (Math.max(bright(a), bright(b)) + 0.05) / (Math.min(bright(a), bright(b)) + 0.05);
// the ink (THREE.Color, one of `inks`) that can be read on this ground
export function inkOn(ground, inks, need = 4.5) {
  const best = inks.reduce((a, b) => (apart(b, ground) > apart(a, ground) ? b : a)).clone(),
    end = new THREE.Color(bright(ground) > 0.179 ? 0 : 0xffffff);
  for (let i = 0; i < 10 && apart(best, ground) < need; i++) best.lerp(end, 0.25 + i * 0.08);
  return best;
}

// how far down the story a page is: 2.3 is a bit after the third picture. centres: where the middle of each section lies
export function place(centres, middle, rest = 0.24) {
  if (middle <= centres[0]) return 0;
  const last = centres.length - 1;
  if (middle >= centres[last]) return last;
  let i = 0;
  while (middle > centres[i + 1]) i++;
  return i + smoother(clamp(((middle - centres[i]) / (centres[i + 1] - centres[i]) - rest) / (1 - 2 * rest)));
}

export function createStage({
  canvas,
  shots,
  update = () => {},
  draw = null,
  renderer: given = null,
  rest = 0.24,
  calm = 7,
  lean = 0.05,
  most = 2,
  root = document.documentElement,
} = {}) {
  const parts = [...document.querySelectorAll('[data-shot]')],
    names = parts.map((p) => p.dataset.shot);
  if (!parts.length) throw new Error('stage: the page has no section with data-shot');
  for (const n of names)
    if (!shots[n]) throw new Error(`stage: data-shot="${n}" has no shot; there are ${Object.keys(shots).join(', ')}`);
  const list = names.map((n) => ({ lens: 32, side: 'middle', ...shots[n] })),
    extra = [...new Set(list.flatMap(Object.keys))].filter((k) => !own.has(k));
  // a number that is missing in a shot stays as it was in the one before; before its first shot it already has the first value
  for (const k of extra) {
    let last = list.find((s) => k in s)[k];
    for (const s of list) {
      if (k in s) last = s[k];
      else s[k] = last;
    }
  }
  const V = (a) => new THREE.Vector3(...a),
    way = (of) =>
      of.slice(1).map((s, i) => {
        const p = [V(of[i].eye), ...(s.via ?? []).map(V), V(s.eye)];
        return p.length > 2 ? new THREE.CatmullRomCurve3(p, false, 'centripetal') : new THREE.LineCurve3(...p);
      }),
    wideList = list,
    wideWays = way(list),
    tallList = list.map((s) => ({ ...s, ...s.tall })),
    tallWays = way(tallList);
  const values = list.map((s) => Object.fromEntries(extra.map((k) => [k, read(s[k])])));

  let renderer = given;
  const camera = new THREE.PerspectiveCamera(32, 1, 0.05, 400),
    still = matchMedia('(prefers-reduced-motion: reduce)'),
    pointer = { x: 0, y: 0, sx: 0, sy: 0 };
  let at = 0,
    target = 0,
    last = 0,
    running = false,
    ratio = 1,
    centres = [],
    width = 1,
    height = 1,
    frozen = null,
    scene = null,
    here = -1,
    slow = [],
    raised = false,
    speed = 0,
    seconds = 0;
  const look = new THREE.Vector3(),
    eye = new THREE.Vector3(),
    side = new THREE.Vector3(),
    up = new THREE.Vector3(),
    pins = [...document.querySelectorAll('[data-pin]')].map((el) => ({
      el,
      at: V(el.dataset.pin.split(',').map(Number)),
      shot: el.closest('[data-shot]')?.dataset.shot,
    })),
    spot = new THREE.Vector3();

  function measure() {
    width = root.clientWidth;
    height = innerHeight;
    centres = parts.map((p) => {
      const b = p.getBoundingClientRect();
      return b.top + scrollY + b.height / 2;
    });
    // the first and the last picture belong to the top and the bottom of the page, whatever stands below them
    centres[0] = Math.min(centres[0], height / 2);
    const end = root.scrollHeight - height / 2;
    if (centres.at(-1) > end) centres[centres.length - 1] = end;
    if (!renderer) return;
    renderer.setPixelRatio(ratio);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    stage.onsize?.(width, height, ratio);
  }
  function aim(f, dt) {
    const phone = camera.aspect < 0.9,
      list = phone ? tallList : wideList,
      ways = phone ? tallWays : wideWays;
    const i = Math.min(list.length - 2, Math.floor(f)),
      one = list.length < 2,
      t = one ? 0 : clamp(f - i),
      a = list[one ? 0 : i],
      b = list[one ? 0 : i + 1],
      tall = clamp((1.25 - camera.aspect) / 0.6);
    if (one) eye.set(...a.eye);
    else ways[i].getPoint(t, eye);
    look.set(...a.look).lerp(side.set(...b.look), t);
    // a narrow phone sees as much of the subject as a wide screen: the lens opens until it does
    const lens = THREE.MathUtils.degToRad(a.lens + (b.lens - a.lens) * t),
      need = Math.atan((Math.tan(lens / 2) * 0.86) / Math.min(camera.aspect, 0.86)) * 2;
    camera.fov = THREE.MathUtils.radToDeg(need);
    const k = 1 - Math.exp(-dt * 3);
    pointer.sx += (pointer.x - pointer.sx) * k;
    pointer.sy += (pointer.y - pointer.sy) * k;
    camera.position.copy(eye);
    camera.up.set(0, 1, 0);
    camera.lookAt(look);
    const far = eye.distanceTo(look) * (still.matches ? 0 : lean);
    side.setFromMatrixColumn(camera.matrix, 0);
    up.setFromMatrixColumn(camera.matrix, 1);
    camera.position.addScaledVector(side, pointer.sx * far).addScaledVector(up, -pointer.sy * far * 0.6);
    camera.lookAt(look);
    // room for the text: beside the subject on a wide screen, below it on a tall one
    const s = (x) => ({ left: -1, right: 1, middle: 0 })[x] ?? 0,
      shift = s(a.side) + (s(b.side) - s(a.side)) * t;
    camera.setViewOffset(width, height, shift * width * 0.17 * (1 - tall), height * 0.15 * tall, width, height);
    const now = { at: f, speed, shot: names[Math.round(f)] };
    for (const k2 of extra) now[k2] = mix(values[one ? 0 : i][k2], values[one ? 0 : i + 1][k2], t);
    if (now.ink?.isColor && now.ground?.isColor)
      now.ink = inkOn(now.ground, [values[one ? 0 : i].ink, values[one ? 0 : i + 1].ink]);
    return now;
  }
  function pinned() {
    for (const p of pins) {
      spot.copy(p.at).project(camera);
      const seen =
        spot.z < 1 &&
        Math.abs(spot.x) < 1 &&
        Math.abs(spot.y) < 1 &&
        (!p.shot || Math.abs(at - names.indexOf(p.shot)) < 0.12);
      p.el.style.transform = `translate3d(${((spot.x * 0.5 + 0.5) * width).toFixed(1)}px,${((0.5 - spot.y * 0.5) * height).toFixed(1)}px,0)`;
      p.el.classList.toggle('seen', seen);
    }
  }
  const guests = [];
  function only(thing, ...where) {
    const at = where.map((n) => names.indexOf(n));
    if (at.includes(-1)) throw new Error(`stage: only() knows ${names.join(', ')}, not ${where.join(', ')}`);
    guests.push({ thing, at });
    return thing;
  }
  function picture(dt) {
    const now = aim(at, dt);
    for (const o of guests) o.thing.visible = o.at.some((n) => Math.abs(at - n) < 0.97);
    update(dt, now, camera);
    if (draw) draw(camera, dt);
    else renderer.render(scene, camera);
    pinned();
    const n = Math.round(at);
    if (n !== here && Math.abs(at - n) < 0.45) {
      here = n;
      parts.forEach((p, i) => p.classList.toggle('here', i === n));
      root.dataset.at = names[n];
    }
  }
  // a slow computer gets fewer pixels instead of fewer pictures
  function govern(ms) {
    slow.push(ms);
    if (slow.length < 45) return;
    const middle = slow.sort((a, b) => a - b)[22];
    slow = [];
    const next =
      middle > 24
        ? Math.max(0.6, ratio * 0.8)
        : middle < 17.6 && !raised && ratio < Math.min(devicePixelRatio, most)
          ? Math.min(devicePixelRatio, most, ratio * 1.2)
          : ratio;
    if (middle > 24) raised = true;
    if (Math.abs(next - ratio) > 0.02) {
      ratio = next;
      measure();
    }
  }
  function frame(ms) {
    if (!running) return;
    requestAnimationFrame(frame);
    const real = ms - last;
    last = ms;
    const dt = clamp(real / 1000, 0, 0.05);
    seconds += dt;
    if (real < 200) govern(real);
    target = frozen ?? place(centres, scrollY + height / 2, rest);
    const before = at;
    at = still.matches ? Math.round(target) : at + (target - at) * (1 - Math.exp(-dt * calm));
    if (Math.abs(target - at) < 1e-4) at = target;
    speed += ((dt ? (at - before) / dt : 0) - speed) * (1 - Math.exp(-dt * 8));
    picture(dt);
  }
  // a link in the menu cuts to its picture behind a short veil. Flying past everything in between looks cheap and makes people dizzy
  const veil = document.createElement('div');
  veil.className = 'veil';
  veil.style.cssText =
    'position:fixed;inset:0;z-index:50;pointer-events:none;opacity:0;transition:opacity .28s;background:var(--veil,#111)';
  function jump(event) {
    const link = event.target.closest?.('a[href^="#"]'),
      goal = link && link.hash.length > 1 && document.getElementById(link.hash.slice(1));
    if (!goal || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    veil.style.opacity = 1;
    setTimeout(
      () => {
        goal.scrollIntoView({ behavior: 'instant', block: 'start' });
        history.replaceState(null, '', link.hash);
        at = place(centres, scrollY + height / 2, rest);
        if (renderer) picture(0);
        goal.setAttribute('tabindex', '-1');
        goal.focus({ preventScroll: true });
        veil.style.opacity = 0;
      },
      still.matches ? 0 : 290,
    );
  }

  const stage = {
    only,
    camera,
    shots: list,
    use(r) {
      renderer = r;
      return stage;
    },
    get calm() {
      return still.matches;
    },
    get at() {
      return at;
    },
    get ratio() {
      return ratio;
    },
    get renderer() {
      return renderer;
    },
    onsize: null,
    // opens the curtain when the first picture is ready. Until then, and if there is no 3D at all, the page shows its poster
    async start(what) {
      scene = what;
      try {
        renderer ??= new THREE.WebGLRenderer({
          canvas,
          antialias: true,
          alpha: true,
          powerPreference: 'high-performance',
        });
      } catch {
        root.classList.add('flat');
        measure();
        return false;
      }
      document.body.append(veil);
      document.addEventListener('click', jump);
      ratio = Math.min(devicePixelRatio, most, innerWidth < 700 ? 1.5 : most);
      measure();
      at = target = place(centres, scrollY + height / 2, rest);
      aim(at, 0);
      if (scene) await warm(renderer, scene, camera, draw ? () => draw(camera, 0) : undefined);
      addEventListener('resize', measure);
      new ResizeObserver(measure).observe(document.body);
      addEventListener('pointermove', (e) => {
        if (e.pointerType === 'mouse') {
          pointer.x = (e.clientX / width) * 2 - 1;
          pointer.y = (e.clientY / height) * 2 - 1;
        }
      });
      let lost = false;
      canvas.addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
        lost = true;
        stage.stop();
        root.classList.add('flat');
      });
      document.addEventListener('visibilitychange', () => (document.hidden || lost ? stage.stop() : stage.go()));
      picture(0);
      root.classList.add('live');
      stage.go();
      return true;
    },
    go() {
      if (!running) {
        running = true;
        last = performance.now();
        requestAnimationFrame(frame);
      }
    },
    stop() {
      running = false;
    },
    // one picture, for tests and posters: still('close') or still(1.5)
    still(f, settle = 0) {
      stage.stop();
      frozen = typeof f === 'string' ? names.indexOf(f) : f;
      if (!(frozen >= 0)) throw new Error(`stage: no picture called ${f}; there are ${names.join(', ')}`);
      at = frozen;
      for (let i = 0; i < settle * 60; i++) update(1 / 60, aim(at, 1 / 60), camera);
      picture(0);
    },
  };
  return stage;
}
