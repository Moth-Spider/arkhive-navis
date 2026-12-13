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
| `11-session-islands.js` | the session islands (draft): one island per session, in an archipelago about 3 minutes north of Yanartas where the boat now starts (`SESS.toYan`), made of Yanartas' glass (`islM`, shared). In-between sessions (3.1, 17.1) are tiny islets beside their session (`SESS.tinyR`). Each has a glowing black box reached by a passage of water (encounters: open pool, rocky pool, gorge; first special ones, `SESS.specials`: falls, a curtain of water across the way in, and bridge, where the box hangs from a bridge and drops into the boat; `SESS.drafts` proposes them for sessions 2 and 4, not yet approved); it opens near the boat and the items rise out as simple forms by media; click an item (or its line in the list) to bring it into focus with a typeset cover and its details (Esc or back puts it back). Islands not yet visited (and not in `SESS.attended`) sit under cloud until the boat sails into their waters (`SESS.hide`; visits kept in this browser only, as `navis-visited`). HUD line and item list, `sessHit` (land is solid, water is not; called from `frame()`; the whole footprint with the oars, `HITP`, is stopped short of rock by `SESS.draft`), `sessGround(x,z)` (the ground under the water, for the oars in 08), `sessCam` (holds the camera short of rock; called from `frame()`). Land under the water uses `islW`, the glass without its see-through pass, so it does not shimmer. Islands run down to the sea bed (`SESS.skirt`), passages are cut to `SESS.floor`. Dev panel (key I) |
| `16-pool-camera.js` | `POOL` (draft, loaded straight after 11, before 12): the pool view. When the boat comes into an island's pool (`I.P` round `I.px`, `I.pu`) or near enough that the box opens, the camera eases down low beside the boat with the box as its focus (`POOL.cam`, called from `frame()` in 10, which now passes what it looks at as `LKT`); an item brought into focus comes to the boat's side, so boat, box and item are in view together (`POOL.beside`, asked by `focusStep` in 11). It looks round the boat for a clear line past rock and rises if the boat hides the box; `sessCam` still holds it short of rock afterwards. 11 sets `SESS.at` (the island the boat is at). Key V turns it off and on (not kept). |
| `12-ledger.js` | `LEDGER` (draft): the ledger (every item met; opening an island's box meets all its items) and the library (items you chose to keep; keeping is a copy, the item stays in its box). A "keep a copy" button on the item card, and key L opens both lists. Kept in this browser only until the archive backend exists |
| `13-water-look.js` | `WATER` (test): the sea surface drawn as N / A glyphs rising and falling with the waves, after the old site's ASCII-wave ocean. Swaps `surf`'s fragment shader only (swell, wake rings and sea-bed grid unchanged). Key N toggles back to the grid. |
| `14-sky-and-colours.js` | `SKY` (draft): loose clouds that follow the camera; a small cube camera at the boat so her glass reflects the glyph water (`SKY.reflect`); the colour panel (key K) for night and day: sky, water, sea bed, island tint, underwater rock, clouds, greys-only day. Wraps `applyTheme`. localStorage `navis-colours`. |

`03-chimera-model.js` is the largest file (about 110 KB) and has very long lines: it came from a separate lab page. Edit it with care and keep changes small, so two people working at once do not collide.

## Saved in the browser
`localStorage` keys: `safina-parts` (the player's boat colours), `safina-theme` (day or night), `navis-looked` (items you have clicked, which turn black), `navis-ledger` and `navis-library` (item ids `session:index`, see `12-ledger.js`), `navis-visited` (session islands this browser has sailed to; a stand-in until the archive keeps it). The key prefix is from the boat's earlier name (al-safina).

## For the shared sea
The ghost ships should reuse the "school of ships" renderer (`09-school-of-ships.js`): each ghost is one cloned boat with its own material from `fleetMat`.
