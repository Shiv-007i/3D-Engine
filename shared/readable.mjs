// Words with a thick edge of their own (text-stroke with paint-order: stroke fill) are signs: they are read anywhere and left out.
// Can the words be read? Photographs the page once without its words and compares the colour of every text with what really lies behind it,
//     3D picture included.
// Used by judge. Words that are blended with the picture (mix-blend-mode) change their colour by themselves and are left out. Limits of
//     WCAG 2.2: 4.5 for text, 3 for large text (24 px, or 19 px bold). A text is named when more than a fifth of its ground is too close to
//     its colour, or when light and dark change so much behind it that the eye has to search
import sharp from 'sharp';

const TEXTS = `(()=>{const out=[],walk=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n;while((n=walk.nextNode())){const t=n.textContent.replace(/\\s+/g,' ').trim();if(t.length<2)continue;const e=n.parentElement,s=getComputedStyle(e);if(s.visibility==='hidden'||s.display==='none'||/^(SCRIPT|STYLE|NOSCRIPT|TITLE)$/.test(e.tagName))continue;let o=1,inert=false,clip=[0,0,innerWidth,innerHeight];for(let p=e;p;p=p.parentElement){const c=getComputedStyle(p);o*=+c.opacity;if(p.inert||c.mixBlendMode!=='normal')inert=true;if(c.overflow!=='visible'&&p!==document.body&&p!==document.documentElement){const b=p.getBoundingClientRect();clip=[Math.max(clip[0],b.left),Math.max(clip[1],b.top),Math.min(clip[2],b.right),Math.min(clip[3],b.bottom)]}}if(o<.5||inert)continue;
  const r=document.createRange();r.selectNodeContents(n);for(const b of r.getClientRects()){const x=Math.max(b.left,clip[0]),y=Math.max(b.top,clip[1]),w=Math.min(b.right,clip[2])-x,h=Math.min(b.bottom,clip[3])-y;if(w<12||h<b.height*.7||h<6)continue;const was=e.style.pointerEvents;e.style.pointerEvents='auto';const top=document.elementFromPoint(x+w/2,y+h/2);e.style.pointerEvents=was;if(top&&!(top===e||e.contains(top)||top.contains(e))&&getComputedStyle(top).pointerEvents!=='none')continue;const stroke=parseFloat(s.webkitTextStrokeWidth)||0;if(stroke>=parseFloat(s.fontSize)*.08&&/stroke/.test(s.paintOrder)&&s.webkitTextStrokeColor!==s.color)continue;const m=s.color.match(/[\\d.]+/g).map(Number);out.push({t:t.slice(0,44),x,y,w,h,c:m.slice(0,3),a:(m[3]??1)*o,px:parseFloat(s.fontSize),bold:+s.fontWeight>=700,shade:s.textShadow!=='none'})}}return out})()`;
const HIDE = `(()=>{const s=document.createElement('style');s.id='__nowords';s.textContent='*,*::before,*::after{color:transparent!important;text-shadow:none!important;-webkit-text-fill-color:transparent!important;transition:none!important;animation-play-state:paused!important}';document.documentElement.append(s)})()`,
  SHOW = `document.getElementById('__nowords')?.remove()`;
const lin = (v) => {
    v /= 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  },
  bright = (r, g, b) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b),
  contrast = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);

// page: from openEye().open(). Gives the lines that cannot be read well: [{ text, contrast, share }], worst first
export async function readable(page) {
  const texts = await page.run(TEXTS);
  if (!texts?.length) return [];
  await page.run(HIDE);
  await new Promise((r) => setTimeout(r, 90));
  const { data } = await page.say('Page.captureScreenshot', { format: 'png' });
  await page.run(SHOW);
  const wide = await page.run('innerWidth'),
    { data: px, info } = await sharp(Buffer.from(data, 'base64'))
      .removeAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true }),
    k = info.width / wide,
    found = new Map();
  for (const t of texts) {
    const need = t.px >= 24 || (t.px >= 18.6 && t.bold) ? 3 : 4.5,
      list = [],
      tone = [];
    for (let y = 0; y < 7; y++)
      for (let x = 0; x < 24; x++) {
        const i =
            (Math.min(info.height - 1, Math.floor((t.y + (t.h * (y + 0.5)) / 7) * k)) * info.width +
              Math.min(info.width - 1, Math.floor((t.x + (t.w * (x + 0.5)) / 24) * k))) *
            3,
          [r, g, b] = [px[i], px[i + 1], px[i + 2]],
          c = t.c.map((v, n) => v * t.a + [r, g, b][n] * (1 - t.a));
        list.push(contrast(bright(...c), bright(r, g, b)));
        tone.push(116 * Math.cbrt(Math.max(bright(r, g, b), 0.0089)) - 16);
      }
    const mean = tone.reduce((a, b) => a + b, 0) / tone.length,
      restless = Math.sqrt(tone.reduce((a, b) => a + (b - mean) ** 2, 0) / tone.length); // how much light and dark change behind the words, in steps of 100 between black and white
    list.sort((a, b) => a - b);
    const share = list.filter((c) => c < (t.shade ? need * 0.8 : need)).length / list.length;
    if (share > 0.2 || restless > 11) {
      const key = t.t,
        old = found.get(key),
        low = +list[Math.floor(list.length * 0.1)].toFixed(1);
      if (!old || share + restless / 30 > old.share + old.restless / 30)
        found.set(key, { text: t.t, contrast: low, need, share: +share.toFixed(2), restless: Math.round(restless) });
    }
  }
  return [...found.values()].sort(
    (a, b) => b.share * (b.need / b.contrast) + b.restless / 30 - a.share * (a.need / a.contrast) - a.restless / 30,
  );
}
