// node cli.mjs monkey <address>      plays a game or uses a page like an impatient child: start, all keys at once, pause, window pulled about, wild swipes on a phone. Says what broke
import { openEyes } from './photo.mjs';

// two browsers: a tab in the background is put to sleep
export const GO = /^(set sail|play|start|begin|launch|enter|fold|wake|go|dive|fly)/i;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
export const LOOK = `(()=>{const seen=e=>{const r=e.getBoundingClientRect(),c=getComputedStyle(e);let o=1;for(let p=e;p;p=p.parentElement){const s=getComputedStyle(p);o*=+s.opacity;if(s.visibility==='hidden'||s.display==='none'||p.inert)return false}return r.width>1&&r.height>1&&o>.05&&r.bottom>0&&r.top<innerHeight&&r.right>0&&r.left<innerWidth};
  const c=[...document.querySelectorAll('canvas')].filter(seen).map(c=>{const r=c.getBoundingClientRect();return[Math.round(r.width),Math.round(r.height)]}).sort((a,b)=>b[0]*b[1]-a[0]*a[1])[0],b=[...document.querySelectorAll('button,a[href],[role=button]')].filter(seen).map(e=>{const r=e.getBoundingClientRect(),t=(e.innerText||e.getAttribute('aria-label')||'').trim().replace(/\\s+/g,' ').slice(0,40);const top=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return{t,x:r.x+r.width/2,y:r.y+r.height/2,w:Math.round(r.width),h:Math.round(r.height),free:!!top&&(e===top||e.contains(top)||top.contains(e))}});
  return{canvas:c,buttons:b,words:document.body.innerText.replace(/\\s+/g,' ').slice(0,600),wide:document.documentElement.scrollWidth-innerWidth,size:[innerWidth,innerHeight],memory:performance.memory?Math.round(performance.memory.usedJSHeapSize/1e6):0,scroll:Math.round(document.documentElement.scrollHeight/innerHeight*10)/10}})()`;

// keys, mouse and fingers for a page of openEye
export function hands(p) {
  const key = (code, type) =>
      p.say('Input.dispatchKeyEvent', {
        type,
        code,
        key:
          code === 'Space'
            ? ' '
            : code === 'ShiftLeft'
              ? 'Shift'
              : /^Key/.test(code)
                ? code[3].toLowerCase()
                : /^Digit/.test(code)
                  ? code[5]
                  : code,
        windowsVirtualKeyCode:
          {
            Escape: 27,
            Enter: 13,
            Space: 32,
            ArrowLeft: 37,
            ArrowUp: 38,
            ArrowRight: 39,
            ArrowDown: 40,
            Tab: 9,
            ShiftLeft: 16,
          }[code] ?? code.at(-1).charCodeAt(0),
        ...(type === 'keyDown' && code === 'Enter' ? { text: '\r' } : {}),
        ...(type === 'keyDown' && code === 'Space' ? { text: ' ' } : {}),
      }),
    mouse = (type, x, y, more = {}) =>
      p.say('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1, ...more });
  return {
    key,
    mouse,
    press: async (c, ms = 60) => {
      await key(c, 'keyDown');
      await wait(ms);
      await key(c, 'keyUp');
    },
    click: async (x, y) => {
      await mouse('mouseMoved', x, y);
      await mouse('mousePressed', x, y);
      await wait(50);
      await mouse('mouseReleased', x, y);
    },
    touch: (type, points) =>
      p.say('Input.dispatchTouchEvent', { type, touchPoints: points.map(([x, y], id) => ({ x, y, id })) }),
  };
}

export async function monkey(
  address,
  {
    seconds = 12,
    ready = 'window.ready||(document.documentElement.classList.contains("live")&&!document.querySelector("[role=progressbar]"))||(document.readyState==="complete"&&performance.now()>9000)',
  } = {},
) {
  const eyes = await openEyes(2),
    problems = new Set(),
    notes = {},
    bad = (t) => problems.add(t);
  let seed = 7;
  const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const run = async (name, options, work) => {
    const p = await eyes[options.phone ? 1 : 0].open(address, { ready, patience: 30, ...options });
    try {
      await work({ ...p, look: () => p.run(LOOK), ...hands(p) });
    } catch (e) {
      bad(`${name}: ${e.message}`);
    }
    for (const e of p.errors) bad(`${name}: ${e}`);
    await p.close();
  };
  try {
    await Promise.all([
      run('laptop', { width: 1280, height: 800 }, async (p) => {
        await wait(1500);
        const first = await p.look();
        notes.kind = first.scroll > 1.6 ? 'website' : 'game';
        if (!first.canvas) bad('no canvas can be seen');
        if (first.wide > 1) bad(`the page is ${first.wide} px too wide`);
        for (const b of first.buttons)
          if (!b.free && b.t) bad(`"${b.t}" is covered by something and cannot be clicked`);
        if (notes.kind === 'website') {
          for (let i = 0; i < 40; i++) {
            await p.say('Input.dispatchMouseEvent', {
              type: 'mouseWheel',
              x: 640,
              y: 400,
              deltaX: 0,
              deltaY: (i % 9 === 8 ? -1 : 1) * (200 + next() * 900),
            });
            await wait(60);
          }
          await wait(900);
          const low = await p.run('scrollY');
          if (low < 400) bad('the wheel does not scroll the page');
          const stops = [];
          for (let i = 0; i < 12; i++) {
            await p.press('Tab', 20);
            const at = await p.run(
              '(()=>{const e=document.activeElement;if(!e||e===document.body)return null;const s=getComputedStyle(e);return[(e.ariaLabel||e.textContent||e.tagName).trim().slice(0,40),s.outlineStyle!=="none"||s.boxShadow!=="none"||s.textDecorationLine!=="none"||s.borderBottomStyle!=="none"]})()',
            );
            if (at) stops.push(at);
            else if (stops.length) break;
          }
          const blind = stops.find((x) => !x[1]);
          notes.tab_stops = stops.length;
          if (!stops.length) bad('nothing on the page can be reached with the Tab key');
          else if (blind) bad(`with the Tab key one cannot see that one is on "${blind[0]}"`);
        } else {
          const start = first.buttons
            .filter((b) => b.free)
            .sort((a, b) => GO.test(b.t) - GO.test(a.t) || b.w * b.h - a.w * a.h)[0];
          if (!start) bad('there is no button to start');
          else {
            notes.start = start.t;
            await p.click(start.x, start.y);
            await wait(2600);
            const on = await p.look();
            if (on.words === first.words) bad(`after a click on "${start.t}" nothing changes`);
            const keys = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight', 'Space'];
            const end = Date.now() + seconds * 1000;
            const begin = (await p.look()).memory;
            while (Date.now() < end) {
              const k = keys[Math.floor(next() * keys.length)],
                j = keys[Math.floor(next() * keys.length)];
              await p.key(k, 'keyDown');
              await p.key(j, 'keyDown');
              await p.mouse('mouseMoved', next() * 1280, next() * 800, { button: 'none' });
              await wait(60 + next() * 260);
              await p.key(k, 'keyUp');
              await p.key(j, 'keyUp');
              if (next() < 0.12) await p.click(300 + next() * 680, 250 + next() * 300);
            }
            await p.press('Escape');
            await wait(900);
            const held = await p.look(),
              again = held.buttons.find(
                (b) => /resume|continue|go on|back|unpause|play|sail|fly/i.test(b.t) && !/pause/i.test(b.t),
              );
            if (again) {
              notes.pause = again.t;
              await p.click(again.x, again.y);
              await wait(900);
            } else notes.pause = 'none found with Escape';
            for (const [w, h] of [
              [700, 900],
              [1600, 700],
              [1280, 800],
            ]) {
              await p.say('Emulation.setDeviceMetricsOverride', {
                width: w,
                height: h,
                deviceScaleFactor: 1,
                mobile: false,
              });
              await wait(700);
              const s = await p.look();
              if (s.canvas && (Math.abs(s.canvas[0] - w) > 2 || Math.abs(s.canvas[1] - h) > 2))
                bad(`in a window of ${w} x ${h} the picture is ${s.canvas.join(' x ')}`);
            }
            const after = await p.look();
            notes.memory = `${begin} to ${after.memory} MB`;
            if (begin && after.memory > begin * 2.2 + 60)
              bad(`memory grows from ${begin} to ${after.memory} MB in ${seconds} s`);
          }
        }
      }),
      run('phone', { width: 390, height: 844, ratio: 2, phone: true }, async (p) => {
        await wait(1500);
        const first = await p.look();
        const over = Math.max(first.wide, first.size[0] - 390);
        if (over > 1)
          bad(`on a phone the page is ${over} px too wide: something sticks out, perhaps something invisible`);
        for (const b of first.buttons)
          if (b.t && b.free && (b.h < 24 || b.w < 24))
            bad(`on a phone "${b.t}" is only ${b.w} x ${b.h}: too small for a finger`);
        const start = first.buttons
          .filter((b) => b.free)
          .sort((a, b) => GO.test(b.t) - GO.test(a.t) || b.w * b.h - a.w * a.h)[0];
        if (start && first.scroll <= 1.6) {
          await p.touch('touchStart', [[start.x, start.y]]);
          await wait(60);
          await p.touch('touchEnd', []);
          await wait(2600);
          const on = await p.look();
          if (on.words === first.words) bad(`on a phone a tap on "${start.t}" does nothing`);
          for (let i = 0; i < 14; i++) {
            let x = 60 + next() * 270,
              y = 300 + next() * 400;
            await p.touch('touchStart', [[x, y]]);
            for (let j = 0; j < 8; j++) {
              x += (next() - 0.5) * 90;
              y += (next() - 0.5) * 90;
              await p.touch('touchMove', [[Math.max(2, Math.min(388, x)), Math.max(2, Math.min(842, y))]]);
              await wait(35);
            }
            await p.touch('touchEnd', []);
            await wait(60);
          }
          const s = await p.look();
          if (s.canvas && Math.abs(s.canvas[0] - 390) > 2) bad(`on a phone the picture is ${s.canvas.join(' x ')}`);
        }
      }),
    ]);
    return { address, ...notes, status: problems.size ? 'needs_work' : 'ok', problems: [...problems] };
  } finally {
    await Promise.all(eyes.map((e) => e.close()));
  }
}
