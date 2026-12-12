// Session islands (draft, round 1, front end only). One island for each session of the media club, gathered in an archipelago that sits apart from Yanartas.
// The boat starts at the archipelago, at the mouth of the first session's river; Yanartas is about three minutes' sail to the south (Yanartas itself is not moved).
// The islands spiral out from the first session in date order.
// Each island is crossed by a river from its south mouth to its north mouth; every item brought to that session stands on the banks as a black slab, so by the far side the boat has passed them all.
// The sessions come from data/sessions.js (read from the club's sheet). The look and the layout are a first draft to push against.
// Dev panel: key I. Names kept inside this file except SESS (the settings and data) and sessHit (called from the main loop).
const SESS={
  // look and layout: dials for the dev panel, not locked
  toYan:180,      // seconds at top speed from the archipelago's nearest shore to Yanartas' shore (about 3 minutes, as Ady asked on 12 Dec)
  gap:500,        // open sea between neighbouring islands
  r0:220,         // radius of an island with no items
  rPer:28,        // extra radius for each item
  plateau:9,      // height of the land above the sea
  cliff:60,       // width of the slope from shore to plateau
  riverW:48,      // river width
  meander:.18,    // how much the river bends, as a share of the radius
  slab:3,         // slab size: thickness 1, width 4, height 9 times this (the 1:4:9 monolith)
  setback:14,     // slab distance from the river bank
  land:'#3a3d3a', slabCol:'#050505',
  data:SESSIONS.map(s=>({n:s.n,date:s.date,theme:s.theme,loc:s.loc,items:s.items.map(([title,media,author,status,re])=>({title,media,author,status,re}))}))
};
(function(){
  const G=new THREE.Group();G.name='session-islands';S.add(G);
  const landMat=new THREE.MeshStandardMaterial({color:SESS.land,roughness:.95,metalness:0,flatShading:true});
  const slabMat=new THREE.MeshStandardMaterial({color:SESS.slabCol,roughness:.35,metalness:.1});
  let isl=[];   // built islands: {cx,cz,R,s,seed}
  const ss=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
  // the river's centre line in island space: u runs south (+R) to north (-R), x is east
  const riv=(I,u)=>SESS.meander*I.R*Math.sin(Math.PI*(u/I.R)+I.seed)*Math.cos(Math.PI*.5*u/I.R);
  // land height at a point in island space (x east, u along the river)
  function hAt(I,x,u){
    const d=Math.hypot(x,u),a=Math.atan2(u,x),rr=I.R*(1+.07*Math.sin(3*a+I.seed*5)+.04*Math.sin(7*a+I.seed*11));
    let h=-14+(SESS.plateau+14)*ss(rr,rr-SESS.cliff,d);
    h+=d<rr?1.5*Math.sin(x*.02+I.seed)*Math.sin(u*.017-I.seed):0;
    const c=ss(SESS.riverW*.5,SESS.riverW*.5-14,Math.abs(x-riv(I,u)));   // carve the river, open at both mouths
    return h*(1-c)+(-8)*c;
  }
  function build(){
    G.children.slice().forEach(o=>{G.remove(o);o.geometry&&o.geometry.dispose()});isl=[];
    const R1=SESS.r0+SESS.rPer*SESS.data[0].items.length,ox=ISL.x,oz=0;   // laid out round the first island, then moved into place below
    let th=0;
    SESS.data.forEach((s,i)=>{
      const R=SESS.r0+SESS.rPer*s.items.length,seed=(i*1.37)%6.28;
      // walk out along a spiral: keep each island clear of every one already placed
      let cx=ox,cz=oz;if(i){for(let k=0;k<4000;k++){th+=.03;const rr=(R1+R+SESS.gap)*.55*th/Math.PI+ (R1+R+SESS.gap)*.6;cx=ox+rr*Math.sin(th);cz=oz-rr*Math.cos(th);if(isl.every(J=>Math.hypot(J.cx-cx,J.cz-cz)>J.R*1.1+R*1.1+SESS.gap))break}}
      isl.push({cx,cz,R,s,seed,slabs:[]});
    });
    // move the whole archipelago north so its nearest shore is toYan seconds at top speed (MAXV) from Yanartas' shore
    const dz=(ISL.z-ISL.R-SESS.toYan*MAXV)-Math.max(...isl.map(J=>J.cz+J.R*1.1));isl.forEach(J=>J.cz+=dz);
    isl.forEach(I=>{const s=I.s;
      // terrain
      const W=I.R*2.5,seg=Math.min(140,Math.round(W/16)),g=new THREE.PlaneGeometry(W,W,seg,seg);g.rotateX(-Math.PI/2);
      const p=g.attributes.position,keep=new Uint8Array(p.count);
      for(let k=0;k<p.count;k++){const x=p.getX(k),u=p.getZ(k),h=hAt(I,x,u);p.setY(k,h);keep[k]=h>-3||(Math.hypot(x,u)<I.R*.95&&Math.abs(x-riv(I,u))<SESS.riverW)?1:0}
      const ix=g.index.array,kept=[];for(let k=0;k<ix.length;k+=3)if(keep[ix[k]]||keep[ix[k+1]]||keep[ix[k+2]])kept.push(ix[k],ix[k+1],ix[k+2]);g.setIndex(kept);   // drop the sea floor round the island: the sea is see-through
      g.computeVertexNormals();const m=new THREE.Mesh(g,landMat);m.position.set(I.cx,0,I.cz);G.add(m);
      // slabs: alternate banks, evenly along the river inside the shore, each turned to face the water
      const n=s.items.length,u0=I.R*.72,sz=SESS.slab,sg=new THREE.BoxGeometry(sz*4,sz*9,sz);
      s.items.forEach((it,j)=>{
        const u=u0-(2*u0)*(j+.5)/n,side=j%2?1:-1,x=riv(I,u)+side*(SESS.riverW*.5+SESS.setback),
              du=-(riv(I,u-1)-riv(I,u+1))/2,ang=Math.atan2(du,1);
        const b=new THREE.Mesh(sg,slabMat);b.position.set(I.cx+x,Math.max(0,hAt(I,x,u))+sz*4.5-.5,I.cz+u);b.rotation.y=ang;
        b.userData={session:s.n,item:j};I.slabs.push(b);G.add(b)});
    });
  }
  build();
  // start at the archipelago: just outside the mouth of the first session's river, facing in (north)
  {const I=isl[0];state.x=I.cx+riv(I,I.R*1.35);state.z=I.cz+I.R*1.35;state.h=state.camH=-Math.PI/2}
  // the main loop calls this after each move: land is solid, the river and the open sea are not
  let near=null;
  window.sessHit=function(s,px,pz,h0){
    near=null;for(const I of isl){const dx=s.x-I.cx,dz=s.z-I.cz;if(dx*dx+dz*dz<(I.R*1.3)**2){near=I;break}}
    let it=null;if(near){let bd=(SESS.riverW+SESS.setback*2)**2;near.slabs.forEach(b=>{const d=(b.position.x-s.x)**2+(b.position.z-s.z)**2;if(d<bd){bd=d;it=near.s.items[b.userData.item]}})}
    hud(it);if(!near)return;
    const land=(x,z)=>hAt(near,x-near.cx,z-near.cz)>-1.5;
    if(land(s.x,s.z)){s.x=px;s.z=pz;s.h=h0;s.v=0;s.vb=0;s.yv=0}
  };
  // a quiet line at the top while inside an island's waters
  const tag=document.createElement('div');tag.className='hud';tag.style.cssText='top:calc(60px + env(safe-area-inset-top,0px));text-align:center;color:var(--mute);font-family:var(--font)';document.body.appendChild(tag);
  let last=null;function hud(it){const key=near?near.s.n+'/'+(it?it.title:''):'';if(key===last)return;last=key;
    if(!near){tag.textContent='';return}const s=near.s;
    tag.innerHTML='';const l1=document.createElement('div');l1.textContent='island of '+s.date+(s.theme?' · '+s.theme:'')+' · '+s.loc+' · '+s.items.length+(s.items.length===1?' item':' items');tag.appendChild(l1);
    if(it){const l2=document.createElement('div');l2.style.cssText='color:var(--ink);margin-top:6px;text-transform:none;letter-spacing:.03em;font-size:13px';l2.textContent=it.title+(it.author?' · '+it.author:'')+' · '+String(it.media||'').toLowerCase();tag.appendChild(l2)}}
  // dev panel (key I): the layout dials, a jump to any island, copy values
  let pan=null;const dials=[['toYan',10,600,5],['gap',100,3000,25],['r0',60,1000,10],['rPer',0,100,1],['plateau',1,60,1],['cliff',5,300,5],['riverW',24,160,2],['meander',0,.4,.01],['slab',.5,10,.1],['setback',0,80,1]];
  function mk(){pan=document.createElement('div');pan.className='pnl';pan.style.left='max(16px,env(safe-area-inset-left,0px))';pan.style.right='auto';
    pan.innerHTML='<h2>session islands · draft</h2>'+dials.map(([k,a,b,st])=>'<label class=trow><span>'+k+'</span><output>'+SESS[k]+'</output><input type=range min='+a+' max='+b+' step='+st+' value='+SESS[k]+' data-k='+k+'></label>').join('')+
      '<div class=prow><span>land</span><input type=color data-c=land value='+SESS.land+'><span></span></div><div class=prow><span>slabs</span><input type=color data-c=slabCol value='+SESS.slabCol+'><span></span></div>'+
      '<div class=prow><span>go to session</span><select data-go style="font:inherit;background:transparent;color:var(--ink)">'+SESS.data.map(s=>'<option>'+s.n+'</option>').join('')+'</select><button data-goB>go</button></div>'+
      '<div class=pfoot><button data-copy>copy values</button></div>';
    document.body.appendChild(pan);let tm=0;
    pan.addEventListener('input',e=>{const k=e.target.dataset.k;if(k){SESS[k]=+e.target.value;e.target.previousElementSibling.textContent=SESS[k];clearTimeout(tm);tm=setTimeout(build,120)}
      const c=e.target.dataset.c;if(c){SESS[c]=e.target.value;(c==='land'?landMat:slabMat).color.set(e.target.value)}});
    pan.addEventListener('click',e=>{
      if(e.target.dataset.gob!==undefined){const I=isl[pan.querySelector('[data-go]').selectedIndex];state.x=I.cx+riv(I,I.R*1.35);state.z=I.cz+I.R*1.35;state.h=-Math.PI/2;state.camH=state.h;state.v=0}
      if(e.target.dataset.copy!==undefined){const o={};dials.forEach(([k])=>o[k]=SESS[k]);o.land=SESS.land;o.slabCol=SESS.slabCol;const t=JSON.stringify(o);navigator.clipboard&&navigator.clipboard.writeText(t).catch(()=>{});e.target.textContent='copied';setTimeout(()=>e.target.textContent='copy values',1200);console.log('SESS',t)}});
  }
  addEventListener('keydown',e=>{if(e.code==='KeyI'&&!e.metaKey&&!e.ctrlKey&&!/INPUT|TEXTAREA|SELECT/.test((e.target||{}).tagName||'')){if(!pan)mk();else pan.style.display=pan.style.display==='none'?'block':'none'}});
})();
