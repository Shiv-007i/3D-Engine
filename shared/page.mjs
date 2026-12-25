// node cli.mjs page <folder>      makes index.html and style.css of a scroll website out of <folder>/page.json: short words in, a finished page out (phone, keyboard, screen readers, reduced motion, readable words)
// page.json   { title, about, mark, colour: '#first ground', ink: '#ink', cta: ['Order', '#order'], head: ['Font Name', 'file.woff2', 400],
//     text: ['Font Name', ['regular.woff2', 'bold.woff2'] or 'one.woff2'], round: 12, big: 1 (size of headings),
//   sections: [{ id, shot, h, p, side: 'left' | 'right' | 'middle' | 'foot' | 'top', button: 'words', idb: 'id of the button', html:
//       'anything of your own', form: true, long: 170 (height in % of the screen) }], foot: 'small words at the end', css: 'your own rules,
//       added last' }
// main.js stays yours: createStage with the same shots. --ground and --ink are the colours; set them in update() (now.ground, now.ink) and
//     everything follows
import fs from 'node:fs';
import path from 'node:path';
const esc = (t) =>
  String(t)
    .replace(/&(?!\w+;)/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/"/g, '&quot;');
export function page(site) {
  const dir = path.resolve(site),
    file = path.join(dir, 'page.json');
  if (!fs.existsSync(file)) throw new Error(`page: ${file.replace(/\\/g, '/')} does not exist`);
  const d = JSON.parse(fs.readFileSync(file, 'utf8'));
  for (const k of ['title', 'about', 'mark', 'colour', 'ink', 'head', 'text', 'sections'])
    if (!d[k]) throw new Error(`page: page.json needs ${k}`);
  // these stand inside attributes and CSS as they are
  for (const v of [
    d.lang,
    d.colour,
    d.ink,
    d.cta?.[1],
    d.head,
    d.text,
    d.sections.map((s) => [s.id, s.shot, s.side, s.long, s.idb]),
  ].flat(3))
    if (/["'<>;{}]/.test(String(v ?? ''))) throw new Error(`page: page.json has a sign that cannot stand there: ${v}`);
  const [head, headFile, headWeight = 400] = d.head,
    [text, files] = d.text,
    [plain, bold] = [files].flat(),
    big = d.big ?? 1,
    sections = d.sections.map((s, i) => {
      const tag = s.form ? 'form' : 'div',
        h = i ? 'h2' : 'h1';
      return `  <section${s.id ? ` id="${s.id}"` : ''} data-shot="${s.shot}"${s.long ? ` style="min-height:${s.long}vh"` : ''}><${tag} class="say ${s.side ?? 'left'}"${s.form ? ' novalidate' : ''}><${h}>${esc(s.h)}</${h}>${s.p ? `<p>${esc(s.p)}</p>` : ''}${s.html ?? ''}${s.button ? `<button class="act" type="${s.form ? 'submit' : 'button'}"${s.idb ? ` id="${s.idb}"` : ''}>${esc(s.button)}</button>` : ''}</${tag}></section>`;
    });
  fs.writeFileSync(
    path.join(dir, 'index.html'),
    `<!doctype html>
<html lang="${d.lang ?? 'en'}">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(d.title)}</title><meta name="description" content="${esc(d.about)}"><meta name="theme-color" content="${d.colour}">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='9' fill='${encodeURIComponent(d.ink)}'/%3E%3Ccircle cx='16' cy='16' r='8' fill='${encodeURIComponent(d.colour)}'/%3E%3C/svg%3E">
<link rel="preload" href="fonts/${headFile}" as="font" type="font/woff2" crossorigin><style>html{background:${d.colour}}</style><link rel="stylesheet" href="style.css">
</head>
<body>
${d.cta ? `<a class="skip" href="${d.cta[1]}">Skip to: ${esc(d.cta[0])}</a>\n` : ''}<canvas id="scene" aria-hidden="true"></canvas>
<header><a class="mark" href="#top">${esc(d.mark)}</a>${d.cta ? `<nav aria-label="Main"><a class="cta" href="${d.cta[1]}">${esc(d.cta[0])}</a></nav>` : ''}</header>
<main>
${sections.join('\n')}
</main>
${d.foot ? `<footer>${esc(d.foot)}</footer>\n` : ''}<script type="module" src="main.js"></script>
</body>
</html>
`,
  );
  const face = (name, f, w) =>
    `@font-face{font-family:'${name}';src:url(fonts/${f}) format('woff2');font-weight:${w};font-display:swap}`;
  fs.writeFileSync(
    path.join(dir, 'style.css'),
    `/* made by "agent-3d page ${path.basename(dir)}" from page.json; change it there */
${face(head, headFile, headWeight)}${face(text, plain, bold ? 500 : '100 900')}${bold ? face(text, bold, 700) : ''}
:root{--ink:${d.ink};--ground:${d.colour};--round:${d.round ?? 12}px;--edge:clamp(20px,5vw,88px);font:500 20px/1.5 '${text}',system-ui,sans-serif;color:var(--ink);scroll-behavior:smooth}*{box-sizing:border-box}body{margin:0;overflow-x:hidden}canvas{position:fixed;inset:0;width:100%;height:100%;z-index:0}main{position:relative;z-index:2;pointer-events:none}a,button,input,select,label,fieldset{pointer-events:auto}
header{position:fixed;inset:0 0 auto;z-index:4;display:flex;justify-content:space-between;align-items:center;padding:22px var(--edge);color:var(--ink);pointer-events:none}header a{color:inherit;text-decoration:none}.mark{font:${headWeight} 30px/1 '${head}',Georgia,serif}.mark,.cta{white-space:nowrap}.cta{font-weight:700;background:var(--ink);color:var(--ground)!important;padding:13px 20px;border-radius:var(--round);transition:transform .25s cubic-bezier(.16,1,.3,1)}.cta:hover{transform:translateY(-2px)}
section{min-height:170vh;padding:0 var(--edge)}.say{position:sticky;top:0;min-height:100vh;display:flex;flex-direction:column;justify-content:center;align-items:flex-start;gap:24px;width:min(36rem,42vw);color:var(--ink)}.right{margin-left:auto}.middle{width:auto;align-items:center;text-align:center}.foot{justify-content:flex-end;padding-bottom:8vh}.top{width:auto;align-items:center;text-align:center;justify-content:flex-start;padding-top:15vh}h1,h2{margin:0;font:${headWeight} clamp(${Math.round(48 * big)}px,${(6.6 * big).toFixed(1)}vw,${Math.round(124 * big)}px)/1 '${head}',Georgia,serif;letter-spacing:-.02em;text-wrap:balance}h2{font-size:clamp(${Math.round(42 * big)}px,${(5.2 * big).toFixed(1)}vw,${Math.round(96 * big)}px)}p{margin:0;max-width:30ch;font-size:clamp(19px,1.5vw,24px);text-wrap:pretty}section:last-child{min-height:112vh}
.act{border:0;border-radius:var(--round);background:var(--ink);color:var(--ground);font:700 20px/1.1 '${text}',sans-serif;padding:20px 26px;cursor:pointer;transition:transform .2s cubic-bezier(.16,1,.3,1),opacity .2s;touch-action:manipulation}.act:hover{transform:translateY(-2px)}.act:active{transform:scale(.97)}.act:disabled{opacity:.55;cursor:default;transform:none}.soft{background:color-mix(in srgb,var(--ink) 13%,transparent);color:var(--ink)}.row{display:flex;gap:10px;flex-wrap:wrap}[role=status]{font-weight:700;min-height:1.5em;max-width:36ch}
input:not([type=radio],[type=checkbox],[type=range]),select{width:100%;min-height:54px;padding:0 16px;border:2px solid var(--ink);border-radius:var(--round);background:transparent;color:var(--ink);font:500 19px/1.2 '${text}',sans-serif}label{font-weight:700}fieldset{border:0;margin:0;padding:0;min-width:0}legend{font-weight:700;padding:0;margin-bottom:9px}legend span{margin-left:.5em;font-weight:500}.choice+.choice{margin-top:16px}.choice-row{display:flex;gap:10px;flex-wrap:wrap}.choice-option{position:relative;cursor:pointer}.choice-option input{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:pointer}.choice-swatch{display:block;width:48px;height:48px;border-radius:50%;box-shadow:inset 0 0 0 1.5px color-mix(in srgb,var(--ink) 40%,transparent)}input:checked+.choice-swatch{box-shadow:0 0 0 3px var(--ground),0 0 0 6px var(--ink)}input:focus-visible+.choice-swatch{outline:3px solid var(--ink);outline-offset:8px}.choice-name{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
footer{position:relative;z-index:2;padding:0 var(--edge) 20px;font-size:15px;color:var(--ink)}:focus-visible{outline:3px solid var(--ink);outline-offset:3px;border-radius:8px}.skip{position:fixed;left:-999px;top:12px;z-index:9;background:var(--ink);color:var(--ground);padding:12px 18px}.skip:focus{left:12px}
@supports (animation-timeline:view()){section{view-timeline:--part}.say{animation:leave linear both;animation-timeline:--part;animation-range:exit 3% exit 24%}@keyframes leave{to{opacity:0}}section:last-child .say{animation:none}}
@media (max-width:800px){header{padding:16px var(--edge)}.mark{font-size:24px}.cta{font-size:17px;padding:12px 15px}.say{width:auto;margin:0;justify-content:flex-end;padding-bottom:6vh;gap:13px}.top{justify-content:flex-start;padding-bottom:0}h1{font-size:${(14 * big).toFixed(1)}vw}h2{font-size:${(12 * big).toFixed(1)}vw}.choice-swatch{width:44px;height:44px}.act{padding:18px 20px;font-size:18px}}
@media (prefers-reduced-motion:reduce){html{scroll-behavior:auto}*{transition-duration:.01s!important}}
${d.css ?? ''}
`,
  );
  return { status: 'ok', wrote: ['index.html', 'style.css'], sections: d.sections.length };
}
