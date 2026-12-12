// ---- the customiser: a screen of its own. the boat stops, slides to one side, and the camera flies to whichever part is chosen
const cz={on:false,k:0,sel:'all',tab:'hull',dAz:0,dEl:0,zm:1,init:false,vo:false,built:false,P:{c:new THREE.Vector3(),az:0,el:.3,d:50}};
const GROUPS=[['hull',['A1_bow_cap','A2a_bow_panel','A2b_upper_panel','A2c_lower_band','A4_hatch']],['box',['B1_box_front','B2_box_back']],['mast',['C1_mast','C2_mast_tip','C3_mast_tip_top']],['oars',['D1a_oar_shaft_starboard','D1b_oar_blade_starboard','D2a_oar_shaft_port','D2b_oar_blade_port']],['ropes',['E1_rope_fore_starboard','E2_rope_fore_port','E3_rope_aft_starboard','E4_rope_aft_port']]];
// where to stand for each part, in the boat's own frame: horizontal direction [along (bow is -x), across (port is +z)], elevation, distance factor
const VIEWS={all:{dir:[-.62,.78],el:.3,f:.82},
 A1_bow_cap:{dir:[-1,.3],el:.5,f:1},A2a_bow_panel:{dir:[-.5,.87],el:.2,f:1},A2b_upper_panel:{dir:[.3,1],el:.16,f:1},A2c_lower_band:{dir:[-.15,1],el:.06,f:1},
A4_hatch:{dir:[-.2,.45],el:1.12,f:1},B1_box_front:{dir:[-.85,.5],el:.8,f:1},B2_box_back:{dir:[.85,.5],el:.8,f:1},C1_mast:{dir:[-.3,1],el:.12,f:1},C2_mast_tip:{dir:[-.3,1],el:.1,f:1},C3_mast_tip_top:{dir:[-.3,1],el:.1,f:1},
 D1a_oar_shaft_starboard:{dir:[-.25,-1],el:.3,f:1},D1b_oar_blade_starboard:{dir:[-.25,-1],el:.3,f:1},D2a_oar_shaft_port:{dir:[-.25,1],el:.3,f:1},D2b_oar_blade_port:{dir:[-.25,1],el:.3,f:1},
 E1_rope_fore_starboard:{dir:[-.45,-1],el:.22,f:1},E2_rope_fore_port:{dir:[-.45,1],el:.22,f:1},E3_rope_aft_starboard:{dir:[.25,-1],el:.22,f:1},E4_rope_aft_port:{dir:[.25,1],el:.22,f:1}};
const NAMES={A1_bow_cap:'bow cap',A2a_bow_panel:'bow panel',A2b_upper_panel:'upper panel + stern horn',A2c_lower_band:'lower band',A4_hatch:'hatch',B1_box_front:'box · front side',B2_box_back:'box · back side',C1_mast:'mast',C2_mast_tip:'mast tip · lower section',C3_mast_tip_top:'mast tip · top section',D1a_oar_shaft_starboard:'starboard oar · shaft',D1b_oar_blade_starboard:'starboard oar · blade',D2a_oar_shaft_port:'port oar · shaft',D2b_oar_blade_port:'port oar · blade',
 E1_rope_fore_starboard:'fore rope · starboard',E2_rope_fore_port:'fore rope · port',E3_rope_aft_starboard:'aft rope · starboard',E4_rope_aft_port:'aft rope · port'};
const SHORT=k=>{const n=NAMES[k]||k;return n.charAt(0).toUpperCase()+n.slice(1)};
const ORDER=['all'].concat(GROUPS.flatMap(g=>g[1]));
// the one thing on screen: a profile mark that opens the menu
{const pf=document.getElementById('pf'),pm=document.getElementById('pm');
 const set=o=>{pm.hidden=!o;pf.setAttribute('aria-expanded',o)};
 pf.addEventListener('click',e=>{set(pm.hidden);e.stopPropagation()});
 pm.addEventListener('click',e=>{if(e.target.closest('button'))set(false)});
 addEventListener('pointerdown',e=>{if(!pm.hidden&&!e.target.closest('.menu'))set(false)});
 addEventListener('keydown',e=>{if(e.key==='Escape'&&!pm.hidden){set(false);pf.focus({preventScroll:true});e.stopImmediatePropagation()}},true)}
const czEl=document.getElementById('cz'),czGrid=document.getElementById('czgrid'),cuBtn=document.getElementById('cu');
const COLS=10,ROWS=13,SW=[];
for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++){const col=new THREE.Color();const l=.92-.84*r/(ROWS-1);
  if(c===0)col.setHSL(0,0,l);else{const H=[350,24,44,96,184,214,252,284,326][c-1];col.setHSL(H/360,.55+.4*Math.sin(Math.PI*r/(ROWS-1)),l)}
  SW.push(col.getHex())}
SW.forEach((hx,i)=>{const b=document.createElement('button');b.type='button';b.className='sw';b.setAttribute('role','radio');b.setAttribute('aria-checked','false');b.tabIndex=i?-1:0;b.dataset.i=i;b.dataset.hx=hx;
  b.style.background=toHex(hx);b.setAttribute('aria-label','colour '+toHex(hx));czGrid.appendChild(b)});
const allKeys=()=>PARTS.map(p=>p[0]);
const HIST=[],FUT=[];let lastApply=['',0];
function snap(){HIST.push(JSON.stringify(CUSTOM));if(HIST.length>100)HIST.shift();FUT.length=0}
function restore(str){CUSTOM=JSON.parse(str);saveParts();applyTheme(LIGHT)}
function czUndo(){if(!HIST.length)return;FUT.push(JSON.stringify(CUSTOM));restore(HIST.pop());lastApply=['',0]}
function czRedo(){if(!FUT.length)return;HIST.push(JSON.stringify(CUSTOM));restore(FUT.pop());lastApply=['',0]}
document.getElementById('czu').addEventListener('click',czUndo);document.getElementById('czd').addEventListener('click',czRedo);
function czApply(hx){const now=performance.now();if(lastApply[0]!==cz.sel||now-lastApply[1]>900)snap();lastApply=[cz.sel,now];(cz.sel==='all'?allKeys():[cz.sel]).forEach(n=>{CUSTOM[n]=hx;applyCustom(n)});saveParts();refreshPanel()}
czGrid.addEventListener('click',e=>{const b=e.target.closest('.sw');if(b)czApply(+b.dataset.hx)});
czGrid.addEventListener('keydown',e=>{const b=e.target.closest('.sw');if(!b)return;let i=+b.dataset.i,n=i;
  if(e.key==='ArrowRight')n=Math.min(SW.length-1,i+1);else if(e.key==='ArrowLeft')n=Math.max(0,i-1);else if(e.key==='ArrowDown')n=Math.min(SW.length-1,i+COLS);else if(e.key==='ArrowUp')n=Math.max(0,i-COLS);
  else if(e.key===' '||e.key==='Enter'){czApply(+b.dataset.hx);e.preventDefault();return}else return;
  e.preventDefault();e.stopPropagation();b.tabIndex=-1;const t=czGrid.children[n];t.tabIndex=0;t.focus()});
document.getElementById('czc').addEventListener('input',e=>czApply(parseInt(e.target.value.slice(1),16)));
document.getElementById('czr').addEventListener('click',()=>{snap();lastApply=['',0];(cz.sel==='all'?allKeys():[cz.sel]).forEach(n=>delete CUSTOM[n]);saveParts();applyTheme(LIGHT)});
document.getElementById('cza').addEventListener('click',()=>{snap();lastApply=['',0];CUSTOM={};saveParts();applyTheme(LIGHT)});
// little pictures of each part (just that part, bright, with the rest of the boat as a faint outline for orientation; generated lazily on first open)
const THUMB={};let thumbsBuilt=false;
function ensureThumbs(){if(thumbsBuilt||!PB.all)return;thumbsBuilt=true;try{buildThumbs()}catch(e){thumbsBuilt=false;console.error('thumbs',e)}}
function buildThumbs(){
  const hull=bob.getObjectByName('A_hull');if(!hull||!PB.all)return;bob.updateWorldMatrix(true,true);
  const inv=new THREE.Matrix4().copy(bob.matrixWorld).invert(),M=new THREE.Matrix4(),NM=new THREE.Matrix3(),V=new THREE.Vector3();
  const slice=(mesh,ranges)=>{const g=mesh.geometry,P=g.attributes.position,N=g.attributes.normal,ix=g.index;M.multiplyMatrices(inv,mesh.matrixWorld);NM.getNormalMatrix(M);
    let cnt=0;ranges.forEach(r=>cnt+=r[1]);const pos=new Float32Array(cnt*3),nor=new Float32Array(cnt*3);let k=0;
    ranges.forEach(([st,c])=>{for(let i=st;i<st+c;i++){const v=ix?ix.getX(i):i;V.fromBufferAttribute(P,v).applyMatrix4(M);pos[k*3]=V.x;pos[k*3+1]=V.y;pos[k*3+2]=V.z;
      if(N){V.fromBufferAttribute(N,v).applyMatrix3(NM).normalize();nor[k*3]=V.x;nor[k*3+1]=V.y;nor[k*3+2]=V.z}k++}});
    const o=new THREE.BufferGeometry();o.setAttribute('position',new THREE.BufferAttribute(pos,3));if(N)o.setAttribute('normal',new THREE.BufferAttribute(nor,3));else o.computeVertexNormals();return o};
  const PG={},gs=hull.geometry.groups;
  const zr=zs=>gs.filter(q=>zs.includes(q.materialIndex)).map(q=>[q.start,q.count]);
  PG.A1_bow_cap=slice(hull,zr([0]));PG.A2a_bow_panel=slice(hull,zr([1]));PG.A2b_upper_panel=slice(hull,zr([2,4]));PG.A2c_lower_band=slice(hull,zr([3]));PG.A4_hatch=slice(hull,zr([5]));
  bob.traverse(o=>{if(!o.isMesh||!o.name||o.name==='A_hull')return;if(SPLIT_DEF[o.name]){o.geometry.groups.forEach(gp=>{PG[SPLIT_DEF[o.name].keys[gp.materialIndex]]=slice(o,[[gp.start,gp.count]])})}else if(VIEWS[o.name]){const g=o.geometry;PG[o.name]=slice(o,[[0,g.index?g.index.count:g.attributes.position.count]])}});
  const keys=Object.keys(PG),PE={};keys.forEach(k=>{PE[k]=new THREE.EdgesGeometry(PG[k],30)});
  let hullGhostE=null;if(hullLodGeo){const hm=new THREE.Matrix4().multiplyMatrices(inv,hull.matrixWorld),hg=hullLodGeo.clone().applyMatrix4(hm);hullGhostE=new THREE.EdgesGeometry(hg,30);hg.dispose()}
  const W=240,H=171,tr=new THREE.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});tr.setPixelRatio(1);tr.setSize(W,H);tr.setClearColor(0x000000,0);
  const ts=new THREE.Scene(),tl=new THREE.DirectionalLight(0xffffff,1.25);ts.add(new THREE.AmbientLight(0xffffff,.42),tl);
  const solid=new THREE.MeshLambertMaterial({color:0xb9c3be,side:THREE.DoubleSide}),lineB=new THREE.LineBasicMaterial({color:0xffffff,transparent:true,opacity:.95}),lineG=new THREE.LineBasicMaterial({color:0xffffff,transparent:true,opacity:.09}),lineS=new THREE.LineBasicMaterial({color:0xffffff,transparent:true,opacity:.35});
  const ghost=new THREE.Group(),ghostL={};
  if(hullGhostE){const hl=new THREE.LineSegments(hullGhostE,lineG);ghostL._hull=hl;ghost.add(hl)}
  keys.forEach(k=>{if(!/^[ED]/.test(k)&&!(hullGhostE&&/^A/.test(k))){const l=new THREE.LineSegments(PE[k],lineG);ghostL[k]=l;ghost.add(l)}});
  const cam2=new THREE.OrthographicCamera(-1,1,1,-1,.1,400),C=new THREE.Vector3(),R=new THREE.Vector3(),U=new THREE.Vector3(),F=new THREE.Vector3(),T=new THREE.Vector3(),Cc=new THREE.Vector3(),SB=new THREE.Box3();Object.keys(PB).forEach(k=>{if(k!=='all'&&!/^D/.test(k))SB.union(PB[k])});SB.getCenter(C);
  const shoot=(k,list,withGhost)=>{
    const v=VIEWS[k]||VIEWS.all,az=Math.atan2(v.dir[1],v.dir[0]),el=/^B/.test(k)?v.el:Math.min(v.el,.55)+.12;
    const dl=new THREE.Vector3(Math.cos(el)*Math.cos(az),Math.sin(el),Math.cos(el)*Math.sin(az));
    F.copy(dl).negate();R.crossVectors(F,AY).normalize();U.crossVectors(R,F);
    const ext=(b)=>{let hu=0,hv=0;for(let i=0;i<8;i++){T.set(i&1?b.max.x:b.min.x,i&2?b.max.y:b.min.y,i&4?b.max.z:b.min.z).sub(b.getCenter(Cc));hu=Math.max(hu,Math.abs(T.dot(R)));hv=Math.max(hv,Math.abs(T.dot(U)))}return Math.max(hv,hu/(W/H))};
    const part=k==='all'?SB:PB[k];part.getCenter(Cc);const hs=ext(SB),hh=Math.max(ext(part)*(/^C[23]/.test(k)?2.4:1.4),hs*(k==='all'?1.08:/^C[23]/.test(k)?.09:.5));
    cam2.left=-hh*W/H;cam2.right=hh*W/H;cam2.top=hh;cam2.bottom=-hh;cam2.updateProjectionMatrix();
    cam2.position.copy(Cc).addScaledVector(dl,120);cam2.up.set(0,1,0);cam2.lookAt(Cc);tl.position.copy(dl).add(new THREE.Vector3(-.6,.7,.2)).normalize().multiplyScalar(100).add(Cc);
    const added=[];if(withGhost){const gr=GROUPS.find(q=>q[1].includes(k));Object.keys(ghostL).forEach(q=>{ghostL[q].visible=!(gr&&gr[0]!=='hull'&&gr[0]!=='mast'&&gr[0]!=='box'&&gr[1].includes(q));ghostL[q].material=(gr&&gr[0]==='box'&&gr[1].includes(q))?lineS:lineG});ts.add(ghost);added.push(ghost)}
    list.forEach(q=>{const m=new THREE.Mesh(PG[q],solid),l=new THREE.LineSegments(PE[q],lineB);ts.add(m,l);added.push(m,l)});
    tr.render(ts,cam2);THUMB[k]=tr.domElement.toDataURL('image/png');added.forEach(a=>ts.remove(a))};
  keys.forEach(k=>shoot(k,[k],true));shoot('all',keys,false);
  tr.forceContextLoss();tr.dispose();if(hullGhostE)hullGhostE.dispose();keys.forEach(k=>{PG[k].dispose();PE[k].dispose()});solid.dispose();lineB.dispose();lineG.dispose();lineS.dispose();
  if(cz.built)renderTabs()}
function renderTabs(){
  const tb=document.getElementById('cztabs');tb.innerHTML=GROUPS.map(g=>'<button type="button" role="tab" data-t="'+g[0]+'" aria-selected="'+(g[0]===cz.tab)+'">'+g[0].charAt(0).toUpperCase()+g[0].slice(1)+'</button>').join('');
  const g=GROUPS.find(g=>g[0]===cz.tab);
  const pbtn=(k,label)=>'<button type="button" data-k="'+k+'" aria-pressed="'+(cz.sel===k)+'" aria-label="'+label+'" title="'+label+'">'+(THUMB[k]?'<img alt="" src="'+THUMB[k]+'" width="240" height="171">':'<span>'+label+'</span>')+'</button>';
  document.getElementById('czparts').innerHTML=pbtn('all','Every part')+g[1].map(k=>pbtn(k,SHORT(k))).join('')}
document.getElementById('cztabs').addEventListener('click',e=>{const t=e.target.dataset&&e.target.dataset.t;if(t){cz.tab=t;renderTabs();const f=GROUPS.find(g=>g[0]===t)[1][0];czSelect(f)}});
document.getElementById('czparts').addEventListener('click',e=>{const b=e.target.closest('[data-k]');if(b)czSelect(b.dataset.k)});
function czSelect(k){cz.sel=k;cz.dAz=cz.dEl=0;cz.zm=1;const g=GROUPS.find(g=>g[1].includes(k));if(g)cz.tab=g[0];renderTabs();refreshPanel()}
function czSet(on){
  if(on===cz.on)return;cz.on=on;czEl.hidden=!on;cuBtn.setAttribute('aria-expanded',on);document.body.classList.toggle('czon',on);
  if(on){ensureThumbs();czSelect('all');cz.built=true;refreshPanel();const f=czEl.querySelector('[role=tab][aria-selected=true]');if(f)f.focus({preventScroll:true})}
  else{document.getElementById('pf').focus({preventScroll:true})}}
cuBtn.addEventListener('click',()=>czSet(!cz.on));
document.getElementById('czx').addEventListener('click',()=>czSet(false));
addEventListener('keydown',e=>{if(!cz.on)return;
  if(e.key==='Escape'){czSet(false);return}
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.shiftKey?czRedo():czUndo();e.preventDefault();return}
  if((e.key==='ArrowLeft'||e.key==='ArrowRight')&&(e.target===cv||e.target===document.body)){const i=ORDER.indexOf(cz.sel);czSelect(ORDER[(i+(e.key==='ArrowRight'?1:ORDER.length-1))%ORDER.length]);e.preventDefault()}});

function refreshPanel(){
  if(!cz.built)return;
  renderTabs();
  const k=cz.sel,keys=k==='all'?allKeys():[k];
  const cur=keys.map(n=>CUSTOM[n]!=null?CUSTOM[n]:defaultHex(n)),same=cur.every(v=>v===cur[0]);
  document.getElementById('czname').textContent=k==='all'?'Every part':SHORT(k);
  document.getElementById('czhex').textContent=same?toHex(cur[0]):'Mixed';
  [...czGrid.children].forEach(b=>b.setAttribute('aria-checked',same&&+b.dataset.hx===cur[0]));
  document.getElementById('czc').value=toHex(same?cur[0]:0);
  document.getElementById('czr').disabled=!keys.some(n=>CUSTOM[n]!=null);
  document.getElementById('cza').disabled=!Object.keys(CUSTOM).length;
  document.getElementById('czu').disabled=!HIST.length;document.getElementById('czd').disabled=!FUT.length}
// click the boat itself to pick a part
const RC=new THREE.Raycaster(),NDC=new THREE.Vector2();let pdn=null;
cv.addEventListener('pointerdown',e=>{pdn=[e.clientX,e.clientY,performance.now()]});
cv.addEventListener('pointerup',e=>{if(!cz.on||!pdn)return;const m=Math.hypot(e.clientX-pdn[0],e.clientY-pdn[1]),dt=performance.now()-pdn[2];pdn=null;if(m>5||dt>600)return;
  NDC.set(e.clientX/innerWidth*2-1,-(e.clientY/innerHeight*2-1));RC.setFromCamera(NDC,cam);
  const hit=RC.intersectObject(bob,true).find(h=>h.object.name);if(!hit)return;let k=hit.object.name;
  if(k==='A_hull'){const fi=hit.faceIndex*3,g=hit.object.geometry.groups.find(q=>fi>=q.start&&fi<q.start+q.count);k=g?ZN[g.materialIndex]:null;if(k==='A3_stern_horn')k='A2b_upper_panel'}
  else if(SPLIT_DEF[k]){const fi=hit.faceIndex*3,g=hit.object.geometry.groups.find(q=>fi>=q.start&&fi<q.start+q.count);k=g?SPLIT_DEF[k].keys[g.materialIndex]:null}
  if(k&&VIEWS[k])czSelect(k)});
// camera: parameters in the boat's own frame glide toward the chosen view (or back toward the chase camera on the way out)
const cV=new THREE.Vector3(),cR=new THREE.Vector3(),cU=new THREE.Vector3(),cL=new THREE.Vector3(),cC=new THREE.Vector3(),cT=new THREE.Vector3(),cQ=new THREE.Quaternion(),cK=new THREE.Vector3(),cP=new THREE.Vector3(),cI=new THREE.Vector3();
function czLayout(){const W=innerWidth,H=innerHeight;if(W<760)return{sx:0,sy:H*.2,fw:.86,fh:.36};const pw=Math.min(440,W)*.9,free=W-pw;return{sx:pw/2,sy:0,fw:Math.min(.72,free/W*.88),fh:.66}}
function czCam(dt,asp,tanV,lx,ly,lz,camT){
  cz.k+=((cz.on?1:0)-cz.k)*Math.min(1,dt*2.2);
  if(!cz.on&&cz.k<.003){cz.k=0;cz.init=false;if(cz.vo){cam.clearViewOffset();cz.vo=false}return false}
  boat.updateMatrixWorld(true);cQ.copy(boat.quaternion).invert();const P=cz.P;
  // the chase camera, written in the boat's frame
  cT.set(lx,ly,lz);cC.copy(cT);bob.worldToLocal(cC);cR.copy(camT).sub(cT);const cd=cR.length();cR.applyQuaternion(cQ);
  cI.copy(cC);const az0=Math.atan2(cR.z,cR.x),el0=Math.asin(Math.max(-1,Math.min(1,cR.y/(cd||1))));
  let dc=cC,dd=cd,del=Math.asin(Math.max(-1,Math.min(1,cR.y/(cd||1)))),daz=Math.atan2(cR.z,cR.x);
  const lay=czLayout();
  if(cz.on&&PB.all){
    const key=PB[cz.sel]?cz.sel:'all',v=VIEWS[key],b=PB[key];b.getCenter(cK);dc=cK;
    daz=Math.atan2(v.dir[1],v.dir[0])+cz.dAz;del=Math.max(-.1,Math.min(1.45,v.el+cz.dEl));
    cL.set(Math.cos(del)*Math.cos(daz),Math.sin(del),Math.cos(del)*Math.sin(daz));
    cP.copy(cL).negate();cR.crossVectors(cP,AY).normalize();cU.crossVectors(cR,cP);
    let hu=0,hv=0,hd=0;for(let i=0;i<8;i++){cT.set(i&1?b.max.x:b.min.x,i&2?b.max.y:b.min.y,i&4?b.max.z:b.min.z).sub(cK);hu=Math.max(hu,Math.abs(cT.dot(cR)));hv=Math.max(hv,Math.abs(cT.dot(cU)));hd=Math.max(hd,Math.abs(cT.dot(cL)))}
    dd=(Math.max(hv*1.12/(tanV*lay.fh),hu*1.12/(tanV*asp*lay.fw))+hd*.55)*v.f*cz.zm;dd=Math.max(dd,24)}
  if(!cz.init){P.c.copy(cI);P.az=az0;P.el=el0;P.d=cd;cz.init=true}
  const a=1-Math.exp(-dt*3.4),wa=x=>{x%=Math.PI*2;return x>Math.PI?x-2*Math.PI:x<-Math.PI?x+2*Math.PI:x};
  P.c.lerp(dc,a);P.az+=wa(daz-P.az)*a;P.el+=(del-P.el)*a;P.d+=(dd-P.d)*a;
  cT.copy(P.c);bob.localToWorld(cT);
  cL.set(Math.cos(P.el)*Math.cos(P.az),Math.sin(P.el),Math.cos(P.el)*Math.sin(P.az)).applyQuaternion(boat.quaternion);
  cam.position.copy(cT).addScaledVector(cL,P.d);if(cam.position.y<1)cam.position.y=1;cam.lookAt(cT);
  const e=cz.k*cz.k*(3-2*cz.k);cam.setViewOffset(rw,rh,-lay.sx*e,lay.sy*e,rw,rh);cz.vo=true;return true}
// theme: dark (violet-black glass on deep green) or light (pale lilac on white)
