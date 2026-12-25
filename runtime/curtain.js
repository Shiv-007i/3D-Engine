// The loading page as the first scene: it draws while the work is built, tells the truth about the progress, and opens into the first picture.
//   import { createCurtain } from './engine/curtain.js';
//   const curtain = createCurtain({ scene: 'horizon', title: 'Last Light', colours: { ground: '#06141f', line: '#ffb04a' } });
//       at once, before anything heavy
//   const sea = await curtain.step(4, () => createOcean({}));  const ship = await curtain.step(2, () => makeShip());
//       number: how heavy this step is; between steps the picture goes on
//   await curtain.step(3, () => warm(renderer, scene, camera));
//   await curtain.open({ during(k) { camera.position.z = 20 - 8 * k; } });      k 0 to 1 while it opens; sets window.ready
// scene   horizon (a line that becomes the edge of the sea and opens up and down), crack (a crack runs from a blow, fills with gold, the
//     halves part), iris (a ring closes, then widens as an eye), sheet (paper is folded away), or your own function (c, w, h, p, t, out)
//         p progress 0 to 1, t seconds, out 0 to 1 while it leaves; c is a 2D canvas, already cleared. When out is 1 nothing may be left
// least, most: seconds it is seen at least and waits at most for its own drawing. Put background: <ground> into the CSS of the page too,
//     then there is no flash before the script
const { sin, cos, PI, min, max, exp, hypot } = Math,
  clamp = (x) => min(1, max(0, x)),
  glide = (k) => k * k * k * (k * (k * 6 - 15) + 10),
  enter = (k) => 1 - (1 - k) ** 4,
  dice = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;

// a crack that branches, always the same one
const crack = (() => {
  const r = dice(77),
    list = [];
  const go = (x, y, a, long, from, deep) => {
    const p = [[x, y]];
    let k = from;
    for (let i = 0; i < long; i++) {
      a += (r() - 0.5) * 0.95;
      const s = 0.028 + r() * 0.03;
      x += cos(a) * s;
      y += sin(a) * s;
      p.push([x, y]);
      if (deep < 2 && r() < 0.24)
        go(x, y, a + (r() < 0.5 ? -1 : 1) * (0.6 + r() * 0.6), (long * 0.42) | 0, k + (i / long) * 0.6, deep + 1);
    }
    list.push({ p, from, deep });
  };
  go(0, 0, -0.35, 30, 0, 0);
  go(0, 0, PI - 0.3, 30, 0, 0);
  return list;
})();
const SCENES = {
  horizon(c, w, h, p, t, out, k) {
    const y = h * 0.56,
      open = glide(out) * h * 0.62,
      half = w * 0.5 * enter(p) * (0.2 + 0.8 * p) + 2;
    c.fillStyle = k.ground;
    c.fillRect(0, 0, w, y - open);
    c.fillRect(0, y + open, w, h);
    c.strokeStyle = k.line;
    c.globalAlpha = 1 - out;
    for (const s of out > 0 ? [-1, 1] : [0]) {
      c.lineWidth = 1.5;
      c.beginPath();
      for (let i = 0; i <= 160; i++) {
        const u = i / 80 - 1,
          x = w / 2 + u * half,
          calm = (1 - u * u) * (1 - p * 0.75) * h * 0.014;
        c.lineTo(x, y + s * open + calm * (sin(u * 9 + t * 2.1) + 0.6 * sin(u * 17 - t * 1.4)));
      }
      c.stroke();
    }
    const g = c.createRadialGradient(w / 2, y, 0, w / 2, y, w * 0.3 * p + 1);
    g.addColorStop(0, k.line);
    g.addColorStop(1, 'transparent');
    c.globalAlpha = (1 - out) * 0.16 * p;
    c.fillStyle = g;
    c.save();
    c.beginPath();
    c.rect(0, 0, w, y - open);
    c.clip();
    c.fillRect(0, 0, w, h);
    c.restore();
    c.globalAlpha = 1;
  },
  crack(c, w, h, p, t, out, k) {
    const s = max(w, h) * 0.62,
      go = glide(out),
      line = crack.filter((l) => l.deep === 0),
      edge = [...[...line[1].p].reverse(), ...line[0].p.slice(1)].map(([x, y]) => [
        w / 2 + x * s * 1.15,
        h / 2 + y * s * 0.7,
      ]);
    const reach = [[-9, edge[0][1]], ...edge, [w + 9, edge.at(-1)[1]]];
    for (const way of [-1, 1]) {
      c.save();
      c.translate(0, way * go * h * 0.75);
      c.rotate(way * go * 0.03);
      c.fillStyle = k.ground;
      c.beginPath();
      reach.forEach(([x, y]) => c.lineTo(x, y));
      c.lineTo(w * 1.2, way < 0 ? -h : h * 2);
      c.lineTo(-w * 0.2, way < 0 ? -h : h * 2);
      c.fill();
      if (out > 0) {
        c.strokeStyle = k.line;
        c.lineWidth = 3;
        c.beginPath();
        reach.forEach(([x, y]) => c.lineTo(x, y));
        c.stroke();
      }
      c.restore();
    }
    if (out === 0)
      for (const [colour, wide, late] of [
        [k.dark, 2.2, 0],
        [k.line, 3.2, 0.16],
      ]) {
        c.strokeStyle = colour;
        c.lineJoin = 'round';
        for (const l of crack) {
          const q = clamp((p * (1.16 + 0.35) - late - l.from * 0.7) / 0.65) * (l.p.length - 1);
          if (q <= 0) continue;
          c.lineWidth = wide * (1 - l.deep * 0.28);
          c.beginPath();
          for (let i = 0; i <= q; i++) c.lineTo(w / 2 + l.p[i][0] * s * 1.15, h / 2 + l.p[i][1] * s * 0.7);
          const i = q | 0,
            f = q - i;
          if (l.p[i + 1])
            c.lineTo(
              w / 2 + (l.p[i][0] + (l.p[i + 1][0] - l.p[i][0]) * f) * s * 1.15,
              h / 2 + (l.p[i][1] + (l.p[i + 1][1] - l.p[i][1]) * f) * s * 0.7,
            );
          c.stroke();
        }
      }
  },
  iris(c, w, h, p, t, out, k) {
    const r = min(w, h) * 0.13,
      big = glide(out) * hypot(w, h) * 0.6;
    c.fillStyle = k.ground;
    c.beginPath();
    c.rect(0, 0, w, h);
    if (out > 0) c.arc(w / 2, h / 2, big, 0, 2 * PI, true);
    c.fill('evenodd');
    c.strokeStyle = k.line;
    c.globalAlpha = 1 - out;
    c.lineWidth = 2;
    c.beginPath();
    c.arc(w / 2, h / 2, r + big, -PI / 2, -PI / 2 + 2 * PI * p);
    c.stroke();
    c.lineWidth = 1;
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * 2 * PI - PI / 2,
        on = i / 60 <= p,
        l = r * (on ? 1.16 + 0.05 * sin(t * 3 + i * 0.5) : 1.08) + big;
      c.globalAlpha = (1 - out) * (on ? 0.9 : 0.25);
      c.beginPath();
      c.moveTo(w / 2 + cos(a) * (r * 1.06 + big), h / 2 + sin(a) * (r * 1.06 + big));
      c.lineTo(w / 2 + cos(a) * l, h / 2 + sin(a) * l);
      c.stroke();
    }
    c.globalAlpha = 1;
  },
  sheet(c, w, h, p, t, out, k) {
    const n = 6,
      folds = out;
    for (let i = 0; i < n; i++) {
      const own = clamp(folds * (1 + 0.5) - (i / n) * 0.5),
        a = glide(own),
        wide = w / n,
        x = i * wide,
        shown = wide * (1 - a);
      if (shown < 0.5) continue;
      c.fillStyle = k.ground;
      c.fillRect(x, 0, shown + 0.7, h);
      c.fillStyle = `rgba(0,0,0,${0.45 * sin(a * PI)})`;
      c.fillRect(x, 0, shown, h);
      if (own > 0) {
        c.fillStyle = k.line;
        c.globalAlpha = 0.5 * (1 - a);
        c.fillRect(x + shown - 1, 0, 1.5, h);
        c.globalAlpha = 1;
      }
    }
    if (out < 0.4) {
      c.globalAlpha = 1 - out / 0.4;
      c.strokeStyle = k.line;
      c.lineWidth = 1.2;
      for (let i = 1; i < n; i++) {
        const q = clamp(p * n - i + 0.6);
        c.beginPath();
        c.moveTo((i * w) / n, h * (0.5 - 0.5 * enter(q)));
        c.lineTo((i * w) / n, h * (0.5 + 0.5 * enter(q)));
        if (q > 0) c.stroke();
      }
      c.globalAlpha = 1;
    }
  },
};
export function createCurtain({
  scene = 'horizon',
  title = '',
  note = '',
  colours = {},
  font = '500 clamp(28px, 5vw, 64px)/1.05 Georgia, serif',
  least = 1.7,
  most = 1.2,
  root = document.body,
} = {}) {
  const paint = typeof scene === 'function' ? scene : SCENES[scene];
  if (!paint) throw new Error(`curtain: scene is ${Object.keys(SCENES).join(', ')} or a function, not ${scene}`);
  const k = { ground: '#0b0d10', line: '#e8c27a', dark: '#5b0f0a', words: '#f3ece0', ...colours },
    box = document.createElement('div'),
    view = document.createElement('canvas'),
    c = view.getContext('2d'),
    still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  box.setAttribute('role', 'progressbar');
  box.setAttribute('aria-label', title || 'Loading');
  box.style.cssText = 'position:fixed;inset:0;z-index:9999;overflow:hidden;touch-action:none';
  view.style.cssText = 'position:absolute;inset:0;width:100%;height:100%';
  const word = document.createElement('div');
  word.style.cssText = `
    position:absolute; left:0; right:0; top:${{ horizon: 34, crack: 74, iris: 70, sheet: 44 }[scene] ?? 34}%;
    text-align:center; overflow:hidden; color:${k.words}; font:${font}; padding-bottom:.12em
  `;
  const inner = document.createElement('span');
  inner.textContent = title;
  inner.style.cssText = 'display:inline-block';
  word.append(inner);
  const small = document.createElement('div');
  small.textContent = note;
  small.style.cssText = `position:absolute;left:0;right:0;bottom:7%;text-align:center;color:${k.words};opacity:.62;font:14px/1.4 system-ui,sans-serif`;
  box.append(view, word, small);
  root.append(box);
  if (!still && title)
    inner.animate([{ transform: 'translateY(115%)' }, { transform: 'none' }], {
      duration: 900,
      delay: 150,
      easing: 'cubic-bezier(.16,1,.3,1)',
      fill: 'both',
    });
  let goal = 0,
    shown = 0,
    done = 0,
    weight = 0,
    out = 0,
    last = performance.now(),
    run = true,
    during = null;
  const begin = last,
    parts = [];
  const size = () => {
    const r = min(devicePixelRatio, 2);
    view.width = innerWidth * r;
    view.height = innerHeight * r;
    c.setTransform(r, 0, 0, r, 0, 0);
  };
  size();
  addEventListener('resize', size);
  const frame = (now) => {
    if (!run) return;
    const dt = min(0.05, (now - last) / 1000),
      t = (now - begin) / 1000;
    last = now;
    shown += (goal - shown) * (1 - exp(-dt * 4.5));
    if (goal === 1 && shown > 0.995) shown = 1;
    if (during) {
      out = min(1, out + dt / during.seconds);
      during.each?.(glide(out));
    }
    c.clearRect(0, 0, innerWidth, innerHeight);
    if (still) {
      c.globalAlpha = 1 - out;
      c.fillStyle = k.ground;
      c.fillRect(0, 0, innerWidth, innerHeight);
      c.globalAlpha = 1;
    } else paint(c, innerWidth, innerHeight, shown, t, out, k);
    box.setAttribute('aria-valuenow', Math.round(shown * 100));
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  const air = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0))),
    until = (f) =>
      new Promise((r) => {
        const look = () => (f() ? r() : setTimeout(look, 30));
        look();
      });
  return {
    element: box,
    get progress() {
      return shown;
    },
    // total: tell it once how heavy everything is together, then the progress is exact; without it every step takes a share of what is left
    total(n) {
      weight = n;
    },
    async step(heavy, work) {
      if (typeof heavy === 'function') [heavy, work] = [1, heavy];
      parts.push(heavy);
      await air();
      const result = await work?.();
      done += heavy;
      goal = weight ? min(0.98, done / weight) : goal + (0.94 - goal) * (1 - exp(-heavy * 0.28));
      await air();
      return result;
    },
    async open({ seconds = 1.2, during: each = null } = {}) {
      goal = 1;
      const from = performance.now();
      await until(
        () =>
          performance.now() - begin > (still ? 0.4 : least) * 1000 &&
          (shown === 1 || performance.now() - from > most * 1000),
      );
      shown = 1;
      if (!still && title)
        inner.animate([{ transform: 'none' }, { transform: 'translateY(-115%)' }], {
          duration: 420,
          easing: 'cubic-bezier(.7,0,.84,0)',
          fill: 'both',
        });
      small.style.transition = 'opacity .3s';
      small.style.opacity = 0;
      during = { seconds: still ? 0.4 : seconds, each };
      box.style.pointerEvents = 'none';
      await until(() => out >= 1);
      run = false;
      removeEventListener('resize', size);
      box.remove();
      window.ready = true;
    },
  };
}
export const curtains = Object.keys(SCENES);
