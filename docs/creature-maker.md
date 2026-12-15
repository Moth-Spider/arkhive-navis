# The creature maker (ANIMA)

A draft plan, 15 Dec 2026, from Gabriel with his Claude. Everything here is a draft to push against; Ady has the final say on anything touching the chimera. Roadmap rows A1 to A8.

## The idea

We grow Ady's way of making the chimera (in code, from soft shapes and numbers) into a **creature maker**. The chimera keeps itself: `src/03` and `src/04` are never edited. The maker is new code that copies their maths and makes it general, so any creature can be shaped the way the chimera was.

It takes its cue from Spore's creature editor, for the ideas only, with our own look and parts: stretch a spine, pull out legs and wings, drop parts onto the body where they snap to its skin, paint it, then watch it walk, because the movement is worked out from the body you made. Starting points: a copy of the chimera, an eagle built in the maker, a hen, a blank body. The eagle model file (`assets/eagle.glb`, CC BY-NC) stays only in eagle vision.

## Decided with Gabriel (15 Dec)

- A lab tool for Ady and Gabriel; members making creatures is a later step.
- Made on a page of its own (`maker.html`), then placed in the sea with a creature tool in the God-View island maker (`18`, key M), one at a time or as herds.
- Order of the Spore ideas: drag the spine, snap-on parts, movement from the body, then paint and blend.
- The maker's chimera never replaces the sea's; it is only for making new creatures. **Ady to confirm.**
- Made creatures are kept on the server; suggested: Vercel Blob through a new `api/creature-specs.js`, beside `api/island-specs.js`.
- Names: `ANIMA` (the maker), `FAUNA` (the starting points).
- Open: which body plans after birds (suggested: four legs next, when a creature asks for it).

## How it works

A creature is a **spec**: where its spine runs, its limbs and parts with their dials, its paint and its behaviours. Six steps turn it into a living creature:

1. **Spine and limbs.** Soft shapes strung along a spine curve and melted together (the chimera's smooth union); limbs as chains of tapered tubes (the chimera's `cone`). Every spine point and joint is a handle.
2. **The melted body.** The chimera's surface nets, in a web worker: coarse while dragging, fine on release.
3. **Parts that snap on.** The chimera's own eye-seating search (find the skin, take its direction) used for every part: eyes, beak, comb, wattle, shell, wings, tail fan, claws, orb, and new ones.
4. **Bones and paint.** Bones made from the shape (one per stretch of spine and per limb joint), weights from the nearest shapes as the chimera's paint step does; the chimera's glass, rim and pattern shaders as paint layers.
5. **Motion from the body.** Feet that plant and step; gait by number of legs (two: the chimera's walk); flap or soar by wing span; springs for loose parts; the chimera's drunkenness, stumbles, glances, blinks, moods and sleep as character dials.
6. **Behaviour.** Sleep, wander, graze, herd or flock, walk, fly, soar and follow the boat (as in `19`), perch, land. Always asking `islGround`, `sessGround` and `floorH`, so no creature is ever inside rock.

New files: `src/20-creature-maths.js` (`ANIMA`), `src/workers/creature-worker.js`, `src/21-creature-body.js`, `src/22-creature-parts.js`, `src/23-creature-motion.js`, `data/creatures.js` (`FAUNA`), `maker.html` + `src/24-creature-maker.js`, `api/creature-specs.js`.

## Reference pictures (A1)

`npm run ref:chimera` renders today's chimera alone (`tools/chimera-ref/index.html`, the real `src/03`, a seeded random) from six cameras, by night and by day, asleep and after five seconds of walking, and compares them with `tests/reference/chimera/` (24 pictures, 480 x 360). `--write` writes them again. It needs `npm install` (three 0.147.0) and Playwright's Chromium; software GL, about 17 seconds. The maker's copy of the chimera is measured against these pictures; the sea's chimera itself is never changed.

Measured 15 Dec: `makeChimera` takes about 2.6 seconds to build in headless software GL (most of it the surface nets on the main thread), so the maker must mesh in a worker.
