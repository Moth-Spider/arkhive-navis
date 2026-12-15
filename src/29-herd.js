// 29 · The herd (Ady, 13 Dec 2026). On the mound inside the great ring of a spoken-only session (17.1) a small herd of cows grazes.
// When the boat comes near they lift their heads, run down to the shore nearest the boat and follow it along the water's edge;
// when the boat sails away they wander back up and graze again. Cows in the chimera's look (dark glass, tiger stripes, a pale rim),
// not chimeras. No bells (Ady, 13 Dec). They never leave the land: every step is checked against the island's own ground.
const HERD = (() => {
  const H = { on: true, count: 7, size: 1.5, near: 1.7, far: 2.3, run: 34, walk: 5, grazeR: 0.55, show: 3200 };
  const cows = [];
  let I = null, grp = null, key = null;

  // the chimera's language: dark glass, tiger stripes, a pale rim of light
  const mat = new THREE.MeshPhysicalMaterial({ color: 0x8e8e94, roughness: 0.22, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.12, vertexColors: true });
  mat.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n float rimH = pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 3.0); totalEmissiveRadiance += vec3(0.55) * rimH * 0.5;');
  };
  mat.customProgramCacheKey = () => 'herd-rim|';
  const stripe = (geo, freq, seed) => {   // tiger stripes: wavy dark bands across the body, painted into the vertex colours
    const p = geo.attributes.position, c = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const w = Math.sin(x * freq + Math.sin(y * 2.3 + seed) * 1.4 + Math.sin(z * 3.1 + seed * 2) * 0.8);
      const k = w > 0.55 ? 0.06 : 1;
      c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = k;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(c, 3));
    return geo;
  };
  const plain = (geo, k) => { const n = geo.attributes.position.count, c = new Float32Array(n * 3).fill(k); geo.setAttribute('color', new THREE.BufferAttribute(c, 3)); return geo; };

  function makeCow(seed) {
    const g = new THREE.Group(), S = H.size;
    const body = new THREE.Mesh(stripe(new THREE.SphereGeometry(1, 20, 14).scale(2.1 * S, 1.15 * S, 1.05 * S), 2.6 / S, seed), mat);
    body.position.y = 2.6 * S; g.add(body);
    const neck = new THREE.Group(); neck.position.set(1.8 * S, 3.0 * S, 0); g.add(neck);
    const head = new THREE.Mesh(stripe(new THREE.SphereGeometry(1, 16, 12).scale(0.95 * S, 0.62 * S, 0.6 * S), 3.4 / S, seed + 3), mat);
    head.position.set(0.9 * S, -0.1 * S, 0); neck.add(head);
    const snout = new THREE.Mesh(plain(new THREE.SphereGeometry(0.42 * S, 12, 8), 0.12), mat); snout.position.set(1.65 * S, -0.3 * S, 0); neck.add(snout);
    for (const sd of [-1, 1]) {
      const horn = new THREE.Mesh(plain(new THREE.ConeGeometry(0.13 * S, 0.8 * S, 6), 1), mat);
      horn.position.set(0.7 * S, 0.45 * S, 0.38 * S * sd); horn.rotation.set(-0.5 * sd, 0, -0.5); neck.add(horn);
      const ear = new THREE.Mesh(plain(new THREE.SphereGeometry(0.22 * S, 8, 6).scale(1, 0.4, 1.6), 0.5), mat);
      ear.position.set(0.45 * S, 0.1 * S, 0.62 * S * sd); neck.add(ear);
    }
    const legs = [];
    for (const [lx, lz] of [[1.25, 0.55], [1.25, -0.55], [-1.3, 0.55], [-1.3, -0.55]]) {
      const hip = new THREE.Group(); hip.position.set(lx * S, 2.1 * S, lz * S); g.add(hip);
      const leg = new THREE.Mesh(stripe(new THREE.CylinderGeometry(0.24 * S, 0.17 * S, 2.1 * S, 8).translate(0, -1.05 * S, 0), 4, seed + lx), mat);
      hip.add(leg); legs.push(hip);
    }
    const tail = new THREE.Group(); tail.position.set(-2.05 * S, 3.0 * S, 0); g.add(tail);
    const tm = new THREE.Mesh(plain(new THREE.CylinderGeometry(0.06 * S, 0.04 * S, 1.8 * S, 5).translate(0, -0.9 * S, 0), 0.1), mat); tm.rotation.z = -0.25; tail.add(tm);
    return { g, neck, legs, tail, phase: seed * 1.7 };
  }

  const rnd = (n) => { const t = Math.sin(n * 127.1 + 311.7) * 43758.5453; return t - Math.floor(t); };
  const toW = (x, u) => { const [dx, dz] = TERRA.toWorldOffset(I, x, u); return [I.cx + dx, I.cz + dz]; };
  const ground = (wx, wz) => TERRA.hAt(I, wx - I.cx, wz - I.cz);

  function setup(J) {
    if (grp) { S.remove(grp); grp = null; }
    cows.length = 0; I = J; key = J ? J.key : null;
    if (!J || !J.mound) return;
    grp = new THREE.Group(); grp.name = 'herd'; S.add(grp);
    const [mx, mz] = toW(J.mound.x, J.mound.u);
    for (let k = 0; k < H.count; k++) {
      const c = makeCow(k + 1), a = rnd(k) * Math.PI * 2, r = J.mound.r * H.grazeR * Math.sqrt(rnd(k + 9));
      c.home = [mx + Math.cos(a) * r, mz + Math.sin(a) * r];
      c.x = c.home[0]; c.z = c.home[1]; c.h = rnd(k + 4) * Math.PI * 2; c.v = 0; c.t = rnd(k + 2) * 6; c.goal = c.home.slice();
      c.side = (k - (H.count - 1) / 2) * 9;   // where in the line along the shore this cow keeps
      grp.add(c.g); cows.push(c);
    }
  }

  let last = performance.now();
  (function loop() {
    requestAnimationFrame(loop);
    const now = performance.now(), dt = Math.min(0.1, (now - last) / 1000); last = now;
    if (!H.on || typeof SESS === 'undefined' || !SESS.placed || typeof state === 'undefined') return;
    if (!I || key === null || !SESS.placed.includes(I)) { const J = SESS.placed.find(X => X.mound); if (J !== I) setup(J || null); }
    if (!I || !grp) return;
    if (mat.userData.light !== LIGHT) { mat.userData.light = LIGHT; mat.color.set(LIGHT ? 0x0b0b0b : 0x8e8e94); }   // as the chimera: dark glass by day, pale by night
    const [mx, mz] = toW(I.mound.x, I.mound.u), bd = Math.hypot(state.x - mx, state.z - mz);
    grp.visible = Math.hypot(state.x - I.cx, state.z - I.cz) < H.show + I.R;
    if (!grp.visible) return;
    const come = bd < I.R * H.near, leave = bd > I.R * H.far;
    // the shore point nearest the boat, and the line along the shore beside it
    const ax = state.x - mx, az = state.z - mz, al = Math.hypot(ax, az) || 1, ux = ax / al, uz = az / al;
    cows.forEach((c, k) => {
      c.t -= dt;
      if (come) c.mode = 'follow'; else if (leave && c.mode === 'follow') c.mode = 'home';
      if (c.mode === 'follow') {
        // walk out along the line from the mound's top towards the boat until the ground nears the water, offset sideways along the shore
        let r = I.mound.r * 0.2; const px = -uz, pz = ux;
        for (; r < I.mound.r; r += 4) { if (ground(mx + ux * (r + 6) + px * c.side, mz + uz * (r + 6) + pz * c.side) < 2.5) break; }
        c.goal = [mx + ux * r + px * c.side, mz + uz * r + pz * c.side];
      } else if (c.t <= 0) {   // graze: a few steps to a new tuft near home, now and then
        c.t = 4 + rnd(k + now * 1e-3) * 8; const a = rnd(k * 3 + now * 1e-4) * Math.PI * 2, r = 6 + rnd(k * 7 + now * 1e-4) * 18;
        c.goal = [c.home[0] + Math.cos(a) * r, c.home[1] + Math.sin(a) * r];
        if (c.mode === 'home' && Math.hypot(c.x - c.home[0], c.z - c.home[1]) < 20) c.mode = 'graze';
        if (c.mode === 'home') c.goal = c.home.slice();
      }
      const gx = c.goal[0] - c.x, gz = c.goal[1] - c.z, gd = Math.hypot(gx, gz);
      const vmax = c.mode === 'follow' && gd > 12 ? H.run : c.mode === 'home' ? H.walk * 2 : H.walk;
      const vt = gd > 1.5 ? vmax : 0; c.v += (vt - c.v) * Math.min(1, dt * 2.2);
      if (gd > 0.5) { let dh = Math.atan2(gz, gx) - c.h; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); c.h += dh * Math.min(1, dt * 3); }
      const nx = c.x + Math.cos(c.h) * c.v * dt, nz = c.z + Math.sin(c.h) * c.v * dt;
      if (ground(nx, nz) > 1.5 && cows.every(o => o === c || Math.hypot(o.x - nx, o.z - nz) > 5.5 * H.size || Math.hypot(o.x - c.x, o.z - c.z) < Math.hypot(o.x - nx, o.z - nz))) { c.x = nx; c.z = nz; } else c.v *= 0.5;   // never off the land, never through another cow
      const y = ground(c.x, c.z);
      c.g.position.set(c.x, y, c.z); c.g.rotation.y = -c.h;
      // gait: legs swing with speed; head down to graze when still, up and forward when running
      c.phase += dt * (2 + c.v * 0.35); const sw = Math.min(0.75, c.v / 30 + 0.08 * (c.v > 0.5));
      c.legs.forEach((L, i) => { L.rotation.z = Math.sin(c.phase + (i === 0 || i === 3 ? 0 : Math.PI)) * sw; });
      const down = c.mode === 'follow' ? 0 : Math.max(0, 1 - c.v / 3);
      c.neck.rotation.z += ((-0.9 * down + 0.15 * (1 - down)) - c.neck.rotation.z) * Math.min(1, dt * 2);
      c.tail.rotation.x = Math.sin(now * 0.002 + k) * 0.25;
      c.g.position.y += c.v > 8 ? Math.abs(Math.sin(c.phase)) * 0.35 * H.size : 0;
    });
  })();
  H.cows = cows;
  return H;
})();
