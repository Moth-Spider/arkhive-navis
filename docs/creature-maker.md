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

New files: `src/31-creature-maths.js` (`ANIMA`), `src/workers/creature-worker.js`, `src/32-creature-body.js`, `src/33-creature-parts.js`, `src/34-creature-motion.js`, `data/creatures.js` (`FAUNA`), `maker.html` + `src/35-creature-maker.js`, `api/creature-specs.js`.

## Reference pictures (A1)

`npm run ref:chimera` renders today's chimera alone (`tools/chimera-ref/index.html`, the real `src/03`, a seeded random) from six cameras, by night and by day, asleep and after five seconds of walking, and compares them with `tests/reference/chimera/` (24 pictures, 480 x 360). `--write` writes them again. It needs `npm install` (three 0.147.0) and Playwright's Chromium; software GL, about 17 seconds. The maker's copy of the chimera is measured against these pictures; the sea's chimera itself is never changed.

Measured 15 Dec: `makeChimera` takes about 2.6 seconds to build in headless software GL (most of it the surface nets on the main thread), so the maker must mesh in a worker.


## The maths (A2)

`src/31-creature-maths.js` (`ANIMA`) holds the chimera's maths, copied from `03` with the same sums in the same order: the soft shapes (`ell`, `cone`), the field (`sdf`, `smin`), the surface nets (`mesh`, with the box and step as options), `paint` (colour, the feathered-skin mask and four bone weights per point), `seat` and `normal` (the eye's search for the skin, made general so any part can snap on), and the crisp parts (`loft`, `blade`, `feather`, `placeBlade`). Its core needs no three.js, so `src/workers/creature-worker.js` runs the same file: `ANIMA.build(F,o)` meshes and paints off the page's thread.

`data/creatures.js` (`FAUNA`) holds the starting points. For now one: `FAUNA.chimera`, `03`'s `buildF` step for step with Ady's locked values copied line for line. `03` stays the source of truth; if it changes, copy its values again.

`npm run ref:chimera` now also builds the chimera's body through `ANIMA` (in the page and in the worker) and checks it against `03`'s own: positions, triangles, colours, mask, bone indices, bone weights and normals must be equal, number for number. Measured 15 Dec in headless software GL: 55,296 points, the same as `03`; about 1.3 s in the page and 1.4 s in the worker. A coarser grid for dragging is much quicker (in node: step .24 is about 6 times quicker, step .36 about 19 times).

The chimera's shaders (glass, rim, pattern, floor, skin, cut) move to A4, with the parts they dress.

The maker's files are numbered from 31 on (`31` to `35`), because Ady's new files took 20 to 30 on 15 Dec.

## Spine and limbs (A3)

`src/32-creature-body.js` adds `ANIMA.body(spec)`. A spec is plain data:
- `spine`: points from tail to head, each with a half height `h` and half width `w`. Soft shapes are strung along a smooth curve through them and melted into one trunk.
- `limbs`: chains of joints `[x, y, z, r]` hung from a point on the spine (`from`), drawn as the chimera's tapered tubes; `mirror` makes a pair.
- `shapes`: free soft shapes (a crop, a brow), each on a named bone.
- `colors`, and `h` (the grid step).

Bones come from the layout: one for each stretch of spine, running out both ways from a root stretch, and one for each limb segment, hung from the spine where the limb meets it. Their weights are `ANIMA.paint`'s, the chimera's own way: each point is carried by the bones of its nearest shapes, softly. `ANIMA.skin(built, bones)` makes a three.js `SkinnedMesh` that can be posed by turning its bones. `ANIMA.coarse(opts)` is the quicker grid for while a handle is dragged.

`data/creatures.js` has two rough sketches to test on, not finished looks: `FAUNA.sketches.wader` (two long legs, a long neck) and `FAUNA.sketches.grazer` (four legs). `npm run check:anima` builds each in the worker and checks that the body is one piece, that every point's weights add up to one, that turning a knee moves the shin and leaves the head still, and that the feet stand on the ground. It writes pictures (at rest and posed) to a folder (`--out`). Measured 15 Dec in headless software GL: the wader 13,240 points in about 0.7 s, the grazer 20,620 in about 1 s.

## Parts and looks (A4)

`src/33-creature-parts.js`. A part is plain data in `spec.parts`: `{kind, at, around, fwd, mirror, size, color, ...}`. `at` is where along the spine (0 tail, 1 head), `around` is degrees round the spine from the top (90 the right side, 180 underneath), `fwd` tilts towards the head or tail, and `mirror` makes a pair. A body that is not a spine (the chimera) places parts by a skin point `p`, a direction `n` and a `bone` name instead.

Each part finds the skin the way `03` seats the chimera's eyes: from inside the body it searches out along its direction until it reaches the skin (`ANIMA.seat`), then turns to lie along it (`ANIMA.normal`).
- **Soft parts** are more soft shapes, melted into the body as the chimera's comb and wattle are: `comb`, `wattle`, `ear`, `ridge`, `bulge`.
- **Hard parts** are crisp meshes, each hung on a bone so it follows the pose: `eye` (a glass bead and its core), `beak` (03's hooked beak line, upper and lower), `horn`, `shell` (03's log spiral), `tail` (a fan of 03's feathers), `wing` (secondaries and primaries on a shoulder and a wrist joint), `claws` (on limbs marked `claws`).
- `ANIMA.PART_DEFAULTS` gives every kind a sensible place, so the maker can add one by name.

**Looks** are `03`'s, copied: the glass (transmission, shine .63, reflect 2, as the chimera's `COL`), the bright rim (`withRim`) and the patterns (`PATGL`, `withPat`; named in `ANIMA.PATTERNS`). `ANIMA.look({color, pat, patColor, patScale, patWidth, glass})` makes one. `ANIMA.setDay` turns the rim dark by day.

**The chimera in the maker.** `FAUNA.chimera.makerBody` gives her exact body (the same as `03`'s, still checked by `npm run ref:chimera`) a skeleton built from the places `03` hangs her 16 bones: body, head, thigh, shank and foot on each side, the wattle lobes, the comb and the rump. `FAUNA.chimera.spec()` adds the maker's own parts where hers are: eyes from `03`'s eye search, her beak values, her shell values, wings and a tail fan. The body is hers number for number; the parts are close but not the same, and Ady should say how close they need to be.

`ANIMA.creature(spec)` builds the whole creature: the body in the worker, then the parts, as a group ready for the scene. `FAUNA.starts` lists the starting points.

## Motion from the body (A5)

`src/34-creature-motion.js`. Nothing is keyframed: `ANIMA.motion(creature)` works out the movement from the creature's own layout. It has four modes: `stand`, `walk`, `fly` and `sleep`.
- **Feet that plant.** Each leg is solved with two-joint IK (hip and knee) in the side plane, with the knee bending the way it does at rest. A foot on the ground stays where it was put while the body goes over it.
- **Gait by leg count.** Two legs step in turn. Four walk in the order back-left, front-left, back-right, front-right. Stride and pace come from the legs' length.
- **Flap or soar by span.** Wings wider than the body is long soar on still wings with the odd beat, as the eagle in `19` does. Shorter wings beat. In flight the legs fold under. A creature with no wings walks when asked to fly.
- **The rest.** Only spine bones that carry no leg sway, so a planted foot never lifts. The head glances, the eyes blink, the chest breathes. Asleep, the body folds down, the neck lowers and the eyes close.
- **Character dials** (`spec.character`): `speed`, `stride`, `bounce`, `sway`, `blink`, and `drunk` (the chimera's stagger: a wandering heading and a list).

`npm run check:anima` walks each starting point for three seconds. It checks that a foot on the ground moves less than a third as far as the body each frame (measured: about 0.006 against 0.14 to 0.16). It also checks that the wings move in flight.

## The eagle (A6)

`FAUNA.eagle` (`data/creatures.js`) is an eagle built in the maker:
- a spine of seven points, white from the neck up (`spineTags`)
- two feathered legs with claws
- yellow eyes and a hooked beak
- broad wings (13 each side, 7 notched primaries) and a fan of 12 tail feathers

Its wings are wider than the body is long, so `ANIMA.motion` has it soar on still wings with the odd beat, as Gabriel asked of the eagle in `19` (14 Dec). Its look is matte rather than the chimera's glass, so the dark body and white head read.

It is our own, made the chimera's way, so it is free of the eagle model's CC BY-NC licence (`assets/eagle.LICENSE.md`). Eagle vision (`19`) keeps its model for now; swapping it for this one would be a later choice for Gabriel and Ady.

## The maker page (A7)

`maker.html` (code in `src/35-creature-maker.js`, `ANIMA.maker`) is the lab tool: open it at `/maker.html` on the site, or `/maker.html#eagle` (or `#chimera`, `#wader`, `#grazer`, or a kept creature's id) to start from one. It is not linked from the sea. The tabs follow the Spore order:
- **Start**: a FAUNA creature, a kept one, a JSON file, or *Surprise me* (two of them blended at random and nudged).
- **Shape**: drag the white handles (the spine, tail to head) and the grey ones (the limbs' joints; a pair moves together) in 3D. Click one to size it; add or remove spine points, joints, limbs; add a pair of legs; stand it on the ground. While a handle is dragged the body is meshed roughly, then finely when it is let go. Ctrl+Z undoes.
- **Parts**: add any kind; *put it where I click* puts it on the skin where you click (on a spine creature as along/around/forward, so it stays put when the body changes; on the chimera as a point and a normal). Every number the part has is a slider.
- **Paint**: colours by tag (body, limbs, a head of its own colour), the pattern, and glass, shine and reflect. A change of look alone does not rebuild the body.
- **Try it**: stand, walk, fly, sleep, walk about, day or night, and the manner dials (speed, stride, bounce, sway, blink, stagger).
- **Blend**: two creatures met in the middle (`ANIMA.maker.blend(a, b, t)`): the spines and each limb's joints laid out at the same number of points and matched point for point; parts matched kind by kind; colours, look and manner mixed; anything only one has goes with whichever side is nearer. Stands the result on the ground.
- **Keep**: saved on the server under a name (`api/creature-specs.js`: the same private Vercel Blob store as the island lab, `creatures/state.json`). Only what ANIMA reads is kept, nothing about who made it. Without a store it keeps them in the browser and says so. Download or open a JSON file too.

Ady's chimera keeps herself: her body is built from `03`'s numbers and cannot be pulled about in Shape. Her parts, paint and manner can change, and she can be blended: before halfway the body stays hers, past it the other's takes over. The sea's chimera is never touched by the maker.

`npm run check:maker` drives the page as a person would (every start builds; a handle pulled and undone; legs added by the button walk; a horn put on by clicking the head; paint; blends; keep and let go; a surprise; no console errors) and writes pictures of the page.

## Creatures in the sea (A8)

`src/36-creatures-in-the-sea.js` (`BEASTS`), loaded last by `index.html`. In the God-View island maker (`18`, key M), with an island in focus, the toolbar has a **Creature** tool. Its panel asks which creature (the starting points and the kept ones), how many (1 to 12, a herd), its size, how far it roams and what it does: wanders, stands, sleeps, or circles above (for creatures with wings). A click on the island puts it down; a click on one that is there chooses it, to change it, drag it or take it away. Rings show each place and its reach.

- **Walkers keep to the land.** Every step asks the island's own ground (`TERRA.hAt`) and is only taken onto ground above 1.5, as the herd of `29` does; they stand on that ground and do not walk through each other. A walker cannot be put down on the water.
- **Fliers keep clear of it.** A creature with wings set to circle flies round its place, always well above the ground under it.
- **`ANIMA.motion` does the moving.** This file only steers: it takes how far the gait carried the creature each frame and spends it on the island, so feet still plant and the stagger still shows.
- **Kept on the server**, in the same file as the kept creatures: `placed` in `api/creature-specs.js` (actions `place` and `unplace`; a creature, an island's number, a spot on it and the dials, nothing else). Without a store, in the browser (`navis-creatures`).
- **The sea loads as before.** The maker's code (`31` to `34`, `data/creatures.js`, the worker) is fetched only when a creature is near the camera or the tool is opened. Creatures are meshed a little coarser than in the maker (step .3) and only made and moved near the camera (3200, as the herd).
- **Nothing of Ady's is replaced.** `03`, `04` and `29` are not edited, and no creature is put down by default. A size of 1 is about 6 high, near the cows of `29`.

`npm run check:sea` opens the sea, uses the tool with real clicks, and checks all of the above; it steps two minutes of the creatures' time and fails if a foot leaves the land.

Not done, on purpose: following the boat along the shore as Ady's cows do, flocking, perching and landing, sleeping at night, and leaning with the slope. Each is small once Ady and Gabriel say which creatures should live where.

## Strength test: the zodiac and a cat (17 Dec)

Gabriel asked for the twelve animals of the Chinese zodiac and a cat, to test the maker. They are in `data/creatures-zodiac.js` and show in the Start tab: rat, ox, tiger, rabbit, dragon, snake, horse, goat, monkey, rooster, dog, pig, cat. Each is only a spine, limbs and the maker's existing parts; nothing was added to the maker for them.

What held: all thirteen build as one piece with no errors, in 0.2 to 2.6 seconds (headless software GL), from 9,000 to 34,000 points; four legs, two legs and no legs all walk; a spine may wind sideways (the snake) or run very long (the dragon, 16 points); patterns and colours by tag read well once the glass is turned down.

What it showed is missing or rough:
- **No fur tail, whiskers, snout or mane of their own.** A tail is the thin start of the spine, a nose is a small dark bulge, a mane is a ridge. They read, but a tuft, whiskers and a flat snout (the pig) want parts.
- **Full glass hides colour.** At glass 1 a black leg or a pattern is nearly invisible on a dark ground; these use glass .3 or none.
- **Short legs slide.** The rat's and rabbit's feet slip about as far as the body moves each frame (the others a third or less); the stride does not shorten enough for very short legs. A rabbit walks rather than hops.
- **A body with no legs has no way of its own to move.** The snake glides forward stiffly; it wants a slither. Asleep it bends oddly.
- **Sleep is one pose.** Four-legged creatures fold their legs but do not lie down or curl (the cat, the dog).
- **Ears and horns have few dials.** A lop ear (the dog) and a swept-back horn (the goat) are hard to reach with `lift` and `curl` alone.
- **A bulge on the back leaves a dark slot** where it meets the body (the ox's hump).
