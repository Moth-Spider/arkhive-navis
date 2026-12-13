// Off-thread terrain geometry builder for the Island Forming Lab & Active-Island Streaming.
// Shares the exact heightfield math from src/17-island-terraform.js so worker meshes match
// main-thread collisions (sessHit / sessGround / sessCam) bit for bit.

importScripts('../17-island-terraform.js');

self.onmessage = function (e) {
  const { id, sessionN, kind, plan, seg, minY } = e.data || {};
  if (!plan || !self.TERRA) return;
  const t0 = performance.now();
  const data = self.TERRA.buildGeometryData(plan, seg || 160, minY);
  const ms = Math.round((performance.now() - t0) * 10) / 10;
  self.postMessage(
    {
      id,
      sessionN,
      kind: kind || 'hot',
      pos: data.pos,
      nrm: data.nrm,
      idx: data.idx,
      upCount: data.upCount,
      dnCount: data.dnCount,
      vertCount: data.vertCount,
      triCount: data.triCount,
      seg: data.seg,
      ms,
    },
    [data.pos.buffer, data.nrm.buffer, data.idx.buffer]
  );
};
