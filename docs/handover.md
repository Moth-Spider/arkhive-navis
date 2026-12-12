# Hand-over (12 Dec 2026)

Replaces the older hand-over (2 Nov 2026, v80), which was out of date. The site here is v96.

## What the site does
- A grid sea with swell and a following wave, a glass boat with oars and a wake, controlled by keyboard or touch.
- A customiser (colour every part of the boat, kept in `localStorage`), day and night modes, a lat/long readout (origin and scale are placeholders: 0,0 and 3,000 units per degree).
- A "school of ships": seven rainbow glass ships that follow the boat.
- The island "Yanartas, with Mount Chimera": a glass-rock island, a volcano with lava and a smoke plume, and a cave (gorge, tunnel, chamber).
- The chimera (a chicken with a snail shell) sleeps on a mound in the cave. When the boat comes within about 100 units it wakes, gets angry, walks about, flies once round the cave watching the boat, lands, and the camera lets go (the cut-scene, about 70 seconds; Esc releases the camera). Its body has tiger stripes (v96).

## Changed in this move (12 Dec 2026)
- The boat model is a separate file (`assets/boat.glb`) loaded with `fetch`, instead of base64 inside the page. If it fails to load the page says "could not load the ship".
- The code is split into ten files (`src/`), concatenating to exactly the old script.
- The rest is unchanged from the published page. A headless test of both loaded with no errors and the same "ship size" and "hull zone" logs.
- Not carried over: the page wrapper the artifact system added around the original (a small viewport style block). Everything the page itself needs is kept.

## Open questions
- `ISL.z` is 2430 (testing). Restore to 27420 only when Ady says.
- Swell inside the cave: calm it? Following wave only for the player's own boat?
- Not yet checked: closest zoom against the mast, the plume from 5 minutes away, frame rate on a real GPU.
- Where "Noah's Arkhive Argo Navis" appears on the site.
- Real lat/long origin and scale.
- The chimera dev panel is not on this page (it lives in the chimera lab files).
- Licences (code and art): undecided, see `LICENSE.md`.
- "GBrain": Ady mentioned it; we do not yet know what is meant. Ask before assuming.

## The source of the 3D files
The boat's Blender file is on Ady's computer (`argo-navis/v12/`), not in this repo (`*.blend` is git-ignored because of size). The chimera lab pages are in Ady's Claude project, not here.
