// node cli.mjs watch <address> [strip.webp] [seconds=16] [start=Ride] [play="W@0-4 D@2-3 Space@5 click@6 move:0.8,0.4@7"]
//     plays somebody else's browser game to learn from it: a strip of twelve moments with the keys that were held, the words on the screen as
//     they change, and how it is made. For your own game take judge and monkey.
// play    what is done when, in seconds after the start: W@0-4 holds a key, Space@5 taps it, click:0.5,0.5@6 clicks there (parts of the
//     picture), move:0.8,0.4@7 moves the mouse. Keys: letters, digits, Space, Shift, Enter, Up, Down, Left, Right
// start   the words on the button that begins. Without it a button such as Play or Start is taken, else the middle of the picture; no other
//     button of a strange page is ever pressed
import path from 'node:path';
import sharp from 'sharp';
import { GO, hands, LOOK } from './monkey.mjs';
import { openEye } from './photo.mjs';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
// counts what is drawn and notes which techniques are used, before the game's own code runs. A browser without a window cannot catch the
//     mouse, and shooters then stay on their pause page: so it says it has caught it
const SPY = `(()=>{const S=window.__seen={calls:[],tris:[],uses:new Set()};let c=0,t=0;
  const get=HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext=function(k,...a){const g=get.call(this,k,...a);if(g)S.uses.add(k);if(g&&/webgl/.test(k)&&!g.__seen){g.__seen=1;
    for(const n of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced'])if(g[n]){const o=g[n].bind(g);g[n]=(...r)=>{c++;t+=r[/Arrays/.test(n)?2:1]/3*(/Instanced/.test(n)?r[r.length-1]:1);return o(...r)}}}return g};
  const raf=requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>raf(n=>{c=t=0;try{return f(n)}finally{if(c){S.calls.push(c);S.tris.push(t)}}});
  for(const [k,n] of [['AudioContext','sound'],['WebSocket','talks to a server'],['Worker','workers']])if(window[k])window[k]=new Proxy(window[k],{construct(T,a){S.uses.add(n);return Reflect.construct(T,a)}});
  let lock=null;const tell=e=>{lock=e;setTimeout(()=>document.dispatchEvent(new Event('pointerlockchange')))};
  Object.defineProperty(Document.prototype,'pointerLockElement',{configurable:true,get:()=>lock});
  Element.prototype.requestPointerLock=function(){S.uses.add('catches the mouse');tell(this);return Promise.resolve()};
  Document.prototype.exitPointerLock=()=>tell(null)})()`;
const FACTS = `(()=>{const S=window.__seen,mid=l=>Math.round([...l].sort((a,b)=>a-b)[l.length>>1]??0),kinds={};
  for(const r of performance.getEntriesByType('resource')){const k=(r.name.split(/[?#]/)[0].match(/\\.([a-z0-9]{2,5})$/i)?.[1]??'other').toLowerCase();kinds[k]=(kinds[k]??0)+1}
  return{made_with:[window.__THREE__&&'three.js '+window.__THREE__,window.BABYLON&&'Babylon.js',window.PIXI&&'PixiJS',window.Phaser&&'Phaser',window.pc?.Application&&'PlayCanvas',(window.unityInstance||window.createUnityInstance)&&'Unity',...S.uses].filter(Boolean),draw_calls:mid(S.calls),triangles:mid(S.tris),files:kinds}})()`;
// the smallest thing in sight with these words
const FIND = `t=>{const w=t.toLowerCase(),l=[...document.body.querySelectorAll('*')].filter(e=>(e.innerText||e.getAttribute('aria-label')||'').toLowerCase().includes(w)&&e.checkVisibility({opacityProperty:true,visibilityProperty:true})).map(e=>{const r=e.getBoundingClientRect();return{t:t,x:r.x+r.width/2,y:r.y+r.height/2,a:r.width*r.height}}).filter(e=>e.a>0).sort((a,b)=>a.a-b.a);return l[0]??null}`;
const CODES = { Up: 'ArrowUp', Down: 'ArrowDown', Left: 'ArrowLeft', Right: 'ArrowRight', Shift: 'ShiftLeft' };

// "W@0-4 click:0.5,0.4@6" -> what happens when, sorted by time
export function plan(text, seconds) {
  const out = [];
  for (const word of text.trim().split(/\s+/)) {
    const m = /^([A-Za-z0-9]+)(?::([\d.]+),([\d.]+))?@([\d.]+)(?:-([\d.]+))?$/.exec(word),
      name = m?.[1] ?? '',
      x = +(m?.[2] ?? 0.5),
      y = +(m?.[3] ?? 0.5),
      from = +m?.[4],
      to = +(m?.[5] ?? from + 0.12);
    if (!m || !(to > from) || from > seconds || x > 1 || y > 1)
      throw new Error(`play: "${word}" is not understood. Like this: W@0-4 Space@5 click:0.5,0.5@6 move:0.8,0.4@7`);
    if (name === 'click' || name === 'move') out.push({ at: from, name, x, y });
    else {
      const code = /^[A-Za-z]$/.test(name)
        ? `Key${name.toUpperCase()}`
        : /^\d$/.test(name)
          ? `Digit${name}`
          : (CODES[name] ?? (/^(Space|Enter)$/.test(name) && name));
      if (!code) throw new Error(`play: there is no key ${name}`);
      out.push({ at: from, name, code, down: true }, { at: Math.min(to, seconds), name, code, down: false });
    }
  }
  return out.sort((a, b) => a.at - b.at);
}
// each key by itself first, then together: so one sees what each of them does
const usual = (s) =>
  [
    ['W', 0.02, 0.22],
    ['D', 0.24, 0.34],
    ['A', 0.36, 0.46],
    ['Space', 0.5],
    ['click:0.5,0.5', 0.56],
    ['move:0.75,0.5', 0.62],
    ['click:0.6,0.5', 0.66],
    ['Up', 0.7, 0.8],
    ['W', 0.82, 0.98],
    ['Shift', 0.86, 0.98],
  ]
    .map(([k, a, b]) => `${k}@${(a * s).toFixed(2)}${b ? `-${(b * s).toFixed(2)}` : ''}`)
    .join(' ');

export async function watch(address, strip = 'watch.webp', { seconds = 16, start = '', play = '' } = {}) {
  const TILES = 12,
    W = 1280,
    H = 800;
  if (!(seconds >= 4 && seconds <= 120)) throw new Error('watch: seconds is a number from 4 to 120');
  const todo = plan(play || usual(seconds), seconds),
    eye = await openEye();
  try {
    const page = await eye.open(address, {
        width: W,
        height: H,
        before: SPY,
        patience: 40,
        ready:
          'document.readyState==="complete"&&(window.ready||performance.now()>(document.querySelector("canvas")?5000:9000))',
      }),
      { key, mouse, click } = hands(page),
      shots = [],
      moments = [],
      problems = [];
    const take = async (label) => {
      const { data } = await page.say('Page.captureScreenshot', { format: 'jpeg', quality: 85 });
      shots.push({ label, data });
    };
    await take('before the start');
    const first = await page.run(LOOK),
      // many games begin with a click on words that are no button
      button = start
        ? await page.run(`(${FIND})(${JSON.stringify(start)})`)
        : first.buttons.find((b) => b.free && GO.test(b.t));
    if (start && !button) throw new Error(`"${start}" is not to be seen. The page says: ${first.words.slice(0, 300)}`);
    await click(button?.x ?? W / 2, button?.y ?? H / 2);
    await wait(1500);
    const held = new Set(),
      begin = Date.now(),
      now = () => (Date.now() - begin) / 1000;
    let words = '',
      did = '',
      hand = { x: W / 2, y: H / 2 };
    while (shots.length < TILES) {
      while (todo.length && todo[0].at <= now()) {
        const t = todo.shift();
        if (t.code) {
          await key(t.code, t.down ? 'keyDown' : 'keyUp');
          held[t.down ? 'add' : 'delete'](t.name);
          if (t.down) did = t.name;
        } else {
          // in steps, as a hand does: who looks round with the mouse turns by the way it went
          for (let i = 1; i <= 8; i++)
            await mouse('mouseMoved', hand.x + ((t.x * W - hand.x) * i) / 8, hand.y + ((t.y * H - hand.y) * i) / 8, {
              button: 'none',
            });
          hand = { x: t.x * W, y: t.y * H };
          if (t.name === 'click') await click(hand.x, hand.y);
          did = t.name;
        }
      }
      if (now() >= ((shots.length - 0.5) / (TILES - 1)) * seconds) {
        const doing = [...held].join(' + ') || did || 'nothing',
          at = +now().toFixed(1),
          seen = (await page.run(LOOK)).words;
        await take(`${at} s: ${doing}`);
        moments.push({ at, doing, ...(seen !== words && { words: seen.slice(0, 160) }) });
        words = seen;
        did = '';
      }
      await wait(30);
    }
    const facts = await page.run(FACTS);
    if (!first.canvas) problems.push('no canvas can be seen: is this a game?');
    if (/\bpaused?\b/i.test(words)) problems.push('at the end the page speaks of a pause: look at the strip');
    problems.push(...[...new Set(page.errors)].slice(0, 3));
    await page.close();
    const w = 480,
      h = 300;
    await sharp({ create: { width: w * 4, height: h * 3, channels: 3, background: '#000' } })
      .composite(
        await Promise.all(
          shots.map(async ({ label, data }, i) => ({
            input: await sharp(Buffer.from(data, 'base64'))
              .resize(w, h)
              .composite([
                {
                  input: Buffer.from(
                    `<svg width="${w}" height="26"><rect width="${w}" height="26" fill="#000" opacity=".6"/><text x="8" y="18" font-family="sans-serif" font-size="15" fill="#fff">${label}</text></svg>`,
                  ),
                  left: 0,
                  top: 0,
                },
              ])
              .toBuffer(),
            left: (i % 4) * w,
            top: Math.floor(i / 4) * h,
          })),
        ),
      )
      .webp({ quality: 84 })
      .toFile(strip);
    return {
      address,
      start: button?.t ?? 'a click in the middle',
      strip: path.resolve(strip),
      first_words: first.words.slice(0, 300),
      moments,
      ...facts,
      megabytes: page.size(),
      problems,
    };
  } finally {
    await eye.close();
  }
}
