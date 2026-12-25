# Websites: numbers and checklist

`node cli.mjs visit <address>` checks most of this by itself: laptop, slow phone, no motion, no 3D. Give it the finished build (`npm run build`, `npm run preview`), not the dev server.

## Limits

| What | Good | Why |
|---|---|---|
| largest thing seen (LCP) | 2.5 s or less on a slow phone | Google's limit |
| answer to a click (INP) | 200 ms or less | Google's limit |
| things that jump (CLS) | 0.1 or less | Google's limit |
| first visit | under 5 MB; never over 10 | median of 12 award sites: 9.3 MB; a second dozen: 6.3 |
| JavaScript | under 1.7 MB | no site of that second dozen sent more |
| one picture | 16 ms; 33 ms on an old phone | |
| draw calls | under 100; phone under 60 (ours) | award sites mostly 15 to 90 |
| sharpness | at most 2 device pixels per pixel | above it nobody sees a difference, but the card does four times the work |
| shadow picture | 1024, 2048 at most; drawn once if nothing moves | |

Our examples, finished builds, on 25 December 2026. The bowl, made of code: **0.24 MB in all**. The watch with 193 moving parts: 0.28 MB, 6.9 ms a picture, no freeze while scrolling. The stall with physics: 0.33 MB, 6.9 ms with 215 pieces in the air. The figure: 1.9 MB after scrolling to the end, largest thing after 0.5 s on a slowed phone, nothing jumps, 6.9 ms a picture on a gaming laptop. Starting the 3D blocks a slowed phone for 0.3 s at the longest. It was 1.3 s until we looked: not the graphics card but the cloth, worked out in one piece before the first picture. **Cut long work into slices of 8 ms and give the browser a turn between them.** Not yet tried on a real phone.

## What award sites really weigh

Measured by others with a laptop-size window, after scrolling:

| Site | MB | Draw calls | On a phone |
|---|---|---|---|
| GitHub | 3.4 | 21 | 3.2 |
| NASA Eyes | 4.7 | 87 | 4.5 |
| Messenger | 5.9 | 25 | 3.6 |
| Bruno Simon | 7.5 | 252 | 7.5 |
| Lando Norris | 7.8 | 23 | 7.3 |
| Lusion | 11.1 | 85 | 9.0 |
| Igloo | 15.3 | 48 | 15.3 |
| Cartier | 70.0 | 77 | 64.0 |

What is heavy: films, sound and light pictures, hardly ever the code. Igloo loads 3 MB of music while the sound is off. **A prize does not mean it is quick.** Several of these score 24 to 45 of 100 in Google's phone test.

## Before you hand it over

**Everyone can use it**
1. All text, prices and links are HTML; with 3D off nothing is missing.
2. One `h1`, headings in order, `lang` set, title and description written.
3. Everything works with the Tab key and you can see where you are.
4. Contrast at least 4.5 : 1, also over the picture.
5. With "less motion" switched on, the page stands still and is complete.
6. No flash more than three times a second. No sound before a click.
7. The mouse pointer is visible, the page scrolls normally, Back works.

**Quick**
8. Poster first, 3D after. Nothing jumps when it comes.
9. A phone gets less: smaller pictures, one shadow, lower sharpness.
10. Nothing is drawn while the page is in the background.
11. Losing the graphics card (`webglcontextlost`) shows the poster, not a black page.

**True and finished**
12. No invented numbers, reviews, partners. No placeholder text.
13. The form sends, says so, and says what is wrong when it does not.
14. Photographs at 390, 768, 1440 and 2560 px wide, each looked at.
15. Tried on a real phone in the sun and on a weak laptop.
16. A picture for sharing (1200 x 630), an icon, a 404 page.
17. Fonts, models and pictures: licence written down for each.

Sources: [Web Vitals](https://web.dev/articles/vitals), [12 sites measured](https://dappasol.com/guides/award-winning-websites/), [less motion](https://web.dev/articles/prefers-reduced-motion), [WebGL good practice](https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices).
