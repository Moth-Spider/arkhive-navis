// Check that the boat's reflection does not flash (Ady, 13 Dec 2026: "make sure that doesn't happen over and over again").
// Run: serve the site (python3 -m http.server 8000, with the three.js CDN urls swapped for a local three@0.147.0, see CLAUDE.md),
// then: node tests/mirror-steady.cjs http://localhost:8000/index.html
// It draws 16 frames one after another with the camera still, in day and night, and fails if the water under the boat
// flashes: one frame clearly brighter or darker than the frames either side of it. The flash came every 4th frame, when the boat
// glass's reflection cube (14) was redrawn and three.js prepared it in the middle of the mirror pass (21).
const { chromium } = require('playwright');
const url = process.argv[2] || 'http://localhost:8000/index.html';
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 900, height: 520 } });
  await p.goto(url);
  await p.waitForFunction(() => { const l = document.getElementById('load'); return !l || getComputedStyle(l).opacity === '0' || l.style.display === 'none'; }, null, { timeout: 180000 });
  await p.evaluate(() => {
    uEl = .1; zoom = zoomT = .9; uYaw = CAMD.yaw + 1.4;
    const R0 = R.render.bind(R); window.__m = []; window.__want = 0;
    R.render = function (sc, c) { const r = R0(sc, c);
      if (sc === S && c === cam && __want > 0) { __want--; const v = new THREE.Vector3(); boat.getWorldPosition(v); v.y = -3; v.project(cam);
        const W = R.domElement.width, H = R.domElement.height, x = Math.round((v.x + 1) / 2 * W), y = Math.round((1 - v.y) / 2 * H);
        const cv = document.createElement('canvas'); cv.width = 60; cv.height = 30; const g = cv.getContext('2d'); g.drawImage(R.domElement, x - 30, y, 60, 30, 0, 0, 60, 30);
        const d = g.getImageData(0, 0, 60, 30).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += d[i] + d[i + 1] + d[i + 2]; __m.push(s / (d.length / 4) / 3); }
      return r; };
  });
  let bad = 0;
  for (const [name, setup] of [['day', "MODES.cur='dial';MODES.hour=12;applyTheme(false)"], ['night', "MODES.cur='dial';MODES.hour=23;applyTheme(false)"], ['day display', 'applyTheme(true)']]) {
    await p.evaluate(setup); await p.waitForTimeout(8000);
    await p.evaluate(() => { __m = []; __want = 16; }); await p.waitForFunction(() => __want === 0, null, { timeout: 120000 });
    const m = await p.evaluate(() => __m); let worst = 0; for (let i = 1; i < m.length - 1; i++) worst = Math.max(worst, Math.abs(m[i] - (m[i - 1] + m[i + 1]) / 2));   // a flash is one frame unlike both its neighbours (slow drifts as the light changes are fine)
    console.log(name.padEnd(12), 'worst flash', worst.toFixed(1), m.map(v => v.toFixed(0)).join(' '));
    if (worst > 6) bad++;   /* the glyph water moves under the boat, so 2 to 4 levels of drift is normal; the old flash was 40 to 50 */
  }
  await b.close();
  if (bad) { console.log('FAIL: the reflection changes from frame to frame'); process.exit(1); }
  console.log('ok: the reflection is steady');
})();
