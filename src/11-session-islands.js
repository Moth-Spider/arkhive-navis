// Session islands (draft, round 1, front end only). One island for each session of the media club, gathered in an archipelago that sits apart from Yanartas.
// The boat starts at the archipelago, at the mouth of the first session's passage; Yanartas is about three minutes' sail to the south (Yanartas itself is not moved).
// The islands spiral out from the first session in date order. They are made of the same glass as Yanartas (its material, islM, is shared, not copied).
// Each island has one glowing black box. A passage of water leads from the south shore to it; when the boat comes close the lid opens and the session's items rise out of it.
// How the passage meets the box is the island's "encounter". Three simple ones for now, all just the lie of the land: an open pool, a rocky pool, a gorge.
// Later each new session gets its own encounter, proposed and approved by the Mothers; until then an island falls back to one of these three.
// The sessions come from data/sessions.js (read from the club's sheet). The look and the layout are a first draft to push against.
// Dev panel: key I. Names kept inside this file except SESS (the settings and data) and sessHit (called from the main loop).
const SESS={
  // look and layout: dials for the dev panel, not locked
  toYan:180,      // seconds at top speed from the archipelago's nearest shore to Yanartas' shore (about 3 minutes, as Ady asked on 12 Dec)
  gap:500,        // open sea between neighbouring islands
  r0:220,         // radius of an island with no items
  rPer:28,        // extra radius for each item
  tinyR:110,      // radius of an in-between session's islet (3.1, 17.1): a tiny island beside its session
  tinyGap:140,
  footGap:60,     // sea bed left bare between two islands' underwater feet, islets included    // sea between an islet and its session's island
  plateau:14,     // height of the land above the sea
  cliff:60,       // width of the slope from shore to plateau
  coast:.22,      // how ragged the coastline is (headlands and bays)
  ridgeH:46,      // height of the rocky ridges inland
  crag:1,         // how fine the ridges and crags are
  stacks:5,       // sea stacks: rock pillars standing off the shore
  riverW:64,      // passage width: wide enough for the oars' full reach with room to steer (the boat spans about 23 with its oars)
  floor:-22,      // depth of the passages and pools: deep enough that the oar blades never come near the rock
  skirt:140,      // the land runs on under the water from the shore down to the sea bed (y -60), as Yanartas does
  camGap:4,       // the camera keeps at least this far above any rock or land
  draft:10,       // the boat is stopped wherever rock under its footprint (hull and oars, HITP) is shallower than this: the oar blades reach down to about -7.3, so 10 keeps them 2.5 clear
  meander:.16,    // how much the passage bends, as a share of the radius
  pool:70,        // radius of the pool the box stands in or beside
  gorgeH:55,      // how high the gorge walls rise above the land
  box:1,          // size of the box (1 = 12 x 7 x 7 units)
  openAt:90,      // the lid opens when the boat is this close to the box
  itemScale:6,    // items are at their real size times this (at real size a book is too small to read from the boat)
  glow:'#ffe7b3',
  // visible and hidden islands, faked until members log in: islands of sessions you attended are clear; the rest sit under cloud until you sail into their waters
  hide:true,      // false shows every island
  cloud:.45,      // how thick the cloud over a hidden island is
  attended:[],    // session numbers this player attended (from the archive later); a dev-panel field for now
  encounters:['pool','rocks','gorge'],   // the three simple defaults, taken in turn
  specials:['falls','bridge'],           // the first special encounters: behind a waterfall; under a natural rock arch. Every box rests on something, never hangs or falls (Ady, 12 Dec)
  drafts:{2:'falls',4:'bridge'},
  forms:{2:'falls',4:'arches',10:'ribbon',17.1:'arcring',3:'cave',3.1:'stack',18:'terraces',19:'tunnel',17:'crater',20:'stacks',21:'rivers',22:'ledges',1:'ring',5:'cut',6:'cross',7:'bars',8:'spiral',9:'twin',11:'lagoon',12:'ponds',13:'square',14:'maze',15:'fjord',16:'delta'},   // each island's own landform, from the forms Ady approved on 12 Dec (more are added batch by batch); an island with none keeps the plain shape         // special encounters proposed for these sessions, to show the idea: not yet approved by the Mothers
  data:SESSIONS.map(s=>({n:s.n,date:s.date,theme:s.theme,loc:s.loc,enc:s.enc||null,items:s.items.map(([title,media,author,status,re])=>({title,media,author,status,re}))}))
};
(function(){
  const G=new THREE.Group();G.name='session-islands';S.add(G);
  const islW=islM.clone();islW.transmission=0;   // the islands' glass-rock under the water: no refraction, so it holds still (kept in step with the day/night theme in sessHit)
  // the box: black glass like the boat's own box (06, B_box), made clearer and more mirror-like (Ady, 12 Dec), with a faint glow of its own
  const boxMat=new THREE.MeshPhysicalMaterial({color:0x000000,metalness:0,roughness:0,transmission:.55,thickness:6,ior:1.7,attenuationColor:new THREE.Color(0x000000),attenuationDistance:2,specularIntensity:1,envMapIntensity:1.1,clearcoat:1,clearcoatRoughness:0,flatShading:true,emissive:new THREE.Color(SESS.glow),emissiveIntensity:.03});
  const glowMat=new THREE.LineBasicMaterial({color:SESS.glow,transparent:true,opacity:.9});
  const itemMat=new THREE.MeshStandardMaterial({color:0xf2efe8,roughness:.6,metalness:0});
  // an item you have clicked turns black and glows, so you can see which ones you have looked at
  const seenMat=new THREE.MeshBasicMaterial({color:0x000000});   // flat black, outlined in the glow (markSeen adds the edges)
  const seen=new Set((()=>{try{return JSON.parse(localStorage.getItem('navis-looked')||'[]')}catch(_){return[]}})());
  const markSeen=m=>{m.material=seenMat;if(!m.userData.edge){m.userData.edge=new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry,30),glowMat);m.add(m.userData.edge)}};
  const bottleMat=new THREE.MeshPhysicalMaterial({color:0xffffff,roughness:.05,transmission:1,thickness:2,ior:1.4});
  // a soft halo: one radial-gradient sprite texture shared by every box
  const haloTex=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,255,255,.55)');g.addColorStop(.35,'rgba(255,255,255,.18)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,128,128);return new THREE.CanvasTexture(c)})();
  const haloMat=new THREE.SpriteMaterial({map:haloTex,color:SESS.glow,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:.6});
  const cloudTex=(()=>{const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');
    for(let k=0;k<26;k++){const px=60+Math.random()*136,py=70+Math.random()*116,r=30+Math.random()*60,g=x.createRadialGradient(px,py,0,px,py,r);g.addColorStop(0,'rgba(255,255,255,.22)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,256,256)}
    return new THREE.CanvasTexture(c)})();
  const visited=new Set((()=>{try{return JSON.parse(localStorage.getItem('navis-visited')||'[]')}catch(_){return[]}})());   // only this browser's convenience; the real record comes from the archive later
  const saveVisited=()=>{try{localStorage.setItem('navis-visited',JSON.stringify([...visited]))}catch(_){}};
  const hidden=I=>SESS.hide&&!visited.has(I.s.n)&&!SESS.attended.includes(I.s.n);
  function makeFog(I){const g=new THREE.Group(),n=I.tiny?5:10+Math.round(I.R/40);
    for(let k=0;k<n;k++){const m=new THREE.SpriteMaterial({map:cloudTex,color:0xc9d3ce,transparent:true,opacity:SESS.cloud,depthWrite:false}),sp=new THREE.Sprite(m),a=k/n*Math.PI*2+Math.random(),rr=Math.sqrt(Math.random())*I.R*.85,s=I.R*(.9+Math.random()*.7);
      sp.position.set(I.cx+Math.cos(a)*rr,15+Math.random()*45,I.cz+Math.sin(a)*rr);sp.scale.set(s,s*.55,1);sp.userData.ph=Math.random()*6.28;g.add(sp)}
    I.fog={g,a:hidden(I)?1:0};g.visible=I.fog.a>0;return g}
  const lamp=new THREE.PointLight(SESS.glow,0,260,1.6);S.add(lamp);   // one light, moved to whichever box is nearest
  let isl=[];
  const ss=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
  // the passage's centre line in island space: u runs south (+R) to north (-R), x is east
  const riv=(I,u)=>I.straight?0:(I.mean||SESS.meander)*I.R*Math.sin(Math.PI*(u/I.R)+I.seed)*Math.cos(Math.PI*.5*u/I.R);
  // where the passage ends and the box stands, per encounter
  function plan(I){
    const e=I.enc,pu=(e==='gorge'||e==='falls')?-.3*I.R:-.05*I.R,px=riv(I,pu),P=Math.min(SESS.pool,I.R*.4);
    I.pu=pu;I.px=px;I.P=P;I.rocks=[];I.islet=0;I.stk=[];
    const rn=n=>{const t=Math.sin(I.seed*57.3+n*78.233)*43758.5453;return t-Math.floor(t)};
    for(let k=0;k<(I.tiny?1:SESS.stacks);k++){const a=-Math.PI*.5+(rn(k)*2-1)*Math.PI*.75;   // anywhere but the south, where the passage opens
      const rr=I.R*(1.08+.12*rn(k+9));I.stk.push({x:Math.cos(a)*rr,u:Math.sin(a)*rr,r:10+12*rn(k+3),h:30+40*rn(k+5)})}
    if(e==='pool'){I.bx=px;I.bu=pu;I.islet=16}                        // the box stands on a low islet in the middle of an open pool
    else if(e==='rocks'){I.bx=px;I.bu=pu-P*.78;                       // a ring of glass rocks round the pool, open to the south; the box sits on the far rock
      const r=n=>{const t=Math.sin(I.seed*91.7+n*12.9898)*43758.5453;return t-Math.floor(t)};
      for(let k=0;k<11;k++){const a=-Math.PI*.5+(k/10-.5)*Math.PI*1.55,rr=P*(.95+.15*r(k));I.rocks.push({x:px+Math.cos(a)*rr,u:pu+Math.sin(a)*rr,r:9+9*r(k+20),h:8+14*r(k+40)})}
      I.rocks.push({x:I.bx,u:I.bu,r:14,h:6})}
    else if(e==='bridge'){I.bx=px;I.bu=pu;I.islet=16;I.au=I.R*.3}      // the passage runs under a rock arch; beyond it the box stands on a low islet in the pool
    else {I.bx=px;I.bu=pu-P*.62}                                         // gorge, and falls: the same walls, but a curtain of water hangs across the way into the pool                                         // gorge: high walls either side of the passage, the box on a ledge at the end of the pool
    // the island's landform, where it has one: it can move the box and straighten or lengthen the passage
    const f=I.form=SESS.forms[I.s.n]||null;I.straight=f==='cut'||f==='cross'||f==='square';I.through=f==='cut'||f==='cross';
    if(f==='ring'){I.enc='pool';I.pu=0;I.px=riv(I,0);I.P=P;I.bx=I.px;I.bu=0;I.islet=16;I.rocks=[];I.lag=I.R*.55}   // a closed ring round a lagoon, one opening to the south; the box on still water in the middle
    if(f==='cross'||f==='square'){I.enc='pool';I.pu=0;I.px=0;I.P=f==='square'?0:Math.max(P,60);I.bx=0;I.bu=0;I.islet=16;I.rocks=[];I.sq=f==='square'?Math.max(80,I.R*.32):0}   // the box on an islet where the ways cross, or in the middle of a square basin
    if(f==='spiral'){I.enc='pool';I.noPass=1;I.pu=0;I.px=0;I.P=70;I.bx=0;I.bu=0;I.islet=16;I.rocks=[];I.spB=170/(2*Math.PI);I.spEnd=I.R*1.12}   // the passage winds in from the south shore to an islet at the centre
    if(f==='twin'){I.enc='cut';I.straight=I.through=1;I.bu=0;I.pu=0;I.px=0;I.P=0;I.rocks=[];I.islet=0;I.bx=SESS.riverW*.5+30;I.lobe=I.R*.55;I.lobeO=I.R*.55+SESS.riverW*.5+16}   // two round islands with a narrow strait between; the box on a ledge halfway along
    if(f==='lagoon'){I.enc='beach';I.noPass=1;I.lag2=I.R*.62;I.pu=0;I.px=0;I.P=0;I.rocks=[];I.islet=0;I.bx=0;I.bu=-I.lag2+30}   // a horseshoe round a shallow lagoon, open to the south; the box on the beach at its head
    if(f==='fjord'){I.enc='gorge';I.mean=.3;I.pu=-I.R*.55;I.px=riv(I,I.pu);I.P=42;I.bx=I.px;I.bu=I.pu-I.P*.62;I.rocks=[]}   // one long winding inlet between high walls; the box on a ledge at its end
    if(f==='bars'){I.enc='pool';I.noPass=1;I.sub=1;I.pu=0;I.px=0;I.P=0;I.rocks=[];I.islet=0;I.bx=0;I.bu=-I.R*.15;I.barTop=1}   // a sunken island: only rock bars break the surface; the boat weaves between them to the box on the highest bar
    if(f==='ponds'){I.enc='pool';I.smooth=1;I.pu=-I.R*.32;I.px=riv(I,I.pu);I.P=Math.max(46,I.R*.17);I.bx=I.px;I.bu=I.pu;I.islet=14;I.rocks=[];I.ponds=[I.R*.32,0].map(u=>[riv(I,u),u])}   // a low round hill with three pools in a chain; the box in the top one
    if(f==='maze'){I.enc='pool';I.noPass=1;I.straight=1;I.pu=0;I.px=0;I.P=70;I.bx=0;I.bu=0;I.islet=16;I.rocks=[];   // narrow channels on a grid, more than one way through, the box on an islet at the heart
      const c=130,n=2*Math.floor(I.R*.78/c)+1,h=(n-1)/2,rnd=(k=>()=>{k=(k*16807)%2147483647;return k/2147483647})(Math.floor(I.seed*1e6)+7),seen=new Set(),E=[];
      const key=(i,j)=>i+','+j,walk=(i,j)=>{seen.add(key(i,j));const ds=[[1,0],[-1,0],[0,1],[0,-1]].sort(()=>rnd()-.5);for(const[a,b]of ds){const p=i+a,q=j+b;if(Math.abs(p)<=h&&Math.abs(q)<=h&&Math.hypot(p,q)*c<I.R*.8&&!seen.has(key(p,q))){E.push([i,j,p,q]);walk(p,q)}}};
      walk(0,0);for(let i=-h;i<=h;i++)for(let j=-h;j<=h;j++)if(seen.has(key(i,j))){if(seen.has(key(i+1,j))&&rnd()<.25)E.push([i,j,i+1,j]);if(seen.has(key(i,j+1))&&rnd()<.25)E.push([i,j,i,j+1])}
      let jm=0;for(let j=0;j<=h;j++)if(seen.has(key(0,j)))jm=j;E.push([0,jm,0,jm+6]);   // the way in, from the south shore
      I.segs=E.map(([a,b,p,q])=>[a*c,b*c,p*c,q*c])}
    if(f==='delta'){I.enc='pool';I.noPass=1;I.pu=-I.R*.2;I.px=riv(I,I.pu);I.P=Math.max(60,I.R*.14);I.bx=I.px;I.bu=I.pu;I.islet=16;I.rocks=[];I.delta=I.R*.25}   // the passage splits into braided channels that meet again at the box
    if(f==='crater'){I.enc='pool';I.pu=0;I.px=riv(I,0);I.P=P;I.bx=I.px;I.bu=0;I.islet=16;I.rocks=[];I.lag=I.R*.5;I.rim=1}   // a crater lake inside a high rim of layered rock, entered through a breach to the south
    if(f==='stacks'){I.enc='pool';I.noPass=1;I.sub=2;I.pu=0;I.px=0;I.P=0;I.rocks=[];I.islet=0;I.bx=0;I.bu=0;I.barTop=1;I.stk=[];   // no main island: tall pillars stand in the sea; the box on a low rock among them
      const rn=n=>{const t=Math.sin(I.seed*31.7+n*45.1)*43758.5453;return t-Math.floor(t)};
      for(let k=0;I.stk.length<16&&k<400;k++){const a=rn(k)*Math.PI*2,rr=I.R*(.2+.75*Math.sqrt(rn(k+50))),sx=Math.cos(a)*rr,su=Math.sin(a)*rr,r=12+12*rn(k+90);
        if(Math.hypot(sx,su)<90+r)continue;if(I.stk.some(s=>Math.hypot(s.x-sx,s.u-su)<s.r+r+SESS.riverW+10))continue;I.stk.push({x:sx,u:su,r,h:46+40*rn(k+130)})}}
    if(f==='rivers'){I.enc='pool';I.noPass=1;I.straight=1;I.pu=-I.R*.3;I.px=0;I.P=Math.max(56,I.R*.13);I.bx=0;I.bu=I.pu;I.islet=16;I.rocks=[];const j=I.R*.12;   // two channels from the south-west and south-east join into one; the box just below where they meet
      I.segs=[[-I.R*.75,I.R*1.05,0,j],[I.R*.75,I.R*1.05,0,j],[0,j,0,I.pu]]}
    if(f==='ledges'){I.enc='ledge';I.noPass=1;I.pu=0;I.px=0;I.P=0;I.rocks=[];I.islet=0;I.bx=0;I.bu=I.R*.72;I.steps=1}   // low shelves of rock stepping down to the open sea on the south side; the box on the lowest, at the head of a small cove
    if(f==='cave'){I.enc='pool';I.pu=-I.R*.25;I.px=riv(I,I.pu);I.P=Math.max(56,I.R*.13);I.bx=I.px;I.bu=I.pu;I.islet=16;I.rocks=[];   // the passage runs in under a rock roof to a chamber lit from an opening above; the box on an islet in the chamber
      I.roof={u0:I.R*.62,u1:I.pu-I.P*1.1,hw:SESS.riverW*.5+46,y:40,hole:[I.px,I.pu,I.P*.8]}}
    if(f==='tunnel'){I.enc='cut';I.straight=I.through=1;I.bu=0;I.pu=0;I.px=0;I.P=0;I.rocks=[];I.islet=0;I.bx=SESS.riverW*.5+22;   // one long natural bridge of rock over a straight way through; the box on a ledge in its shade
      I.roof={u0:I.R*.66,u1:-I.R*.66,hw:SESS.riverW*.5+50,y:40,hole:null}}
    if(f==='terraces'){I.enc='pool';I.pu=-I.R*.15;I.px=riv(I,I.pu);I.P=Math.max(60,I.R*.15);I.bx=I.px;I.bu=I.pu;I.islet=16;I.rocks=[];I.terr=1}   // stepped cliffs round a pool, water spilling from step to step; the box on an islet in the pool at the foot
    if(f==='stack'){I.enc='pool';I.pu=I.R*.12;I.px=riv(I,I.pu);I.P=34;I.bx=I.px;I.bu=I.pu;I.islet=12;I.rocks=[];I.stk=[{x:I.px,u:I.pu-I.P-30,r:30,h:96}]}   // one tall sea stack with a cove at its foot; the box in the cove
    if(f==='falls')I.cliffs=1;   // cliffs with a waterfall: the land rises high to the north, the water falls from a rock arch, the box in the pool behind it
    if(f==='arches'){I.arcs=[.72,.56,.42].map(k=>I.R*k).filter(u=>u>I.pu+I.P+20)}   // a row of natural arches over the passage; the box on its islet in the pool beyond the last
    if(f==='arcring'){I.enc='pool';I.noPass=1;I.sub=2;I.pu=0;I.px=0;I.P=0;I.rocks=[];I.islet=0;I.bx=0;I.bu=0;I.barTop=1;const n=6,rr=I.R*.85;   // arches in a ring round open water, standing on pillars from the sea bed; no items, so the box stands empty on a low rock
      I.stk=[...Array(n)].map((_,k)=>{const a=k/n*Math.PI*2+Math.PI/n;return{x:Math.cos(a)*rr,u:Math.sin(a)*rr,r:15,h:22}});I.ring=rr}
    if(f==='ribbon'){I.enc='pool';I.pu=-I.R*.38;I.px=riv(I,I.pu);I.P=Math.max(60,I.R*.15);I.bx=I.px+I.P*.35;I.bu=I.pu-I.P*.2;I.islet=16;I.rocks=[];I.ribbon=1}   // a ribbon of water lifts off the sea and arcs over the island; the boat sails beneath it; the box where it comes down
    if(f==='cut'){I.enc='cut';I.bu=-I.R*.45;I.pu=I.bu;I.px=0;I.P=0;I.rocks=[];I.islet=0;I.bx=SESS.riverW*.5+22}   // a straight cut right through; the box on a low ledge in the east wall, near the north end
  }
  // land height at a point in island space (x east, u along the passage)
  function hAt(I,x,u){
    const sqF=I.form==='square',d=sqF?Math.max(Math.abs(x),Math.abs(u)):I.lobe?Math.min(Math.hypot(x-I.lobeO,u),Math.hypot(x+I.lobeO,u))*I.R/I.lobe:Math.hypot(x,u),a=Math.atan2(u,x),ca=Math.cos(a),sa=Math.sin(a),sd=I.seed*7.3;
    // a ragged coast: headlands and bays from noise round the shore (the square island keeps straight sides)
    const rr=sqF?I.R*.8:I.R*(1+(I.lobe?.4:1)*SESS.coast*2*(fbm(ca*1.6+sd,sa*1.6-sd)-.5)+.05*Math.sin(5*a+I.seed*11));
    let h=-14+(SESS.plateau+14)*ss(rr,rr-SESS.cliff,d);
    if(I.sub)h=Math.min(h,I.sub===2?-40:-14);                                            // the sunken island: its whole top lies 14 under the water
    if(I.smooth)h+=24*ss(rr*.95,rr*.2,d);                                  // the hill of ponds: a low dome
    if(d>rr)h-=50*ss(rr,rr+SESS.skirt,d);                                 // under the water the slope goes on down to the sea bed: the island stands on the floor, it does not float
    const off=Math.abs(x-riv(I,u)),w=SESS.riverW*.5;
    // rocky ridges: ridged noise (sharp crests where the noise folds), rising inland, kept low beside the passage and round the pool so the coves still read
    if(d<rr){const f=.011*SESS.crag;let rg=0,amp=1,ff=f;for(let o=0;o<3;o++){rg+=amp*(1-Math.abs(2*vn(x*ff+sd*13,u*ff-sd*7)-1))**2;ff*=2.1;amp*=.45}
      const inland=ss(rr-SESS.cliff*.4,rr-SESS.cliff*2.2,d),clear=(I.noPass?1:ss(w+12,w+70,off))*ss(I.P+10,I.P+70,Math.hypot(x-I.px,u-I.pu))*(I.lag2?ss(I.lag2+10,I.lag2+90,Math.hypot(x,u)):1);
      if(I.sub===2){}else if(I.sub){const b=1-Math.abs(2*vn(x*.018+sd,u*.006-sd)-1);h+=24*ss(.86,.97,b)*inland}   // the bars: long narrow ridges that just break the surface
      else h+=(I.smooth?.15:1)*SESS.ridgeH*rg/1.6*inland*clear+6*(fbm(x*.03+sd,u*.03)-.5)}
    if(I.rim){const q=ss(I.lag+90,I.lag+10,Math.hypot(x,u));h+=46*q*ss(rr-10,rr-SESS.cliff*1.6,d);h=h>2?2+Math.floor((h-2)/7)*7+3*ss(.6,1,((h-2)/7)%1):h}   // the crater's rim: raised round the lake, in layers of 7
    if(I.cliffs&&d<rr)h+=60*ss(I.pu+I.P*.5,I.pu-I.P*1.5,u)*ss(rr-SESS.cliff*.3,rr-SESS.cliff*1.4,d);   // the high cliffs behind the falls
    if(I.terr&&h>2){const st=12;h=2+Math.floor((h-2)/st)*st+st*ss(.88,1,((h-2)/st)%1)}   // the terraces: the land in steps of 12
    if(I.roof){const o=I.roof,ox=Math.abs(x-riv(I,u));if(u<o.u0+20&&u>o.u1-20){const hole=o.hole&&Math.hypot(x-o.hole[0],u-o.hole[1])<o.hole[2]+40;if(!hole)h=Math.max(h,(o.y+16)*ss(w,w+26,ox)*(1-ss(o.hw+10,o.hw+70,ox))*ss(o.u0+20,o.u0-10,u)*ss(o.u1-20,o.u1+10,u))}}   // walls for the roof to rest on
    if(I.steps&&u>0&&h>-2){const st=5;h=Math.floor(h/st)*st+st*ss(.85,1,(h/st)%1)}   // the ledges: the south slope in shelves of 5
    // sea stacks off the shore, none in front of the passage mouth
    // rises (stacks, rocks, islet, ledge) lift the ground toward their peak only where they stand; away from them the ground keeps its own depth, so nothing leaves a flat floor round the island
    const rise=(peak,q)=>{if(q>0&&peak>h)h+=(peak-h)*q};
    for(const k of I.stk)rise(k.h-14,ss(k.r,k.r*.35,Math.hypot(x-k.x,u-k.u)));
    if((I.enc==='gorge'||I.enc==='falls')&&u>I.pu-I.P*1.4)h+=SESS.gorgeH*ss(w,w+50,off)*(1-ss(w+90,w+200,off))*ss(rr-SESS.cliff*.5,rr-SESS.cliff*1.5,d);   // the walls
    let c=I.noPass?0:(I.through||u>I.pu)?ss(w,w-10,off):0;                        // the passage, from the south shore to the pool (right through the island for the cut and the crossroads)
    if(I.form==='cross')c=Math.max(c,ss(w,w-10,Math.abs(u)));          // the crossroads' east-west way
    if(I.lag)c=Math.max(c,ss(I.lag,I.lag-24,Math.hypot(x,u)));          // the ring's lagoon
    if(I.spB){const dd=Math.hypot(x,u),a0=Math.PI*.5-I.spEnd/I.spB;let ph=(Math.atan2(u,x)-a0)%(2*Math.PI);if(ph<0)ph+=2*Math.PI;let so=1e9;   // the spiral: its arm is r = spB * angle, ending at the south shore
      for(let r=I.spB*ph;r<=I.spEnd+1;r+=I.spB*2*Math.PI)so=Math.min(so,Math.abs(dd-r));c=Math.max(c,ss(w,w-10,so))}
    if(I.ponds){for(const[px,pu]of I.ponds)c=Math.max(c,ss(I.P,I.P-18,Math.hypot(x-px,u-pu)))}   // the two lower pools (the top one is the box's)
    if(I.segs){let m=1e9;for(const[a,b,p,q]of I.segs){const dx=p-a,du=q-b,L=dx*dx+du*du||1,k=Math.max(0,Math.min(1,((x-a)*dx+(u-b)*du)/L));m=Math.min(m,Math.hypot(x-a-k*dx,u-b-k*du))}c=Math.max(c,ss(w,w-10,m))}   // channels along straight segments (the maze, the two rivers)
    if(I.delta){const tt=(u-I.pu)/(I.R*1.2-I.pu);if(tt>=0&&tt<=1){const s=Math.sin(Math.PI*Math.min(1,tt*1.25));for(const k of[-1,0,1])c=Math.max(c,ss(w,w-10,Math.abs(x-riv(I,u)-k*I.delta*s)))}}
    if(I.steps)c=Math.max(c,ss(48,36,Math.abs(x))*ss(I.bu+30,I.bu+44,u));   // the ledges' cove, from the open sea up to the lowest shelf
    if(I.lag2){const dd=Math.hypot(x,u),aa=Math.atan2(u,x);c=Math.max(c,ss(w*1.6,w*1.6-12,Math.abs(x))*(u>0?1:0));   // the horseshoe's mouth, open to the south
      const cl=ss(I.lag2,I.lag2-70,dd);h=Math.min(h,h*(1-cl)-13*cl)}       // the lagoon: shallow (13 deep), its edge a long gentle beach
    if(I.sq)c=Math.max(c,ss(I.sq,I.sq-12,Math.max(Math.abs(x),Math.abs(u))));   // the square basin
    c=Math.max(c,ss(I.P,I.P-18,Math.hypot(x-I.px,u-I.pu)));             // the pool
    h=Math.min(h,h*(1-c)+SESS.floor*c);                                 // cuts only ever deepen: out past the shore the sea bed stays where it is
    const db=Math.hypot(x-I.bx,u-I.bu);
    if(I.islet)rise(1.5,ss(I.islet+6,I.islet-4,db));
    for(const k of I.rocks)rise(k.h,ss(k.r,k.r*.4,Math.hypot(x-k.x,u-k.u)));
    if(I.enc==='gorge'||I.enc==='falls')rise(3,ss(16,8,db));                 // the ledge
    if(I.enc==='cut'){const q=ss(24,12,db);h=h*(1-q)+3*q}
    if(I.enc==='beach')rise(1.2,ss(18,8,db));
    if(I.enc==='ledge'){const q=ss(30,18,db);h=h*(1-q)+1.5*q}               // the lowest shelf, where the box stands
    if(I.barTop)rise(4,ss(30,14,db));                                       // the highest bar, where the box stands                              // the box's patch of beach                   // the cut's ledge: a low shelf in the east wall, cut down to just above the water
    return h;
  }
  // the physical forms, in metres (one metre = 4 units, then times itemScale). Media words from the sheet are matched loosely.
  const FORMS=[
    [/cd|album|soundtrack|song/,'disc',[.142,.125,.01]],
    [/vinyl/,'disc',[.31,.31,.004]],
    [/film|documentary|tv|anime|cartoon|video/,'case',[.135,.19,.014]],
    [/poem|telephone|radio|podcast|speech|watched/,'bottle',[.05,.26,.05]],   // spoken or passing things: an empty bottle, as the brief says
    [/painting|artwork|tarot/,'panel',[.3,.4,.02]],
    [/object|fossil|found|toy|sculpture|game/,'object',[.09,.09,.09]],
    [/./,'paper',[.13,.2,.03]]];                                          // books, scripts, essays, manga, magazines, pdfs, reviews
  const formOf=m=>{const s=String(m||'').toLowerCase();return FORMS.find(f=>f[0].test(s))};
  function itemMesh(it){const f=formOf(it.media),[w,h,d]=f[2].map(v=>v*4*SESS.itemScale);
    const m=f[1]==='bottle'?new THREE.Mesh(new THREE.CylinderGeometry(w*.5,w*.5,h,16),bottleMat):new THREE.Mesh(f[1]==='object'?new THREE.DodecahedronGeometry(w*.6,0):new THREE.BoxGeometry(w,h,d),itemMat);m.userData.mat0=m.material;return m}
  function makeBox(I){
    const k=SESS.box,W=12*k,H=7*k,D=7*k,grp=new THREE.Group();
    const body=new THREE.Mesh(new THREE.BoxGeometry(W,H*.7,D),boxMat);body.position.y=H*.35;grp.add(body);
    body.add(new THREE.LineSegments(new THREE.EdgesGeometry(body.geometry),glowMat));
    const hinge=new THREE.Group();hinge.position.set(0,H*.7,-D/2);grp.add(hinge);   // the lid turns on its back edge
    const lid=new THREE.Mesh(new THREE.BoxGeometry(W,H*.3,D),boxMat);lid.position.set(0,H*.15,D/2);hinge.add(lid);
    lid.add(new THREE.LineSegments(new THREE.EdgesGeometry(lid.geometry),glowMat));
    const halo=new THREE.Sprite(haloMat);halo.scale.set(W*2.2,W*2.2,1);halo.position.y=H*3.2;grp.add(halo);   // above the glass, among the rising items, so it does not wash the black out
    const items=new THREE.Group();grp.add(items);
    I.s.items.forEach((it,j)=>{const m=itemMesh(it);m.userData.it=it;m.userData.key=I.s.n+':'+j;m.visible=false;items.add(m);if(seen.has(m.userData.key))markSeen(m)});
    grp.position.set(I.cx+I.bx,Math.max(0,hAt(I,I.bx,I.bu)),I.cz+I.bu);
    grp.rotation.y=Math.atan2(I.px-I.bx,I.pu-I.bu);   // the front (+z) faces the pool
    I.box={grp,hinge,items,open:0,H};
  }
  // the special encounters' own pieces: a waterfall (a rock lintel and a falling sheet of water) or a rock arch over the passage
  // a natural arch of rock across the water: rough stones piled along a curve, in the islands' own glass-rock, legs set into the banks
  function makeArch(cx,cz,span,top,thick,seed){const g=new THREE.Group();let r=seed*9301+49297;const rnd=()=>(r=(r*9301+49297)%233280)/233280;
    const N=Math.round(span/thick*1.6)+6;
    for(let k=0;k<=N;k++){const a=Math.PI*k/N,x=-Math.cos(a)*span/2,y=-4+(top+4)*Math.pow(Math.sin(a),.8),s=thick*(.7+.6*rnd())*(1+.5*(1-Math.sin(a)));   // thicker at the feet
      const m=new THREE.Mesh(new THREE.IcosahedronGeometry(s,0),islM);m.position.set(cx+x+(rnd()-.5)*thick*.5,y+(rnd()-.5)*thick*.4,cz+(rnd()-.5)*thick*.6);
      m.rotation.set(rnd()*6,rnd()*6,rnd()*6);m.scale.set(1+.5*rnd(),.7+.4*rnd(),1+.4*rnd());g.add(m)}
    g.userData.under=top-thick*.9;return g}   // the underside of the arch's crown
  // the falling water: many small crystals that drop from the arch and shimmer as they turn
  const FALLS=[],crysGeo=new THREE.OctahedronGeometry(.9,0),crysMat=new THREE.MeshBasicMaterial({color:0xdff4ff,transparent:true,opacity:.85,blending:THREE.AdditiveBlending,depthWrite:false}),_cm=new THREE.Matrix4(),_cq=new THREE.Quaternion(),_ce=new THREE.Euler(),_cs=new THREE.Vector3(),_cp=new THREE.Vector3();
  function makeCrystals(cx,cz,w,top,n){const im=new THREE.InstancedMesh(crysGeo,crysMat,n);im.frustumCulled=false;
    const P=[];for(let k=0;k<n;k++)P.push({x:(Math.random()-.5)*w,z:(Math.random()-.5)*6,y:Math.random()*top,v:18+Math.random()*14,ph:Math.random()*6.3,s:.5+Math.random()*.9});
    im.userData={P,top,cx,cz,w};FALLS.push(im);return im}
  function crystalsStep(dt,t){for(const im of FALLS){const {P,top,cx,cz,w}=im.userData;
    P.forEach((q,k)=>{q.y-=q.v*dt;if(q.y<-1){q.y=top;q.x=(Math.random()-.5)*w}
      _ce.set(t*2+q.ph,t*1.3+q.ph,0);_cq.setFromEuler(_ce);const sh=q.s*(.6+.4*Math.sin(t*9+q.ph*3));_cs.set(sh,sh*1.6,sh);_cp.set(cx+q.x,q.y,cz+q.z);_cm.compose(_cp,_cq,_cs);im.setMatrixAt(k,_cm)});
    im.instanceMatrix.needsUpdate=true}}
  // a roof of rock over a passage (the cave, the tunnel): its underside, bumpy, the same glass as the land
  const roofMat=islM.clone();roofMat.side=THREE.DoubleSide;roofMat.flatShading=true;
  const roofY=(I,x,u)=>I.roof.y+5*(fbm(x*.04+I.seed*3,u*.04)-.5)*2+4*ss(I.roof.hw-30,I.roof.hw,Math.abs(x-riv(I,u)));
  // the ribbon of water: crystals that stream along an arc from the sea, high over the island, down into the box's pool; a faint glass strip beneath them
  const RIBBONS=[];
  function makeRibbon(I){const g=new THREE.Group(),u0=I.R*1.3,u1=I.pu+I.P*.2,top=Math.max(110,I.R*.42),W=26;
    const at=(t,v)=>{const u=u0+(u1-u0)*t;v.set(I.cx+riv(I,u)+(I.bx-I.px)*t*t,top*4*t*(1-t),I.cz+u);return v};
    const P=[],n=60,tmp=new THREE.Vector3();for(let k=0;k<=n;k++){at(k/n,tmp);const t2=(k+.5)/n;P.push(tmp.clone())}
    const pos=[],idx=[];P.forEach((p,k)=>{pos.push(p.x-W/2,p.y,p.z,p.x+W/2,p.y,p.z);if(k){const a=2*k-2;idx.push(a,a+1,a+2,a+1,a+3,a+2)}});
    const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));sg.setIndex(idx);sg.computeVertexNormals();
    g.add(new THREE.Mesh(sg,new THREE.MeshBasicMaterial({color:0xdff4ff,transparent:true,opacity:.18,side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending})));
    const m=1400,im=new THREE.InstancedMesh(crysGeo,crysMat,m);im.frustumCulled=false;const Q=[];for(let k=0;k<m;k++)Q.push({t:Math.random(),x:(Math.random()-.5)*W,y:Math.random()*4,v:.05+Math.random()*.03,ph:Math.random()*6.3,s:1.2+Math.random()*1.4});
    im.userData={Q,at};RIBBONS.push(im);g.add(im);return g}
  const _rv=new THREE.Vector3();
  function ribbonsStep(dt,t){for(const im of RIBBONS){const{Q,at}=im.userData;Q.forEach((q,k)=>{q.t+=q.v*dt;if(q.t>1)q.t-=1;at(q.t,_rv);
    _ce.set(t*2+q.ph,t*1.3+q.ph,0);_cq.setFromEuler(_ce);const sh=q.s*(.6+.4*Math.sin(t*9+q.ph*3));_cs.set(sh,sh*1.6,sh);_cp.set(_rv.x+q.x,_rv.y+q.y,_rv.z);_cm.compose(_cp,_cq,_cs);im.setMatrixAt(k,_cm)});im.instanceMatrix.needsUpdate=true}}
  function makeFeature(I){const g=new THREE.Group();
    if(I.enc==='falls'){const u=I.pu+I.P*.98,x=riv(I,u),W=SESS.riverW+60,top=SESS.plateau+SESS.gorgeH*.75;
      const arch=makeArch(I.cx+x,I.cz+u,W+30,top,11,I.seed+1);g.add(arch);
      g.add(makeCrystals(I.cx+x,I.cz+u,SESS.riverW+6,arch.userData.under,520))}
    if(I.roof){const o=I.roof,nu=Math.ceil((o.u0-o.u1)/8),nx=Math.ceil(2*o.hw/8),pos=[],idx=[];
      for(let j=0;j<=nu;j++)for(let i=0;i<=nx;i++){const u=o.u1+(o.u0-o.u1)*j/nu,lx=-o.hw+2*o.hw*i/nx,x=riv(I,u)+lx;pos.push(I.cx+x,roofY(I,x,u),I.cz+u)}
      for(let j=0;j<nu;j++)for(let i=0;i<nx;i++){const a=j*(nx+1)+i,b=a+1,c=a+nx+1,d=c+1,u=o.u1+(o.u0-o.u1)*(j+.5)/nu,x=riv(I,u)-o.hw+2*o.hw*(i+.5)/nx;
        if(o.hole&&Math.hypot(x-o.hole[0],u-o.hole[1])<o.hole[2])continue;idx.push(a,c,b,b,c,d)}
      const rg=new THREE.BufferGeometry();rg.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));rg.setIndex(idx);rg.computeVertexNormals();
      const rm=new THREE.Mesh(rg,roofMat);g.add(rm)}
    if(I.arcs)I.arcs.forEach((u,k)=>g.add(makeArch(I.cx+riv(I,u),I.cz+u,SESS.riverW+90,SESS.plateau+14+k*5,7,I.seed+5+k)));
    if(I.ring){const n=I.stk.length;for(let k=0;k<n;k++){const A=I.stk[k],B=I.stk[(k+1)%n],mx=(A.x+B.x)/2,mu=(A.u+B.u)/2,span=Math.hypot(B.x-A.x,B.u-A.u);
      const ar=makeArch(0,0,span,24,6,I.seed+11+k);ar.position.set(I.cx+mx,4,I.cz+mu);ar.rotation.y=-Math.atan2(B.u-A.u,B.x-A.x);g.add(ar)}}
    if(I.ribbon)g.add(makeRibbon(I));
    if(I.terr)for(const k of[-1,0,1]){const a=-Math.PI*.5+k*.7,x=I.px+Math.cos(a)*(I.P+6),u=I.pu+Math.sin(a)*(I.P+6);g.add(makeCrystals(I.cx+x,I.cz+u,22,Math.max(6,hAt(I,x+Math.cos(a)*30,u+Math.sin(a)*30)),90))}   // water spilling off the terraces into the pool
    if(I.enc==='bridge'){const u=I.au,x=riv(I,u),y=SESS.plateau+16,W=SESS.riverW+90;
      g.add(makeArch(I.cx+x,I.cz+u,W,y,7,I.seed+2))}
    return g}
  function build(){
    G.children.slice().forEach(o=>{G.remove(o);o.traverse(c=>c.geometry&&c.geometry.dispose())});isl=[];FALLS.length=0;RIBBONS.length=0;
    const R1=SESS.r0+SESS.rPer*SESS.data[0].items.length;let th=0,main=0;const all=[];
    SESS.data.forEach((s,i)=>{const tiny=s.n%1!==0,seed=(i*1.37)%6.28;
      all.push({cx:0,cz:0,R:tiny?SESS.tinyR:SESS.r0+SESS.rPer*s.items.length,s,seed,tiny,enc:s.enc||SESS.drafts[s.n]||(tiny?'pool':SESS.encounters[main++%SESS.encounters.length])})});
    // how far apart two islands' centres must be: open sea between their shores, and their feet on the sea bed (shore, ragged coast and skirt) never touching (Ady, 12 Dec)
    const foot=J=>J.R*(1+SESS.coast+.05)+SESS.skirt,apart=(A,B,sea)=>Math.max(A.R*1.1+B.R*1.1+sea,foot(A)+foot(B)+SESS.footGap);
    // the sessions walk out along a spiral, each kept clear of every one already placed
    all.filter(I=>!I.tiny).forEach((I,k0)=>{if(k0){for(let k=0;k<4000;k++){th+=.03;const g=R1+I.R+SESS.gap,rr=g*.55*th/Math.PI+g*.6;I.cx=rr*Math.sin(th);I.cz=-rr*Math.cos(th);if(isl.every(J=>Math.hypot(J.cx-I.cx,J.cz-I.cz)>apart(I,J,SESS.gap)))break}}isl.push(I)});
    // an in-between session (3.1 after 3) is a tiny islet just beside its session, on the first side that is clear
    all.filter(I=>I.tiny).forEach(I=>{const P=isl.find(J=>!J.tiny&&J.s.n===Math.floor(I.s.n))||isl[0],d=apart(I,P,SESS.tinyGap);
      for(let k=0;k<16;k++){const a=(k%2?1:-1)*Math.ceil(k/2)*Math.PI/8;I.cx=P.cx+Math.cos(a)*d;I.cz=P.cz+Math.sin(a)*d;   // east first, then turning either way
        if(isl.every(J=>J===P||Math.hypot(J.cx-I.cx,J.cz-I.cz)>apart(I,J,SESS.tinyGap)))break}isl.push(I)});
    isl=all;SESS.placed=isl;   // (SESS.placed: read-only handle for the dev panel and tests) back in the sheet's order, so the dev panel's list matches
    // move the whole archipelago so its nearest shore is toYan seconds at top speed (MAXV) north of Yanartas' shore
    const dz=(ISL.z-ISL.R-SESS.toYan*MAXV)-Math.max(...isl.map(J=>J.cz+J.R*1.1));isl.forEach(J=>{J.cz+=dz;J.cx+=ISL.x});
    isl.forEach(I=>{
      plan(I);
      const W=2*(I.R*(1+SESS.coast+.05)+SESS.skirt+30),seg=Math.min(200,Math.round(W/12)),g=new THREE.PlaneGeometry(W,W,seg,seg);g.rotateX(-Math.PI/2);
      const p=g.attributes.position,keep=new Uint8Array(p.count);
      for(let k=0;k<p.count;k++){const x=p.getX(k),u=p.getZ(k),h=hAt(I,x,u);p.setY(k,h);keep[k]=h>-60?1:0}
      // drop what lies flat on the sea bed (the bed has its own grid). What is under the water is the same black glass without its see-through pass (islW): the see-through glass, refracting the moving sea and the bed grid behind it, made the land under the water seem to shake
      const ix=g.index.array,up=[],dn=[];for(let k=0;k<ix.length;k+=3){const A=ix[k],B=ix[k+1],C=ix[k+2];if(!(keep[A]||keep[B]||keep[C]))continue;(Math.max(p.getY(A),p.getY(B),p.getY(C))<-2?dn:up).push(A,B,C)}
      g.setIndex(up.concat(dn));g.clearGroups();g.addGroup(0,up.length,0);g.addGroup(up.length,dn.length,1);
      g.computeVertexNormals();const m=new THREE.Mesh(g,[islM,islW]);m.position.set(I.cx,0,I.cz);G.add(m);
      makeBox(I);G.add(I.box.grp);G.add(makeFog(I));
      const ft=makeFeature(I);if(ft.children.length)G.add(ft);
            I.box.home=I.box.grp.position.clone();I.box.homeR=I.box.grp.rotation.y;
    });
  }
  build();SESS.rebuild=build;   // so 15-live-sessions.js can rebuild the islands once the live sessions arrive
  // start at the archipelago: just outside the mouth of the first session's passage, facing in (north)
  {const I=isl[0];state.x=I.cx+riv(I,I.R*1.35);state.z=I.cz+I.R*1.35;state.h=state.camH=-Math.PI/2}
  // the main loop calls this after each move: land is solid, the passage and the open sea are not. It also opens and closes the boxes
  let near=null,lastT=0;
  // the ground under the water at a world point, for the oars (08 lifts each blade clear of it); -60 (the sea bed) away from the islands
  window.sessGround=function(x,z){for(const I of isl){const dx=x-I.cx,dz=z-I.cz;if(dx*dx+dz*dz<(I.R*(1+SESS.coast+.05)+SESS.skirt)**2)return Math.max(-60,hAt(I,dx,dz))}return -60};
  // the camera never goes inside rock: walking from what it looks at out to where it wants to be, it stops at the first point that would come within SESS.camGap of the ground, and it is never below the ground plus that gap
  // the underside of a rock roof over a point, or Infinity (the camera stays below it)
  const sessCeil=(x,z)=>{for(const I of isl){if(!I.roof)continue;const o=I.roof,lx=x-I.cx,u=z-I.cz;if(u>o.u0||u<o.u1)continue;const ox=Math.abs(lx-riv(I,u));if(ox>o.hw)continue;if(o.hole&&Math.hypot(lx-o.hole[0],u-o.hole[1])<o.hole[2])continue;return roofY(I,lx,u)}return Infinity};
  window.sessCam=function(tx,ty,tz,p){const g=SESS.camGap,N=32;
    for(let k=1;k<=N;k++){const t=k/N,x=tx+(p.x-tx)*t,y=ty+(p.y-ty)*t,z=tz+(p.z-tz)*t;if(sessGround(x,z)+g>y||sessCeil(x,z)-g<y){const b=(k-1)/N;p.set(tx+(p.x-tx)*b,ty+(p.y-ty)*b,tz+(p.z-tz)*b);break}}
    const cy=sessCeil(p.x,p.z)-g;if(p.y>cy)p.y=cy;const gy=sessGround(p.x,p.z)+g;if(p.y<gy)p.y=gy};
  window.sessHit=function(s,px,pz,h0){
    if(islW.envMap!==islM.envMap){islW.envMap=islM.envMap;islW.attenuationColor.copy(islM.attenuationColor);islW.needsUpdate=true}
    const dt=Math.min(.1,Math.max(0,s.t-lastT));lastT=s.t;
    near=null;for(const I of isl){const dx=s.x-I.cx,dz=s.z-I.cz;if(dx*dx+dz*dz<(I.R*1.3)**2){near=I;break}}
    if(near&&!visited.has(near.s.n)){visited.add(near.s.n);saveVisited()}   // sailing into an island's waters is a visit
    isl.forEach(I=>{const f=I.fog,want=hidden(I)?1:0;if(f.a!==want){f.a+=(want-f.a)*Math.min(1,dt*1.5);if(Math.abs(f.a-want)<.01)f.a=want}
      f.g.visible=f.a>0;I.box.grp.visible=f.a<.6;if(f.g.visible)f.g.children.forEach(sp=>{sp.material.opacity=SESS.cloud*f.a;sp.position.y+=Math.sin(s.t*.2+sp.userData.ph)*.03})});
    crystalsStep(dt,s.t);ribbonsStep(dt,s.t);
    isl.forEach(I=>{const b=I.box,d=Math.hypot(s.x-b.grp.position.x,s.z-b.grp.position.z),want=d<SESS.openAt?1:0;
      if(I===near)bd=d;
      if(b.open===0&&!want)return;
      b.open+=(want-b.open)*Math.min(1,dt*1.6);if(Math.abs(b.open-want)<.002)b.open=want;
      b.hinge.rotation.x=-1.9*b.open;
      // the items rise out of the box into a slow ring above it, each turning on itself
      const n=b.items.children.length,ring=Math.max(10,n*3.2),e=ss(.15,1,b.open);
      b.items.children.forEach((m,j)=>{m.visible=b.open>.05;if(focus&&focus.m===m)return;const a=j/n*Math.PI*2+s.t*.12;
        m.position.set(Math.cos(a)*ring*e,b.H*.5+(14+Math.sin(s.t*.9+j)*1.2)*e,Math.sin(a)*ring*e);m.rotation.y=s.t*.5+j;m.scale.setScalar(.2+.8*e)})});
    focusStep(dt);
    if(near){lamp.position.copy(near.box.grp.position);lamp.position.y+=near.box.H*4;   /* above the ring of items, not on the glass */lamp.intensity=1.2+.6*near.box.open}else lamp.intensity=0;
    hud(!!near&&bd<SESS.openAt*1.2);SESS.at=near;   /* the island the boat is at, for the pool view (16-pool-camera.js) */if(!near)return;
    // the boat never enters rock: its hull and its oars' reach (HITP, as at Yanartas) are tested where it would be; if any point is within SESS.draft of rock it stays where it was
    const I=near,sol=(x,z)=>hAt(I,x-I.cx,z-I.cz)>-SESS.draft,hit=(x,z,h)=>{const fx=-Math.cos(h),fz=Math.sin(h);for(const[a,b]of HITP)if(sol(x+fx*a-fz*b,z+fz*a+fx*b))return true;return false};
    if(hit(s.x,s.z,s.h)){if(!hit(px,pz,h0)){s.x=px;s.z=pz;s.h=h0;s.v=0;s.vb=0;s.yv=0}else if(s.v+s.vb>0){s.x=px;s.z=pz;s.v=0;s.vb=0}}
  };
  // a quiet line at the top while inside an island's waters; when the box is open, the list of what is in it
  const tag=document.createElement('div');tag.className='hud';tag.setAttribute('aria-live','polite');tag.style.cssText='top:calc(60px + env(safe-area-inset-top,0px));text-align:center;color:var(--mute);font-family:var(--font)';document.body.appendChild(tag);
  let last=null;function hud(open){const key=near?near.s.n+'/'+open:'';if(key===last)return;last=key;
    tag.innerHTML='';if(!near)return;const s=near.s;
    const l1=document.createElement('div');l1.textContent='island of '+s.date+(s.theme?' · '+s.theme:'')+' · '+s.loc+' · '+s.items.length+(s.items.length===1?' item':' items');tag.appendChild(l1);
    if(open){if(s.items.length)l1.textContent+=' · click an item, or enter, then arrows';
      // the list of titles is not drawn on the screen (it hid the items floating), but it stays in the page for screen readers and the tab key
      const ul=document.createElement('ul');ul.setAttribute('aria-label','in the box');ul.style.cssText='position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);clip-path:inset(50%);white-space:nowrap;margin:0;padding:0;list-style:none';
      if(!s.items.length){const li=document.createElement('li');li.textContent=s.theme==='Ephemera'?'everything offered at this session was spoken aloud; nothing was brought to keep':'the box is empty';ul.appendChild(li)}
      ul.style.pointerEvents='auto';const I=near;
      s.items.forEach((it,j)=>{const li=document.createElement('li'),bt=document.createElement('button');bt.type='button';bt.style.cssText='font:inherit;color:inherit;background:none;border:0;padding:2px 6px;cursor:pointer;text-align:center';
        bt.textContent=it.title+(it.author?' · '+it.author:'')+' · '+String(it.media||'').toLowerCase();bt.addEventListener('click',()=>focusOn(I,j));li.appendChild(bt);ul.appendChild(li)});tag.appendChild(ul);if(typeof LEDGER!=='undefined')LEDGER.met(s)}}   /* opening the box is meeting what is in it (12-ledger.js) */
  // ---- an item in focus: click it (or its line in the list) and it comes to the front, cover facing you, with what we know about it. Esc or "back" puts it back
  let focus=null;
  const card=document.createElement('div');card.hidden=true;card.setAttribute('role','dialog');card.setAttribute('aria-label','item');
  card.style.cssText='position:fixed;z-index:6;left:max(16px,env(safe-area-inset-left,0px));bottom:calc(16px + env(safe-area-inset-bottom,0px));width:min(360px,calc(100% - 32px));padding:14px 16px;background:var(--panel);color:var(--ink);border:1px solid var(--line);font-family:var(--font);font-size:13px;line-height:1.5';
  document.body.appendChild(card);
  // a plain typeset cover: the title and author on the item's face (a real cover is drawn over it when there is one)
  function coverTex(it,w,h){const c=document.createElement('canvas');c.width=512;c.height=Math.round(512*h/w);const x=c.getContext('2d');x.fillStyle='#f2efe8';x.fillRect(0,0,c.width,c.height);
    x.fillStyle='#111';const pad=44;let y=pad+40;const wrap=(txt,size,wt)=>{x.font=wt+' '+size+'px "DM Sans",Helvetica,Arial,sans-serif';let line='';for(const wd of String(txt).split(/\s+/)){const tr=line?line+' '+wd:wd;if(x.measureText(tr).width>c.width-pad*2&&line){x.fillText(line,pad,y);y+=size*1.15;line=wd}else line=tr}if(line){x.fillText(line,pad,y);y+=size*1.15}};
    wrap(it.title,Math.max(26,Math.min(46,900/Math.sqrt(String(it.title).length+20))),'500');y+=16;if(it.author)wrap(it.author,24,'400');
    const tx=new THREE.CanvasTexture(c);tx.encoding=THREE.sRGBEncoding;
    /* a real cover when there is one (15-live-sessions.js: the archive's own, or Open Library): drawn over the typeset one when it arrives; if it fails the typeset cover stays */
    if(it.cover){const im=new Image();im.crossOrigin='anonymous';im.onload=()=>{if(!im.naturalWidth)return;const k=Math.max(c.width/im.naturalWidth,c.height/im.naturalHeight),w2=im.naturalWidth*k,h2=im.naturalHeight*k;x.drawImage(im,(c.width-w2)/2,(c.height-h2)/2,w2,h2);tx.needsUpdate=true};im.src=it.cover}
    return tx}
  function focusOn(I,j){const b=I.box,m=b.items.children[j];if(!m||b.open<.5)return;
    if(focus&&focus.m!==m)unfocus();
    const it=m.userData.it,g=m.geometry.parameters||{};
    if(!m.userData.cov&&m.geometry.type==='BoxGeometry'){const cm=itemMat.clone();cm.map=coverTex(it,g.width,g.height);m.userData.mat1=[itemMat,itemMat,itemMat,itemMat,cm,itemMat];m.userData.cov=cm}
    focus={I,m,home:m.position.clone(),s0:m.scale.x};if(!seen.has(m.userData.key)){seen.add(m.userData.key);try{localStorage.setItem('navis-looked',JSON.stringify([...seen]))}catch(_){}}
    m.material=m.userData.mat1||m.userData.mat0;   /* in focus it shows its cover (again) */
    const row=(k,v)=>v?'<div style="color:var(--mute)">'+k+' <span style="color:var(--ink)"></span></div>':'';
    card.innerHTML='<div style="font-size:16px;font-weight:500;margin-bottom:4px"></div><div data-a></div>'+row('media','x')+row('in the library','x')+(it.re?row('responding to','x'):'')+'<div style="display:flex;justify-content:flex-end;margin-top:10px"><button type=button data-back class=tg>back</button></div>';
    card.firstChild.textContent=it.title;card.querySelector('[data-a]').textContent=it.author||'';
    const sp=card.querySelectorAll('div>span');[String(it.media||'').toLowerCase(),String(it.status||'').toLowerCase(),it.re].forEach((v,k)=>{if(sp[k])sp[k].textContent=v||''});
    card.querySelector('[data-back]').onclick=unfocus;if(typeof LEDGER!=='undefined')LEDGER.card(card,I.s,j,it);   /* the keep button (12-ledger.js) */
    card.hidden=false;tag.style.visibility='hidden';   // the list steps aside while one item is in focus
    card.querySelector('[data-back]').focus({preventScroll:true})}
  function unfocus(){if(!focus)return;const m=focus.m;focus=null;card.hidden=true;tag.style.visibility='';markSeen(m)}   // back in the ring, black and glowing: looked at
  const _t=new THREE.Vector3(),_q=new THREE.Quaternion(),_d=new THREE.Vector3();
  function focusStep(dt){if(!focus)return;const {I,m}=focus,b=I.box;
    if(b.open<.5||near!==I){unfocus();return}
    // a point in front of the camera, a little to the right of the card, in the box's own space
    const D=40;cam.getWorldDirection(_d);_t.copy(cam.position).addScaledVector(_d,D);
    const right=new THREE.Vector3().crossVectors(_d,cam.up).normalize();_t.addScaledVector(right,D*.12);
    /* in the pool view (16-pool-camera.js) it comes to the boat's side instead, so the boat, the box and the item are all in view */let Dd=D,fr=.5;if(typeof POOL!=='undefined'&&POOL.k>0){POOL.beside(_t);Dd=_t.distanceTo(cam.position);fr=.5+(POOL.item.frac-.5)*POOL.k}
    b.items.worldToLocal(_t);const k=Math.min(1,dt*4);m.position.lerp(_t,k);
    b.items.getWorldQuaternion(_q).invert().multiply(cam.quaternion);m.quaternion.slerp(_q,k);
    const g=m.geometry.parameters||{},hh=g.height||(g.radius||1)*2,visH=2*Dd*Math.tan(cam.fov*Math.PI/360),sc=fr*visH/hh;m.scale.setScalar(m.scale.x+(sc-m.scale.x)*k)}
  addEventListener('keydown',e=>{if(e.key==='Escape'&&focus){unfocus();e.stopPropagation()}});
  // keys: with the box open, enter brings the first item into focus; while one is in focus the arrows step through them (and do not steer the boat)
  addEventListener('keydown',e=>{if(e.metaKey||e.ctrlKey||/INPUT|TEXTAREA|SELECT/.test((e.target||{}).tagName||''))return;
    const step={ArrowRight:1,ArrowDown:1,ArrowLeft:-1,ArrowUp:-1}[e.key];
    if(focus&&step){const n=focus.I.box.items.children.length,j=focus.I.box.items.children.indexOf(focus.m);focusOn(focus.I,(j+step+n)%n);e.preventDefault();e.stopImmediatePropagation();return}
    if(!focus&&e.key==='Enter'&&near&&near.box.open>.5&&near.s.items.length&&!/^(BUTTON|A)$/.test((e.target||{}).tagName||'')){focusOn(near,0);e.preventDefault();e.stopImmediatePropagation()}},true);
  // a click that is not a drag picks the item under the pointer
  const ray=new THREE.Raycaster(),ndc=new THREE.Vector2();let pd=null;
  cv.addEventListener('pointerdown',e=>{pd=[e.clientX,e.clientY]});
  cv.addEventListener('pointerup',e=>{if(!pd||Math.hypot(e.clientX-pd[0],e.clientY-pd[1])>6||!near||near.box.open<.5)return;pd=null;
    const rc=cv.getBoundingClientRect();ndc.set((e.clientX-rc.left)/rc.width*2-1,-(e.clientY-rc.top)/rc.height*2+1);ray.setFromCamera(ndc,cam);
    const hit=ray.intersectObjects(near.box.items.children.filter(o=>o.visible),false)[0];if(hit)focusOn(near,near.box.items.children.indexOf(hit.object));else if(focus)unfocus()});
  // dev panel (key I): the dials, which encounter an island has, a jump to any island, copy values
  // hide the sea-bed grid (dev only, not kept): the bed still draws its plain colour and still hides what lies below it; only its lines go. The line strength is zeroed just for the bed's own draw, so the theme and colour panels keep setting it as before
  let bedOff=false;bed.onBeforeRender=()=>{if(bedOff){bedU.uLs._on=bedU.uLs.value;bedU.uLs.value=0}};bed.onAfterRender=()=>{if(bedU.uLs._on!==undefined){bedU.uLs.value=bedU.uLs._on;bedU.uLs._on=undefined}};
  let pan=null;const dials=[['toYan',10,600,5],['gap',100,3000,25],['r0',60,1000,10],['rPer',0,100,1],['plateau',1,60,1],['cliff',5,300,5],['coast',0,.5,.01],['ridgeH',0,150,2],['crag',.3,3,.05],['stacks',0,12,1],['riverW',24,160,2],['floor',-55,-8,1],['skirt',20,300,5],['draft',1,12,.5],['meander',0,.4,.01],['pool',30,200,5],['gorgeH',0,200,5],['box',.3,4,.1],['openAt',20,400,5],['itemScale',1,20,.5],['cloud',0,1,.05]];
  const sel=(attr,opts)=>'<select '+attr+' style="font:inherit;background:transparent;color:var(--ink)">'+opts.map(o=>'<option>'+o+'</option>').join('')+'</select>';
  function mk(){pan=document.createElement('div');pan.className='pnl';pan.style.left='max(16px,env(safe-area-inset-left,0px))';pan.style.right='auto';
    pan.innerHTML='<h2>session islands · draft</h2>'+
      '<div class=prow><span>go to session</span>'+sel('data-go',SESS.data.map(s=>s.n))+'<button data-goB>go</button></div>'+
      '<div class=prow><span>its encounter</span>'+sel('data-enc',SESS.encounters.concat(SESS.specials))+'<span></span></div>'+
      dials.map(([k,a,b,st])=>'<label class=trow><span>'+k+'</span><output>'+SESS[k]+'</output><input type=range min='+a+' max='+b+' step='+st+' value='+SESS[k]+' data-k='+k+'></label>').join('')+
      '<div class=prow><span>glow</span><input type=color data-c=glow value='+SESS.glow+'><span></span></div>'+
      '<div class=prow><span>hide unvisited islands</span><input type=checkbox data-hide '+(SESS.hide?'checked':'')+'><button data-forget>forget visits</button></div>'+
      '<div class=prow><span>hide sea-bed grid</span><input type=checkbox data-bedgrid '+(bedOff?'checked':'')+'><span></span></div>'+
      '<label class=trow><span>sessions attended (e.g. 1, 4, 17.1)</span><span></span><input data-att value="'+SESS.attended.join(', ')+'" style="grid-column:1/3;font:inherit;background:transparent;color:var(--ink);border:1px solid var(--line);padding:4px"></label>'+
      '<div class=pfoot><button data-copy>copy values</button></div>';
    document.body.appendChild(pan);let tm=0;const goSel=pan.querySelector('[data-go]'),encSel=pan.querySelector('[data-enc]');
    const syncEnc=()=>{encSel.value=isl[goSel.selectedIndex].enc};syncEnc();goSel.addEventListener('change',syncEnc);
    pan.addEventListener('input',e=>{const k=e.target.dataset.k;if(k){SESS[k]=+e.target.value;e.target.previousElementSibling.textContent=SESS[k];clearTimeout(tm);tm=setTimeout(build,150)}
      if(e.target.dataset.c){SESS.glow=e.target.value;glowMat.color.set(SESS.glow);haloMat.color.set(SESS.glow);lamp.color.set(SESS.glow)}});
    encSel.addEventListener('change',()=>{SESS.data[goSel.selectedIndex].enc=encSel.value;build()});
    pan.querySelector('[data-hide]').addEventListener('change',e=>{SESS.hide=e.target.checked});
    pan.querySelector('[data-bedgrid]').addEventListener('change',e=>{bedOff=e.target.checked});
    pan.querySelector('[data-att]').addEventListener('change',e=>{SESS.attended=e.target.value.split(/[ ,]+/).map(Number).filter(v=>v>0)});
    pan.querySelector('[data-forget]').addEventListener('click',()=>{visited.clear();saveVisited()});
    pan.addEventListener('click',e=>{
      if(e.target.dataset.gob!==undefined){const I=isl[goSel.selectedIndex];state.x=I.cx+riv(I,I.R*1.35);state.z=I.cz+I.R*1.35;state.h=-Math.PI/2;state.camH=state.h;state.v=0}
      if(e.target.dataset.copy!==undefined){const o={};dials.forEach(([k])=>o[k]=SESS[k]);o.glow=SESS.glow;o.hide=SESS.hide;o.enc=SESS.data.filter(s=>s.enc).map(s=>[s.n,s.enc]);const t=JSON.stringify(o);navigator.clipboard&&navigator.clipboard.writeText(t).catch(()=>{});e.target.textContent='copied';setTimeout(()=>e.target.textContent='copy values',1200);console.log('SESS',t)}});
  }
  addEventListener('keydown',e=>{if(e.code==='KeyI'&&!e.metaKey&&!e.ctrlKey&&!/INPUT|TEXTAREA|SELECT/.test((e.target||{}).tagName||'')){if(!pan)mk();else pan.style.display=pan.style.display==='none'?'block':'none'}});
})();
