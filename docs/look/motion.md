# Motion graphics: how a work feels finished
For agents that make websites, games and films. Learn the reasons, then invent your own. The engine does the hard part: `runtime/curtain.js`, `runtime/timeline.js`, `node cli.mjs film`.

## The loading page is the first scene, not a waiting room
- Dark or paper-coloured from the very first byte: a few lines of CSS in the head of index.html, before any script. Never a white flash, never a naked spinner.
- It belongs to the work: a sea chart drawing its line, a lamp that is lit, a crack that runs and fills with gold as loading goes on. The progress IS the picture.
- Progress must be true: count real steps (geometry, textures, shaders warmed, first picture) and let the shown number follow softly. If all is ready in 0.4 s, still show the scene for about 1.6 s in all, never more than 3.
- Give the browser air between heavy steps (await a frame), or the animation stops exactly while people look at it. Animate only transform and opacity there: they go on even when JavaScript is busy.
- The way out is a transition, not a cut: the last line of the loader becomes the horizon, the gold line opens like a door, the lamp becomes the lighthouse. 0.9 to 1.4 s. window.ready = true comes when the first real picture is seen.
- With prefers-reduced-motion: a calm cross-fade.

## Time
- Things that enter: 0.5 to 0.9 s, cubic-bezier(0.16, 1, 0.3, 1). Things that leave: 0.25 to 0.4 s, cubic-bezier(0.7, 0, 0.84, 0). Buttons answer within 0.1 s. A camera move: 1.2 to 2.5 s, slow at both ends.
- Never everything at once: the leading thing first, the rest follow 40 to 90 ms apart, the last one still moves when the first one rests.
- Before a big move a small one the other way (6 to 10 percent); after it a small overshoot that settles.
- Stillness is part of it: after every strong moment 0.8 s in which nothing new happens.

## Type in motion
- Large words come out of a mask line by line (overflow hidden, translateY 110% to 0), not by fading. Small text simply is there.
- Numbers count with tabular figures so that nothing jumps. A new number replaces the old one by rolling, not by blinking.

## Camera as in a film
- Open with a shot that raises a question: near, low, incomplete; then draw back and answer it. Cut or move on a movement of the subject.
- Vary size: very wide, medium, very near. Two shots of the same size after each other are dull.
- Always a little life: 0.3 percent sway, breath of light, dust, ropes, water; never a dead still picture.
- Light tells the story: it changes slowly through the work and has one brightest moment.

## A proper game
- Title over the living world, one clear button, Enter works too. Then the camera flies from the title to the player in one take while the overlay arrives.
- Everything earned gets three answers at once: a movement, a light, a short word.
- End screen: the world goes on behind it, the result is counted up, play again starts without loading. Pause with Escape or when the tab is hidden.
- Sound only after a click, quiet, with a button to switch it off.

## A proper website
- The next section always shows a little of itself, so people go on. Links and buttons have hover, focus and pressed states. The form tells what is missing and thanks by name of the thing, not of the person.
- Title, description, a drawn favicon (data address, SVG), theme colour, language, a footer that closes the story.

## A film that people want to see again

What a launch film or trailer of 15 to 40 seconds needs, and how to make it with `createFilm` and `node cli.mjs film`.

**The course, for 20 seconds** (ours, from the film in [`films/kintsugi`](../../films/kintsugi/main.js))

| Seconds | What | Shot |
|---|---|---|
| 0 to 2 | a question: very near, part of the thing, movement from the first picture on | near, lens 22 to 28 |
| 2 to 4 | the answer: the whole thing, calm, first words | wide |
| 4 to 8 | the trouble or the wonder: something breaks, opens, flies | wide lens, near, quick |
| 8 to 14 | how it works: two or three steps, one word each | near, light passes by |
| 14 to 17 | the climax: the nearest shot, the brightest moment | very near, moving |
| 17 to 20 | rest: drawn back, one sentence, the name; hold the last picture for 1.5 s | wide |

- **Shots of 1.5 to 3 seconds;** never two of the same size after each other. Advertising in 2022 cut about every 1.4 seconds on average, slower for calm things ([overview of ad formats](https://evolveamz.com/?p=13273), a trade blog, not measured by us). Cut while something moves.
- **Words:** two to six a shot. They must stand as long as it takes to read them aloud at an easy pace, plus one second when something moves behind them ([Biteable](https://biteable.com/blog/video-scene-length/)). They get their own empty ground: move the thing aside with `camera.setViewOffset`.
- **Motion blur is what makes it a film.** Perfectly sharp, even movement is the first sign of a film made by code ([how people recognise it](https://reavideo.ai/en/guides/remotion-code-rendered-video/)). Use `blur=8` for the final version, without it while you work.
- Other signs that give it away: everything fades up by 20 pixels; a headline in the middle of a purple gradient; zooms without a reason; all moves of equal length; no silence. Do none of it.
- **One light story:** begin dark or plain, one brightest moment, end warm. Change the background with the shot, not in the middle of it.
- Always the same picture for the same second: no `Math.random()` inside `update`, use a seed.

**How to work**

1. Write the table above for your thing. Six to eight shots, one idea each.
2. `node cli.mjs film http://localhost:5173/ draft.mp4 fps=12 size=1280x720` takes about ten seconds for a film of sixteen. Look at the sheet of twelve moments: would you know what happens without words? Is any shot like the one before? Do words stand on the thing?
3. Repair, again, at least three times. Look at the first and last picture alone: the first is the preview on every page, the last is what stays.
4. Final: `fps=60 size=1920x1080 blur=8` (some minutes). Sound with `music=file.mp3`, only music you may use.
