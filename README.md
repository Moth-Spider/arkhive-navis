# arkhive-navis

Noah's Arkhive: an interactive 3D sea (three.js) with a glass boat, a cave island ("Yanartas, with Mount Chimera") and a chimera that wakes when the boat comes close.

Built by Moth London and Spider London. Free and open, never monetised.

## Run it

It is a plain static site, with no build step. Browsers will not load the boat model from a `file://` address, so serve the folder:

```
python3 -m http.server 8000
# then open http://localhost:8000
```

three.js (r147) loads from the jsdelivr CDN, so it needs a network connection. Controls: arrow keys or W A S D to row and turn, wheel or pinch to zoom, drag to look round.

## What is where

- `index.html`: the page, its styles and the script list (load order matters, see below)
- `assets/boat.glb`: the glass boat (the argo navis)
- `src/01` to `src/10`: the code, in load order (see `docs/code-map.md`)
- `docs/`: hand-over notes, locked values, the plan for the shared online sea
- `CLAUDE.md`: the working rules for anyone (or any Claude) editing this repo

## Status

This is v96 of the first, single-file site, moved here unchanged except that the boat is now a separate file (it was embedded in the page as base64) and the code is split across ten files. It behaves the same as the published page.

The next step is an asynchronous shared sea: ghost ships of people who are online, no accounts, no chat. The thinking so far is in `docs/online-plan.md`. It is a draft.

## Licence

MIT, copyright Moth London and Spider London. See `LICENSE`. It covers everything in this repo, the code and the models (boat and chimera) alike. The one exception is the eagle (`assets/eagle.glb`), which is "Eagle - Stylized 3D Model" by AnimalMesh 3D under CC BY-NC 4.0 (non-commercial, with credit); see `assets/eagle.LICENSE.md`.
