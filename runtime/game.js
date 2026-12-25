// The shell of a small game: title over the living world, start, pause, end, again; keys, mouse, touch and gamepad as one; time that never jumps; fewer pixels instead of fewer pictures.
//   const game = createGame({
//     renderer, scene, camera, title: 'Shoal', text: 'Lead them to the light.', start: 'Dive', help: 'Move the mouse or your finger.',
//     begin() {},
//     update(dt, input, game) { ...; if (won) game.end({ title: 'Home', text: 'All of them.', numbers: { Fish: 700, Time: [83, 'time'] } }); },
//     idle(dt) { the world behind the title },
//   });
//   await curtain.step(3, () => warm(renderer, scene, camera)); await curtain.open(); game.open();
// input   x, y: -1 to 1 from WASD, arrows, stick or a finger that drags; to: { x, y } where mouse or finger points, -1 to 1; go: held
//     (space, button, second finger); pressed('KeyE'): once
// tap     true: one finger on the screen counts as `go` (games with one button)
// game   state 'wait' (until open()) | 'title' | 'play' | 'pause' | 'end', time (seconds played), say('text') a short line, hud(name,
//     value) a number in the
//     corner, auto (true with ?auto=1: starts at once; steer it yourself in update)
// Its looks are CSS variables of .game: --ink, --ground, --accent, --font, --font-text. Your own CSS may change everything; classes: game,
//     game-screen, game-hud, game-line
import * as THREE from 'three';

const CSS = `
  .game{
    --ink:#f5efe2; --ground:rgba(6,12,18,.34); --accent:#ffb86b; --font:"Palatino Linotype",Palatino,Georgia,serif;
    --font-text:system-ui,-apple-system,"Segoe UI",sans-serif; position:fixed; inset:0; z-index:10;
    pointer-events:none; color:var(--ink); font:17px/1.5 var(--font-text); -webkit-user-select:none; user-select:none
  }
  .game-screen{
    position:absolute; inset:0; display:grid; align-content:center; justify-items:start; gap:18px;
    padding:max(6vw,28px); background:linear-gradient(90deg,var(--ground),transparent 70%); opacity:0;
    visibility:hidden; transition:opacity .45s cubic-bezier(.7,0,.84,0),visibility 0s .45s
  }
  .game-screen.on{
    opacity:1; visibility:visible; pointer-events:auto; transition:opacity .7s cubic-bezier(.16,1,.3,1)
  }
  .game-screen h1,.game-screen h2{
    margin:0; overflow:hidden; font:400 clamp(44px,8.4vw,132px)/1.02 var(--font); letter-spacing:-.02em;
    padding-bottom:.08em
  }
  .game-screen h2{ font-size:clamp(38px,6vw,92px) }
  .game-screen h1 span,.game-screen h2 span{
    display:inline-block; transform:translateY(112%); transition:transform .35s cubic-bezier(.7,0,.84,0)
  }
  .game-screen.on h1 span,.game-screen.on h2 span{
    transform:none; transition:transform 1s .12s cubic-bezier(.16,1,.3,1)
  }
  .game-screen p{ margin:0; max-width:34ch; text-wrap:balance }
  .game-screen small{ opacity:.72; font-size:14px; max-width:44ch }
  .game-screen dl{ display:flex; flex-wrap:wrap; gap:10px 44px; margin:4px 0 }
  .game-screen dt{ opacity:.7; font-size:14px }
  .game-screen dd{ margin:0; font:400 34px/1.1 var(--font); font-variant-numeric:tabular-nums }
  .game button{
    pointer-events:auto; font:600 17px/1 var(--font-text); color:#14100a; background:var(--accent); border:0;
    border-radius:999px; padding:17px 30px; cursor:pointer;
    transition:transform .16s cubic-bezier(.16,1,.3,1),filter .16s; touch-action:manipulation
  }
  .game button:hover{ filter:brightness(1.1) }
  .game button:active{ transform:scale(.96) }
  .game button:focus-visible{ outline:3px solid var(--ink); outline-offset:3px }
  .game-hud{
    position:absolute; left:max(24px,env(safe-area-inset-left)); right:24px; top:max(20px,env(safe-area-inset-top));
    display:flex; gap:30px; align-items:baseline; opacity:0; transition:opacity .5s
  }
  .game-hud.on{ opacity:1 }
  .game-hud::before{
    content:""; position:absolute; z-index:-1; inset:-40px -40px -50px;
    background:linear-gradient(var(--ground) 20%,transparent)
  }
  .game-hud div{ font-variant-numeric:tabular-nums; font:400 26px/1 var(--font) }
  .game-hud div::after{
    content:attr(data-name); display:block; margin-top:6px; font:13px/1 var(--font-text); opacity:.72
  }
  .game .game-pause{ margin-left:auto; padding:12px 14px; background:var(--ground); color:var(--ink); font-size:13px }
  .game-line{
    position:absolute; left:0; right:0; bottom:12%; text-align:center;
    font:400 clamp(20px,2.6vw,34px)/1.2 var(--font); opacity:0; transform:translateY(10px);
    transition:opacity .35s,transform .35s cubic-bezier(.16,1,.3,1); text-shadow:0 1px 14px rgba(0,0,0,.45)
  }
  .game-line.on{ opacity:1; transform:none }
  @media (max-width:700px){
    .game-screen{
      align-content:end; padding-bottom:max(12vh,60px);
      background:linear-gradient(0deg,rgba(6,12,18,.62),transparent 70%)
    }
    .game-hud{ gap:20px }
  }
  @media (prefers-reduced-motion:reduce){
    .game *{ transition-duration:.01s!important; transition-delay:0s!important }
  }
`;
const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`,
  el = (tag, name, text) => {
    const e = document.createElement(tag);
    if (name) e.className = name;
    if (text !== undefined) e.textContent = text;
    return e;
  };

export function createGame({
  renderer,
  scene,
  camera,
  draw = () => renderer.render(scene, camera),
  title = 'Game',
  text = '',
  start = 'Play',
  again = 'Again',
  help = '',
  small = '',
  begin = () => {},
  update = () => {},
  idle = () => {},
  most = 1.75,
  tap = false,
  root = document.body,
} = {}) {
  const auto = new URLSearchParams(location.search).get('auto') === '1',
    box = el('div', 'game'),
    style = el('style');
  style.textContent = CSS;
  document.head.prepend(style);
  root.append(box);
  const input = {
      x: 0,
      y: 0,
      to: { x: 0, y: 0 },
      go: false,
      down: new Set(),
      hit: new Set(),
      touch: false,
      pressed: (k) => input.hit.has(k),
    },
    screens = {},
    numbers = {};
  let ratio = Math.min(devicePixelRatio, most),
    last = 0,
    slow = 0,
    seen = 0,
    lowered = 0,
    finger = null,
    pointers = 0,
    hush = 0;
  const screen = (name, head, words, label, press, extra = '') => {
    const s = el('section', 'game-screen'),
      h = el(name === 'title' ? 'h1' : 'h2'),
      b = el('button', '', label);
    h.append(el('span', '', head));
    s.setAttribute('aria-label', head);
    const p = el('p', '', words),
      list = el('dl'),
      note = el('small', '', extra);
    s.append(h, p, list, b, note);
    b.addEventListener('click', press);
    box.append(s);
    return (screens[name] = { s, h, p, list, b, note });
  };
  const hudBox = el('div', 'game-hud'),
    line = el('div', 'game-line'),
    stop = el('button', 'game-pause', 'Pause');
  stop.type = 'button';
  line.setAttribute('role', 'status');
  hudBox.append(stop);
  box.append(hudBox, line);
  stop.addEventListener('click', () => game.pause());
  const show = (name) => {
    for (const [n, { s, b }] of Object.entries(screens)) {
      s.classList.toggle('on', n === name);
      s.inert = n !== name;
      if (n === name) setTimeout(() => b.focus({ preventScroll: true }), 60);
    }
    hudBox.classList.toggle('on', name === null);
  };
  const game = {
    state: 'wait',
    time: 0,
    auto,
    input,
    element: box,
    get ratio() {
      return ratio;
    },
    open() {
      game.state = 'title';
      show('title');
      if (auto) game.play();
      return game;
    }, // after the loading page
    play() {
      document.activeElement?.blur?.();
      input.hit.clear();
      if (game.state !== 'pause') {
        game.time = 0;
        begin(game);
      }
      game.state = 'play';
      show(null);
      return game;
    },
    pause() {
      if (game.state !== 'play' || auto) return;
      game.state = 'pause';
      show('pause');
    },
    end({ title: head = 'The end', text: words = '', numbers: list = {} } = {}) {
      if (game.state !== 'play') return;
      game.state = 'end';
      const e = screens.end;
      e.h.firstChild.textContent = head;
      e.p.textContent = words;
      e.list.replaceChildren(
        ...Object.entries(list).map(([n, v]) => {
          const d = el('div'),
            dd = el('dd', '', '0'),
            [goal, kind] = Array.isArray(v) ? v : [v];
          d.append(el('dt', '', n), dd);
          if (typeof goal !== 'number') dd.textContent = goal;
          else {
            const t0 = performance.now() + 500,
              step = (t) => {
                const k = Math.min(1, Math.max(0, (t - t0) / 1100)),
                  x = goal * (1 - (1 - k) ** 4);
                dd.textContent =
                  kind === 'time'
                    ? clock(x)
                    : kind === 'percent'
                      ? `${Math.round(x)} %`
                      : Math.round(x).toLocaleString('en');
                if (k < 1) requestAnimationFrame(step);
              };
            requestAnimationFrame(step);
          }
          return d;
        }),
      );
      show('end');
    },
    say(words, seconds = 2.4) {
      line.textContent = words;
      line.classList.add('on');
      clearTimeout(hush);
      hush = setTimeout(() => line.classList.remove('on'), seconds * 1000);
    },
    hud(name, value) {
      let d = numbers[name];
      if (!d) {
        d = numbers[name] = el('div');
        d.dataset.name = name;
        hudBox.insertBefore(d, stop);
      }
      const t = String(value);
      if (d.textContent !== t) d.textContent = t;
    },
    size() {
      renderer.setPixelRatio(ratio);
      renderer.setSize(innerWidth, innerHeight, false);
      camera.aspect = innerWidth / innerHeight;
      camera.updateProjectionMatrix();
      game.onsize?.(innerWidth, innerHeight, ratio);
    },
  };
  screen('title', title, text, start, () => game.play(), [help, small].filter(Boolean).join('  '));
  screen('pause', 'Pause', '', 'Go on', () => game.play());
  screen('end', '', '', again, () => game.play(), small);
  for (const { s } of Object.values(screens)) s.inert = true;

  addEventListener('keydown', (e) => {
    if (e.code === 'Escape' || e.code === 'KeyP')
      return game.state === 'play' ? game.pause() : game.state === 'pause' ? game.play() : undefined;
    if (game.state !== 'play') return;
    if (!e.repeat) {
      input.down.add(e.code);
      input.hit.add(e.code);
    }
    if (/Arrow|Space/.test(e.code)) e.preventDefault();
  });
  addEventListener('keyup', (e) => input.down.delete(e.code));
  addEventListener('blur', () => {
    input.down.clear();
    finger = null;
  });
  document.addEventListener('visibilitychange', () => document.hidden && game.pause());
  const at = (e) => {
    input.to.x = (e.clientX / innerWidth) * 2 - 1;
    input.to.y = 1 - (e.clientY / innerHeight) * 2;
  };
  addEventListener('pointermove', (e) => {
    if (e.isPrimary) at(e);
    if (finger && e.pointerId === finger.id) {
      finger.dx = Math.max(-1, Math.min(1, (e.clientX - finger.x) / 70));
      finger.dy = Math.max(-1, Math.min(1, (finger.y - e.clientY) / 70));
    }
  });
  renderer.domElement.addEventListener('pointerdown', (e) => {
    at(e);
    pointers++;
    input.touch = e.pointerType !== 'mouse';
    if (e.isPrimary && input.touch) finger = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 };
    if (!input.touch || pointers > 1 || tap) input.down.add('Pointer');
  });
  const up = (e) => {
    pointers = Math.max(0, pointers - 1);
    if (finger?.id === e.pointerId) finger = null;
    input.down.delete('Pointer');
  };
  addEventListener('pointerup', up);
  addEventListener('pointercancel', up);
  renderer.domElement.style.touchAction = 'none';
  const read = () => {
    const d = input.down,
      on = (...k) => k.some((c) => d.has(c));
    let x = on('KeyD', 'ArrowRight') - on('KeyA', 'ArrowLeft'),
      y = on('KeyW', 'ArrowUp') - on('KeyS', 'ArrowDown'),
      go = on('Space', 'Pointer', 'ShiftLeft');
    if (finger) {
      x = finger.dx;
      y = finger.dy;
    }
    for (const p of navigator.getGamepads?.() ?? [])
      if (p) {
        if (Math.hypot(p.axes[0], p.axes[1]) > 0.18) {
          x = p.axes[0];
          y = -p.axes[1];
        }
        go ||= p.buttons[0]?.pressed;
      }
    input.x = x;
    input.y = y;
    input.go = !!go;
  };
  function frame(now) {
    requestAnimationFrame(frame);
    const real = (now - last) / 1000;
    last = now;
    const dt = Math.min(0.05, real);
    if (game.state === 'wait') return; // behind the loading page nothing is drawn twice
    if (game.state === 'play') {
      read();
      game.time += dt;
      update(dt, input, game);
      input.hit.clear();
    } else if (game.state !== 'pause') idle(dt, game);
    draw(dt);
    // 45 slow pictures in a row: a fifth fewer pixels, at most every 3 s, never under 0.6
    if (real < 0.2) {
      seen++;
      if (real > 0.0215) slow++;
    }
    if (seen >= 60) {
      if (slow > 45 && now - lowered > 3000 && ratio > 0.6) {
        ratio = Math.max(0.6, ratio * 0.8);
        lowered = now;
        game.size();
      }
      seen = slow = 0;
    }
  }
  addEventListener('resize', () => game.size());
  game.size();
  requestAnimationFrame((t) => {
    last = t;
    frame(t);
  });
  if (typeof window !== 'undefined') window.game = game;
  return game;
}
