# The story so far: what went wrong here, and what it taught

For the next agent. Read this before changing a pipeline: most ideas that look new were tried. Newest at the end.

| What we did first | What was wrong | What we do now | The lesson |
|---|---|---|---|
| Preview pictures taken after a fixed wait | empty pictures were called "ok" | the page sends its picture itself when it is ready; a missing picture is an error | a check that cannot fail is not a check |
| Full light in every picture | flat, plastic houses | soft light baked in Blender, one live sun, no ambient light | bake what does not move |
| Every tree with all its leaves | 900 trees: 12.8 million triangles | leaves in random order, so the first part of the list is a thinner tree; far trees are a picture from 16 sides: 0.34 million | sort once, then any amount of detail is free |
| Clothes as separate pendulums | strips flew apart, legs came through | strips woven into a sheet, bodies as walls | the owner saw it in one second: "I don't like the cloth" |
| Sheath close to the hip | it cut through the coat | sheath outside the clothes, tied on | look at the thing while it moves, not while it stands |
| Free motion clips copied onto the samurai | "janky", "very boring", although every number was fine | `runtime/motion.js`: steps from real speed, cuts from hand-set keys | see below |
| Trees, cloth and grass each with a wind of their own | things moved against each other | one field in `runtime/wind.js` | one cause, many effects |
| No grass at all: "it is very difficult" | a painted lawn round a fine house | tiles made with ProcThreeTree, sorted like our leaves | look for a good free tool before giving up on something |
| Outside tools added because they looked good | gigabytes, restricted licences, tools for another problem | `tools.json`: fetched by name, at one version, with a warning | a link costs nothing, a dependency does |

## The second try at movement

"Everything looks pretty, but the motion is not great and the cloth is not great", said the owner when the hand-written movement ran on the new samurai. The cuts were fine; walking and running were sine waves, and one sees that.

- **What we compared:** motion matching ([orangeduck](https://github.com/orangeduck/Motion-Matching), MIT), Kimodo (20 GB, too big for a laptop), DigiHuman (webcam to Unity), HY-Motion, Bandai Namco and LAFAN1 (licences that forbid selling).
- **What we took:** motion matching, written again for the browser in 100 lines (`runtime/steps.js`), with 7 minutes of recorded people. Walking and standing come from 100STYLE, running, stopping and turning from Carnegie Mellon.
- **Measure before you believe:** 100STYLE calls its clips "running", but nobody in them is faster than 3.4 m/s, most go 1.6. Without measuring he would have jogged on the spot.
- **Result on the same route:** sudden jerks 18 before, 10 now; the matcher takes 0.2 ms.
- **Cloth:** from 6 joints down the cape to 10, inner friction between neighbours, waves only when air streams along it, almost no memory of the built shape, and two long silk ends on the scarf. Every push from the body used to kick the cloth; now it only moves it.

## The first try at movement

The first animation pipeline took clean, free clips, moved them to our skeleton without errors, and measured feet, loops and blade. Everything passed, and the owner found it boring. An older, hand-written system without any clips felt alive. We measured both:

| | clips (first) | the hand-written system |
|---|---|---|
| a cut lands after | 0.33 s | 0.21 s |
| he steps into it | 0.36 m | 0.9 m |
| speed of the blade | 22 m/s | 45 to 54 m/s |
| moves | 7 | 44 |
| feet while running | one loop, played faster or slower | stride follows the real speed |

So that system was put on the new skeleton. What makes it feel good, in order of worth:

1. **Long coil, strike of two or three pictures, then stillness.** Not an even speed.
2. **A move starts with the speed the last one ended with.** That is why combos flow.
3. **Hips first, blade last,** and the spine swings past like a whip.
4. **Feet stay where they stand** and step only when the body has moved on.
5. **Time stops for 0.045 s when a cut lands.**

Today a fighter gets both: recorded steps under hand-set cuts (`motion.js` with `steps.js`).

## Third try: the owner preferred the old movement, and the cloak went through him

- **The old poses had been copied, but not the old speeds.** At 4 m/s he hung between walking and running and looked like neither. With the speeds they were written for (walk 2.2, run 5.6, a jump that falls faster than it rises, turning along an arc, a camera that trails, opens up and is knocked by every cut) the same poses came alive. The demo uses these again; recorded steps are still there with `?recorded`. **Copy how fast things happen together with how they look.**
- **The body was a few tubes, thinner than the clothes on it.** Of all corners of the cloak 3.2 % were inside him. `cloth.js` now reads the true shape from the model, limb by limb and all the way round: 0.7 %. Measure with `node pipelines/characters/clipping.mjs <character>`; it tests the real skin, not the bones.
- **"It fits any body" was written here before anybody tried.** A tall, heavy body fails (6.7 % of the cloak, the hat hangs round the neck). A short, slim one passes every number (0.9 %) and is still wrong: its shoulder plates sit at the elbows. The cloth reads the body, but the outfit is cut with fixed measures. An outside review asked the question; one build answered it.
- **Clothes also go through clothes.** Coat, cloak and scarf now have an order, and each keeps outside the one before.
- **Rules that push against each other make cloth tremble** (40 mm!), which no still picture shows. Arms and sheath now nudge the cloak backwards instead of into the chest, neighbours share a push, and quivers of a few millimetres are smoothed away. The test measures it.
- **Part of the fault was paint.** Black brush strokes on the cloak had exactly the colour of the coat and looked like the coat coming through. Look at the plain texture before mending the physics.

## Mistakes in the way of working

- **Numbers instead of eyes.** A green check says that nothing is broken. It never says that something is good. Make a film strip (`viewer/strip.html?do=slant`) or a contact sheet (`node examples/demo/pictures.mjs 3 6 9`) and look.
- **Unfair comparisons.** A UV tool seemed five times better than ours until the whole house was measured together: 70 % against 61 %.
- **Slow helper loops.** Posing cost 5 ms because every turn also moved 100 cloth bones. Taking them out of the way for that moment: 0.12 ms.
- **Working alone too long.** The owner's eye found in seconds what tests did not: boring cuts, a sword in the coat, hands in the clothes. Show early.
- **Stopping a tool halfway** left a cut-off file that looked finished. Check a file after an interruption.

- **A helper said "OK" and had done nothing.** Six Gemini workers were told to read a folder. They cannot list folders, only open a file by its exact name, and they cannot use the web. All six came back "OK" with an apology inside. Name every file, and read the answer, not the status.
- **A quotation led to the wrong page.** A search result showed a good sentence next to a link that did not contain it. Open the page and look for the sentence before writing it down.

## Looked at and left out

- **Virtual geometry (Nanite, CLOD), voxels for far things, hybrid GI.** For millions of triangles on strong cards. The shrine has 10,000. Worth another look when a scene still has millions of triangles after thinning, and WebGPU can be required.
- **Proxies without instance data for the horizon.** Our far trees already cost two triangles each. Worth it for tens of thousands of trees.
- **Teya Conceptor.** A drawing tool for artists; OBJ without UVs, no way to run it from a script, no licence on its page.

## Eleven tools at once

- **Tested in our own world, not on their pages.** Three ways to walk through the shrine, the same random route: ours never entered a wall, Rapier 1 cm, Jolt 14.6 cm with our first settings. So walking stays ours, and Rapier does what we cannot: falling and rolling.
- **More planning made a worse game.** Two projects for agents found it independently: one threw away its step-by-step orders, the other saw its 30-document game come last. [Making games](making-games.md) holds tools and traps only.
- **A command line on paper is not a command line.** Material Maker has one, and it crashed.
- **The same slip twice is a fault of the tool.** A short folder path gave empty previews without a word, two times; now `preview.mjs` makes it a full one.

## Eyes that look at every piece

The finder for faults was meant to be tested on houses broken on purpose. Before that it named a mirror, a bell rope and paper strips floating in our **good** shrine, and all were true: they had been in every picture since the first day, and neither checks nor eyes had seen them. **Test a checker first on what you believe is fine.** It also proved one of our own "faults" wrong: a ridge lifted by 10 cm still lay on the wavy tiles.

![Above: strips and mirror in the air. Below: repaired](images/faults.webp)

## "Nobody has built that"

Five tools were written up as missing after one quick search. The owner asked: are you sure? A proper search found something for every one of them, and one was here all along: the engine had not "seven textures", it can use all 878 of Poly Haven by name. **Before you call something missing, search in the words of the people who would have built it, and read your own code.**

## Websites, pixels and cloth

- **Still pictures first, movement second.** All six scenes of the example site were photographed on laptop and phone before the scrolling was judged. That showed what no test had: a giant name behind the headline, text over a figure, a hat under the menu.
- **The photographer can be wrong too.** Headlines once lay under the menu, but only in the picture: the page keeps a distance for menu links, and the script had scrolled as if by a link. Check how a fault was seen before repairing it.
- **Dither must stick to the world.** Stuck to the glass, the dots swim over everything as soon as the camera moves. Camera in whole pixels: 3.1 % of the pixels crawled without, none with.
- **Strong bumps glitter.** The laced armour looked best with half the bump and half the shine that seemed right close up.
- **Measure engines, do not read about them.** The web praised five physics engines; the same three crashes in each settled it in one run. One fell over, and the lightest was good enough.
- **How much of the engine was in the watch?** 2 of 20 runtime files and no pipeline. It helped with everything round the thing and nothing with the thing itself. So the tools that cut it moved into `runtime/`.
- **Be a stranger once.** A fresh clone, only the README, another product. The install was perfect, and still nobody could have sold a page: the only example was tied to figures that are not for sale, and its loading picture could be renewed only inside the engine. No test had asked.
- **Black without a reason: look at which way the triangles face.** The glaze mirrored the lamps but took no light. Its normals were right and its triangles the wrong way round.
- **The slow part was not where one looks.** A slowed phone froze for 1.3 s at the start. Everyone blames shaders; they took 0.35 s. Hanging the cloak took the rest, in one piece. Now in slices: 0.3 s.
- **Side view was forgotten.** With one direction the sprite looked at the player, useless for a game from the side. Only the picture showed it; the numbers were all fine.
- **A sprite is not a small picture of a large one.** Mixing 16 points into one gives mud. Taking their middle colour keeps hard edges.
- **The best finds had six stars.** Popular collections often lead to a paid service; a small repo by one person showed whole sites. But read the licence first: some of the finest have none.

## Still open

- Villagers: the open face is too heavy for a crowd, and there is one face shape.
- One set of textures for a whole village instead of one for each house.
- Height fog, music. Music might come from ACE-Step. Effects are made by `runtime/sound.js`; [plinkfx](repos.md) has 303 more.

- A weak laptop and a phone were never tried.
