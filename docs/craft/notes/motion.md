# Animation principles for melee attacks

> Summed up by a Gemini worker from saved web pages on 25 December 2026, and only spot-checked. Links stand behind the facts: open them before you build on a number.

Saved source files read in full: , , , , and .

## Anticipation and Telegraphing

Anticipation prepares the viewer before the main strike, such as crouching before a jump or pulling an arm back before a punch or sword swing, selling energy transfer and weight [https://www.gamedeveloper.com/production/the-12-principles-of-animation-in-video-games]. In GDQuest's 2D sword tutorial, the blade pulls back slightly for 1 frame before swinging forward [https://www.gdquest.com/library/juicy_attack]. Heavy weapons such as a mace or two-handed axe use slower anticipation [https://www.slynyrd.com/blog/2018/9/8/pixelblog-9-melee-attacks].

All three melee guides flag the same trade-off: too little anticipation makes swings feel weightless, while too much introduces perceived input lag and reduces player agency [https://www.gamedeveloper.com/production/the-12-principles-of-animation-in-video-games] [https://www.gdquest.com/library/juicy_attack] [https://www.slynyrd.com/blog/2018/9/8/pixelblog-9-melee-attacks]. Enemy anticipation, termed telegraphing, should be deliberately longer so players can read incoming attacks and block or dodge [https://www.gamedeveloper.com/production/the-12-principles-of-animation-in-video-games]. Both player and NPC attacks pair longer anticipation with higher damage to create risk-versus-reward timing [https://www.gamedeveloper.com/production/the-12-principles-of-animation-in-video-games].

## Smear Frames, Arcs, and Exaggeration

A smear frame is a blurred non-keyframe bridging stance and follow-through to convey speed with very few frames [https://www.slynyrd.com/blog/2018/9/8/pixelblog-9-melee-attacks]. Usually 1 smear frame is enough, and even heavy weapons keep smear frames few and fast [https://www.slynyrd.com/blog/2018/9/8/pixelblog-9-melee-attacks]. Adding color gradation to a smear smooths motion without adding extra frames [https://www.slynyrd.com/blog/2018/9/8/pixelblog-9-melee-attacks]. GDQuest achieves a similar effect using a single static smear sprite enabled only during the forward swing [https://www.gdquest.com/library/juicy_attack].

Limbs naturally trace arcs; cleaning motion capture removes jarring breaks, yet overly uniform arcs look floaty, so breaking an arc selectively—like a head snapping after the body stops—adds realism [https://www.gamedeveloper.com/production/the-12-principles-of-animation-in-video-games]. Realistic poses can feel stiff in games, so animators exaggerate silhouettes for distant or multi-angle cameras [https://www.gamedeveloper.com/production/the-12-principles-of-animation-in-video-games]. In pixel art, arms or weapons are slightly elongated at maximum reach to loosen motion and extend attack range [https://www.slynyrd.com/blog/2018/9/8/pixelblog-9-melee-attacks]. Many game engines skip bone scaling because storing position, rotation, and scale adds memory overhead; on rigid rigs, limb extension replaces classic volume-preserving squash-and-stretch [https://www.gamedeveloper.com/production/the-12-principles-of-animation-in-video-games]. Exaggeration levels should stay consistent across a project [https://www.gamedeveloper.com/production/the-12-principles-of-animation-in-video-games].

## Follow-Through, Overlapping Action, Easing, and Overshoot

Overlapping action moves body parts at different rates: in a punch, head and torso lead while the bent arm drags behind and snaps forward just before impact [https://www.gamedeveloper.com/production/the-12-principles-of-animation-in-video-games]. Moving every part on identical start and end frames looks unnatural and exposes key poses [https://www.gamedeveloper.com/production/the-12-principles-of-animation-in-video-games]. Follow-through covers post-impact motion, such as recovering from a landing, hauling a heavy blade back up, or trailing cloth and hair [https://www.gamedeveloper.com/production/the-12-principles-of-animation-in-video-games]. Holding strong follow-through poses aids readability and conveys weapon weight [https://www.gamedeveloper.com/production/the-12-principles-of-animation-in-video-games] [https://www.slynyrd.com/blog/2018/9/8/pixelblog-9-melee-attacks].

Excess recovery makes characters feel sticky and vulnerable [https://www.slynyrd.com/blog/2018/9/8/pixelblog-9-melee-attacks] or unresponsive [https://www.gamedeveloper.com/production/the-12-principles-of-animation-in-video-games]. One mechanism lets animators mark a control-return frame before the clip ends so follow-through completes when idle but cancels on new input [https://www.gamedeveloper.com/production/the-12-principles-of-animation-in-video-games]. Real-time physics rigging can drive drag on cloth, cloaks, or hair independently across transitions [https://www.gamedeveloper.com/production/the-12-principles-of-animation-in-video-games].

Slow-in and slow-out govern acceleration and deceleration, though attacks need not use both: a falling rock slows in and stops abruptly, while a cannonball starts fast and slows slightly [https://www.gamedeveloper.com/production/the-12-principles-of-animation-in-video-games]. Sword swings pair immediate launch with a slow out during follow-through [https://www.gamedeveloper.com/production/the-12-principles-of-animation-in-video-games], and GDQuest uses easing so its sword decelerates at the end of the swing [https://www.gdquest.com/library/juicy_attack]. Overshoot carries a stopping object slightly past its rest point before settling, like a pendulum, scaling with speed [https://www.slynyrd.com/blog/2018/9/8/pixelblog-9-melee-attacks]. On a cross recovery frame, shifting the fighter's stance 1 pixel left for 1 frame creates that bounce [https://www.slynyrd.com/blog/2018/9/8/pixelblog-9-melee-attacks].

## Frame Counts, Stances, and Timing

Jonathan Cooper links timing directly to `time = distance/speed` (`speed = distance/time`): covering 10 m in 2 s reads faster than 5 s, and a punch extending over 2 frames reads faster and lighter than over 5 frames [https://www.gamedeveloper.com/production/the-12-principles-of-animation-in-video-games]. GDQuest builds its fast sword swing across only a couple of frames [https://www.gdquest.com/library/juicy_attack]. Most pixel-art games use fewer frames than SLYNYRD's examples for snappy responsiveness [https://www.slynyrd.com/blog/2018/9/8/pixelblog-9-melee-attacks]. Cooper also favors pose-to-pose blocking over straight-ahead drawing because game animations change or get cut often; many rough blending animations outperform one polished clip [https://www.gamedeveloper.com/production/the-12-principles-of-animation-in-video-games].

Stance determines natural attack paths: a broadsword uses a raised two-handed grip for downward slashes, while a lighter curved blade sits one-handed at the side or overhead, and upward backhand slashes start sheathed at the hip [https://www.slynyrd.com/blog/2018/9/8/pixelblog-9-melee-attacks]. Area of attack trades speed for coverage: SLYNYRD's downward sword swing covers a 90-degree arc (overhead to straight ahead), hitting enemies above without jumping while leaving lower legs open, whereas horizontal slashes and thrusts require tighter alignment [https://www.slynyrd.com/blog/2018/9/8/pixelblog-9-melee-attacks]. Wide-area weapons trend slow and powerful; narrow-area weapons trend fast with weak to moderate damage [https://www.slynyrd.com/blog/2018/9/8/pixelblog-9-melee-attacks].

## Attack Juice: Hitstop, Feedback, and Secondary Effects

GDQuest stacks multiple feedback layers on top of a Godot 4 sword swing [https://www.gdquest.com/library/juicy_attack]:

- **Decoupled aiming and hitbox sync:** A `Marker2D` pivot faces the cursor via `look_at()`, flips `scale.y` via `sign(mouse_position.x - global_position.x)`, and sways vertically with `sin(Time.get_ticks_msec() * delta * 0.20) * 10`, while `AnimationPlayer` rotates the sprite and keys `CollisionShape2D` so active hit frames match visuals [https://www.gdquest.com/library/juicy_attack].
- **Enemy hit reaction:** The target dummy rotates with eased uneven spacing and flashes solid white via a fragment shader toggling `COLOR.rgb = vec3(1.0)` while preserving alpha [https://www.gdquest.com/library/juicy_attack].
- **Knockback:** Hit impulses set `_pushback_force` away from the sword at magnitude `300.0`, decaying toward zero each physics step via `lerp(..., delta * 10.0)` [https://www.gdquest.com/library/juicy_attack].
- **Damage numbers and particles:** Floating labels launch with `Top Level` enabled so knockback does not drag them, using random horizontal velocity `-200` to `200`, initial vertical velocity `-300`, and gravity `980` [https://www.gdquest.com/library/juicy_attack]. Theme particles scale up then down over their lifetime with a color ramp; impact particles orient away from the attacker using `get_angle_to(source_position) + PI` [https://www.gdquest.com/library/juicy_attack].
- **Hitstop (time freeze):** On `EventBus.enemy_hit`, `Engine.time_scale` drops to `0.07` for a timer of `0.3 * 0.07` (compensating for slowed time) before returning to `1.0`; GDQuest notes this is exaggerated on every hit and normally runs 1 to several frames or only on critical or player hits [https://www.gdquest.com/library/juicy_attack].

Additional secondary actions—like facial reactions or tired run overlays—can layer via additive and partial animations without obscuring the primary move [https://www.gamedeveloper.com/production/the-12-principles-of-animation-in-video-games].

## Few-Key-Frame Procedural Animation (David Rosen and Overgrowth)

At the GDC 2014 Animation Bootcamp, Wolfire Games co-founder David Rosen gave a 30-minute talk urging animation and code to collaborate so code offloads repetitive work [https://gamedeveloper.com/design/video-an-indie-approach-to-procedural-animation]. Using examples from *Overgrowth*, *Receiver*, and *Black Shades*, the summary states simple procedural techniques yield interactive, fluid animation from very few key frames [https://gamedeveloper.com/design/video-an-indie-approach-to-procedural-animation]. The talk also addresses how a playable character differs from a vehicle [https://gamedeveloper.com/design/video-an-indie-approach-to-procedural-animation].

A separate GitHub repository by `elyshaffir` implements Rosen's technique in Unity (`master` branch, 60 commits, topics `procedural-animation` and `unity`, 7 stars, 1 watcher, 0 forks) and links the talk at `https://youtu.be/LNidsMesxSE` [https://github.com/elyshaffir/Procedural-Animation]. Neither saved page includes transcripts, code, or exact key-frame counts for *Overgrowth*.

## Disagreements and Gaps Across the Sources

- **Hitstop mechanism:** GDQuest freezes the whole game globally by scaling `Engine.time_scale` to `0.07` [https://www.gdquest.com/library/juicy_attack], whereas SLYNYRD describes "freeze time" as holding specific poses (anticipation or heavy impact frames) for a few extra frames [https://www.slynyrd.com/blog/2018/9/8/pixelblog-9-melee-attacks].
- **Frame budget tension:** Cooper documents designers pushing for minimal anticipation while animators want more frames for weight [https://www.gamedeveloper.com/production/the-12-principles-of-animation-in-video-games]. GDQuest trims anticipation to 1 frame [https://www.gdquest.com/library/juicy_attack], and SLYNYRD prioritizes snappy low-frame pixel attacks over sluggish realism [https://www.slynyrd.com/blog/2018/9/8/pixelblog-9-melee-attacks].
- **Smear and stretch method:** GDQuest relies on a static sprite smear [https://www.gdquest.com/library/juicy_attack], SLYNYRD uses a blurred gradient smear frame plus elongated limbs/weapons [https://www.slynyrd.com/blog/2018/9/8/pixelblog-9-melee-attacks], and Cooper notes many engines avoid bone scaling, relying on limb extension instead [https://www.gamedeveloper.com/production/the-12-principles-of-animation-in-video-games].
- **Procedural evidence gap:** The saved Rosen and GitHub pages state the high-level claim (very few key frames driven by code) but omit every solver, equation, and blend rule [https://gamedeveloper.com/design/video-an-indie-approach-to-procedural-animation] [https://github.com/elyshaffir/Procedural-Animation].

## What to Copy for a Browser Samurai Game

1. Keep player light-attack anticipation minimal (around 1 frame) to avoid input lag; save longer anticipation (telegraphing) for enemies and heavy strikes.
2. Start katana slashes from physically grounded stances—sheathed at the hip for upward draws, raised two-handed for downward cuts.
3. Use 1 fast smear frame (with gradient styling or a single toggleable arc sprite) during the active swing, even for heavier weapons.
4. Pair a fast launch with eased slow-out deceleration into follow-through, and hold the ending pose briefly for weight.
5. Add a cancelable control-return frame before follow-through ends so movement cancels recovery without trimming idle flair.
6. Offset body parts (torso leads, arms snap, cloth/hair drag procedurally) instead of moving every element on the same frame.
7. Slightly elongate the blade at peak swing and apply a tiny 1-frame overshoot bounce on recovery.
8. Tie active hitbox frames directly to the animation timeline so hit windows match visible smear frames.
9. Layer compact hit juice: a brief white flash preserving alpha, knockback with exponential decay (`lerp`), directional sparks away from the attacker, and gravity-driven damage arcs.
10. Reserve hitstop (1 to several frames, or global time scaling compensated in timers) for heavy blows, critical hits, or player damage rather than every weak strike.
11. Match attack arc to damage role: wide 90-degree overhead cuts hit high and swing slower; narrow horizontal slashes and thrusts swing faster and demand precise spacing.

## Best Pages

- `https://www.gamedeveloper.com/production/the-12-principles-of-animation-in-video-games` — lines 1–185: Deepest conceptual reference covering anticipation vs. telegraphing, cancelable follow-through, overlapping action, rigid-rig stretch, arcs, timing math (`speed = distance/time`), and consistent exaggeration.
- `https://www.slynyrd.com/blog/2018/9/8/pixelblog-9-melee-attacks` — lines 1–50: Most actionable melee craft guide for 2D/side-view sprites—weapon stances, single-frame smears with color gradation, 1-pixel overshoot, elongation, pose holds, and 90-degree hitbox trade-offs.
- `https://www.gdquest.com/library/juicy_attack` — lines 1–170: Best implementation blueprint with concrete values for pivot sway, 1-frame anticipation, static smear sprite, white-flash shader, knockback decay, floating numbers, directional particles, and `time_scale` hitstop.
- `https://gamedeveloper.com/design/video-an-indie-approach-to-procedural-animation` — lines 1–114: High-level pointer only; summarizes Rosen's GDC 2014 thesis on few-key-frame procedural animation without saving the video's technical content.
- `https://github.com/elyshaffir/Procedural-Animation` — lines 1–52: Repository index page only; confirms a Unity implementation of Rosen's talk (`https://youtu.be/LNidsMesxSE`) with no code visible in the saved file.
