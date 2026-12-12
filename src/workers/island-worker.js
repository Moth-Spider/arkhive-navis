// Off-thread builder for Yanartas island terrain, cave mouth, cave roof and cave floor (indexed, chunked for frustum culling)
self.onmessage = function (ev) {
  const { gen, ISL, CAVE, INL } = ev.data;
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
  const sm01 = x => { x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); };
  const coastR = th => {
    const c = Math.cos(th), s = Math.sin(th);
    return ISL.R * (1 + 0.22 * (vn(c * 1.7 + 5, s * 1.7 + 5) - 0.5) + 0.1 * (vn(c * 4.3 + 9, s * 4.3 + 9) - 0.5) + 0.05 * (vn(c * 11 + 3, s * 11 + 3) - 0.5) + 0.02 * (vn(c * 24 + 1, s * 24 + 7) - 0.5));
  };
  const cr0 = coastR(-Math.PI / 2), zCoast = -cr0, zMouth = zCoast + CAVE.mouthLen, zT = zMouth + CAVE.tunL, zC = zT + CAVE.chR * 0.9, zW = zC + 14;
  const cxz = z => 55 * (fbm(z * 0.0035 + 9, 3.3) - 0.45) * 2 * sm01((z - zCoast) / 200) * (1 - sm01((z - (zT - 250)) / 230));
  const hwE = (xx, z) => CAVE.w0 + (CAVE.w1 - CAVE.w0) * sm01((z - zCoast) / (zT - zCoast)) + 11 * (fbm(z * 0.015 + 31, 7.3) - 0.45) * 2 + 9 * (fbm(xx * 0.05 + z * 0.03 + 5, z * 0.06 + xx * 0.02 + 9) - 0.45) * 2;
  const chanTun = (x, z) => {
    if (z < zCoast - 80 || z > zT + 60) return 0;
    const xx = x - cxz(z), hw = hwE(xx, z);
    return sm01((hw - Math.abs(xx)) / 3.5) * sm01((z - (zCoast - 80)) / 60);
  };
  const chRad = th => {
    const c = Math.cos(th), s = Math.sin(th);
    return CAVE.chR * (1 + 0.2 * (vn(c * 1.6 + 11, s * 1.6 + 4) - 0.5) + 0.07 * (vn(c * 5 + 2, s * 5 + 8) - 0.5));
  };
  const chanCh = (x, z) => {
    const d = Math.hypot(x, z - zC);
    if (d > CAVE.chR * 1.4) return 0;
    return sm01((chRad(Math.atan2(z - zC, x)) - d) / 4);
  };
  const chanAll = (x, z) => Math.max(chanTun(x, z), chanCh(x, z));
  const shoreZ = x => zW + 22 * (fbm(x * 0.03 + 4, 3.3) - 0.45) * 2;
  const platH = (x, z, b) => {
    const t = z - shoreZ(x);
    const mound = 20 * sm01((70 - Math.abs(x)) / 45) * sm01((z - zW) / 25) * (1 - sm01((z - (zW + 85)) / 35));
    const g = 9 + mound + (fbm(x * 0.06 + 8, z * 0.06 + 2) - 0.45) * 14;
    return b + (g - b) * sm01((t + 30) / 50);
  };
  const chanFloor = (x, z) => {
    const z0 = zCoast - 100, u = Math.max(0, Math.min(1, (z - z0) / (zW - z0))), Lc = -42 + 38 * u;
    let n = 1;
    if (z < zT + 60) { const xx = x - cxz(z); n = Math.min(1, Math.abs(xx) / hwE(xx, z)); }
    const dc = Math.hypot(x, z - zC);
    if (dc < CAVE.chR * 1.4) n = Math.min(n, Math.min(1, dc / chRad(Math.atan2(z - zC, x))));
    const E = Math.max(0, Math.min(34, -5 - Lc));
    return Lc + E * (1 - Math.sqrt(Math.max(0, 1 - n * n))) + (fbm(x * 0.04 + 11, z * 0.04 + 3) - 0.45) * 9 * (0.4 + 0.6 * (1 - u));
  };
  const floorH = (x, z) => { const c = chanFloor(x, z); return Math.max(c, platH(x, z, c)); };
  const cs = Math.cos(0.35), sn = Math.sin(0.35);
  const islandH = (x, z) => {
    const r = Math.hypot(x, z), th = Math.atan2(z, x), t = coastR(th) - r, fr = Math.max(0, -Math.sin(th));
    const gm = z < zMouth ? chanTun(x, z) : 0, cf = gm > 0 ? chanFloor(x, z) : 0;
    if (t < 0) {
      const k = 1 - Math.exp(t / 190);
      let h = -125 * k + (fbm(x * 0.03 + 60, z * 0.03 + 60) - 0.45) * 40 * k * Math.exp(t / 220);
      if (gm > 0 && h > cf) h += (cf - h) * gm;
      return h;
    }
    let h = ISL.cliff * (0.35 + 0.65 * sm01(fr * 1.4)) * (1 - 0.6 * sm01(t / 700)) * (1 - Math.exp(-t / 18)) + (fbm(x * 0.014 + 40, z * 0.014 + 40) - 0.45) * 30 * Math.min(1, t / 40);
    h += (fbm(x * 0.05 + 2, z * 0.05 + 2) - 0.45) * 38 * sm01(t / 24) * (1 - sm01((t - 200) / 300));
    h += (fbm(x * 0.15 + 9, z * 0.15 + 3) - 0.45) * 3 * sm01(t / 20);
    h += 40 * sm01(t / 1000);
    const ex = (x * cs - z * sn) / 1.15, ez = (x * sn + z * cs) / 0.88, re = Math.hypot(ex, ez), ra = Math.atan2(ez, ex);
    const rimR = ISL.craterR * (1 + 0.1 * (vn(Math.cos(ra) * 2 + 7, Math.sin(ra) * 2 + 3) - 0.5) + 0.04 * (vn(Math.cos(ra) * 6 + 1, Math.sin(ra) * 6 + 9) - 0.5));
    h += ISL.coneH * Math.pow(Math.max(0, 1 - Math.max(re, rimR) / ISL.coneR), 1.5);
    h += 26 * Math.sin(ra - 0.6) * Math.exp(-Math.pow((re - rimR) / (rimR * 0.5), 2));
    h += 16 * Math.exp(-Math.pow((re - rimR) / 22, 2)) * (0.6 + fbm(ra * 3 + 4, 2.2));
    h += 16 * (fbm(th * 7 + 2, r * 0.003 + 5) - 0.45) * 2 * sm01((re - rimR) / 150) * sm01((ISL.coneR - r) / 250);
    if (re < rimR) { const w = sm01((rimR - re) / (rimR * 0.2)); h -= ISL.craterD * w; h += (fbm(x * 0.03 + 5, z * 0.03 + 1) - 0.45) * 10 * w; }
    if (gm > 0) h += (cf - h) * gm;
    return h;
  };
  const ceilY = (x, z) => {
    const mT = chanTun(x, z), mC = chanCh(x, z), m = Math.max(mT, mC);
    if (m <= 0) return INL;
    let C = -1e9;
    if (mT > 0) {
      const xx = x - cxz(z), hw = hwE(xx, z), n = Math.min(1, Math.abs(xx) / hw), s = sm01((z - zMouth) / (zT - zMouth)), mw = 1 - sm01((z - zMouth) / 160);
      C = CAVE.wallY + (CAVE.Ht * (1 - 0.25 * s) + 9 * (fbm(x * 0.02 + 3, z * 0.02 + 8) - 0.45) * 2) * Math.sqrt(1 - n * n) + (8 + 16 * mw) * (fbm(x * 0.045 + 1, z * 0.045 + 9) - 0.45) * 2;
    }
    if (mC > 0) {
      const d = Math.hypot(x, z - zC), rho = Math.min(1, d / chRad(Math.atan2(z - zC, x)));
      C = Math.max(C, CAVE.wallY + CAVE.Hd * Math.sqrt(1 - rho * rho) + 8 * (fbm(x * 0.04 + 13, z * 0.04 + 2) - 0.45) * 2);
    }
    C = Math.min(C, islandH(x, z) - 14);
    return INL + (C - INL) * m;
  };

  function computeNormals(pos, idx) {
    const nrm = new Float32Array(pos.length);
    for (let t = 0; t < idx.length; t += 3) {
      const ia = idx[t] * 3, ib = idx[t + 1] * 3, ic = idx[t + 2] * 3;
      const ax = pos[ia], ay = pos[ia + 1], az = pos[ia + 2];
      const e1x = pos[ib] - ax, e1y = pos[ib + 1] - ay, e1z = pos[ib + 2] - az;
      const e2x = pos[ic] - ax, e2y = pos[ic + 1] - ay, e2z = pos[ic + 2] - az;
      const nx = e1y * e2z - e1z * e2y, ny = e1z * e2x - e1x * e2z, nz = e1x * e2y - e1y * e2x;
      nrm[ia] += nx; nrm[ia + 1] += ny; nrm[ia + 2] += nz;
      nrm[ib] += nx; nrm[ib + 1] += ny; nrm[ib + 2] += nz;
      nrm[ic] += nx; nrm[ic + 1] += ny; nrm[ic + 2] += nz;
    }
    for (let i = 0; i < nrm.length; i += 3) {
      const l = Math.hypot(nrm[i], nrm[i + 1], nrm[i + 2]) || 1;
      nrm[i] /= l; nrm[i + 1] /= l; nrm[i + 2] /= l;
    }
    return nrm;
  }

  const E = Math.max(1800, Math.ceil(ISL.R * 1.3 / 10) * 10);
  const ax = (lo, hi, fa, fb) => {
    const o = [lo]; let p = lo;
    while (p < hi - 1e-6) { const d = Math.max(0, fa - p, p - fb), s = 5 + 13 * sm01(d / 150); p = Math.min(p + s, hi); o.push(p); }
    return o;
  };
  const xs = ax(-E, E, -250, 250), zA = ax(-E, zMouth - 0.02, zCoast - 90, zMouth), zB = ax(zMouth, E, zCoast - 90, zMouth + 20);
  const zs = zA.concat(zB), seam = zA.length - 1, nx = xs.length, nz = zs.length;
  const H = new Float32Array(nx * nz);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) H[j * nx + i] = islandH(xs[i], zs[j]);

  const chunks = [];
  const transfers = [];
  const pushChunk = (kind, pos, idx) => {
    if (!idx.length) return;
    const nrm = computeNormals(pos, idx);
    chunks.push({ kind, pos, nrm, idx });
    transfers.push(pos.buffer, nrm.buffer, idx.buffer);
  };

  // Land: 4x4 indexed chunks for tight frustum culling (bounding spheres stay cleanly behind camera in open sea)
  const splitAxis = (len, parts) => {
    const out = [];
    for (let p = 0; p < parts; p++) {
      const a = Math.floor(p * (len - 1) / parts);
      const b = Math.floor((p + 1) * (len - 1) / parts);
      if (b > a) out.push([a, b]);
    }
    return out;
  };
  const iRanges = splitAxis(nx, 4);
  const jRanges = splitAxis(nz, 4);
  for (const [j0, j1] of jRanges) {
    for (const [i0, i1] of iRanges) {
      const cw = i1 - i0 + 1, ch = j1 - j0 + 1;
      const pos = new Float32Array(cw * ch * 3);
      let k = 0;
      for (let j = j0; j <= j1; j++) {
        for (let i = i0; i <= i1; i++) {
          pos[k++] = xs[i]; pos[k++] = H[j * nx + i]; pos[k++] = zs[j];
        }
      }
      const idxArr = [];
      for (let j = j0; j < j1; j++) {
        if (j === seam) continue;
        const r0 = (j - j0) * cw, r1 = r0 + cw;
        for (let i = i0; i < i1; i++) {
          const ci = i - i0;
          const a = r0 + ci, b = a + 1, c = r1 + ci, d = c + 1;
          idxArr.push(a, c, b, b, c, d);
        }
      }
      pushChunk('land', pos, new Uint32Array(idxArr));
    }
  }

  // Cave mouth cliff face (indexed)
  {
    const zf = zMouth - 0.01, bot = new Float32Array(nx), top = new Float32Array(nx);
    for (let i = 0; i < nx; i++) {
      const A = H[seam * nx + i], B = H[(seam + 1) * nx + i], hi = Math.max(A, B);
      const b = Math.min(hi, ceilY(xs[i], zMouth));
      bot[i] = b; top[i] = Math.max(B, b);
    }
    const K = 6, posArr = [], idxArr = [];
    const colIdx = new Int32Array(nx).fill(-1);
    let nextV = 0;
    const ensureCol = ii => {
      if (colIdx[ii] >= 0) return colIdx[ii];
      colIdx[ii] = nextV;
      for (let k = 0; k <= K; k++) {
        const y = bot[ii] + (top[ii] - bot[ii]) * k / K;
        const z = zf + (fbm(xs[ii] * 0.05 + 20, y * 0.05 + 4) - 0.45) * 2 * 16 * Math.sin(Math.PI * k / K);
        posArr.push(xs[ii], y, z);
        nextV++;
      }
      return colIdx[ii];
    };
    for (let i = 0; i < nx - 1; i++) {
      if (top[i] - bot[i] < 0.01 && top[i + 1] - bot[i + 1] < 0.01) continue;
      const c0 = ensureCol(i), c1 = ensureCol(i + 1);
      for (let k = 0; k < K; k++) {
        const p0 = c0 + k, p1 = c1 + k, p2 = c0 + k + 1, p3 = c1 + k + 1;
        idxArr.push(p0, p2, p1, p1, p2, p3);
      }
    }
    pushChunk('mouth', new Float32Array(posArr), new Uint32Array(idxArr));
  }

  // Cave roof (indexed, compact vertices for active cells only)
  const GX = Math.max(340, Math.ceil(CAVE.chR * 1.45));
  {
    const gx = [], gz = [];
    for (let x = -GX; x < -250; x += 6) gx.push(x);
    for (let i = 0; i < xs.length; i++) if (xs[i] >= -250 && xs[i] <= 250) gx.push(xs[i]);
    for (let x = Math.ceil(250 / 6) * 6; x <= GX; x += 6) gx.push(x);
    for (let z = zMouth; z <= zC + CAVE.chR * 1.3; z += 6) gz.push(z);
    const W = gx.length, V = gz.length, C = new Float32Array(W * V), M = new Uint8Array(W * V);
    for (let j = 0; j < V; j++) for (let i = 0; i < W; i++) { const v = ceilY(gx[i], gz[j]); C[j * W + i] = v; M[j * W + i] = v > INL + 0.01 ? 1 : 0; }
    const vMap = new Int32Array(W * V).fill(-1), posArr = [], idxArr = [];
    const getV = (i, j) => {
      const id = j * W + i;
      if (vMap[id] >= 0) return vMap[id];
      const v = posArr.length / 3;
      vMap[id] = v;
      posArr.push(gx[i], C[id], gz[j]);
      return v;
    };
    for (let j = 0; j < V - 1; j++) {
      for (let i = 0; i < W - 1; i++) {
        if (!(M[j * W + i] || M[j * W + i + 1] || M[(j + 1) * W + i] || M[(j + 1) * W + i + 1])) continue;
        const a = getV(i, j), b = getV(i + 1, j), c = getV(i, j + 1), d = getV(i + 1, j + 1);
        idxArr.push(a, b, c, b, d, c);
      }
    }
    pushChunk('cave', new Float32Array(posArr), new Uint32Array(idxArr));
  }

  // Cave floor (cached floorH on vertex grid -> 4x fewer evaluations, indexed)
  {
    const fx = [], fz = [];
    for (let x = -GX; x <= GX; x += 6) fx.push(x);
    for (let z = zMouth - 18; z <= zC + CAVE.chR * 1.3 + 6; z += 6) fz.push(z);
    const W = fx.length, V = fz.length;
    const vMap = new Int32Array(W * V).fill(-1), posArr = [], idxArr = [];
    const getV = (i, j) => {
      const id = j * W + i;
      if (vMap[id] >= 0) return vMap[id];
      const x = fx[i], z = fz[j], y = floorH(x, z) - (z < zMouth ? 0.6 : 0);
      const v = posArr.length / 3;
      vMap[id] = v;
      posArr.push(x, y, z);
      return v;
    };
    for (let j = 0; j < V - 1; j++) {
      const zMid = fz[j] + 3;
      for (let i = 0; i < W - 1; i++) {
        if (chanAll(fx[i] + 3, zMid) < 0.3) continue;
        const a = getV(i, j), b = getV(i + 1, j), c = getV(i, j + 1), d = getV(i + 1, j + 1);
        idxArr.push(a, c, b, b, c, d);
      }
    }
    pushChunk('cave', new Float32Array(posArr), new Uint32Array(idxArr));
  }

  self.postMessage({ gen, chunks }, transfers);
};
