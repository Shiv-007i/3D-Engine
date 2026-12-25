// node cli.mjs judge <address> [sheet.webp]     one sheet with all moments of a website or a game, on laptop and phone, with errors, the true cost of a picture and freezes
// A page that scrolls is photographed at nine places. A page that does not is taken for a game: it is opened with ?auto=1 and photographed
//     while it plays itself.
import path from 'node:path';
import sharp from 'sharp';
import { openEyes } from './photo.mjs';
import { readable } from './readable.mjs';

// counts draw calls and triangles, and waits for the graphics card at the end of every picture; otherwise only the work of the processor
//     would be seen
const SPY = `(()=>{const S=window.__cost={ms:[],calls:[],tris:[],gl:[]};let c=0,t=0;const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(k,...a){const g=get.call(this,k,...a);if(g&&/webgl/.test(k)&&!g.__spied){g.__spied=1;S.gl.push(g);for(const n of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){const o=g[n].bind(g);g[n]=(m,...r)=>{c++;t+=(/Arrays/.test(n)?r[1]:r[0])/3*(/Instanced/.test(n)?r[r.length-1]:1);return o(m,...r)}}}return g};const raf=requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>raf(n=>{c=0;t=0;const a=performance.now();f(n);if(c){const p=new Uint8Array(4);for(const g of S.gl)g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,p);S.ms.push(performance.now()-a);S.calls.push(c);S.tris.push(t)}})})();`;
const WAIT = 'const W=ms=>new Promise(r=>setTimeout(r,ms)),far=document.documentElement.scrollHeight-innerHeight;',
  GO = (part) =>
    `${WAIT}for(let k=1;k<=30;k++){scrollTo({top:far*${part}*k/30,behavior:'instant'});await W(16)}await W(1600);`;
const at = (list, part) => [...list].sort((a, b) => a - b)[Math.floor(list.length * part)] ?? 0;

export async function judge(
  address,
  sheet = 'judge.webp',
  {
    ready = 'window.ready||(document.documentElement.classList.contains("live")&&!document.querySelector("[role=progressbar]"))||(document.readyState==="complete"&&performance.now()>9000)',
    times = [6, 20, 45],
  } = {},
) {
  const url = new URL(address),
    eyes = await openEyes(2),
    shots = [],
    words = [],
    problems = new Set(),
    phone = { width: 390, height: 844, ratio: 2, phone: true };
  const shot = async (eye, order, link, options) => {
    const { then = '', name, ...how } = options,
      p = await eye.open(link, { width: 1440, height: 900, ready, patience: 25, ...how });
    try {
      if (then) await p.run(`(async()=>{${then}})()`);
      await new Promise((r) => setTimeout(r, 300));
      const { data } = await p.say('Page.captureScreenshot', { format: 'png' });
      shots.push({ order, name, png: Buffer.from(data, 'base64'), tall: !!options.phone });
      for (const w of (await readable(p)).slice(0, 3)) words.push({ where: name, ...w });
      for (const e of p.errors) problems.add(e.slice(0, 400));
    } finally {
      await p.close();
    }
  };
  try {
    // the cost comes first and alone, so that nothing else keeps the graphics card busy
    const first = await eyes[0].photo(url.href, {
      width: 1920,
      height: 1080,
      before: SPY,
      ready,
      patience: 25,
      settle: 900,
      then: `${WAIT}const S=window.__cost;S.ms.length=S.calls.length=S.tris.length=0;if(far>innerHeight*.5)for(let i=0;i<=300;i++){scrollTo({top:far*i/300,behavior:'instant'});await W(16)}else await W(3000)`,
      ask: `({...window.__cost,gl:0,game:document.documentElement.scrollHeight<innerHeight*1.5})`,
    });
    for (const e of first.errors) problems.add(e.slice(0, 400));
    if (!first.value?.ms?.length)
      throw new Error(`judge: the page draws nothing in 3D. ${[...problems].join('; ')}`.trim());
    const { ms, calls, tris, game } = first.value,
      cost = {
        picture_ms: +at(ms, 0.5).toFixed(1),
        slow_ms: +at(ms, 0.98).toFixed(1),
        longest_freeze_ms: Math.round(Math.max(0, ...ms)),
        draw_calls: at(calls, 0.5),
        triangles: Math.round(at(tris, 0.5)),
        ready_s: first.seconds,
      };
    if (game) {
      url.searchParams.set('auto', '1');
      const play = (eye, i, t, more = {}) =>
        shot(eye, i, url.href, {
          name: `after ${t} s${more.phone ? ' on a phone' : ''}`,
          then: `${WAIT}await W(${t * 1000})`,
          ...more,
        });
      await Promise.all([
        play(eyes[1], 3, times[2]),
        (async () => {
          await shot(eyes[0], 0, address, { name: 'the first screen', then: `${WAIT}await W(1500)` });
          await play(eyes[0], 1, times[0]);
          await play(eyes[0], 2, times[1]);
          await play(eyes[0], 9, 6, phone);
        })(),
      ]);
    } else
      await Promise.all(
        [0, 1].map(async (n) => {
          for (let i = n; i < 9; i += 2)
            await shot(eyes[n], i, address, { name: `scrolled ${Math.round((i / 8) * 100)} %`, then: GO(i / 8) });
          for (let i = n; i < 4; i += 2)
            await shot(eyes[n], 10 + i, address, {
              ...phone,
              name: `on a phone, scrolled ${Math.round((i / 3) * 100)} %`,
              then: GO(i / 3),
            });
        }),
      );
    for (const w of words
      .sort((a, b) => b.share + b.restless / 30 - a.share - a.restless / 30)
      .filter((w, i, all) => all.findIndex((o) => o.text === w.text) === i)
      .slice(0, 6))
      problems.add(
        `"${w.text}" (${w.where}) ${w.share > 0.2 ? `can hardly be read: contrast ${w.contrast} on ${Math.round(w.share * 100)} % of its ground, ${w.need} is needed` : 'stands on a restless picture: move the thing or the words'}`,
      );
    if (cost.longest_freeze_ms > 100)
      problems.add(
        `a freeze of ${cost.longest_freeze_ms} ms: something is built while the page runs. Let every state be drawn once before the start, and never change the number of lights. (Is a large form or a long text coming into view there? Then it is the browser painting words for the first time, once: ours to know, hardly to change)`,
      );
    if (cost.slow_ms > 12)
      problems.add(`${cost.slow_ms} ms for slow pictures at 1920 x 1080; 8 leaves room for weaker computers`);
    if (cost.draw_calls > 200) problems.add(`${cost.draw_calls} draw calls: merge what does not move`);
    shots.sort((a, b) => a.order - b.order);
    const wide = shots.filter((s) => !s.tall),
      tall = shots.filter((s) => s.tall),
      cols = game ? 2 : 3,
      w = 720,
      h = 450,
      high = Math.ceil(wide.length / cols) * h,
      rows = game ? 1 : 2,
      th = Math.floor(high / rows),
      tw = Math.round((th * 390) / 844);
    const put = [
      ...wide.map((s, i) => [s.png, w, h, (i % cols) * w, Math.floor(i / cols) * h]),
      ...tall.map((s, i) => [s.png, tw, th, cols * w + Math.floor(i / rows) * tw, (i % rows) * th]),
    ];
    await sharp({
      create: { width: cols * w + Math.ceil(tall.length / rows) * tw, height: high, channels: 3, background: '#000' },
    })
      .composite(
        await Promise.all(
          put.map(async ([png, a, b, left, top]) => ({ input: await sharp(png).resize(a, b).toBuffer(), left, top })),
        ),
      )
      .webp({ quality: 86 })
      .toFile(sheet);
    return {
      address,
      kind: game ? 'game' : 'website',
      ...cost,
      sheet: path.resolve(sheet),
      status: problems.size ? 'needs_work' : 'ok',
      problems: [...problems],
    };
  } finally {
    await Promise.all(eyes.map((e) => e.close()));
  }
}
