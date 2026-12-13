/* 11: the Arkhive's isles (draft, to push against).
   Each session of the London Arkhive becomes a small glass islet on the sea, read from
   the MANGO website's Supabase database. Read-only: nothing is written, nothing about the
   person playing is sent, and the view it reads has no names in it (see docs/arkhive-data.md).
   If the live read fails, it uses the snapshot in assets/arkhive-isles.json.
   The isles are placed with MANGO's own chart: MANGO's origin sits on the boat's start and
   MANGO's Yanartas sits on our Yanartas (ISL), so the layout follows ISL.z if Ady moves it. */
const ARK={
  url:'https://mncjlfcnpnpwbrxfozsa.supabase.co',
  key:'sb_publishable_JeZ4S5ojspGgvSzLutkcsQ_X7RMNmnV', // public by design: it can only read what the database lets anyone read
  view:'sea_isles',snap:'assets/arkhive-isles.json',wait:6000,
  r0:16,rk:2,h:10,lab:70, // islet radius, extra radius per record, height above the sea, label width
  skip:['yanartas'],src:'none',n:0
};
const arkIsles=new THREE.Group();arkIsles.name='arkhive isles';S.add(arkIsles);
const arkMat=new THREE.MeshPhysicalMaterial({color:0x000000,metalness:0,roughness:.08,transmission:1,thickness:12,ior:1.5,attenuationColor:new THREE.Color(0x4a12a0),attenuationDistance:40,specularIntensity:1,envMapIntensity:.9,clearcoat:.15,flatShading:true});
const arkGeo=new THREE.IcosahedronGeometry(1,1);

function arkOk(r){return r&&Number.isFinite(+r.pos_x)&&Number.isFinite(+r.pos_z)}
async function arkRead(){
  const cols='number,date,date_label,kind,themes,pos_x,pos_z,is_next,record_count';
  try{
    const ac=new AbortController(),t=setTimeout(()=>ac.abort(),ARK.wait);
    const res=await fetch(ARK.url+'/rest/v1/'+ARK.view+'?select='+cols+'&limit=500',{headers:{apikey:ARK.key},signal:ac.signal});
    clearTimeout(t);
    if(res.ok){const rows=(await res.json()).filter(arkOk);if(rows.length){ARK.src='live';return rows}}
    console.info('arkhive isles: live read gave',res.status,'- using the snapshot');
  }catch(e){console.info('arkhive isles: live read failed - using the snapshot')}
  try{const res=await fetch(ARK.snap);const rows=((await res.json()).isles||[]).filter(arkOk);ARK.src='snapshot';return rows}
  catch(e){console.warn('arkhive isles: no snapshot either');return []}
}

/* MANGO chart (x,z) to the sea: turn and scale so MANGO's Yanartas lands on ISL */
function arkMap(rows){
  const y=rows.find(r=>r.kind==='yanartas');
  if(!y||!(Math.hypot(+y.pos_x,+y.pos_z)>0))return (x,z)=>({x,z});
  const a=Math.atan2(ISL.z,ISL.x)-Math.atan2(+y.pos_z,+y.pos_x),k=Math.hypot(ISL.x,ISL.z)/Math.hypot(+y.pos_x,+y.pos_z);
  const c=Math.cos(a)*k,s=Math.sin(a)*k;
  return (x,z)=>({x:x*c-z*s,z:x*s+z*c});
}

const ARKMON=['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'];
function arkText(r){
  const d=/^\d{4}-\d{2}-\d{2}$/.test(r.date||'')?(+r.date.slice(8))+' '+ARKMON[+r.date.slice(5,7)-1]+' '+r.date.slice(0,4):String(r.date_label||'');
  return (r.number?r.number+' · ':'')+d.toLowerCase();
}
function arkLabel(text){
  const cv=document.createElement('canvas'),g=cv.getContext('2d');cv.width=512;cv.height=96;
  g.font='500 44px ui-monospace,SFMono-Regular,Menlo,Consolas,monospace';g.fillStyle='#e3efe8';g.textAlign='center';g.textBaseline='middle';
  g.lineWidth=8;g.strokeStyle='rgba(4,17,12,.75)';g.strokeText(text.slice(0,24),256,48);g.fillText(text.slice(0,24),256,48);
  const tx=new THREE.CanvasTexture(cv);tx.anisotropy=4;
  const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:tx,transparent:true,depthWrite:false,opacity:.85}));
  sp.scale.set(ARK.lab,ARK.lab*96/512,1);return sp;
}

function arkPlace(rows){
  const at=arkMap(rows);let n=0;
  for(const r of rows){
    if(ARK.skip.includes(r.kind))continue;
    const p=at(+r.pos_x,+r.pos_z),dx=p.x-ISL.x,dz=p.z-ISL.z,dd=Math.hypot(dx,dz)||1;
    if(dd<ISL.R+60){p.x=ISL.x+dx/dd*(ISL.R+60);p.z=ISL.z+dz/dd*(ISL.R+60);console.info('arkhive isles: moved',arkText(r),'to the shore of Yanartas')} /* never on the island itself */
    const rad=ARK.r0+ARK.rk*Math.min(20,Math.max(0,+r.record_count||0));
    const m=new THREE.Mesh(arkGeo,arkMat);m.scale.set(rad,ARK.h*1.6,rad);m.position.set(p.x,-ARK.h*.6,p.z);
    m.userData.arkhive={number:r.number,date:r.date,kind:r.kind,themes:r.themes,records:r.record_count};
    const lb=arkLabel(arkText(r));lb.position.set(p.x,ARK.h+18,p.z);
    arkIsles.add(m,lb);n++;
  }
  ARK.n=n;console.info('arkhive isles:',n,'isles from the',ARK.src);
}
arkRead().then(arkPlace);
