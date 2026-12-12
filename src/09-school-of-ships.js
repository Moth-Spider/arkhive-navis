// ---- the school: seven ships, one per colour of the spectrum ----
const RAINBOW=[0xff2d2d,0xff8c1a,0xffe01a,0x2fe06b,0x2f8cff,0x4a35e8,0xb43cff];
let fleet=[],schoolOn=false;
const cine={on:false,t:0,dur:0};
function fleetMat(hex,rope,smooth){const m=new THREE.MeshPhysicalMaterial({color:hex,metalness:0,roughness:.04,transmission:1,thickness:rope?2:9,ior:1.5,
  attenuationColor:new THREE.Color(hex),attenuationDistance:rope?2:3.2,specularIntensity:1,envMapIntensity:.85,clearcoat:.5,clearcoatRoughness:.05,flatShading:!smooth,emissive:new THREE.Color(hex),emissiveIntensity:.12});
  fleetMats.push({m,hex,rope});return m}
function paintFleet(light){const envTex=light?ENV.light:ENV.dark;fleetMats.forEach(({m,hex,rope})=>{
  const nu=!m.envMap;
  if(light){m.color.set(0);m.transmission=.35;m.thickness=9;m.attenuationColor.set(0);m.attenuationDistance=1.2;m.roughness=.05;m.envMapIntensity=.6;m.clearcoat=.4;m.emissiveIntensity=0}
  else{m.color.set(hex);m.transmission=1;m.thickness=rope?2:9;m.attenuationColor.set(hex);m.attenuationDistance=rope?2:3.2;m.roughness=.04;m.envMapIntensity=.85;m.clearcoat=.5;m.emissiveIntensity=.12}
  m.envMap=envTex;if(nu)m.needsUpdate=true})}
const rnd=(a,b)=>a+Math.random()*(b-a);
const SLOTS=[[-45,-28],[-45,28],[-82,-56],[-82,56],[-119,-84],[-119,84],[-156,0]];   // a V behind the leader (back, side)
let Lead=0,HS=-Math.PI/2,fleetPool=null;
// build one optimised clone for the school (and reusable for online ghost ships): LOD1 hull (~5.6k tris vs 70.9k), 3 shared materials instead of 9, merged static ropes
function makeFleetShip(hex){
  const c=shipRoot.clone(true);
  const mHull=fleetMat(hex,false,true),mSolid=fleetMat(hex,false,false),mRope=fleetMat(hex,true,false);
  const ropes=[];
  c.updateMatrixWorld(true);
  const invC=new THREE.Matrix4().copy(c.matrixWorld).invert(),M=new THREE.Matrix4(),NM=new THREE.Matrix3(),V=new THREE.Vector3();
  c.traverse(o=>{
    if(!o.isMesh||o.material===starMat||o.name==='B_box')return;
    if(o.name==='A_hull'){if(hullLodGeo)o.geometry=hullLodGeo;o.material=mHull}
    else if(/^E/.test(o.name)){ropes.push(o)}
    else{o.material=mSolid}
  });
  if(ropes.length>1){
    const pos=[],nrm=[];
    ropes.forEach(o=>{
      const g=o.geometry,P=g.attributes.position,N=g.attributes.normal,ix=g.index,cnt=ix?ix.count:P.count;
      M.multiplyMatrices(invC,o.matrixWorld);NM.getNormalMatrix(M);
      for(let i=0;i<cnt;i++){const v=ix?ix.getX(i):i;V.fromBufferAttribute(P,v).applyMatrix4(M);pos.push(V.x,V.y,V.z);
        if(N){V.fromBufferAttribute(N,v).applyMatrix3(NM).normalize();nrm.push(V.x,V.y,V.z)}else nrm.push(0,1,0)}
      if(o.parent)o.parent.remove(o);
    });
    const rg=new THREE.BufferGeometry();rg.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));rg.setAttribute('normal',new THREE.Float32BufferAttribute(nrm,3));rg.computeBoundingSphere();
    const rm=new THREE.Mesh(rg,mRope);rm.name='E_ropes_merged';c.add(rm);
  }else if(ropes.length===1){ropes[0].material=mRope}
  const g=new THREE.Group(),bg=new THREE.Group();g.add(bg);bg.add(c);
  return {g,bg,c,oarS:c.getObjectByName('D1_oar_starboard'),oarP:c.getObjectByName('D2_oar_port')};
}
function spawnFleet(){
  if(!shipRoot)return;const s=state,th0=Math.random()*6.28;HS=s.h;Lead=0;
  if(!fleetPool){fleetPool=RAINBOW.map(hex=>makeFleetShip(hex));paintFleet(LIGHT)}
  fleet.forEach(f=>{if(f.g.parent)S.remove(f.g)});fleet.length=0;
  fleetPool.forEach((p,i)=>{
    p.g.visible=false;p.bg.scale.setScalar(1);if(!p.g.parent)S.add(p.g);
    const th=th0+(i+rnd(-.1,.1))*6.2832/7,r=rnd(80,135),bx=s.x+Math.cos(th)*r,bz=s.z+Math.sin(th)*r;
    fleet.push({g:p.g,bg:p.bg,x:bx,z:bz,h:Math.atan2(s.z-bz,-(s.x-bx))+rnd(-.5,.5),v:0,vx:0,vz:0,y:-40,t:-rnd(0,2.2),mode:'rise',ph:rnd(0,6.28),sinkT:0,wa:rnd(0,6.28),
      slot:SLOTS[i],kr:0,krv:0,kp:0,kpv:0,ky:0,kyv:0,
      rower:{oarS:p.oarS,oarP:p.oarP,phase:Math.random(),amt:0,k:i*1.7}});
  });
}
function sinkFleet(){const P=state;fleet.forEach(f=>{
  f.mode='sink';f.sinkT=-rnd(0,2.5);
  // each ship picks its own heading: away from the player's ship and away from its neighbours
  let dx=f.x-P.x,dz=f.z-P.z,d=Math.hypot(dx,dz)||1,vx=dx/d,vz=dz/d;
  fleet.forEach(o=>{if(o===f)return;const ex=f.x-o.x,ez=f.z-o.z,e=Math.hypot(ex,ez)||1;const w=Math.min(1.6,60/e);vx+=ex/e*w*.6;vz+=ez/e*w*.6});
  const j=rnd(-.35,.35),c=Math.cos(j),n=Math.sin(j);const ux=vx*c-vz*n,uz=vx*n+vz*c;
  f.th=Math.atan2(uz,-ux);f.sinkV=rnd(4,6.5)})}
const smooth01=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
function bump(f,nx,nz,strength){ // a nudge: the ship rocks and bobs where it was touched
  f.krv+=strength*(nz*1.6+rnd(-.3,.3));f.kpv+=strength*(-nx*1.6+rnd(-.3,.3));f.kyv+=strength*rnd(.8,1.6);f.vx+=nx*strength*2.2;f.vz+=nz*strength*2.2}
function updateFleet(dt,s){
  const P=state,T=s.t;
  const lv=Math.abs(P.v),leadT=lv>1.2?1:0;
  Lead+=(leadT-Lead)*(1-Math.exp(-dt*(leadT?2.4:.7)));
  HS+=wrap(P.h-HS)*(1-Math.exp(-dt*1.0));
  const pfx=-Math.cos(P.h),pfz=Math.sin(P.h),pvx=pfx*P.v,pvz=pfz*P.v;
  const sfx=-Math.cos(HS),sfz=Math.sin(HS),spx=-sfz,spz=sfx;
  fleet.forEach(f=>{
    f.t+=dt;let pitch=0,sc=1;
    if(f.mode==='rise'){
      if(f.t<0){f.g.visible=false;return}
      f.g.visible=true;const u=f.t;let off=0;
      if(u<3.2){const e=1-Math.pow(1-u/3.2,3);f.y=-40+42*e;off=f.y-2;
        sc=.04+.96*Math.pow(Math.min(1,(f.y+40)/38),1.4);pitch=-.785}       // up a 45-degree line, tiny to full size
      else{const w=u-3.2;f.y=2*Math.exp(-1.2*w)*Math.cos(2.5*w);if(w>5){f.y=0;f.mode='free'}}
      if(u>=2.0&&u<3.6){const t=(u-2)/1.6,sm=t*t*(3-2*t);pitch=-.785*(1-sm)+.16*Math.sin(Math.PI*t)*t}
      else if(u>=3.6){const w2=u-3.6;pitch=.04*Math.exp(-1.3*w2)*Math.sin(3*w2)}
      f.rx=f.x;f.rz=f.z;
      f.g.position.set(f.x+(-Math.cos(f.h))*off,0,f.z+Math.sin(f.h)*off);
    }else if(f.mode==='free'){
      // a ship, not a bead: it turns slowly, waits if it is facing the wrong way or someone is in its path, then catches up
      const ffx=-Math.cos(f.h),ffz=Math.sin(f.h);
      const slx=P.x+sfx*f.slot[0]+spx*f.slot[1],slz=P.z+sfz*f.slot[0]+spz*f.slot[1];
      let dsx=slx-f.x,dsz=slz-f.z;const dist=Math.hypot(dsx,dsz)||1;dsx/=dist;dsz/=dist;
      const wd=smooth01((dist-10)/35);                                    // far from its place: head for it; close: line up with the leader
      let fdx=dsx*wd+sfx*(1-wd),fdz=dsz*wd+sfz*(1-wd);
      f.wa+=(Math.sin(T*.37+f.ph*2)*.5+Math.sin(T*.91+f.ph)*.3)*dt;
      let idx=Math.cos(f.wa),idz=Math.sin(f.wa);
      const dxp=f.x-P.x,dzp=f.z-P.z,dp=Math.hypot(dxp,dzp)||1;
      if(dp>120){idx-=dxp/dp*1.6;idz-=dzp/dp*1.6}else if(dp<60){idx+=dxp/dp*1.6;idz+=dzp/dp*1.6}
      let dirx=idx*(1-Lead)+fdx*Lead,dirz=idz*(1-Lead)+fdz*Lead,slow=1;
      // keep clear of the leader and of each other: steer wide and ease off early, long before touching
      const avoid=(ox,oz)=>{const ex=f.x-ox,ez=f.z-oz,e=Math.hypot(ex,ez)||1;if(e>52)return;
        const ahead=(-ex*ffx-ez*ffz)/e;           // >0: it is in front of us
        const near=smooth01((52-e)/26);dirx+=ex/e*near*1.4;dirz+=ez/e*near*1.4;
        if(ahead>-.25)slow=Math.min(slow,smooth01((e-26)/20)+.0)};
      avoid(P.x,P.z);fleet.forEach(o=>{if(o!==f&&(o.mode==='free'||o.mode==='rise'&&o.t>=0))avoid(o.x,o.z)});
      const th=Math.atan2(dirz,-dirx),dh=wrap(th-f.h);
      f.h+=Math.max(-.5*dt,Math.min(.5*dt,dh*1.2));                       // slow, steady turning
      const align=Math.max(0,Math.cos(dh));
      const vf=Math.min(40,Math.abs(P.v)*(dist<20?1:.65)+dist*.4),vi=1.2+.8*Math.sin(T*.5+f.ph);
      const vd=(vi*(1-Lead)+vf*Lead)*slow*align*align;
      f.v+=Math.max(-8*dt,Math.min(5*dt,vd-f.v));
      f.x+=-Math.cos(f.h)*f.v*dt;f.z+=Math.sin(f.h)*f.v*dt;
      // last resort only: never overlap
      if(dp<26){f.x=P.x+dxp/dp*26;f.z=P.z+dzp/dp*26}
      fleet.forEach(o=>{if(o===f||o.mode==='sink'||o.mode==='rise')return;const ex=f.x-o.x,ez=f.z-o.z,e=Math.hypot(ex,ez)||1;
        if(e<28){const m=(28-e)*.5;f.x+=ex/e*m;f.z+=ez/e*m;f.kyv+=.12}});
      f.g.position.set(f.x,0,f.z);
    }else{ // sink: level, scattering, lower and lower
      f.sinkT+=dt;const ramp=Math.max(0,Math.min(1,f.sinkT/3));
      if(f.sinkT>0)f.y-=1.8*dt*ramp;
      f.h+=wrap(f.th-f.h)*Math.min(1,dt*.9);
      f.v+=(f.sinkV*ramp-f.v)*Math.min(1,dt*.7);
      f.x+=-Math.cos(f.h)*f.v*dt;f.z+=Math.sin(f.h)*f.v*dt;
      sc=Math.max(0,Math.min(1,1-(-17-f.y)/17));          // once under the surface, smaller and smaller
      f.g.position.set(f.x,0,f.z);
    }
    f.g.rotation.y=f.h;
    // bump springs
    f.krv+=(-16*f.kr-2.4*f.krv)*dt;f.kr+=f.krv*dt;f.kpv+=(-16*f.kp-2.4*f.kpv)*dt;f.kp+=f.kpv*dt;f.kyv+=(-14*f.ky-2.2*f.kyv)*dt;f.ky+=f.kyv*dt;
    const sp=Math.min(1,Math.abs(f.v)/12),calm=f.mode==='free'?1-Lead:0;
    f.bg.scale.setScalar(Math.max(sc,1e-4));f.g.visible=sc>0.003;
    f.bg.position.y=f.y+swH(f.x,f.z,state.t)+Math.sin(T*1.25+f.ph)*(.12+.1*calm)*(1+sp*.6)+f.ky;
    f.bg.rotation.x=Math.sin(T*.9+f.ph+1)*(.025+.02*calm)+f.kr;f.bg.rotation.z=Math.sin(T*1.25+f.ph)*(.02+.02*calm)+pitch+f.kp;
    rowStep(f.rower,dt,f.v,Math.abs(f.v)>.6&&f.mode==='free',T);
  });
  fleet=fleet.filter(f=>{if(f.mode==='sink'&&f.y<-34.5){S.remove(f.g);return false}return true});
}
document.getElementById('sc').addEventListener('click',e=>{
  schoolOn=!schoolOn;if(schoolOn){zoomT=Math.min(zoomT,1);spawnFleet()}else sinkFleet();cine.on=true;cine.t=0;cine.dur=schoolOn?11:14;
  e.currentTarget.textContent=schoolOn?'wander':'school';e.currentTarget.setAttribute('aria-label',schoolOn?'let the school sink away':'call the school of ships');e.currentTarget.blur();cv.focus()});
// wake: rings from the bow, stern and the oar blades, kept in a ring buffer the water shader reads
let ripI=0;function emitRip(x,z,str){RIP[ripI].set(x,z,state.t,str*TUNE.wake);ripI=(ripI+1)%RN}
const WK={bd:0,sd:0,oar:[0,0],pe:[null,null],py:[1,1],tip:[null,null]};
const _v=new THREE.Vector3();
