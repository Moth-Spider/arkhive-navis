// Local dev server for arkhive-navis:
// Serves static files + mounts /api/island-specs (and /api/creature-specs, the creature maker's) against Vercel Blob (using .env.local)
// or a git-ignored .local-island-specs.json fallback when offline.

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = Number(process.env.PORT || 8000);
const LOCAL_FALLBACK = path.join(ROOT, '.local-island-specs.json');

// Load .env.local so local dev talks directly to the connected Vercel Blob store.
function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq <= 0) continue;
    const key = trimmed.slice(0, eq).trim();
    let val = trimmed.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) process.env[key] = val;
  }
}
loadEnvFile(path.join(ROOT, '.env.local'));

const apiMod = await import('../api/island-specs.js');
const creatureMod = await import('../api/creature-specs.js');
const CREATURE_FALLBACK = path.join(ROOT, '.local-creature-specs.json');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.glb': 'model/gltf-binary',
  '.gltf': 'model/gltf+json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

function readLocalFallback() {
  try {
    if (fs.existsSync(LOCAL_FALLBACK)) return JSON.parse(fs.readFileSync(LOCAL_FALLBACK, 'utf8'));
  } catch (_) {}
  return { version: 0, updatedAt: null, global: {}, specs: {}, customSessions: [], acknowledged: [] };
}

function writeLocalFallback(data) {
  fs.writeFileSync(LOCAL_FALLBACK, JSON.stringify(data, null, 2));
}

async function handleApi(req, res) {
  const chunks = [];
  for await (const ch of req) chunks.push(ch);
  const bodyBuf = Buffer.concat(chunks);

  // If Vercel Blob token is configured, run the exact production Vercel Function handler.
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const url = `http://localhost:${PORT}${req.url}`;
    const webReq = new Request(url, {
      method: req.method,
      headers: req.headers,
      body: req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS' ? undefined : bodyBuf,
    });
    const handler = apiMod[req.method] || apiMod.GET;
    const webRes = await handler(webReq);
    res.writeHead(webRes.status, Object.fromEntries(webRes.headers.entries()));
    const ab = await webRes.arrayBuffer();
    res.end(Buffer.from(ab));
    return;
  }

  // Offline local JSON fallback when running without .env.local
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'GET') {
    res.end(JSON.stringify({ ok: true, store: 'local-file', persistent: false, ...readLocalFallback() }));
    return;
  }
  if (req.method === 'PUT' || req.method === 'POST') {
    const body = JSON.parse(bodyBuf.toString('utf8') || '{}');
    const cur = readLocalFallback();
    const action = body.action || 'saveAll';
    if (action === 'saveIsland' && body.sessionN) {
      cur.specs[String(body.sessionN)] = body.spec || {};
      if (body.global) Object.assign(cur.global, body.global);
      if (body.acknowledge !== false && !cur.acknowledged.includes(Number(body.sessionN))) {
        cur.acknowledged.push(Number(body.sessionN));
      }
    } else if (action === 'resetIsland' && body.sessionN) {
      delete cur.specs[String(body.sessionN)];
    } else if (action === 'saveGlobal' && body.global) {
      Object.assign(cur.global, body.global);
    } else if (action === 'addSession' && body.session) {
      const idx = cur.customSessions.findIndex((s) => Number(s.n) === Number(body.session.n));
      if (idx >= 0) cur.customSessions[idx] = body.session;
      else cur.customSessions.push(body.session);
      if (body.spec) cur.specs[String(body.session.n)] = body.spec;
    } else if (action === 'removeCustomSession') {
      cur.customSessions = cur.customSessions.filter((s) => Number(s.n) !== Number(body.sessionN));
      cur.acknowledged = (cur.acknowledged || []).filter((x) => Number(x) !== Number(body.sessionN));
      if (body.removeSpec) delete cur.specs[String(body.sessionN)];
    } else if (action === 'acknowledge') {
      const n = Number(body.sessionN);
      cur.acknowledged = body.value === false
        ? cur.acknowledged.filter((x) => x !== n)
        : [...new Set([...cur.acknowledged, n])];
    } else {
      Object.assign(cur.global, body.global || {});
      Object.assign(cur.specs, body.specs || {});
      if (Array.isArray(body.customSessions)) cur.customSessions = body.customSessions;
      if (Array.isArray(body.acknowledged)) cur.acknowledged = body.acknowledged;
    }
    cur.version = (cur.version || 0) + 1;
    cur.updatedAt = new Date().toISOString();
    writeLocalFallback(cur);
    res.end(JSON.stringify({ ok: true, store: 'local-file', persistent: false, ...cur }));
    return;
  }
  res.writeHead(405);
  res.end(JSON.stringify({ ok: false, error: 'Method not allowed' }));
}

// the creature maker's kept creatures (maker.html): the real handler with a Blob token, else a git-ignored local file, changed the same way
async function handleCreatures(req, res) {
  const chunks = [];
  for await (const ch of req) chunks.push(ch);
  const bodyBuf = Buffer.concat(chunks);
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const webReq = new Request(`http://localhost:${PORT}${req.url}`, {
      method: req.method,
      headers: req.headers,
      body: req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS' ? undefined : bodyBuf,
    });
    const webRes = await (creatureMod[req.method] || creatureMod.GET)(webReq);
    res.writeHead(webRes.status, Object.fromEntries(webRes.headers.entries()));
    res.end(Buffer.from(await webRes.arrayBuffer()));
    return;
  }
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  let cur = { version: 0, updatedAt: null, creatures: {} };
  try { if (fs.existsSync(CREATURE_FALLBACK)) cur = JSON.parse(fs.readFileSync(CREATURE_FALLBACK, 'utf8')); } catch (_) {}
  if (req.method === 'GET') { res.end(JSON.stringify({ ok: true, store: 'local-file', persistent: false, ...cur })); return; }
  if (req.method === 'PUT' || req.method === 'POST') {
    let body = {};
    try { body = JSON.parse(bodyBuf.toString('utf8') || '{}'); } catch (_) {}
    const { next, error } = creatureMod.applyAction(cur, body, new Date().toISOString());
    if (error) { res.writeHead(400); res.end(JSON.stringify({ ok: false, error })); return; }
    fs.writeFileSync(CREATURE_FALLBACK, JSON.stringify(next, null, 2));
    res.end(JSON.stringify({ ok: true, store: 'local-file', persistent: false, ...next }));
    return;
  }
  res.writeHead(405);
  res.end(JSON.stringify({ ok: false, error: 'Method not allowed' }));
}

const server = http.createServer(async (req, res) => {
  try {
    const pathname = decodeURIComponent((req.url || '/').split('?')[0]);
    if (pathname === '/api/island-specs') {
      await handleApi(req, res);
      return;
    }
    if (pathname === '/api/creature-specs') {
      await handleCreatures(req, res);
      return;
    }
    let rel = pathname === '/' ? '/index.html' : pathname;
    const full = path.resolve(ROOT, '.' + rel);
    if (!full.startsWith(ROOT) || !fs.existsSync(full) || fs.statSync(full).isDirectory()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not found');
      return;
    }
    const ext = path.extname(full).toLowerCase();
    res.writeHead(200, {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Cache-Control': 'no-cache',
    });
    fs.createReadStream(full).pipe(res);
  } catch (err) {
    console.error('dev-server error:', err);
    res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Server error');
  }
});

server.listen(PORT, () => {
  const mode = process.env.BLOB_READ_WRITE_TOKEN ? 'Vercel Blob (persistent cloud)' : 'local file fallback';
  console.log(`arkhive-navis dev server listening on http://localhost:${PORT} [${mode}]`);
});
