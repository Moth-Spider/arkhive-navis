// 17 · Composable Island Terraformer & Pure-Math Engine (shared by main thread + Web Worker).
// Zero DOM / THREE dependencies so src/workers/island-lab-worker.js loads this exact file via importScripts.
// Enforces Ady's 3 hard foundations on every island:
//   1. Outer skirt drops smoothly to sea bed y = -60 (nothing floats).
//   2. Passages and pools carve to <= floor (default -22) so oars clear rock.
//   3. Box always rests on a solid pedestal/ledge/islet, and HITP sail-path verifier checks boat+oar clearance.
(function (root) {
  'use strict';

  const vh = (i, j) => {
    let h = Math.imul(i, 374761393) + Math.imul(j, 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
  };
  const vn = (x, y) => {
    const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j;
    const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    return vh(i, j) * (1 - u) * (1 - v) + vh(i + 1, j) * u * (1 - v) + vh(i, j + 1) * (1 - u) * v + vh(i + 1, j + 1) * u * v;
  };
  const fbm = (x, y) => {
    let a = 0.5, s = 0, f = 1;
    for (let o = 0; o < 4; o++) { s += a * vn(x * f, y * f); f *= 2; a *= 0.5; }
    return s;
  };
  const ss = (a, b, x) => {
    if (a === b) return x >= b ? 1 : 0;
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };

  // Named presets: Standard default + all 23 Ady-approved landforms + special hidden/upstream archetypes
  const PRESETS = [
    { id: 'standard', name: 'Standard Island', group: 'Standard', desc: 'Clean ragged coast, south passage, glowing box on an islet in an open pool.', tags: ['default'] },
    { id: 'ring', name: 'Atoll Ring', group: 'Basins & Rings', desc: 'Closed ring around a still inner lagoon with one breach to the sea.', tags: ['basin'] },
    { id: 'crater', name: 'Layered Crater', group: 'Basins & Rings', desc: 'Volcanic crater lake inside a stepped rim of layered glass rock.', tags: ['basin', 'rim'] },
    { id: 'lagoon', name: 'Horseshoe Lagoon', group: 'Basins & Rings', desc: 'Wide open horseshoe bay with a shallow beach at its head.', tags: ['basin'] },
    { id: 'square', name: 'Square Basin', group: 'Basins & Rings', desc: 'Straight-sided geometric island enclosing a square basin.', tags: ['basin', 'straight'] },
    { id: 'cut', name: 'Through Cut', group: 'Passages', desc: 'Straight cleft sliced clean through the island; box on an east wall ledge.', tags: ['straight'] },
    { id: 'cross', name: 'Crossroads', group: 'Passages', desc: 'Two straight channels intersecting at an islet in the heart.', tags: ['straight'] },
    { id: 'fjord', name: 'High Fjord', group: 'Passages', desc: 'Long winding gorge between tall sheer walls.', tags: ['gorge'] },
    { id: 'spiral', name: 'Spiral Channel', group: 'Passages', desc: 'Passage winds in a full spiral from the outer shore to the centre.', tags: ['winding'] },
    { id: 'maze', name: 'Channel Maze', group: 'Passages', desc: 'Grid of narrow interlinked waterways leading to the centre islet.', tags: ['multi-path'] },
    { id: 'delta', name: 'Braided Delta', group: 'Passages', desc: 'Passage splits into three braided channels that reunite at the pool.', tags: ['upstream', 'multi-path'] },
    { id: 'rivers', name: 'Twin Rivers', group: 'Passages', desc: 'Two rivers from SW and SE converging upstream into a single basin.', tags: ['upstream', 'multi-path'] },
    { id: 'ponds', name: 'Chain of Ponds', group: 'Passages', desc: 'Low domed hill holding three stepped pools in a rising chain.', tags: ['upstream'] },
    { id: 'twin', name: 'Twin Lobes', group: 'Passages', desc: 'Two round twin islands parted by a narrow strait.', tags: ['straight'] },
    { id: 'falls', name: 'Waterfall Gorge', group: 'Hidden & Upstream', desc: 'High north cliffs with a shimmering crystal curtain veiling the pool behind.', tags: ['hidden', 'falls', 'upstream'] },
    { id: 'ribbon', name: 'Water Ribbon', group: 'Hidden & Upstream', desc: 'High crystal ribbon lifting off the sea and arcing over the island into the pool.', tags: ['upstream', 'ribbon'] },
    { id: 'cave', name: 'Oculus Cave', group: 'Hidden & Upstream', desc: 'Passage ducks beneath a rocky roof into a hidden chamber lit by a sky opening.', tags: ['hidden', 'roof'] },
    { id: 'tunnel', name: 'Natural Tunnel', group: 'Hidden & Upstream', desc: 'Long arched rock bridge shrouding a straight through-way in shadow.', tags: ['hidden', 'roof'] },
    { id: 'terraces', name: 'Terraced Cascades', group: 'Hidden & Upstream', desc: 'Stepped cliffs ringing a pool with crystal cascades spilling down.', tags: ['upstream', 'falls'] },
    { id: 'arches', name: 'Row of Arches', group: 'Rocks & Arches', desc: 'Three natural rock arches framing the passage into the pool.', tags: ['arches'] },
    { id: 'arcring', name: 'Ring of Arches', group: 'Rocks & Arches', desc: 'Six sea-bed pillars joined by arches in a ring over deep open water.', tags: ['arches', 'sunken'] },
    { id: 'bars', name: 'Sunken Bars', group: 'Rocks & Arches', desc: 'Submerged reef where narrow glass bars just break the surface.', tags: ['sunken', 'hidden'] },
    { id: 'stacks', name: 'Field of Stacks', group: 'Rocks & Arches', desc: 'No main landmass: sixteen tall glass pillars rising straight from the sea bed.', tags: ['sunken', 'stacks'] },
    { id: 'stack', name: 'Lone Sea Stack', group: 'Rocks & Arches', desc: 'One towering stack guarding a quiet cove at its foot.', tags: ['stacks'] },
    { id: 'ledges', name: 'Stepped Ledges', group: 'Rocks & Arches', desc: 'Low rock shelves stepping gently down to an open south cove.', tags: ['shelves'] },
    // New composable special archetypes for the Forming Lab
    { id: 'hidden-falls', name: 'Shrouded Upstream Falls', group: 'Hidden & Upstream', desc: 'Cloud-veiled gorge with an upstream current pushing out from behind a waterfall curtain.', tags: ['hidden', 'falls', 'upstream'],
      defaults: { form: 'falls', enc: 'falls', visibility: 'always-shrouded', boxHidden: 'behind-falls', upstreamOn: true, upstreamType: 'current', upstreamStrength: 16, falls: true, gorgeH: 72 } },
    { id: 'secret-caldera', name: 'Secret Roofed Caldera', group: 'Hidden & Upstream', desc: 'Volcanic crater accessed under a hidden roofed breach with an oculus and mist veil.', tags: ['hidden', 'roof', 'basin'],
      defaults: { form: 'crater', enc: 'pool', visibility: 'proximity-mist', boxHidden: 'inside-cave', roof: true, roofHoleR: 55, rimH: 54, craterR: 0.48, upstreamOn: true, upstreamType: 'whirlpool', upstreamStrength: 10 } },
    { id: 'upstream-delta', name: 'Upstream Rapids Delta', group: 'Hidden & Upstream', desc: 'Braided channels with active rapids flowing down from a terraced upper source pool.', tags: ['upstream', 'multi-path', 'falls'],
      defaults: { form: 'delta', enc: 'pool', boxHidden: 'upstream-source', upstreamOn: true, upstreamType: 'rapids', upstreamStrength: 20, terraceSteps: 12, falls: true } },
  ];

  const PRESET_MAP = Object.create(null);
  PRESETS.forEach((p) => { PRESET_MAP[p.id] = p; });

  function getNum(spec, key, fallback) {
    return spec && typeof spec[key] === 'number' && Number.isFinite(spec[key]) ? spec[key] : fallback;
  }
  function getBool(spec, key, fallback) {
    return spec && typeof spec[key] === 'boolean' ? spec[key] : fallback;
  }
  function getStr(spec, key, fallback) {
    return spec && typeof spec[key] === 'string' && spec[key].length ? spec[key] : fallback;
  }

  // Rotate world offset (dx, dz) into island-local (x, u)
  function toLocal(I, dx, dz) {
    if (!I.rotSin) return [dx, dz];
    return [dx * I.rotCos + dz * I.rotSin, -dx * I.rotSin + dz * I.rotCos];
  }
  // Rotate island-local (x, u) back to world offset (dx, dz)
  function toWorldOffset(I, x, u) {
    if (!I.rotSin) return [x, u];
    return [x * I.rotCos - u * I.rotSin, x * I.rotSin + u * I.rotCos];
  }

  // Passage centre line in island-local space: u runs south (+R) to north (-R), x is east
  function riv(I, u) {
    if (I.straight) return 0;
    const mean = I.mean != null ? I.mean : I.cfg.meander;
    return mean * I.R * Math.sin(Math.PI * (u / I.R) + I.seed) * Math.cos(Math.PI * 0.5 * u / I.R);
  }

  function plan(I, SESS, rawSpec) {
    const spec = rawSpec || I.spec || {};
    const presetMeta = spec.form && PRESET_MAP[spec.form] && PRESET_MAP[spec.form].defaults ? PRESET_MAP[spec.form].defaults : null;
    const merged = presetMeta ? Object.assign({}, presetMeta, spec) : spec;

    const baseR = I.baseR || I.R;
    const radiusScale = getNum(merged, 'radiusScale', 1);
    I.R = Math.max(60, baseR * radiusScale);

    const cfg = {
      plateau: getNum(merged, 'plateau', SESS.plateau),
      cliff: getNum(merged, 'cliff', SESS.cliff),
      coast: getNum(merged, 'coast', SESS.coast),
      ridgeH: getNum(merged, 'ridgeH', SESS.ridgeH),
      crag: getNum(merged, 'crag', SESS.crag),
      stacks: Math.max(0, Math.round(getNum(merged, 'stacks', I.tiny ? 1 : SESS.stacks))),
      riverW: Math.max(26, getNum(merged, 'riverW', SESS.riverW)),
      floor: Math.min(-10, getNum(merged, 'floor', SESS.floor)),
      skirt: Math.max(20, getNum(merged, 'skirt', SESS.skirt)),
      meander: getNum(merged, 'meander', SESS.meander),
      pool: getNum(merged, 'pool', SESS.pool),
      gorgeH: getNum(merged, 'gorgeH', SESS.gorgeH),
      box: getNum(merged, 'boxScale', SESS.box),
      openAt: getNum(merged, 'revealRadius', SESS.openAt),
      glow: getStr(merged, 'boxGlow', SESS.glow),
      draft: SESS.draft,
      shape: getStr(merged, 'shape', 'auto'),
      aspect: Math.max(0.5, Math.min(2, getNum(merged, 'aspect', 1))),
      entryAngle: getNum(merged, 'entryAngle', 0),
      dome: getNum(merged, 'dome', 0),
      craterR: getNum(merged, 'craterR', 0),
      craterD: getNum(merged, 'craterD', 0),
      rimH: getNum(merged, 'rimH', 0),
      terraceSteps: getNum(merged, 'terraceSteps', 0),
      submerge: merged.submerge != null ? Number(merged.submerge) : null,
      visibility: getStr(merged, 'visibility', 'auto'),
      cloudDensity: merged.cloudDensity != null ? Number(merged.cloudDensity) : null,
      cloudHeight: getNum(merged, 'cloudHeight', 1),
      boxHidden: getStr(merged, 'boxHidden', 'none'),
      boxRest: getStr(merged, 'boxRest', 'auto'),
      upstreamOn: getBool(merged, 'upstreamOn', false),
      upstreamType: getStr(merged, 'upstreamType', 'current'),
      upstreamStrength: getNum(merged, 'upstreamStrength', 14),
    };
    I.cfg = cfg;
    I.seed = getNum(merged, 'seed', I.baseSeed != null ? I.baseSeed : I.seed);

    const rad = (cfg.entryAngle || 0) * Math.PI / 180;
    I.rotCos = Math.cos(rad);
    I.rotSin = Math.abs(rad) < 1e-6 ? 0 : Math.sin(rad);

    // Determine effective landform id (raw form override -> SESS.forms -> null/standard)
    let rawForm = merged.form !== undefined ? merged.form : (SESS.forms[I.s.n] || null);
    if (rawForm === 'standard' || rawForm === 'plain' || rawForm === '') rawForm = null;
    if (rawForm && PRESET_MAP[rawForm] && PRESET_MAP[rawForm].defaults && PRESET_MAP[rawForm].defaults.form) {
      rawForm = PRESET_MAP[rawForm].defaults.form;
    }
    I.form = rawForm;
    I.presetId = merged.form || (SESS.forms[I.s.n] || 'standard');

    // Reset derived fields cleanly so re-planning an island never leaks stale traits from a previous form
    I.straight = false; I.through = false; I.noPass = 0; I.sub = 0; I.smooth = 0;
    I.lag = 0; I.lag2 = 0; I.sq = 0; I.spB = 0; I.spEnd = 0; I.lobe = 0; I.lobeO = 0;
    I.ponds = null; I.segs = null; I.delta = 0; I.rim = 0; I.cliffs = 0; I.terr = 0;
    I.steps = 0; I.roof = null; I.arcs = null; I.mound = null; I.ring = 0; I.ribbon = 0; I.au = null;
    I.barTop = 0; I.mean = null; I.fallsFeature = false; I.fallsPos = null; I.fallsCount = 520;
    I.ribbonH = 0; I.ribbonW = 26; I.waypoints = null;

    // Encounter resolution
    const defaultEnc = I.baseEnc || 'pool';
    I.enc = merged.enc || defaultEnc;

    const e = I.enc;
    const pu = (e === 'gorge' || e === 'falls') ? -0.3 * I.R : -0.05 * I.R;
    const px = riv(I, pu);
    const P = Math.min(cfg.pool, I.R * 0.4);
    I.pu = pu; I.px = px; I.P = P; I.rocks = []; I.islet = 0; I.stk = [];

    const rn = (n) => {
      const t = Math.sin(I.seed * 57.3 + n * 78.233) * 43758.5453;
      return t - Math.floor(t);
    };
    for (let k = 0; k < cfg.stacks; k++) {
      const a = -Math.PI * 0.5 + (rn(k) * 2 - 1) * Math.PI * 0.75;
      const rr = I.R * (1.08 + 0.12 * rn(k + 9));
      I.stk.push({ x: Math.cos(a) * rr, u: Math.sin(a) * rr, r: 10 + 12 * rn(k + 3), h: 30 + 40 * rn(k + 5) });
    }
    if (e === 'pool') {
      I.bx = px; I.bu = pu; I.islet = 16;
    } else if (e === 'rocks') {
      I.bx = px; I.bu = pu - P * 0.78;
      const r = (n) => { const t = Math.sin(I.seed * 91.7 + n * 12.9898) * 43758.5453; return t - Math.floor(t); };
      for (let k = 0; k < 11; k++) {
        const a = -Math.PI * 0.5 + (k / 10 - 0.5) * Math.PI * 1.55;
        const rr = P * (0.95 + 0.15 * r(k));
        I.rocks.push({ x: px + Math.cos(a) * rr, u: pu + Math.sin(a) * rr, r: 9 + 9 * r(k + 20), h: 8 + 14 * r(k + 40) });
      }
      I.rocks.push({ x: I.bx, u: I.bu, r: 14, h: 6 });
    } else if (e === 'bridge') {
      I.bx = px; I.bu = pu; I.islet = 16; I.au = I.R * 0.3;
    } else {
      I.bx = px; I.bu = pu - P * 0.62;
    }

    const f = I.form;
    I.straight = f === 'cut' || f === 'cross' || f === 'square';
    I.through = f === 'cut' || f === 'cross';

    if (f === 'ring') { I.enc = 'pool'; I.pu = 0; I.px = riv(I, 0); I.P = P; I.bx = I.px; I.bu = 0; I.islet = 16; I.rocks = []; I.lag = I.R * 0.55; }
    if (f === 'cross' || f === 'square') { I.enc = 'pool'; I.pu = 0; I.px = 0; I.P = f === 'square' ? 0 : Math.max(P, 60); I.bx = 0; I.bu = 0; I.islet = 16; I.rocks = []; I.sq = f === 'square' ? Math.max(80, I.R * 0.32) : 0; }
    if (f === 'spiral') { I.enc = 'pool'; I.noPass = 1; I.pu = 0; I.px = 0; I.P = 70; I.bx = 0; I.bu = 0; I.islet = 16; I.rocks = []; I.spB = 170 / (2 * Math.PI); I.spEnd = I.R * 1.12; }
    if (f === 'twin') { I.enc = 'cut'; I.straight = I.through = true; I.bu = 0; I.pu = 0; I.px = 0; I.P = 0; I.rocks = []; I.islet = 0; I.bx = cfg.riverW * 0.5 + 30; I.lobe = I.R * 0.55; I.lobeO = I.R * 0.55 + cfg.riverW * 0.5 + 16; }
    if (f === 'lagoon') { I.enc = 'beach'; I.noPass = 1; I.lag2 = I.R * 0.62; I.pu = 0; I.px = 0; I.P = 0; I.rocks = []; I.islet = 0; I.bx = 0; I.bu = -I.lag2 + 30; }
    if (f === 'fjord') { I.enc = 'gorge'; I.mean = 0.3; I.pu = -I.R * 0.55; I.px = riv(I, I.pu); I.P = 42; I.bx = I.px; I.bu = I.pu - I.P * 0.62; I.rocks = []; }
    if (f === 'bars') { I.enc = 'pool'; I.noPass = 1; I.sub = 1; I.pu = 0; I.px = 0; I.P = 0; I.rocks = []; I.islet = 0; I.bx = 0; I.bu = -I.R * 0.15; I.barTop = 1; }
    if (f === 'ponds') { I.enc = 'pool'; I.smooth = 1; I.pu = -I.R * 0.32; I.px = riv(I, I.pu); I.P = Math.max(46, I.R * 0.17); I.bx = I.px; I.bu = I.pu; I.islet = 14; I.rocks = []; I.ponds = [I.R * 0.32, 0].map((u) => [riv(I, u), u]); }
    if (f === 'maze') {
      I.enc = 'pool'; I.noPass = 1; I.straight = true; I.pu = 0; I.px = 0; I.P = 70; I.bx = 0; I.bu = 0; I.islet = 16; I.rocks = [];
      const c = 130, n = 2 * Math.floor(I.R * 0.78 / c) + 1, h = (n - 1) / 2;
      const rnd = ((k) => () => { k = (k * 16807) % 2147483647; return k / 2147483647; })(Math.floor(I.seed * 1e6) + 7);
      const seen = new Set(), E = [];
      const key = (i, j) => i + ',' + j;
      const walk = (i, j) => {
        seen.add(key(i, j));
        const ds = [[1, 0], [-1, 0], [0, 1], [0, -1]].sort(() => rnd() - 0.5);
        for (const [a, b] of ds) {
          const p = i + a, q = j + b;
          if (Math.abs(p) <= h && Math.abs(q) <= h && Math.hypot(p, q) * c < I.R * 0.8 && Math.hypot(p, q) * c + cfg.riverW * 0.5 + 40 < I.R * (1 - cfg.coast * 0.6) && !seen.has(key(p, q))) {
            E.push([i, j, p, q]); walk(p, q);
          }
        }
      };
      walk(0, 0);
      for (let i = -h; i <= h; i++) for (let j = -h; j <= h; j++) if (seen.has(key(i, j))) {
        if (seen.has(key(i + 1, j)) && rnd() < 0.25) E.push([i, j, i + 1, j]);
        if (seen.has(key(i, j + 1)) && rnd() < 0.25) E.push([i, j, i, j + 1]);
      }
      let jm = 0; for (let j = 0; j <= h; j++) if (seen.has(key(0, j))) jm = j;
      E.push([0, jm, 0, jm + 6]);
      I.segs = E.map(([a, b, p, q]) => [a * c, b * c, p * c, q * c]);
    }
    if (f === 'delta') { I.enc = 'pool'; I.noPass = 1; I.pu = -I.R * 0.2; I.px = riv(I, I.pu); I.P = Math.max(60, I.R * 0.14); I.bx = I.px; I.bu = I.pu; I.islet = 16; I.rocks = []; I.delta = I.R * 0.25; }
    if (f === 'crater') { I.enc = 'pool'; I.pu = 0; I.px = riv(I, 0); I.P = P; I.bx = I.px; I.bu = 0; I.islet = 16; I.rocks = []; I.lag = I.R * 0.5; I.rim = 1; }
    if (f === 'stacks') {
      I.enc = 'pool'; I.noPass = 1; I.sub = 2; I.pu = 0; I.px = 0; I.P = 0; I.rocks = []; I.islet = 0; I.bx = 0; I.bu = 0; I.barTop = 1; I.stk = [];
      const rn2 = (n) => { const t = Math.sin(I.seed * 31.7 + n * 45.1) * 43758.5453; return t - Math.floor(t); };
      const target = Math.max(6, Math.min(24, merged.stacks != null ? cfg.stacks : 16));
      for (let k = 0; I.stk.length < target && k < 400; k++) {
        const a = rn2(k) * Math.PI * 2, rr = I.R * (0.2 + 0.75 * Math.sqrt(rn2(k + 50)));
        const sx = Math.cos(a) * rr, su = Math.sin(a) * rr, r = 12 + 12 * rn2(k + 90);
        if (Math.hypot(sx, su) < 90 + r) continue;
        if (I.stk.some((s) => Math.hypot(s.x - sx, s.u - su) < s.r + r + cfg.riverW + 10)) continue;
        I.stk.push({ x: sx, u: su, r, h: 46 + 40 * rn2(k + 130) });
      }
    }
    if (f === 'rivers') {
      I.enc = 'pool'; I.noPass = 1; I.straight = true; I.pu = -I.R * 0.3; I.px = 0; I.P = Math.max(56, I.R * 0.13); I.bx = 0; I.bu = I.pu; I.islet = 16; I.rocks = [];
      const j = I.R * 0.12;
      I.segs = [[-I.R * 0.75, I.R * 1.05, 0, j], [I.R * 0.75, I.R * 1.05, 0, j], [0, j, 0, I.pu]];
    }
    if (f === 'ledges') { I.enc = 'ledge'; I.noPass = 1; I.pu = 0; I.px = 0; I.P = 0; I.rocks = []; I.islet = 0; I.bx = 0; I.bu = I.R * 0.72; I.steps = 1; }
    if (f === 'cave') {
      I.enc = 'pool'; I.pu = -I.R * 0.25; I.px = riv(I, I.pu); I.P = Math.max(56, I.R * 0.13); I.bx = I.px; I.bu = I.pu; I.islet = 16; I.rocks = [];
      I.roof = { u0: I.R * 0.62, u1: I.pu - I.P * 1.1, hw: cfg.riverW * 0.5 + 46, y: 40, hole: [I.px, I.pu, I.P * 0.8] };
    }
    if (f === 'tunnel') {
      I.enc = 'cut'; I.straight = I.through = true; I.bu = 0; I.pu = 0; I.px = 0; I.P = 0; I.rocks = []; I.islet = 0; I.bx = cfg.riverW * 0.5 + 22;
      I.roof = { u0: I.R * 0.66, u1: -I.R * 0.66, hw: cfg.riverW * 0.5 + 50, y: 40, hole: null };
    }
    if (f === 'terraces') { I.enc = 'pool'; I.pu = -I.R * 0.15; I.px = riv(I, I.pu); I.P = Math.max(60, I.R * 0.15); I.bx = I.px; I.bu = I.pu; I.islet = 16; I.rocks = []; I.terr = 1; }
    if (f === 'stack') { I.enc = 'pool'; I.pu = I.R * 0.12; I.px = riv(I, I.pu); I.P = 34; I.bx = I.px; I.bu = I.pu; I.islet = 12; I.rocks = []; I.stk = [{ x: I.px, u: I.pu - I.P - 30, r: 30, h: 96 }]; }
    if (f === 'falls') { I.cliffs = 1; I.fallsFeature = true; }
    if (f === 'arches') { I.arcs = [0.72, 0.56, 0.42].map((k) => I.R * k).filter((u) => u > I.pu + I.P + 20); }
    if (f === 'arcring') {
      I.enc = 'pool'; I.noPass = 1; I.sub = 2; I.pu = 0; I.px = 0; I.P = 0; I.rocks = []; I.islet = 0; I.bx = 0; I.bu = 0; I.barTop = 1;
      const n = 6, rr = I.R * 0.85, pr = Math.max(15, rr * 0.06), ph = Math.max(22, rr * 0.07);
      I.stk = [...Array(n)].map((_, k) => { const a = k / n * Math.PI * 2 + Math.PI / n; return { x: Math.cos(a) * rr, u: Math.sin(a) * rr, r: pr, h: ph }; });
      I.ring = rr;
      // a large ring (a spoken-only session) holds a grassy mound to the north of the box, where a herd grazes (29)
      if (I.R >= 300) I.mound = { x: 0, u: -I.R * 0.36, r: I.R * 0.3, h: 12 };
    }
    if (f === 'ribbon') { I.enc = 'pool'; I.pu = -I.R * 0.38; I.px = riv(I, I.pu); I.P = Math.max(60, I.R * 0.15); I.bx = I.px + I.P * 0.35; I.bu = I.pu - I.P * 0.2; I.islet = 16; I.rocks = []; I.ribbon = 1; }
    if (f === 'cut') { I.enc = 'cut'; I.bu = -I.R * 0.45; I.pu = I.bu; I.px = 0; I.P = 0; I.rocks = []; I.islet = 0; I.bx = cfg.riverW * 0.5 + 22; }

    // --- Composable Lab overrides (allow mixing & matching ANY special/hidden/upstream trait on ANY island!) ---
    if (merged.enc && merged.enc !== I.enc) {
      I.enc = merged.enc;
      if (I.enc === 'falls') I.fallsFeature = true;
      if (I.enc === 'bridge' && I.au == null) I.au = I.R * 0.3;
    }
    if (I.enc === 'falls') I.fallsFeature = true;

    if (cfg.shape === 'twin' && !I.lobe) {
      I.lobe = I.R * 0.55;
      I.lobeO = I.R * 0.55 + cfg.riverW * 0.5 + 16;
    } else if (cfg.shape === 'crescent' && !I.lag2) {
      I.lag2 = I.R * 0.58;
    }
    if (cfg.submerge !== null) I.sub = cfg.submerge;
    if (merged.smooth != null) I.smooth = merged.smooth ? 1 : 0;
    if (merged.cliffs != null) I.cliffs = merged.cliffs ? 1 : 0;
    if (merged.ledges != null) I.steps = merged.ledges ? 1 : 0;
    if (cfg.terraceSteps > 0) I.terr = cfg.terraceSteps;
    else if (I.terr) I.terr = 12;
    if (cfg.rimH > 0) {
      I.rim = cfg.rimH;
      if (!I.lag) I.lag = I.R * (cfg.craterR > 0 ? cfg.craterR : 0.48);
    } else if (I.rim) {
      I.rim = 46;
    }
    if (cfg.craterR > 0 && !I.lag) I.lag = I.R * cfg.craterR;

    // Composable special water/rock features
    if (merged.falls === true) I.fallsFeature = true;
    else if (merged.falls === false) I.fallsFeature = false;
    if (merged.fallsPos != null) I.fallsPos = Number(merged.fallsPos);
    if (merged.fallsCount != null) I.fallsCount = Math.max(80, Math.min(1200, Math.round(Number(merged.fallsCount))));

    if (merged.ribbon === true) I.ribbon = 1;
    else if (merged.ribbon === false) I.ribbon = 0;
    I.ribbonH = getNum(merged, 'ribbonH', Math.max(110, I.R * 0.42));
    I.ribbonW = getNum(merged, 'ribbonW', 26);

    if (merged.arches === true) {
      const cnt = Math.max(1, Math.min(6, Math.round(getNum(merged, 'archCount', 3))));
      I.arcs = [];
      for (let k = 0; k < cnt; k++) {
        const u = I.R * (0.76 - k * (0.48 / Math.max(1, cnt)));
        if (u > I.pu + I.P + 16) I.arcs.push(u);
      }
      if (!I.arcs.length) I.arcs = [I.R * 0.45];
    } else if (merged.arches === false) {
      I.arcs = null;
    }

    if (merged.arcRing === true && !I.ring) {
      const n = 6, rr = I.R * 0.85;
      if (I.stk.length < 4) {
        I.stk = [...Array(n)].map((_, k) => {
          const a = k / n * Math.PI * 2 + Math.PI / n;
          return { x: Math.cos(a) * rr, u: Math.sin(a) * rr, r: 15, h: 22 };
        });
      }
      I.ring = rr;
    } else if (merged.arcRing === false) {
      I.ring = 0;
    }

    if (merged.roof === true) {
      const u0 = getNum(merged, 'roofU0', I.R * 0.62);
      const u1 = getNum(merged, 'roofU1', I.pu - I.P * 1.1);
      const hw = getNum(merged, 'roofHW', cfg.riverW * 0.5 + 46);
      const y = getNum(merged, 'roofY', 40);
      const holeR = merged.roofHoleR != null ? Number(merged.roofHoleR) : (I.P > 20 ? I.P * 0.8 : 0);
      I.roof = { u0, u1, hw, y, hole: holeR > 4 ? [I.px, I.pu, holeR] : null };
    } else if (merged.roof === false) {
      I.roof = null;
    } else if (I.roof) {
      if (merged.roofY != null) I.roof.y = Number(merged.roofY);
      if (merged.roofHW != null) I.roof.hw = Number(merged.roofHW);
      if (merged.roofU0 != null) I.roof.u0 = Number(merged.roofU0);
      if (merged.roofU1 != null) I.roof.u1 = Number(merged.roofU1);
      if (merged.roofHoleR != null) {
        const hr = Number(merged.roofHoleR);
        I.roof.hole = hr > 4 ? [I.px, I.pu, hr] : null;
      }
    }

    // Passage topology override
    const pMode = getStr(merged, 'passage', 'auto');
    if (pMode !== 'auto') {
      I.noPass = 0; I.through = false; I.straight = false;
      if (pMode === 'none') I.noPass = 1;
      else if (pMode === 'single') { I.segs = null; I.delta = 0; I.spB = 0; }
      else if (pMode === 'through') { I.straight = I.through = true; I.segs = null; I.delta = 0; I.spB = 0; }
      else if (pMode === 'cross') { I.straight = I.through = true; I.form = I.form || 'cross'; I.crossWay = true; }
      else if (pMode === 'spiral') { I.noPass = 1; I.spB = 170 / (2 * Math.PI); I.spEnd = I.R * 1.12; }
      else if (pMode === 'delta') { I.noPass = 1; I.delta = I.R * 0.25; }
      else if (pMode === 'rivers') {
        I.noPass = 1; I.straight = true; const j = I.R * 0.12;
        I.segs = [[-I.R * 0.75, I.R * 1.05, 0, j], [I.R * 0.75, I.R * 1.05, 0, j], [0, j, 0, I.pu]];
      }
      else if (pMode === 'ponds') { I.ponds = [I.R * 0.32, 0].map((u) => [riv(I, u), u]); }
    }
    if (I.form === 'cross') I.crossWay = true; else if (pMode !== 'cross') I.crossWay = false;

    // Custom spline / polyline waypoints carved in God-View
    if (Array.isArray(merged.waypoints) && merged.waypoints.length >= 2) {
      I.waypoints = merged.waypoints.map((pt) => [Number(pt[0]), Number(pt[1])]);
    }

    // Box placement & concealment overrides
    if (merged.bx != null && Number.isFinite(Number(merged.bx))) I.bx = Number(merged.bx);
    if (merged.bu != null && Number.isFinite(Number(merged.bu))) I.bu = Number(merged.bu);
    if (cfg.boxRest === 'islet') { I.islet = Math.max(14, I.islet || 16); }
    else if (cfg.boxRest === 'ledge') { I.islet = 0; I.boxRestMode = 'ledge'; }
    else if (cfg.boxRest === 'rock') { I.islet = 0; I.boxRestMode = 'rock'; }
    else if (cfg.boxRest === 'beach') { I.islet = 0; I.boxRestMode = 'beach'; }
    else if (cfg.boxRest === 'bar') { I.islet = 0; I.barTop = 1; I.boxRestMode = 'bar'; }
    else { I.boxRestMode = 'auto'; }

    // Sculpt stamps
    I.stamps = Array.isArray(merged.stamps) ? merged.stamps.map((st) => Object.assign({}, st)) : [];

    // Upstream current metadata (also activates gentle default current on falls/rivers/delta if explicitly enabled)
    I.upstream = {
      on: !!cfg.upstreamOn,
      type: cfg.upstreamType || 'current',
      strength: cfg.upstreamStrength || 0,
    };
    I.visibility = cfg.visibility;
    I.cloudDensity = cfg.cloudDensity;
    I.cloudHeight = cfg.cloudHeight;
    I.boxHidden = cfg.boxHidden;

    // World coordinates of the box and passage mouth
    const [wbx, wbz] = toWorldOffset(I, I.bx, I.bu);
    I.worldBx = I.cx + wbx;
    I.worldBz = I.cz + wbz;
    const [wpx, wpz] = toWorldOffset(I, I.px, I.pu);
    I.worldPx = I.cx + wpx;
    I.worldPz = I.cz + wpz;
    const mouthU = I.R * 1.32;
    const mouthX = I.waypoints && I.waypoints.length ? I.waypoints[0][0] : riv(I, mouthU);
    const [wmx, wmz] = toWorldOffset(I, mouthX, mouthU);
    I.mouthX = I.cx + wmx;
    I.mouthZ = I.cz + wmz;
    // Heading pointing from mouth straight into the island (-u local direction)
    I.mouthHeading = -Math.PI / 2 - rad;

    // Compute maximum extent (including stamps) so geometry plane & culling radius cover everything
    let maxSpan = I.R * (1 + cfg.coast + 0.08) + cfg.skirt + 30;
    for (const st of I.stamps) {
      const m = Math.hypot(st.x, st.u) + st.r + cfg.skirt * 0.5 + 24;
      if (m > maxSpan) maxSpan = m;
    }
    I.maxSpan = maxSpan;
    return I;
  }

  // Evaluate terrain height at world-relative offset (dx, dz) from island centre
  // Island feet (Ady, 13 Dec): the mesh runs on a little under the sea bed (y -60) and meets it in a smooth curve,
  // so the bed hides the cut edge and nothing sits flat on the bed (that flickered) or ends in a grid zigzag.
  // Gameplay (collisions, oars, camera) still reads hAt, floored at -60 as before.
  const FOOT = -72;
  function hAt(I, dx, dz) { return Math.max(-60, hBase(I, dx, dz)); }
  // Soft floor for the mesh only: curves into FOOT instead of a sharp crease (polynomial smooth max over 16 units; exact above FOOT + 16)
  function hRaw(I, dx, dz) { const h = hBase(I, dx, dz), q = Math.max(16 - Math.abs(h - FOOT), 0) / 16; return Math.max(h, FOOT) + q * q * 4; }
  function hBase(I, dx, dz) {
    const cfg = I.cfg;
    let x = dx, u = dz;
    if (I.rotSin) {
      x = dx * I.rotCos + dz * I.rotSin;
      u = -dx * I.rotSin + dz * I.rotCos;
    }

    const ax = x / (cfg.aspect || 1);
    const sqF = cfg.shape === 'square' || (cfg.shape === 'auto' && I.form === 'square');
    const d = sqF
      ? Math.max(Math.abs(ax), Math.abs(u))
      : I.lobe
        ? Math.min(Math.hypot(ax - I.lobeO, u), Math.hypot(ax + I.lobeO, u)) * I.R / I.lobe
        : Math.hypot(ax, u);
    const a = Math.atan2(u, ax), ca = Math.cos(a), sa = Math.sin(a), sd = I.seed * 7.3;

    // Stage 1: Ragged coast & underwater skirt to sea bed (y = -60)
    const rr = sqF
      ? I.R * 0.8
      : I.R * (1 + (I.lobe ? 0.4 : 1) * cfg.coast * 2 * (fbm(ca * 1.6 + sd, sa * 1.6 - sd) - 0.5) + 0.05 * Math.sin(5 * a + I.seed * 11));
    let h = -14 + (cfg.plateau + 14) * ss(rr, rr - cfg.cliff, d);
    if (I.sub) h = Math.min(h, I.sub === 2 ? -40 : -22);
    if (I.smooth) h += 24 * ss(rr * 0.95, rr * 0.2, d);
    if (cfg.dome) h += cfg.dome * ss(rr * 0.95, rr * 0.15, d);
    if (d > rr) h -= 50 * ss(rr, rr + cfg.skirt, d);

    const off = Math.abs(x - riv(I, u));
    const w = cfg.riverW * 0.5;

    // Stage 2: Macro relief, ridged crags, crater rim, terraces, roof walls, stacks
    if (d < rr) {
      const freq = 0.011 * cfg.crag;
      let rg = 0, amp = 1, ff = freq;
      for (let o = 0; o < 3; o++) {
        rg += amp * (1 - Math.abs(2 * vn(x * ff + sd * 13, u * ff - sd * 7) - 1)) ** 2;
        ff *= 2.1; amp *= 0.45;
      }
      const inland = ss(rr - cfg.cliff * 0.4, rr - cfg.cliff * 2.2, d);
      const clear = (I.noPass ? 1 : ss(w + 12, w + 70, off))
        * ss(I.P + 10, I.P + 70, Math.hypot(x - I.px, u - I.pu))
        * (I.lag2 ? ss(I.lag2 + 10, I.lag2 + 90, Math.hypot(x, u)) : 1);
      if (I.sub === 2) {
        // deep sea bed for arcring / stacks
      } else if (I.sub) {
        const b = 1 - Math.abs(2 * vn(x * 0.018 + sd, u * 0.006 - sd) - 1);
        // Bars rise steeply from a sea floor at passage depth (Ady's game pass, 14 Dec): the slope between the waterline and the boat's
        // draft, which you cannot see but which stops the boat, is kept narrow, so no hidden shelf holds the boat away from a bar.
        h += 32 * ss(0.88, 0.94, b) * inland;
      } else {
        h += (I.smooth ? 0.15 : 1) * cfg.ridgeH * rg / 1.6 * inland * clear + 6 * (fbm(x * 0.03 + sd, u * 0.03) - 0.5);
      }
    }

    if (I.rim) {
      const q = ss(I.lag + 90, I.lag + 10, Math.hypot(x, u));
      h += I.rim * q * ss(rr - 10, rr - cfg.cliff * 1.6, d);
      h = h > 2 ? 2 + Math.floor((h - 2) / 7) * 7 + 3 * ss(0.6, 1, ((h - 2) / 7) % 1) : h;
    }
    if (cfg.craterD > 0 && I.lag > 0) {
      h -= cfg.craterD * ss(I.lag * 1.05, I.lag * 0.45, Math.hypot(x, u));
    }
    if (I.cliffs && d < rr) {
      h += 60 * ss(I.pu + I.P * 0.5, I.pu - I.P * 1.5, u) * ss(rr - cfg.cliff * 0.3, rr - cfg.cliff * 1.4, d);
    }
    if (I.terr && h > 2) {
      const st = I.terr;
      h = 2 + Math.floor((h - 2) / st) * st + st * ss(0.88, 1, ((h - 2) / st) % 1);
    }
    if (I.roof) {
      // Organic hill over a cave or tunnel (Ady, 13 Dec: no square slabs beside the passage).
      // A rise, never a max() with a floor, so it blends into the ridges; the water carve below cuts the passage through it.
      const o = I.roof, ox = Math.abs(x - riv(I, u));
      if (d < rr) {
        // The hill runs on, lower and broken, to the shore at the passage ends, so no flat shelf is left beside the water.
        const n1 = fbm(x * 0.012 + sd, u * 0.012 - sd), n2 = fbm(u * 0.017 + sd * 3, x * 0.017 + 1.3);
        const Wh = vaultW(I, u) + 60 + 70 * n1;
        const end = ss(I.R * 1.05, o.u0 - 25, u + 60 * (n2 - 0.5)) * ss(o.u1 > -I.R * 0.5 ? o.u1 - 100 - 40 * (n1 - 0.5) : -I.R * 1.05, o.u1 + 10, u);
        const q = ss(Wh, Wh * 0.45, ox) * end * ss(rr, rr - cfg.cliff, d);
        const low = ss(I.R, o.u0, u) * ss(-I.R, o.u1, u);
        const peak = (o.y + 24) * (0.5 + 0.5 * low) + 20 * (fbm(x * 0.021 - sd, u * 0.021 + sd) - 0.5) * 2;
        if (q > 0 && peak > h) h += (peak - h) * q;
      }
    }
    if (I.steps && u > 0 && h > -2) {
      const st = 5;
      h = Math.floor(h / st) * st + st * ss(0.85, 1, (h / st) % 1);
    }

    const rise = (peak, q) => { if (q > 0 && peak > h) h += (peak - h) * q; };
    for (const k of I.stk) rise(k.h - 14, ss(k.r, k.r * 0.35, Math.hypot(x - k.x, u - k.u)));
    if ((I.enc === 'gorge' || I.enc === 'falls' || I.fallsFeature) && u > I.pu - I.P * 1.4) {
      h += cfg.gorgeH * ss(w, w + 50, off) * (1 - ss(w + 90, w + 200, off)) * ss(rr - cfg.cliff * 0.5, rr - cfg.cliff * 1.5, d);
    }

    // Direct canvas sculpt stamps (additive / subtractive land features)
    if (I.stamps && I.stamps.length) {
      for (let i = 0; i < I.stamps.length; i++) {
        const st = I.stamps[i];
        const sx = x - st.x, su = u - st.u;
        const dd = Math.hypot(sx, su);
        if (dd > st.r * 1.65) continue;
        if (st.type === 'peak') {
          const q = ss(st.r, 0, dd);
          h += st.h * q * q;
        } else if (st.type === 'stack') {
          rise(st.h, ss(st.r, st.r * 0.35, dd));
        } else if (st.type === 'ridge') {
          const cr = Math.cos(st.rot || 0), sr = Math.sin(st.rot || 0);
          const lx = sx * cr + su * sr, lu = -sx * sr + su * cr;
          const q = ss(st.r * 1.4, 0, Math.abs(lx)) * ss(st.r * 0.42, 0, Math.abs(lu));
          h += st.h * q;
        } else if (st.type === 'ledge') {
          const q = ss(st.r, st.r * 0.55, dd);
          h = h * (1 - q) + st.h * q;
        } else if (st.type === 'flatten') {
          const q = ss(st.r, st.r * 0.4, dd);
          h = h * (1 - q) + st.h * q;
        } else if (st.type === 'crater') {
          const bowl = ss(st.r * 0.72, 0, dd);
          const rim = ss(st.r * 1.2, st.r * 0.85, dd) * ss(st.r * 0.48, st.r * 0.8, dd);
          h += st.h * 0.42 * rim - Math.abs(st.h) * 0.65 * bowl;
        }
      }
    }

    // Stage 3: Water carve (passages, custom waypoints, pools, pool stamps)
    let c = I.noPass ? 0 : (I.through || u > I.pu) ? ss(w, w - 10, off) : 0;
    if (I.crossWay) c = Math.max(c, ss(w, w - 10, Math.abs(u)));
    if (I.lag) c = Math.max(c, ss(I.lag, I.lag - 24, Math.hypot(x, u)));
    if (I.spB) {
      const dd = Math.hypot(x, u), a0 = Math.PI * 0.5 - I.spEnd / I.spB;
      let ph = (Math.atan2(u, x) - a0) % (2 * Math.PI);
      if (ph < 0) ph += 2 * Math.PI;
      let so = 1e9;
      for (let r = I.spB * ph; r <= I.spEnd + 1; r += I.spB * 2 * Math.PI) so = Math.min(so, Math.abs(dd - r));
      c = Math.max(c, ss(w, w - 10, so));
    }
    if (I.ponds) {
      for (const [px2, pu2] of I.ponds) c = Math.max(c, ss(I.P, I.P - 18, Math.hypot(x - px2, u - pu2)));
    }
    if (I.segs) {
      let m = 1e9;
      for (const [a1, b1, p1, q1] of I.segs) {
        const dx2 = p1 - a1, du2 = q1 - b1, L = dx2 * dx2 + du2 * du2 || 1;
        const k = Math.max(0, Math.min(1, ((x - a1) * dx2 + (u - b1) * du2) / L));
        m = Math.min(m, Math.hypot(x - a1 - k * dx2, u - b1 - k * du2));
      }
      c = Math.max(c, ss(w, w - 10, m));
    }
    if (I.waypoints && I.waypoints.length >= 2) {
      let m = 1e9;
      for (let i = 0; i < I.waypoints.length - 1; i++) {
        const [a1, b1] = I.waypoints[i], [p1, q1] = I.waypoints[i + 1];
        const dx2 = p1 - a1, du2 = q1 - b1, L = dx2 * dx2 + du2 * du2 || 1;
        const k = Math.max(0, Math.min(1, ((x - a1) * dx2 + (u - b1) * du2) / L));
        m = Math.min(m, Math.hypot(x - a1 - k * dx2, u - b1 - k * du2));
      }
      c = Math.max(c, ss(w, w - 10, m));
    }
    if (I.delta) {
      const tt = (u - I.pu) / (I.R * 1.2 - I.pu);
      if (tt >= 0 && tt <= 1) {
        const s = Math.sin(Math.PI * Math.min(1, tt * 1.25));
        for (const k of [-1, 0, 1]) c = Math.max(c, ss(w, w - 10, Math.abs(x - riv(I, u) - k * I.delta * s)));
      }
    }
    if (I.steps) c = Math.max(c, ss(56, 44, Math.abs(x)) * ss(I.bu + 30, I.bu + 44, u));   /* cove a little wider so the oars clear at its head (game pass, 14 Dec) */
    if (I.lag2) {
      const dd = Math.hypot(x, u);
      c = Math.max(c, ss(w * 1.6, w * 1.6 - 12, Math.abs(x)) * (u > 0 ? 1 : 0));
      const cl = ss(I.lag2, I.lag2 - 70, dd);
      h = Math.min(h, h * (1 - cl) - 13 * cl);
    }
    if (I.sq) c = Math.max(c, ss(I.sq, I.sq - 12, Math.max(Math.abs(x), Math.abs(u))));
    if (I.P > 0) c = Math.max(c, ss(I.P, I.P - 18, Math.hypot(x - I.px, u - I.pu)));

    // Pool sculpt stamps carve navigable water
    if (I.stamps && I.stamps.length) {
      for (let i = 0; i < I.stamps.length; i++) {
        const st = I.stamps[i];
        if (st.type !== 'pool') continue;
        const dd = Math.hypot(x - st.x, u - st.u);
        if (dd < st.r) c = Math.max(c, ss(st.r, Math.max(4, st.r - 16), dd));
      }
    }

    h = Math.min(h, h * (1 - c) + cfg.floor * c);

    // Stage 4: Box resting pedestal, pool rocks & hard foundation guardrails
    const db = Math.hypot(x - I.bx, u - I.bu);
    if (I.islet) rise(1.5, ss(I.islet + 6, I.islet - 4, db));
    for (const k of I.rocks) rise(k.h, ss(k.r, k.r * 0.4, Math.hypot(x - k.x, u - k.u)));
    if (I.boxRestMode === 'ledge' || I.enc === 'gorge' || I.enc === 'falls') rise(3, ss(16, 8, db));
    if (I.enc === 'cut') { const q = ss(24, 12, db); h = h * (1 - q) + 3 * q; }
    if (I.boxRestMode === 'beach' || I.enc === 'beach') rise(1.2, ss(18, 8, db));
    if (I.enc === 'ledge') { const q = ss(30, 18, db); h = h * (1 - q) + 1.5 * q; }
    if (I.boxRestMode === 'rock') rise(5.5, ss(15, 6, db));
    if (I.barTop || I.boxRestMode === 'bar') rise(4, ss(30, 14, db));
    if (I.mound) {   // steep shore (no wide hidden shelf), then a soft grassy dome
      const dm = Math.hypot(x - I.mound.x, u - I.mound.u);
      rise(-1, ss(I.mound.r, I.mound.r * 0.86, dm));
      rise(I.mound.h + 2 * (fbm(x * 0.02 + sd, u * 0.02) - 0.5), ss(I.mound.r * 0.9, 0, dm));
    }
    // Universal guarantee: box ALWAYS rests on solid ground above water
    if (db < 14) rise(1.4, ss(14, 7, db));

    // Universal outer sea-bed clamp: guarantees outer boundary drops to -60 (Foundation #1)
    const rimEdge = I.maxSpan ? I.maxSpan - 20 : rr + cfg.skirt;
    const radAll = Math.hypot(x, u);
    if (radAll > rimEdge - 60) {
      const t = ss(rimEdge - 60, rimEdge, radAll);
      h = h * (1 - t) + FOOT * t;
    }

    return h;
  }

  // Cave vault (Ady, 13 Dec: caves must look like real caves, not a flat lid). Every roof, cave or tunnel, is a rough
  // rock arch: an inner ceiling that springs from the passage walls and an outer skin that joins the hill on both banks.
  // Half-width of the vault at u: the passage, widening into a chamber round the pool.
  function vaultW(I, u) {
    let W = I.cfg.riverW * 0.5 - 2;
    if (I.P > 0) {
      const du = u - I.pu, r2 = (I.P + 8) * (I.P + 8) - du * du;
      if (r2 > 0) W = Math.max(W, Math.sqrt(r2) + Math.abs(I.px - riv(I, u)));
    }
    return W + 6 * fbm(u * 0.02 + I.seed * 2.3, 4.1);
  }
  // Ragged ends of the vault: the mouth (u0 side) and the far end (u1 side), varying across the width s in [-1, 1].
  function vaultEnds(I, s) {
    const o = I.roof, sd = I.seed * 5.1;
    return [o.u1 + 16 * fbm(s * 1.7 + sd, 2.2), o.u0 - 18 * fbm(s * 1.9 - sd, 7.3) - 6 * (1 - s * s)];
  }
  // Inner ceiling height at local (x, u): springs low at the walls, rises to a rough crown with hanging knuckles.
  function vaultIn(I, x, u) {
    const o = I.roof, sd = I.seed * 5.1, W = vaultW(I, u);
    const t = Math.min(1, Math.abs(x - riv(I, u)) / W);
    const ch = I.P > 0 ? ss(I.P + 50, I.P * 0.4, Math.hypot(x - I.px, u - I.pu)) : 0;
    const crown = o.y + 12 * ch + 7 * (fbm(x * 0.03 + sd, u * 0.03 - sd) - 0.5) * 2;
    const spring = Math.min(18, o.y * 0.45);
    const prof = Math.pow(Math.max(0, 1 - t * t), 0.55);
    const knuckle = 6 * (1 - Math.abs(2 * vn(x * 0.07 + sd, u * 0.05 - sd) - 1)) ** 3;
    return spring + (crown - spring - knuckle) * prof;
  }
  function hLoc(I, x, u) { const [dx, dz] = toWorldOffset(I, x, u); return hAt(I, dx, dz); }

  function roofY(I, x, u) { return vaultIn(I, x, u); }

  function ceilAt(I, dx, dz) {
    if (!I.roof) return Infinity;
    const [lx, u] = toLocal(I, dx, dz);
    const o = I.roof;
    if (u > o.u0 || u < o.u1) return Infinity;
    const W = vaultW(I, u), s = (lx - riv(I, u)) / W;
    if (Math.abs(s) > 1) return Infinity;
    const [ua, ub] = vaultEnds(I, s);
    if (u < ua || u > ub) return Infinity;
    if (o.hole && Math.hypot(lx - o.hole[0], u - o.hole[1]) < o.hole[2]) return Infinity;
    return vaultIn(I, lx, u);
  }

  // Vault mesh in island-local (x, y, u): inner ceiling, outer skin, and the faces that close them (mouth, far end, sides).
  // Both skins meet at the sky-hole's edge, so the rock thins to a lip there.
  function vaultMesh(I) {
    const o = I.roof, sd = I.seed * 5.1, nx = 18, nu = Math.max(4, Math.ceil((o.u0 - o.u1) / 6)), N = (nx + 1) * (nu + 1);
    const pos = new Array(N * 6), idx = [], keep = [];
    for (let j = 0; j <= nu; j++) for (let i = 0; i <= nx; i++) {
      const s = -1 + 2 * i / nx, [ua, ub] = vaultEnds(I, s), u = ua + (ub - ua) * j / nu, c = riv(I, u), W = vaultW(I, u);
      const xi = c + s * W, yi = vaultIn(I, xi, u);
      let xo = c + s * (W + 8);
      const bl = hLoc(I, c - W - 8, u), br = hLoc(I, c + W + 8, u), base = bl + (br - bl) * (s + 1) / 2 - 1;
      let yo = Math.max(base + 10 * Math.sqrt(Math.max(0, 1 - s * s)) + 6 * (fbm(xi * 0.05 - sd, u * 0.05 + sd) - 0.5) * 2, yi + 8);
      let hole = false;
      if (o.hole) {
        const r = Math.hypot(xi - o.hole[0], u - o.hole[1]), k = ss(o.hole[2], o.hole[2] + 36, r);
        yo = yi + (yo - yi) * k; xo = xi + (xo - xi) * k; hole = r < o.hole[2];
      }
      const v = j * (nx + 1) + i;
      pos[v * 3] = xi; pos[v * 3 + 1] = yi; pos[v * 3 + 2] = u;
      pos[(N + v) * 3] = xo; pos[(N + v) * 3 + 1] = yo; pos[(N + v) * 3 + 2] = u;
      keep[v] = !hole;
    }
    const quad = (a, b, c, d) => idx.push(a, c, b, b, c, d);
    for (let j = 0; j < nu; j++) for (let i = 0; i < nx; i++) {
      const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1;
      if (!keep[a] || !keep[b] || !keep[c] || !keep[d]) continue;
      quad(a, b, c, d); quad(N + b, N + a, N + d, N + c);
    }
    for (let i = 0; i < nx; i++) { const a = i, e = nu * (nx + 1) + i; quad(N + a, N + a + 1, a, a + 1); quad(e, e + 1, N + e, N + e + 1); }
    for (let j = 0; j < nu; j++) { const a = j * (nx + 1), b = a + nx; quad(a, a + nx + 1, N + a, N + a + nx + 1); quad(N + b, N + b + nx + 1, b, b + nx + 1); }
    return { pos, idx };
  }

  // Upstream water current vector [fx, fz] in world units/sec (0 outside waters or on land)
  function flowAt(I, dx, dz, t) {
    if (!I.upstream || !I.upstream.on || !I.upstream.strength) return [0, 0];
    const [x, u] = toLocal(I, dx, dz);
    const dist = Math.hypot(x, u);
    if (dist > I.R * 1.35) return [0, 0];
    const h = hAt(I, dx, dz);
    if (h > -(I.cfg.draft + 1)) return [0, 0];
    const str = I.upstream.strength;
    const type = I.upstream.type || 'current';
    let vx = 0, vu = 0;

    if (type === 'whirlpool') {
      const rx = x - I.px, ru = u - I.pu;
      const rr = Math.hypot(rx, ru);
      const mask = ss(I.R * 0.9, I.P * 0.35, rr) * ss(6, 26, rr);
      if (rr > 1) {
        vx = (-ru / rr) * str * mask;
        vu = (rx / rr) * str * mask;
      }
    } else {
      // Follow passage centreline: positive +u flows out toward sea (so sailing in pushes upstream!)
      const sign = type === 'tidal-in' ? -1 : 1;
      const du = 12;
      const tx = riv(I, u + du) - riv(I, u - du);
      const tu = 2 * du;
      const tl = Math.hypot(tx, tu) || 1;
      const off = Math.abs(x - riv(I, u));
      const inPassage = ss(I.cfg.riverW * 1.4, I.cfg.riverW * 0.35, off) * ss(I.R * 1.3, I.R * 0.9, dist);
      const inPool = I.P > 0 ? ss(I.P * 1.25, I.P * 0.4, Math.hypot(x - I.px, u - I.pu)) : 0;
      const m = Math.max(inPassage, inPool * 0.45);
      vx = (tx / tl) * sign * str * m;
      vu = (tu / tl) * sign * str * m;
      if (type === 'rapids') {
        const pulse = 0.75 + 0.45 * Math.sin((t || 0) * 2.4 + u * 0.05);
        vx = vx * pulse + Math.sin((t || 0) * 3.1 + u * 0.09) * str * 0.25 * m;
        vu *= pulse;
      }
    }
    return toWorldOffset(I, vx, vu);
  }

  // Build compacted indexed mesh buffers with computed normals (for main thread preview, LOD1 silhouettes, OR Web Worker!)
  function buildGeometryData(I, seg, minY) {
    const W = 2 * (I.maxSpan || (I.R * (1 + I.cfg.coast + 0.08) + I.cfg.skirt + 30));
    const n = seg + 1;
    const step = W / seg;
    const half = W * 0.5;
    const total = n * n;
    const heights = new Float32Array(total);
    const keep = new Uint8Array(total);
    const cutY = typeof minY === 'number' ? minY : FOOT + 0.5;

    for (let j = 0; j < n; j++) {
      const z = -half + j * step;
      const row = j * n;
      for (let i = 0; i < n; i++) {
        const x = -half + i * step;
        const h = hRaw(I, x, z);
        heights[row + i] = h;
        if (h > cutY) keep[row + i] = 1;
      }
    }

    // Collect triangles split into above-water (up, islM) and underwater (dn, islW)
    const up = [];
    const dn = [];
    const used = new Uint8Array(total);
    for (let j = 0; j < seg; j++) {
      const r0 = j * n, r1 = r0 + n;
      for (let i = 0; i < seg; i++) {
        const a = r0 + i, b = r1 + i, c = r1 + i + 1, d = r0 + i + 1;
        if (keep[a] || keep[b] || keep[d]) {
          const maxY = Math.max(heights[a], heights[b], heights[d]);
          (maxY < -2 ? dn : up).push(a, b, d);
          used[a] = used[b] = used[d] = 1;
        }
        if (keep[b] || keep[c] || keep[d]) {
          const maxY = Math.max(heights[b], heights[c], heights[d]);
          (maxY < -2 ? dn : up).push(b, c, d);
          used[b] = used[c] = used[d] = 1;
        }
      }
    }

    // Compact vertices: only emit vertices actually referenced by non-seabed triangles
    const remap = new Int32Array(total);
    remap.fill(-1);
    let vertCount = 0;
    for (let k = 0; k < total; k++) {
      if (used[k]) remap[k] = vertCount++;
    }

    const pos = new Float32Array(vertCount * 3);
    const nrm = new Float32Array(vertCount * 3);
    const twoStep = 2 * step;
    for (let j = 0; j < n; j++) {
      const z = -half + j * step;
      const row = j * n;
      for (let i = 0; i < n; i++) {
        const k = row + i;
        const v = remap[k];
        if (v < 0) continue;
        const x = -half + i * step;
        const v3 = v * 3;
        pos[v3] = x;
        pos[v3 + 1] = heights[k];
        pos[v3 + 2] = z;

        // Smooth grid finite-difference normal
        const hL = i > 0 ? heights[k - 1] : heights[k];
        const hR = i < seg ? heights[k + 1] : heights[k];
        const hU = j > 0 ? heights[k - n] : heights[k];
        const hD = j < seg ? heights[k + n] : heights[k];
        const nx = (hL - hR) / (i > 0 && i < seg ? twoStep : step);
        const nz = (hU - hD) / (j > 0 && j < seg ? twoStep : step);
        const ny = 1;
        const inv = 1 / Math.hypot(nx, ny, nz);
        nrm[v3] = nx * inv;
        nrm[v3 + 1] = ny * inv;
        nrm[v3 + 2] = nz * inv;
      }
    }

    const idxCount = up.length + dn.length;
    const idx = vertCount > 65535 ? new Uint32Array(idxCount) : new Uint16Array(idxCount);
    for (let k = 0; k < up.length; k++) idx[k] = remap[up[k]];
    const offDn = up.length;
    for (let k = 0; k < dn.length; k++) idx[offDn + k] = remap[dn[k]];

    return {
      pos, nrm, idx,
      upCount: up.length,
      dnCount: dn.length,
      vertCount,
      triCount: idxCount / 3,
      seg,
    };
  }

  // Static HITP sail-path verification (Ady's 3 foundations)
  function testSailPath(I, HITP, SESS) {
    const draft = SESS.draft || 10;
    // 1. Check sea-bed skirt around perimeter
    let maxEdgeH = -60;
    const edgeR = I.maxSpan - 4;
    for (let k = 0; k < 24; k++) {
      const a = (k / 24) * Math.PI * 2;
      const h = hAt(I, Math.cos(a) * edgeR, Math.sin(a) * edgeR);
      if (h > maxEdgeH) maxEdgeH = h;
    }
    const skirtOk = maxEdgeH <= -58.5;

    // 2. Check box pedestal elevation
    const [wbx, wbz] = toWorldOffset(I, I.bx, I.bu);
    const boxY = hAt(I, wbx, wbz);
    const boxOk = boxY >= 0.8;

    // 3. Step boat+oars HITP footprint along passage from mouth toward pool/box approach
    const pts = [];
    const pinches = [];
    let minClearDepth = -60;
    const steps = 40;
    const uStart = I.R * 1.25;
    const uEnd = Math.min(I.R * 0.9, I.pu + Math.max(24, (I.islet || 16) + 18));

    for (let k = 0; k <= steps; k++) {
      const t = k / steps;
      let lx, lu;
      if (I.waypoints && I.waypoints.length >= 2) {
        const segF = t * (I.waypoints.length - 1);
        const si = Math.min(I.waypoints.length - 2, Math.floor(segF));
        const st = segF - si;
        lx = I.waypoints[si][0] + (I.waypoints[si + 1][0] - I.waypoints[si][0]) * st;
        lu = I.waypoints[si][1] + (I.waypoints[si + 1][1] - I.waypoints[si][1]) * st;
      } else {
        lu = uStart + (uEnd - uStart) * t;
        lx = riv(I, lu);
      }
      const [dx, dz] = toWorldOffset(I, lx, lu);
      const h = I.mouthHeading;
      const fx = -Math.cos(h), fz = Math.sin(h);
      let worstH = -60;
      for (let p = 0; p < HITP.length; p++) {
        const [a, b] = HITP[p];
        const hh = hAt(I, dx + fx * a - fz * b, dz + fz * a + fx * b);
        if (hh > worstH) worstH = hh;
      }
      if (worstH > minClearDepth) minClearDepth = worstH;
      const blocked = worstH > -draft;
      pts.push({ x: I.cx + dx, z: I.cz + dz, h: worstH, blocked });
      if (blocked) pinches.push({ x: I.cx + dx, z: I.cz + dz, lx, lu, depth: worstH });
    }

    const passOk = pinches.length === 0;
    return {
      ok: skirtOk && boxOk && passOk,
      skirtOk,
      maxEdgeH: Math.round(maxEdgeH * 10) / 10,
      boxOk,
      boxY: Math.round(boxY * 10) / 10,
      passOk,
      minClearDepth: Math.round(minClearDepth * 10) / 10,
      pinches,
      pts,
      mouth: { x: I.mouthX, z: I.mouthZ, heading: I.mouthHeading },
    };
  }

  // Produce a lightweight plain-data snapshot of I that can be postMessage'd to the Web Worker
  function serializePlan(I) {
    return {
      R: I.R, seed: I.seed, form: I.form, enc: I.enc,
      rotCos: I.rotCos, rotSin: I.rotSin,
      straight: I.straight, through: I.through, noPass: I.noPass, crossWay: I.crossWay,
      sub: I.sub, smooth: I.smooth, lag: I.lag, lag2: I.lag2, sq: I.sq,
      spB: I.spB, spEnd: I.spEnd, lobe: I.lobe, lobeO: I.lobeO,
      ponds: I.ponds, segs: I.segs, delta: I.delta, rim: I.rim,
      cliffs: I.cliffs, terr: I.terr, steps: I.steps, roof: I.roof,
      barTop: I.barTop, mean: I.mean, fallsFeature: I.fallsFeature,
      pu: I.pu, px: I.px, P: I.P, bx: I.bx, bu: I.bu, mound: I.mound,
      islet: I.islet, boxRestMode: I.boxRestMode,
      rocks: I.rocks, stk: I.stk, stamps: I.stamps, waypoints: I.waypoints,
      maxSpan: I.maxSpan, cfg: I.cfg,
    };
  }

  root.TERRA = {
    PRESETS,
    PRESET_MAP,
    vh, vn, fbm, ss,
    riv, toLocal, toWorldOffset,
    plan, hAt, roofY, ceilAt, vaultMesh, flowAt,
    buildGeometryData,
    testSailPath,
    serializePlan,
  };
})(typeof self !== 'undefined' ? self : window);
