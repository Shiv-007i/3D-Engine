// Sounds made of numbers: steps, blasters, hits, glass, coins, wind, rain. No files to load, nothing to license.
//   const sound = createSound();                         silent until the first key, click or touch: browsers want it so
//   sound.play('blaster');  sound.play('step', { at: [x, y, z], strong: 0.4 });  sound.listen(camera);      once a picture, for `at`
//   const wind = sound.loop('wind', 0.3);  wind.set(0.8);  wind.stop();      a loop swells and fades, it never clicks
// play     kind, { at: a place in the world (without it: in the middle), strong: 0 to 1, pitch: 1 is as made }
// kinds    step, jump, land, swish, blaster, shot, hit, metal, wood, glass, click, coin, hurt, win, lose;  loops: wind, rain, sea, hum
// volume   0 to 1 for everything, also sound.volume(0.5);  sound.mute(true);  most: voices at once (24)
// Each kind has three versions and a pitch that wanders by 5 %, so that ten steps are not the same step ten times.
// sampled(kind, version) gives the bare numbers, 44,100 a second: for tests, or to write a file
const RATE = 44100,
  { sin, exp, min, max, abs, PI, floor } = Math;

// each layer: wave (sine, saw, noise), from and to in Hz, time in s, loud, attack in s, after: starts later,
// low: noise duller than this (Hz), high: noise without what lies under this (Hz), fade: how fast it dies (larger is shorter)
const KINDS = {
  step: [
    { wave: 'noise', time: 0.09, loud: 0.5, low: 900 },
    { wave: 'sine', from: 95, to: 55, time: 0.08, loud: 0.6 },
  ],
  jump: [{ wave: 'sine', from: 210, to: 430, time: 0.16, loud: 0.5, attack: 0.01 }],
  land: [
    { wave: 'noise', time: 0.16, loud: 0.6, low: 700 },
    { wave: 'sine', from: 110, to: 42, time: 0.18, loud: 0.8 },
  ],
  swish: [{ wave: 'noise', time: 0.24, loud: 0.7, attack: 0.09, low: 3200, high: 700 }],
  blaster: [
    { wave: 'noise', time: 0.08, loud: 0.5, low: 2600, high: 300 },
    { wave: 'sine', from: 460, to: 120, time: 0.14, loud: 0.7 },
  ],
  shot: [
    { wave: 'noise', time: 0.32, loud: 0.9, low: 5200, fade: 9 },
    { wave: 'sine', from: 150, to: 42, time: 0.2, loud: 0.8 },
  ],
  hit: [
    { wave: 'noise', time: 0.06, loud: 0.6, low: 1600 },
    { wave: 'sine', from: 210, to: 75, time: 0.12, loud: 0.8 },
  ],
  metal: [
    ...[1, 2.76, 5.4, 8.93].map((k, i) => ({
      wave: 'sine',
      from: 610 * k,
      to: 606 * k,
      time: 1 / (1 + i * 0.7),
      loud: 0.4 / (1 + i * 0.6),
    })),
    { wave: 'noise', time: 0.03, loud: 0.6, high: 2500 },
  ],
  wood: [
    { wave: 'sine', from: 330, to: 250, time: 0.09, loud: 0.7 },
    { wave: 'sine', from: 860, to: 700, time: 0.05, loud: 0.3 },
    { wave: 'noise', time: 0.03, loud: 0.4, low: 2400 },
  ],
  glass: [
    { wave: 'noise', time: 0.25, loud: 0.45, high: 3800 },
    ...[2310, 3170, 4090, 2750, 5230].map((f, i) => ({
      wave: 'sine',
      from: f,
      to: f * 0.995,
      time: 0.28,
      loud: 0.2,
      after: i * 0.045,
    })),
  ],
  click: [{ wave: 'sine', from: 1700, to: 1100, time: 0.025, loud: 0.5 }],
  coin: [
    { wave: 'sine', from: 988, to: 988, time: 0.09, loud: 0.5 },
    { wave: 'sine', from: 1319, to: 1319, time: 0.4, loud: 0.5, after: 0.07 },
  ],
  hurt: [
    { wave: 'saw', from: 250, to: 105, time: 0.24, loud: 0.4, fade: 4 },
    { wave: 'noise', time: 0.08, loud: 0.4, low: 1200 },
  ],
  win: [523, 659, 784, 1047].map((f, i) => ({
    wave: 'sine',
    from: f,
    to: f,
    time: i === 3 ? 0.9 : 0.35,
    loud: 0.4,
    attack: 0.01,
    after: i * 0.12,
  })),
  lose: [392, 330, 262].map((f, i) => ({
    wave: 'sine',
    from: f,
    to: f * 0.985,
    time: 0.55,
    loud: 0.4,
    attack: 0.02,
    after: i * 0.2,
  })),
};
// loops: dull and bright limit of the noise, how much it swells, a tone below it
const LOOPS = {
  wind: { low: 520, swell: 0.6, loud: 1 },
  rain: { low: 7000, high: 1200, swell: 0.08, loud: 0.5 },
  sea: { low: 900, swell: 0.85, loud: 1 },
  hum: { low: 160, swell: 0, loud: 0.25, tone: 100 },
};
export const kinds = Object.keys(KINDS),
  loops = Object.keys(LOOPS);

const dice = (seed) => {
  let s = (seed * 48271 + 11) % 2147483647;
  return () => (s = (s * 48271) % 2147483647) / 2147483647;
};
// noise between two limits: two soft low passes, less a third that takes the deep part away
function hiss(random, low = 20000, high = 0) {
  const a = 1 - exp((-2 * PI * low) / RATE),
    b = 1 - exp((-2 * PI * high) / RATE);
  let x = 0,
    y = 0,
    z = 0;
  return () => {
    x += (random() * 2 - 1 - x) * a;
    y += (x - y) * a;
    z += (y - z) * b;
    return y - z;
  };
}
const loudest = (list) => list.reduce((m, v) => max(m, abs(v)), 0);

export function sampled(kind, version = 0) {
  if (LOOPS[kind]) return looped(kind);
  const layers = KINDS[kind];
  if (!layers) throw new Error(`no sound ${kind}; there are: ${[...kinds, ...loops].join(', ')}`);
  const random = dice(1 + version * 97 + kinds.indexOf(kind) * 13),
    out = new Float32Array(floor(RATE * max(...layers.map((l) => (l.after ?? 0) + l.time))));
  for (const { wave, from = 0, to = from, time, loud, attack = 0.002, after = 0, low, high, fade = 5 } of layers) {
    const start = floor(after * RATE),
      n = floor(time * RATE),
      noise = hiss(random, low, high),
      layer = new Float32Array(n);
    let turn = 0;
    for (let i = 0; i < n; i++) {
      const k = i / n;
      turn = (turn + (from * (to / from || 1) ** k) / RATE) % 1;
      // the last part goes down to nothing, or every sound would end with a click
      layer[i] =
        (wave === 'noise' ? noise() : wave === 'saw' ? turn * 2 - 1 : sin(turn * 2 * PI)) *
        min(1, i / RATE / attack) *
        exp(-fade * k) *
        min(1, (1 - k) * 8);
    }
    const even = loud / (wave === 'noise' ? loudest(layer) || 1 : 1);
    for (let i = 0; i < n && start + i < out.length; i++) out[start + i] += layer[i] * even;
  }
  const most = loudest(out);
  if (most > 0.9) for (let i = 0; i < out.length; i++) out[i] *= 0.9 / most;
  return out;
}

// six seconds whose end runs into their beginning
function looped(kind) {
  const { low, high, swell, loud, tone } = LOOPS[kind],
    n = RATE * 6,
    join = RATE,
    noise = hiss(dice(7), low, high),
    raw = Float32Array.from({ length: n + join }, noise),
    even = loud / loudest(raw);
  return Float32Array.from({ length: n }, (_, i) => {
    const k = i < join ? i / join : 1,
      v = raw[i] * k ** 0.5 + (i < join ? raw[n + i] * (1 - k) ** 0.5 : 0),
      wave = 1 - swell * (0.5 + 0.5 * sin((2 * PI * i) / n) * (0.7 + 0.3 * sin((6 * PI * i) / n)));
    return max(-1, min(1, v * even * wave * 0.8 + (tone ? sin((2 * PI * tone * i) / RATE) * loud * 0.5 : 0)));
  });
}

export function createSound({ volume = 0.7, most = 24 } = {}) {
  let ctx = null,
    master = null,
    level = volume,
    quiet = false,
    voices = 0;
  const made = new Map(),
    last = new Map(),
    running = new Set();
  const buffer = (kind, version) => {
    const key = `${kind}${version}`;
    if (!made.has(key)) {
      const data = sampled(kind, version),
        b = ctx.createBuffer(1, data.length, RATE);
      b.copyToChannel(data, 0);
      made.set(key, b);
    }
    return made.get(key);
  };
  const glide = (param, to, seconds) => param.setTargetAtTime(to, ctx.currentTime, seconds / 3);
  const begin = (l) => {
    l.gain = ctx.createGain();
    l.gain.gain.value = 0;
    l.source = ctx.createBufferSource();
    l.source.buffer = buffer(l.kind, 0);
    l.source.loop = true;
    l.source.connect(l.gain).connect(master);
    l.source.start();
    glide(l.gain.gain, l.strong, 1);
  };
  function wake() {
    const Audio = globalThis.AudioContext ?? globalThis.webkitAudioContext;
    if (!Audio) return;
    if (!ctx) {
      ctx = new Audio();
      master = ctx.createGain();
      master.gain.value = quiet ? 0 : level;
      // many sounds at once are held together instead of crackling
      master.connect(ctx.createDynamicsCompressor()).connect(ctx.destination);
      running.forEach(begin);
    }
    if (ctx.state !== 'running' && !document.hidden) ctx.resume().catch(() => {});
  }
  const hide = () => {
    if (ctx) (document.hidden ? ctx.suspend() : ctx.resume()).catch(() => {});
  };
  const gestures = ['pointerdown', 'pointerup', 'keydown'];
  if (typeof document !== 'undefined') {
    for (const g of gestures) addEventListener(g, wake, true);
    document.addEventListener('visibilitychange', hide);
  }

  return {
    // null before the first touch
    get context() {
      return ctx;
    },
    play(kind, { at = null, strong = 1, pitch = 1 } = {}) {
      if (!KINDS[kind]) throw new Error(`no sound ${kind}; there are: ${kinds.join(', ')}`);
      if (ctx?.state !== 'running' || quiet || voices >= most) return;
      // twenty hits in one picture are one hit, only much too loud
      if (ctx.currentTime - (last.get(kind) ?? -1) < 0.03) return;
      last.set(kind, ctx.currentTime);
      const source = ctx.createBufferSource(),
        gain = ctx.createGain();
      source.buffer = buffer(kind, floor(Math.random() * 3));
      source.playbackRate.value = pitch * (0.95 + Math.random() * 0.1);
      gain.gain.value = max(0, min(1, strong));
      let end = source.connect(gain);
      if (at) {
        const [x, y, z] = at.isVector3 ? [at.x, at.y, at.z] : at;
        end = end.connect(
          new PannerNode(ctx, { positionX: x, positionY: y, positionZ: z, refDistance: 2, rolloffFactor: 1.2 }),
        );
      }
      end.connect(master);
      voices++;
      source.onended = () => {
        voices--;
        end.disconnect();
      };
      source.start();
    },
    loop(kind, strong = 0.5) {
      if (!LOOPS[kind]) throw new Error(`no loop ${kind}; there are: ${loops.join(', ')}`);
      const l = { kind, strong };
      running.add(l);
      if (ctx) begin(l);
      return {
        set(to) {
          l.strong = max(0, min(1, to));
          if (l.gain) glide(l.gain.gain, l.strong, 0.6);
        },
        stop() {
          if (!running.delete(l) || !l.gain) return;
          glide(l.gain.gain, 0, 0.6);
          l.source.stop(ctx.currentTime + 1.2);
        },
      };
    },
    listen(camera) {
      if (!ctx) return;
      camera.updateMatrixWorld();
      const e = camera.matrixWorld.elements,
        ear = ctx.listener,
        place = [e[12], e[13], e[14]],
        way = [-e[8], -e[9], -e[10], e[4], e[5], e[6]];
      // older browsers have no positionX
      if (!ear.positionX) {
        ear.setPosition(...place);
        ear.setOrientation(...way);
        return;
      }
      [ear.positionX, ear.positionY, ear.positionZ].forEach((p, i) => (p.value = place[i]));
      [ear.forwardX, ear.forwardY, ear.forwardZ, ear.upX, ear.upY, ear.upZ].forEach((p, i) => (p.value = way[i]));
    },
    volume(to) {
      level = max(0, min(1, to));
      if (ctx && !quiet) glide(master.gain, level, 0.1);
    },
    mute(on = true) {
      quiet = on;
      if (ctx) glide(master.gain, on ? 0 : level, 0.1);
    },
    dispose() {
      for (const g of gestures) removeEventListener(g, wake, true);
      document.removeEventListener('visibilitychange', hide);
      running.clear();
      ctx?.close();
      ctx = null;
    },
  };
}
