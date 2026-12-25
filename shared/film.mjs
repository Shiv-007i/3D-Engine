// node cli.mjs film <address> <out.mp4> [seconds=15] [from=0] [fps=60] [size=1920x1080] [scroll=0:0,3:0,12:1] [blur=1] [music=file]      a real film of any website, game or scene, picture by picture
// The page gets a clock of its own: it only goes on when a picture has been taken. So every picture is right and evenly spaced, however
//     slow this computer is.
// blur: 6 or 8 for the finished film: so many moments are taken for each picture and laid over each other while the shutter is half open,
//     as in a real camera. Without it films from code look like code.
// A page that has window.film = { length, seek(t) } (see runtime/timeline.js) is asked for each moment; any other page simply lives on by
//     itself. scroll: second:part of the way down, joined smoothly.
import { spawn } from 'node:child_process';
import path from 'node:path';
import sharp from 'sharp';
import { openEye } from './photo.mjs';

const CLOCK = `(()=>{let now=0,id=0;const start=Date.now(),frames=new Map(),timers=new Map(),RealDate=Date,later=window.setTimeout.bind(window);window.__real={later,raf:window.requestAnimationFrame.bind(window)};let held=false;
  const pn=performance.now.bind(performance);performance.now=()=>held?now:pn();Date.now=()=>held?start+now:RealDate.prototype.getTime.call(new RealDate());
  const raf=window.requestAnimationFrame.bind(window),caf=window.cancelAnimationFrame.bind(window),st=window.setTimeout.bind(window),ct=window.clearTimeout.bind(window),si=window.setInterval.bind(window),ci=window.clearInterval.bind(window);
  window.requestAnimationFrame=f=>{const i=++id+1e6;frames.set(i,f);if(!held)raf(t=>{if(!held&&frames.delete(i))f(performance.now())});return i};window.cancelAnimationFrame=i=>{frames.delete(i);caf(i)};
  window.setTimeout=(f,ms=0,...a)=>{if(typeof f!=='function')return st(f,ms);const i=++id+2e6;timers.set(i,{f:()=>f(...a),at:(held?now:pn())+ms});st(()=>{if(!held&&timers.has(i)){timers.delete(i);f(...a)}},ms);return i};window.clearTimeout=i=>{timers.delete(i);ct(i)};
  window.setInterval=(f,ms=0,...a)=>{const i=++id+3e6,again=()=>{timers.set(i,{f:()=>{f(...a);if(timers.has(i))again()},at:performance.now()+Math.max(4,ms)})};again();const r=si(()=>{if(!held&&timers.has(i))f(...a)},ms);timers.get(i).r=r;return i};window.clearInterval=i=>{timers.delete(i)};
  window.__hold=()=>{now=pn();held=true};
  window.__step=ms=>{const goal=now+ms;for(let n=0;n<500;n++){let first=null;for(const[i,t]of timers)if(t.at<=goal&&(!first||t.at<first[1].at))first=[i,t];if(!first)break;timers.delete(first[0]);now=Math.max(now,first[1].at);first[1].f()}now=goal;const list=[...frames.values()];frames.clear();for(const f of list)f(now);for(const a of document.getAnimations()){if(a.__at===undefined){a.__at=(a.currentTime??0);a.pause()}a.__at+=ms*(a.playbackRate||1);const end=a.effect?.getComputedTiming().endTime??Infinity;if(a.__at>=end)a.finish();else a.currentTime=a.__at}}})()`;

export async function film(
  address,
  out,
  { seconds = 15, fps = 60, size = '1920x1080', scroll = '', music = '', quality = 16, from = 0, blur = 1 } = {},
) {
  const [width, height] = String(size).split('x').map(Number);
  if (!(width > 0 && height > 0 && width % 2 === 0 && height % 2 === 0))
    throw new Error(`film: size is width x height in even numbers, for example 1920x1080, not ${size}`);
  const eye = await openEye(),
    begin = Date.now(),
    keys = scroll
      ? String(scroll)
          .split(',')
          .map((k) => k.split(':').map(Number))
      : null;
  let maker = null;
  try {
    const page = await eye.open(address, {
        width,
        height,
        before: CLOCK,
        ready: 'window.ready||(document.readyState==="complete"&&performance.now()>7000)',
        patience: 40,
      }),
      own = await page.run('window.film?window.film.length:0');
    const length = own ? Math.min(+seconds || own, own - from) : +seconds,
      many = Math.max(1, Math.round(blur)),
      open = Math.max(1, Math.round(many / 2)),
      count = Math.round(length * fps),
      sound = music ? ['-i', music, '-c:a', 'aac', '-b:a', '192k', '-shortest'] : [];
    maker = spawn(
      process.env.FFMPEG ?? 'ffmpeg',
      [
        '-y',
        '-loglevel',
        'error',
        '-f',
        'image2pipe',
        '-c:v',
        'mjpeg',
        '-framerate',
        String(fps * (many > 1 ? open : 1)),
        '-i',
        '-',
        ...sound,
        '-c:v',
        'libx264',
        '-preset',
        'slow',
        '-crf',
        String(quality),
        '-pix_fmt',
        'yuv420p',
        '-vf',
        `${many > 1 ? `tmix=frames=${open},select='eq(mod(n+1,${open}),0)',setpts=N/(${fps}*TB),` : ''}scale=out_color_matrix=bt709:out_range=tv`,
        '-r',
        String(fps),
        '-colorspace',
        'bt709',
        '-color_primaries',
        'bt709',
        '-color_trc',
        'bt709',
        '-movflags',
        '+faststart',
        out,
      ],
      { stdio: ['pipe', 'ignore', 'pipe'] },
    );
    let trouble = '';
    maker.stderr.on('data', (d) => (trouble += d));
    const done = new Promise((r, j) => {
      maker.on('error', () => j(new Error('film needs ffmpeg: https://ffmpeg.org (or set FFMPEG to its path)')));
      maker.on('close', (code) => (code ? j(new Error(`ffmpeg: ${trouble.slice(-400)}`)) : r()));
    });
    // without ffmpeg, or when it stops, writing to it fails: done says why
    let stopped = false;
    done.catch(() => (stopped = true));
    maker.stdin.on('error', () => {});
    await page.run('window.__hold();window.__same=1');
    const soon = (work, what) => {
      let late;
      return Promise.race([
        work,
        new Promise((_, j) => {
          late = setTimeout(() => j(new Error(`film: ${what}`)), 40000);
        }),
      ]).finally(() => clearTimeout(late));
    };
    if (!own)
      for (let t = 0; t < from; t += 1 / 30)
        await page.run(`window.__step(${1000 / 60});window.__step(${1000 / 60});1`); // from: a game or page lives through this time unseen
    const looks = [],
      every = Math.max(1, Math.floor(count / 12)),
      ease = (k) => k * k * k * (k * (k * 6 - 15) + 10),
      at = (t) => {
        let i = 0;
        while (i < keys.length - 2 && t > keys[i + 1][0]) i++;
        const [a, b] = [keys[i], keys[i + 1] ?? keys[i]];
        return a[1] + (b[1] - a[1]) * ease(Math.min(1, Math.max(0, (t - a[0]) / Math.max(0.001, b[0] - a[0]))));
      };
    // with blur the shutter is open for the first half of every picture and closed for the second
    for (let i = 0; i < count; i++)
      for (let j = 0; j < (many > 1 ? open : 1); j++) {
        const at0 = (i + j / many) / fps,
          t = from + at0,
          step =
            many === 1 ? 1000 / fps : j ? 1000 / fps / many : i ? (1000 / fps) * (1 - (open - 1) / many) : 1000 / fps;
        if (keys)
          await page.run(
            `scrollTo({top:(document.documentElement.scrollHeight-innerHeight)*${at(at0)},behavior:'instant'});1`,
          );
        await page.run(
          own
            ? `Promise.resolve(window.film.seek(${t})).then(()=>1)`
            : `for(let n=Math.ceil(${step}/17),i=0;i<n;i++)window.__step(${step}/n);1`,
        );
        // games never take a step longer than about 1/20 s: long ones are cut into small ones above
        if (i % 15 === 0 && !j && !(await page.run('window.__same===1')))
          throw new Error(
            `film: the page was loaded anew at second ${at0.toFixed(1)}. Do not change its files while it is filmed, or film the built page`,
          );
        const { data } = await soon(
            page.say('Page.captureScreenshot', { format: 'jpeg', quality: 96, optimizeForSpeed: true }),
            'no picture for 40 seconds; was the page loaded anew?',
          ),
          jpg = Buffer.from(data, 'base64');
        if (stopped) await done;
        if (!maker.stdin.write(jpg)) await Promise.race([new Promise((r) => maker.stdin.once('drain', r)), done]);
        if (!j && i % every === 0 && looks.length < 12) looks.push(jpg);
      }
    maker.stdin.end();
    await done;
    const w = 480,
      h = Math.round((w * height) / width),
      sheet = out.replace(/\.\w+$/, '') + '_sheet.webp'; // twelve moments, to be looked at: a film nobody looked at is not finished
    await sharp({ create: { width: w * 4, height: h * 3, channels: 3, background: '#000' } })
      .composite(
        await Promise.all(
          looks.map(async (b, i) => ({
            input: await sharp(b).resize(w, h).toBuffer(),
            left: (i % 4) * w,
            top: Math.floor(i / 4) * h,
          })),
        ),
      )
      .webp({ quality: 84 })
      .toFile(sheet);
    await page.close();
    return {
      film: path.resolve(out),
      sheet: path.resolve(sheet),
      seconds: +length.toFixed(2),
      fps,
      size,
      made_in_s: Math.round((Date.now() - begin) / 1000),
      status: page.errors.length ? 'needs_work' : 'ok',
      problems: page.errors,
    };
  } finally {
    maker?.kill();
    await eye.close();
  }
}
