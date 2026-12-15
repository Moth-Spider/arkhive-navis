// ---- ANIMA.maker: the creature maker's page (roadmap A7), maker.html. Loaded after src/31 to src/34 and data/creatures.js; nothing in the sea loads it.
// The Spore order (docs/creature-maker.md): start from one of FAUNA's creatures (or a kept one), pull the spine and the limbs about by their handles,
// snap parts onto the skin, paint it, try how it moves, blend it with another, and keep it on the server (api/creature-specs.js) for the sea (A8).
// Everything the maker changes is the spec, the plain data ANIMA builds from; the creature in front of you is always rebuilt from it, so what is kept
// is exactly what is seen. While a handle is dragged the body is meshed coarsely (ANIMA.coarse), and finely once it is let go.
// Ady's chimera keeps itself: her body comes from 03's numbers (FAUNA.chimera) and cannot be pulled about here; her parts, paint and manner can.
// Adds no globals: everything hangs on ANIMA.maker. The page's own words are in maker.html.
(function(A){
if(typeof THREE==='undefined'||typeof document==='undefined')return;
const M=A.maker={};
const clone=o=>JSON.parse(JSON.stringify(o)),D=180/Math.PI;
const isHex=s=>typeof s==='string'&&/^#[0-9a-f]{6}$/i.test(s);
const mixHex=(a,b,t)=>{const pa=parseInt(a.slice(1),16),pb=parseInt(b.slice(1),16);let o=0;for(const sh of [16,8,0]){const x=(pa>>sh)&255,y=(pb>>sh)&255;o|=Math.round(x+(y-x)*t)<<sh}return '#'+o.toString(16).padStart(6,'0')};
const r3=x=>Math.round(x*1000)/1000;

/* ---------- blending two creatures (plain data in, plain data out) ---------- */
// numbers and colours meet in the middle; anything only one of them has belongs to whichever side t is nearer; the spine and each limb's joints are
// first laid out at the same number of points so they can be matched point for point; parts are matched kind by kind (first eye with first eye).
const INT=new Set(['feathers','primaries','secondaries','count']);
function mix(a,b,t){
  if(a===undefined)return t>=.5&&b!==undefined?clone(b):undefined;
  if(b===undefined)return t<.5?clone(a):undefined;
  if(typeof a==='number'&&typeof b==='number')return a+(b-a)*t;
  if(isHex(a)&&isHex(b))return mixHex(a,b,t);
  if(Array.isArray(a)&&Array.isArray(b))return a.length===b.length?a.map((x,i)=>mix(x,b[i],t)):clone(t<.5?a:b);
  if(a&&b&&typeof a==='object'&&typeof b==='object'&&!Array.isArray(a)&&!Array.isArray(b)){const o={};
    for(const k of new Set([...Object.keys(a),...Object.keys(b)])){const v=mix(a[k],b[k],t);if(v!==undefined)o[k]=INT.has(k)&&typeof v==='number'?Math.round(v):v}return o}
  return clone(t<.5?a:b)}
// a line of points laid out again at n points, evenly by point number (a spine of {x,y,z,h,w}, or joints [x,y,z,r])
M.resample=function(S,n){if(S.length===n)return clone(S);const out=[];
  for(let j=0;j<n;j++){const u=n>1?j/(n-1)*(S.length-1):0,i=Math.min(S.length-2,Math.floor(u));out.push(mix(S[i],S[i+1],u-i))}return out};
M.blend=function(a,b,t){t=Math.max(0,Math.min(1,t));
  const A0=clone(a),B0=clone(b),o={};
  // the spines (only when both have one: the chimera's body is hers and is never melted with another)
  if(A0.spine&&B0.spine){const n=Math.max(A0.spine.length,B0.spine.length),sa=M.resample(A0.spine,n),sb=M.resample(B0.spine,n);
    for(const [S0,X] of [[a.spine,A0],[b.spine,B0]])for(const L of X.limbs||[])L.from=(L.from||0)*(n-1)/(S0.length-1);
    A0.spine=sa;B0.spine=sb}
  // limbs, matched in order; their joints laid out alike first
  const la=A0.limbs||[],lb=B0.limbs||[];
  if(la.length||lb.length){o.limbs=[];for(let i=0;i<Math.max(la.length,lb.length);i++){const x=la[i],y=lb[i];
    if(x&&y){const n=Math.max(x.joints.length,y.joints.length);x.joints=M.resample(x.joints,n);y.joints=M.resample(y.joints,n);
      const L=mix(x,y,t);L.claws=t<.5?!!x.claws:!!y.claws;L.mirror=t<.5?!!x.mirror:!!y.mirror;o.limbs.push(L)}
    else{const L=mix(x,y,t);if(L)o.limbs.push(L)}}}
  // parts, kind by kind
  const pa=A0.parts||[],pb=B0.parts||[],kinds=[...new Set([...pa,...pb].map(p=>p.kind))];o.parts=[];
  for(const k of kinds){const xa=pa.filter(p=>p.kind===k),xb=pb.filter(p=>p.kind===k);
    for(let i=0;i<Math.max(xa.length,xb.length);i++){const P=mix(xa[i],xb[i],t);if(P){P.kind=k;if(xa[i]&&xb[i])P.mirror=t<.5?!!xa[i].mirror:!!xb[i].mirror;o.parts.push(P)}}}
  // colours: a tag only one of them has meets the other's body colour, so a white head greys as it fades
  const ca=A0.colors||{},cb=B0.colors||{},keys=new Set([...Object.keys(ca),...Object.keys(cb)]);
  if(keys.size){o.colors={};for(const k of keys)o.colors[k]=mixHex(ca[k]||ca.body||'#ffffff',cb[k]||cb.body||'#ffffff',t)}
  for(const k of new Set([...Object.keys(A0),...Object.keys(B0)])){if(k in o||k==='name'||k==='made')continue;const v=mix(A0[k],B0[k],t);if(v!==undefined)o[k]=v}
  if(o.look&&typeof o.look.pat==='number')o.look.pat=Math.round(o.look.pat);   // a pattern is a choice, not a number between
  if(o.look&&a.look&&b.look&&a.look.pat!==b.look.pat)o.look.pat=t<.5?a.look.pat:b.look.pat;
  o.name=(a.name||'one')+' × '+(b.name||'other');o.made={blend:[a.name||'one',b.name||'other'],t:r3(t)};
  return o};
// stand it on the ground: the lowest point of the spine and limbs (less their radius) at y 0
M.toGround=function(spec){if(!spec.spine)return spec;let lo=1e9;for(const s of spec.spine)lo=Math.min(lo,s.y-s.h);
  for(const L of spec.limbs||[])for(const j of L.joints)lo=Math.min(lo,j[1]-j[3]);
  const dy=-lo;if(Math.abs(dy)<1e-3)return spec;for(const s of spec.spine)s.y=r3(s.y+dy);for(const L of spec.limbs||[])for(const j of L.joints)j[1]=r3(j[1]+dy);
  for(const s of spec.shapes||[])if(s.c)s.c[1]+=dy;return spec};
// a part put where the skin was clicked: on a spine creature as at/around/fwd (so it stays put when the body changes), on the chimera as a point and a normal
M.placeAt=function(body,part,q,n){const mir=part.mirror&&q.z<0;
  if(part.p||!body.spec.spine){part.p=[r3(q.x),r3(q.y),r3(mir?-q.z:q.z)];part.n=[r3(n.x),r3(n.y),r3(mir?-n.z:n.z)];delete part.at;delete part.around;delete part.fwd;return part}
  let best=null;for(let i=0;i<=200;i++){const t=i/200,S=A.spineAt(body,t),d=Math.hypot(q.x-S.p.x,q.y-S.p.y,q.z-S.p.z);if(!best||d<best.d)best={t,S,d}}
  const S=best.S,d=A.norm(A.sub(q,S.p)),f=A.dot(d,S.fr.X),around=Math.atan2(A.dot(d,S.fr.Z),A.dot(d,S.fr.Y))*D;
  const dt=best.t-(part.at==null?.5:part.at);part.at=r3(best.t);if(part.to!=null)part.to=r3(Math.max(0,Math.min(1,part.to+dt)));
  if(part.kind!=='beak'&&part.kind!=='tail'){part.around=Math.round(part.mirror?Math.abs(around):around);part.fwd=r3(Math.max(-.9,Math.min(.9,f)))}
  return part};
// a fresh pair of legs hung under spine point i
M.newLegs=function(spec,i){const s=spec.spine[i],w=Math.max(.6,s.w*.75),y=s.y-s.h*.5;
  return {name:'leg'+((spec.limbs||[]).length+1),from:i,mirror:true,joints:[[r3(s.x),r3(y),r3(w),r3(Math.max(.5,s.h*.45))],[r3(s.x+.5),r3(y*.55),r3(w),.6],[r3(s.x-.3),1.1,r3(w),.35],[r3(s.x+1.4),.3,r3(w),.26]]}};

/* ---------- the page ---------- */
const RANGES={at:[0,1,.01],to:[0,1,.01],around:[-180,180,1],fwd:[-1,1,.01],size:[.05,8,.01],length:[.1,14,.05],span:[1,24,.1],chord:[.5,10,.05],
  primaries:[0,20,1],secondaries:[0,24,1],notch:[0,.5,.01],feathers:[1,30,1],spread:[0,180,1],lift:[-60,90,1],width:[.1,4,.01],taper:[0,1,.01],pitch:[-90,90,1],
  hook:[0,180,1],hookStart:[0,1,.01],base:[.1,3,.01],lower:[0,1,.01],open:[0,3,.01],count:[1,20,1],growth:[0,3,.01],turns:[0,6,.05],mouth:[0,3,.01],tube:[0,3,.01],
  glass:[0,1,.01],shine:[0,1,.01],reflect:[0,3,.01],patScale:[.05,2,.01],patWidth:[0,1,.01],patStrength:[0,1,.01],
  h:[.05,6,.01],w:[.05,6,.01],r:[.05,3,.01],blend:[.1,1.5,.01],from:[0,20,.5],
  speed:[.2,2.5,.01],stride:[.3,2,.01],bounce:[0,3,.01],sway:[0,3,.01],blink:[0,3,.01],drunk:[0,1,.01]};
const SAY={at:'along the spine',to:'to',around:'round the body',fwd:'forward',size:'size',length:'length',span:'span',chord:'depth',primaries:'long feathers',secondaries:'short feathers',
  notch:'fingered tips',feathers:'feathers',spread:'spread',lift:'lift',width:'width',taper:'taper',pitch:'pitch',hook:'hook',hookStart:'hook starts',base:'base',lower:'lower jaw',
  open:'open',count:'how many',growth:'growth',turns:'turns',mouth:'mouth',tube:'tube',glass:'glass',shine:'shine',reflect:'reflect',patScale:'pattern size',patWidth:'pattern line',
  patStrength:'pattern strength',h:'height',w:'width',r:'thickness',blend:'melt',from:'hangs from point',speed:'speed',stride:'stride',bounce:'bounce',sway:'sway',blink:'blink',drunk:'stagger',
  color:'colour',patColor:'pattern colour',pupil:'pupil',pat:'pattern'};
const SKIP=new Set(['kind','p','n','bone','mirror','tag','name']);
const el=(tag,attrs,...kids)=>{const e=document.createElement(tag);for(const [k,v] of Object.entries(attrs||{}))if(k==='on')for(const [ev,f] of Object.entries(v))e.addEventListener(ev,f);else if(k in e&&k!=='list')e[k]=v;else e.setAttribute(k,v);
  for(const k of kids.flat())if(k!=null)e.append(k.nodeType?k:document.createTextNode(k));return e};

M.start=async function(o={}){
  const host=o.host||document.body,panel=o.panel||document.getElementById('panel'),say=o.status||document.getElementById('status');
  const R=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});R.setPixelRatio(Math.min(2,devicePixelRatio||1));R.outputEncoding=THREE.sRGBEncoding;R.toneMapping=THREE.ACESFilmicToneMapping;
  host.appendChild(R.domElement);R.domElement.id='view';
  const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(35,1,.5,1200);scene.background=new THREE.Color(0x000000);
  scene.environment=new THREE.PMREMGenerator(R).fromScene(new THREE.RoomEnvironment(),.04).texture;
  scene.add(new THREE.HemisphereLight(0xffffff,0x222222,.5));const sun=new THREE.DirectionalLight(0xffffff,.6);sun.position.set(20,40,30);scene.add(sun);
  const grid=new THREE.GridHelper(240,96,0x3a3a3a,0x1c1c1c);scene.add(grid);
  const ctl=new THREE.OrbitControls(cam,R.domElement);ctl.target.set(1,9,0);cam.position.set(36,22,48);ctl.enableDamping=true;ctl.dampingFactor=.12;ctl.maxDistance=260;ctl.minDistance=8;ctl.update();
  const fit=()=>{const w=host.clientWidth||innerWidth,h=host.clientHeight||innerHeight;R.setSize(w,h);cam.aspect=w/h;cam.updateProjectionMatrix()};fit();addEventListener('resize',fit);
  const S=M.state={spec:null,cur:null,motion:null,mode:'stand',wander:false,tab:'start',day:false,sel:null,part:-1,placing:false,undo:[],redo:[],kept:{},store:null,base:'eagle'};
  const status=t=>{if(say)say.textContent=t};
  const still=()=>['shape','parts','paint'].includes(S.tab);   // shaping, the creature holds its rest pose so the handles sit on it

  /* building: one at a time, the newest wish wins; coarse while dragging, fine after */
  let busy=false,want=null,waiters=[];
  M.idle=async()=>{while(raf||busy||want)await new Promise(r=>busy||want?waiters.push(r):requestAnimationFrame(()=>r()))};   // a change waits a frame (see changed) before it builds
  M.rebuild=function(coarse){want={coarse:!!coarse};if(!busy)pump();return M.idle()};
  async function pump(){busy=true;
    while(want){const w=want;want=null;const spec=clone(S.spec),t0=performance.now();let c;
      try{c=await A.creature(spec,w.coarse?{h:.45}:{})}catch(e){status('could not build: '+e.message);continue}
      if(want&&!want.coarse&&w.coarse){A.dispose(c);continue}
      swap(c);c.ms=performance.now()-t0;c.coarse=w.coarse;
      status(`${S.spec.name||'creature'}: ${c.body.bones.length} bones, ${c.mesh.geometry.attributes.position.count.toLocaleString()} points, ${c.parts.all.length} parts${w.coarse?' (rough while you pull)':''}, built in ${Math.round(c.ms)} ms`)}
    busy=false;const ws=waiters;waiters=[];ws.forEach(r=>r())}
  function swap(c){if(S.cur){scene.remove(S.cur.group);A.dispose(S.cur)}S.cur=c;scene.add(c.group);startMotion();handles()}
  function startMotion(){const c=S.cur;if(!c)return;if(S.spec)c.spec.character=clone(S.spec.character||{});S.motion=A.motion(c);c.group.position.set(0,0,0);c.group.rotation.set(0,0,0);A.rest(c);
    if(!still())S.motion.set({mode:S.mode,inPlace:!S.wander})}
  const lookOf=spec=>{const l=Object.assign({vertexColors:true,pat:0,patScale:.54,patWidth:.2,patColor:'#000000'},spec.look||{});l.vertexColors=true;return l};
  M.relook=function(){const c=S.cur;if(!c)return;const old=c.mesh.material;c.mesh.material=A.look(lookOf(S.spec));old.dispose();c.spec.look=clone(S.spec.look||{})};
  M.redress=function(){const c=S.cur;if(!c)return;for(const p of c.parts.all){p.parent&&p.parent.remove(p);p.traverse(x=>{x.geometry&&x.geometry.dispose();x.material&&x.material.dispose()})}
    A.rest(c);c.spec=clone(S.spec);c.parts=A.dress(c);startMotion()};
  // what a change needs: the look alone, the hard parts hung again, or the body built again
  let pend=null,pendFine=false,raf=0;
  function changed(what,fine){const rank={none:0,look:1,dress:2,body:3};if(!pend||rank[what]>rank[pend])pend=what;pendFine=pendFine||!!fine;if(!raf)raf=requestAnimationFrame(flush)}
  function flush(){raf=0;const w=pend,f=pendFine;pend=null;pendFine=false;if(w==='look')M.relook();else if(w==='dress')M.redress();else if(w==='body')M.rebuild(!f)}
  // undo: a snapshot of the spec at each finished change
  function commit(){const s=JSON.stringify(S.spec);if(S.undo[S.undo.length-1]!==s){S.undo.push(s);if(S.undo.length>80)S.undo.shift();S.redo=[]}}
  M.undo=()=>{if(S.undo.length<2)return;S.redo.push(S.undo.pop());S.spec=JSON.parse(S.undo[S.undo.length-1]);S.sel=null;M.rebuild();draw()};
  M.redoIt=()=>{if(!S.redo.length)return;const s=S.redo.pop();S.undo.push(s);S.spec=JSON.parse(s);S.sel=null;M.rebuild();draw()};
  addEventListener('keydown',e=>{if(e.target.closest&&e.target.closest('input,select,textarea'))return;if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();e.shiftKey?M.redoIt():M.undo()}});

  // opening a creature
  M.open=async function(spec,o2={}){S.spec=clone(spec);S.sel=null;S.part=-1;S.placing=false;if(!o2.keepHistory){S.undo=[];S.redo=[]}commit();draw();await M.rebuild()};
  M.load=name=>M.open(FAUNA.starts[name]?FAUNA.starts[name]():S.kept[name].spec);

  /* handles: the spine's points and the limbs' joints, pulled about in 3D */
  const hg=new THREE.Group();hg.renderOrder=10;scene.add(hg);
  const hMat=(c,o)=>new THREE.MeshBasicMaterial({color:c,depthTest:false,transparent:true,opacity:o});
  const mSpine=hMat(0xffffff,.9),mJoint=hMat(0xaaaaaa,.9),mSel=hMat(0xffffff,1),mRing=hMat(0xffffff,.15),lMat=new THREE.LineBasicMaterial({color:0xffffff,depthTest:false,transparent:true,opacity:.5});
  const ball=new THREE.SphereGeometry(1,16,12);
  function handles(){while(hg.children.length){const c=hg.children.pop();if(c.isLine)c.geometry.dispose()}
    const sp=S.spec;if(S.tab!=='shape'||!sp||!sp.spine)return;
    const add=(p,r,kind,i,j)=>{const sel=S.sel&&S.sel.kind===kind&&S.sel.i===i&&S.sel.j===j,m=new THREE.Mesh(ball,sel?mSel:kind==='spine'?mSpine:mJoint);
      m.position.set(p[0],p[1],p[2]);m.scale.setScalar(sel?r*1.5:r);m.renderOrder=11;m.userData={kind,i,j};hg.add(m);if(sel){const ring=new THREE.Mesh(ball,mRing);ring.position.copy(m.position);ring.scale.setScalar(r*2.6);ring.renderOrder=10;hg.add(ring)}};
    const line=pts=>{const g=new THREE.BufferGeometry().setFromPoints(pts.map(p=>new THREE.Vector3(p[0],p[1],p[2])));const l=new THREE.Line(g,lMat);l.renderOrder=10;hg.add(l)};
    line(sp.spine.map(s=>[s.x,s.y,s.z||0]));sp.spine.forEach((s,i)=>add([s.x,s.y,s.z||0],.42,'spine',i));
    (sp.limbs||[]).forEach((L,i)=>{line(L.joints);L.joints.forEach((j,k)=>add(j,.32,'joint',i,k));if(L.mirror)line(L.joints.map(j=>[j[0],j[1],-j[2]]))})}
  const ray=new THREE.Raycaster(),mouse=new THREE.Vector2(),plane=new THREE.Plane(),hit=new THREE.Vector3();let drag=null;
  const aim=e=>{const r=R.domElement.getBoundingClientRect();mouse.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(mouse,cam)};
  R.domElement.addEventListener('pointerdown',e=>{aim(e);
    if(S.placing&&S.cur){const h=ray.intersectObject(S.cur.mesh,false)[0];if(h){const q=S.cur.mesh.worldToLocal(h.point.clone()),n=h.face?h.face.normal.clone():new THREE.Vector3(0,1,0);
        M.placeAt(S.cur.body,S.spec.parts[S.part],q,n);S.placing=false;status('the '+S.spec.parts[S.part].kind+' is on');commit();changed(A.SOFT[S.spec.parts[S.part].kind]?'body':'dress',true);draw()}return}
    const h=ray.intersectObjects(hg.children.filter(c=>c.isMesh&&c.userData.kind),false)[0];if(!h)return;
    S.sel=h.object.userData;drag={o:h.object};ctl.enabled=false;R.domElement.setPointerCapture(e.pointerId);
    plane.setFromNormalAndCoplanarPoint(cam.getWorldDirection(new THREE.Vector3()).negate(),h.object.position);draw();handles()});
  R.domElement.addEventListener('pointermove',e=>{if(!drag)return;aim(e);if(!ray.ray.intersectPlane(plane,hit))return;M.moveHandle(S.sel,{x:hit.x,y:hit.y,z:hit.z},true)});
  R.domElement.addEventListener('pointerup',()=>{if(!drag)return;drag=null;ctl.enabled=true;commit();changed('body',true)});
  // a handle moved (by the mouse, or by a test): the spine keeps its own sideways place, so the body stays even; a joint goes where it is put
  M.moveHandle=function(sel,p,rough){const sp=S.spec;if(sel.kind==='spine'){const s=sp.spine[sel.i];s.x=r3(p.x);s.y=r3(Math.max(0,p.y))}
    else{const j=sp.limbs[sel.i].joints[sel.j];j[0]=r3(p.x);j[1]=r3(Math.max(0,p.y));j[2]=r3(sp.limbs[sel.i].mirror?Math.max(0,p.z):p.z)}
    handles();if(rough)changed('body',false);else{commit();changed('body',true)}};

  /* the panel */
  const tabs=[['start','Start'],['shape','Shape'],['parts','Parts'],['paint','Paint'],['try','Try it'],['blend','Blend'],['keep','Keep']];
  const head=el('nav',{className:'tabs'}),body=el('div',{className:'body'});panel.append(head,body);
  M.tab=t=>{if(t==='blend'&&S.tab!=='blend'&&S.blend)S.blend.snap=null;S.tab=t;S.placing=false;draw();handles();if(S.cur){startMotion()}};
  const slider=(obj,key,o={})=>{const rg=o.range||RANGES[key]||[Math.min(0,(obj[key]||0)*2),Math.max(1,(obj[key]||1)*2),.01],v=obj[key]==null?(o.def!=null?o.def:rg[0]):obj[key];
    const num=el('span',{className:'num'},String(r3(v)));
    const inp=el('input',{type:'range',min:rg[0],max:rg[1],step:rg[2],value:v,on:{input:()=>{obj[key]=Number(inp.value);num.textContent=String(r3(obj[key]));o.live&&o.live();changed(o.need||'body',false)},
      change:()=>{commit();changed(o.need||'body',true);o.after&&o.after()}}});
    return el('label',{className:'row'},el('span',{className:'k'},o.label||SAY[key]||key),inp,num)};
  const colour=(obj,key,o={})=>{const inp=el('input',{type:'color',value:isHex(obj[key])?obj[key]:(o.def||'#ffffff'),on:{input:()=>{obj[key]=inp.value;changed(o.need||'body',false)},change:()=>{commit();changed(o.need||'body',true)}}});
    return el('label',{className:'row'},el('span',{className:'k'},o.label||SAY[key]||key),inp,el('span',{className:'num'},''))};
  const check=(obj,key,label,need,after)=>{const inp=el('input',{type:'checkbox',checked:!!obj[key],on:{change:()=>{obj[key]=inp.checked;commit();changed(need||'body',true);after&&after()}}});
    return el('label',{className:'row'},el('span',{className:'k'},label),inp,el('span',{className:'num'},''))};
  const btn=(t,f,cls)=>el('button',{className:cls||'',on:{click:f}},t);
  const note=t=>el('p',{className:'note'},t);
  const h3=t=>el('h3',{},t);
  const pick=(opts,val,f)=>{const s=el('select',{on:{change:()=>f(s.value)}},...opts.map(([v,t])=>el('option',{value:v},t)));s.value=val;return s};
  const startNames=()=>Object.keys(FAUNA.starts);
  const allNames=()=>[...startNames().map(n=>[n,n]),...Object.values(S.kept).map(c=>['kept:'+c.id,c.name+' (kept)'])];
  const specOf=v=>v==='this'?clone(S.spec):v.startsWith('kept:')?clone(S.kept[v.slice(5)].spec):FAUNA.starts[v]();

  function draw(){head.replaceChildren(...tabs.map(([k,t])=>el('button',{className:k===S.tab?'on':'',on:{click:()=>M.tab(k)}},t)));
    const sp=S.spec,out=[];if(!sp){body.replaceChildren();return}
    const T=S.tab;
    if(T==='start'){out.push(h3('Start from'),note('One of the starting points (FAUNA), or one you kept. Then pull it about in Shape, add parts, paint it, try it, blend it, keep it.'),
        el('div',{className:'grid'},...startNames().map(n=>btn(n,()=>{S.base=n;M.load(n)},S.spec&&S.spec.name===n?'on':''))),
        el('div',{className:'grid'},...Object.values(S.kept).map(c=>btn(c.name,()=>M.open(c.spec)))),
        h3('Or'),el('div',{className:'grid'},btn('Surprise me',()=>M.surprise()),btn('Open a file…',()=>file.click())),
        note('Surprise me blends two of them at random and gives the result a nudge. Ady\'s chimera keeps her own body; she joins blends with her parts, paint and manner.'))}
    if(T==='shape'){out.push(h3('Shape'));
      if(!sp.spine){out.push(note('This is Ady\'s chimera: her body is made from 03\'s numbers and is locked here, so it always stays hers. Her parts, paint and manner can change (Parts, Paint, Try it). To shape a body, start from another creature, or blend with her.'))}
      else{out.push(note('Drag the white points (the spine, tail to head) and the grey ones (the limbs\' joints; a pair moves together). Click one to change its size below. Ctrl+Z undoes.'));
        const sel=S.sel;
        if(sel&&sel.kind==='spine'&&sp.spine[sel.i]){const s=sp.spine[sel.i];out.push(el('div',{className:'box'},el('b',{},`spine point ${sel.i+1} of ${sp.spine.length}`),slider(s,'h',{live:handles}),slider(s,'w',{live:handles}),
          el('div',{className:'grid'},btn('add a point after',()=>{const i=sel.i,a=sp.spine[i],b=sp.spine[i+1],c=b?mix(a,b,.5):{x:r3(a.x+(a.x-sp.spine[i-1].x)),y:a.y,z:a.z||0,h:a.h*.8,w:a.w*.8};
              sp.spine.splice(i+1,0,c);for(const L of sp.limbs||[])if(L.from>i)L.from+=1;S.sel={kind:'spine',i:i+1};commit();changed('body',true);draw();handles()}),
            btn('remove it',()=>{if(sp.spine.length<=3)return status('a spine needs at least 3 points');const i=sel.i;sp.spine.splice(i,1);for(const L of sp.limbs||[])if(L.from>i)L.from=Math.max(0,L.from-1);
              S.sel=null;commit();changed('body',true);draw();handles()}))))}
        if(sel&&sel.kind==='joint'&&sp.limbs[sel.i]){const L=sp.limbs[sel.i],j=L.joints[sel.j],jo={r:j[3]};
          out.push(el('div',{className:'box'},el('b',{},`${L.name}, joint ${sel.j+1} of ${L.joints.length}`),slider(jo,'r',{live:()=>{j[3]=jo.r;handles()}}),
            slider(L,'from',{range:[0,sp.spine.length-1,.5]}),check(L,'mirror','a pair','body',handles),check(L,'claws','claws'),
            el('div',{className:'grid'},btn('add a joint',()=>{const a=L.joints[sel.j],b=L.joints[sel.j+1]||L.joints[sel.j-1];L.joints.splice(sel.j+1,0,mix(a,b,.5));commit();changed('body',true);draw();handles()}),
              btn('remove joint',()=>{if(L.joints.length<=2)return status('a limb needs 2 joints');L.joints.splice(sel.j,1);S.sel=null;commit();changed('body',true);draw();handles()}),
              btn('remove limb',()=>{sp.limbs.splice(sel.i,1);S.sel=null;commit();changed('body',true);draw();handles()}))))}
        out.push(h3('The whole body'),slider(sp,'blend',{def:.6}),
          el('div',{className:'grid'},btn('add a pair of legs',()=>{sp.limbs=sp.limbs||[];const i=S.sel&&S.sel.kind==='spine'?S.sel.i:Math.floor(sp.spine.length/2);sp.limbs.push(M.newLegs(sp,i));
              S.sel={kind:'joint',i:sp.limbs.length-1,j:0};commit();changed('body',true);draw();handles()}),
            btn('stand on the ground',()=>{M.toGround(sp);commit();changed('body',true);handles()}),btn('undo',M.undo),btn('redo',M.redoIt)),
          note('Legs are limbs whose last joint is near the ground (under 1.5); they walk. Other limbs are carried.'))}}
    if(T==='parts'){out.push(h3('Parts'),note('Hard parts (eyes, beaks, horns, wings, tails, shells, claws) hang on the bones; soft ones (comb, wattle, ear, ridge, bulge) melt into the skin.'));
      const kinds=Object.keys(A.PART_DEFAULTS);let kind='eye';
      out.push(el('div',{className:'grid'},pick(kinds.map(k=>[k,k]),kind,v=>kind=v),btn('add',()=>{const p=A.part(kind);if(!sp.spine){p.p=[2,14,0];p.n=[0,1,0];p.bone=kind==='tail'?'rump':'body';delete p.at;delete p.around;delete p.fwd}
          if(kind==='claws')for(const L of sp.limbs||[])L.claws=true;
          sp.parts=sp.parts||[];sp.parts.push(p);S.part=sp.parts.length-1;S.placing=kind!=='claws';commit();changed(A.SOFT[kind]||kind==='claws'?'body':'dress',true);draw();if(S.placing)status('click on the body to put the '+kind+' there')})));
      out.push(el('div',{className:'list'},...(sp.parts||[]).map((p,i)=>btn(p.kind+(p.mirror?' ×2':'')+(p.tag?' ('+p.tag+')':''),()=>{S.part=i;S.placing=false;draw()},i===S.part?'on':''))));
      const p=(sp.parts||[])[S.part];
      if(p){const need=A.SOFT[p.kind]?'body':'dress',keys=[...new Set([...Object.keys(A.PART_DEFAULTS[p.kind]||{}),...Object.keys(p)])].filter(k=>!SKIP.has(k));
        if(!keys.includes('color'))keys.push('color');
        const rows=keys.map(k=>k==='pat'?el('label',{className:'row'},el('span',{className:'k'},'pattern'),pick(Object.entries(A.PATTERNS).map(([n,v])=>[v,n]),p.pat||0,v=>{p.pat=Number(v);commit();changed(need,true)}),el('span',{className:'num'},''))
          :isHex(p[k])||k==='color'||k==='patColor'||k==='pupil'?colour(p,k,{need,def:'#000000'}):typeof p[k]==='number'||typeof (A.PART_DEFAULTS[p.kind]||{})[k]==='number'?slider(p,k,{need,def:(A.PART_DEFAULTS[p.kind]||{})[k]}):null).filter(Boolean);
        out.push(el('div',{className:'box'},el('b',{},p.kind),('at' in p||'p' in p)&&p.kind!=='claws'?btn(S.placing?'click on the body…':'put it where I click',()=>{S.placing=!S.placing;draw();status(S.placing?'click on the body':'')},S.placing?'on':''):null,
          'mirror' in p||A.PART_DEFAULTS[p.kind]&&'mirror' in A.PART_DEFAULTS[p.kind]?check(p,'mirror','a pair',need):null,...rows,
          el('div',{className:'grid'},btn('copy it',()=>{sp.parts.push(clone(p));S.part=sp.parts.length-1;commit();changed(need,true);draw()}),btn('remove it',()=>{sp.parts.splice(S.part,1);S.part=-1;commit();changed(need,true);draw()}))))}}
    if(T==='paint'){out.push(h3('Paint'));
      if(sp.spine){sp.colors=sp.colors||{};const tags=new Set(['body','limb',...Object.keys(sp.colors),...(sp.spineTags||[]).map(r=>r.tag),...(sp.parts||[]).filter(p=>p.tag).map(p=>p.tag)]);
        out.push(note('The skin, by where it is: the body, the limbs, and any part of the spine given its own name (a head).'),...[...tags].map(t=>colour(sp.colors,t,{label:t,def:t==='limb'?'#000000':'#ffffff'})));
        for(const r of sp.spineTags||[])out.push(slider(r,'from',{label:r.tag+' from',range:[0,1,.01]}));
        out.push(el('div',{className:'grid'},btn('a head of its own colour',()=>{sp.spineTags=sp.spineTags||[];if(!sp.spineTags.some(r=>r.tag==='head'))sp.spineTags.push({from:.8,tag:'head'});sp.colors.head=sp.colors.head||'#ffffff';commit();changed('body',true);draw()})))}
      else out.push(note('Her colours are 03\'s (Ady\'s), painted as 03 paints them. The pattern and the glass below are the maker\'s and can change.'));
      sp.look=sp.look||{};const L=sp.look;
      out.push(h3('The skin\'s look'),el('label',{className:'row'},el('span',{className:'k'},'pattern'),pick(Object.entries(A.PATTERNS).map(([n,v])=>[v,n]),L.pat||0,v=>{L.pat=Number(v);commit();changed('look',true)}),el('span',{className:'num'},'')),
        colour(L,'patColor',{need:'look',def:'#000000'}),slider(L,'patScale',{need:'look',def:.54}),slider(L,'patWidth',{need:'look',def:.2}),slider(L,'patStrength',{need:'look',def:1}),
        slider(L,'glass',{need:'look',def:1}),slider(L,'shine',{need:'look',def:.63}),slider(L,'reflect',{need:'look',def:2}),
        note('Glass 1 is the chimera\'s: you see light through her. 0 is solid, as the eagle is.'))}
    if(T==='try'){const ch=sp.character=sp.character||{};
      out.push(h3('Try it'),el('div',{className:'grid'},...['stand','walk','fly','sleep'].map(m=>btn(m,()=>{S.mode=m;S.motion&&S.motion.set({mode:m});draw()},S.mode===m?'on':''))),
        check(S,'wander','walk about','none',()=>startMotion()),check(S,'day','day','none',()=>M.day(S.day)),
        S.motion&&!S.motion.canFly?note('No wings, so it walks when asked to fly.'):S.motion&&S.motion.soar?note('Its wings are wider than it is long, so it soars on still wings with the odd beat.'):null,
        h3('Its manner'),...['speed','stride','bounce','sway','blink','drunk'].map(k=>slider(ch,k,{def:k==='drunk'?0:1,need:'none',live:startMotion})),
        note('Nothing is keyframed: the steps come from its legs\' length, the gait from how many there are, the flight from its wings.'))}
    if(T==='blend'){S.blend=S.blend||{a:'this',b:'grazer',t:.5};const bl=S.blend;if(!bl.snap)bl.snap=clone(sp);let base=null;
      const of=v=>v==='this'?clone(bl.snap):specOf(v);
      const go=fine=>{base=base||{a:of(bl.a),b:of(bl.b)};S.spec=M.toGround(M.blend(base.a,base.b,bl.t));if(fine){commit();base=null}changed('body',fine)};
      out.push(h3('Blend'),note('Two creatures met in the middle: the spines and limbs point for point, the parts kind by kind, colours and manner mixed. Slide to choose how much of each.'),
        el('label',{className:'row'},el('span',{className:'k'},'one'),pick([['this','the one you had'],...allNames()],bl.a,v=>{bl.a=v}),el('span',{className:'num'},'')),
        el('label',{className:'row'},el('span',{className:'k'},'the other'),pick(allNames(),bl.b,v=>{bl.b=v}),el('span',{className:'num'},'')),
        (()=>{const num=el('span',{className:'num'},String(bl.t)),inp=el('input',{type:'range',min:0,max:1,step:.01,value:bl.t,on:{input:()=>{bl.t=Number(inp.value);num.textContent=bl.t.toFixed(2);go(false)},change:()=>go(true)}});
          return el('label',{className:'row'},el('span',{className:'k'},'how much'),inp,num)})(),
        el('div',{className:'grid'},btn('blend in a third',()=>{bl.snap=clone(S.spec);bl.a='this';bl.t=.5;draw()})),
        note('"The one you had" is the creature as it was when you came to Blend. To blend in a third, press the button: the blend becomes "the one you had". Ady\'s chimera never melts her body: past halfway the other\'s body takes over.'))}
    if(T==='keep'){const name=el('input',{type:'text',value:sp.name||'',maxLength:40,placeholder:'a name'});
      out.push(h3('Keep'),note(S.store==='blob'?'Kept creatures are saved on the server, for both of you and for the sea (A8). Nothing about you is saved, only the creature and its name.':S.store==='local-file'?'Kept in a file on this computer (the dev server\'s, git-ignored).':'The server store is not set up here, so creatures are kept in this browser only. Download a file to be safe.'),
        el('div',{className:'grid'},name,btn('keep it',async()=>{sp.name=name.value.trim()||sp.name||'creature';await M.keep(sp.name);draw()})),
        h3('Kept'),el('div',{className:'list'},...Object.values(S.kept).map(c=>el('div',{className:'kept'},el('span',{},c.name),btn('open',()=>M.open(c.spec)),btn('let go',async()=>{await M.letGo(c.id);draw()})))),
        h3('As a file'),el('div',{className:'grid'},btn('download',()=>{const a=el('a',{href:URL.createObjectURL(new Blob([JSON.stringify(S.spec,null,1)],{type:'application/json'})),download:(sp.name||'creature').replace(/[^a-z0-9]+/gi,'-')+'.json'});a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)}),btn('open a file…',()=>file.click())))}
    body.replaceChildren(...out.filter(Boolean))}
  const file=el('input',{type:'file',accept:'.json,application/json',style:'display:none',on:{change:async()=>{const f=file.files[0];if(!f)return;try{const s=JSON.parse(await f.text());if(!s.spine&&!s.from)throw new Error('no body in it');await M.open(s)}catch(e){status('could not open that file: '+e.message)}file.value=''}}});
  panel.append(file);

  /* keeping: the server first (api/creature-specs.js), this browser if there is no store */
  const API='/api/creature-specs',LS='anima.kept';
  const localKept=()=>{try{return JSON.parse(localStorage.getItem(LS)||'{}')}catch(_){return {}}};
  M.fetchKept=async function(){let j=null;try{const r=await fetch(API,{cache:'no-store'});j=await r.json()}catch(_){}
    if(j&&j.ok&&(j.store==='blob'||j.store==='local-file')){S.store=j.store;S.kept=j.creatures||{}}else{S.store='browser';S.kept=localKept()}};
  const idOf=n=>n.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,40)||'creature';
  M.keep=async function(name){const spec=clone(S.spec);spec.name=name;delete spec.h;
    if(S.store==='blob'||S.store==='local-file'){try{const r=await fetch(API,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'save',creature:{name,spec}})}),j=await r.json();
        if(!j.ok)throw new Error(j.error||r.status);S.kept=j.creatures;status('kept: '+name);return true}catch(e){status('could not keep it: '+e.message);return false}}
    const k=localKept(),id=idOf(name);k[id]={id,name,spec,updatedAt:new Date().toISOString()};localStorage.setItem(LS,JSON.stringify(k));S.kept=k;status('kept in this browser: '+name);return true};
  M.letGo=async function(id){if(S.store==='blob'||S.store==='local-file'){const r=await fetch(API,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'remove',id})}),j=await r.json();if(j.ok)S.kept=j.creatures;return}
    const k=localKept();delete k[id];localStorage.setItem(LS,JSON.stringify(k));S.kept=k};

  /* a surprise: two of them blended at random, nudged */
  M.surprise=function(seed){let s=seed==null?Math.random()*1e9|0:seed;const rnd=()=>(s=(s*1664525+1013904223)>>>0)/4294967296;
    const names=[...startNames().filter(n=>n!=='chimera'),...Object.keys(S.kept).map(k=>'kept:'+k)],a=names[Math.floor(rnd()*names.length)];let b=a;while(b===a&&names.length>1)b=names[Math.floor(rnd()*names.length)];
    const sp=M.blend(specOf(a),specOf(b),.25+rnd()*.5);
    if(sp.spine){const k=.8+rnd()*.45;for(const p of sp.spine){p.h=r3(p.h*(.85+rnd()*.3)*k);p.w=r3(p.w*(.85+rnd()*.3)*k)}}
    for(const p of sp.parts||[])for(const key of ['size','length','span','spread'])if(typeof p[key]==='number')p[key]=r3(p[key]*(.8+rnd()*.45));
    sp.name='surprise';return M.open(M.toGround(sp))};

  M.day=function(d){S.day=d;A.setDay(d);scene.background.set(d?0xf2f2f2:0x000000);grid.material.color&&grid.material.color.set(d?0xbbbbbb:0x3a3a3a);document.body.classList.toggle('day',d)};

  /* the loop */
  let last=performance.now();M.loop=true;
  function frame(){if(M.loop)requestAnimationFrame(frame);const now=performance.now(),dt=Math.min(.05,(now-last)/1000);last=now;
    const c=S.cur;if(c&&S.motion){if(still()){c.group.position.set(0,0,0);c.group.rotation.set(0,0,0)}else{S.motion.step(dt);if(S.wander){ctl.target.lerp(new THREE.Vector3(c.group.position.x,8+c.group.position.y,c.group.position.z),Math.min(1,dt*2))}}}
    ctl.update();R.render(scene,cam)}
  // a still picture for checks and for the docs: the creature at rest or a moment into a motion, from a fixed place
  M.shot=function(view,mode,t){const c=S.cur;if(c&&S.motion){A.rest(c);c.group.position.set(0,0,0);c.group.rotation.set(0,0,0);if(mode){S.motion.set({mode,inPlace:true});S.motion.time(t||0)}}
    const V={side:[0,11,62,8],threeq:[36,20,44,8]}[view||'threeq'],y=c?c.group.position.y:0;cam.position.set(V[0],V[1]+y,V[2]);ctl.target.set(0,V[3]+y,0);ctl.update();R.render(scene,cam);return R.domElement.toDataURL('image/png')};
  M.R=R;M.scene=scene;M.cam=cam;M.controls=ctl;M.draw=draw;M.handles=handles;M.changed=changed;M.commit=commit;

  await M.fetchKept();
  const first=(location.hash||'').slice(1);
  await M.open(FAUNA.starts[first]?FAUNA.starts[first]():S.kept[first]?S.kept[first].spec:FAUNA.starts.eagle());
  if(!o.noLoop)frame();
  M.ready=true;return M};
})(ANIMA);
