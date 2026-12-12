// Off-thread boat geometry processor: hull zone split + fast numeric-hash crease normals,
// plane/mast/blade splits, and runtime ~5.6k-tri LOD1 hull for School of Ships & ghost ships.
self.onmessage = function (ev) {
  const { ZONES, ZK, BLADE, meshes } = ev.data;

  // Precompute bounding boxes for hull zone polygons to short-circuit point-in-polygon tests
  const zBBox = {};
  for (const k of ZK) {
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const poly of ZONES[k]) for (const ring of poly) for (const p of ring) {
      if (p[0] < x0) x0 = p[0]; if (p[0] > x1) x1 = p[0];
      if (p[1] < y0) y0 = p[1]; if (p[1] > y1) y1 = p[1];
    }
    zBBox[k] = [x0, y0, x1, y1];
  }
  function inPoly(P, x, y) {
    let c = false;
    for (let pi = 0; pi < P.length; pi++) {
      const r = P[pi];
      for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
        const a = r[i], b = r[j];
        if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c;
      }
    }
    return c;
  }
  function segD(P, x, y) {
    let d = 1e9;
    for (let pi = 0; pi < P.length; pi++) {
      const r = P[pi];
      for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
        const a = r[i], b = r[j], dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy;
        let t = L ? ((x - a[0]) * dx + (y - a[1]) * dy) / L : 0;
        if (t < 0) t = 0; else if (t > 1) t = 1;
        const ex = a[0] + t * dx - x, ey = a[1] + t * dy - y, sq = ex * ex + ey * ey;
        if (sq < d) d = sq;
      }
    }
    return d;
  }

  // Fast numeric-hash 35-degree crease normals (zero string allocations!)
  // Uses flat open-addressed hash table + linked list of face indices per quantized vertex
  function computeCreaseNormals(pos) {
    const N = (pos.length / 9) | 0;
    const fn = new Float32Array(N * 3);
    const CR = Math.cos(35 * Math.PI / 180);
    // Hash table size: power of 2 >= 2 * unique verts (upper bound 3*N)
    let cap = 1024;
    while (cap < N * 4) cap <<= 1;
    const mask = cap - 1;
    const keyX = new Int32Array(cap);
    const keyY = new Int32Array(cap);
    const keyZ = new Int32Array(cap);
    const head = new Int32Array(cap).fill(-1);
    const next = new Int32Array(N * 3);
    const face = new Int32Array(N * 3);
    const vSlot = new Int32Array(N * 3);

    let edgeIdx = 0;
    for (let t = 0; t < N; t++) {
      const o = t * 9;
      const ax = pos[o], ay = pos[o + 1], az = pos[o + 2];
      const bx = pos[o + 3] - ax, by = pos[o + 4] - ay, bz = pos[o + 5] - az;
      const cx = pos[o + 6] - ax, cy = pos[o + 7] - ay, cz = pos[o + 8] - az;
      let nx = by * cz - bz * cy, ny = bz * cx - bx * cz, nz = bx * cy - by * cx;
      const l = Math.hypot(nx, ny, nz);
      if (l > 0) { nx /= l; ny /= l; nz /= l; } else { nx = 0; ny = 0; nz = 0; }
      fn[t * 3] = nx; fn[t * 3 + 1] = ny; fn[t * 3 + 2] = nz;
      for (let c = 0; c < 3; c++) {
        const vo = o + c * 3;
        const qx = Math.round(pos[vo] * 4000) | 0;
        const qy = Math.round(pos[vo + 1] * 4000) | 0;
        const qz = Math.round(pos[vo + 2] * 4000) | 0;
        let h = (Math.imul(qx, 73856093) ^ Math.imul(qy, 19349663) ^ Math.imul(qz, 83492791)) & mask;
        while (head[h] !== -1 && (keyX[h] !== qx || keyY[h] !== qy || keyZ[h] !== qz)) {
          h = (h + 1) & mask;
        }
        if (head[h] === -1) { keyX[h] = qx; keyY[h] = qy; keyZ[h] = qz; }
        vSlot[edgeIdx] = h;
        face[edgeIdx] = t;
        next[edgeIdx] = head[h];
        head[h] = edgeIdx;
        edgeIdx++;
      }
    }

    const nn = new Float32Array(N * 9);
    for (let t = 0; t < N; t++) {
      const fnx = fn[t * 3], fny = fn[t * 3 + 1], fnz = fn[t * 3 + 2];
      for (let c = 0; c < 3; c++) {
        let sx = 0, sy = 0, sz = 0;
        for (let e = head[vSlot[t * 3 + c]]; e !== -1; e = next[e]) {
          const u = face[e];
          const ux = fn[u * 3], uy = fn[u * 3 + 1], uz = fn[u * 3 + 2];
          if (ux * fnx + uy * fny + uz * fnz > CR) { sx += ux; sy += uy; sz += uz; }
        }
        const L = Math.hypot(sx, sy, sz) || 1;
        const no = t * 9 + c * 3;
        nn[no] = sx / L; nn[no + 1] = sy / L; nn[no + 2] = sz / L;
      }
    }
    return nn;
  }

  // Build watertight ~5.6k-tri LOD1 hull via spatial vertex clustering + crease normals
  function buildHullLod(rawPos, rawIdx) {
    const vCount = (rawPos.length / 3) | 0;
    const cell = 0.20, inv = 1 / cell;
    let cap = 1024;
    while (cap < vCount * 2) cap <<= 1;
    const mask = cap - 1;
    const kx = new Int32Array(cap), ky = new Int32Array(cap), kz = new Int32Array(cap);
    const cidMap = new Int32Array(cap).fill(-1);
    const vcell = new Int32Array(vCount);
    const cx = [], cy = [], cz = [], cc = [];
    let numC = 0;
    for (let i = 0; i < vCount; i++) {
      const vx = rawPos[i * 3], vy = rawPos[i * 3 + 1], vz = rawPos[i * 3 + 2];
      const qx = Math.floor(vx * inv) | 0, qy = Math.floor(vy * inv) | 0, qz = Math.floor(vz * inv) | 0;
      let h = (Math.imul(qx, 73856093) ^ Math.imul(qy, 19349663) ^ Math.imul(qz, 83492791)) & mask;
      while (cidMap[h] !== -1 && (kx[h] !== qx || ky[h] !== qy || kz[h] !== qz)) h = (h + 1) & mask;
      let cid = cidMap[h];
      if (cid === -1) {
        cid = numC++;
        cidMap[h] = cid; kx[h] = qx; ky[h] = qy; kz[h] = qz;
        cx.push(0); cy.push(0); cz.push(0); cc.push(0);
      }
      cx[cid] += vx; cy[cid] += vy; cz[cid] += vz; cc[cid]++;
      vcell[i] = cid;
    }
    for (let c = 0; c < numC; c++) { const s = 1 / cc[c]; cx[c] *= s; cy[c] *= s; cz[c] *= s; }

    const triCnt = rawIdx ? (rawIdx.length / 3) | 0 : (vCount / 3) | 0;
    const outPos = [];
    for (let t = 0; t < triCnt; t++) {
      const i0 = rawIdx ? rawIdx[t * 3] : t * 3;
      const i1 = rawIdx ? rawIdx[t * 3 + 1] : t * 3 + 1;
      const i2 = rawIdx ? rawIdx[t * 3 + 2] : t * 3 + 2;
      const a = vcell[i0], b = vcell[i1], c = vcell[i2];
      if (a === b || b === c || a === c) continue;
      // Drop tiny collapsed sliver triangles that inverted during clustering
      const ax = rawPos[i0 * 3], ay = rawPos[i0 * 3 + 1], az = rawPos[i0 * 3 + 2];
      const bx = rawPos[i1 * 3] - ax, by = rawPos[i1 * 3 + 1] - ay, bz = rawPos[i1 * 3 + 2] - az;
      const dx = rawPos[i2 * 3] - ax, dy = rawPos[i2 * 3 + 1] - ay, dz = rawPos[i2 * 3 + 2] - az;
      const onx = by * dz - bz * dy, ony = bz * dx - bx * dz, onz = bx * dy - by * dx;
      const nbx = cx[b] - cx[a], nby = cy[b] - cy[a], nbz = cz[b] - cz[a];
      const ndx = cx[c] - cx[a], ndy = cy[c] - cy[a], ndz = cz[c] - cz[a];
      const nnx = nby * ndz - nbz * ndy, nny = nbz * ndx - nbx * ndz, nnz = nbx * ndy - nby * ndx;
      if (onx * nnx + ony * nny + onz * nnz <= 0) continue;
      outPos.push(cx[a], cy[a], cz[a], cx[b], cy[b], cz[b], cx[c], cy[c], cz[c]);
    }
    const pos = new Float32Array(outPos);
    const nrm = computeCreaseNormals(pos);
    return { pos, nrm };
  }

  function splitHull(rawPos, rawIdx) {
    const triCnt = rawIdx ? (rawIdx.length / 3) | 0 : (rawPos.length / 9) | 0;
    const cls = new Uint8Array(triCnt);
    const cnt = ZK.length;
    const checkOrder = [5, 4, 0, 1, 3, 2];
    const zCounts = new Int32Array(cnt);

    for (let t = 0; t < triCnt; t++) {
      const i0 = (rawIdx ? rawIdx[t * 3] : t * 3) * 3;
      const i1 = (rawIdx ? rawIdx[t * 3 + 1] : t * 3 + 1) * 3;
      const i2 = (rawIdx ? rawIdx[t * 3 + 2] : t * 3 + 2) * 3;
      const x = (rawPos[i0] + rawPos[i1] + rawPos[i2]) / 3;
      const y = (rawPos[i0 + 1] + rawPos[i1 + 1] + rawPos[i2 + 1]) / 3;
      let k = -1;
      for (let oi = 0; oi < 6; oi++) {
        const z = checkOrder[oi], zn = ZK[z], bb = zBBox[zn];
        if (x >= bb[0] && x <= bb[2] && y >= bb[1] && y <= bb[3]) {
          const ps = ZONES[zn];
          for (let pi = 0; pi < ps.length; pi++) {
            if (inPoly(ps[pi], x, y)) { k = z; break; }
          }
          if (k >= 0) break;
        }
      }
      if (k < 0) {
        let best = 1e9;
        for (let z = 0; z < cnt; z++) {
          const ps = ZONES[ZK[z]];
          for (let pi = 0; pi < ps.length; pi++) {
            const d = segD(ps[pi], x, y);
            if (d < best) { best = d; k = z; }
          }
        }
      }
      cls[t] = k;
      zCounts[k]++;
    }

    const zOff = new Int32Array(cnt);
    const groups = [];
    let st = 0;
    for (let z = 0; z < cnt; z++) {
      zOff[z] = st;
      if (zCounts[z]) groups.push([st * 3, zCounts[z] * 3, z]);
      st += zCounts[z];
    }

    const pos = new Float32Array(triCnt * 9);
    const cursor = zOff.slice();
    for (let t = 0; t < triCnt; t++) {
      const z = cls[t];
      const dst = (cursor[z]++) * 9;
      const i0 = (rawIdx ? rawIdx[t * 3] : t * 3) * 3;
      const i1 = (rawIdx ? rawIdx[t * 3 + 1] : t * 3 + 1) * 3;
      const i2 = (rawIdx ? rawIdx[t * 3 + 2] : t * 3 + 2) * 3;
      pos[dst] = rawPos[i0]; pos[dst + 1] = rawPos[i0 + 1]; pos[dst + 2] = rawPos[i0 + 2];
      pos[dst + 3] = rawPos[i1]; pos[dst + 4] = rawPos[i1 + 1]; pos[dst + 5] = rawPos[i1 + 2];
      pos[dst + 6] = rawPos[i2]; pos[dst + 7] = rawPos[i2 + 1]; pos[dst + 8] = rawPos[i2 + 2];
    }

    const nrm = computeCreaseNormals(pos);
    return { pos, nrm, groups, counts: Array.from(zCounts) };
  }

  function planeSplitRaw(P, N, ix, nx, ny, nz, d) {
    const cnt = ix ? ix.length : (P.length / 3) | 0;
    const A = [], B = [], AN = [], BN = [];
    const put = (poly, Ps, Ns) => {
      for (let i = 1; i < poly.length - 1; i++) {
        for (const j of [0, i, i + 1]) {
          const v = poly[j];
          Ps.push(v[0], v[1], v[2]);
          Ns.push(v[3], v[4], v[5]);
        }
      }
    };
    const vs = [null, null, null];
    for (let t = 0; t < cnt; t += 3) {
      for (let c = 0; c < 3; c++) {
        const i = (ix ? ix[t + c] : t + c) * 3;
        const px = P[i], py = P[i + 1], pz = P[i + 2];
        const vnx = N ? N[i] : 0, vny = N ? N[i + 1] : 1, vnz = N ? N[i + 2] : 0;
        vs[c] = [px, py, pz, vnx, vny, vnz, nx * px + ny * py + nz * pz - d];
      }
      const pa = [], pb = [];
      for (let i = 0; i < 3; i++) {
        const a = vs[i], b = vs[(i + 1) % 3];
        if (a[6] <= 0) pa.push(a);
        if (a[6] >= 0) pb.push(a);
        if ((a[6] < 0 && b[6] > 0) || (a[6] > 0 && b[6] < 0)) {
          const k = a[6] / (a[6] - b[6]);
          let mnx = a[3] + (b[3] - a[3]) * k, mny = a[4] + (b[4] - a[4]) * k, mnz = a[5] + (b[5] - a[5]) * k;
          const ml = Math.hypot(mnx, mny, mnz) || 1;
          const m = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k, mnx / ml, mny / ml, mnz / ml, 0];
          pa.push(m); pb.push(m);
        }
      }
      if (pa.length >= 3 && !(vs[0][6] >= 0 && vs[1][6] >= 0 && vs[2][6] >= 0)) put(pa, A, AN);
      if (pb.length >= 3 && !(vs[0][6] <= 0 && vs[1][6] <= 0 && vs[2][6] <= 0)) put(pb, B, BN);
    }
    const pos = new Float32Array(A.length + B.length);
    pos.set(A, 0); pos.set(B, A.length);
    const nrm = new Float32Array(AN.length + BN.length);
    nrm.set(AN, 0); nrm.set(BN, AN.length);
    return { pos, nrm, groups: [[0, A.length / 3, 0], [A.length / 3, B.length / 3, 1]] };
  }

  function lineSplitRaw(P, N, ix, p1, p2) {
    const dx = p2[0] - p1[0], dy = p2[1] - p1[1], L = Math.hypot(dx, dy);
    const nx = -dy / L, ny = dx / L;
    return planeSplitRaw(P, N, ix, nx, ny, 0, nx * p1[0] + ny * p1[1]);
  }

  function mastSplitRaw(P, N, ix) {
    const g1 = lineSplitRaw(P, N, ix, [-4.8832, 14.825], [-3.7157, 15.6567]);
    const c = g1.groups[1];
    const subP = g1.pos.subarray(c[0] * 3, (c[0] + c[1]) * 3);
    const subN = g1.nrm.subarray(c[0] * 3, (c[0] + c[1]) * 3);
    const g2 = lineSplitRaw(subP, subN, null, [-5.2017, 15.2299], [-3.9938, 16.0905]);
    const nb = g1.groups[0][1];
    const pos = new Float32Array(nb * 3 + g2.pos.length);
    pos.set(g1.pos.subarray(0, nb * 3), 0); pos.set(g2.pos, nb * 3);
    const nrm = new Float32Array(nb * 3 + g2.nrm.length);
    nrm.set(g1.nrm.subarray(0, nb * 3), 0); nrm.set(g2.nrm, nb * 3);
    return { pos, nrm, groups: [[0, nb, 0], [nb, g2.groups[0][1], 1], [nb + g2.groups[0][1], g2.groups[1][1], 2]] };
  }

  let bx0 = 1e9, bx1 = -1e9, by0 = 1e9, by1 = -1e9;
  for (let i = 0; i < BLADE.length; i++) {
    const p = BLADE[i];
    if (p[0] < bx0) bx0 = p[0]; if (p[0] > bx1) bx1 = p[0];
    if (p[1] < by0) by0 = p[1]; if (p[1] > by1) by1 = p[1];
  }
  function inBlade(x, y) {
    if (x < bx0 || x > bx1 || y < by0 || y > by1) return false;
    let c = false;
    for (let i = 0, j = BLADE.length - 1; i < BLADE.length; j = i++) {
      const a = BLADE[i], b = BLADE[j];
      if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c;
    }
    return c;
  }

  function bladeSplitRaw(P, N, ix) {
    const cnt = ix ? ix.length : (P.length / 3) | 0;
    const A = [], B = [], AN = [], BN = [];
    const out = (ax, ay, az, anx, any, anz, bx, by, bz, bnx, bny, bnz, cx, cy, cz, cnx, cny, cnz, inside) => {
      const Ps = inside ? B : A, Ns = inside ? BN : AN;
      Ps.push(ax, ay, az, bx, by, bz, cx, cy, cz);
      Ns.push(anx, any, anz, bnx, bny, bnz, cnx, cny, cnz);
    };
    const rec = (ax, ay, az, anx, any, anz, bx, by, bz, bnx, bny, bnz, cx, cy, cz, cnx, cny, cnz, d) => {
      const abx = (ax + bx) * 0.5, aby = (ay + by) * 0.5, abz = (az + bz) * 0.5;
      const bcx = (bx + cx) * 0.5, bcy = (by + cy) * 0.5, bcz = (bz + cz) * 0.5;
      const cax = (cx + ax) * 0.5, cay = (cy + ay) * 0.5, caz = (cz + az) * 0.5;
      const cex = (ax + bx + cx) / 3, cey = (ay + by + cy) / 3;
      const s0 = inBlade(ax, ay), s1 = inBlade(bx, by), s2 = inBlade(cx, cy);
      const s3 = inBlade(abx, aby), s4 = inBlade(bcx, bcy), s5 = inBlade(cax, cay), s6 = inBlade(cex, cey);
      if (s0 && s1 && s2 && s3 && s4 && s5 && s6) { out(ax, ay, az, anx, any, anz, bx, by, bz, bnx, bny, bnz, cx, cy, cz, cnx, cny, cnz, true); return; }
      if (!(s0 || s1 || s2 || s3 || s4 || s5 || s6)) { out(ax, ay, az, anx, any, anz, bx, by, bz, bnx, bny, bnz, cx, cy, cz, cnx, cny, cnz, false); return; }
      if (d >= 5) { out(ax, ay, az, anx, any, anz, bx, by, bz, bnx, bny, bnz, cx, cy, cz, cnx, cny, cnz, s6); return; }
      let abnx = anx + bnx, abny = any + bny, abnz = anz + bnz, l1 = Math.hypot(abnx, abny, abnz) || 1; abnx /= l1; abny /= l1; abnz /= l1;
      let bcnx = bnx + cnx, bcny = bny + cny, bcnz = bnz + cnz, l2 = Math.hypot(bcnx, bcny, bcnz) || 1; bcnx /= l2; bcny /= l2; bcnz /= l2;
      let canx = cnx + anx, cany = cny + any, canz = cnz + anz, l3 = Math.hypot(canx, cany, canz) || 1; canx /= l3; cany /= l3; canz /= l3;
      rec(ax, ay, az, anx, any, anz, abx, aby, abz, abnx, abny, abnz, cax, cay, caz, canx, cany, canz, d + 1);
      rec(abx, aby, abz, abnx, abny, abnz, bx, by, bz, bnx, bny, bnz, bcx, bcy, bcz, bcnx, bcny, bcnz, d + 1);
      rec(cax, cay, caz, canx, cany, canz, bcx, bcy, bcz, bcnx, bcny, bcnz, cx, cy, cz, cnx, cny, cnz, d + 1);
      rec(abx, aby, abz, abnx, abny, abnz, bcx, bcy, bcz, bcnx, bcny, bcnz, cax, cay, caz, canx, cany, canz, d + 1);
    };
    for (let t = 0; t < cnt; t += 3) {
      const i0 = (ix ? ix[t] : t) * 3, i1 = (ix ? ix[t + 1] : t + 1) * 3, i2 = (ix ? ix[t + 2] : t + 2) * 3;
      rec(
        P[i0], P[i0 + 1], P[i0 + 2], N ? N[i0] : 0, N ? N[i0 + 1] : 1, N ? N[i0 + 2] : 0,
        P[i1], P[i1 + 1], P[i1 + 2], N ? N[i1] : 0, N ? N[i1 + 1] : 1, N ? N[i1 + 2] : 0,
        P[i2], P[i2 + 1], P[i2 + 2], N ? N[i2] : 0, N ? N[i2 + 1] : 1, N ? N[i2 + 2] : 0, 0
      );
    }
    const pos = new Float32Array(A.length + B.length);
    pos.set(A, 0); pos.set(B, A.length);
    const nrm = new Float32Array(AN.length + BN.length);
    nrm.set(AN, 0); nrm.set(BN, AN.length);
    return { pos, nrm, groups: [[0, A.length / 3, 0], [A.length / 3, B.length / 3, 1]] };
  }

  const out = {};
  const transfers = [];
  for (const name in meshes) {
    const m = meshes[name];
    let r = null;
    if (name === 'A_hull') {
      r = splitHull(m.pos, m.idx);
      const lod = buildHullLod(m.pos, m.idx);
      out.A_hull_lod = lod;
      transfers.push(lod.pos.buffer, lod.nrm.buffer);
    } else if (name === 'B_box') {
      const l = Math.hypot(0.819, 0.574);
      r = planeSplitRaw(m.pos, m.nrm, m.idx, 0.819 / l, 0.574 / l, 0, 5.4);
    } else if (name === 'C_mast') {
      r = mastSplitRaw(m.pos, m.nrm, m.idx);
    } else if (name === 'D1_oar_starboard' || name === 'D2_oar_port') {
      r = bladeSplitRaw(m.pos, m.nrm, m.idx);
    }
    if (r) {
      out[name] = r;
      transfers.push(r.pos.buffer, r.nrm.buffer);
    }
  }
  self.postMessage(out, transfers);
};
