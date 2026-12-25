// node cli.mjs visit <address>     a strict visitor for a website with 3D: laptop, slow phone, no motion, no 3D. Give it the finished build, not the dev server.
// The limits are Google's for a good page (largest thing seen within 2.5 s, nothing jumps by more than 0.1) and what measured award sites
//     keep (docs/web/numbers.md).
import { openEye } from './photo.mjs';

const WATCH = `window.__seen={lcp:0,cls:0,long:0};try{new PerformanceObserver(l=>{for(const e of l.getEntries())__seen.lcp=e.startTime}).observe({type:'largest-contentful-paint',buffered:true});new PerformanceObserver(l=>{for(const e of l.getEntries())if(!e.hadRecentInput)__seen.cls+=e.value}).observe({type:'layout-shift',buffered:true});new PerformanceObserver(l=>{for(const e of l.getEntries())__seen.long=Math.max(__seen.long,e.duration)}).observe({type:'longtask',buffered:true})}catch{}`;
// scrolls the whole page as a wheel does, down and up, and writes down how long every picture took
const SCROLL = `const sleep=ms=>new Promise(r=>setTimeout(r,ms)),times=[];let on=true,last=performance.now();const tick=t=>{times.push(t-last);last=t;if(on)requestAnimationFrame(tick)};requestAnimationFrame(tick);
  const far=document.documentElement.scrollHeight-innerHeight,steps=Math.min(140,Math.ceil(far/90)),down=[];for(let i=0;i<=steps;i++){scrollTo({top:far*i/steps,behavior:'instant'});await sleep(24)}down.push(Math.round(scrollY));for(let i=steps;i>=0;i--){scrollTo({top:far*i/steps,behavior:'instant'});await sleep(16)}
  on=false;times.shift();const s=[...times].sort((a,b)=>a-b);window.__scroll={pictures:s.length,middle:+s[Math.floor(s.length/2)].toFixed(1),slowest_percent:+s[Math.floor(s.length*.99)].toFixed(1),over50:times.filter(t=>t>50).length,reached:down[0]>=far-2,screens:+(document.documentElement.scrollHeight/innerHeight).toFixed(1)}`;
const PAGE = `(()=>{const q=s=>[...document.querySelectorAll(s)],vis=e=>{const c=getComputedStyle(e);return c.display!=='none'&&c.visibility!=='hidden'};return{title:document.title,lang:document.documentElement.lang,description:!!document.querySelector('meta[name=description]'),h1:q('h1').length,words:document.body.innerText.trim().split(/\\s+/).length,wide:document.documentElement.scrollWidth-innerWidth,noalt:q('img:not([alt])').length,nameless:q('button,a[href]').filter(e=>vis(e)&&!(e.innerText.trim()||e.getAttribute('aria-label')||e.querySelector('img[alt]:not([alt=""])'))).length,small:q('p,li,a,button,label,dd').filter(e=>vis(e)&&e.innerText.trim()&&parseFloat(getComputedStyle(e).fontSize)<13).length,seen:window.__seen,scroll:window.__scroll}})()`;

export async function visit(url) {
  const eye = await openEye(),
    problems = [],
    out = { address: url },
    bad = (t) => problems.push(t),
    base = { before: WATCH, ask: PAGE, settle: 1200 };
  const no3d = `const g=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(k,...a){return /webgl|webgpu/.test(k)?null:g.call(this,k,...a)};${WATCH}`;
  try {
    const laptop = await eye.photo(url, { ...base, then: `await new Promise(r=>setTimeout(r,2500));${SCROLL}` }),
      v = laptop.value;
    if (!v?.scroll) throw new Error(`visit: the page did not start. ${laptop.errors.join('; ')}`.trim());
    const phone = await eye.photo(url, {
        ...base,
        width: 390,
        height: 844,
        ratio: 2,
        phone: true,
        slow: { megabits: 9.6, delay: 60, cpu: 4 },
        settle: 5000,
      }),
      p = phone.value;
    const [calm, flat] = await Promise.all([
      eye.photo(url, { ...base, calm: true, then: 'scrollTo(0,innerHeight*1.5)' }),
      eye.photo(url, { ...base, before: no3d, settle: 3000 }),
    ]);
    out.laptop = {
      megabytes: laptop.megabytes,
      screens: v.scroll.screens,
      picture_ms: v.scroll.middle,
      slowest_percent_ms: v.scroll.slowest_percent,
      freezes_over_50_ms: v.scroll.over50,
    };
    out.slow_phone = {
      megabytes: phone.megabytes,
      largest_seen_s: +(p.seen.lcp / 1000).toFixed(2),
      jumps: +p.seen.cls.toFixed(3),
      longest_block_ms: Math.round(p.seen.long),
    };
    out.words = v.words;
    for (const [n, s] of [
      ['laptop', laptop],
      ['phone', phone],
      ['no motion', calm],
      ['no 3D', flat],
    ])
      for (const e of s.errors) if (!(n === 'no 3D' && /webgl|context/i.test(e))) bad(`${n}: ${e}`);
    if (laptop.megabytes > 10)
      bad(`${laptop.megabytes} MB on the first visit; good sites stay under 10, the best under 5`);
    if (p.seen.lcp > 2500)
      bad(
        `slow phone: the largest thing appears after ${(p.seen.lcp / 1000).toFixed(1)} s, 2.5 is the limit: show a poster first`,
      );
    if (p.seen.cls > 0.1) bad(`things jump while loading (${p.seen.cls.toFixed(2)}, limit 0.1): give images a size`);
    if (v.scroll.over50 > 3) bad(`${v.scroll.over50} freezes over 50 ms while scrolling`);
    if (v.scroll.middle > 20) bad(`${v.scroll.middle} ms for a picture while scrolling, 17 is smooth`);
    if (!v.scroll.reached) bad('the page cannot be scrolled to its end by ordinary scrolling');
    for (const [n, x] of [
      ['laptop', v],
      ['phone', p],
    ]) {
      if (x.wide > 1) bad(`${n}: the page is ${x.wide} px wider than the screen`);
      if (x.small) bad(`${n}: ${x.small} texts under 13 px`);
    }
    if (v.h1 !== 1) bad(`${v.h1} main headings, one is right`);
    if (!v.lang) bad('no language on <html>');
    if (!v.description) bad('no description for search engines');
    if (v.noalt) bad(`${v.noalt} pictures without alt`);
    if (v.nameless) bad(`${v.nameless} links or buttons without a name`);
    if (flat.value.words < v.words * 0.9 || v.words < 40)
      bad(`without 3D only ${flat.value.words} of ${v.words} words are on the page: text belongs in HTML`);
    return { ...out, status: problems.length ? 'needs_work' : 'ok', problems };
  } finally {
    await eye.close();
  }
}
