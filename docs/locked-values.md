# Locked values

These were set by Ady after looking at the result. Do not change them without asking.

## As in the code now (checked against `src/` on 12 Dec 2026)
- `ISL = {x:0, z:2430, R:1600, cliff:55, coneR:1160, coneH:470, craterR:420, craterD:40, glow:.25}`
- `ISL.z` is **2430 for testing**. The real distance agreed is **27420** (about 5 minutes at top speed). Only change it when Ady says so.
- `CAVE = {mouthLen:40, tunL:760, w0:76, w1:46, chR:300, wallY:8, Ht:80, Hd:84}`
- `SEA = {height:2.5, wavelength:260, speed:12, direction:30, cross:.5, tilt:1, fHeight:10, fLength:300, fWidth:1500, boost:30, every:40, fSpeed:80}`

## From the earlier hand-over (2 Nov 2026), not re-checked in code
- Smoke `SMK {n:2000, life:162, Hc:500, Rc:550, stemR:500, s0:600, s1:100, drift:0, al:.05}`
- Island glass: colour #000000, inside colour #4a12a0, transmission 1, depth 150, thickness 50, roughness .05, clearcoat .15, reflections .9. Skylight: #ffffff, strength .15 at night.
- The mossy green of the island is what the glass lets through and reflects, not the skylight. Do not touch glass, sky or environment values without asking.
- Ady likes the heights, the crater bowl and the plume. Do not "fix" them.
- Removed at Ady's request and not to return unless asked: towers, tombs, the cypress grove, outside flames, the white tomb. The opaque glossy island was rejected.
- Day mode is a CSS grayscale filter on the 3D canvas, so everything in the scene goes black, white and grey.

## The chimera (v96)
- Colours and shapes are locked from the chimera lab (the values in `COL` and `PH` in `03-chimera-model.js`).
- The body has the tiger-stripe pattern (pattern 14, black, scale .54, width .2). Wings, tail and shell are unchanged.
- The cut-scene numbers (`CUTP`, `CAMS`) are dials Ady tuned. The whole scene is about 70 seconds.

## Light, moon and stars (Ady, 13 Dec 2026)
- The land look (`LAND_DEF`), the five sky and sea moods (`MODE_DEF`), rain (`RAIN_DEF`), the moon (`MOON_DEF`: line look, white, size 1.2, glow 3, halo 2, phase follows the real moon) and the stars (`STARS_DEF`: pinpricks, 6000, brightness 0.66, size 0.5) in `20-colour-modes.js` are values Ady chose in the panel and pasted. Change them only with Ady.
