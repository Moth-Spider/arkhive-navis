// ---- the creature maker's worker (roadmap A2): melts a creature's shapes into one surface and paints it, off the page's thread, so the maker
// stays smooth while a spine or a limb is dragged. The maths is ANIMA's (src/20-creature-maths.js), loaded here without three.js.
// in: {id, F: the shapes (plain data), o: {lo, hi, h, paint?}}   out: {id, mesh:{pos, idx, grid}, paint:{color, pmask, skI, skW}, ms} or {id, err}
importScripts('../20-creature-maths.js');
onmessage=e=>{const {id,F,o}=e.data;try{const t0=performance.now(),r=ANIMA.buildHere(F,o),ms=performance.now()-t0,m=r.mesh,p=r.paint;
  const tr=[m.pos.buffer,m.idx.buffer];if(p)tr.push(p.color.buffer,p.pmask.buffer,p.skI.buffer,p.skW.buffer);
  postMessage({id,mesh:m,paint:p,ms},tr)}catch(err){postMessage({id,err:String(err&&err.message||err)})}};
