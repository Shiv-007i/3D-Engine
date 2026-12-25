// Motion graphics: moments, shots and easing. Every moment can be asked for on its own, so the same scene can be played, scrubbed by scrolling, and filmed (node cli.mjs film).
//   const tl = createTimeline([{ at: 0, for: 1.2, ease: 'enter', do: (k) => { title.position.y = mix(-1, 0, k); } }, ...]);  tl.play();
//       tl.seek(3.2);
//   const eyeX = track([[0, 5], [2, 1, 'glide'], [4, 0, 'settle']]);  eyeX(1.3)              a value along keys: number, list or '#colour'
//   const film = createFilm({ camera, shots: [{ for: 3, eye: [[0, 1, 6], [0, 1, 4]], look: [0, 1, 0], lens: 28 }, ...], update(t, shot, k)
//       {}, draw() {} });
//       cuts, no blending: eye, look and lens move inside a shot from the first to the second value
//   film.play(); film.seek(t);  createFilm sets window.film, and the film command finds it there
// ease   enter (arrives, slow end), leave (goes away), glide (a camera, slow at both ends), settle (a little too far, then back), wind
//     (first a little back), pulse (up and down), even
// cue     cue(i, n, k, overlap = 0.6): the share of thing i of n when the group is at k; they follow each other instead of moving at once
import * as THREE from 'three';

const { min, max, sin, cos, exp, PI, floor } = Math,
  clamp = (x, a = 0, b = 1) => min(b, max(a, x));
export const mix = (a, b, k) =>
  Array.isArray(a) ? a.map((x, i) => x + (b[i] - x) * k) : a?.isColor ? a.clone().lerp(b, k) : a + (b - a) * k;
export const EASE = {
  even: (k) => k,
  enter: (k) => 1 - (1 - k) ** 4,
  leave: (k) => k ** 3,
  glide: (k) => k * k * k * (k * (k * 6 - 15) + 10),
  settle: (k) => (k >= 1 ? 1 : 1 - exp(-6.5 * k) * cos(k * 9)),
  wind: (k) => (k < 0.22 ? -0.09 * sin(((k / 0.22) * PI) / 2) : -0.09 + 1.09 * (1 - (1 - (k - 0.22) / 0.78) ** 3)),
  pulse: (k) => sin(k * PI),
};
const easeOf = (e) =>
  typeof e === 'function'
    ? e
    : (EASE[e ?? 'glide'] ??
      (() => {
        throw new Error(`timeline: ease is ${Object.keys(EASE).join(', ')}, not ${e}`);
      })());
export const cue = (i, n, k, overlap = 0.6) => {
  const own = 1 / (1 + (n - 1) * (1 - overlap));
  return clamp((k - i * own * (1 - overlap)) / own);
};
export function track(keys) {
  const list = keys.map(([t, v, ease]) => [t, typeof v === 'string' ? new THREE.Color(v) : v, easeOf(ease)]);
  return (t) => {
    if (t <= list[0][0]) return list[0][1];
    let i = 0;
    while (i < list.length - 1 && t >= list[i + 1][0]) i++;
    if (i === list.length - 1) return list[i][1];
    const [a, v] = list[i],
      [b, w, ease] = list[i + 1];
    return mix(v, w, ease((t - a) / (b - a)));
  };
}
// plays anything that has seek and length
function player(self, { loop = false, onEnd = null } = {}) {
  let id = 0,
    last = 0,
    now = 0;
  const tick = (t) => {
    now += min(0.1, (t - last) / 1000);
    last = t;
    if (now >= self.length) {
      if (loop) now %= self.length;
      else {
        self.seek(self.length);
        id = 0;
        onEnd?.();
        return;
      }
    }
    self.seek(now);
    id = requestAnimationFrame(tick);
  };
  self.play = (from = 0) => {
    now = from;
    last = performance.now();
    cancelAnimationFrame(id);
    id = requestAnimationFrame(tick);
    return self;
  };
  self.stop = () => {
    cancelAnimationFrame(id);
    id = 0;
  };
  return self;
}
export function createTimeline(moments, options = {}) {
  const list = moments.map((m) => ({ for: 0.6, ...m, ease: easeOf(m.ease ?? 'enter') })).sort((a, b) => a.at - b.at);
  // every moment is worked out from nothing, so jumping, scrubbing back and playing always give the same: first what has not begun, last
  //     one first, then what has begun, in its order
  return player(
    {
      length: options.length ?? max(...list.map((m) => m.at + m.for)),
      seek(t) {
        for (let i = list.length - 1; i >= 0; i--) if (list[i].at > t) list[i].do(list[i].ease(0), 0);
        for (const m of list) if (m.at <= t) m.do(m.ease(clamp((t - m.at) / (m.for || 1e-6))), t - m.at);
      },
    },
    options,
  );
}
export function createFilm({ camera, shots, update = () => {}, draw = () => {}, sway = 0.004, ...options }) {
  const V = (a) => new THREE.Vector3(...a),
    two = (v) => (Array.isArray(v[0]) ? v : [v, v]),
    list = [];
  let start = 0;
  for (const s of shots) {
    if (!(s.for > 0)) throw new Error('film: every shot needs for: seconds');
    const eye = two(s.eye),
      look = two(s.look ?? [0, 0, 0]);
    list.push({
      ...s,
      start,
      path:
        eye.length > 2
          ? new THREE.CatmullRomCurve3(eye.map(V), false, 'centripetal')
          : new THREE.LineCurve3(...eye.map(V)),
      aim: look.length > 2 ? new THREE.CatmullRomCurve3(look.map(V)) : new THREE.LineCurve3(...look.map(V)),
      lens: [s.lens ?? 32].flat(),
      ease: easeOf(s.ease ?? 'glide'),
    });
    start += s.for;
  }
  const p = V([0, 0, 0]),
    a = V([0, 0, 0]),
    film = player(
      {
        length: start,
        shots: list,
        at(t) {
          let i = list.length - 1;
          while (i > 0 && t < list[i].start) i--;
          return i;
        },
        seek(t) {
          const i = film.at(t),
            s = list[i],
            raw = clamp((t - s.start) / s.for),
            k = s.ease(raw);
          s.path.getPoint(k, p);
          s.aim.getPoint(k, a);
          const far = p.distanceTo(a) * sway * (s.sway ?? 1); // a hand holds the camera: two slow swings that never meet
          p.x += far * (sin(t * 0.9) + 0.5 * sin(t * 2.17 + 1));
          p.y += far * 0.7 * (sin(t * 1.13 + 2) + 0.4 * sin(t * 2.71));
          camera.position.copy(p);
          camera.up.set(sin(((s.roll ?? 0) * PI) / 180), cos(((s.roll ?? 0) * PI) / 180), 0);
          camera.lookAt(a);
          camera.fov = mix(s.lens[0], s.lens.at(-1), k);
          camera.updateProjectionMatrix();
          update(t, i, raw, s);
          return draw(t);
        },
      },
      options,
    );
  if (typeof window !== 'undefined') window.film = film;
  return film;
}
// the time on a clock face at which a shot begins, for sound and titles
export const clock = (t) => `${floor(t / 60)}:${String(floor(t % 60)).padStart(2, '0')}`;
