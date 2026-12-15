// 28 · Kinship (Ady, 13 Dec 2026): islands are laid out by kinship, never as a date line. Two sessions are kin when what was brought
// to one answers what was brought to the other. The strength of a bond, strongest first (agreed with Ady, 13 Dec):
//   1. "responding to": an item brought in answer to an item from the other session (the sheet's own column),
//   2. a shared author or maker,
//   3. shared kinds of media (weakest; books are everywhere, so they count for little).
// Pure maths on SESS.data, loaded before 11, which calls KIN.layout when it places the islands. Also read by the currents.
// The Island Lab's saved positions (spec cx/cz) still win over this layout.
const KIN = (() => {
  const K = { on: true, wRespond: 3, wAuthor: 2, wMedia: 0.25, rounds: 600 };

  const norm = (t) => String(t || '').toLowerCase().replace(/\(.*?\)/g, ' ').replace(/^\s*the\s+/, '').replace(/[^a-z0-9]+/g, '');
  const mediaOf = (m) => { const t = String(m || '').toLowerCase(); return /book|chapter|essay|pdf|magazine|review|poem|play|script/.test(t) ? 'text' : /film|documentary|watched|video|tv|series|cartoon|anime/.test(t) ? 'screen' : /album|song|cd|vinyl|soundtrack|radio|podcast/.test(t) ? 'sound' : /game|toy|tarot/.test(t) ? 'play' : t ? 'thing' : ''; };

  // bonds between sessions: { a, b, w, why: [...] }, a < b by session number
  // an item is [title, media, author, status, responding to] in data/sessions.js, or { title, media, author, status, re } in SESS.data
  const F = (it, i) => Array.isArray(it) ? it[i] : it ? it[['title', 'media', 'author', 'status', 're'][i]] : null;
  K.bonds = (data) => {
    const titleAt = new Map();   // normalised title -> set of session numbers
    data.forEach(s => s.items.forEach(it => { const k = norm(F(it, 0)); if (!k) return; if (!titleAt.has(k)) titleAt.set(k, new Set()); titleAt.get(k).add(s.n); }));
    const find = (ref) => { const out = new Set(); String(ref || '').split('/').forEach(part => { const k = norm(part); if (k.length < 3) return;
      titleAt.forEach((set, t) => { if (t === k || (k.length > 6 && (t.startsWith(k) || k.startsWith(t)))) set.forEach(n => out.add(n)); }); }); return out; };
    const M = new Map(), key = (a, b) => a < b ? a + '|' + b : b + '|' + a;
    const add = (a, b, w, why) => { if (a === b) return; const k = key(a, b); if (!M.has(k)) M.set(k, { a: Math.min(a, b), b: Math.max(a, b), w: 0, why: [] }); const e = M.get(k); e.w += w; if (e.why.length < 6) e.why.push(why); };
    data.forEach(s => s.items.forEach(it => { if (F(it, 4)) find(F(it, 4)).forEach(n => add(s.n, n, K.wRespond, 'responds')); }));
    const au = new Map();
    data.forEach(s => s.items.forEach(it => { const a = norm(F(it, 2)); if (!a) return; if (!au.has(a)) au.set(a, new Set()); au.get(a).add(s.n); }));
    au.forEach(set => { const l = [...set]; for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) add(l[i], l[j], K.wAuthor, 'author'); });
    const kinds = new Map(data.map(s => [s.n, new Set(s.items.map(it => mediaOf(F(it, 1))).filter(Boolean))]));
    for (let i = 0; i < data.length; i++) for (let j = i + 1; j < data.length; j++) {
      const A = kinds.get(data[i].n), B = kinds.get(data[j].n); let sh = 0; A.forEach(k => { if (B.has(k) && k !== 'text') sh++; });
      if (sh) add(data[i].n, data[j].n, K.wMedia * sh, 'media');
    }
    return [...M.values()];
  };

  // the sessions one item is bound to: those holding what it responds to, and those sharing its author (used by the currents, 30)
  K.linksOf = (data, n, j) => {
    const s = data.find(x => String(x.n) === String(n)), it = s && s.items[j]; const out = new Set(); if (!it) return out;
    const refs = String(F(it, 4) || '').split('/').map(norm).filter(k => k.length >= 3), au = norm(F(it, 2));
    data.forEach(o => { if (o === s) return; o.items.forEach(x => { const t = norm(F(x, 0));
      if (refs.some(k => t === k || (k.length > 6 && (t.startsWith(k) || k.startsWith(t))))) out.add(o.n);
      if (au && norm(F(x, 2)) === au) out.add(o.n);
      // and the other way: an item there answering this one
      const back = String(F(x, 4) || '').split('/').map(norm), me = norm(F(it, 0));
      if (me.length >= 3 && back.some(k => k === me || (k.length > 6 && (me.startsWith(k) || k.startsWith(me))))) out.add(o.n); }); });
    return out;
  };

  // Move the islands (already spread on a spiral) so kin sit near each other and strangers drift apart, without ever letting two
  // islands' underwater feet come closer than apart(A, B, gap). Deterministic: the same sessions always give the same sea.
  K.layout = (list, apart, gap, data) => {
    if (!K.on || list.length < 3) return;
    const byN = new Map(list.map(I => [I.s.n, I]));
    const bonds = K.bonds(data || list.map(I => I.s)).filter(e => byN.has(e.a) && byN.has(e.b));
    const wMax = Math.max(1, ...bonds.map(e => e.w));
    const near = new Map(); bonds.forEach(e => { if (e.w >= K.wAuthor) { near.set(e.a + '|' + e.b, 1); near.set(e.b + '|' + e.a, 1); } });
    // kin (a reply or a shared author) may sit closer; everyone else keeps the full open sea between them
    const minSea = (A, B) => apart(A, B, near.has(A.s.n + '|' + B.s.n) ? gap * 0.35 : gap);
    const cx0 = list.reduce((t, I) => t + I.cx, 0) / list.length, cz0 = list.reduce((t, I) => t + I.cz, 0) / list.length;
    const spread = Math.max(...list.map(I => Math.hypot(I.cx - cx0, I.cz - cz0)));
    for (let r = 0; r < K.rounds; r++) {
      const step = 0.12 * (1 - r / K.rounds) + 0.02;
      // kin pull together, towards just more than the closest they may sit (more so the stronger the bond)
      bonds.forEach(e => {
        const A = byN.get(e.a), B = byN.get(e.b), dx = B.cx - A.cx, dz = B.cz - A.cz, d = Math.hypot(dx, dz) || 1;
        const want = Math.max(minSea(A, B), apart(A, B, gap * (0.35 + 0.65 * (1 - e.w / wMax)))), f = (d - want) / d * step * 0.5 * Math.min(1, e.w / wMax + 0.15);
        if (d > want) { A.cx += dx * f; A.cz += dz * f; B.cx -= dx * f; B.cz -= dz * f; }
      });
      // everyone keeps the sea between them; strangers a little more
      for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
        const A = list[i], B = list[j], dx = B.cx - A.cx, dz = B.cz - A.cz, d = Math.hypot(dx, dz) || 1;
        const min = minSea(A, B);
        if (d < min) { const f = (min - d) / d * 0.5; A.cx -= dx * f; A.cz -= dz * f; B.cx += dx * f; B.cz += dz * f; }
      }
      // the archipelago keeps about its size: a soft pull back inside the old spread
      list.forEach(I => { const dx = I.cx - cx0, dz = I.cz - cz0, d = Math.hypot(dx, dz); if (d > spread) { const f = (d - spread) / d * 0.2; I.cx -= dx * f; I.cz -= dz * f; } });
    }
    // last pass: hard guarantee that no two feet touch
    for (let r = 0; r < 200; r++) {
      let ok = true;
      for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
        const A = list[i], B = list[j], dx = B.cx - A.cx, dz = B.cz - A.cz, d = Math.hypot(dx, dz) || 1, min = minSea(A, B) + 1;
        if (d < min) { ok = false; const f = (min - d) / d * 0.5; A.cx -= dx * f; A.cz -= dz * f; B.cx += dx * f; B.cz += dz * f; }
      }
      if (ok) break;
    }
    K.last = bonds;
  };
  return K;
})();
