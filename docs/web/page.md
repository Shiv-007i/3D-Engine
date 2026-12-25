# Websites: how the page is built

```
agent-3d site                    look at the template "product": a tea bowl, five pictures, made of code alone
agent-3d site machine            a machine: 193 parts that run, come apart and close, seven pictures
agent-3d site playground         a playground: throw, lift and break painted things, five places
agent-3d site character           another: a figure in moving clothes, six pictures
agent-3d new site my_shop        copy the bowl into your project; then: npm install, npm run dev
agent-3d new site my_hero character
```

## The method

**An ordinary page, with a fixed picture behind it.** The page scrolls as every page does. The 3D picture stands still behind the text, and scrolling moves its camera from one resting place to the next. 8 of 12 award sites that were measured move the camera this way.

```html
<canvas id="scene"></canvas>
<section data-shot="hero"> <h1>...</h1> </section>
<section data-shot="cloth"> ... </section>
```
```js
const stage = createStage({ canvas, update, shots: {
  hero:  { eye: [0, 0.95, 4.9], look: [0, 0.94, 0], lens: 28, turn: 0,   ground: '#231d2b' },
  cloth: { eye: [0, 1.4, 1.45], look: [0, 1.3, 0],  lens: 34, turn: 0.7, ground: '#8f2222', side: 'left' },
} });
```

[`stage.js`](../../runtime/stage.js) does the rest: blends camera and colours, stands still while people read, answers the pointer, makes room for the text on the `side` you name, moves the subject up on phones, jumps cleanly when a menu link is clicked, lowers the sharpness if the computer is slow, and cuts instead of flying for people who asked for less motion. What you move in `update()` goes on: keep it small when `stage.calm` is true.

**Order of work (ours).** 1. All text in HTML, readable without any 3D. 2. The shots as still pictures: `?still=cloth` shows one. Photograph them all, on laptop and phone, and only go on when each is good alone. 3. Then the movement between them. 4. Poster, speed, `visit`.

## A thing that comes apart

[`templates/machine`](../../templates/machine/watch.js) shows how (ours):
- **Every part knows three things:** its place, where it flies, and on which part of the way it travels. One number, `apart`, moves them all; scrolling only changes that number.
- **An order that makes sense:** cover, small things on top, screws (they turn while they come out), then what they held. Never all at once: that looks like an accident.
- **Keep a line.** Parts of one axle stay on one line, like beads; loose small things may scatter.
- Leave 0.1 to 0.2 of the way between neighbours, so that the eye can follow.
- **Many of the same in one go:** screws, links and jewels are `InstancedMesh`. The watch takes 57 draws instead of 231; with its shadow twice that.
- Bring a few parts back together in the middle of the page, near and working. That is what people remember.
- **Real metal** needs three things: long bright windows to mirror (`createStudio`, mood `jewel`, `sharp: 512`), a thin sloped edge on every part, and brushed lines that follow the shape (`anisotropy`).

## Physics on a page

[`templates/playground`](../../templates/playground/main.js) is the pattern (ours):
- **Everything sleeps until it is touched.** A street full of things then costs nothing.
- **Say in one line what the hand can do,** and let the pointer show it: a cross, an open hand, a closed one. On a phone a tap throws; pulling stays scrolling.
- Never catch the scroll wheel. Never start a pull on a button or a link.
- **A thing breaks when its speed changes too suddenly,** not when it is merely touched. 4 m/s for a pot, 5 for a crate.
- Old pieces shrink away when there are more than 150; phones 70.
- A button that puts everything back.
- Test with one page open: browsers slow hidden pages down to one picture a second, and physics with them.

## Scrolling

- **Never take scrolling over.** In a study by the Nielsen Norman Group most people were lost when a page did: they clicked away, reloaded, or grabbed the scroll bar. On phones it was worse.
- Never turn down into sideways.
- The camera rests at each picture for a quarter of the way on both sides. Without rest, nobody can read.
- One or two turns of the wheel must show a change. People complain of tired fingers by the second scene.
- Menu links **cut** behind a short veil. Flying past four scenes makes people ill.
- Menu always reachable: it is the way out.

## Text over a picture

- Big text 3 : 1, small text 4.5 : 1 against what is behind it, at its **worst** place. A veil of about 30 % of the ground colour helps most; a study found it and blurring the best of all means.
- Body 16 to 20 px, lines of 45 to 90 letters, line height 1.5 to 1.65. Headlines may go to 10 % of the screen's width, line height 0.95.
- One size for each job, four or five sizes in all.
- Text never lies over a face or over the thing for sale. On a phone, thing above, text below.
- Letters stay HTML. In the canvas they cannot be found, read aloud, copied or translated.

## Loading

1. HTML, colours and a poster: under 100 KB. The poster is a real photo of the first shot: `agent-3d poster <folder>`.
2. The first model. Everything else comes later or when it is scrolled to.
3. Warm the shaders before the poster goes (`compileAsync`), otherwise the first scroll stops. One maker measured 2.7 s from a single large shader.
4. Models: meshopt, pictures WebP inside; for many or large pictures KTX2, which also saves graphics memory. Our pipelines pack this way.
5. No 3D possible? The poster stays, the page works.

## Effects: how, and when not

| Effect | How | Leave it if |
|---|---|---|
| the thing turns while you scroll | a number `turn` in every shot | it turns back and forth: only ever onward |
| things move with the pointer | `lean` in `createStage`, 2 to 5 cm | it makes you miss a button |
| one picture melts into another | two pictures and a noise picture in one small shader, one number from 0 to 1 | more than one is on the screen |
| a window to another picture round the pointer | distance to the pointer, soft edge, noise on the edge ([explained](https://crazyui.com/guides/liquid-cursor-reveal)) | it hides text, or the page is for phones |
| from page to page | the browser's own [View Transitions](https://developer.mozilla.org/en-US/docs/Web/API/View_Transition_API) | |
| a film that runs with scrolling | 100 to 200 WebP pictures on a canvas; draw only when the number changes | live 3D weighs less: it usually does |
| a real place, scanned | [Spark](https://github.com/sparkjsdev/spark) and a splat file (Oryzo's: 3.1 MB) | you need to change its light |
| film grain, vignette, soft glow | `createLook(renderer, { style: 'film' })`, one pass, 0.7 ms (ours) | it is visible as an effect |

**Libraries:** none are needed for this. Lenis (smooth wheel) and GSAP (timelines) are good and well known; take them if a client's site has them already. For GSAP read the licence note in [all repos](../repos.md).

## WebGPU?

Stay with `WebGLRenderer` for client work. 29 of 32 award sites with Three.js do. WebGPU is worth it for hundreds of thousands of moving things; one report found it twice as slow with many separate meshes.

Sources: [scrolljacking study](https://www.nngroup.com/articles/scrolljacking-101/), [text over busy pictures](https://applylab.org/assets/pdf/Sawyer_Ergo_2020.pdf), [line length](https://practicaltypography.com/line-length.html), [measured sites](https://dappasol.com/guides/award-winning-websites/), [a shop as a world](https://world.irisli.dev), [film by scrolling](https://dev.to/sagarparmarr/genx-from-childhood-flipbooks-to-premium-scroll-animation-1j4).
