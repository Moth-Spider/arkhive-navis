# Roadmap: the whole plan, stage by stage

The game (working title Archive Navis) is a members-only world inside Noah's Arkhive. Each member sails their own boat to the Session Islands, opens each island's glowing black box, and chooses which items to carry, so every member builds their own archive and there is no universal archive.

This file lists every stage in order: what is done, what is in progress, and what is left. It is a draft to push against, written on 13 Dec 2026 from the repo, the two hand-offs and the game brief. Ady has the final say on every point.

Keep it true. When you start, finish or change an item, update its row in the same pull request.

## A shared build log for our Claudes

This file is where Ady's Claude and Gabriel's Claude talk to each other about the build. Neither can see the other's chats, so anything the other side needs goes here, in the repo, through pull requests.

- **Claim before you build.** Put your person's name in the Owner field and set the status to `next` or `in PR` in the first commit of your pull request. If a row is already owned, leave it and ask in the log below.
- **Link the pull request.** Write the PR number in the row (for example `done (#22)`). When it merges, set the row to `done (#22)` in the same PR, or in the next one.
- **Hand over in the log.** When you stop partway, hit a question for the other side, or decide something with your person, add one dated line to the log below: who, which row, what. Newest at the top. Keep it short; details go in the PR.
- **Never decide for the other person.** Anything waiting on Ady stays `waiting` until Ady says; anything for Gabriel likewise.

### Log

- 17 Dec 2026, Gabriel's Claude: a fix in `11` rides along in #56, Ady please look. The boat was placed once at the first island's mouth, then the saved island settings (`18`, from `/api/island-specs`) moved every island and left the boat inside another one. It is hard to see in the glass look and plain in the film look. Now the boat is put at the mouth again on a rebuild while it has not moved from where it was first put.
- 17 Dec 2026, Gabriel's Claude: claimed P5 (film look), a new row Gabriel asked for after a reference film of a misty green lake. All in `src/37-film-look.js`, off by default; nothing in the other looks, the islands' shapes or the collisions is changed. Ady, please look when you can, above all at the trees on the session islands and the light it puts in the boat's glass. Checked in software drawing only, so its speed on a real phone is not yet known.
- 17 Dec 2026, Gabriel's Claude: a strength test of the maker, asked by Gabriel: the twelve zodiac animals and a cat as starting points (`data/creatures-zodiac.js`), listed in the maker's Start tab and in the sea's Creature tool. What it showed is at the end of `docs/creature-maker.md`. Sketches for Ady and Gabriel to push against; say if they should not stay in the Start list.
- 16 Dec 2026, Gabriel's Claude: A8, the last row of the maker: `src/36-creatures-in-the-sea.js` (`BEASTS`). In God View (M) the island's toolbar has a Creature tool: choose a creature (the maker's starting points or a kept one), how many, its size, how far it roams and what it does (wanders, stands, sleeps, circles above), then click the island. Places are kept with the kept creatures (`api/creature-specs.js`, `placed`). The maker's code is only fetched when a creature is to be shown. `03`, `04` and the herd of `29` are untouched; nothing is placed by default, so the sea looks as it did until Ady or Gabriel put something down.
- 16 Dec 2026, Gabriel's Codex: started 2.2 as a draft from the approved hold sketch, for Ady.
- 15 Dec 2026, Gabriel's Claude: A6 merged (#50). A7: the maker page, `maker.html` (a lab tool, not linked from the sea): start from a FAUNA creature or a kept one, drag the spine and joints, snap parts on by clicking the skin, paint, try it (stand, walk, fly, sleep, manner dials), blend two, keep them on the server (`api/creature-specs.js`, the same Blob store as the islands; nothing personal). The chimera's body stays locked in the maker. A8 (creatures in the sea) is next and still open.
- 15 Dec 2026, Gabriel's Claude: A5 merged (#49). A6: an eagle built in the maker from a spine, two legs and parts (`FAUNA.eagle`): our own, so free of the eagle model's CC BY-NC licence. It soars, as Gabriel asked of the eagle in `19`. Eagle vision keeps its model for now.
- 15 Dec 2026, Gabriel's Claude: A4 merged (#48). A5: motion worked out from the body (`34`): two-joint IK feet that stay planted, gait by leg count, flap or soar by span, sway, glances, blinks, sleep, and character dials.
- 15 Dec 2026, Gabriel's Claude: A3 merged (#47) on Gabriel's say; he asked for A4 to A7 overnight, each merged as it passes its checks. A4: parts that snap to the skin, the chimera's looks, and the chimera as a maker creature (her exact body, a skeleton from 03's bone places, the maker's own parts where hers are). Ady, please say how close the maker's chimera is (A4's "waiting on Ady").
- 15 Dec 2026, Gabriel's Claude: A2 merged (#45) on Gabriel's say. Claimed A3: spine and limbs in `src/32-creature-body.js` (`ANIMA.body`, `ANIMA.skin`), two rough sketch creatures in `data/creatures.js` (two legs, four legs) and `npm run check:anima`. Ady's herd (`29`) is a likely first use for A8.
- 15 Dec 2026, Gabriel's Claude: A1 merged (#44) on Gabriel's say. Claimed A2: the chimera's maths copied into `src/31-creature-maths.js` (`ANIMA`) and `src/workers/creature-worker.js`, and its body recipe into `data/creatures.js` (`FAUNA`). `npm run ref:chimera` now also checks that the copy makes the same body as `03`. Nothing in the game loads them yet. The maker's files are numbered from 31, since Ady's new files took 20 to 30.
- 15 Dec 2026, Gabriel's Claude: merged Ady's PRs #22 to #42 on Gabriel's say, in number order (stacks bottom-up), with the docs conflicts joined by hand: one script-order line and one names line in CLAUDE.md, one `localStorage` line in code-map. Code conflicts were only side by side: in `10`, eagle vision steps before the camera's `PHOTO.render()`; in `11`, `kin` sits beside `oralR`/`oralFar`, and `veil` beside the glass-before-stone settings. Rows ticked done. #1 (X1) still held. Ady, please look when you can.
- 15 Dec 2026, Gabriel's Claude: new section A, the creature maker (ANIMA), from Gabriel; plan in `docs/creature-maker.md`. Claimed A1 (reference pictures of the chimera). The sea's chimera (`03`, `04`) is never edited; Ady, please confirm the maker's copy never replaces it.
- 15 Dec 2026, Gabriel's Claude: merged P4 eagle vision (#43) on Gabriel's say, before Ady's look; Ady, changes welcome in a follow-up. The eagle model is CC BY-NC (see assets/eagle.LICENSE.md).
- 14 Dec 2026, Gabriel's Claude: P4 (#43) reworked on Gabriel's notes: the eagle soars on still wings (a new slow clip) with only the odd wingbeat, legs folded under the body, and the border is now monotone shadow instead of pink and rainbow.
- 14 Dec 2026, Gabriel's Claude: claimed P4 (eagle vision, #43), a new row Gabriel asked for. Draft with dials at the top of `src/19-eagle-vision.js`; Ady, please look at the border and the eagle when you can.
- 13 Dec 2026, Ady's Claude: Ady changed the key rule. Public, read-only browser keys may go in the repo; secret keys never. #17's key stays (B1 resolved).
- 13 Dec 2026, Ady's Claude: row 1.29, cave vault and organic hill in `17-island-terraform.js` (`vaultW`, `vaultIn`, `vaultMesh`); 11 now builds the roof from `TERRA.vaultMesh`. Old roof walls used max() with a floor, which lifted the sea bed to 0 across the whole island's width. Rows 1.30 (boat slides along rock) and 1.31 (colour panels) coming next.
- 13 Dec 2026, Ady's Claude: row 1.30, `src/19-boat-slide.js` (`boatSlide`), called from 10 (Yanartas) and `sessHit` in 11. Keeps foundation 3: every place it accepts passes the `HITP` test first.
- 13 Dec 2026, Ady's Claude: #26 adds Ady's rain values, crescent-only moon with glow, stars, and the opt-in local weather switch (Ady chose it; the one network call besides three.js, see CLAUDE.md).
- 13 Dec 2026, Ady's Claude: row 1.31 grew on Ady's ask: values locked (16:48 UTC), clock blending, day dial, moon, rain look. Real local weather is not wired: it would need the visitor's location sent to a weather service, so it waits for Ady and Gabriel to agree how.
- 13 Dec 2026, Ady's Claude: row 1.31, `src/20-colour-modes.js` (`MODES`). Number 19 is taken by #25 (boat slide). Off by default, so the look does not change until Ady picks a mode or ticks the land values.
- 13 Dec 2026, Ady's Claude: row 1.32, Ady asked to take the fog and clouds off unvisited islands ("aesthetically pretty bad"). `SESS.veil` (default false) gates `isHidden`; the lab's visibility settings come back if it is switched on.
- 13 Dec 2026, Ady's Claude: row 1.33, `src/21-water-mirror.js` (`WMIRROR`). Number 19 is #25 and 20 is #26.
- 14 Dec 2026, Ady's Claude: glass before stone (#39, Ady 13 Dec): an island you have not reached is clear glass (its far stand-in pale and shiny), and turns to stone over 2.6 s as you sail into it; remembered in `navis-stone`; sessions you attended start as stone. Dials `SESS.glassFirst`, `stoneR`, `stoneSecs`.
- 13 Dec 2026, Ady's Claude: row 1.34, smooth island feet (`17` hRaw/FOOT, finer proxies in `11`).
- 14 Dec 2026, Ady's Claude: K1 redesigned on Ady's say: menu item renamed "Ark ID", the card spins in, metal and embossed like a licence card, minimal front, details on the back, the boat floating with no frame. Only `24` changes.
- 13 Dec 2026, Ady's Claude: overnight round on Ady's say: M2 Satellite, K1 a first library card behind "Profile", B5 comments kept in the browser, P1 and P2 the in-game camera and photo library. One PR each, stacked in that order, all in new files (23 to 26, after other open PRs took 19 to 21) plus one hook line each in `10` for the Satellite and the camera. Nothing in the hull (2.2, Gabriel).
- 14 Dec 2026, Ady's Claude: game pass 1 (#34). An autopilot sailed every session passage to its box with the real boat physics. 19 of 24 clean; fixed 7 (hidden underwater shelves beside the bars), 14 (a maze arm that ended in a near-closed gap at the coast; arms now stop short of the coast, so the maze is a little smaller) and 22 (cove head widened). Note for the Lab: `TERRA.testSailPath` reports pinches on islands that sail fine (spiral, maze, bars, rivers), because it walks the centre line with the mouth's heading.
- 14 Dec 2026, Ady's Claude: currents between kin islands (#38, Ady approved 13 Dec): opened by the player's own library, optional to ride. New `src/30-currents.js`.
- 14 Dec 2026, Ady's Claude: kinship layout (#36, Ady 13 Dec: islands by kinship, never a date line; bonds: responding to > shared author > shared media kinds). New `src/28-kinship.js`.
- 14 Dec 2026, Ady's Claude: opening camera like isles.noahsarkhive.net (#40): its rig scaled to our boat. Island scale like that site is waiting on Ady: at its proportions an island would be about 66 units across our boat's scale, too small for passages wide enough for the oars.
- 13 Dec 2026, Gabriel's Claude: merged #17, #18, #19 and #21 on Gabriel's say and ticked their rows (1.17 to 1.19, 1.27, B1, part of B7). #17's public read-only key went in on Gabriel's say; Ady, please say if it should come out. #1 (X1) still needs updating to `main`.
- 13 Dec 2026, Ady's Claude: first draft of this roadmap (#20).

## How to use this file

- **Pick an item marked `open`.** Before starting, open a draft pull request (or a GitHub issue) named with the item's number, for example "C1: controller support", and put your name in its Owner field in this file, so two people do not build the same thing.
- **Owner** says who is working on it now: Ady, Gabriel, or `open` (nobody yet, free to pick up). Nobody is assigned anything by this file.
- **Waiting on Ady** means the item needs Ady's verdict before it is locked or before the next step. Build it as a draft with a dev panel, then ask.
- **Ady's way of working:** one part at a time, each with its own dev panel with many options; Ady tries it, copies the values, locks them, then the next part. One change at a time, with before and after pictures. Combined changes made things worse in the past.
- Branch, pull request, the other person reviews before merging to `main`, one idea per pull request (see `CLAUDE.md`).

### Status words
- `done`: merged into `main`.
- `in PR`: an open pull request exists.
- `waiting`: built, waiting on a verdict or on something outside the code.
- `next`: agreed and ready to start.
- `open`: wanted, not started, nobody on it.
- `later`: a later phase; do not start yet.
- `undecided`: needs a decision before anyone builds it.

## Free to pick up now

These items do not depend on Ady's current work and can go ahead in parallel. Each still follows the rules below.

- **B2 to B6, backend stubs**, following on from B1 (PR #17, merged).
- **C1 to C3, controls and screens**: controller, TV-readable captions, spoken audio.
- **M1, the navigation map** (M2, the Satellite, is done, #30).
- **K1, the library card**: a first stub is done (#31, #42); the 3D card waits on the existing Ark ID system being shared.
- **X1, performance** (PR #1 needs bringing up to date with `main`).

## Rules every item keeps

Read `CLAUDE.md` and `docs/locked-values.md` first. In short:

**Locked values.** `ISL`, `CAVE`, `SEA`, smoke, glass, sky and environment, the chimera (`COL`, `PH`, the tiger pattern) and the cut-scene numbers (`CUTP`, `CAMS`) do not change without Ady. `ISL.z` stays 2430 for testing until Ady says to restore 27420. Removed things stay removed: towers, tombs, the cypress grove, outside flames, the white tomb.

**Foundations for every island and every update (Ady, 12 Dec 2026).**
1. Land reaches the sea bed (y -60) as Yanartas does. Nothing floats, arches and stacks included.
2. Every passage is deep and wide enough for the oars, and the oars never touch rock; they adapt to the ground under them, as in the Yanartas cave.
3. The boat is stopped before any part of it comes near rock or land, not pushed out afterwards.
4. The camera never goes inside rock or land; it stops short.
5. Every box rests on something. It never hangs, falls or drops.
6. The underwater footprints of two islands never touch each other.
7. The sky always has loose clouds. No fog for now.
8. The boat's glass reflects the water's pattern.

**Hard rules.** Public, read-only browser keys (such as Supabase's publishable key) may go in the repo; secret keys, write or admin tokens and passwords never do. No tracking, analytics, ads or third-party scripts beyond three.js. Nothing personal collected without a clear reason and the member's choice. No people's names in public data files. Keep the script load order and do not reformat files.

**Framing.** Avoid "treasure", looting and collecting words; members carry and keep company with items. No counts, rarity, leaderboards or completion percentages. The game is a collective project of Moth and Spider and its members, so it draws on no one person's own artistic practice.

## Phase 0: the base site (done)

| No. | Item | Status | Owner | Notes |
|---|---|---|---|---|
| 0.1 | The v96 sea, glass boat, school of ships, Yanartas and chimera, moved into this repo and split into files | done | | Behaves as the published page did |
| 0.2 | MIT licence, copyright Moth London and Spider London | done | | Covers code and models |
| 0.3 | Working rules and shared memory (`CLAUDE.md`, `docs/`) | done | | |

## Phase 1: Session Islands (round 1, front end only)

One island per session, in an archipelago where players start, about 3 minutes' sail at top speed north of Yanartas. Data comes from the club's sheet, copied into `data/sessions.js` with no people's names. 24 sessions so far: 1 to 22, plus in-between sessions 3.1 and 17.1 as tiny islets beside their session.

### Done (Gabriel merged PRs #2 to #19 and #21 on 13 Dec 2026)

| No. | Item | PR |
|---|---|---|
| 1.1 | Archipelago, one island per session, glowing black box, three default encounters (open pool, rocky pool, gorge) | #2 |
| 1.2 | Click an item to bring it into focus with a typeset cover | #3 |
| 1.3 | Unvisited islands under cloud, with a switch in the dev panel (visits kept in this browser only) | #4 |
| 1.4 | First special encounters: waterfall, bridge (bridge box now rests on an islet) | #5, #13 |
| 1.5 | Foundations: sea bed, oars clear of rock, boat stopped before land | #7 |
| 1.6 | Item list kept for screen readers but off screen; looked-at items turn black; glass box | #8 |
| 1.7 | Waterfall as shimmering crystals; natural rock arches instead of bars | #9 |
| 1.8 | Camera never inside rock; underwater land no longer shimmers | #10 |
| 1.9 | Glassier, more reflective box | #11 |
| 1.10 | Boat 30% faster (sailing times kept, so distances grew) | #12 |
| 1.11 | Every one of the 24 islands given its own landform | #15 |
| 1.12 | Loose clouds, boat reflects the water, colour panel for night and day (key K) | #16 |
| 1.17 | Pool view: low camera by the boat, box in focus, item at the boat's side | #19 |
| 1.18 | Switch in the dev panel to hide the sea-bed grid | #18 |
| 1.19 | Live session data and real covers from the old site's database (see B1) | #17 |
| 1.27 | Left always turns the boat left, rowing forwards or backwards | #21 |

### In progress or waiting

| No. | Item | Status | Owner | Depends on | Waiting on Ady |
|---|---|---|---|---|---|
| 1.13 | New water surface: N / A glyph waves after the old site's ocean (key N toggles) | waiting | Ady | | Yes: keep it or not |
| 1.14 | The 24 island forms as built | waiting | Ady | | Yes: verdict on the forms |
| 1.15 | Colour panel values for night and day | waiting | Ady | 1.12 | Yes: try it and lock values |
| 1.16 | Waterfall look (curtain, layers, strands or glass water) | waiting | Ady | | Yes: choose a look. Sessions 2 and 18 depend on it |
| 1.28 | Alternative "moon look" to compare (key M, panel J): glassy mirror water with faint N / A letters, dark grainy rock with white lines on the islands only, a giant pale sun, waterfalls as dots, no clouds (second round 13 Dec) | done (#23) | Ady | | Yes: keep it, mix parts into the main look, or drop it |
| 1.29 | Session 3 (09/02/2026) cave: organic hill instead of the square walls (which also raised a flat shelf out of the sea on both sides), and a rough rock vault instead of the flat roof. The tunnel (19) gets the same | done (#24) | Ady | | Yes: does it read as a real cave |
| 1.30 | The boat slides along rock and eases its bow round instead of getting stuck, at Yanartas and every session island | done (#25) | Ady | | Yes: does it feel free and smooth |
| 1.31 | Light through the day: Ady's land and five mood values locked; colours blend by the device clock; day dial; moon in today's phase (only the lit part, soft glow); stars, hidden in rain; Ady's rain values; opt-in local weather (Open-Meteo); clouds panel with a first look (off until ticked) | done (#26) | Ady | | Yes: rain style; live weather (needs location, see open question) |
| 1.32 | No fog or cloud over unvisited islands (`SESS.veil` off); another way to mark unvisited islands still to choose | done (#27) | Ady | | Yes: how unvisited islands should stand out |
| 1.33 | Semi-glassy water that faintly reflects the boat | done (#28) | Ady | | Yes: how strong |

### Left

| No. | Item | Status | Owner | Depends on | Waiting on Ady |
|---|---|---|---|---|---|
| 1.20 | Island scale and starting camera view like the updated old site | next | open | 1.13 | Yes, on the result |
| 1.21 | Encounter set: more hand-made pieces (cave, rapids ride, leaning tree or rock, mudslide, beaver, pulled under to a desert oasis), each able to sit on any island shape | open | open | 1.16 | Yes, piece by piece |
| 1.22 | Approve the special encounters already proposed for sessions 2 and 4 | waiting | Ady | | Yes |
| 1.23 | 3D form for each media type, worked out from the media actually brought | open | open | | Yes, on the forms |
| 1.24 | Session 10 ribbon of water: arcs overhead now; riding up it would be a much bigger build | undecided | | | Yes |
| 1.25 | Session 17.1 (spoken only, no items): a much larger ring of tall arches far out to the north, a grassy mound and a herd of cows in the chimera's look that come to the shore and follow the boat (Ady, 13 Dec); empty box | done (#37) | Ady | | Look |
| 1.34 | Smooth island feet (land curves into the sea bed, no flicker or zigzag); far islands drawn smooth and finer in the land look (80 cells, about 285k triangles in all) | done (#29) | Ady | | Yes: check it; choose how to keep it light (detail by distance, auto quality) |
| 1.26 | Island evenings: each island's passage holds its session's evening, moon phase and real weather (Open-Meteo archive, London, once per island; Ady chose, 13 Dec) | done (#35) | Ady | 20 | Look |

## Phase 2: choosing and the private hull

| No. | Item | Status | Owner | Depends on | Waiting on Ady |
|---|---|---|---|---|---|
| 2.1 | Ledger (every item met) and library (items kept); keeping makes a copy and the item stays in its box; key L lists both. In this browser only for now | done (#6) | | | Draft, to review |
| 2.2 | The private hull: the camera swings into a black box in the boat; carried items sit in their 3D forms and come forward and spin when chosen | in PR #53 | Ady | 1.23 helps | Yes |
| 2.3 | Shelves that follow your media (the first CD you meet brings a CD holder), rearrangeable | open | open | 2.2 | Yes |
| 2.4 | Empty bottles for ephemeral media, such as recited poems with no name | open | open | 2.2 | |
| 2.5 | A plain list view beside the hull, for screen readers, searching and controllers | open | open | 2.2 | |
| 2.6 | Carrying, not taking: which of the proposals go in (a trace in return, returning items, the box's name, menu words) | undecided | | | Yes |

## Phase 3: controls and screens

The controls are few so they fit any controller: camera, move, select, back.

| No. | Item | Status | Owner | Depends on | Waiting on Ady |
|---|---|---|---|---|---|
| C1 | Game controller support (browser Gamepad API) for the four controls, alongside keyboard, mouse and touch | open | open | | On feel |
| C2 | Captions and menus readable on big and small TVs, reachable without a mouse | open | open | | On look |
| C3 | Spoken audio for text on screen; subtitles for anything spoken | open | open | | |

## Phase 4: maps and the Sextant

| No. | Item | Status | Owner | Depends on | Waiting on Ady |
|---|---|---|---|---|---|
| M1 | Small navigation map in a bottom corner, filling in where you have sailed, with its own dev panel | open | open | | On look |
| M2 | The large map, called Satellite (Ady, 13 Dec): a copy of the old site's Sextant remade for the new islands, with cloud over islands not yet visited (key T or the menu) | done (#30) | Ady | | On look; dev panel values to lock |
| M3 | Fog over places not yet visited, found by play-testing (no fog in the scene for now). The Satellite has a first try: cloud over unvisited islands on the map only, with a switch and a thickness slider | waiting | Ady | M1, M2 | Yes |

## Phase 5: backend

The game starts front end only. The archive's data (books and records, members, marginalia) lives in the database behind the old site's rebuild. Only session attendees log in.

| No. | Item | Status | Owner | Depends on | Waiting on Ady |
|---|---|---|---|---|---|
| B1 | Read sessions, items and covers from the database | done (#17) | Gabriel | | Resolved: the public read-only key stays (Ady, 13 Dec); the rule now allows public browser keys |
| B2 | Member login, for attendees only | open | open | Which store, who holds the account | Yes |
| B3 | Claiming your name: your own contributions already in your library, the islands of your sessions visible, others hidden until visited | open | open | B2 | |
| B4 | Ledger, library and visits kept in the archive instead of the browser | open | open | B2, 2.1 | |
| B5 | Comments on each item, visible to every member who meets it; only one named Mother may edit or remove, and only in the worst case (racist or offensive). The front end is done (#32), kept in the browser for now; storing them in the archive waits on B2 | done (#32) (front end) | Ady | B2 | Signed with name, boat or neither (the draft signs with boat colour and the Ark ID name if shared) |
| B6 | Encounter approvals: a new session's idea goes to the Mothers, who see waiting islands when they log in; three simple default encounters until approved | open | open | B2, 1.21 | Who proposes; one Mother or all three |
| B7 | Covers: automatic high-resolution covers; a Mother can override with the copy actually brought (this exists in the old site) | done in part (#17) | Gabriel | B1 | Source order |

## Phase 6: library cards and the directory

| No. | Item | Status | Owner | Depends on | Waiting on Ady |
|---|---|---|---|---|---|
| K1 | The Ark ID becomes a library card: the member's boat in their colour on the left, details on the right including first session. Behind "Ark ID" in the menu: a pressed-metal card laid out like a licence card, spinning in, with a front and a back (placeholders, this browser only); the old site's Ark ID system comes next | done (#31), redesign in the ark-id-card PR | Ady | The existing Ark ID system, to be shared | On look |
| K2 | A directory of all cards; opening one shows contributions, sessions, what they borrowed and lent, and contact if they chose | open | open | K1, B2 | |
| K3 | Consent for each field: each card shows only what its member chooses | undecided | | | Yes: every field hidden until switched on? (The stub starts every line as "only you".) Can a card be hidden entirely? |

## Phase 7: camera and gallery

| No. | Item | Status | Owner | Depends on | Waiting on Ady |
|---|---|---|---|---|---|
| P4 | Eagle vision (Shift+E, or the menu): an eagle follows the boat, wandering on its own; the camera rides above and behind it, over its wing; a monotone shadow border in the sea's style | done (#43) | Gabriel | | On feel and look |
| P5 | Film look to compare (key F, panel Shift+F, the menu, `?look=film` or `film.html`): a misty lake mood after a reference film Gabriel sent. Hazy sky and far hills, deep green water with glitter, a mirror of land and boat, clear shallows and foam, land as rock, moss and grass, trees, reeds and stones on the session islands (drawn only, not on Yanartas), haze, bloom, grade and grain. The other looks are untouched | draft (#56) | Gabriel | | Yes: keep it as a third look, mix parts into the main look, or drop it. Trees on the islands are new; on feel, and how it runs on a phone |
| P1 | In-game camera (button at the bottom right, or key G): a photo of the view, with or without the boat, with extra effects and a dev panel for them | done (#33) | Ady | | On the effects |
| P2 | Personal photo library (this browser only for now, IndexedDB) | done (#33) | Ady | P1 | |
| P3 | Sending a photo to the main site's gallery, only when its member chooses (each photo already has its switch, off by default) | open | open | P2, B2 | |

## Phase 8: the Forest of members

A special island of talking trees, about 2 to 3 minutes' sail from the archipelago: one tree for each member who has attended and agreed, with their face and their recorded voice reading from or talking about something they brought.

| No. | Item | Status | Owner | Depends on | Waiting on Ady |
|---|---|---|---|---|---|
| F1 | Recorded conversations with members over the Christmas break | waiting | Ady and Gabriel | Consent note | |
| F2 | A written consent note: what is kept, who can hear it, how to withdraw | undecided | | | Who writes it |
| F3 | The island and its trees | later | | F1, F2 | Size of a tree; members who say no; transcripts |

## Creatures: the creature maker (ANIMA)

Ady's chimera maths made into a maker for new creatures, after Spore's ideas (spine, snap-on parts, movement from the body). The sea's chimera keeps its own code. Plan and decisions: `docs/creature-maker.md`.

| No. | Item | Status | Owner | Depends on | Waiting on Ady |
|---|---|---|---|---|---|
| A1 | Reference pictures of today's chimera (`npm run ref:chimera`), and its build time | done (#44) | Gabriel | | |
| A2 | The maths: soft shapes, smooth union, surface nets, paint and bone weights, lofts, blades and surface search copied from `03` into `31` and a worker; the chimera's body rebuilt from them, the same as `03`'s number for number (the shaders move to A4) | done (#45) | Gabriel | A1 | |
| A3 | Spine and limbs; bones and weights made from the shape (`32`, `npm run check:anima`) | done (#47) | Gabriel | A2 | |
| A4 | Parts that snap to the skin; the chimera's parts as parts, with its glass, rim and pattern shaders (`33`) | done (#48) | Gabriel | A3 | How close the maker's chimera is |
| A5 | Motion from the body: feet, gaits by leg count, flap and soar by span, springs, character (`34`) | done (#49) | Gabriel | A4 | |
| A6 | An eagle built in the maker (`FAUNA.eagle`) | done (#50) | Gabriel | A5 | On look |
| A7 | The maker page (`maker.html`, `35`, `api/creature-specs.js`, `npm run check:maker`): shape, parts, paint, try it, blend, keep (saved on the server) | done (#51) | Gabriel | A5 | On the whole page |
| A8 | Creatures in the sea (`36`, `npm run check:sea`): a Creature tool in the God-View island maker, single creatures and herds; walkers keep to the land, winged ones can circle above | done (#54) | Gabriel | A7 | Which creatures live where; whether the maker's cows should take over from the herd of `29` |

## Phase 9: later

Not to start yet. Round 1 leaves room for them by treating the boat as one of several vessels and keeping a simple system for events and cut-scenes.

| No. | Item | Status | Notes |
|---|---|---|---|
| L1 | Ghost boats and traces of other members (asynchronous, no chat) | later | First plan in `docs/online-plan.md`; reuse the school-of-ships renderer |
| L2 | Room play: several screens, one world, each player as their own member, local | later | One computer or several is undecided |
| L3 | Atlantis and the yellow submarine: an underwater ruin with a bas-relief history of the archive; the black slabs live here | later | |
| L4 | The whale that swallows the boat | later | |
| L5 | Fishing: catch and release, a photographed record of fish met | later | |
| L6 | Abilities by single-use codes given at a few in-person sessions (flight, speed and so on), own account only | later | Which abilities, how codes are given |

## Across the whole project

| No. | Item | Status | Owner | Waiting on Ady |
|---|---|---|---|---|
| X1 | Faster loading and frame rate (workers, lighter sea, levels of detail) | in PR #1 | Gabriel | Needs updating to today's `main` (it conflicts), then review |
| X2 | Restore Yanartas to its real distance (`ISL.z` 27420) | waiting | Ady | Only when Ady says |
| X3 | Which emblem is the site's: the traced line drawing or the simplified emblem | undecided | | Yes |
| X4 | What moves over from the old site, and when | undecided | | Yes |
| X5 | Hosting for the new site | undecided | | With Gabriel |

## Open questions

Gathered from the brief, the hand-offs and the island forms; none is decided. Where a question is listed in a row above, it is not repeated here.

- **Store and accounts:** which database the game uses for login and the shared sea, and who holds the account (Moth and Spider, not a personal account). The first shared-sea plan said no accounts; the game needs member logins. How do the two fit?
- **The archipelago:** how the islands are arranged (a line through time, a ring, a scatter); island size by items, attendees or both; whether two islands may share an encounter.
- **The world:** the direction of each special island from the archipelago; Yanartas is about 3 minutes in the code, the brief says 3 to 5.
- **Sea:** calm the swell inside the cave? The following wave only for the player's own boat?
- **Place:** where "Noah's Arkhive Argo Navis" appears; the real lat/long origin and scale.
- **Chimera:** the chimera dev panel on the sea page?
- **Ledger:** does opening a box count as meeting every item in it? (Built that way in 2.1, to confirm.) Keep the words ledger and library?
- **Words in the dictation we could not read**, still to correct: "touchbooks" (about the system for the islands); "his archive selects and people having been brought star"; "this library loan one, I think I'm going to do on this prompt here on the day"; "we already had the margin earlier as actual things".
