# The hold: hand-off brief for Codex

16 Dec 2026 · Gabriel Gayle (with Claude). Source sketch: `docs/sketches/hold.html`.

## Summary

Build the hold, the private hull inside each member's boat, into `Moth-Spider/arkhive-navis` as a new file that copies the approved sketch's look and behaviour. The sketch is a single HTML page; the job is to move it into the game's shared scene, its load order and its ledger, not to redesign it.

The ask for Codex, in one line: add `src/36-hold.js`, entered with key H from the boat, that reproduces The hold sketch inside the game, keeps the member's named books and picks in `localStorage`, and changes no existing file except `index.html` (one script tag) and the docs.

Gabriel signed off the sketch's feel on 16 Dec 2026. Roadmap row 2.2 is owned by Ady, so the build goes in as a draft pull request for her review (see Where it sits in the plan).

## The reference sketch

The approved sketch is [The hold](https://claude.ai/artifact/Q3VB9SZngfEyX2EdQvor9m), one self-contained HTML page on three.js r147. Codex cannot open claude.ai links, so the same file goes into the repo at `docs/sketches/hold.html`; treat that file as the source of truth for every number below.

What Gabriel asked for and approved, in order (15 to 16 Dec 2026):

1. A black box below deck, reached by the camera swinging down through the hatch.
2. Many more books: about 360, on 3 shelves along the back wall and 5 down each side, mixed heights, some leaning, some lying in flat stacks.
3. Less twee, edgier: no lilac, black and bone only, hard shadows, a low drone in place of chimes.
4. Edit functions to pick favourite books: name any book, pick up to 8, which stand face-out on the ledge with their titles printed on the cover.
5. Candlelight in place of the pendant bulb.

What the sketch does, so the build can match it:

- Tap or Enter on a book pulls it off its shelf, brings it to the front and turns it slowly; Esc or a second tap slides it back into its gap.
- A caption bar shows the title and author, with fields to name the book, Save, and Pick.
- The Edit shelves panel lists picks (reorder, unpick), adds a book by title (it takes a random unnamed shelf slot), searches named books, renames or unnames them, copies the picks as text, and clears everything after a second tap.
- Four carried forms (CD, recited poem in a bottle, film, found stone) sit on a low step at the front right, as in row 2.2.
- Names and picks are saved in `localStorage` under `hold-books-v1`.

## Where it sits in the plan

The hold is roadmap row 2.2 in `docs/roadmap.md`, Phase 2, "choosing and the private hull". It is marked `next`, owned by Ady, and waiting on her verdict, so Codex builds a draft for her, not a final.

| Row | What the roadmap says | Status | In this build |
| --- | --- | --- | --- |
| 2.1 | Ledger and library; keeping is a copy, the item stays in its box | done (#6) | Read from it, do not change it |
| 2.2 | Camera swings into a black box in the boat; carried items in their 3D forms come forward and spin when chosen | next, Ady | Yes: the whole sketch |
| 2.3 | Shelves that follow your media, rearrangeable | open | Not yet: books only |
| 2.4 | Empty bottles for ephemeral media | open | Not yet: the one bottle form stays |
| 2.5 | A plain list view beside the hull | open | Partly: the Edit shelves panel is a first list |
| 2.6 | Carrying, not taking: menu words and returns | undecided | No |

In the first commit, add a dated line to the roadmap's Log ("Gabriel's Codex: started 2.2 as a draft from the approved hold sketch, for Ady") and set 2.2's status to `in PR #N`. Keep Ady as owner.

## What to build in the repo

One new file carries the whole hold, and the existing files get one guarded line each. This follows the pattern `16-pool-camera.js`, `19-eagle-vision.js` and `26-camera.js` already use.

### Files

| File | Change |
| --- | --- |
| `src/36-hold.js` | New. Everything in the sketch's script: scene, shelves, books, candles, sound, input, edit panel. One global, `HOLD`. |
| `src/10-wake-and-main-loop.js` | One line beside the `PHOTO.render()` line: `if(typeof HOLD!=='undefined'&&HOLD.render(dt))` skips the sea's render while the hold is open. A `/* */` comment, no reformatting. |
| `index.html` | One `<script src="src/36-hold.js">` after `src/35-creature-maker.js`, plus the hold's CSS in a `<style>` block or a new `src/36-hold.css`. |
| `docs/code-map.md` | One row for `36`, and `hold-books-v1` renamed `navis-hold` in the `localStorage` line. |
| `CLAUDE.md` | Add `HOLD` to the names-taken list and `36` to the script-order line. |
| `docs/roadmap.md` | Log line and 2.2 status, as above. |

### How it runs inside the game

1. `HOLD` builds its own `THREE.Scene` and `PerspectiveCamera` once, the first time it opens, so the sea pays nothing until then. It reuses the game's renderer `R`; it must not touch the sea scene `S` or the chase camera `cam`.
2. Key H opens and closes it (H is free; checked on main 16 Dec). Esc puts a pulled book back first, then closes. Add a small "hold" button beside the existing on-screen controls for touch.
3. Opening: the screen fades through black for about 0.6 s, then the hold camera runs the sketch's swing down from above the hatch (`camFrom` to `camTo`, about 4 s, eased). Closing fades back to the chase camera. The boat keeps drifting on the sea behind the scenes; steering is paused while the hold is open.
4. The hold rocks with the real sea: read the boat's roll and pitch each frame and feed them to the hold group, in place of the sketch's sine waves.
5. Sound starts on the first open (a user gesture) and stops on close. Reuse the sketch's WebAudio code; no audio files.
6. Saved data moves to `localStorage` key `navis-hold`, shape `{names:{<slot>:{t,a}}, picks:[<slot>,…]}`, read once on load, with a one-time copy from `hold-books-v1` if present. The key goes in code-map's `localStorage` line.
7. The four forms on the step come from `LEDGER.library` (the items the member chose to keep, `12-ledger.js`), drawn with the same `FORMS` shapes as `11-session-islands.js`. With nothing kept, the step stays empty. Books in the library may later take shelf slots; leave a `/* */` note, do not build it.

### Names

Only `HOLD` is global. Everything else lives inside its closure. The sketch's short names (`R`, `S`, `cam`, `W`, `H`) clash with the game's, so rename them inside the module: `R` is already the renderer, `S` the sea scene, `cam` the chase camera.

## Look, light and sound to keep

Copy these values from `docs/sketches/hold.html` as they are. Put the tunable ones in a `HOLD.cfg` object with a small dev panel, because Ady tunes by dials and locks values afterwards.

| Part | Value in the sketch |
| --- | --- |
| Box | 14 wide, 8 high, 7 deep, open to the camera; edges as white lines at 0.22 opacity |
| Colours | black `#000`, walls `#050505`, bone `#d8d4ca` / `#efece4`, greys `#0d0d0d` to `#474747`; selection glow `#ffe7b3` |
| Sea light | thin white threads on a 256 px canvas, used as the walls' emissive map at 0.09 (floor 0.05) |
| Candles | 6: one on the ledge at (0, 1.725, -2.1) casting shadows, light 2.4; a floor cluster of 3 at front left, light 1.3; one on the step, light 0.7. Colour `#ffa552`, range 16, decay 1.7 |
| Flicker | each flame on its own three-sine wobble plus noise, leaning against the roll; a draught dims all to 55% about once every 12 s |
| Ambient | white at 0.035 |
| Books | about 360, seeded random (seed 11) so every member sees the same shelves; unnamed in greys, named in bone |
| Picks | up to 8, face-out on the ledge at y 2.4, spaced 1.6, leaning back 0.1 rad; cover canvas 256×360 with title and author in Archivo Narrow |
| Camera | fov 50; swing from (0, 22, 5) to (0, 3.7, 10.6), looking at (0, 3.1, -1.5) |
| Sound | low-passed brown noise at 220 Hz swelling with the roll, a 41 Hz drone pair, a hull groan every 6 to 15 s, a dry knock when a book is chosen, a paper slide when it leaves the shelf |
| Type | Archivo Narrow, square-cornered buttons, black panel with a thin bone border |

The sketch loads Archivo Narrow from Google Fonts. The game loads no fonts and allows no third-party scripts beyond three.js, so either ship the font file in `assets/` (it is under the SIL Open Font Licence) or fall back to the game's own type. Ask Gabriel which.

## Rules Codex must keep

Read `CLAUDE.md`, `AGENTS.md` if present, `docs/locked-values.md` and `docs/code-map.md` before writing code. The ones this build is most likely to break:

- **Plain scripts, no build step.** Classic scripts in one global scope, three.js r147 from the CDN. No modules, bundlers or npm packages in the page.
- **Do not reformat files.** The long one-line statements are real. Insert with `/* */` comments. Prefer the new file to edits in old ones.
- **One idea per pull request**, on a branch, as a draft. Gabriel or Ady reviews before anything merges to `main`.
- **No secrets, tracking, analytics or third-party scripts** beyond three.js. Nothing personal collected: book names and picks stay in the member's own browser.
- **Locked values stay put**: `ISL`, `CAVE`, `SEA`, glass, sky, the chimera, `assets/boat.glb`. The hold touches none of them.
- **Framing words**: members carry and keep company with items. No "treasure", "loot", "collect", counts, rarity, leaderboards or completion. The sketch says "pick" and "the ledge holds eight"; keep that, and show no "5 of 8" counter.
- **Ady's work**: do not change the boat model, the chimera, or anything Ady removed or likes (see `CLAUDE.md`).

## Acceptance checks

The pull request is ready when every box below is ticked, with before-and-after screenshots in its description.

- [ ] The page loads with no console errors and the boat appears ("loading the ship" goes away).
- [ ] H opens the hold; the camera swings down through the hatch; H or Esc closes it and the chase camera returns where it was.
- [ ] About 360 books stand on the shelves, the same for every visitor; candles flicker and cast moving shadows.
- [ ] Tapping a book pulls it forward; naming it and pressing Pick puts it face-out on the ledge with its title; reloading the page keeps it.
- [ ] Edit shelves: add, search, rename, unname, reorder picks, unpick, copy, and clear (two taps) all work.
- [ ] A ninth pick is refused with a short message, not a counter.
- [ ] Items kept in the library (key L) appear as forms on the step.
- [ ] Keyboard alone works: H, arrows, Enter, P, Esc, Tab into the panel.
- [ ] Sea frame rate with the hold closed is unchanged; nothing is built until the first open.
- [ ] No existing file is reformatted; the diff outside `src/36-hold.js` is a handful of lines.

To test headless, follow `CLAUDE.md`: Playwright with SwiftShader runs at 1 to 3 frames a second, so swap the CDN three.js for a local `three@0.147.0` and wait 20 to 30 s after opening before clicking, or the camera is still mid-swing. Raycast against hidden books needs care: hide an instance by moving it away and shrinking it, never by scaling it to zero, or clicks land on it.

## Open questions

- [ ] Ady: is the hold the 2.2 she had in mind, and should the build wait for her before it starts?
- [ ] Gabriel: ship Archivo Narrow in `assets/`, or use the game's own type?
- [ ] Should library books from the sessions fill shelf slots with their real titles, or stay separate from the member's own named books?
- [ ] Key H, or enter the hold by clicking the boat's hatch?
- [ ] Do named books and picks move to the archive's database once member login (B2) exists, or stay in the browser?
