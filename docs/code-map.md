# Code map

The page loads its classic scripts in order. They share one global scope, exactly as when it was a single script, so **the order in `index.html` matters** and a name defined in one file is visible in the next. Do not turn them into modules without testing.

| File | What is in it |
|---|---|
| `01-sea-and-scene.js` | renderer, scene, camera, the sea surface and swell (`SEA`, `swH`, `PU` the following wave), the sea bed, environment |
| `02-island-settings.js` | island and cave numbers (`ISL`, `CAVE`), the cave's shape functions |
| `03-chimera-model.js` | `makeChimera`: the whole creature (body, shell, wings, tail, eyes, beak), its walk and flight, sleep |
| `04-chimera-story-and-camera.js` | where the chimera sleeps, the wake-up story (`CHIS`), the cut-scene (`CUTP`, `CUT`, `CAMS`), the cut-scene camera, the camera dev panel (key C) |
| `05-island-terrain-and-fire.js` | the island terrain (`islandH`), its meshes, the crater lava and smoke, collisions with the island (`islHit`) |
| `06-boat-and-parts.js` | the boat: the hull zones, loading `assets/boat.glb`, per-part colour, sparkles (`SPECKS`) |
| `07-customiser.js` | the customiser screen and its camera |
| `08-theme-input-and-oars.js` | day and night, keyboard and touch input, handling (`TUNE`), the oars (`rowStep`) |
| `09-school-of-ships.js` | the school: seven rainbow glass ships (`spawnFleet`, `fleetMat`, `updateFleet`) |
| `10-wake-and-main-loop.js` | the wake rings, the lat/long readout, the main loop `frame()` |
| `../data/sessions.js` | `SESSIONS`: every session (date, theme, place) and its items (title, media, author, library status, responding to), read from the club's sheet. No people's names |
| `../data/island-specs.js` | `ISLAND_SPECS_DEFAULT`: committed baseline overrides for the Island Forming Lab (live edits persist across deploys & browsers via `/api/island-specs` in Vercel Blob) |
| `17-island-terraform.js` | `TERRA`: pure-math composable terrain planner, heightfield (`hAt`), upstream flow (`flowAt`), compacted mesh builder (`buildGeometryData`), and static `HITP` sail-path verifier (`testSailPath`). Loaded by both the page and `src/workers/island-lab-worker.js` via `importScripts` |
| `11-session-islands.js` | Active-island streaming engine (`SESS`): plans all session islands at boot (<2 ms), builds worker-backed LOD1 horizon silhouettes (~500–850 tris each, zero transmission) that seamlessly Bayer-dissolve into the full refractive glass island as you approach via a 3-slot LRU cache and Web Worker (`src/workers/island-lab-worker.js`). Supports hidden/shrouded visibility rules, physical upstream water currents + flow streaks, waterfalls, water ribbons, cave/tunnel roofs, arches, sculpt stamps, `sessHit`, `sessGround`, `sessCam`, `SESS.at` (for 16), `SESS.rebuild` (for 15), box/item focus |
| `16-pool-camera.js` | `POOL` (draft, loaded straight after 11, before 12): the pool view. When the boat comes into an island's pool (`I.P` round `I.px`, `I.pu`) or near enough that the box opens, the camera eases down low beside the boat with the box as its focus (`POOL.cam`, called from `frame()` in 10); an item brought into focus comes to the boat's side (`POOL.beside`, asked by `focusStep` in 11). Key V turns it off and on |
| `12-ledger.js` | `LEDGER` (draft): the ledger (every item met; opening an island's box meets all its items) and the library (items you chose to keep; keeping is a copy, the item stays in its box). A "keep a copy" button on the item card, and key L opens both lists. Kept in this browser only until the archive backend exists |
| `13-water-look.js` | `WATER` (test): the sea surface drawn as N / A glyphs rising and falling with the waves, after the old site's ASCII-wave ocean. Swaps `surf`'s fragment shader only (swell, wake rings and sea-bed grid unchanged). Key N toggles back to the grid. |
| `14-sky-and-colours.js` | `SKY` (draft): loose clouds that follow the camera (hidden in God-View); a small cube camera at the boat so her glass reflects the glyph water (`SKY.reflect`, skipping session terrain re-renders); the colour panel (key K) for night and day |
| `15-live-sessions.js` | `NAVDB` (draft): asks the MANGO website's database (`sea_sessions` view, read-only, no people) for the sessions and their items, replacing `SESS.data` and calling `SESS.rebuild()` if anything differs, plus item covers (`navdbCover`). See `docs/live-sessions.md` |
| `18-island-lab.js` | `ISLAND_LAB`: God-View Map Studio (Chart Overview + Island Focus from above, key M), Island Forming Lab drawer (key I or menu), direct canvas stamp/box/waypoint/drag-layout tools, Ady's 3-foundation diagnostics (`HITP` sail-path check + draft heatmap), New Session standard-island creator & auto-invite flow, and cloud persistence client (`/api/island-specs`) |
| `19-eagle-vision.js` | `EAGLE` (draft, loaded last): eagle vision. Shift+E (or "Eagle vision" in the menu) calls an eagle (`assets/eagle.glb`, fetched on first use) that soars round the boat on its own (still wings, slow wide turns, the odd few wingbeats); the camera rides a little above and behind it, over its right wing, and the edge of the screen falls into a monotone shadow with a hairline frame, a few pale motes and the occasional ghost of a flower. Hooks in `frame()` (10): `EAGLE.pre()` first, `EAGLE.step()` just before the render. Steps aside for the customiser, the cut-scene, the school and God-View. `tools/eagle-glb.py` rebuilds the model |
| `20-creature-maths.js` | `ANIMA` (not loaded by the game yet): the creature maker's maths, copied from `03` so the chimera's own code never changes: soft shapes (`ell`, `cone`), `sdf`, `smin`, the surface nets (`mesh`), `paint` (colour, pattern mask, four bone weights), `seat`/`normal` (03's eye search, for snapping parts to the skin), and `loft`, `blade`, `feather`, `placeBlade`. `ANIMA.build(F,o)` meshes in the worker. See `docs/creature-maker.md` |
| `workers/creature-worker.js` | Meshes and paints a creature off the page's thread, with `20`'s maths |
| `../data/creatures.js` | `FAUNA` (not loaded by the game yet): the maker's starting points. `FAUNA.chimera`: Ady's chimera body recipe, `03`'s `buildF` and its locked values copied line for line; `npm run ref:chimera` checks it still makes `03`'s body exactly |
| `../tools/chimera-ref/index.html` | Not part of the game: the chimera alone, from the real `03` with a seeded random, for the reference pictures in `tests/reference/chimera/` (`npm run ref:chimera`, see `docs/creature-maker.md`) |
| `../api/island-specs.js` | Vercel Node.js Function (Fluid Compute) reading/writing `islands/state.json` (plus rolling backup) in private Vercel Blob storage (`arkhive-navis-islands`) so saves persist across deploys and browsers |

`03-chimera-model.js` is the largest file (about 110 KB) and has very long lines: it came from a separate lab page. Edit it with care and keep changes small, so two people working at once do not collide.

## Saved in the browser
`localStorage` keys: `safina-parts` (the player's boat colours), `safina-theme` (day or night), `navis-looked` (items you have clicked, which turn black), `navis-ledger` and `navis-library` (item ids `session:index`, see `12-ledger.js`), `navis-visited` (session islands this browser has sailed to; a stand-in until the archive keeps it). The key prefix is from the boat's earlier name (al-safina).

## For the shared sea
The ghost ships should reuse the "school of ships" renderer (`09-school-of-ships.js`): each ghost is one cloned boat with its own material from `fleetMat`.
