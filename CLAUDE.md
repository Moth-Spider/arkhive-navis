# CLAUDE.md: working rules for this repo

Read this first, every session. It is the shared memory for Ady (ekabo donyi ezhava), Gabriel (Gabe) Gayle, and whichever Claude is helping. Moth London and Spider London own the project. Keep this file short and true; if something changes, change it here in the same pull request.

## What this is
Noah's Arkhive: a 3D sea (three.js r147, plain scripts, no build step) with a glass boat, a cave island and a chimera. Free and open, never monetised. Members are adults. The in-person sessions are small (about 10 people every two weeks) and the group is deliberately anti-memetic, so design for small numbers, not scale. Choose the simplest thing that works.

## How we work
- Everything is a draft to push against. Ady keeps the poetics, the writing and the sculptural thinking. Claude does structure, code, admin and translation into institutional language, and says so when it is unsure.
- Do not guess. If a date, name, number or detail is missing or conflicts with another document, ask.
- Work on a branch, open a pull request, and let the other person look before merging to `main`. Do not push straight to `main` except for the first moves of a new person.
- Small commits with plain messages. One idea per pull request.
- Flag defaults to Western, institutional or commercial framings (accounts, "engagement", growth, leaderboards, tracking). Offer alternatives. Say so if the pace of the work is cutting against the values of the practice.
- Voice: in text about the artistic work use "we". The artist name is **ekabo donyi ezhava**, always all lowercase. Organisation names: Moth London (Moth) and Spider London (Spider).

## Hard rules
- **Public keys only (Ady, 13 Dec 2026).** The repo is public, so anything in it can be copied by anyone. Public, read-only keys made to be used in the browser may go in, such as Supabase's publishable (anon) key, as long as the database's own rules let it read only what anyone may read. **Secret keys stay out, ever**: the service-role key, admin or write tokens, passwords, service-account files, `.env`. `.gitignore` covers the usual ones, but do not rely on it. If a secret is committed by mistake, tell the others at once and rotate it.
- No tracking, analytics, ads or third-party scripts beyond three.js from the CDN.
- **No secrets in the repo, ever**: no keys, tokens, passwords, service-account files, `.env`. `.gitignore` covers the usual ones, but do not rely on it. If one is committed by mistake, tell the others at once and rotate it.
- No tracking, analytics, ads or third-party scripts beyond three.js from the CDN. One agreed exception (Ady, 13 Dec 2026): the opt-in "use my local weather" switch in `20` sends a rounded location (about 10 km) to Open-Meteo, only after the visitor ticks it; nothing is stored but the choice.
- Nothing personal is collected. Any shared-sea data must be anonymous (see `docs/online-plan.md`).
- Do not change the **locked values** (`docs/locked-values.md`) without Ady's say-so. In particular `ISL.z` stays 2430 for testing until Ady says to restore 27420.
- Do not remove things Ady removed (towers, tombs, cypress grove, outside flames) or "fix" things Ady likes (the plume, the crater bowl, the mossy green).
- **Foundations for every island and every update (Ady, 12 Dec 2026):**
  1. Land reaches the sea bed (y -60): an island's slope runs on under the water down to the floor, as Yanartas does. Nothing floats.
  2. Every passage is cut deep and wide enough for the oars. The oars never touch rock: each blade lifts clear of the ground under it (`08`, using `islGround` and `sessGround`), as in the Yanartas cave.
  3. The boat never enters rock or land. It is stopped before any part of it (hull and oars' reach, `HITP`) comes near rock, not pushed out afterwards. Near rock it slides along the wall and eases its bow round (`boatSlide`, `19`), never sticks (Ady, 13 Dec).
  Any new island, passage, cave or feature must keep all three. Check them before a pull request.
- Do not edit `assets/boat.glb` or the chimera look casually; those are Ady's sculptural work.

## Code conventions
- Classic scripts loaded in order from `index.html` (`src/01` to `src/18`, with `data/sessions.js`, `data/island-specs.js`, and `src/17-island-terraform.js` before `src/11`, `src/16-pool-camera.js` straight after `src/11`, and `src/15-live-sessions.js` + `src/18-island-lab.js` after `src/14`, then `src/19-eagle-vision.js` last); they share one global scope. See `docs/code-map.md`. Keep that order.
- Check a new global name against the existing ones. Names already taken (not exhaustive): `SEA` (not `SW`, which is a swatch list in the customiser), `SWD`, `swDir`, `PU`, `swH`, `swUpdate`, `puAt`, `puFade`, `swW`, `swOm`, `swP0`, `swP1`, `CAVE` (not `CV`), `zCoast`, `zMouth`, `zT`, `zC`, `zW`, `cxz`, `hwE`, `chRad`, `chanTun`, `chanCh`, `chanAll`, `ceilY`, `chanFloor`, `platH`, `floorH`, `caveK`, `islM`, `islGround`, `HITP`, `R` (the renderer), `MR`, `rowStep`, `applyTheme`, `islTheme`, `surf`, `surfU`, `bed`, `zoom`, `zoomT`, `LK`, `CAMD`, `islBuild`, `islFire`, `islRebuild`, `CUT`, `CUTP`, `CAMS`, `CHIP`, `CHIS`, `SESSIONS`, `ISLAND_SPECS_DEFAULT`, `TERRA`, `SESS`, `sessHit`, `sessGround`, `sessCam`, `POOL`, `LEDGER`, `WATER`, `SKY`, `NAVDB`, `navdbRow`, `navdbMerge`, `navdbCover`, `navdbOffline`, `ISLAND_LAB`, `EAGLE`.
- Classic scripts loaded in order from `index.html` (`src/01` to `src/17`, with `data/sessions.js` just before `src/11`); they share one global scope. See `docs/code-map.md`. Keep that order.
- Check a new global name against the existing ones. Names already taken (not exhaustive): `SEA` (not `SW`, which is a swatch list in the customiser), `SWD`, `swDir`, `PU`, `swH`, `swUpdate`, `puAt`, `puFade`, `swW`, `swOm`, `swP0`, `swP1`, `CAVE` (not `CV`), `zCoast`, `zMouth`, `zT`, `zC`, `zW`, `cxz`, `hwE`, `chRad`, `chanTun`, `chanCh`, `chanAll`, `ceilY`, `chanFloor`, `platH`, `floorH`, `caveK`, `islM`, `islGround`, `HITP`, `R` (the renderer), `MR`, `rowStep`, `applyTheme`, `islTheme`, `surf`, `surfU`, `bed`, `zoom`, `zoomT`, `LK`, `CAMD`, `islBuild`, `islFire`, `islRebuild`, `CUT`, `CUTP`, `CAMS`, `CHIP`, `CHIS`, `SESSIONS`, `SESS`, `sessHit`, `sessGround`, `sessCam`, `LEDGER`, `WATER`, `SKY`, `NAVDB`, `navdbRow`, `navdbMerge`, `navdbCover`, `navdbOffline`, `MOON`.
- Classic scripts loaded in order from `index.html` (`src/01` to `src/19`, with `data/sessions.js`, `data/island-specs.js`, and `src/17-island-terraform.js` before `src/11`, `src/16-pool-camera.js` straight after `src/11`, and `src/15-live-sessions.js` + `src/18-island-lab.js` + `src/19-boat-slide.js` after `src/14`); they share one global scope. See `docs/code-map.md`. Keep that order.
- Check a new global name against the existing ones. Names already taken (not exhaustive): `SEA` (not `SW`, which is a swatch list in the customiser), `SWD`, `swDir`, `PU`, `swH`, `swUpdate`, `puAt`, `puFade`, `swW`, `swOm`, `swP0`, `swP1`, `CAVE` (not `CV`), `zCoast`, `zMouth`, `zT`, `zC`, `zW`, `cxz`, `hwE`, `chRad`, `chanTun`, `chanCh`, `chanAll`, `ceilY`, `chanFloor`, `platH`, `floorH`, `caveK`, `islM`, `islGround`, `HITP`, `R` (the renderer), `MR`, `rowStep`, `applyTheme`, `islTheme`, `surf`, `surfU`, `bed`, `zoom`, `zoomT`, `LK`, `CAMD`, `islBuild`, `islFire`, `islRebuild`, `CUT`, `CUTP`, `CAMS`, `CHIP`, `CHIS`, `SESSIONS`, `ISLAND_SPECS_DEFAULT`, `TERRA`, `SESS`, `sessHit`, `sessGround`, `sessCam`, `POOL`, `LEDGER`, `WATER`, `SKY`, `NAVDB`, `navdbRow`, `navdbMerge`, `navdbCover`, `navdbOffline`, `ISLAND_LAB`, `boatSlide`.
- Classic scripts loaded in order from `index.html` (`src/01` to `src/20`, with `data/sessions.js`, `data/island-specs.js`, and `src/17-island-terraform.js` before `src/11`, `src/16-pool-camera.js` straight after `src/11`, and `src/15-live-sessions.js` + `src/18-island-lab.js` + `src/20-colour-modes.js` after `src/14`); they share one global scope. See `docs/code-map.md`. Keep that order.
- Check a new global name against the existing ones. Names already taken (not exhaustive): `SEA` (not `SW`, which is a swatch list in the customiser), `SWD`, `swDir`, `PU`, `swH`, `swUpdate`, `puAt`, `puFade`, `swW`, `swOm`, `swP0`, `swP1`, `CAVE` (not `CV`), `zCoast`, `zMouth`, `zT`, `zC`, `zW`, `cxz`, `hwE`, `chRad`, `chanTun`, `chanCh`, `chanAll`, `ceilY`, `chanFloor`, `platH`, `floorH`, `caveK`, `islM`, `islGround`, `HITP`, `R` (the renderer), `MR`, `rowStep`, `applyTheme`, `islTheme`, `surf`, `surfU`, `bed`, `zoom`, `zoomT`, `LK`, `CAMD`, `islBuild`, `islFire`, `islRebuild`, `CUT`, `CUTP`, `CAMS`, `CHIP`, `CHIS`, `SESSIONS`, `ISLAND_SPECS_DEFAULT`, `TERRA`, `SESS`, `sessHit`, `sessGround`, `sessCam`, `POOL`, `LEDGER`, `WATER`, `SKY`, `NAVDB`, `navdbRow`, `navdbMerge`, `navdbCover`, `navdbOffline`, `ISLAND_LAB`, `MODES`.
- Use `/* */` comments when inserting into the long one-line statements.
- The long lines are real. Do not reformat files (it makes every line a conflict). Prefer adding a new file to rewriting a big one.

## Testing
- Headless Chromium with software GL (Playwright, swiftshader) runs at about 1 to 3 frames a second, so anything timed converges slowly. Swap the three.js CDN urls for a local `three@0.147.0`. `applyTheme(true)` gives day mode. Test collisions statically by stepping `islHit` along a heading.
- Before a pull request: load the page, check the console has no errors and the boat appears (the "loading the ship" text goes away).

## Where things are
- `docs/roadmap.md`: the whole plan, stage by stage: what is done, in progress and left, who is on what, and what is free to pick up. Update its row in the same pull request when you start, finish or change an item
- `docs/handover.md`: state of the site and open questions
- `docs/creature-maker.md`: the creature maker (ANIMA) plan; `npm run ref:chimera` checks the chimera's reference pictures
- `docs/locked-values.md`, `docs/code-map.md`, `docs/online-plan.md`, `docs/live-sessions.md`
