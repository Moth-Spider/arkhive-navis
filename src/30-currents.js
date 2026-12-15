// 30 · Currents (Ady, 13 Dec 2026). Soft streams of light on the water link kin islands (28). Each player sees only their own:
// a current runs from an island where you kept something (your library, 12) to each island bound to that item: one holding what it
// answers, one answering it, or one sharing its author. Keep more and more of the sea opens into currents. Riding one is a choice:
// sail into it heading along it and it carries you faster; steer out of it and it lets you go. Brought items will count too once
// members have their own records (Ark ID); for now only what you keep, and nothing leaves this browser.
const CUR = (() => {
  const C = { on: true, width: 70, ride: 1.7, pull: 0.6, bend: 0.18, colour: '#cfe9ff', alpha: 0.5 };
  const list = [];   // { a, b, pts: [[x, z]...], mesh }
  const grp = new THREE.Group(); grp.name = 'currents'; S.add(grp);
  const U = { uT: { value: 0 }, uC: { value: new THREE.Color(C.colour) }, uA: { value: C.alpha } };
  const VS = 'attribute vec2 aUV; varying vec2 vU; void main(){ vU = aUV; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
  // drifting dashes that fade at the edges and at both ends: a current you can read without a line on a map
  const frag = 'uniform float uT; uniform vec3 uC; uniform float uA; uniform float uL; varying vec2 vU;\n' +
    'void main(){ float e = smoothstep(0.0, 0.45, 1.0 - abs(vU.y));\n' +
    ' float ends = smoothstep(0.0, 90.0, vU.x) * smoothstep(uL, uL - 90.0, vU.x);\n' +
    ' float lane = abs(fract(vU.y * 1.5 + 0.5) - 0.5);\n' +
    ' float d = fract(vU.x / 46.0 - uT * 0.9 + sin(vU.y * 3.0) * 0.08); float dash = smoothstep(0.0, 0.12, d) * smoothstep(0.55, 0.3, d);\n' +
    ' float a = uA * e * ends * dash * (0.55 + 0.45 * smoothstep(0.25, 0.05, lane));\n' +
    ' gl_FragColor = vec4(uC * a, a); }';

  const bez = (p0, c, p1, t) => [(1 - t) * (1 - t) * p0[0] + 2 * (1 - t) * t * c[0] + t * t * p1[0], (1 - t) * (1 - t) * p0[1] + 2 * (1 - t) * t * c[1] + t * t * p1[1]];
  function path(A, B, isl) {
    const dx = B.cx - A.cx, dz = B.cz - A.cz, d = Math.hypot(dx, dz) || 1, ux = dx / d, uz = dz / d;
    const p0 = [A.cx + ux * A.R * 1.45, A.cz + uz * A.R * 1.45], p1 = [B.cx - ux * B.R * 1.45, B.cz - uz * B.R * 1.45];
    const L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]); if (L < 120) return null;
    // try bends either side until the stream clears every other island's shore
    for (const k of [1, -1, 2, -2, 3, -3, 0]) {
      const c = [(p0[0] + p1[0]) / 2 - uz * L * C.bend * k, (p0[1] + p1[1]) / 2 + ux * L * C.bend * k], pts = [];
      let ok = true;
      for (let i = 0; i <= 48; i++) { const p = bez(p0, c, p1, i / 48); pts.push(p);
        if (isl.some(J => J !== A && J !== B && Math.hypot(J.cx - p[0], J.cz - p[1]) < J.R * 1.45 + C.width)) { ok = false; break; } }
      if (ok) return pts;
    }
    return null;
  }
  function ribbon(pts) {
    const n = pts.length, pos = new Float32Array(n * 2 * 3), uv = new Float32Array(n * 2 * 2), idx = []; let s = 0;
    for (let i = 0; i < n; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], tx = b[0] - a[0], tz = b[1] - a[1], tl = Math.hypot(tx, tz) || 1, nx = -tz / tl, nz = tx / tl;
      if (i) s += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      for (const sd of [-1, 1]) { const k = i * 2 + (sd > 0 ? 1 : 0); pos.set([pts[i][0] + nx * sd * C.width / 2, 0.7, pts[i][1] + nz * sd * C.width / 2], k * 3); uv.set([s, sd], k * 2); }
      if (i) idx.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2 - 1, i * 2 + 1, i * 2);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aUV', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx);
    const m = new THREE.ShaderMaterial({ uniforms: { uT: U.uT, uC: U.uC, uA: U.uA, uL: { value: s } }, vertexShader: VS, fragmentShader: frag, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(g, m); mesh.renderOrder = 2; mesh.frustumCulled = true;
    return { mesh, len: s };
  }

  let sig = '';
  function rebuild() {
    list.forEach(c => { grp.remove(c.mesh); c.mesh.geometry.dispose(); c.mesh.material.dispose(); }); list.length = 0;
    if (!C.on || typeof KIN === 'undefined' || typeof LEDGER === 'undefined' || !SESS.placed) return;
    const isl = SESS.placed, byN = new Map(isl.map(I => [String(I.s.n), I])), seen = new Set();
    LEDGER.library.forEach(k => { const [n, j] = k.split(':'); KIN.linksOf(SESS.data, n, +j).forEach(m => {
      const key = [n, String(m)].sort().join('|'); if (seen.has(key)) return; seen.add(key);
      const A = byN.get(n), B = byN.get(String(m)); if (!A || !B) return;
      const pts = path(A, B, isl); if (!pts) return;
      const r = ribbon(pts); grp.add(r.mesh); list.push({ a: A.key, b: B.key, pts, mesh: r.mesh, len: r.len });
    }); });
  }

  let last = performance.now(), chk = 0;
  (function loop() {
    requestAnimationFrame(loop);
    const now = performance.now(), dt = Math.min(0.1, (now - last) / 1000); last = now; U.uT.value = now / 1000;
    if (typeof SESS === 'undefined' || !SESS.placed || typeof LEDGER === 'undefined') return;
    if ((chk -= dt) <= 0) { chk = 1.5; const s2 = (C.on ? 1 : 0) + '|' + SESS.placed.map(I => I.key + Math.round(I.cx) + ',' + Math.round(I.cz)).join(';') + '|' + LEDGER.library.join(','); if (s2 !== sig) { sig = s2; rebuild(); } }
    grp.visible = C.on && !(window.ISLAND_LAB && ISLAND_LAB.godMode);
    if (!grp.visible || typeof state === 'undefined' || !list.length) return;
    // riding: inside a stream and sailing along it (either way), it carries you faster and draws you gently to its middle
    const s = state, fx = -Math.cos(s.h), fz = Math.sin(s.h);
    let best = null;
    for (const c of list) for (let i = 1; i < c.pts.length; i++) {
      const [ax, az] = c.pts[i - 1], [bx, bz] = c.pts[i], tx = bx - ax, tz = bz - az, L2 = tx * tx + tz * tz || 1;
      const t = Math.max(0, Math.min(1, ((s.x - ax) * tx + (s.z - az) * tz) / L2)), px = ax + tx * t, pz = az + tz * t, d = Math.hypot(s.x - px, s.z - pz);
      if (d < C.width / 2 && (!best || d < best.d)) { const tl = Math.sqrt(L2); best = { d, px, pz, tx: tx / tl, tz: tz / tl }; }
    }
    C.riding = false;
    if (best && s.v > 1) {
      const along = fx * best.tx + fz * best.tz;
      if (Math.abs(along) > 0.35) {
        C.riding = true;
        const want = MAXV * C.ride; s.v += (want - s.v) * Math.min(1, dt * 1.2 * Math.abs(along));
        const k = Math.min(1, dt * C.pull); s.x += (best.px - s.x) * k; s.z += (best.pz - s.z) * k;
      }
    }
  })();
  C.list = list; C.rebuild = () => { sig = ''; };
  return C;
})();
