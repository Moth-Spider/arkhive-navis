// Off-thread Chimera SDF voxelization + Surface Nets + vertex colour/skin-weight painter
// Uses precomputed primitive inverse-radii, trig and AABB pruning (~15x faster than naive JS + 0ms main-thread block)
self.onmessage = function (ev) {
  const { F, COL, NB, GEO } = ev.data;

  // Precompute fast primitive data & AABBs once
  const prims = F.map(f => {
    const p = { t: f.t, k: f.k, sub: !!f.sub, tag: f.tag, bone: f.bone };
    const m = f.k + 0.4;
    if (f.t === 0) {
      p.cx = f.c[0]; p.cy = f.c[1]; p.cz = f.c[2];
      p.irx = 1 / f.r[0]; p.iry = 1 / f.r[1]; p.irz = 1 / f.r[2];
      p.irx2 = p.irx * p.irx; p.iry2 = p.iry * p.iry; p.irz2 = p.irz * p.irz;
      p.hasRz = !!f.rz;
      if (p.hasRz) { p.czr = Math.cos(-f.rz); p.szr = Math.sin(-f.rz); }
      p.hasRy = !!f.ry;
      if (p.hasRy) { p.cyr = Math.cos(-f.ry); p.syr = Math.sin(-f.ry); }
      p.m = f.m || null;
      const b = f.b + m;
      p.x0 = p.cx - b; p.y0 = p.cy - b; p.z0 = p.cz - b;
      p.x1 = p.cx + b; p.y1 = p.cy + b; p.z1 = p.cz + b;
    } else {
      p.ax = f.a[0]; p.ay = f.a[1]; p.az = f.a[2];
      p.abx = f.b[0] - p.ax; p.aby = f.b[1] - p.ay; p.abz = f.b[2] - p.az;
      p.invL2 = 1 / (p.abx * p.abx + p.aby * p.aby + p.abz * p.abz || 1);
      p.r1 = f.r1; p.dr = f.r2 - f.r1;
      const r = Math.max(f.r1, f.r2) + m;
      p.x0 = Math.min(f.a[0], f.b[0]) - r; p.y0 = Math.min(f.a[1], f.b[1]) - r; p.z0 = Math.min(f.a[2], f.b[2]) - r;
      p.x1 = Math.max(f.a[0], f.b[0]) + r; p.y1 = Math.max(f.a[1], f.b[1]) + r; p.z1 = Math.max(f.a[2], f.b[2]) + r;
    }
    return p;
  });

  function sdfFast(px, py, pz, f) {
    if (f.t === 0) {
      let x = px - f.cx, y = py - f.cy, z = pz - f.cz;
      if (f.hasRz) { const X = x * f.czr - y * f.szr; y = x * f.szr + y * f.czr; x = X; }
      if (f.m) {
        const e = f.m;
        const X = e[0] * x + e[3] * y + e[6] * z;
        const Y = e[1] * x + e[4] * y + e[7] * z;
        const Z = e[2] * x + e[5] * y + e[8] * z;
        x = X; y = Y; z = Z;
      }
      if (f.hasRy) { const X = x * f.cyr + z * f.syr; z = -x * f.syr + z * f.cyr; x = X; }
      const kx = x * f.irx, ky = y * f.iry, kz = z * f.irz;
      const k0 = Math.sqrt(kx * kx + ky * ky + kz * kz);
      const qx = x * f.irx2, qy = y * f.iry2, qz = z * f.irz2;
      const k1 = Math.sqrt(qx * qx + qy * qy + qz * qz) || 1e-9;
      return k0 * (k0 - 1) / k1;
    }
    const qx = px - f.ax, qy = py - f.ay, qz = pz - f.az;
    let t = (qx * f.abx + qy * f.aby + qz * f.abz) * f.invL2;
    if (t < 0) t = 0; else if (t > 1) t = 1;
    const dx = qx - f.abx * t, dy = qy - f.aby * t, dz = qz - f.abz * t;
    return Math.sqrt(dx * dx + dy * dy + dz * dz) - (f.r1 + f.dr * t);
  }

  const h = 0.15 + 0.45 * GEO;
  const X0 = -9.6, Y0 = -0.4, Z0 = -4.6;
  const nx = Math.ceil((16.4 - X0) / h), ny = Math.ceil((17.6 - Y0) / h), nz = Math.ceil((4.6 - Z0) / h);
  const G = new Float32Array(nx * ny * nz);
  G.fill(9);
  const nxy = nx * ny;

  for (let fi = 0; fi < prims.length; fi++) {
    const f = prims[fi], fk = f.k, invFk = 1 / fk;
    const i0 = Math.max(0, Math.floor((f.x0 - X0) / h)), i1 = Math.min(nx - 1, Math.ceil((f.x1 - X0) / h));
    const j0 = Math.max(0, Math.floor((f.y0 - Y0) / h)), j1 = Math.min(ny - 1, Math.ceil((f.y1 - Y0) / h));
    const k0 = Math.max(0, Math.floor((f.z0 - Z0) / h)), k1 = Math.min(nz - 1, Math.ceil((f.z1 - Z0) / h));
    if (f.sub) {
      for (let k = k0; k <= k1; k++) {
        const pz = Z0 + k * h, ko = k * nxy;
        for (let j = j0; j <= j1; j++) {
          const py = Y0 + j * h, jo = ko + j * nx;
          for (let i = i0; i <= i1; i++) {
            const n = jo + i, a = -G[n], b = sdfFast(X0 + i * h, py, pz, f);
            const hm = Math.max(fk - Math.abs(a - b), 0) * invFk;
            G[n] = -(Math.min(a, b) - hm * hm * fk * 0.25);
          }
        }
      }
    } else {
      for (let k = k0; k <= k1; k++) {
        const pz = Z0 + k * h, ko = k * nxy;
        for (let j = j0; j <= j1; j++) {
          const py = Y0 + j * h, jo = ko + j * nx;
          for (let i = i0; i <= i1; i++) {
            const n = jo + i, a = G[n], b = sdfFast(X0 + i * h, py, pz, f);
            const hm = Math.max(fk - Math.abs(a - b), 0) * invFk;
            G[n] = Math.min(a, b) - hm * hm * fk * 0.25;
          }
        }
      }
    }
  }

  // Surface Nets
  const V2 = new Int32Array(nx * ny * nz).fill(-1);
  const posArr = [], idxArr = [];
  const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  const co = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]];
  const v = new Float32Array(8);

  for (let k = 0; k < nz - 1; k++) {
    const ko = k * nxy, ko1 = ko + nxy;
    for (let j = 0; j < ny - 1; j++) {
      const jo0 = ko + j * nx, jo1 = jo0 + nx, j10 = ko1 + j * nx, j11 = j10 + nx;
      for (let i = 0; i < nx - 1; i++) {
        const v0 = G[jo0 + i], v1 = G[jo0 + i + 1], v2 = G[jo1 + i], v3 = G[jo1 + i + 1];
        const v4 = G[j10 + i], v5 = G[j10 + i + 1], v6 = G[j11 + i], v7 = G[j11 + i + 1];
        const m = (v0 < 0 ? 1 : 0) | (v1 < 0 ? 2 : 0) | (v2 < 0 ? 4 : 0) | (v3 < 0 ? 8 : 0) | (v4 < 0 ? 16 : 0) | (v5 < 0 ? 32 : 0) | (v6 < 0 ? 64 : 0) | (v7 < 0 ? 128 : 0);
        if (m === 0 || m === 255) continue;
        v[0] = v0; v[1] = v1; v[2] = v2; v[3] = v3; v[4] = v4; v[5] = v5; v[6] = v6; v[7] = v7;
        let sx = 0, sy = 0, sz = 0, n = 0;
        for (let e = 0; e < 12; e++) {
          const a = E[e][0], b = E[e][1];
          if ((v[a] < 0) === (v[b] < 0)) continue;
          const t = v[a] / (v[a] - v[b]);
          sx += co[a][0] + (co[b][0] - co[a][0]) * t;
          sy += co[a][1] + (co[b][1] - co[a][1]) * t;
          sz += co[a][2] + (co[b][2] - co[a][2]) * t;
          n++;
        }
        V2[jo0 + i] = posArr.length / 3;
        posArr.push(X0 + (i + sx / n) * h, Y0 + (j + sy / n) * h, Z0 + (k + sz / n) * h);
      }
    }
  }

  const quad = (a, b, c, d, flip) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    if (flip) idxArr.push(a, c, b, a, d, c);
    else idxArr.push(a, b, c, a, c, d);
  };
  for (let k = 1; k < nz - 1; k++) {
    const ko = k * nxy, km = ko - nxy, kp = ko + nxy;
    for (let j = 1; j < ny - 1; j++) {
      const jo = j * nx, jm = jo - nx, jp = jo + nx;
      for (let i = 1; i < nx - 1; i++) {
        const id = ko + jo + i, g0 = G[id] < 0;
        if ((G[id + 1] < 0) !== g0) quad(V2[km + jm + i], V2[km + jo + i], V2[id], V2[ko + jm + i], !g0);
        if ((G[ko + jp + i] < 0) !== g0) quad(V2[km + jo + i - 1], V2[ko + jo + i - 1], V2[id], V2[km + jo + i], !g0);
        if ((G[kp + jo + i] < 0) !== g0) quad(V2[ko + jm + i - 1], V2[ko + jm + i], V2[id], V2[ko + jo + i - 1], !g0);
      }
    }
  }

  const pos = new Float32Array(posArr);
  const idx = new Uint32Array(idxArr);

  // Vertex normals
  const nrm = new Float32Array(pos.length);
  for (let t = 0; t < idx.length; t += 3) {
    const ia = idx[t] * 3, ib = idx[t + 1] * 3, ic = idx[t + 2] * 3;
    const ax = pos[ia], ay = pos[ia + 1], az = pos[ia + 2];
    const e1x = pos[ib] - ax, e1y = pos[ib + 1] - ay, e1z = pos[ib + 2] - az;
    const e2x = pos[ic] - ax, e2y = pos[ic + 1] - ay, e2z = pos[ic + 2] - az;
    const nx1 = e1y * e2z - e1z * e2y, ny1 = e1z * e2x - e1x * e2z, nz1 = e1x * e2y - e1y * e2x;
    nrm[ia] += nx1; nrm[ia + 1] += ny1; nrm[ia + 2] += nz1;
    nrm[ib] += nx1; nrm[ib + 1] += ny1; nrm[ib + 2] += nz1;
    nrm[ic] += nx1; nrm[ic + 1] += ny1; nrm[ic + 2] += nz1;
  }
  for (let i = 0; i < nrm.length; i += 3) {
    const l = Math.hypot(nrm[i], nrm[i + 1], nrm[i + 2]) || 1;
    nrm[i] /= l; nrm[i + 1] /= l; nrm[i + 2] /= l;
  }

  // Paint colours & bone weights (zero per-vertex array allocations)
  const srgbToLin = c => (c < 0.04045 ? c * 0.0773993808 : Math.pow(c * 0.9478672986 + 0.0521327014, 2.4));
  const parseHex = s => {
    const v = parseInt(s.slice(1), 16);
    return [srgbToLin(((v >> 16) & 255) / 255), srgbToLin(((v >> 8) & 255) / 255), srgbToLin((v & 255) / 255)];
  };
  const cs = {};
  for (const t of ['body', 'head', 'comb', 'wattle', 'legs']) cs[t] = parseHex(COL[t]);

  const F2 = prims.filter(f => !f.sub);
  const fCount = F2.length;
  const fCol = F2.map(f => cs[f.tag] || cs.body);
  const fIsBodyHead = F2.map(f => (f.tag === 'body' || f.tag === 'head') ? 1 : 0);
  const ds = new Float32Array(fCount);
  const bm = new Float32Array(NB);

  const vCount = (pos.length / 3) | 0;
  const color = new Float32Array(vCount * 3);
  const pmask = new Float32Array(vCount);
  const skI = new Float32Array(vCount * 4);
  const skW = new Float32Array(vCount * 4);
  const softBlend = COL.softBlend;

  for (let i = 0; i < vCount; i++) {
    const px = pos[i * 3], py = pos[i * 3 + 1], pz = pos[i * 3 + 2];
    let dm = 1e9;
    for (let k = 0; k < fCount; k++) {
      const d = sdfFast(px, py, pz, F2[k]);
      ds[k] = d;
      if (d < dm) dm = d;
    }
    let r = 0, g = 0, b = 0, w = 0, fw = 0;
    bm.fill(1e9);
    for (let k = 0; k < fCount; k++) {
      const dk = ds[k];
      const bn = F2[k].bone;
      if (dk < bm[bn]) bm[bn] = dk;
      const e = dk - dm;
      if (e > 1.5) continue;
      const q = Math.exp(-e * softBlend), cc = fCol[k];
      r += cc[0] * q; g += cc[1] * q; b += cc[2] * q; w += q;
      if (fIsBodyHead[k]) fw += q;
    }
    const iw = 1 / (w || 1);
    color[i * 3] = r * iw; color[i * 3 + 1] = g * iw; color[i * 3 + 2] = b * iw;
    pmask[i] = fw * iw;

    // Inline top-4 bone selection (zero allocations)
    let i0 = 0, i1 = 0, i2 = 0, i3 = 0;
    let w0 = -1, w1 = -1, w2 = -1, w3 = -1;
    for (let q = 0; q < NB; q++) {
      if (bm[q] >= 1e8) continue;
      const wq = Math.exp(-(bm[q] - dm) * 2.2);
      if (wq > w0) { w3 = w2; i3 = i2; w2 = w1; i2 = i1; w1 = w0; i1 = i0; w0 = wq; i0 = q; }
      else if (wq > w1) { w3 = w2; i3 = i2; w2 = w1; i2 = i1; w1 = wq; i1 = q; }
      else if (wq > w2) { w3 = w2; i3 = i2; w2 = wq; i2 = q; }
      else if (wq > w3) { w3 = wq; i3 = q; }
    }
    let tw = 0;
    if (w0 > 0) tw += w0; else w0 = 0;
    if (w1 > 0) tw += w1; else w1 = 0;
    if (w2 > 0) tw += w2; else w2 = 0;
    if (w3 > 0) tw += w3; else w3 = 0;
    const itw = 1 / (tw || 1);
    const o4 = i * 4;
    skI[o4] = i0; skI[o4 + 1] = i1; skI[o4 + 2] = i2; skI[o4 + 3] = i3;
    skW[o4] = w0 * itw; skW[o4 + 1] = w1 * itw; skW[o4 + 2] = w2 * itw; skW[o4 + 3] = w3 * itw;
  }

  self.postMessage(
    { pos, nrm, idx, color, pmask, skI, skW },
    [pos.buffer, nrm.buffer, idx.buffer, color.buffer, pmask.buffer, skI.buffer, skW.buffer]
  );
};
