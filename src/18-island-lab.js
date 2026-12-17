// 18 · Island Forming Lab, God-View Map Studio, New Session Designer & Cloud Persistence.
// Keys: M toggles God-View Map Studio; I toggles the Lab drawer; P drops the boat at the focused island;
//       [ / ] steps between sessions; Cmd/Ctrl+S saves to cloud; Cmd/Ctrl+Z / Shift+Z undo/redo; Esc exits God-View.
// Persists across deploys & browsers via /api/island-specs (Vercel Blob) + instant localStorage cache.
(function () {
  'use strict';

  const LS_KEY = 'navis-island-lab-v1';
  const API_URL = '/api/island-specs';

  // ---- Persistent store state ----
  const STORE = {
    version: 0,
    updatedAt: null,
    status: 'syncing', // 'syncing' | 'cloud' | 'local' | 'saving' | 'error'
    persistent: false,
    dirty: false,
    global: {},
    specs: {},
    customSessions: [],
    acknowledged: [],
    lastError: null,
    savedSnapshot: '',
  };

  function makeSnapshot() {
    return JSON.stringify({ global: STORE.global, specs: STORE.specs });
  }

  function readLocalCache() {
    try {
      const raw = localStorage.getItem(LS_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (_) { return null; }
  }
  function writeLocalCache() {
    try {
      localStorage.setItem(LS_KEY, JSON.stringify({
        version: STORE.version,
        updatedAt: STORE.updatedAt,
        global: STORE.global,
        specs: STORE.specs,
        customSessions: STORE.customSessions,
        acknowledged: STORE.acknowledged,
      }));
    } catch (_) {}
  }

  function hydrateFromObject(src, rebuildNow) {
    if (!src || typeof src !== 'object') return;
    STORE.version = Number(src.version) || STORE.version || 0;
    STORE.updatedAt = src.updatedAt || STORE.updatedAt;
    STORE.global = Object.assign({}, src.global || {});
    STORE.specs = Object.assign({}, src.specs || {});
    STORE.customSessions = Array.isArray(src.customSessions) ? src.customSessions.map(s => Object.assign({}, s)) : [];
    STORE.acknowledged = Array.isArray(src.acknowledged) ? src.acknowledged.slice() : [];
    STORE.savedSnapshot = makeSnapshot();
    if (rebuildNow) SESS.applySpecState(STORE);
  }

  // Hydrate immediately from localStorage so refresh feels instant before cloud fetch finishes
  const cached = readLocalCache();
  if (cached && (Object.keys(cached.specs || {}).length || Object.keys(cached.global || {}).length || (cached.customSessions || []).length || (cached.acknowledged || []).length)) {
    hydrateFromObject(cached, true);
  }

  async function pullFromCloud() {
    STORE.status = 'syncing';
    updateSyncBadges();
    try {
      const res = await fetch(API_URL, { cache: 'no-store' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      if (!data || !data.ok) throw new Error((data && data.error) || 'Invalid response');
      STORE.persistent = !!data.persistent;
      STORE.status = data.persistent ? 'cloud' : 'local';
      STORE.lastError = null;
      // Merge cloud state (cloud wins for non-dirty client; if dirty locally, merge non-conflicting keys)
      if (!STORE.dirty) {
        if ((data.version || 0) >= STORE.version || data.updatedAt !== STORE.updatedAt) {
          hydrateFromObject(data, true);
          writeLocalCache();
        }
      } else {
        STORE.version = Math.max(STORE.version, data.version || 0);
      }
    } catch (err) {
      STORE.status = 'local';
      STORE.persistent = false;
      STORE.lastError = err && err.message ? err.message : 'offline';
    }
    updateSyncBadges();
    refreshAllUI();
    checkPendingInvite();
  }

  async function pushToCloud(payload) {
    STORE.status = 'saving';
    updateSyncBadges();
    writeLocalCache();
    try {
      const res = await fetch(API_URL, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) throw new Error(data.error || ('HTTP ' + res.status));
      STORE.version = data.version || STORE.version + 1;
      STORE.updatedAt = data.updatedAt || new Date().toISOString();
      STORE.persistent = !!data.persistent;
      STORE.status = data.persistent ? 'cloud' : 'local';
      STORE.dirty = false;
      STORE.lastError = null;
      if (data.specs) STORE.specs = Object.assign({}, data.specs);
      if (data.global) STORE.global = Object.assign({}, data.global);
      if (Array.isArray(data.customSessions)) STORE.customSessions = data.customSessions.slice();
      if (Array.isArray(data.acknowledged)) STORE.acknowledged = data.acknowledged.slice();
      STORE.savedSnapshot = makeSnapshot();
      writeLocalCache();
      updateSyncBadges();
      return { ok: true, data };
    } catch (err) {
      STORE.status = 'error';
      STORE.lastError = err && err.message ? err.message : 'sync failed';
      updateSyncBadges();
      return { ok: false, error: STORE.lastError };
    }
  }

  // ---- Lab State & God-View Camera ----
  const LAB = {
    open: false,
    godMode: false,
    viewMode: 'focus', // 'focus' | 'overview'
    tab: 'form',       // 'islands' | 'form' | 'special' | 'sculpt' | 'new'
    tool: 'orbit',     // 'orbit' | 'stamp' | 'box' | 'waypoints' | 'drop' | 'drag-layout'
    stampType: 'peak',
    stampR: 48,
    stampH: 42,
    stampRot: 0,
    selectedStampIdx: -1,
    focusN: SESS.placed[0] ? SESS.placed[0].s.n : 1,
    // Camera target & orbit state
    tx: 0, ty: 0, tz: 0,
    goalTx: 0, goalTz: 0,
    yaw: 0, goalYaw: 0,
    pitch: 1.15, goalPitch: 1.15, // ~66 deg overhead tilt
    dist: 950, goalDist: 950,
    savedFov: CAMD.fov,
    // Overlays
    showDraftMap: false,
    showBoatGhost: true,
    showSailPath: false,
    lastTestResult: null,
    // Undo / redo stacks per sessionN
    undoMap: new Map(),
    redoMap: new Map(),
    // FPS tracking
    fps: 60,
    _fpsFrames: 0,
    _fpsTime: performance.now(),
    // Newly created invite banner inside panel
    justCreatedN: null,
    inviteDismissed: new Set(),
  };

  function currentIsland() {
    return SESS.getIsland(LAB.focusN) || SESS.active || SESS.placed[0] || null;
  }

  function getSpec(n) {
    const k = String(n);
    if (!STORE.specs[k]) STORE.specs[k] = {};
    return STORE.specs[k];
  }

  function cloneSpec(n) {
    return JSON.parse(JSON.stringify(STORE.specs[String(n)] || {}));
  }

  function pushUndo(n) {
    const k = String(n);
    const st = LAB.undoMap.get(k) || [];
    st.push(cloneSpec(n));
    if (st.length > 40) st.shift();
    LAB.undoMap.set(k, st);
    LAB.redoMap.set(k, []);
  }

  function applySpecLive(n, previewOnly) {
    const k = String(n);
    const cur = STORE.specs[k] || {};
    if (Object.keys(cur).length === 0) { delete STORE.specs[k]; delete SESS.specs[k]; }
    else SESS.specs[k] = Object.assign({}, cur);
    STORE.dirty = makeSnapshot() !== STORE.savedSnapshot;
    writeLocalCache();
    SESS.rebuildIsland(n, !!previewOnly);
    updateFocusOverlays();
    updateSyncBadges();
  }

  let settleTimer = 0;
  function scheduleHighResSettle(n) {
    clearTimeout(settleTimer);
    settleTimer = setTimeout(() => {
      SESS.rebuildIsland(n, false);
      updateFocusOverlays();
      refreshTelemetry();
    }, 160);
  }

  function undoIsland() {
    const k = String(LAB.focusN);
    const st = LAB.undoMap.get(k);
    if (!st || !st.length) return;
    const rd = LAB.redoMap.get(k) || [];
    rd.push(cloneSpec(LAB.focusN));
    LAB.redoMap.set(k, rd);
    STORE.specs[k] = st.pop();
    applySpecLive(LAB.focusN, false);
    refreshAllUI();
  }

  function redoIsland() {
    const k = String(LAB.focusN);
    const rd = LAB.redoMap.get(k);
    if (!rd || !rd.length) return;
    const st = LAB.undoMap.get(k) || [];
    st.push(cloneSpec(LAB.focusN));
    LAB.undoMap.set(k, st);
    STORE.specs[k] = rd.pop();
    applySpecLive(LAB.focusN, false);
    refreshAllUI();
  }

  function getPendingNewSessions() {
    const ack = new Set((STORE.acknowledged || []).map(Number));
    return SESS.data.filter((s) => {
      const hasBuiltIn = !!(SESS.forms && SESS.forms[s.n]);
      const sp = STORE.specs[String(s.n)];
      const hasCustomSpec = !!(sp && Object.keys(sp).length > 0);
      return !hasBuiltIn && !hasCustomSpec && !ack.has(Number(s.n));
    });
  }

  function isStandardIsland(n) {
    const sp = STORE.specs[String(n)];
    if (sp && sp.form && sp.form !== 'standard') return false;
    if (sp && Object.keys(sp).length > 0) return false;
    return !(SESS.forms && SESS.forms[n]);
  }

  // ---- 3D Studio Overlays (Chart Overview rings + Focus overlays) ----
  const overlayRoot = new THREE.Group(); overlayRoot.name = 'island-lab-overlays'; S.add(overlayRoot);
  const chartGrp = new THREE.Group(); chartGrp.visible = false; overlayRoot.add(chartGrp);
  const focusGrp = new THREE.Group(); focusGrp.visible = false; overlayRoot.add(focusGrp);

  const stampMarkersGrp = new THREE.Group(); focusGrp.add(stampMarkersGrp);
  const sailTestGrp = new THREE.Group(); focusGrp.add(sailTestGrp);
  const wpGrp = new THREE.Group(); focusGrp.add(wpGrp);
  let draftMesh = null;
  let boatGhost = null;
  let boxMarker = null;
  let boatBeacon = null;

  function disposeObj(grp) {
    while (grp.children.length) {
      const c = grp.children[0];
      grp.remove(c);
      c.traverse((m) => {
        if (m.geometry) m.geometry.dispose();
        if (m.material) {
          if (Array.isArray(m.material)) m.material.forEach(mm => mm.dispose());
          else m.material.dispose();
        }
      });
    }
  }

  function circlePts(r, segs, y) {
    const arr = [];
    for (let k = 0; k <= segs; k++) {
      const a = (k / segs) * Math.PI * 2;
      arr.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r));
    }
    return arr;
  }

  // Build crisp 3D cartographic footprints for ALL islands in Chart Overview (<5 draw calls!)
  const chartLabelContainer = document.createElement('div');
  chartLabelContainer.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:4;overflow:hidden;display:none';
  document.body.appendChild(chartLabelContainer);
  const chartLabelEls = new Map();

  function rebuildChartOverlays() {
    disposeObj(chartGrp);
    chartLabelContainer.innerHTML = '';
    chartLabelEls.clear();

    const footOf = (J) => J.R * (1 + (J.cfg ? J.cfg.coast : SESS.coast) + .05) + (J.cfg ? J.cfg.skirt : SESS.skirt);
    const pendingSet = new Set(getPendingNewSessions().map(s => String(s.n)));

    SESS.placed.forEach((I) => {
      const ig = new THREE.Group();
      ig.position.set(I.cx, 0, I.cz);
      const isFocused = String(I.s.n) === String(LAB.focusN);
      const isPending = pendingSet.has(I.key);
      const hasCustom = !!(STORE.specs[I.key] && Object.keys(STORE.specs[I.key]).length);

      // Check underwater foot overlap against neighbours (Ady's footGap rule)
      const myFoot = footOf(I);
      let footClash = false;
      for (const J of SESS.placed) {
        if (J === I) continue;
        if (Math.hypot(J.cx - I.cx, J.cz - I.cz) < myFoot + footOf(J) + SESS.footGap - 5) {
          footClash = true; break;
        }
      }

      // Actual sampled coastline outline (48 samples)
      const coastPts = [];
      for (let k = 0; k <= 48; k++) {
        const a = (k / 48) * Math.PI * 2;
        const ca = Math.cos(a), sa = Math.sin(a);
        // Binary search shoreline r where hAt ~ 0
        let lo = 0, hi = I.R * 1.38;
        for (let it = 0; it < 6; it++) {
          const mid = (lo + hi) * .5;
          if (TERRA.hAt(I, ca * mid, sa * mid) > -1) lo = mid; else hi = mid;
        }
        const rCoast = lo > 15 ? lo : I.R * .82;
        coastPts.push(new THREE.Vector3(ca * rCoast, 6, sa * rCoast));
      }
      const coastCol = isPending ? 0xfbbf24 : isFocused ? 0x6ee7b7 : hasCustom ? 0x7dd3fc : 0xd8e8df;
      ig.add(new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(coastPts),
        new THREE.LineBasicMaterial({ color: coastCol, transparent: true, opacity: isFocused ? 1 : .78 })
      ));

      // Underwater skirt footprint ring (shows footGap compliance!)
      const footCol = footClash ? 0xf87171 : 0x5c7a6e;
      ig.add(new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(circlePts(myFoot, 48, 2)),
        new THREE.LineBasicMaterial({ color: footCol, transparent: true, opacity: footClash ? .85 : .28 })
      ));

      // Passage entrance indicator (from mouth to pool)
      const [mDx, mDz] = [I.mouthX - I.cx, I.mouthZ - I.cz];
      const [pDx, pDz] = [I.worldPx - I.cx, I.worldPz - I.cz];
      ig.add(new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(mDx, 10, mDz), new THREE.Vector3(pDx, 10, pDz)]),
        new THREE.LineBasicMaterial({ color: isFocused ? 0x34d399 : 0x94a3b8, transparent: true, opacity: .75 })
      ));

      // Box pin
      const dot = new THREE.Mesh(
        new THREE.SphereGeometry(isFocused ? 18 : 11, 10, 10),
        new THREE.MeshBasicMaterial({ color: I.cfg.glow || SESS.glow })
      );
      dot.position.set(I.worldBx - I.cx, 16, I.worldBz - I.cz);
      ig.add(dot);

      chartGrp.add(ig);

      // Clickable HTML cartographic badge
      const el = document.createElement('button');
      el.type = 'button';
      el.className = 'ilab-pin' + (isFocused ? ' is-focus' : '') + (isPending ? ' is-new' : '') + (hasCustom ? ' is-custom' : '');
      const formLabel = I.presetId || 'standard';
      el.innerHTML = '<b>#' + I.s.n + '</b> <span>' + (isPending ? 'new · standard' : formLabel) + '</span>' + (I.upstream && I.upstream.on ? ' <i>~</i>' : '') + (I.visibility && I.visibility !== 'auto' ? ' <i>◌</i>' : '');
      el.title = 'Session #' + I.s.n + (I.s.date ? ' · ' + I.s.date : '') + (I.s.theme ? ' · ' + I.s.theme : '') + ' — click to focus';
      el.addEventListener('click', (ev) => {
        ev.stopPropagation();
        focusIsland(I.s.n, true);
      });
      chartLabelContainer.appendChild(el);
      chartLabelEls.set(I.key, { el, I });
    });

    // Yanartas southern landmark ring
    const yanGrp = new THREE.Group();
    yanGrp.position.set(ISL.x, 4, ISL.z);
    yanGrp.add(new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(circlePts(ISL.R, 64, 4)),
      new THREE.LineBasicMaterial({ color: 0xf97316, transparent: true, opacity: .65 })
    ));
    chartGrp.add(yanGrp);
    const yEl = document.createElement('button');
    yEl.type = 'button';
    yEl.className = 'ilab-pin is-yan';
    yEl.innerHTML = '<b>Yanartas</b> <span>Mount Chimera</span>';
    yEl.addEventListener('click', (ev) => {
      ev.stopPropagation();
      LAB.goalTx = ISL.x; LAB.goalTz = ISL.z; LAB.goalDist = 3600; LAB.goalPitch = 1.08;
    });
    chartLabelContainer.appendChild(yEl);
    chartLabelEls.set('__yan__', { el: yEl, x: ISL.x, z: ISL.z });

    // Boat live position ring
    boatBeacon = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(circlePts(42, 24, 14)),
      new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: .95 })
    );
    chartGrp.add(boatBeacon);
  }

  // Build Focus-mode overlays (Draft Heatmap, Boat Scale Ghost, Stamps, Waypoints, Box Marker)
  function buildBoatGhost() {
    const g = new THREE.Group();
    // Hull diamond + 23-unit oar span matching HITP
    const hull = [[-11.5, 0], [-9, 4.5], [9, 4.5], [11.5, 0], [9, -4.5], [-9, -4.5], [-11.5, 0]].map(([a, b]) => new THREE.Vector3(a, 1.5, b));
    const oarL = [new THREE.Vector3(-4, 1.5, 4.5), new THREE.Vector3(-4, 1.5, 11.5), new THREE.Vector3(4, 1.5, 11.5), new THREE.Vector3(4, 1.5, 4.5)];
    const oarR = [new THREE.Vector3(-4, 1.5, -4.5), new THREE.Vector3(-4, 1.5, -11.5), new THREE.Vector3(4, 1.5, -11.5), new THREE.Vector3(4, 1.5, -4.5)];
    const mat = new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: .95 });
    g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(hull), mat));
    g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(oarL), mat));
    g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(oarR), mat));
    return g;
  }

  function updateFocusOverlays() {
    const I = currentIsland();
    if (!I) return;

    // 1. Draft & Oar Clearance Heatmap (toggled in Sculpt tab)
    if (draftMesh) { focusGrp.remove(draftMesh); draftMesh.geometry.dispose(); draftMesh.material.dispose(); draftMesh = null; }
    if (LAB.showDraftMap) {
      const seg = 56, W = I.maxSpan * 2, g = new THREE.PlaneGeometry(W, W, seg, seg);
      g.rotateX(-Math.PI / 2);
      const p = g.attributes.position, cols = new Float32Array(p.count * 3);
      for (let k = 0; k < p.count; k++) {
        const x = p.getX(k), z = p.getZ(k), h = TERRA.hAt(I, x, z);
        p.setY(k, h > 0 ? h + 1.2 : 1.0);
        if (h <= -SESS.draft) { cols[k * 3] = 0.16; cols[k * 3 + 1] = 0.85; cols[k * 3 + 2] = 0.68; } // safe water
        else if (h < 0) { cols[k * 3] = 0.96; cols[k * 3 + 1] = 0.62; cols[k * 3 + 2] = 0.08; } // oar-hazard shoal
        else { cols[k * 3] = 0.25; cols[k * 3 + 1] = 0.28; cols[k * 3 + 2] = 0.36; } // solid rock
      }
      g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
      draftMesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .34, depthWrite: false }));
      draftMesh.position.set(I.cx, 0, I.cz);
      focusGrp.add(draftMesh);
    }

    // 2. Boat + Oars true-scale ghost at passage mouth
    if (!boatGhost) { boatGhost = buildBoatGhost(); focusGrp.add(boatGhost); }
    boatGhost.visible = LAB.showBoatGhost;
    boatGhost.position.set(I.mouthX, 0, I.mouthZ);
    boatGhost.rotation.y = I.mouthHeading;

    // 3. Box location marker
    if (!boxMarker) {
      boxMarker = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(circlePts(18, 28, 3)),
        new THREE.LineBasicMaterial({ color: 0xfde68a, transparent: true, opacity: .95 })
      );
      focusGrp.add(boxMarker);
    }
    boxMarker.visible = LAB.tool === 'box' || LAB.godMode;
    const by = Math.max(0, TERRA.hAt(I, I.worldBx - I.cx, I.worldBz - I.cz));
    boxMarker.position.set(I.worldBx, by + 1, I.worldBz);

    // 4. Sculpt Stamp Rings
    disposeObj(stampMarkersGrp);
    const stamps = (STORE.specs[I.key] && STORE.specs[I.key].stamps) || [];
    const stampCols = { peak: 0xa78bfa, crater: 0xfb7185, stack: 0x93c5fd, pool: 0x2dd4bf, ledge: 0xfcd34d, ridge: 0xc084fc, arch: 0x38bdf8, falls: 0x67e8f9, flatten: 0xd1d5db };
    stamps.forEach((st, idx) => {
      const [dx, dz] = TERRA.toWorldOffset(I, st.x, st.u);
      const selected = idx === LAB.selectedStampIdx;
      const col = selected ? 0xffffff : (stampCols[st.type] || 0x94a3b8);
      const y = Math.max(2, TERRA.hAt(I, dx, dz) + 2);
      const ring = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(circlePts(st.r, 32, 0)),
        new THREE.LineBasicMaterial({ color: col, transparent: true, opacity: selected ? 1 : .7 })
      );
      ring.position.set(I.cx + dx, y, I.cz + dz);
      stampMarkersGrp.add(ring);
      const pin = new THREE.Mesh(
        new THREE.OctahedronGeometry(selected ? 7 : 4.5, 0),
        new THREE.MeshBasicMaterial({ color: col })
      );
      pin.position.set(I.cx + dx, y + 6, I.cz + dz);
      stampMarkersGrp.add(pin);
    });

    // 5. Custom passage waypoints
    disposeObj(wpGrp);
    const wps = (STORE.specs[I.key] && STORE.specs[I.key].waypoints) || [];
    if (wps.length) {
      const pts3 = wps.map(([lx, lu]) => {
        const [dx, dz] = TERRA.toWorldOffset(I, lx, lu);
        return new THREE.Vector3(I.cx + dx, 4, I.cz + dz);
      });
      if (pts3.length >= 2) {
        wpGrp.add(new THREE.Line(
          new THREE.BufferGeometry().setFromPoints(pts3),
          new THREE.LineBasicMaterial({ color: 0x34d399, transparent: true, opacity: .95 })
        ));
      }
      pts3.forEach((p) => {
        const dot = new THREE.Mesh(new THREE.SphereGeometry(6, 10, 10), new THREE.MeshBasicMaterial({ color: 0x34d399 }));
        dot.position.copy(p);
        wpGrp.add(dot);
      });
    }

    // 6. Sail-path verification overlay
    disposeObj(sailTestGrp);
    if (LAB.showSailPath && LAB.lastTestResult && LAB.lastTestResult.n === I.s.n) {
      const res = LAB.lastTestResult;
      const pts3 = res.pts.map(p => new THREE.Vector3(p.x, 4.5, p.z));
      sailTestGrp.add(new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(pts3),
        new THREE.LineBasicMaterial({ color: res.ok ? 0x34d399 : 0xf87171 })
      ));
      res.pinches.forEach((p) => {
        const m = new THREE.Mesh(new THREE.ConeGeometry(8, 28, 8), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
        m.position.set(p.x, 16, p.z);
        sailTestGrp.add(m);
      });
    }
  }

  // ---- God-View Transitions & Camera Step ----
  function computeArchipelagoBounds() {
    if (!SESS.placed.length) return { cx: 0, cz: 0, span: 3000 };
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    SESS.placed.forEach((I) => {
      minX = Math.min(minX, I.cx - I.R); maxX = Math.max(maxX, I.cx + I.R);
      minZ = Math.min(minZ, I.cz - I.R); maxZ = Math.max(maxZ, I.cz + I.R);
    });
    return {
      cx: (minX + maxX) * .5,
      cz: (minZ + maxZ) * .5,
      span: Math.max(2400, Math.hypot(maxX - minX, maxZ - minZ)),
    };
  }

  function enterGodMode(mode, sessionN) {
    if (!LAB.godMode) {
      LAB.savedFov = cam.fov;
      LAB.godMode = true;
      LAB.open = true;
      document.body.classList.add('ilab-god');
      // Initialize current camera target near boat so first swoop is continuous
      LAB.tx = state.x; LAB.tz = state.z;
    }
    if (sessionN != null) LAB.focusN = sessionN;
    else if (SESS.active) LAB.focusN = SESS.active.s.n;

    if (mode === 'overview') {
      switchViewMode('overview');
    } else {
      focusIsland(LAB.focusN, true);
    }
    renderDrawerVisibility();
    refreshAllUI();
  }

  function exitGodMode() {
    if (!LAB.godMode) return;
    LAB.godMode = false;
    document.body.classList.remove('ilab-god');
    chartGrp.visible = false;
    focusGrp.visible = false;
    chartLabelContainer.style.display = 'none';
    cam.fov = LAB.savedFov || CAMD.fov;
    cam.near = 0.5;
    cam.updateProjectionMatrix();
    SESS.focusActive(null); // hand hot slot back to proximity-closest island
    renderDrawerVisibility();
    refreshAllUI();
  }

  function switchViewMode(mode) {
    LAB.viewMode = mode;
    if (mode === 'overview') {
      const b = computeArchipelagoBounds();
      LAB.goalTx = b.cx;
      LAB.goalTz = b.cz;
      LAB.goalYaw = 0;
      LAB.goalPitch = 1.38; // ~79 deg crisp map perspective
      LAB.goalDist = Math.min(18000, Math.max(2800, b.span * 1.15));
      if (LAB.tool !== 'orbit' && LAB.tool !== 'drag-layout') LAB.tool = 'orbit';
      rebuildChartOverlays();
      chartGrp.visible = true;
      focusGrp.visible = false;
      chartLabelContainer.style.display = 'block';
      SESS.focusActive(LAB.focusN); // keeps active hidden while in chart overview
    } else {
      focusIsland(LAB.focusN, false);
    }
    updateTopBar();
  }

  function focusIsland(sessionN, resetCam) {
    const I = SESS.getIsland(sessionN) || SESS.placed[0];
    if (!I) return;
    LAB.focusN = I.s.n;
    LAB.viewMode = 'focus';
    LAB.selectedStampIdx = -1;
    LAB.showSailPath = false;
    SESS.focusActive(I.s.n);
    if (LAB.tool === 'drag-layout') LAB.tool = 'orbit';
    if (resetCam !== false) {
      LAB.goalTx = I.cx;
      LAB.goalTz = I.cz;
      LAB.goalYaw = -(I.cfg.entryAngle || 0) * Math.PI / 180;
      LAB.goalPitch = 1.12; // ~64 deg sculptural overhead focus
      LAB.goalDist = Math.max(580, I.maxSpan * 2.55);
    }
    chartGrp.visible = false;
    chartLabelContainer.style.display = 'none';
    focusGrp.visible = LAB.godMode;
    updateFocusOverlays();
    updateTopBar();
    refreshAllUI();
  }

  const _projV = new THREE.Vector3();
  function projectChartLabels() {
    if (!LAB.godMode || LAB.viewMode !== 'overview') return;
    const w = innerWidth, h = innerHeight;
    chartLabelEls.forEach(({ el, I, x, z }) => {
      const wx = I ? I.cx : x, wz = I ? I.cz : z;
      _projV.set(wx, 30, wz).project(cam);
      if (_projV.z > 1 || _projV.x < -1.15 || _projV.x > 1.15 || _projV.y < -1.15 || _projV.y > 1.15) {
        el.style.display = 'none';
        return;
      }
      el.style.display = '';
      const sx = (_projV.x * .5 + .5) * w;
      const sy = (-_projV.y * .5 + .5) * h;
      el.style.transform = `translate3d(${sx.toFixed(1)}px,${sy.toFixed(1)}px,0) translate(-50%,-50%)`;
    });
  }

  // Called every frame from 10-wake-and-main-loop.js
  function camStep(dt) {
    // Lightweight FPS tracker
    LAB._fpsFrames++;
    const now = performance.now();
    if (now - LAB._fpsTime >= 600) {
      LAB.fps = Math.round(LAB._fpsFrames * 1000 / (now - LAB._fpsTime));
      LAB._fpsFrames = 0;
      LAB._fpsTime = now;
      if (LAB.open) refreshTelemetry();
    }
    if (!LAB.godMode) return false;

    const k = 1 - Math.exp(-dt * 7.5);
    LAB.tx += (LAB.goalTx - LAB.tx) * k;
    LAB.tz += (LAB.goalTz - LAB.tz) * k;
    // Shortest-angle yaw interpolation
    let dy = LAB.goalYaw - LAB.yaw;
    dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    LAB.yaw += dy * k;
    LAB.pitch += (LAB.goalPitch - LAB.pitch) * k;
    LAB.dist += (LAB.goalDist - LAB.dist) * k;

    const targetFov = LAB.viewMode === 'overview' ? 40 : 35;
    let projDirty = false;
    if (Math.abs(cam.fov - targetFov) > 0.05) {
      cam.fov += (targetFov - cam.fov) * k;
      projDirty = true;
    }

    const cp = Math.cos(LAB.pitch), sp = Math.sin(LAB.pitch);
    const cx = LAB.tx + Math.sin(LAB.yaw) * cp * LAB.dist;
    const cy = Math.max(12, sp * LAB.dist);
    const cz = LAB.tz + Math.cos(LAB.yaw) * cp * LAB.dist;
    cam.position.set(cx, cy, cz);
    cam.lookAt(LAB.tx, 0, LAB.tz);

    // Dynamic near plane prevents water/sea-bed depth z-fighting from high altitude
    const wantNear = Math.max(0.5, cy * 0.012);
    if (Math.abs(cam.near - wantNear) > 0.25) {
      cam.near = wantNear;
      projDirty = true;
    }
    if (projDirty) cam.updateProjectionMatrix();

    if (boatBeacon && chartGrp.visible) {
      boatBeacon.position.set(state.x, 14, state.z);
    }
    projectChartLabels();
    return true;
  }

  // ---- Direct Canvas Pointer Controls in God-View ----
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), seaPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hitPt = new THREE.Vector3();
  function rayToSea(clientX, clientY) {
    const rc = cv.getBoundingClientRect();
    ndc.set((clientX - rc.left) / rc.width * 2 - 1, -(clientY - rc.top) / rc.height * 2 + 1);
    ray.setFromCamera(ndc, cam);
    return ray.ray.intersectPlane(seaPlane, hitPt) ? hitPt.clone() : null;
  }

  let dragMode = null; // 'orbit' | 'pan' | 'stamp-drag' | 'box-drag' | 'layout-drag'
  let dragStart = null;
  let draggedLayoutIsland = null;
  let movedPx = 0;

  cv.addEventListener('contextmenu', (e) => { if (LAB.godMode) e.preventDefault(); });

  cv.addEventListener('wheel', (e) => {
    if (!LAB.godMode) return;
    e.preventDefault();
    const f = Math.exp(Math.max(-120, Math.min(120, e.deltaY)) * .0028);
    const minD = LAB.viewMode === 'overview' ? 700 : 140;
    const maxD = LAB.viewMode === 'overview' ? 24000 : 4200;
    LAB.goalDist = Math.max(minD, Math.min(maxD, LAB.goalDist * f));
  }, { passive: false });

  cv.addEventListener('pointerdown', (e) => {
    if (!LAB.godMode) return;
    try { cv.setPointerCapture(e.pointerId); } catch (_) {}
    dragStart = { x: e.clientX, y: e.clientY, btn: e.button, shift: e.shiftKey };
    movedPx = 0;

    const pt = rayToSea(e.clientX, e.clientY);
    const I = currentIsland();

    // Right-click or Shift+drag always pans
    if (e.button === 2 || e.shiftKey) { dragMode = 'pan'; return; }

    if (LAB.viewMode === 'overview' && LAB.tool === 'drag-layout' && pt) {
      // Find island under pointer
      let hitI = null, bestD = Infinity;
      for (const J of SESS.placed) {
        const d = Math.hypot(pt.x - J.cx, pt.z - J.cz);
        if (d < J.R * 1.15 && d < bestD) { bestD = d; hitI = J; }
      }
      if (hitI) {
        draggedLayoutIsland = hitI;
        LAB.focusN = hitI.s.n;
        pushUndo(hitI.s.n);
        dragMode = 'layout-drag';
        return;
      }
    }

    if (LAB.viewMode === 'focus' && I && pt) {
      const [lx, lu] = TERRA.toLocal(I, pt.x - I.cx, pt.z - I.cz);
      if (LAB.tool === 'box') {
        pushUndo(I.s.n);
        const sp = getSpec(I.s.n);
        sp.bx = Math.round(lx * 10) / 10;
        sp.bu = Math.round(lu * 10) / 10;
        applySpecLive(I.s.n, true);
        dragMode = 'box-drag';
        return;
      }
      if (LAB.tool === 'stamp') {
        const sp = getSpec(I.s.n);
        const stamps = sp.stamps || [];
        // Check if clicking an existing stamp handle to drag it
        let hitIdx = -1, bestD = Infinity;
        stamps.forEach((st, idx) => {
          const d = Math.hypot(lx - st.x, lu - st.u);
          if (d < Math.max(24, st.r * .45) && d < bestD) { bestD = d; hitIdx = idx; }
        });
        if (hitIdx >= 0) {
          LAB.selectedStampIdx = hitIdx;
          pushUndo(I.s.n);
          dragMode = 'stamp-drag';
          refreshTabContent();
          updateFocusOverlays();
          return;
        }
        // Otherwise drop a new stamp right here!
        pushUndo(I.s.n);
        if (!Array.isArray(sp.stamps)) sp.stamps = [];
        sp.stamps.push({
          id: 's_' + Math.random().toString(36).slice(2, 7),
          type: LAB.stampType,
          x: Math.round(lx * 10) / 10,
          u: Math.round(lu * 10) / 10,
          r: LAB.stampR,
          h: LAB.stampH,
          rot: LAB.stampRot,
        });
        LAB.selectedStampIdx = sp.stamps.length - 1;
        applySpecLive(I.s.n, true);
        scheduleHighResSettle(I.s.n);
        refreshTabContent();
        dragMode = 'stamp-drag';
        return;
      }
      if (LAB.tool === 'waypoints') {
        pushUndo(I.s.n);
        const sp = getSpec(I.s.n);
        if (!Array.isArray(sp.waypoints)) sp.waypoints = [];
        sp.waypoints.push([Math.round(lx * 10) / 10, Math.round(lu * 10) / 10]);
        applySpecLive(I.s.n, true);
        scheduleHighResSettle(I.s.n);
        refreshTabContent();
        dragMode = null;
        return;
      }
      if (LAB.tool === 'creature') {
        // Creatures from the creature maker (36): it puts one down here, or picks up one that is here
        if (typeof BEASTS !== 'undefined') BEASTS.labDown(I, lx, lu);
        dragMode = null;
        return;
      }
      if (LAB.tool === 'drop') {
        // Drop boat at clicked water spot and sail!
        const h = TERRA.hAt(I, pt.x - I.cx, pt.z - I.cz);
        if (h <= -SESS.draft) {
          SESS.teleportTo(I.s.n, pt.x, pt.z, I.mouthHeading);
        } else {
          SESS.teleportTo(I.s.n);
        }
        exitGodMode();
        dragMode = null;
        return;
      }
    }

    dragMode = LAB.viewMode === 'overview' ? 'pan' : 'orbit';
  });

  cv.addEventListener('pointermove', (e) => {
    if (!LAB.godMode) return;
    // Live boat-ghost hover preview when in Drop Boat tool
    if (LAB.viewMode === 'focus' && LAB.tool === 'drop' && boatGhost) {
      const pt = rayToSea(e.clientX, e.clientY);
      const I = currentIsland();
      if (pt && I) {
        boatGhost.visible = true;
        boatGhost.position.set(pt.x, 1, pt.z);
      }
    }
    if (!dragMode || !dragStart) return;
    const dx = e.clientX - dragStart.x, dy = e.clientY - dragStart.y;
    movedPx += Math.hypot(dx, dy);
    dragStart.x = e.clientX; dragStart.y = e.clientY;

    if (dragMode === 'orbit') {
      LAB.goalYaw -= dx * .0065;
      LAB.goalPitch = Math.max(.14, Math.min(1.53, LAB.goalPitch + dy * .0055));
    } else if (dragMode === 'pan') {
      const sc = LAB.goalDist * .00135;
      const cy = Math.cos(LAB.yaw), sy = Math.sin(LAB.yaw);
      LAB.goalTx -= (dx * cy + dy * sy) * sc;
      LAB.goalTz -= (-dx * sy + dy * cy) * sc;
    } else if (dragMode === 'stamp-drag') {
      const pt = rayToSea(e.clientX, e.clientY), I = currentIsland();
      if (pt && I && LAB.selectedStampIdx >= 0) {
        const sp = getSpec(I.s.n);
        const st = sp.stamps && sp.stamps[LAB.selectedStampIdx];
        if (st) {
          const [lx, lu] = TERRA.toLocal(I, pt.x - I.cx, pt.z - I.cz);
          st.x = Math.round(lx * 10) / 10;
          st.u = Math.round(lu * 10) / 10;
          applySpecLive(I.s.n, true);
        }
      }
    } else if (dragMode === 'box-drag') {
      const pt = rayToSea(e.clientX, e.clientY), I = currentIsland();
      if (pt && I) {
        const [lx, lu] = TERRA.toLocal(I, pt.x - I.cx, pt.z - I.cz);
        const sp = getSpec(I.s.n);
        sp.bx = Math.round(lx * 10) / 10;
        sp.bu = Math.round(lu * 10) / 10;
        applySpecLive(I.s.n, true);
      }
    } else if (dragMode === 'layout-drag' && draggedLayoutIsland) {
      const pt = rayToSea(e.clientX, e.clientY);
      if (pt) {
        const sp = getSpec(draggedLayoutIsland.s.n);
        sp.cx = Math.round(pt.x);
        sp.cz = Math.round(pt.z);
        draggedLayoutIsland.cx = sp.cx;
        draggedLayoutIsland.cz = sp.cz;
        TERRA.plan(draggedLayoutIsland, SESS, sp);
        STORE.dirty = true;
        rebuildChartOverlays();
      }
    }
  });

  ['pointerup', 'pointercancel'].forEach((ev) => {
    cv.addEventListener(ev, () => {
      if (!LAB.godMode) return;
      if (dragMode === 'stamp-drag' || dragMode === 'box-drag') {
        scheduleHighResSettle(LAB.focusN);
        refreshTabContent();
      } else if (dragMode === 'layout-drag' && draggedLayoutIsland) {
        SESS.specs[draggedLayoutIsland.key] = Object.assign({}, STORE.specs[draggedLayoutIsland.key] || {});
        SESS.rebuildIsland(draggedLayoutIsland.s.n, false);
        writeLocalCache();
        updateSyncBadges();
        draggedLayoutIsland = null;
      }
      dragMode = null; dragStart = null;
    });
  });

  // ---- Studio Styles (Clean Hairline Aesthetic Matching index.html) ----
  const style = document.createElement('style');
  style.textContent = `
    .ilab-bar{position:fixed;z-index:8;top:calc(12px + env(safe-area-inset-top,0px));left:50%;transform:translateX(-50%);display:none;align-items:center;gap:4px;padding:4px 6px;background:var(--panel);border:1px solid var(--line);border-radius:3px;backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);font-family:var(--font);font-size:12px;color:var(--ink);max-width:calc(100vw - 120px);overflow-x:auto;white-space:nowrap}
    .ilab-bar.on{display:flex}
    .ilab-bar button{font:inherit;font-size:11px;padding:4px 9px;background:transparent;color:var(--mute);border:1px solid transparent;border-radius:2px;cursor:pointer;white-space:nowrap}
    .ilab-bar button:hover{color:var(--ink);border-color:var(--line)}
    .ilab-bar button.act{background:var(--ink);color:var(--bg);border-color:var(--ink)}
    .ilab-bar .sep{width:1px;height:16px;background:var(--line);margin:0 2px;flex-shrink:0}
    .ilab-drawer{position:fixed;z-index:8;left:max(12px,env(safe-area-inset-left,0px));top:calc(58px + env(safe-area-inset-top,0px));bottom:calc(14px + env(safe-area-inset-bottom,0px));width:min(324px,calc(100vw - 24px));display:none;flex-direction:column;background:var(--panel);color:var(--ink);border:1px solid var(--line);border-radius:3px;backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);font-family:var(--font);font-size:12px;overflow:hidden}
    .ilab-drawer.on{display:flex}
    .ilab-head{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 12px;border-bottom:1px solid var(--line);flex-shrink:0}
    .ilab-head h2{margin:0;font-size:13px;font-weight:600;letter-spacing:.02em;display:flex;align-items:center;gap:6px}
    .ilab-head .btns{display:flex;gap:4px;align-items:center}
    .ilab-pill{font-size:10px;padding:2px 6px;border-radius:10px;border:1px solid var(--line);color:var(--mute);white-space:nowrap}
    .ilab-pill.cloud{border-color:rgba(52,211,153,.55);color:#6ee7b7}
    .ilab-pill.dirty{border-color:rgba(251,191,36,.6);color:#fcd34d}
    .ilab-pill.err{border-color:rgba(248,113,113,.6);color:#fca5a5}
    .ilab-meta{display:flex;align-items:center;justify-content:space-between;gap:6px;padding:6px 12px;border-bottom:1px solid var(--line);font-size:11px;color:var(--mute);flex-shrink:0}
    .ilab-meta select{font:inherit;font-size:11px;background:transparent;color:var(--ink);border:1px solid var(--line);border-radius:2px;padding:2px 6px;max-width:170px}
    .ilab-tabs{display:grid;grid-template-columns:repeat(5,1fr);border-bottom:1px solid var(--line);flex-shrink:0}
    .ilab-tabs button{font:inherit;font-size:11px;padding:7px 2px;background:transparent;border:0;border-bottom:2px solid transparent;color:var(--mute);cursor:pointer;position:relative}
    .ilab-tabs button:hover{color:var(--ink)}
    .ilab-tabs button.act{color:var(--ink);border-bottom-color:var(--ink);font-weight:500}
    .ilab-tabs .badge{display:inline-block;margin-left:3px;min-width:14px;height:14px;line-height:14px;font-size:9px;border-radius:7px;background:#f59e0b;color:#000;font-weight:600;text-align:center;padding:0 3px}
    .ilab-body{flex:1;overflow-y:auto;padding:10px 12px;touch-action:pan-y;display:flex;flex-direction:column;gap:10px}
    .ilab-sec{border-top:1px solid var(--line);padding-top:9px;display:flex;flex-direction:column;gap:6px}
    .ilab-sec:first-child{border-top:0;padding-top:0}
    .ilab-stitle{font-size:10px;text-transform:uppercase;letter-spacing:.1em;color:var(--mute);font-weight:600;display:flex;justify-content:space-between;align-items:center}
    .ilab-row{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:11px}
    .ilab-row label{color:var(--ink);display:flex;align-items:center;gap:6px;cursor:pointer}
    .ilab-row select,.ilab-row input[type=text],.ilab-row input[type=number],.ilab-input{font:inherit;font-size:11px;background:rgba(127,127,127,.1);color:var(--ink);border:1px solid var(--line);border-radius:2px;padding:4px 6px;box-sizing:border-box}
    .ilab-textarea{font:inherit;font-size:11px;background:rgba(127,127,127,.1);color:var(--ink);border:1px solid var(--line);border-radius:2px;padding:5px 6px;width:100%;box-sizing:border-box;resize:vertical;min-height:58px}
    .ilab-slider{display:grid;grid-template-columns:1fr auto;gap:2px 8px;font-size:11px}
    .ilab-slider output{color:var(--mute);font-variant-numeric:tabular-nums}
    .ilab-slider input[type=range]{grid-column:1/3;width:100%;accent-color:var(--ink);margin:1px 0}
    .ilab-btn{font:inherit;font-size:11px;padding:5px 9px;background:transparent;color:var(--ink);border:1px solid var(--line);border-radius:2px;cursor:pointer}
    .ilab-btn:hover{border-color:var(--ink);background:rgba(127,127,127,.14)}
    .ilab-btn.pri{background:var(--ink);color:var(--bg);border-color:var(--ink);font-weight:500}
    .ilab-btn.pri:hover{opacity:.9}
    .ilab-btn.warn{border-color:rgba(251,191,36,.65);color:#fcd34d}
    .ilab-btn.sm{padding:3px 7px;font-size:10px}
    .ilab-grid2{display:grid;grid-template-columns:1fr 1fr;gap:5px}
    .ilab-grid3{display:grid;grid-template-columns:repeat(3,1fr);gap:4px}
    .ilab-chip{font:inherit;font-size:10px;padding:5px 4px;background:transparent;color:var(--mute);border:1px solid var(--line);border-radius:2px;cursor:pointer;text-align:center}
    .ilab-chip:hover{color:var(--ink)}
    .ilab-chip.act{background:var(--ink);color:var(--bg);border-color:var(--ink)}
    .ilab-card{padding:9px 10px;border:1px solid var(--line);border-radius:2px;background:rgba(127,127,127,.07);display:flex;flex-direction:column;gap:6px}
    .ilab-card.invite{border-color:rgba(251,191,36,.55);background:rgba(251,191,36,.08)}
    .ilab-card.ok{border-color:rgba(52,211,153,.5);background:rgba(52,211,153,.07)}
    .ilab-card.bad{border-color:rgba(248,113,113,.55);background:rgba(248,113,113,.08)}
    .ilab-foot{display:flex;align-items:center;justify-content:space-between;gap:6px;padding:8px 12px;border-top:1px solid var(--line);flex-shrink:0;background:rgba(0,0,0,.12)}
    .ilab-telem{font-size:10px;color:var(--mute);font-variant-numeric:tabular-nums;display:flex;justify-content:space-between;gap:8px;padding:5px 12px;border-top:1px solid var(--line);flex-shrink:0}
    .ilab-pin{position:absolute;left:0;top:0;pointer-events:auto;font-family:var(--font);font-size:11px;padding:3px 7px;border-radius:12px;background:var(--panel);color:var(--ink);border:1px solid var(--line);cursor:pointer;white-space:nowrap;backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px)}
    .ilab-pin b{font-weight:600}
    .ilab-pin span{color:var(--mute);font-size:10px}
    .ilab-pin i{font-style:normal;color:#67e8f9}
    .ilab-pin.is-focus{border-color:#6ee7b7;box-shadow:0 0 0 1px #6ee7b7}
    .ilab-pin.is-new{border-color:#fbbf24;color:#fde68a}
    .ilab-pin.is-custom{border-color:#7dd3fc}
    .ilab-pin.is-yan{border-color:#f97316;color:#fdba74}
    .ilab-toast{position:fixed;z-index:7;right:max(16px,env(safe-area-inset-right,0px));bottom:calc(18px + env(safe-area-inset-bottom,0px));width:min(330px,calc(100vw - 32px));padding:12px 14px;background:var(--panel);color:var(--ink);border:1px solid rgba(251,191,36,.55);border-radius:3px;backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);font-family:var(--font);font-size:12px;display:none;flex-direction:column;gap:8px}
    .ilab-toast.on{display:flex}
    .ilab-list{display:flex;flex-direction:column;gap:4px;max-height:200px;overflow-y:auto}
    .ilab-item{display:flex;align-items:center;justify-content:space-between;gap:6px;padding:5px 7px;border:1px solid var(--line);border-radius:2px;font-size:11px;cursor:pointer;background:transparent;color:var(--ink);text-align:left;width:100%}
    .ilab-item:hover{border-color:var(--ink)}
    .ilab-item.act{border-color:#6ee7b7;background:rgba(110,231,183,.1)}
    .ilab-god #ll,.ilab-god .keys,.ilab-god .hint{opacity:.25;pointer-events:none}
    @media (max-width:759px){
      .ilab-god #ll{display:none!important}
      .ilab-drawer{top:auto;bottom:0;left:0;right:0;width:auto;height:min(54vh,430px);border-radius:6px 6px 0 0}
      .ilab-bar{left:max(10px,env(safe-area-inset-left,0px));right:54px;transform:none;max-width:none;top:calc(12px + env(safe-area-inset-top,0px));touch-action:pan-x;-webkit-overflow-scrolling:touch}
    }
  `;
  document.head.appendChild(style);

  // ---- Inject Clean Entry Item into the Existing Top-Right Star Menu (#pm) ----
  const pmEl = document.getElementById('pm');
  if (pmEl) {
    const labMenuBtn = document.createElement('button');
    labMenuBtn.id = 'ilab-menu-btn';
    labMenuBtn.className = 'bx';
    labMenuBtn.setAttribute('role', 'menuitem');
    labMenuBtn.type = 'button';
    labMenuBtn.innerHTML = '<span>Island forming lab</span><span class="v">M</span>';
    labMenuBtn.addEventListener('click', () => {
      pmEl.hidden = true;
      const pf = document.getElementById('pf');
      if (pf) pf.setAttribute('aria-expanded', 'false');
      if (LAB.godMode) exitGodMode();
      else enterGodMode('focus');
    });
    pmEl.appendChild(labMenuBtn);
  }

  // ---- Floating Top Canvas Toolbar (ONLY visible during God-View!) ----
  const topBar = document.createElement('div');
  topBar.className = 'ilab-bar';
  document.body.appendChild(topBar);

  function updateTopBar() {
    topBar.classList.toggle('on', LAB.godMode);
    if (!LAB.godMode) return;
    const I = currentIsland();
    const label = I ? ('#' + I.s.n) : '';
    const isOv = LAB.viewMode === 'overview';
    topBar.innerHTML = `
      <button data-act="overview" class="${isOv ? 'act' : ''}" title="Archipelago chart from above">Chart</button>
      <button data-act="focus" class="${!isOv ? 'act' : ''}" title="Focus on selected island">Island ${label}</button>
      <span class="sep"></span>
      ${isOv ? `
        <button data-tool="orbit" class="${LAB.tool === 'orbit' ? 'act' : ''}">Pan</button>
        <button data-tool="drag-layout" class="${LAB.tool === 'drag-layout' ? 'act' : ''}">Drag Islands</button>
      ` : `
        <button data-cam="plan" title="Top-down 88° plan view">Plan</button>
        <button data-cam="iso" title="Sculpting isometric angle">Iso</button>
        <button data-cam="mouth" title="Low water-level check at passage mouth">Mouth</button>
        <span class="sep"></span>
        <button data-tool="orbit" class="${LAB.tool === 'orbit' ? 'act' : ''}">Orbit</button>
        <button data-tool="stamp" class="${LAB.tool === 'stamp' ? 'act' : ''}">Stamp</button>
        <button data-tool="box" class="${LAB.tool === 'box' ? 'act' : ''}">Move Box</button>
        <button data-tool="waypoints" class="${LAB.tool === 'waypoints' ? 'act' : ''}">Path</button>
        <button data-tool="drop" class="${LAB.tool === 'drop' ? 'act' : ''}" title="Click water to sail from there">Drop Boat</button>
        <button data-tool="creature" class="${LAB.tool === 'creature' ? 'act' : ''}" title="Put a creature from the creature maker on the island, or a herd of them (36)">Creature</button>
      `}
      <span class="sep"></span>
      <button data-act="sail" title="Sail from passage mouth (P)">Sail · P</button>
      <button data-act="exit" title="Exit God View (Esc)">Exit</button>
    `;
  }

  topBar.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    const act = b.dataset.act, tool = b.dataset.tool, camP = b.dataset.cam;
    if (act === 'overview') switchViewMode('overview');
    else if (act === 'focus') focusIsland(LAB.focusN, true);
    else if (act === 'sail') { SESS.teleportTo(LAB.focusN); exitGodMode(); }
    else if (act === 'exit') exitGodMode();
    else if (tool) {
      LAB.tool = tool;
      if (tool === 'stamp' || tool === 'box' || tool === 'waypoints') { LAB.tab = 'sculpt'; renderTabs(); refreshTabContent(); }
      updateTopBar();
      updateFocusOverlays();
    } else if (camP) {
      const I = currentIsland(); if (!I) return;
      LAB.goalTx = I.cx; LAB.goalTz = I.cz;
      const baseYaw = -(I.cfg.entryAngle || 0) * Math.PI / 180;
      if (camP === 'plan') { LAB.goalPitch = 1.52; LAB.goalYaw = baseYaw; LAB.goalDist = Math.max(620, I.maxSpan * 2.75); }
      else if (camP === 'iso') { LAB.goalPitch = 1.05; LAB.goalYaw = baseYaw + 0.45; LAB.goalDist = Math.max(540, I.maxSpan * 2.35); }
      else if (camP === 'mouth') { LAB.goalTx = I.mouthX; LAB.goalTz = I.mouthZ; LAB.goalPitch = 0.24; LAB.goalYaw = baseYaw; LAB.goalDist = 260; }
    }
  });

  // ---- Main Collapsible Island Forming Lab Drawer ----
  const drawer = document.createElement('aside');
  drawer.className = 'ilab-drawer';
  drawer.setAttribute('aria-label', 'Island Forming Lab');
  drawer.innerHTML = `
    <div class="ilab-head">
      <h2>Island Lab <span class="ilab-pill" data-sync>syncing…</span></h2>
      <div class="btns">
        <button type="button" class="ilab-btn sm" data-god-toggle>God View</button>
        <button type="button" class="ilab-btn sm" data-close title="Close panel">×</button>
      </div>
    </div>
    <div class="ilab-meta">
      <div style="display:flex;align-items:center;gap:4px">
        <button type="button" class="ilab-btn sm" data-prev title="Previous session ([)">‹</button>
        <select data-sess-sel aria-label="Session"></select>
        <button type="button" class="ilab-btn sm" data-next title="Next session (])">›</button>
      </div>
      <div style="display:flex;gap:4px">
        <button type="button" class="ilab-btn sm" data-undo title="Undo (Cmd+Z)">↶</button>
        <button type="button" class="ilab-btn sm" data-redo title="Redo (Cmd+Shift+Z)">↷</button>
      </div>
    </div>
    <div class="ilab-tabs" role="tablist">
      <button type="button" data-tab="islands">Map</button>
      <button type="button" data-tab="form">Form</button>
      <button type="button" data-tab="special">Special</button>
      <button type="button" data-tab="sculpt">Sculpt</button>
      <button type="button" data-tab="new">New +</button>
    </div>
    <div class="ilab-body" data-body></div>
    <div class="ilab-telem" data-telem></div>
    <div class="ilab-foot">
      <button type="button" class="ilab-btn pri" data-save title="Persist to Vercel Blob across deploys & browsers (Cmd+S)">Save & Sync</button>
      <div style="display:flex;gap:4px">
        <button type="button" class="ilab-btn sm" data-reset-isl title="Reset this island to its default">Reset</button>
        <button type="button" class="ilab-btn sm" data-copy-all title="Copy JSON defaults to clipboard">Copy JSON</button>
      </div>
    </div>
  `;
  document.body.appendChild(drawer);

  const syncEl = drawer.querySelector('[data-sync]');
  const godBtn = drawer.querySelector('[data-god-toggle]');
  const sessSel = drawer.querySelector('[data-sess-sel]');
  const bodyEl = drawer.querySelector('[data-body]');
  const telemEl = drawer.querySelector('[data-telem]');
  const saveBtn = drawer.querySelector('[data-save]');

  // ---- Auto-Invite Toast for Undesigned New Sessions ----
  const toast = document.createElement('div');
  toast.className = 'ilab-toast';
  document.body.appendChild(toast);

  function checkPendingInvite() {
    const pending = getPendingNewSessions().filter(s => !LAB.inviteDismissed.has(String(s.n)));
    if (!pending.length || LAB.open) {
      toast.classList.remove('on');
      return;
    }
    const first = pending[0];
    toast.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
        <strong style="color:#fde68a">New session island · #${first.n}</strong>
        <button type="button" class="ilab-btn sm" data-dismiss>×</button>
      </div>
      <div style="color:var(--mute);line-height:1.4">
        Session #${first.n}${first.date ? ' (' + first.date + ')' : ''}${first.theme ? ' · ' + esc(first.theme) : ''} spawned as a <b>standard island</b>.${pending.length > 1 ? ' (+' + (pending.length - 1) + ' more)' : ''} Ready to form its own island?
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap">
        <button type="button" class="ilab-btn pri" data-design="${first.n}">Design Island →</button>
        <button type="button" class="ilab-btn" data-keep="${first.n}">Keep Standard</button>
      </div>
    `;
    toast.classList.add('on');
  }

  toast.addEventListener('click', async (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.dismiss !== undefined) {
      getPendingNewSessions().forEach(s => LAB.inviteDismissed.add(String(s.n)));
      toast.classList.remove('on');
    } else if (b.dataset.design) {
      const n = Number(b.dataset.design);
      toast.classList.remove('on');
      LAB.tab = 'form';
      enterGodMode('focus', n);
    } else if (b.dataset.keep) {
      const n = Number(b.dataset.keep);
      if (!STORE.acknowledged.includes(n)) STORE.acknowledged.push(n);
      SESS.acknowledged = STORE.acknowledged.slice();
      await pushToCloud({ action: 'acknowledge', sessionN: n, value: true });
      checkPendingInvite();
      refreshAllUI();
    }
  });

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function updateSyncBadges() {
    if (!syncEl) return;
    syncEl.className = 'ilab-pill';
    if (STORE.status === 'syncing') { syncEl.textContent = 'syncing…'; }
    else if (STORE.status === 'saving') { syncEl.textContent = 'saving…'; }
    else if (STORE.dirty) { syncEl.textContent = 'unsaved'; syncEl.classList.add('dirty'); }
    else if (STORE.status === 'cloud') { syncEl.textContent = 'cloud · v' + STORE.version; syncEl.classList.add('cloud'); }
    else if (STORE.status === 'error') { syncEl.textContent = 'sync error'; syncEl.classList.add('err'); syncEl.title = STORE.lastError || ''; }
    else { syncEl.textContent = 'local only'; }
    if (saveBtn) saveBtn.textContent = STORE.dirty ? 'Save & Sync *' : 'Save & Sync';
  }

  function refreshTelemetry() {
    if (!telemEl) return;
    const st = SESS.stats || {};
    telemEl.innerHTML = `
      <span><b>${LAB.fps}</b> fps · hot #${st.activeN ?? '-'}</span>
      <span>${Math.round((st.activeTris || 0) / 1000)}k + ${Math.round((st.proxyTris || 0) / 1000)}k lod1 · ${st.lastBuildMs || 0}ms</span>
    `;
  }

  function renderDrawerVisibility() {
    drawer.classList.toggle('on', LAB.open);
    godBtn.textContent = LAB.godMode ? 'Exit God' : 'God View';
    godBtn.classList.toggle('pri', LAB.godMode);
    updateTopBar();
    checkPendingInvite();
  }

  function renderTabs() {
    const pendingCount = getPendingNewSessions().length;
    drawer.querySelectorAll('.ilab-tabs button').forEach((b) => {
      b.classList.toggle('act', b.dataset.tab === LAB.tab);
      if (b.dataset.tab === 'new') {
        b.innerHTML = 'New +' + (pendingCount ? `<span class="badge">${pendingCount}</span>` : '');
      }
    });
  }

  function populateSessionSelect() {
    const prev = String(LAB.focusN);
    const pendingSet = new Set(getPendingNewSessions().map(s => String(s.n)));
    sessSel.innerHTML = SESS.placed.map((I) => {
      const hasCustom = !!(STORE.specs[I.key] && Object.keys(STORE.specs[I.key]).length);
      const tag = pendingSet.has(I.key) ? ' ★NEW' : (hasCustom ? ' ●' : '');
      return `<option value="${I.s.n}">#${I.s.n} · ${esc(I.presetId || 'standard')}${tag}</option>`;
    }).join('');
    sessSel.value = prev;
    if (!sessSel.value && SESS.placed[0]) {
      LAB.focusN = SESS.placed[0].s.n;
      sessSel.value = String(LAB.focusN);
    }
  }

  // ---- Helper UI Builders ----
  function sliderHtml(k, label, min, max, step, val, unit) {
    const v = Number.isFinite(val) ? val : min;
    return `<label class="ilab-slider"><span>${label}</span><output>${v}${unit || ''}</output><input type="range" data-k="${k}" min="${min}" max="${max}" step="${step}" value="${v}"></label>`;
  }
  function globalSliderHtml(k, label, min, max, step) {
    return `<label class="ilab-slider"><span>${label}</span><output>${SESS[k]}</output><input type="range" data-gk="${k}" min="${min}" max="${max}" step="${step}" value="${SESS[k]}"></label>`;
  }

  // ---- Render Active Tab Body ----
  function refreshTabContent() {
    const I = currentIsland();
    if (!I) return;
    const sp = STORE.specs[I.key] || {};
    const cfg = I.cfg || {};
    const pending = getPendingNewSessions();

    if (LAB.tab === 'islands') {
      const pendingSet = new Set(pending.map(s => String(s.n)));
      bodyEl.innerHTML = `
        <div class="ilab-sec">
          <div class="ilab-stitle"><span>God-View Perspective</span><span>${SESS.placed.length} islands</span></div>
          <div class="ilab-grid2">
            <button type="button" class="ilab-btn ${LAB.godMode && LAB.viewMode === 'overview' ? 'pri' : ''}" data-act="open-chart">Archipelago Chart</button>
            <button type="button" class="ilab-btn ${LAB.godMode && LAB.viewMode === 'focus' ? 'pri' : ''}" data-act="open-focus">Focus #${I.s.n} Above</button>
          </div>
          <div class="ilab-grid2">
            <button type="button" class="ilab-btn" data-act="teleport">Sail to #${I.s.n}</button>
            <button type="button" class="ilab-btn" data-act="reset-pos">Reset Island Pos</button>
          </div>
        </div>

        <div class="ilab-sec">
          <div class="ilab-stitle"><span>Active-Island Streaming (Performance)</span></div>
          <div class="ilab-row">
            <span>Distant islands</span>
            <select data-gsel="proxyMode">
              <option value="silhouette" ${SESS.proxyMode === 'silhouette' ? 'selected' : ''}>Horizon silhouettes + fade</option>
              <option value="mist" ${SESS.proxyMode === 'mist' ? 'selected' : ''}>Mist veil only</option>
              <option value="none" ${SESS.proxyMode === 'none' ? 'selected' : ''}>Strict 1 island only</option>
            </select>
          </div>
          <div class="ilab-row">
            <label><input type="checkbox" data-gchk="hide" ${SESS.hide ? 'checked' : ''}> Hide unvisited under cloud</label>
            <button type="button" class="ilab-btn sm" data-act="forget-visits">Reset visits</button>
          </div>
          <div class="ilab-row">
            <label><input type="checkbox" data-gchk="bedOff" ${SESS.bedOff ? 'checked' : ''}> Hide sea-bed grid</label>
            <label><input type="checkbox" data-gchk="hideFogInGod" ${SESS.hideFogInGod ? 'checked' : ''}> Clear mist in God</label>
          </div>
        </div>

        <div class="ilab-sec">
          <div class="ilab-stitle"><span>Sessions Directory</span><span>click to focus</span></div>
          <div class="ilab-list">
            ${SESS.placed.map((J) => {
              const isCustom = !!(STORE.specs[J.key] && Object.keys(STORE.specs[J.key]).length);
              const isNew = pendingSet.has(J.key);
              const traits = [];
              if (J.upstream && J.upstream.on) traits.push('upstream');
              if (J.visibility && J.visibility !== 'auto') traits.push('hidden');
              if (J.fallsFeature) traits.push('falls');
              if (J.roof) traits.push('roof');
              if (J.ribbon) traits.push('ribbon');
              return `<button type="button" class="ilab-item ${J.key === I.key ? 'act' : ''}" data-pick="${J.s.n}">
                <span><b>#${J.s.n}</b> ${esc(J.presetId || 'standard')}${isNew ? ' <span style="color:#fbbf24">NEW</span>' : ''}${isCustom ? ' <span style="color:#7dd3fc">●</span>' : ''}</span>
                <span style="color:var(--mute);font-size:10px">${traits.join(' · ') || (J.s.items.length + ' items')}</span>
              </button>`;
            }).join('')}
          </div>
        </div>

        <div class="ilab-sec">
          <div class="ilab-stitle"><span>Global Archipelago Layout</span><button type="button" class="ilab-btn sm" data-act="save-global">Save Global</button></div>
          ${globalSliderHtml('toYan', 'Distance north of Yanartas (s)', 20, 420, 5)}
          ${globalSliderHtml('gap', 'Open sea gap', 150, 1600, 25)}
          ${globalSliderHtml('footGap', 'Sea-bed foot gap', 20, 260, 10)}
          ${globalSliderHtml('cloud', 'Global cloud opacity', 0, 1, 0.05)}
          <div class="ilab-row"><span>Default box glow</span><input type="color" data-gcol="glow" value="${SESS.glow}"></div>
          <label class="ilab-row" style="flex-direction:column;align-items:stretch;gap:3px">
            <span style="color:var(--mute)">Attended sessions (e.g. 1, 4, 17.1)</span>
            <input type="text" class="ilab-input" data-gatt value="${esc(SESS.attended.join(', '))}">
          </label>
        </div>
      `;
    } else if (LAB.tab === 'form') {
      const curPreset = sp.form || (SESS.forms[I.s.n] || 'standard');
      const presetObj = TERRA.PRESET_MAP[curPreset] || TERRA.PRESET_MAP.standard;
      const groups = ['Standard', 'Hidden & Upstream', 'Basins & Rings', 'Passages', 'Rocks & Arches'];
      bodyEl.innerHTML = `
        ${LAB.justCreatedN === I.s.n ? `
          <div class="ilab-card invite">
            <b>Session #${I.s.n} is live as a Standard Island</b>
            <span style="color:var(--mute);font-size:11px">Pick an archetype below or dial in its relief, special features and sculpt stamps, then click Save & Sync.</span>
          </div>
        ` : ''}
        <div class="ilab-sec">
          <div class="ilab-stitle"><span>Landform Archetype · #${I.s.n}</span><span>${I.s.date || 'new'}</span></div>
          <div class="ilab-row">
            <select data-sel="form" style="width:100%">
              ${groups.map(gr => `<optgroup label="${gr}">${TERRA.PRESETS.filter(p => p.group === gr).map(p => `<option value="${p.id}" ${p.id === curPreset ? 'selected' : ''}>${p.name}</option>`).join('')}</optgroup>`).join('')}
            </select>
          </div>
          <div style="color:var(--mute);font-size:11px;line-height:1.4">${esc(presetObj ? presetObj.desc : '')}</div>
          <div class="ilab-grid2">
            <button type="button" class="ilab-btn sm" data-act="rand-seed">Randomise Coast</button>
            <button type="button" class="ilab-btn sm" data-act="make-standard">Reset to Standard</button>
          </div>
        </div>

        <div class="ilab-sec">
          <div class="ilab-stitle"><span>Footprint & Orientation</span></div>
          <div class="ilab-row">
            <span>Silhouette shape</span>
            <select data-sel="shape">
              ${['auto', 'natural', 'oval', 'square', 'twin', 'crescent'].map(s => `<option value="${s}" ${(cfg.shape || 'auto') === s ? 'selected' : ''}>${s}</option>`).join('')}
            </select>
          </div>
          ${sliderHtml('entryAngle', 'Entry bearing (°)', 0, 355, 5, Math.round(cfg.entryAngle || 0), '°')}
          ${sliderHtml('radiusScale', 'Island scale', 0.5, 2.0, 0.05, Number((sp.radiusScale != null ? sp.radiusScale : 1).toFixed(2)), '×')}
          ${sliderHtml('aspect', 'Elongation / aspect', 0.6, 1.7, 0.05, Number((cfg.aspect || 1).toFixed(2)), '×')}
          ${sliderHtml('coast', 'Coastline raggedness', 0, 0.45, 0.01, Number((cfg.coast || 0.22).toFixed(2)))}
        </div>

        <div class="ilab-sec">
          <div class="ilab-stitle"><span>Relief & Geology</span></div>
          ${sliderHtml('plateau', 'Plateau height', 2, 70, 1, Math.round(cfg.plateau || 14))}
          ${sliderHtml('cliff', 'Cliff slope width', 12, 220, 4, Math.round(cfg.cliff || 60))}
          ${sliderHtml('dome', 'Central dome lift', 0, 90, 2, Math.round(cfg.dome || 0))}
          ${sliderHtml('ridgeH', 'Inland ridges', 0, 160, 2, Math.round(cfg.ridgeH || 46))}
          ${sliderHtml('crag', 'Crag sharpness', 0.3, 2.8, 0.05, Number((cfg.crag || 1).toFixed(2)))}
          ${sliderHtml('rimH', 'Crater rim height', 0, 110, 2, Math.round(I.rim || 0))}
          ${sliderHtml('craterR', 'Crater / lagoon radius', 0, 0.72, 0.02, Number((sp.craterR != null ? sp.craterR : (I.lag ? I.lag / I.R : 0)).toFixed(2)))}
          ${sliderHtml('terraceSteps', 'Terrace step height (0=off)', 0, 24, 2, Math.round(I.terr || 0))}
          ${sliderHtml('stacks', 'Offshore sea stacks', 0, 18, 1, Math.round(cfg.stacks != null ? cfg.stacks : 5))}
          <div class="ilab-row">
            <span>Submergence</span>
            <select data-sel-num="submerge">
              <option value="0" ${!I.sub ? 'selected' : ''}>Normal landmass</option>
              <option value="1" ${I.sub === 1 ? 'selected' : ''}>Sunken reef bars</option>
              <option value="2" ${I.sub === 2 ? 'selected' : ''}>Deep open water</option>
            </select>
          </div>
        </div>
      `;
    } else if (LAB.tab === 'special') {
      const vis = cfg.visibility || 'auto';
      const upOn = !!(I.upstream && I.upstream.on);
      bodyEl.innerHTML = `
        <div class="ilab-sec">
          <div class="ilab-stitle"><span>Hidden & Shroud Mechanics</span></div>
          <div class="ilab-row">
            <span>Visibility rule</span>
            <select data-sel="visibility">
              <option value="auto" ${vis === 'auto' ? 'selected' : ''}>Standard (visit reveals)</option>
              <option value="always-shrouded" ${vis === 'always-shrouded' ? 'selected' : ''}>Always shrouded (secret)</option>
              <option value="proximity-mist" ${vis === 'proximity-mist' ? 'selected' : ''}>Parts mist on entry</option>
              <option value="always-visible" ${vis === 'always-visible' ? 'selected' : ''}>Always visible landmark</option>
            </select>
          </div>
          <div class="ilab-row">
            <span>Box concealment</span>
            <select data-sel="boxHidden">
              <option value="none" ${cfg.boxHidden === 'none' ? 'selected' : ''}>Open / standard</option>
              <option value="behind-falls" ${cfg.boxHidden === 'behind-falls' ? 'selected' : ''}>Behind waterfall curtain</option>
              <option value="inside-cave" ${cfg.boxHidden === 'inside-cave' ? 'selected' : ''}>Inside roofed chamber</option>
              <option value="under-tunnel" ${cfg.boxHidden === 'under-tunnel' ? 'selected' : ''}>Under shaded tunnel</option>
              <option value="upstream-source" ${cfg.boxHidden === 'upstream-source' ? 'selected' : ''}>Hidden far upstream</option>
              <option value="submerged-bar" ${cfg.boxHidden === 'submerged-bar' ? 'selected' : ''}>Low reef bar</option>
            </select>
          </div>
          ${sliderHtml('cloudDensity', 'Island mist density', 0, 1, 0.05, Number((I.cloudDensity != null ? I.cloudDensity : SESS.cloud).toFixed(2)))}
          ${sliderHtml('revealRadius', 'Box reveal / open distance', 30, 220, 5, Math.round(cfg.openAt || SESS.openAt))}
        </div>

        <div class="ilab-sec">
          <div class="ilab-stitle"><span>Upstream & Water Flow</span></div>
          <div class="ilab-row">
            <label><input type="checkbox" data-chk="upstreamOn" ${upOn ? 'checked' : ''}> Active water current</label>
            <select data-sel="upstreamType">
              <option value="current" ${(I.upstream && I.upstream.type === 'current') ? 'selected' : ''}>Upstream push</option>
              <option value="rapids" ${(I.upstream && I.upstream.type === 'rapids') ? 'selected' : ''}>Turbulent rapids</option>
              <option value="tidal-in" ${(I.upstream && I.upstream.type === 'tidal-in') ? 'selected' : ''}>Inward tidal draw</option>
              <option value="whirlpool" ${(I.upstream && I.upstream.type === 'whirlpool') ? 'selected' : ''}>Pool whirlpool</option>
            </select>
          </div>
          ${sliderHtml('upstreamStrength', 'Current strength', 0, 42, 1, Math.round(I.upstream ? I.upstream.strength : 14))}
        </div>

        <div class="ilab-sec">
          <div class="ilab-stitle"><span>Special Sculptural Features</span></div>
          <div class="ilab-grid2">
            <label class="ilab-row"><input type="checkbox" data-chk="falls" ${I.fallsFeature ? 'checked' : ''}> Waterfall curtain</label>
            <label class="ilab-row"><input type="checkbox" data-chk="ribbon" ${I.ribbon ? 'checked' : ''}> Water ribbon arc</label>
            <label class="ilab-row"><input type="checkbox" data-chk="arches" ${I.arcs && I.arcs.length ? 'checked' : ''}> Passage arches</label>
            <label class="ilab-row"><input type="checkbox" data-chk="arcRing" ${I.ring ? 'checked' : ''}> Ring of arches</label>
            <label class="ilab-row"><input type="checkbox" data-chk="roof" ${I.roof ? 'checked' : ''}> Cave / tunnel roof</label>
            <label class="ilab-row"><input type="checkbox" data-chk="cliffs" ${I.cliffs ? 'checked' : ''}> High north cliffs</label>
          </div>
          ${I.ribbon ? sliderHtml('ribbonH', 'Ribbon arc height', 50, 280, 5, Math.round(I.ribbonH || 130)) : ''}
          ${I.arcs && I.arcs.length ? sliderHtml('archCount', 'Arch count', 1, 6, 1, I.arcs.length) : ''}
          ${I.roof ? `
            ${sliderHtml('roofY', 'Roof ceiling height', 24, 90, 2, Math.round(I.roof.y || 40))}
            ${sliderHtml('roofHoleR', 'Sky oculus radius (0=closed)', 0, 110, 4, Math.round(I.roof.hole ? I.roof.hole[2] : 0))}
          ` : ''}
        </div>

        <div class="ilab-sec">
          <div class="ilab-stitle"><span>Passage & Session Box</span></div>
          <div class="ilab-row">
            <span>Passage topology</span>
            <select data-sel="passage">
              ${['auto', 'single', 'through', 'cross', 'spiral', 'delta', 'rivers', 'ponds', 'none'].map(m => `<option value="${m}" ${(sp.passage || 'auto') === m ? 'selected' : ''}>${m}</option>`).join('')}
            </select>
          </div>
          <div class="ilab-row">
            <span>Encounter style</span>
            <select data-sel="enc">
              ${['pool', 'rocks', 'gorge', 'falls', 'bridge', 'cut', 'beach', 'ledge'].map(e => `<option value="${e}" ${I.enc === e ? 'selected' : ''}>${e}</option>`).join('')}
            </select>
          </div>
          ${sliderHtml('riverW', 'Passage width (min 28)', 28, 150, 2, Math.round(cfg.riverW || 64))}
          ${sliderHtml('meander', 'Passage meander', 0, 0.38, 0.01, Number((cfg.meander != null ? cfg.meander : SESS.meander).toFixed(2)))}
          ${sliderHtml('pool', 'Pool radius', 0, 180, 4, Math.round(cfg.pool || 70))}
          ${sliderHtml('gorgeH', 'Gorge wall height', 0, 160, 4, Math.round(cfg.gorgeH || 55))}
          ${sliderHtml('floor', 'Channel depth (oars -7.3)', -50, -12, 1, Math.round(cfg.floor || -22))}
          <div class="ilab-row">
            <span>Box pedestal</span>
            <select data-sel="boxRest">
              ${['auto', 'islet', 'ledge', 'rock', 'beach', 'bar'].map(r => `<option value="${r}" ${(cfg.boxRest || 'auto') === r ? 'selected' : ''}>${r}</option>`).join('')}
            </select>
          </div>
          <div class="ilab-row">
            <span>Box glow accent</span>
            <input type="color" data-col="boxGlow" value="${cfg.glow || SESS.glow}">
          </div>
          ${sliderHtml('boxScale', 'Box scale', 0.4, 2.8, 0.1, Number((cfg.box || 1).toFixed(1)), '×')}
        </div>
      `;
    } else if (LAB.tab === 'sculpt') {
      const stamps = sp.stamps || [];
      const selSt = LAB.selectedStampIdx >= 0 ? stamps[LAB.selectedStampIdx] : null;
      const wps = sp.waypoints || [];
      const tr = LAB.lastTestResult && LAB.lastTestResult.n === I.s.n ? LAB.lastTestResult : null;
      bodyEl.innerHTML = `
        <div class="ilab-sec">
          <div class="ilab-stitle"><span>Canvas Sculpt Tool</span><span>${LAB.godMode ? 'click island' : 'open God View'}</span></div>
          ${!LAB.godMode ? `<button type="button" class="ilab-btn pri" data-act="open-focus">Enter God-View Focus to Sculpt →</button>` : ''}
          <div class="ilab-grid3">
            ${[['orbit', 'Orbit'], ['stamp', 'Stamp'], ['box', 'Move Box'], ['waypoints', 'Path'], ['drop', 'Drop Boat']].map(([id, lbl]) =>
              `<button type="button" class="ilab-chip ${LAB.tool === id ? 'act' : ''}" data-tool="${id}">${lbl}</button>`
            ).join('')}
          </div>
        </div>

        <div class="ilab-sec">
          <div class="ilab-stitle"><span>Stamp Brush (${stamps.length})</span>${stamps.length ? `<button type="button" class="ilab-btn sm" data-act="clear-stamps">Clear all</button>` : ''}</div>
          <div class="ilab-grid3">
            ${['peak', 'crater', 'stack', 'pool', 'ledge', 'ridge', 'arch', 'falls', 'flatten'].map(tp =>
              `<button type="button" class="ilab-chip ${LAB.stampType === tp ? 'act' : ''}" data-stype="${tp}">${tp}</button>`
            ).join('')}
          </div>
          ${selSt ? `
            <div class="ilab-card">
              <div class="ilab-row"><b>Selected: ${selSt.type} #${LAB.selectedStampIdx + 1}</b><button type="button" class="ilab-btn sm warn" data-act="del-stamp">Delete</button></div>
              ${sliderHtml('__stR', 'Radius', 10, 260, 2, Math.round(selSt.r))}
              ${sliderHtml('__stH', 'Height / elevation', -40, 180, 2, Math.round(selSt.h))}
              ${sliderHtml('__stRot', 'Rotation (rad)', -3.14, 3.14, 0.08, Number((selSt.rot || 0).toFixed(2)))}
            </div>
          ` : `
            ${sliderHtml('__brushR', 'Next stamp radius', 12, 220, 2, LAB.stampR)}
            ${sliderHtml('__brushH', 'Next stamp height', -30, 160, 2, LAB.stampH)}
            <div style="color:var(--mute);font-size:10px">Pick <b>Stamp</b> above, then click on the island to place or drag existing stamp pins.</div>
          `}
        </div>

        <div class="ilab-sec">
          <div class="ilab-stitle"><span>Custom Channel Path (${wps.length} pts)</span>${wps.length ? `<button type="button" class="ilab-btn sm" data-act="clear-wp">Clear path</button>` : ''}</div>
          <div style="color:var(--mute);font-size:10px">Select <b>Path</b> tool and click across the island to carve a custom navigable river/cove.</div>
        </div>

        <div class="ilab-sec">
          <div class="ilab-stitle"><span>Ady's 3-Foundation Diagnostics</span></div>
          <div class="ilab-grid2">
            <label class="ilab-row"><input type="checkbox" data-ov="draft" ${LAB.showDraftMap ? 'checked' : ''}> Draft heatmap</label>
            <label class="ilab-row"><input type="checkbox" data-ov="ghost" ${LAB.showBoatGhost ? 'checked' : ''}> Boat scale (23u)</label>
            <label class="ilab-row"><input type="checkbox" data-ov="xray" ${SESS.xrayRoof ? 'checked' : ''}> Roof X-Ray</label>
            <button type="button" class="ilab-btn sm" data-act="sail-test">Test Sail Path</button>
          </div>
          ${tr ? `
            <div class="ilab-card ${tr.ok ? 'ok' : 'bad'}">
              <b>${tr.ok ? 'PASS · All 3 foundations clear' : 'WARNING · Clearance issue detected'}</b>
              <div style="font-size:10px;color:var(--mute);line-height:1.45">
                Sea-bed skirt: ${tr.skirtOk ? 'OK (y=' + tr.maxEdgeH + ')' : 'FLOATING (' + tr.maxEdgeH + ')'}<br>
                Box resting surface: ${tr.boxOk ? 'OK (y=' + tr.boxY + ')' : 'SUBMERGED (' + tr.boxY + ')'}<br>
                Boat + oars HITP path: ${tr.passOk ? 'CLEAR (max rock y=' + tr.minClearDepth + ')' : tr.pinches.length + ' pinch points (red cones)'}
              </div>
            </div>
          ` : ''}
        </div>
      `;
    } else if (LAB.tab === 'new') {
      const nextNum = Math.floor(Math.max(22, ...SESS.data.map(s => Number(s.n) || 0))) + 1;
      const nowD = new Date();
      const ukDate = String(nowD.getDate()).padStart(2, '0') + '/' + String(nowD.getMonth() + 1).padStart(2, '0') + '/' + nowD.getFullYear();
      bodyEl.innerHTML = `
        <div class="ilab-sec">
          <div class="ilab-stitle"><span>Pending New Sessions (${pending.length})</span></div>
          ${pending.length ? pending.map((s) => `
            <div class="ilab-card invite">
              <div class="ilab-row"><b>Session #${s.n}${s.date ? ' · ' + esc(s.date) : ''}</b><span style="font-size:10px;color:#fde68a">standard island</span></div>
              ${s.theme ? `<div style="font-size:11px;color:var(--mute)">${esc(s.theme)} · ${esc(s.loc || '')}</div>` : ''}
              <div class="ilab-grid2">
                <button type="button" class="ilab-btn pri sm" data-design-now="${s.n}">Design Island →</button>
                <button type="button" class="ilab-btn sm" data-keep-std="${s.n}">Keep Standard</button>
              </div>
            </div>
          `).join('') : `
            <div style="color:var(--mute);font-size:11px;line-height:1.45">Every current session already has a landform or approved standard island. Add a new session below when one happens — it will spawn as a Standard Island and invite you to shape it.</div>
          `}
        </div>

        <div class="ilab-sec">
          <div class="ilab-stitle"><span>Add a New Session Island</span></div>
          <form data-new-form style="display:flex;flex-direction:column;gap:7px">
            <div class="ilab-grid2">
              <label style="display:flex;flex-direction:column;gap:2px;font-size:10px;color:var(--mute)">Session # (e.g. ${nextNum} or ${nextNum - 1}.1)
                <input type="number" step="0.1" min="0.1" name="n" value="${nextNum}" required class="ilab-input">
              </label>
              <label style="display:flex;flex-direction:column;gap:2px;font-size:10px;color:var(--mute)">Date (UK)
                <input type="text" name="date" value="${ukDate}" placeholder="DD/MM/YYYY" class="ilab-input">
              </label>
            </div>
            <label style="display:flex;flex-direction:column;gap:2px;font-size:10px;color:var(--mute)">Theme (optional)
              <input type="text" name="theme" placeholder="e.g. Tides & Echoes" class="ilab-input">
            </label>
            <label style="display:flex;flex-direction:column;gap:2px;font-size:10px;color:var(--mute)">Place / Venue
              <input type="text" name="loc" value="LARC" placeholder="LARC" class="ilab-input">
            </label>
            <label style="display:flex;flex-direction:column;gap:2px;font-size:10px;color:var(--mute)">Starter items (optional · Title | Media | Author per line · no people's names)
              <textarea name="items" class="ilab-textarea" placeholder="The Sea Around Us | Book | Rachel Carson"></textarea>
            </label>
            <button type="submit" class="ilab-btn pri">Spawn as Standard Island & Sync</button>
          </form>
        </div>

        ${STORE.customSessions.length ? `
          <div class="ilab-sec">
            <div class="ilab-stitle"><span>Custom-Added Sessions (${STORE.customSessions.length})</span></div>
            ${STORE.customSessions.map(s => `
              <div class="ilab-row">
                <span><b>#${s.n}</b> · ${esc(s.date || '')} ${s.theme ? '· ' + esc(s.theme) : ''}</span>
                <div style="display:flex;gap:4px">
                  <button type="button" class="ilab-btn sm" data-design-now="${s.n}">Focus</button>
                  <button type="button" class="ilab-btn sm warn" data-rm-sess="${s.n}">Remove</button>
                </div>
              </div>
            `).join('')}
          </div>
        ` : ''}
      `;
    }
  }

  function refreshAllUI() {
    populateSessionSelect();
    renderTabs();
    refreshTabContent();
    refreshTelemetry();
    updateSyncBadges();
  }

  // ---- Drawer Event Wiring ----
  drawer.querySelector('[data-close]').addEventListener('click', () => {
    LAB.open = false;
    if (LAB.godMode) exitGodMode();
    else renderDrawerVisibility();
  });

  godBtn.addEventListener('click', () => {
    if (LAB.godMode) exitGodMode();
    else enterGodMode('focus', LAB.focusN);
  });

  drawer.querySelector('[data-prev]').addEventListener('click', () => stepSession(-1));
  drawer.querySelector('[data-next]').addEventListener('click', () => stepSession(1));
  drawer.querySelector('[data-undo]').addEventListener('click', undoIsland);
  drawer.querySelector('[data-redo]').addEventListener('click', redoIsland);

  sessSel.addEventListener('change', () => {
    const n = Number(sessSel.value);
    if (LAB.godMode) focusIsland(n, true);
    else { LAB.focusN = n; SESS.focusActive(n); refreshAllUI(); }
  });

  drawer.querySelectorAll('.ilab-tabs button').forEach((b) => {
    b.addEventListener('click', () => {
      LAB.tab = b.dataset.tab;
      renderTabs();
      refreshTabContent();
    });
  });

  saveBtn.addEventListener('click', async () => {
    const I = currentIsland();
    if (!I) return;
    const spec = STORE.specs[I.key] || {};
    const res = await pushToCloud({
      action: 'saveIsland',
      sessionN: I.s.n,
      spec,
      global: STORE.global,
      acknowledge: true,
    });
    if (res.ok) {
      if (LAB.justCreatedN === I.s.n) LAB.justCreatedN = null;
      refreshAllUI();
    }
  });

  drawer.querySelector('[data-reset-isl]').addEventListener('click', async () => {
    const I = currentIsland(); if (!I) return;
    pushUndo(I.s.n);
    delete STORE.specs[I.key];
    delete SESS.specs[I.key];
    SESS.rebuildIsland(I.s.n, false);
    updateFocusOverlays();
    await pushToCloud({ action: 'resetIsland', sessionN: I.s.n });
    refreshAllUI();
  });

  drawer.querySelector('[data-copy-all]').addEventListener('click', (e) => {
    const payload = JSON.stringify({
      version: STORE.version,
      updatedAt: STORE.updatedAt || new Date().toISOString(),
      global: STORE.global,
      specs: STORE.specs,
      customSessions: STORE.customSessions,
      acknowledged: STORE.acknowledged,
    }, null, 2);
    if (navigator.clipboard) navigator.clipboard.writeText(payload).catch(() => {});
    console.log('ISLAND_SPECS_DEFAULT =', payload);
    const btn = e.target;
    btn.textContent = 'Copied!';
    setTimeout(() => { btn.textContent = 'Copy JSON'; }, 1200);
  });

  // Live input handlers inside drawer body
  let globalRebuildTm = 0;
  bodyEl.addEventListener('input', (e) => {
    const t = e.target;
    const I = currentIsland();
    if (!I) return;

    // Stamp brush or selected stamp sliders
    if (t.dataset.k && t.dataset.k.startsWith('__')) {
      const val = Number(t.value);
      if (t.previousElementSibling) t.previousElementSibling.textContent = val;
      if (t.dataset.k === '__brushR') { LAB.stampR = val; return; }
      if (t.dataset.k === '__brushH') { LAB.stampH = val; return; }
      const sp = getSpec(I.s.n);
      const st = sp.stamps && sp.stamps[LAB.selectedStampIdx];
      if (!st) return;
      if (t.dataset.k === '__stR') st.r = val;
      if (t.dataset.k === '__stH') st.h = val;
      if (t.dataset.k === '__stRot') st.rot = val;
      applySpecLive(I.s.n, true);
      scheduleHighResSettle(I.s.n);
      return;
    }

    // Per-island numeric slider
    if (t.dataset.k) {
      const k = t.dataset.k, val = Number(t.value);
      if (t.previousElementSibling) {
        const suf = k === 'entryAngle' ? '°' : (k === 'radiusScale' || k === 'aspect' || k === 'boxScale' ? '×' : '');
        t.previousElementSibling.textContent = val + suf;
      }
      const sp = getSpec(I.s.n);
      sp[k] = val;
      applySpecLive(I.s.n, true);
      scheduleHighResSettle(I.s.n);
      return;
    }

    // Per-island color picker
    if (t.dataset.col) {
      const sp = getSpec(I.s.n);
      sp[t.dataset.col] = t.value;
      applySpecLive(I.s.n, false);
      return;
    }

    // Global slider
    if (t.dataset.gk) {
      const k = t.dataset.gk, val = Number(t.value);
      if (t.previousElementSibling) t.previousElementSibling.textContent = val;
      SESS[k] = val;
      STORE.global[k] = val;
      STORE.dirty = true;
      writeLocalCache();
      updateSyncBadges();
      clearTimeout(globalRebuildTm);
      globalRebuildTm = setTimeout(() => { SESS.rebuild(); if (LAB.godMode && LAB.viewMode === 'overview') rebuildChartOverlays(); }, 160);
      return;
    }

    if (t.dataset.gcol === 'glow') {
      SESS.setGlow(t.value);
      STORE.global.glow = t.value;
      STORE.dirty = true;
      writeLocalCache();
      updateSyncBadges();
    }
  });

  bodyEl.addEventListener('change', (e) => {
    const t = e.target;
    const I = currentIsland();
    if (!I) return;

    if (t.dataset.sel) {
      pushUndo(I.s.n);
      const sp = getSpec(I.s.n);
      const k = t.dataset.sel;
      sp[k] = t.value;
      if (k === 'form') {
        // Apply preset defaults cleanly for special presets
        const pm = TERRA.PRESET_MAP[t.value];
        if (pm && pm.defaults) Object.assign(sp, pm.defaults, { form: t.value });
        LAB.justCreatedN = null;
      }
      if (k === 'boxHidden') {
        if (t.value === 'behind-falls') sp.falls = true;
        else if (t.value === 'inside-cave') { sp.roof = true; sp.roofHoleR = 48; }
        else if (t.value === 'under-tunnel') { sp.roof = true; sp.roofHoleR = 0; }
        else if (t.value === 'upstream-source') { sp.upstreamOn = true; }
      }
      applySpecLive(I.s.n, false);
      refreshAllUI();
      return;
    }
    if (t.dataset.selNum) {
      pushUndo(I.s.n);
      getSpec(I.s.n)[t.dataset.selNum] = Number(t.value);
      applySpecLive(I.s.n, false);
      return;
    }
    if (t.dataset.chk) {
      pushUndo(I.s.n);
      getSpec(I.s.n)[t.dataset.chk] = t.checked;
      applySpecLive(I.s.n, false);
      refreshTabContent();
      return;
    }
    if (t.dataset.gsel) {
      SESS[t.dataset.gsel] = t.value;
      STORE.global[t.dataset.gsel] = t.value;
      if (t.dataset.gsel === 'proxyMode') SESS.rebuildProxies();
      STORE.dirty = true;
      writeLocalCache();
      updateSyncBadges();
      return;
    }
    if (t.dataset.gchk) {
      SESS[t.dataset.gchk] = t.checked;
      STORE.global[t.dataset.gchk] = t.checked;
      STORE.dirty = true;
      writeLocalCache();
      updateSyncBadges();
      return;
    }
    if (t.dataset.gatt !== undefined) {
      SESS.attended = t.value.split(/[ ,]+/).map(Number).filter(v => v > 0);
      return;
    }
    if (t.dataset.ov) {
      if (t.dataset.ov === 'draft') LAB.showDraftMap = t.checked;
      if (t.dataset.ov === 'ghost') LAB.showBoatGhost = t.checked;
      if (t.dataset.ov === 'xray') SESS.xrayRoof = t.checked;
      updateFocusOverlays();
    }
  });

  bodyEl.addEventListener('click', async (e) => {
    const b = e.target.closest('button'); if (!b) return;
    const I = currentIsland();
    const act = b.dataset.act;

    if (b.dataset.pick) {
      const n = Number(b.dataset.pick);
      if (LAB.godMode) focusIsland(n, true);
      else { LAB.focusN = n; SESS.focusActive(n); refreshAllUI(); }
      return;
    }
    if (b.dataset.designNow) {
      const n = Number(b.dataset.designNow);
      LAB.tab = 'form';
      enterGodMode('focus', n);
      return;
    }
    if (b.dataset.keepStd) {
      const n = Number(b.dataset.keepStd);
      if (!STORE.acknowledged.includes(n)) STORE.acknowledged.push(n);
      SESS.acknowledged = STORE.acknowledged.slice();
      await pushToCloud({ action: 'acknowledge', sessionN: n, value: true });
      refreshAllUI();
      checkPendingInvite();
      return;
    }
    if (b.dataset.rmSess) {
      const n = Number(b.dataset.rmSess);
      STORE.customSessions = STORE.customSessions.filter(s => Number(s.n) !== n);
      delete STORE.specs[String(n)];
      SESS.customSessions = STORE.customSessions.slice();
      delete SESS.specs[String(n)];
      SESS.data = SESS.data.filter(s => Number(s.n) !== n || SESS.baseData.some(bs => Number(bs.n) === n));
      SESS.rebuild();
      await pushToCloud({ action: 'removeCustomSession', sessionN: n, removeSpec: true });
      if (LAB.godMode && LAB.viewMode === 'overview') rebuildChartOverlays();
      refreshAllUI();
      return;
    }
    if (b.dataset.tool) {
      LAB.tool = b.dataset.tool;
      if (!LAB.godMode) enterGodMode('focus', LAB.focusN);
      updateTopBar();
      refreshTabContent();
      updateFocusOverlays();
      return;
    }
    if (b.dataset.stype) {
      LAB.stampType = b.dataset.stype;
      LAB.tool = 'stamp';
      LAB.selectedStampIdx = -1;
      if (!LAB.godMode) enterGodMode('focus', LAB.focusN);
      updateTopBar();
      refreshTabContent();
      return;
    }
    if (!act) return;

    if (act === 'open-chart') enterGodMode('overview', LAB.focusN);
    else if (act === 'open-focus') enterGodMode('focus', LAB.focusN);
    else if (act === 'teleport' && I) { SESS.teleportTo(I.s.n); exitGodMode(); }
    else if (act === 'reset-pos' && I) {
      const sp = getSpec(I.s.n);
      delete sp.cx; delete sp.cz;
      applySpecLive(I.s.n, false);
      if (LAB.viewMode === 'overview') rebuildChartOverlays();
      else focusIsland(I.s.n, true);
    } else if (act === 'forget-visits') { SESS.forgetVisits(); }
    else if (act === 'save-global') { await pushToCloud({ action: 'saveGlobal', global: STORE.global }); }
    else if (act === 'rand-seed' && I) {
      pushUndo(I.s.n);
      getSpec(I.s.n).seed = Math.round(Math.random() * 628) / 100;
      applySpecLive(I.s.n, false);
    } else if (act === 'make-standard' && I) {
      pushUndo(I.s.n);
      STORE.specs[I.key] = { form: 'standard' };
      applySpecLive(I.s.n, false);
      refreshAllUI();
    } else if (act === 'del-stamp' && I && LAB.selectedStampIdx >= 0) {
      pushUndo(I.s.n);
      const sp = getSpec(I.s.n);
      if (Array.isArray(sp.stamps)) sp.stamps.splice(LAB.selectedStampIdx, 1);
      LAB.selectedStampIdx = -1;
      applySpecLive(I.s.n, false);
      refreshTabContent();
    } else if (act === 'clear-stamps' && I) {
      pushUndo(I.s.n);
      getSpec(I.s.n).stamps = [];
      LAB.selectedStampIdx = -1;
      applySpecLive(I.s.n, false);
      refreshTabContent();
    } else if (act === 'clear-wp' && I) {
      pushUndo(I.s.n);
      delete getSpec(I.s.n).waypoints;
      applySpecLive(I.s.n, false);
      refreshTabContent();
    } else if (act === 'sail-test' && I) {
      const res = TERRA.testSailPath(I, HITP, SESS);
      res.n = I.s.n;
      LAB.lastTestResult = res;
      LAB.showSailPath = true;
      updateFocusOverlays();
      refreshTabContent();
    }
  });

  // New Session creation form handler: defaults to Standard Island, syncs to cloud, then invites design!
  bodyEl.addEventListener('submit', async (e) => {
    const form = e.target.closest('[data-new-form]');
    if (!form) return;
    e.preventDefault();
    const fd = new FormData(form);
    const n = Number(fd.get('n'));
    if (!Number.isFinite(n) || n <= 0) return;
    const date = String(fd.get('date') || '').trim();
    const theme = String(fd.get('theme') || '').trim() || null;
    const loc = String(fd.get('loc') || '').trim() || 'LARC';
    const rawItems = String(fd.get('items') || '').trim();
    const items = rawItems
      ? rawItems.split(/\r?\n/).map((line) => {
          const parts = line.split('|').map(x => x.trim());
          if (!parts[0]) return null;
          return { title: parts[0], media: parts[1] || 'Book', author: parts[2] || null, status: 'In-Potentia', re: null };
        }).filter(Boolean)
      : [];

    const sessObj = { n, date, theme, loc, enc: null, items };
    const idx = STORE.customSessions.findIndex(s => Number(s.n) === n);
    if (idx >= 0) STORE.customSessions[idx] = sessObj;
    else STORE.customSessions.push(sessObj);
    STORE.customSessions.sort((a, b) => a.n - b.n);

    // Ensure it starts as a clean Standard Island (no custom spec yet, not acknowledged yet)
    STORE.acknowledged = STORE.acknowledged.filter(x => Number(x) !== n);
    SESS.customSessions = STORE.customSessions.slice();
    SESS.acknowledged = STORE.acknowledged.slice();
    SESS.rebuild();

    // Persist immediately across deploys & browsers
    await pushToCloud({ action: 'addSession', session: sessObj });

    // Focus directly on the newly spawned Standard Island and invite the user to sculpt it!
    LAB.justCreatedN = n;
    LAB.tab = 'new';
    enterGodMode('focus', n);
    // Show inline invitation banner right at the top of the New tab (and switch cleanly on click!)
    const inv = document.createElement('div');
    inv.className = 'ilab-card invite';
    inv.innerHTML = `
      <b>Session #${n} spawned as a Standard Island</b>
      <span style="color:var(--mute);font-size:11px">Saved to cloud (${STORE.persistent ? 'all browsers & deploys' : 'local fallback'}). Ready to give it a custom island form?</span>
      <div class="ilab-grid2">
        <button type="button" class="ilab-btn pri sm" data-design-now="${n}">Create Island Design →</button>
        <button type="button" class="ilab-btn sm" data-keep-std="${n}">Keep Standard</button>
      </div>
    `;
    bodyEl.prepend(inv);
  });

  function stepSession(delta) {
    if (!SESS.placed.length) return;
    const idx = SESS.placed.findIndex(I => I.key === String(LAB.focusN));
    const next = SESS.placed[(Math.max(0, idx) + delta + SESS.placed.length) % SESS.placed.length];
    if (LAB.godMode) focusIsland(next.s.n, true);
    else { LAB.focusN = next.s.n; SESS.focusActive(next.s.n); refreshAllUI(); }
  }

  // ---- Keyboard Shortcuts ----
  addEventListener('keydown', (e) => {
    const typing = /INPUT|TEXTAREA|SELECT/.test((e.target || {}).tagName || '');
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's' && (LAB.open || LAB.godMode)) {
      e.preventDefault();
      saveBtn.click();
      return;
    }
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z' && (LAB.open || LAB.godMode) && !typing) {
      e.preventDefault();
      if (e.shiftKey) redoIsland(); else undoIsland();
      return;
    }
    if (e.metaKey || e.ctrlKey || typing) return;

    if (e.code === 'KeyM') {
      if (LAB.godMode) exitGodMode();
      else enterGodMode('focus');
    } else if (e.code === 'KeyI') {
      LAB.open = !LAB.open;
      if (!LAB.open && LAB.godMode) exitGodMode();
      else { renderDrawerVisibility(); if (LAB.open) refreshAllUI(); }
    } else if (e.code === 'KeyP' && LAB.godMode) {
      SESS.teleportTo(LAB.focusN);
      exitGodMode();
    } else if (e.key === '[' && (LAB.godMode || LAB.open)) {
      stepSession(-1);
    } else if (e.key === ']' && (LAB.godMode || LAB.open)) {
      stepSession(1);
    } else if (e.key === 'Escape' && LAB.godMode) {
      exitGodMode();
      e.stopPropagation();
    }
  });

  // Expose public interface for 08, 10, 11, 14
  window.ISLAND_LAB = {
    get godMode() { return LAB.godMode; },
    get viewMode() { return LAB.viewMode; },
    get tx() { return LAB.tx; },
    get tz() { return LAB.tz; },
    camStep,
    enterGodMode,
    exitGodMode,
    focusIsland,
    switchViewMode,
    pullFromCloud,
    onRebuild() {
      if (LAB.godMode && LAB.viewMode === 'overview') rebuildChartOverlays();
      if (LAB.godMode && LAB.viewMode === 'focus') updateFocusOverlays();
      if (LAB.open) refreshAllUI();
      checkPendingInvite();
    },
    state: LAB,
    store: STORE,
  };

  // Boot cloud sync immediately after first frame settles
  pullFromCloud();
})();
