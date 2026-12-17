// 36 · Creatures in the sea (roadmap A8, Gabriel with his Claude, 16 Dec 2026). Creatures made in the creature maker (maker.html, ANIMA) are put down
// on the session islands from the God-View island maker (18, key M): its Creature tool, one at a time or as a herd. Walkers keep to the land and
// wander about the spot they were given; creatures with wings can be set to circle over it. Ady's chimera (03, 04) and her herd (29) are not touched,
// and nothing here replaces them: the maker's copy of the chimera can be put down like any other creature, as a new one.
// Where they are is kept with the kept creatures (api/creature-specs.js, `placed`), or in this browser when there is no store. Nothing personal.
// The maker's code (31 to 34, data/creatures.js) is only fetched when there is a creature to show or the tool is opened, so the sea loads as before.
// Foundations: every step asks the island's own ground (TERRA.hAt), so no creature walks into the water or flies into rock.
const BEASTS = (() => {
  const B = {
    on: true, show: 3200,   // how near the camera must be to an island for its creatures to be drawn and moved
    tall: 6,                // a creature of size 1 stands about this high in the sea (the cows of 29 are about 5.5)
    h: 0.3,                 // the grid step they are meshed at here: a little coarser than the maker's .2, as they are seen from a boat
    land: 1.5,              // walkers keep to ground above this, as the herd does
    placed: [], kept: {}, store: 'browser', ready: false,
    pick: { creature: 'eagle', count: 1, size: 1, spread: 40, mode: 'wander' }, sel: null,
  };
  const API = '/api/creature-specs', LS = 'navis-creatures', LS_KEPT = 'anima.kept';
  const herds = new Map();   // a place's id -> { q, sig, holder, members, building }
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rnd = (n) => { const t = Math.sin(n * 127.1 + 311.7) * 43758.5453; return t - Math.floor(t); };

  // ---- the maker's code, fetched only when it is needed ----
  let animaP = null;
  function need() {
    if (animaP) return animaP;
    if (typeof ANIMA !== 'undefined' && typeof FAUNA !== 'undefined' && ANIMA.creature) return (animaP = Promise.resolve());
    const files = ['src/31-creature-maths.js', 'src/32-creature-body.js', 'src/33-creature-parts.js', 'src/34-creature-motion.js', 'data/creatures.js', 'data/creatures-zodiac.js'];
    animaP = files.reduce((p, src) => p.then(() => new Promise((res, rej) => {
      const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error('could not load ' + src)); document.head.appendChild(s);
    })), Promise.resolve());
    animaP.catch(() => { animaP = null; });
    return animaP;
  }

  // ---- what is kept: the creatures made in the maker, and where creatures have been put down ----
  const local = (k, d) => { try { return JSON.parse(localStorage.getItem(k) || '') || d; } catch (_) { return d; } };
  const server = () => B.store === 'blob' || B.store === 'local-file';
  async function pull() {
    let j = null;
    try { const r = await fetch(API, { cache: 'no-store' }); j = await r.json(); } catch (_) {}
    if (j && j.ok && (j.store === 'blob' || j.store === 'local-file')) { B.store = j.store; B.kept = j.creatures || {}; B.placed = Array.isArray(j.placed) ? j.placed : []; }
    else { B.store = 'browser'; B.kept = local(LS_KEPT, {}); B.placed = local(LS, []); if (!Array.isArray(B.placed)) B.placed = []; }
    B.ready = true; panelKey = '';
  }
  async function push(body) {
    if (server()) {
      try {
        const r = await fetch(API, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }), j = await r.json();
        if (!j.ok) say(j.error || 'could not keep that'); else say('kept');
      } catch (_) { say('could not reach the store; it is only here until you reload'); }
    } else {
      try { localStorage.setItem(LS, JSON.stringify(B.placed)); say('kept in this browser (no store here)'); } catch (_) {}
    }
  }
  const save = (q) => push({ action: 'place', placed: q });
  const specOf = (id) => (typeof FAUNA !== 'undefined' && FAUNA.starts[id]) ? FAUNA.starts[id]() : (B.kept[id] ? JSON.parse(JSON.stringify(B.kept[id].spec)) : null);
  const wings = (spec) => !!(spec && (spec.parts || []).some((p) => p.kind === 'wing'));

  // ---- the islands ----
  const islandOf = (q) => (typeof SESS !== 'undefined' && SESS.placed ? SESS.placed.find((J) => String(J.s.n) === String(q.island)) : null) || null;
  const ground = (I, wx, wz) => TERRA.hAt(I, wx - I.cx, wz - I.cz);
  const homeOf = (I, q) => { const [dx, dz] = TERRA.toWorldOffset(I, q.x, q.u); return [I.cx + dx, I.cz + dz]; };

  // ---- one place: a creature or a herd of them ----
  const sigOf = (q) => [q.creature, q.count, q.size, q.mode === 'fly'].join('|');
  function drop(H) {
    if (H.holder) { S.remove(H.holder); if (typeof ANIMA !== 'undefined') H.members.forEach((m) => ANIMA.dispose(m.c)); }
    H.holder = null; H.members = [];
  }
  async function build(H) {
    const q = H.q, sig = sigOf(q);
    H.building = sig;
    try {
      await need();
      const spec = specOf(q.creature);
      if (!spec) { H.gone = true; return; }
      const made = [];
      for (let k = 0; k < q.count; k++) made.push(await ANIMA.creature(spec, { h: B.h }));
      if (H.building !== sig || !herds.has(q.id)) { made.forEach((c) => ANIMA.dispose(c)); return; }   // changed while it was being made
      drop(H);
      H.holder = new THREE.Group(); H.holder.name = 'creatures'; H.sig = sig; H.I = null;
      made.forEach((c, k) => {
        c.mesh.geometry.computeBoundingBox();
        const bb = c.mesh.geometry.boundingBox, s = B.tall / Math.max(1, bb.max.y - bb.min.y) * q.size * (1 + (rnd(k + 3) - 0.5) * (q.count > 1 ? 0.2 : 0));
        const g = new THREE.Group(); g.scale.setScalar(s); g.add(c.group); H.holder.add(g);
        const motion = ANIMA.motion(c); motion.state.t = rnd(k + 5) * 20;
        H.members.push({ c, g, s, motion, flies: motion.canFly && q.mode === 'fly', x: 0, z: 0, y: 0, h: rnd(k + 1) * 6.28, t: rnd(k + 2) * 5, go: false, a: rnd(k) * 6.28, set: false });
      });
      S.add(H.holder);
    } catch (e) { H.failed = true; say('a creature could not be made: ' + (e && e.message || e)); }
    finally { if (H.building === sig) H.building = null; }
  }

  // put the members on the island: walkers on land near the spot, fliers on the circle over it
  function settle(H, I) {
    const q = H.q, [hx, hz] = homeOf(I, q);
    H.members.forEach((m, k) => {
      m.x = hx; m.z = hz;
      for (let i = 0; i < 24 && H.members.length > 1; i++) {
        const a = rnd(k * 7 + i) * 6.28, r = q.spread * 0.8 * Math.sqrt(rnd(k * 13 + i + 1)), x = hx + Math.cos(a) * r, z = hz + Math.sin(a) * r;
        if (m.flies || ground(I, x, z) > B.land) { m.x = x; m.z = z; break; }
      }
      m.goal = [m.x, m.z]; m.y = Math.max(0, ground(I, m.x, m.z)); m.set = true;
    });
    H.I = I;
  }

  function stepMember(H, I, m, k, dt) {
    const q = H.q, [hx, hz] = homeOf(I, q);
    const mode = m.flies ? 'fly' : q.mode === 'sleep' ? 'sleep' : (q.mode === 'stand' || !m.go) ? 'stand' : 'walk';
    if (m.motion.state.mode !== mode) m.motion.set({ mode, inPlace: false });
    // the motion moves the creature in its own space; take how far it went and which way it veered, and spend that on the island instead
    const st = m.motion.state, inner = m.c.group;
    m.motion.step(dt);
    const d = Math.hypot(inner.position.x, inner.position.z) * m.s, veer = st.heading;
    inner.position.x = 0; inner.position.z = 0; inner.rotation.y = 0; st.heading = 0;
    if (m.flies) {
      // circle over the spot, well clear of the ground under it
      const r = Math.max(12, q.spread) * (0.7 + 0.5 * rnd(k + 11));
      m.a += d / r;
      m.x = hx + Math.cos(m.a) * r; m.z = hz + Math.sin(m.a) * r; m.h = m.a + Math.PI / 2;
      const clear = Math.max(0, ground(I, m.x, m.z)) + 10 * m.s + 8, want = Math.max(0, ground(I, hx, hz)) + 26 + q.spread * 0.35 + 6 * rnd(k + 17);
      m.y += (Math.max(want, clear) - m.y) * Math.min(1, dt * 0.8); if (m.y < clear) m.y = clear;
      m.g.position.set(m.x, m.y - inner.position.y * m.s, m.z);   /* the motion's own lift is part of the height above */
      m.g.rotation.y = -m.h;
      return;
    }
    if (mode === 'walk') {
      const gx = m.goal[0] - m.x, gz = m.goal[1] - m.z, gd = Math.hypot(gx, gz);
      let dh = Math.atan2(gz, gx) - m.h; dh = Math.atan2(Math.sin(dh), Math.cos(dh));
      m.h += dh * Math.min(1, dt * 2.5) - veer * 0.5;
      const nx = m.x + Math.cos(m.h) * d, nz = m.z + Math.sin(m.h) * d, apart = 2.2 * m.s * 6;
      const free = H.members.every((o) => o === m || Math.hypot(o.x - nx, o.z - nz) > apart || Math.hypot(o.x - m.x, o.z - m.z) < Math.hypot(o.x - nx, o.z - nz));
      if (ground(I, nx, nz) > B.land && free) { m.x = nx; m.z = nz; } else { m.goal = [hx, hz]; m.t = Math.min(m.t, 1.5); }   // never off the land, never through another
      if (gd < 1.5 * m.s * 6 || (m.t -= dt) <= 0) { m.go = false; m.t = 3 + rnd(k + st.t) * 9; }
    } else if (q.mode === 'wander' && (m.t -= dt) <= 0) {
      // a new spot to walk to, on land, within reach of the place it was given
      for (let i = 0; i < 8; i++) {
        const a = rnd(k * 3 + st.t + i) * 6.28, r = q.spread * Math.sqrt(rnd(k * 5 + st.t * 1.3 + i)), x = hx + Math.cos(a) * r, z = hz + Math.sin(a) * r;
        if (ground(I, x, z) > B.land) { m.goal = [x, z]; m.go = true; m.t = 30; break; }
      }
      if (!m.go) m.t = 2;
    }
    m.y = Math.max(0, ground(I, m.x, m.z));
    m.g.position.set(m.x, m.y, m.z); m.g.rotation.y = -m.h;
  }

  // ---- the loop: make what is near, move what is seen ----
  let last = performance.now(), day = null;
  (function loop() {
    requestAnimationFrame(loop);
    const now = performance.now(), dt = Math.min(0.1, (now - last) / 1000); last = now;
    tick(dt);
  })();
  function tick(dt) {
    if (!B.on || !B.ready || typeof SESS === 'undefined' || !SESS.placed || typeof TERRA === 'undefined') return;
    labStep();
    const ids = new Set(B.placed.map((q) => q.id));
    for (const [id, H] of herds) if (!ids.has(id)) { drop(H); herds.delete(id); }
    for (const q of B.placed) {
      let H = herds.get(q.id);
      if (!H) herds.set(q.id, H = { q, sig: '', holder: null, members: [], building: null });
      H.q = q;
      const I = islandOf(q);
      const near = !!I && Math.hypot(cam.position.x - I.cx, cam.position.z - I.cz) < B.show + I.R;
      if (H.holder) H.holder.visible = near;
      if (!near) continue;
      if (H.sig !== sigOf(q) && H.building !== sigOf(q) && !H.gone && !H.failed) build(H);
      if (!H.holder) continue;
      if (H.I !== I || H.at !== q.x + '|' + q.u + '|' + q.spread) { settle(H, I); H.at = q.x + '|' + q.u + '|' + q.spread; }
      if (day !== LIGHT) { day = LIGHT; ANIMA.setDay(!!LIGHT); }
      H.members.forEach((m, k) => stepMember(H, I, m, k, dt));
    }
  }

  // ---- the Creature tool in the God-View island maker (18 gives it the clicks) ----
  const css = document.createElement('style');
  css.textContent = `
    .beasts{position:fixed;z-index:8;right:max(12px,env(safe-area-inset-right,0px));top:calc(58px + env(safe-area-inset-top,0px));width:min(250px,calc(100vw - 24px));max-height:calc(100vh - 90px);overflow:auto;display:none;padding:10px 12px;background:var(--panel);color:var(--ink);border:1px solid var(--line);border-radius:3px;backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);font-family:var(--font);font-size:11px}
    .beasts.on{display:block}
    .beasts h3{font-size:10px;font-weight:500;letter-spacing:.1em;color:var(--mute);margin:10px 0 6px}
    .beasts h3:first-child{margin-top:0}
    .beasts label{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:5px 0;color:var(--mute)}
    .beasts select,.beasts input[type=number]{font:inherit;background:transparent;color:var(--ink);border:1px solid var(--line);border-radius:2px;padding:3px 4px;width:120px}
    .beasts input[type=range]{width:120px}
    .beasts button{font:inherit;padding:4px 8px;background:transparent;color:var(--ink);border:1px solid var(--line);border-radius:2px;cursor:pointer}
    .beasts .row{display:flex;align-items:center;justify-content:space-between;gap:6px;margin:4px 0;padding:3px 4px;border:1px solid transparent;border-radius:2px;cursor:pointer}
    .beasts .row.act{border-color:var(--ink)}
    .beasts .say{color:var(--mute);margin-top:8px;min-height:14px}
    .beasts a{color:var(--ink)}
    @media (max-width:820px){.beasts{top:auto;bottom:calc(12px + env(safe-area-inset-bottom,0px));max-height:40vh}}`;
  document.head.appendChild(css);
  const panel = document.createElement('aside'); panel.className = 'beasts'; document.body.appendChild(panel);
  let said = '', panelKey = '', rings = null, drag = null;
  function say(t) { said = t; const e = panel.querySelector('.say'); if (e) e.textContent = t; }
  const lab = () => (typeof window.ISLAND_LAB !== 'undefined' ? window.ISLAND_LAB : null);
  const toolOn = () => { const L = lab(); return !!(L && L.godMode && L.viewMode === 'focus' && L.state.tool === 'creature'); };
  const focus = () => { const L = lab(); return L ? (SESS.getIsland(L.state.focusN) || SESS.active || SESS.placed[0] || null) : null; };
  const here = (I) => B.placed.filter((q) => I && String(q.island) === String(I.s.n));
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const nameOf = (id) => (B.kept[id] ? B.kept[id].name : id);

  function draw() {
    const I = focus(), cur = B.sel ? B.placed.find((q) => q.id === B.sel) : null, v = cur || B.pick;
    const names = (typeof FAUNA !== 'undefined' ? Object.keys(FAUNA.starts) : []).map((n) => [n, n]).concat(Object.values(B.kept).map((c) => [c.id, c.name + ' (kept)']));
    if (!names.some(([id]) => id === v.creature)) names.push([v.creature, nameOf(v.creature) + (typeof FAUNA !== 'undefined' ? ' (gone)' : '')]);
    panel.innerHTML = `
      <h3>${cur ? 'THIS ONE' : 'CREATURE TO PUT DOWN'}</h3>
      <label>which <select data-k="creature">${names.map(([id, n]) => `<option value="${esc(id)}"${id === v.creature ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></label>
      <label>how many <input type="number" data-k="count" min="1" max="12" step="1" value="${v.count}"></label>
      <label>size <input type="range" data-k="size" min="0.3" max="4" step="0.1" value="${v.size}"></label>
      <label>roams <input type="range" data-k="spread" min="10" max="200" step="5" value="${v.spread}"></label>
      <label>does <select data-k="mode">${[['wander', 'wanders'], ['stand', 'stands'], ['sleep', 'sleeps'], ['fly', 'circles above']].map(([id, n]) => `<option value="${id}"${id === v.mode ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
      ${cur ? `<div class="row" style="cursor:default"><button data-act="done">done</button><button data-act="away">take it away</button></div>` : `<div style="color:var(--mute)">Click the island to put it down. Click one that is there to change it, or drag it.</div>`}
      <h3>ON ISLAND ${I ? '#' + esc(I.s.n) : ''}</h3>
      ${here(I).map((q) => `<div class="row${q.id === B.sel ? ' act' : ''}" data-id="${q.id}"><span>${esc(nameOf(q.creature))}${q.count > 1 ? ' × ' + q.count : ''}</span><span style="color:var(--mute)">${q.mode === 'fly' ? 'circles' : q.mode + 's'}</span></div>`).join('') || '<div style="color:var(--mute)">none yet</div>'}
      <div class="say">${esc(said)}</div>
      <div style="margin-top:6px"><a href="maker.html" target="_blank" rel="noopener">open the creature maker</a></div>`;
  }
  panel.addEventListener('change', (e) => {
    const k = e.target.dataset.k; if (!k) return;
    const cur = B.sel ? B.placed.find((q) => q.id === B.sel) : null, v = cur || B.pick;
    const val = k === 'creature' || k === 'mode' ? e.target.value : k === 'count' ? clamp(Math.round(+e.target.value) || 1, 1, 12) : +e.target.value;
    if (cur && (k === 'mode' || k === 'creature')) {   // one that is out over the water must go on flying
      const I = islandOf(cur), next = Object.assign({}, cur, { [k]: val }), [dx, dz] = I ? TERRA.toWorldOffset(I, cur.x, cur.u) : [0, 0];
      if (I && TERRA.hAt(I, dx, dz) <= B.land && !(next.mode === 'fly' && wings(specOf(next.creature)))) { say('it is over the water there: drag it onto the land first'); panelKey = ''; return; }
    }
    v[k] = val;
    if (cur) { const H = herds.get(cur.id); if (H) { H.gone = H.failed = false; } save(cur); }
    panelKey = '';
  });
  panel.addEventListener('click', (e) => {
    const act = e.target.dataset.act, row = e.target.closest('.row[data-id]');
    if (act === 'done') B.sel = null;
    else if (act === 'away' && B.sel) { const id = B.sel; B.placed = B.placed.filter((q) => q.id !== id); B.sel = null; push({ action: 'unplace', id }); }
    else if (row) B.sel = B.sel === row.dataset.id ? null : row.dataset.id;
    else return;
    panelKey = '';
  });

  // rings on the island show each place and how far its creatures roam
  function drawRings(I) {
    if (rings) { S.remove(rings); rings.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); rings = null; }
    if (!I) return;
    rings = new THREE.Group(); rings.name = 'creature-places';
    for (const q of here(I)) {
      const [x, z] = homeOf(I, q), y = Math.max(0, ground(I, x, z)) + 1.5, on = q.id === B.sel;
      const m = new THREE.Mesh(new THREE.RingGeometry(q.spread - (on ? 3 : 1.5), q.spread, 64), new THREE.MeshBasicMaterial({ color: LIGHT ? 0x1d1b22 : 0xe3efe8, transparent: true, opacity: on ? 0.95 : 0.5, depthTest: false, side: THREE.DoubleSide }));
      m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.renderOrder = 20; rings.add(m);
      const c = new THREE.Mesh(new THREE.CircleGeometry(3, 20), m.material.clone()); c.rotation.x = -Math.PI / 2; c.position.set(x, y, z); c.renderOrder = 20; rings.add(c);
    }
    S.add(rings);
  }

  function labStep() {
    const on = toolOn(), I = on ? focus() : null;
    const key = on ? [I && I.s.n, I && I.cx, I && I.cz, B.sel, !!LIGHT, B.placed.length, typeof FAUNA !== 'undefined', JSON.stringify(here(I))].join('|') : 'off';
    if (key === panelKey) return;
    panelKey = key;
    panel.classList.toggle('on', on);
    if (!on) { drawRings(null); B.sel = null; return; }
    if (typeof FAUNA === 'undefined') need().then(() => { panelKey = ''; }, () => say('the creature maker could not be loaded'));
    draw(); drawRings(I);
  }

  // a click on the island with the Creature tool (called by 18 with the island and the island-local spot): pick up one that is there, or put a new one down
  B.labDown = function (I, lx, lu) {
    if (!I || !B.ready) return;
    const hit = here(I).map((q) => [Math.hypot(q.x - lx, q.u - lu), q]).filter(([d, q]) => d < Math.max(14, q.spread * 0.35)).sort((a, b) => a[0] - b[0])[0];
    if (hit) { B.sel = hit[1].id; drag = { q: hit[1], I, moved: false }; panelKey = ''; return; }
    if (B.sel) { B.sel = null; panelKey = ''; return; }   // a click away from the chosen one lets it go
    const p = B.pick, spec = specOf(p.creature), [dx, dz] = TERRA.toWorldOffset(I, lx, lu);
    if (typeof FAUNA === 'undefined') { say('one moment, the maker is still loading'); return; }
    if (!spec) { say('that creature is gone; choose another'); return; }
    const flies = p.mode === 'fly' && wings(spec);
    if (p.mode === 'fly' && !flies) say('it has no wings, so it will wander instead');
    if (!flies && TERRA.hAt(I, dx, dz) <= B.land) { say('walkers need land under them: click on the island, or give it wings and choose "circles above"'); return; }
    const q = { id: Math.random().toString(36).slice(2, 10).padEnd(8, '0'), creature: p.creature, island: String(I.s.n), x: Math.round(lx * 10) / 10, u: Math.round(lu * 10) / 10, count: p.count, size: p.size, spread: p.spread, mode: p.mode };
    B.placed.push(q); panelKey = ''; save(q);
  };
  // dragging a place about: follow the pointer over the sea plane, keep it when the pointer lifts
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), pt = new THREE.Vector3();
  cv.addEventListener('pointermove', (e) => {
    if (!drag || !toolOn()) return;
    const rc = cv.getBoundingClientRect();
    ndc.set((e.clientX - rc.left) / rc.width * 2 - 1, -(e.clientY - rc.top) / rc.height * 2 + 1); ray.setFromCamera(ndc, cam);
    if (!ray.ray.intersectPlane(plane, pt)) return;
    const I = drag.I, q = drag.q, [lx, lu] = TERRA.toLocal(I, pt.x - I.cx, pt.z - I.cz);
    if (!drag.moved && Math.hypot(lx - q.x, lu - q.u) < 4) return;
    if (!(q.mode === 'fly' && wings(specOf(q.creature))) && TERRA.hAt(I, pt.x - I.cx, pt.z - I.cz) <= B.land) return;   // a walker's place stays on land
    q.x = Math.round(lx * 10) / 10; q.u = Math.round(lu * 10) / 10; drag.moved = true; panelKey = '';
  });
  addEventListener('pointerup', () => { if (drag && drag.moved) save(drag.q); drag = null; });

  B.herds = herds; B.need = need; B.pull = pull; B.tick = tick;   /* tick: for the check (scripts/sea-creatures-check.mjs), which steps time itself */
  pull();
  return B;
})();
