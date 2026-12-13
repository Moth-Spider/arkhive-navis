// Persistent cross-deploy, cross-browser store for Arkhive Navis Island Forming Lab.
// Uses private Vercel Blob storage (arkhive-navis-islands) with read-after-write consistency.
// No personal data is ever accepted or stored (see CLAUDE.md).

import { get, put } from '@vercel/blob';
import { metric } from '@vercel/functions';

const BLOB_PATH = 'islands/state.json';
const BACKUP_PATH = 'islands/backup-prev.json';
const MAX_BODY_BYTES = 512 * 1024; // 512 KB generous cap for specs + custom sessions

const EMPTY_STATE = () => ({
  version: 0,
  updatedAt: null,
  global: {},
  specs: {},
  customSessions: [],
  acknowledged: [],
});

const JSON_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store, no-cache, must-revalidate',
};

const ALLOWED_GLOBAL_KEYS = new Set([
  'toYan', 'gap', 'r0', 'rPer', 'tinyR', 'tinyGap', 'footGap',
  'plateau', 'cliff', 'coast', 'ridgeH', 'crag', 'stacks',
  'riverW', 'floor', 'skirt', 'camGap', 'draft', 'meander',
  'pool', 'gorgeH', 'box', 'openAt', 'itemScale', 'glow',
  'hide', 'cloud', 'streamMode', 'proxyMode', 'bedOff',
]);

const ALLOWED_SPEC_KEYS = new Set([
  'form', 'enc', 'label', 'notes', 'approved', 'status',
  // footprint & placement
  'radiusScale', 'shape', 'aspect', 'entryAngle', 'coast', 'seed', 'cx', 'cz',
  // relief & geology
  'plateau', 'cliff', 'dome', 'craterR', 'craterD', 'rimH', 'terraceSteps',
  'ridgeH', 'crag', 'gorgeH', 'submerge', 'stacks', 'smooth', 'cliffs', 'ledges',
  // passage & water features
  'passage', 'riverW', 'meander', 'floor', 'pool', 'waypoints',
  'falls', 'fallsPos', 'fallsCount', 'ribbon', 'ribbonH', 'ribbonW',
  'arches', 'archCount', 'arcRing', 'roof', 'roofU0', 'roofU1', 'roofY', 'roofHW', 'roofHoleR',
  // upstream & hidden / special mechanics
  'visibility', 'cloudDensity', 'cloudHeight', 'boxHidden', 'revealRadius',
  'upstreamOn', 'upstreamType', 'upstreamStrength',
  // box & items
  'boxScale', 'boxGlow', 'boxRest', 'bx', 'bu',
  // direct canvas sculpt stamps
  'stamps',
]);

const ALLOWED_STAMP_TYPES = new Set([
  'peak', 'crater', 'stack', 'pool', 'ledge', 'arch', 'falls', 'flatten', 'ridge',
]);

function finiteNum(v, min, max) {
  const n = Number(v);
  if (!Number.isFinite(n)) return undefined;
  return Math.max(min, Math.min(max, n));
}

function sanitizeStr(v, maxLen = 160) {
  if (typeof v !== 'string') return undefined;
  return v.trim().slice(0, maxLen);
}

function sanitizeGlobal(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out = {};
  for (const [k, v] of Object.entries(raw)) {
    if (!ALLOWED_GLOBAL_KEYS.has(k)) continue;
    if (typeof v === 'boolean') out[k] = v;
    else if (typeof v === 'number' && Number.isFinite(v)) out[k] = v;
    else if (typeof v === 'string' && v.length <= 40) out[k] = v;
  }
  return out;
}

function sanitizeStamps(raw) {
  if (!Array.isArray(raw)) return undefined;
  const out = [];
  for (const st of raw.slice(0, 64)) {
    if (!st || typeof st !== 'object') continue;
    if (!ALLOWED_STAMP_TYPES.has(st.type)) continue;
    const x = finiteNum(st.x, -1200, 1200);
    const u = finiteNum(st.u, -1200, 1200);
    const r = finiteNum(st.r, 6, 400);
    const h = finiteNum(st.h, -80, 260);
    if (x === undefined || u === undefined || r === undefined) continue;
    const item = {
      id: sanitizeStr(st.id, 32) || ('s_' + Math.random().toString(36).slice(2, 8)),
      type: st.type,
      x: Math.round(x * 10) / 10,
      u: Math.round(u * 10) / 10,
      r: Math.round(r * 10) / 10,
      h: h === undefined ? 30 : Math.round(h * 10) / 10,
    };
    const rot = finiteNum(st.rot, -Math.PI * 2, Math.PI * 2);
    if (rot !== undefined) item.rot = Math.round(rot * 1000) / 1000;
    out.push(item);
  }
  return out;
}

function sanitizeWaypoints(raw) {
  if (!Array.isArray(raw)) return undefined;
  const out = [];
  for (const pt of raw.slice(0, 16)) {
    if (!Array.isArray(pt) || pt.length < 2) continue;
    const x = finiteNum(pt[0], -1200, 1200);
    const u = finiteNum(pt[1], -1200, 1200);
    if (x !== undefined && u !== undefined) {
      out.push([Math.round(x * 10) / 10, Math.round(u * 10) / 10]);
    }
  }
  return out;
}

function sanitizeSpec(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const out = {};
  for (const [k, v] of Object.entries(raw)) {
    if (!ALLOWED_SPEC_KEYS.has(k) || v === undefined) continue;
    if (v === null) {
      out[k] = null;
      continue;
    }
    if (k === 'stamps') {
      const s = sanitizeStamps(v);
      if (s) out.stamps = s;
    } else if (k === 'waypoints') {
      const wp = sanitizeWaypoints(v);
      if (wp) out.waypoints = wp;
    } else if (typeof v === 'boolean') {
      out[k] = v;
    } else if (typeof v === 'number' && Number.isFinite(v)) {
      out[k] = Math.round(v * 1000) / 1000;
    } else if (typeof v === 'string') {
      out[k] = sanitizeStr(v, k === 'notes' ? 400 : 64);
    }
  }
  return out;
}

function sanitizeSession(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const n = finiteNum(raw.n, 0.1, 9999);
  if (n === undefined) return null;
  const date = sanitizeStr(raw.date, 32) || '';
  const theme = raw.theme ? sanitizeStr(raw.theme, 120) : null;
  const loc = sanitizeStr(raw.loc, 80) || '';
  const enc = raw.enc ? sanitizeStr(raw.enc, 32) : null;
  // Strictly strip any personal fields; only keep public catalogue metadata.
  const items = Array.isArray(raw.items)
    ? raw.items.slice(0, 60).map((it) => {
        if (!it || typeof it !== 'object') return null;
        const title = sanitizeStr(it.title, 180);
        if (!title) return null;
        return {
          title,
          media: sanitizeStr(it.media, 48) || 'Book',
          author: it.author ? sanitizeStr(it.author, 160) : null,
          status: sanitizeStr(it.status, 32) || 'In-Potentia',
          re: it.re ? sanitizeStr(it.re, 140) : null,
        };
      }).filter(Boolean)
    : [];
  return { n, date, theme, loc, enc, items };
}

function normalizeState(raw) {
  const base = EMPTY_STATE();
  if (!raw || typeof raw !== 'object') return base;
  base.version = Math.max(0, Math.floor(Number(raw.version) || 0));
  base.updatedAt = typeof raw.updatedAt === 'string' ? raw.updatedAt : null;
  base.global = sanitizeGlobal(raw.global);
  if (raw.specs && typeof raw.specs === 'object' && !Array.isArray(raw.specs)) {
    for (const [key, val] of Object.entries(raw.specs)) {
      const n = Number(key);
      if (!Number.isFinite(n) || n <= 0) continue;
      base.specs[String(n)] = sanitizeSpec(val);
    }
  }
  if (Array.isArray(raw.customSessions)) {
    const byN = new Map();
    for (const s of raw.customSessions.slice(0, 120)) {
      const clean = sanitizeSession(s);
      if (clean) byN.set(String(clean.n), clean);
    }
    base.customSessions = [...byN.values()].sort((a, b) => a.n - b.n);
  }
  if (Array.isArray(raw.acknowledged)) {
    const uniq = new Set();
    for (const v of raw.acknowledged) {
      const n = Number(v);
      if (Number.isFinite(n) && n > 0) uniq.add(n);
    }
    base.acknowledged = [...uniq].sort((a, b) => a - b);
  }
  return base;
}

async function readState() {
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return { state: EMPTY_STATE(), store: 'unconfigured' };
  }
  const res = await get(BLOB_PATH, { access: 'private', useCache: false });
  if (!res || res.statusCode !== 200 || !res.stream) {
    return { state: EMPTY_STATE(), store: 'blob', empty: true };
  }
  const text = await new Response(res.stream).text();
  if (!text) return { state: EMPTY_STATE(), store: 'blob', empty: true };
  return { state: normalizeState(JSON.parse(text)), store: 'blob', empty: false };
}

async function writeState(prevState, nextState) {
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    throw new Error('BLOB_READ_WRITE_TOKEN is not configured on this environment.');
  }
  if (prevState && prevState.version > 0) {
    try {
      await put(BACKUP_PATH, JSON.stringify(prevState), {
        access: 'private',
        addRandomSuffix: false,
        allowOverwrite: true,
        contentType: 'application/json',
      });
    } catch (backupErr) {
      console.error('island-specs backup write warning:', backupErr);
    }
  }
  const payload = JSON.stringify(nextState);
  await put(BLOB_PATH, payload, {
    access: 'private',
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: 'application/json',
  });
}

export async function OPTIONS() {
  return new Response(null, {
    status: 204,
    headers: {
      ...JSON_HEADERS,
      'Access-Control-Allow-Methods': 'GET, PUT, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
  });
}

export async function GET() {
  const startedAt = performance.now();
  try {
    const { state, store, empty } = await readState();
    metric('island_specs.read', 1, { outcome: empty ? 'empty' : 'success', store });
    return new Response(
      JSON.stringify({ ok: true, store, persistent: store === 'blob', ...state }),
      { status: 200, headers: JSON_HEADERS },
    );
  } catch (err) {
    console.error('GET /api/island-specs error:', err);
    metric('island_specs.read', 1, { outcome: 'error', store: 'blob' });
    return new Response(
      JSON.stringify({ ok: false, error: err?.message || 'Failed to read island specs' }),
      { status: 500, headers: JSON_HEADERS },
    );
  } finally {
    metric('island_specs.duration_ms', performance.now() - startedAt, { op: 'get' });
  }
}

async function handleWrite(request) {
  const startedAt = performance.now();
  let action = 'saveAll';
  try {
    const rawText = await request.text();
    if (rawText.length > MAX_BODY_BYTES) {
      metric('island_specs.save', 1, { outcome: 'too_large', action });
      return new Response(
        JSON.stringify({ ok: false, error: 'Payload exceeds 512 KB limit' }),
        { status: 413, headers: JSON_HEADERS },
      );
    }
    let body;
    try {
      body = JSON.parse(rawText || '{}');
    } catch {
      return new Response(
        JSON.stringify({ ok: false, error: 'Invalid JSON body' }),
        { status: 400, headers: JSON_HEADERS },
      );
    }
    action = typeof body.action === 'string' ? body.action : 'saveAll';

    const { state: current, store } = await readState();
    if (store !== 'blob') {
      metric('island_specs.save', 1, { outcome: 'unconfigured', action });
      return new Response(
        JSON.stringify({ ok: false, persistent: false, error: 'Vercel Blob store is not configured on this server.' }),
        { status: 503, headers: JSON_HEADERS },
      );
    }

    const next = normalizeState(current);
    const nowIso = new Date().toISOString();

    if (action === 'saveIsland') {
      const n = Number(body.sessionN);
      if (!Number.isFinite(n) || n <= 0) {
        return new Response(JSON.stringify({ ok: false, error: 'Invalid sessionN' }), { status: 400, headers: JSON_HEADERS });
      }
      const key = String(n);
      const spec = sanitizeSpec(body.spec);
      if (Object.keys(spec).length === 0) delete next.specs[key];
      else next.specs[key] = spec;
      if (body.global && typeof body.global === 'object') {
        next.global = Object.assign({}, next.global, sanitizeGlobal(body.global));
      }
      if (body.acknowledge !== false) {
        const ack = new Set(next.acknowledged);
        ack.add(n);
        next.acknowledged = [...ack].sort((a, b) => a - b);
      }
    } else if (action === 'resetIsland') {
      const n = Number(body.sessionN);
      if (!Number.isFinite(n) || n <= 0) {
        return new Response(JSON.stringify({ ok: false, error: 'Invalid sessionN' }), { status: 400, headers: JSON_HEADERS });
      }
      delete next.specs[String(n)];
    } else if (action === 'saveGlobal') {
      next.global = Object.assign({}, next.global, sanitizeGlobal(body.global));
    } else if (action === 'addSession') {
      const sess = sanitizeSession(body.session);
      if (!sess) {
        return new Response(JSON.stringify({ ok: false, error: 'Invalid session payload' }), { status: 400, headers: JSON_HEADERS });
      }
      const idx = next.customSessions.findIndex((s) => Number(s.n) === sess.n);
      if (idx >= 0) next.customSessions[idx] = sess;
      else next.customSessions.push(sess);
      next.customSessions.sort((a, b) => a.n - b.n);
      if (body.spec && typeof body.spec === 'object') {
        next.specs[String(sess.n)] = sanitizeSpec(body.spec);
      }
    } else if (action === 'removeCustomSession') {
      const n = Number(body.sessionN);
      next.customSessions = next.customSessions.filter((s) => Number(s.n) !== n);
      next.acknowledged = next.acknowledged.filter((x) => Number(x) !== n);
      if (body.removeSpec) delete next.specs[String(n)];
    } else if (action === 'acknowledge') {
      const n = Number(body.sessionN);
      if (Number.isFinite(n) && n > 0) {
        const ack = new Set(next.acknowledged);
        if (body.value === false) ack.delete(n);
        else ack.add(n);
        next.acknowledged = [...ack].sort((a, b) => a - b);
      }
    } else if (action === 'saveAll') {
      const incoming = normalizeState(body);
      next.global = Object.assign({}, next.global, incoming.global);
      next.specs = Object.assign({}, next.specs, incoming.specs);
      if (Array.isArray(body.customSessions)) {
        const byN = new Map(next.customSessions.map((s) => [String(s.n), s]));
        for (const s of incoming.customSessions) byN.set(String(s.n), s);
        next.customSessions = [...byN.values()].sort((a, b) => a.n - b.n);
      }
      if (Array.isArray(body.acknowledged)) {
        const ack = new Set([...next.acknowledged, ...incoming.acknowledged]);
        next.acknowledged = [...ack].sort((a, b) => a - b);
      }
    } else {
      return new Response(JSON.stringify({ ok: false, error: 'Unknown action: ' + action }), { status: 400, headers: JSON_HEADERS });
    }

    next.version = (current.version || 0) + 1;
    next.updatedAt = nowIso;

    await writeState(current, next);
    metric('island_specs.save', 1, { outcome: 'success', action });
    return new Response(
      JSON.stringify({ ok: true, store: 'blob', persistent: true, ...next }),
      { status: 200, headers: JSON_HEADERS },
    );
  } catch (err) {
    console.error('PUT /api/island-specs error:', err);
    metric('island_specs.save', 1, { outcome: 'error', action });
    return new Response(
      JSON.stringify({ ok: false, error: err?.message || 'Failed to save island specs' }),
      { status: 500, headers: JSON_HEADERS },
    );
  } finally {
    metric('island_specs.duration_ms', performance.now() - startedAt, { op: 'put' });
  }
}

export async function PUT(request) {
  return handleWrite(request);
}

export async function POST(request) {
  return handleWrite(request);
}
