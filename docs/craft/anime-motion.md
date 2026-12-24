# Anime movement in 3D

How to make a 3D fighter move like the best hand-drawn ones. Read [How to make things move](../animation.md) first; this page is only about style.
Lines marked **(ours)** are our own judgement.

## What the eye calls "anime"

1. **Long wait, sudden blow, long rest.** In Demon Slayer the blow itself is often a *single* drawing; what comes before and after is held much longer ([frame study](https://jbsiraudin.github.io/blog/demon-slayer-visual-grammar)).
2. **Few pictures for the body, all pictures for the camera.** Bodies move at 12 drawings a second, the camera's shake at 24. Fast spins and slow motion go up to 24 (same study).
3. **Poses, not paths.** Each pose is a finished drawing with a strong outline. How one gets from one to the next matters less.
4. **Light tells the story.** A glint on the blade, then sharp light, then gold sparks. Every hit is a jump in brightness that one sees even in grey (same study).
5. **The fight stays in the middle of the picture**, so the eye does not have to travel (same study).

## What the makers say

**Arc System Works, Guilty Gear Xrd** ([their own handout](https://www.ggxrd.com/Motomura_Junya_GuiltyGearXrd.pdf)), the most useful text on the subject:

- Their aim was to remove everything that looks 3D.
- Computers fill in between poses. They turned that off: every picture is a pose made by hand.
- That alone is not enough. At **every** key pose the model is also bent a little out of shape, because an object that keeps its shape perfectly is recognised as 3D at once.
- No simulation. Hair and cloth are posed, too, with about 500 bones a character, many of which are *stretched*, not only turned.
- Each character carries its own light, so the shadow on the face is always the one an artist would draw.
- Shadow colour is chosen by hand (skin goes reddish, never grey). The outline is the model turned inside out, its width painted on the points.

**HoYoverse, Hoshimi Miyabi** ([official making-of](https://www.hoyolab.com/article/35641363)), the only first-hand text on their sword animation that we found:

- Other 3D games allow about one useful skill a second. They want **three or four**, because it feels more direct.
- Every sword action fits in **12 to 20 pictures**. The article gives no rate, but the game is known for body movement at a full 60 pictures a second, nearly all by hand ([interview with the team, Chinese](https://www.gcores.com/articles/209117)). That would make an action 0.2 to 0.33 s, which fits their three to four skills a second.
- The great finishing blow is prepared in **50 pictures**: slow down, stop dead, turn, draw, sheathe.
- About **130 pieces of movement, 25 of them only endings**: drawing back, sliding in, the click, the body swaying after. They know most players will miss them, and made them all the same.
- Her frost has 150 hand-shaped models. Pure simulation was not fluid enough, flat drawings failed from the side.
- The frost is ice blue with magenta and indigo, and its edge is drawn like a comic, so that it is not just a recoloured flame.
- A long skirt, long hair and a cape together multiply the work and the risk of things going through each other. They chose it all the same, for the character.

**The Zenless Zone Zero team, 2026** (same interview): in the wind-up, arms and weapon leave the body's axis, so the outline shows the gathering of strength; after the blow the whole body is dragged along. Even normal cuts have their own small camera moves. A girl with a sword twice her size is *thrown about by it*, and has four different ways to stop running. A cross-legged gliding pose was thrown out because it did not fit her character.

**A study in Guilty Gear's style** ([80.lv](https://80.lv/articles/animating-guilty-gear-inspired-fighting-game-combo-in-maya/)): stepped poses alone look stiff. A flowing scarf, speed lines, sparks and stops timed to the hits bring them to life.

## Recipe for a cut (ours, built from the above)

At 60 pictures a second, for a player's medium cut:

| Pictures | Body | Effect |
|---|---|---|
| 0 to 5 | snap into the wind-up, one pose | cloth still hangs behind |
| 6 to 9 | hold, lean 5 degrees more | glint on the blade |
| 10 to 11 | **the blow**, two pictures, shoulders already past | crescent, full size at once |
| 12 | contact: stop for 3 to 6 | flash, sparks, sound, shake along the cut |
| 13 to 16 | 15 degrees too far | crescent thins from the tail |
| 17 to 30 | slow settling, any key may cut in | cloth arrives, dust, petals |
| 31 to 50 | the ending, only if nobody presses a key | blood shaken off, sword home, *click* |

For an enemy, stretch lines one and two to 0.5 to 1 second in all and leave the rest as it is.

## Stepped movement without stutter (ours, not yet tried in a game)

Drawing a whole fast game "on twos" makes the keys feel late. Safer:

- Step only the **body**, and only in **blows and special moves**: hold each pose two or three pictures.
- Keep the camera, the path of the feet, the cloth and the effects at full rate.
- Never step the player's walk, run or dodge.
- Start the first picture of a move at once, not at the next step.
- Behind a letter curtain the picture is coarse already; compare with and without before believing either.

## What a martial artist sees in our poses

A former motion director of Tekken and Soulcalibur and a master of Chinese martial arts took game poses apart on stage ([CEDEC 2026](https://www.4gamer.net/games/991/G999104/20260728025/), Japanese). The most useful page on posing a blow that we found:

- **Three layers: real, acted, exaggerated.** Get the first right, and exaggeration becomes easy. How much of each is a matter of taste, but decide it once for the whole game.
- **"Lean further forward" is the classic mistake.** With the front knee beyond the foot the pose looks cramped and weak, because the hips have stayed behind. Do not push the knee; put the **foot** further out.
- **The blow lands while the body is still falling into the step.** If the foot stands first and the arm comes after, only the arm hits, and one sees it.
- Order of the parts: hips, shoulder, hand is right for a brawler. A master's hand starts *early* and arrives together with the push of the back foot. The difference shows even in a punch of ten-odd pictures.
- **Heavy weapons look light when only their tip travels far.** First bring the weight close to the body, then push from the ground, let spine and shoulder blades throw it.
- **Every movement prepares the next one.** Strings look choppy when each blow begins and ends by itself.
- Slower, plainer steps between the blows impress more than another fast spin. What is too fast leaves no memory.
- **All good hit poses look alike. Character lives in what comes after the hit.** Make the endings different, not the hits.
- Animators like to lift the blade's point after a cut. It is not natural, but it works if the lift grows out of the same movement.
- To plan a fight: write each exchange as *means, height, target, answer*. Then change the last blow first and work backwards to it. If the hero is to win at the end, press him just before.
- One against many: walk round behind one, hold one as a shield, take a weapon away, throw one into another. That gives rhythm without anybody waiting in line.

## Smears without drawing

- Stretch the forearm and the blade by 10 to 25 % for the one or two pictures of the blow, along the way it moves (ours; Arc System Works stretches bones all the time).
- The crescent *is* the smear. Do not blur the body as well.
- One smear for a normal cut, a second only for a charged one ([guide](https://gamineai.com/blog/pixel-art-combat-fx-hitstop-smear-frames-impact-timing-2026)).
- Uneven arcs look alive; perfect ones look floaty ([Cooper](https://www.gamedeveloper.com/production/the-12-principles-of-animation-in-video-games)).

## Impact pictures

- One, at most two pictures. Usually one colour, strong contrast, one clear direction ([80.lv](https://80.lv/articles/learn-how-to-add-accents-to-your-animations-with-impact-frames)).
- Only for parries, guard breaks and last blows. In every hit they become noise and hurt the eyes: **offer a switch that turns flashes off**, and never flash more than three times in a second.
- Yutaka Nakamura, a master of these, is known for cube-shaped debris and for changing the camera angle again and again inside one exchange ([Wikipedia](https://en.wikipedia.org/wiki/Yutaka_Nakamura), [Dot and Line](https://dotandline.net/the-greatest-sword-fight-ever-animated/)).

## Things that do not start together

In a punch the head and body lead, the arm drags and snaps through just before contact ([Cooper](https://www.gamedeveloper.com/production/the-12-principles-of-animation-in-video-games)).
For a sword (ours): hips, 2 pictures later shoulders, 2 later elbow, 1 later wrist, 3 to 8 later sleeve, scarf and hair. If all parts arrive on the same picture, it is a puppet.

## Recorded, by hand, or calculated?

| | Good for | Who |
|---|---|---|
| Recorded people | walking, standing, weight, being hit | Ghost of Yotei, Black Myth, Onimusha |
| Keys by hand | blows, anything superhuman, anything with a rhythm | Sifu (all but the takedowns), Guilty Gear |
| Matching recorded steps | getting from any movement to any other | For Honor |
| Mathematics | feet on uneven ground, tails, looking at things | The Last Guardian, Overgrowth |

Sucker Punch filmed masters of the draw whose sword was **too fast for the cameras**; they had to slow down ([PCGamesN](https://www.pcgamesn.com/ghost-of-yotei/interview-violence-mocap)).
This engine came to the same mix by a longer road: recorded steps below, hand-made cuts above ([the story](../story.md)).

## Faces, light and shadow

- The clean anime face shadow is a **painted map**, not lighting: one grey picture says at which angle of light each spot turns dark; compare it with the light's angle to the head, and mirror it for the other side ([shader with MIT licence](https://godotshaders.com/shader/anime-style-face-shader/)). Genshin also draws face shadows with a special mask ([Famitsu report](https://www.famitsu.com/news/202107/22228078.html), Japanese).
- People and landscape are drawn separately in Genshin, so faces stay clean whatever the weather; shade of trees still falls on them (same report).
- Never let shade on skin or leaves go to black. Set a lowest brightness.

More detail: [notes/anime.md](notes/anime.md), [notes/gacha.md](notes/gacha.md), [notes/motion.md](notes/motion.md), [notes/craft.md](notes/craft.md), [notes/cedec.md](notes/cedec.md), [notes/china.md](notes/china.md).
