// The creature maker's (ANIMA, maker.html) kept creatures: one small JSON file in the same private Vercel Blob store as island-specs.
// A creature is plain data (a spec: spine, limbs, parts, paint, character), so it is saved as it is, after a strict clean-up.
// No personal data is ever accepted or stored (see CLAUDE.md): no author, no account, no address; only the creature and the name it is kept under.
// Same shape as api/island-specs.js: GET reads everything, PUT/POST with an action changes it ('save' or 'remove'), the previous file is kept as a backup.
// It also keeps where creatures have been put down in the sea (roadmap A8, src/36): `placed`, changed with 'place' and 'unplace'.

import { get, put } from '@vercel/blob';
import { metric } from '@vercel/functions';

const BLOB_PATH = 'creatures/state.json';
const BACKUP_PATH = 'creatures/backup-prev.json';
const MAX_BODY_BYTES = 256 * 1024;
const MAX_CREATURES = 200;
const MAX_PLACED = 120;

const JSON_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store, no-cache, must-revalidate',
};

const EMPTY_STATE = () => ({ version: 0, updatedAt: null, creatures: {}, placed: [] });

// the top of a spec: only what ANIMA reads (src/32 to 34, data/creatures.js)
const SPEC_KEYS = new Set([
  'name', 'from', 'sketch', 'spine', 'root', 'blend', 'spineTag', 'spineTags', 'limbs', 'shapes',
  'colors', 'mask', 'h', 'look', 'character', 'parts', 'made',
]);
const KEY_RE = /^[A-Za-z][A-Za-z0-9_]{0,31}$/;

// everything below the top: plain numbers, short strings, true/false, small arrays and objects, not too deep
function clean(v, depth) {
  if (depth > 6) return undefined;
  if (typeof v === 'number') return Number.isFinite(v) ? Math.max(-1e5, Math.min(1e5, v)) : undefined;
  if (typeof v === 'boolean') return v;
  if (typeof v === 'string') return v.slice(0, 80);
  if (Array.isArray(v)) {
    const out = [];
    for (const x of v.slice(0, 400)) { const c = clean(x, depth + 1); if (c !== undefined) out.push(c); }
    return out;
  }
  if (v && typeof v === 'object') {
    const out = {};
    let n = 0;
    for (const [k, x] of Object.entries(v)) {
      if (!KEY_RE.test(k) || ++n > 64) continue;
      const c = clean(x, depth + 1);
      if (c !== undefined) out[k] = c;
    }
    return out;
  }
  return undefined;
}

export function sanitizeSpec(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const out = {};
  for (const [k, v] of Object.entries(raw)) {
    if (!SPEC_KEYS.has(k)) continue;
    const c = clean(v, 1);
    if (c !== undefined) out[k] = c;
  }
  // a body: either one of FAUNA's own (the chimera) or a spine of at least 3 points
  const own = typeof out.from === 'string' && /^[a-z]{1,20}$/.test(out.from);
  const spine = Array.isArray(out.spine) && out.spine.length >= 3 && out.spine.every((p) => p && typeof p.x === 'number' && typeof p.y === 'number');
  if (!own && !spine) return null;
  return out;
}

function sanitizeName(v) {
  if (typeof v !== 'string') return '';
  return v.replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 40);
}

const idOf = (name) => name.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'creature';

// one creature, or one herd, put down on a session island (src/36): which creature, which island, where on it (island-local x and u), and a few dials
const PLACE_MODES = new Set(['wander', 'stand', 'sleep', 'fly']);
const num = (v, lo, hi, d) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d);
export function sanitizePlaced(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const id = typeof raw.id === 'string' && /^[a-z0-9]{4,16}$/.test(raw.id) ? raw.id : '';
  const creature = typeof raw.creature === 'string' && /^[a-z0-9-]{1,40}$/.test(raw.creature) ? raw.creature : '';
  const island = String(raw.island == null ? '' : raw.island);
  if (!id || !creature || !/^[0-9]{1,4}(\.[0-9]{1,2})?$/.test(island)) return null;
  if (typeof raw.x !== 'number' || typeof raw.u !== 'number') return null;
  return {
    id, creature, island,
    x: Math.round(num(raw.x, -5000, 5000, 0) * 10) / 10, u: Math.round(num(raw.u, -5000, 5000, 0) * 10) / 10,
    count: Math.round(num(raw.count, 1, 12, 1)), size: num(raw.size, 0.2, 6, 1), spread: num(raw.spread, 5, 400, 40),
    mode: PLACE_MODES.has(raw.mode) ? raw.mode : 'wander',
  };
}

function normalizeState(raw) {
  const base = EMPTY_STATE();
  if (!raw || typeof raw !== 'object') return base;
  base.version = Number.isFinite(raw.version) ? raw.version : 0;
  base.updatedAt = typeof raw.updatedAt === 'string' ? raw.updatedAt : null;
  for (const [id, c] of Object.entries(raw.creatures || {})) {
    const spec = sanitizeSpec(c && c.spec), name = sanitizeName(c && c.name);
    if (spec && name) base.creatures[idOf(id)] = { id: idOf(id), name, spec, updatedAt: typeof c.updatedAt === 'string' ? c.updatedAt : null };
  }
  for (const q of Array.isArray(raw.placed) ? raw.placed.slice(0, MAX_PLACED) : []) {
    const c = sanitizePlaced(q);
    if (c && !base.placed.some((o) => o.id === c.id)) base.placed.push(c);
  }
  return base;
}

async function readState() {
  if (!process.env.BLOB_READ_WRITE_TOKEN) return { state: EMPTY_STATE(), store: 'unconfigured' };
  const res = await get(BLOB_PATH, { access: 'private', useCache: false });
  if (!res || res.statusCode !== 200 || !res.stream) return { state: EMPTY_STATE(), store: 'blob', empty: true };
  const text = await new Response(res.stream).text();
  if (!text) return { state: EMPTY_STATE(), store: 'blob', empty: true };
  return { state: normalizeState(JSON.parse(text)), store: 'blob', empty: false };
}

async function writeState(prev, next) {
  const opts = { access: 'private', addRandomSuffix: false, allowOverwrite: true, contentType: 'application/json' };
  if (prev && prev.version > 0) {
    try { await put(BACKUP_PATH, JSON.stringify(prev), opts); } catch (e) { console.error('creature-specs backup write warning:', e); }
  }
  await put(BLOB_PATH, JSON.stringify(next), opts);
}

// the change itself, shared with the dev server's offline file (scripts/dev-server.mjs), so both keep creatures the same way
export function applyAction(current, body, nowIso) {
  const next = normalizeState(current);
  const action = typeof body.action === 'string' ? body.action : '';
  if (action === 'save') {
    const c = body.creature || {};
    const name = sanitizeName(c.name), spec = sanitizeSpec(c.spec);
    if (!name) return { error: 'A kept creature needs a name.' };
    if (!spec) return { error: 'That creature has no body to keep (a spine of 3 points or more, or from one of FAUNA\'s own).' };
    const id = idOf(name);
    if (!next.creatures[id] && Object.keys(next.creatures).length >= MAX_CREATURES) return { error: 'The shelf is full (' + MAX_CREATURES + ' creatures).' };
    next.creatures[id] = { id, name, spec, updatedAt: nowIso };
  } else if (action === 'remove') {
    delete next.creatures[idOf(String(body.id || ''))];
  } else if (action === 'place') {
    const q = sanitizePlaced(body.placed);
    if (!q) return { error: 'That is not a place for a creature (it needs a creature, an island and a spot on it).' };
    const i = next.placed.findIndex((o) => o.id === q.id);
    if (i < 0 && next.placed.length >= MAX_PLACED) return { error: 'The sea is full (' + MAX_PLACED + ' places).' };
    if (i < 0) next.placed.push(q); else next.placed[i] = q;
  } else if (action === 'unplace') {
    next.placed = next.placed.filter((o) => o.id !== String(body.id || ''));
  } else {
    return { error: 'Unknown action: ' + action };
  }
  next.version = (current.version || 0) + 1;
  next.updatedAt = nowIso;
  return { next };
}

export async function OPTIONS() {
  return new Response(null, {
    status: 204,
    headers: { ...JSON_HEADERS, 'Access-Control-Allow-Methods': 'GET, PUT, POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type' },
  });
}

export async function GET() {
  try {
    const { state, store, empty } = await readState();
    metric('creature_specs.read', 1, { outcome: empty ? 'empty' : 'success', store });
    return new Response(JSON.stringify({ ok: true, store, persistent: store === 'blob', ...state }), { status: 200, headers: JSON_HEADERS });
  } catch (err) {
    console.error('GET /api/creature-specs error:', err);
    return new Response(JSON.stringify({ ok: false, error: err?.message || 'Failed to read creatures' }), { status: 500, headers: JSON_HEADERS });
  }
}

async function handleWrite(request) {
  try {
    const raw = await request.text();
    if (raw.length > MAX_BODY_BYTES) return new Response(JSON.stringify({ ok: false, error: 'Payload exceeds 256 KB' }), { status: 413, headers: JSON_HEADERS });
    let body;
    try { body = JSON.parse(raw || '{}'); } catch { return new Response(JSON.stringify({ ok: false, error: 'Invalid JSON body' }), { status: 400, headers: JSON_HEADERS }); }
    const { state: current, store } = await readState();
    if (store !== 'blob') {
      return new Response(JSON.stringify({ ok: false, persistent: false, error: 'Vercel Blob store is not configured on this server.' }), { status: 503, headers: JSON_HEADERS });
    }
    const { next, error } = applyAction(current, body, new Date().toISOString());
    if (error) return new Response(JSON.stringify({ ok: false, error }), { status: 400, headers: JSON_HEADERS });
    await writeState(current, next);
    metric('creature_specs.save', 1, { outcome: 'success', action: body.action });
    return new Response(JSON.stringify({ ok: true, store: 'blob', persistent: true, ...next }), { status: 200, headers: JSON_HEADERS });
  } catch (err) {
    console.error('PUT /api/creature-specs error:', err);
    return new Response(JSON.stringify({ ok: false, error: err?.message || 'Failed to save the creature' }), { status: 500, headers: JSON_HEADERS });
  }
}

export async function PUT(request) { return handleWrite(request); }
export async function POST(request) { return handleWrite(request); }
