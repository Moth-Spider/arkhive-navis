const CHIP={x:0,z:0,s:.1,yaw:Math.PI/2,dz:45};   // dz: how far behind the water's end (zW) it sleeps, on the mound; s: scale (the boat is about 20 long); yaw: +PI/2 faces the tunnel
const chiHost=new THREE.Group();chiHost.visible=false;S.add(chiHost);chiHost.scale.setScalar(CHIP.s);
let CHI=null,chiMound=null;
function ensureChimera(syncBody){
  if(!CHI){CHI=makeChimera(R,chiHost,!!syncBody);if(typeof LIGHT!=='undefined'&&LIGHT)try{CHI.setDay(true)}catch(e){}}
  else if(syncBody&&CHI.ensureBodySync){CHI.ensureBodySync()}
  return CHI}
const chiQ=new THREE.Quaternion(),chiQy=new THREE.Quaternion(),chiN=new THREE.Vector3(),chiUp=new THREE.Vector3(0,1,0);let chiY=null;
function chiStep(dt){
  const lx=CHIP.x,lz=zW+CHIP.dz;
  if(!chiMound||chiMound.lx!==lx||chiMound.lz!==lz||chiMound.yaw!==CHIP.yaw||chiMound.ix!==ISL.x||chiMound.iz!==ISL.z){
    const e=.9,h0=floorH(lx,lz),hpX=floorH(lx+e,lz),hmX=floorH(lx-e,lz),hpZ=floorH(lx,lz+e),hmZ=floorH(lx,lz-e);
    const y=(h0+hpX+hmX+hpZ+hmZ)/5;
    chiN.set(-(hpX-hmX)/(2*e),1,-(hpZ-hmZ)/(2*e)).normalize();chiQ.setFromUnitVectors(chiUp,chiN);chiQy.setFromAxisAngle(chiUp,CHIP.yaw);
    chiHost.position.set(ISL.x+lx,y,ISL.z+lz);chiHost.quaternion.copy(chiQ).multiply(chiQy);chiHost.scale.setScalar(CHIP.s);
    chiMound={lx,lz,yaw:CHIP.yaw,ix:ISL.x,iz:ISL.z}}
  const p=chiHost.position;CHIS.dist=Math.hypot(state.x-p.x,state.z-p.z);
  if(!CHI){chiHost.visible=false;if(CHIS.dist<1400)ensureChimera(false);return}
  if(CHIS.dist>650&&!CUT.on&&CHIS.mode==='sleep'){chiHost.visible=false;return}
  chiHost.visible=true;chiLogic(dt);CHI.step(dt)}
// the story: it sleeps until the boat comes within CHIP.wake, wakes angry (head shakes, wings flare), then stumbles about agitated while she is near;
// if she goes further than CHIP.calm for CHIP.settle seconds it falls asleep again
Object.assign(CHIP,{wake:100,calm:260,settle:6});
// THE CUT-SCENE (Ady, 5 Nov): when the boat is almost at the mound the camera goes to the bird: it wakes slowly, gets angry and agitated, flies once round the inside of the cave
// watching the boat, comes down on the mound and the camera lets go. about 20 s. every number here is a dial.
const CUTP={bars:2.5,dolly:8,orbit:10,uneasy:5,eyes:4,faceGlide:3,getup:9,walk:7,stretch:2.5,takeSlow:3,flyR:110,flyH:250,lap:16,land:.3,dwell:3,out:5,D1:3.4,DF:1.6,DB:4.2,DW:30,maxT:160};   // seconds and sizes (world units; the bird is about 2 long); the whole scene is about 70 s
const CUT={on:false,t:0,k:0,kr:0,fk:0,dx:0,dz:0,Bs:new THREE.Vector3(),flown:false,landed:-1,ev:0,sx:0,sz:0,a0:0,B:new THREE.Vector3(),Bp:new THREE.Vector3(),vel:new THREE.Vector3(),cp:new THREE.Vector3(),cl:new THREE.Vector3(),fb:.8,esF:-1,slk:['headDown','headBack','headTilt','hug'],sl0:null,agN:0,stN:0,fN:0,w0:{drunk:1.5,stumble:.2,speed:.8},have:false,Pf:new THREE.Vector3(),Pc:new THREE.Vector3(),cw:0,azB:0,flEl:10,p:0,sB:{p:new THREE.Vector3(),o:new THREE.Vector3()},sH:{p:new THREE.Vector3(),o:new THREE.Vector3()},vB:new THREE.Vector3(),vH:new THREE.Vector3(),azF:0,az0:0,dir:1,azH:0,sgn:1,D:3,flAz:0,flD:3};
const CHIS={mode:'sleep',t:0,next:0,far:0,dist:0};
const chiV=new THREE.Vector3(),chiW=new THREE.Vector3();
const chiWorldIsl=(x,z)=>chiV.set(ISL.x+x,chiHost.position.y,ISL.z+z);
// the loop: from the mound out to a circle round the middle of the chamber (R from its centre), once round, and back to the mound. in the creature's own frame
function chiPathIsl(p){const R=CUTP.flyR,w=sm01(p/.2)*(1-sm01((p-.7)/.3)),a=CUT.a0+2*Math.PI*p;return[CUT.sx*(1-w)+R*Math.cos(a)*w,CUT.sz*(1-w)+(zC+R*Math.sin(a))*w]}
const chiPl=new THREE.Vector3(),chiQl=new THREE.Vector3();
function chiPath(p){CUT.p=p;const P=chiPathIsl(p),Q=chiPathIsl(Math.min(1.02,p+.004));
  chiPl.copy(chiWorldIsl(P[0],P[1]));chiHost.worldToLocal(chiPl);chiQl.copy(chiWorldIsl(Q[0],Q[1]));chiHost.worldToLocal(chiQl);
  let tx=chiQl.x-chiPl.x,tz=chiQl.z-chiPl.z;const l=Math.hypot(tx,tz)||1;return[chiPl.x,chiPl.z,tx/l,tz/l]}
// its head: turned and tilted to the boat, all the way round
function chiLook(){const h=CHI.WS.h,bl=chiHost.worldToLocal(chiW.set(state.x,.5,state.z));const dx=bl.x-CHI.WS.x,dz=bl.z-CHI.WS.z;
  const lx=dx*Math.cos(h)-dz*Math.sin(h),lz=dx*Math.sin(h)+dz*Math.cos(h),L=Math.hypot(lx,lz)||1;
  return[Math.max(-1.3,Math.min(1.3,Math.atan2(-lz,lx))),-.42*Math.sign(lz||1)*Math.min(1,Math.abs(lz)/L*1.4)]}
function chiCutStart(){const S2=CHIS,P=CUTP;S2.mode='cut';S2.t=0;CUT.on=true;CUT.camOff=false;CUT.t=0;CUT.flown=false;CUT.landed=-1;CUT.ev=0;CUT.have=false;CUT.fk=0;CUT.stage='';
  CUT.have=false;CUT.tfl=-1;CUT.wr=0;CUT.p=0;CUT.sgn=1;CUT.dir=0;CUT.agN=0;CUT.stN=0;CUT.fN=0;{if(!CUT.sl0){CUT.sl0={};for(const key of CUT.slk)CUT.sl0[key]=CHI.SLEEP[key]}else for(const key of CUT.slk)CHI.SLEEP[key]=CUT.sl0[key]}
  {const W=CHI.WALK;if(!CUT.w0.s){CUT.w0={drunk:W.drunk,stumble:W.stumble,speed:W.speed,s:1}}}const T=CUT.T={};T.dol=P.dolly;T.tO1=T.dol+P.orbit;T.tE0=T.tO1;T.tEo=T.tO1+P.faceGlide*.85;T.tE1=T.tEo+P.eyes;T.tFg=T.tO1+P.faceGlide;T.tG0=T.tE1;T.tG1=T.tG0+P.getup;T.tB0=T.tG0+1.5;T.tB1=T.tG0+6.5;T.tF=T.tG1+P.walk;T.tT=T.tF+P.stretch;T.tU=T.tO1-P.uneasy;
  CHI.SLEEP.asleep=CHI.sleepK=1;CHI.WALK.on=1;CHI.eye(1);CHI.uneasy(0);CHI.EYEX.mood=5;CHI.head(null,null)}
function chiCutEnd(){if(CUT.sl0)for(const key of CUT.slk)CHI.SLEEP[key]=CUT.sl0[key];{const W=CHI.WALK,w0=CUT.w0;W.drunk=w0.drunk;W.stumble=w0.stumble;W.speed=w0.speed}CUT.on=false;CHIS.mode='rest';CHIS.t=0;CHIS.far=0;CHI.setPath(null);CHI.setLook(null)}
addEventListener('keydown',e=>{if(e.key==='Escape'&&CUT.on)CUT.camOff=true});   // Esc: the camera lets go (the bird goes on with its flight)
const chiFace=(dt)=>{const bl=chiHost.worldToLocal(chiW.set(state.x,.5,state.z)),h=Math.atan2(-(bl.z-CHI.WS.z),bl.x-CHI.WS.x);let d=h-CHI.WS.h;d=Math.atan2(Math.sin(d),Math.cos(d));CHI.WS.h+=d*Math.min(1,dt*1.1)};
const chiFaceErr=()=>{const bl=chiHost.worldToLocal(chiW.set(state.x,.5,state.z)),h=Math.atan2(-(bl.z-CHI.WS.z),bl.x-CHI.WS.x);return Math.atan2(Math.sin(h-CHI.WS.h),Math.cos(h-CHI.WS.h))};
function chiLogic(dt){const S2=CHIS,p=chiHost.position,P=CUTP;S2.dist=Math.hypot(state.x-p.x,state.z-p.z);S2.t+=dt;
  const kt=CUT.on&&!CUT.camOff?dt/P.bars:-dt/P.out;CUT.kr=Math.max(0,Math.min(1,CUT.kr+kt));CUT.k=sm01(CUT.kr);
  if(S2.mode==='sleep'){if(S2.dist<CHIP.wake)chiCutStart()}
  else if(S2.mode==='cut'){CUT.t+=dt;const t=CUT.t,T=CUT.T,u=(a,b)=>sm01((t-a)/(b-a)),F=CHI.FS;
    // 1 the camera comes to it (pan) and rests on it asleep; it gets uneasy: a tremor that grows
    CHI.uneasy(t<T.tE0?u(T.tU,T.tE0):1-u(T.tE1,T.tE1+2));
    // 2 it opens its eyes, slowly, angry
    {const kk=u(T.tEo-.6,T.tEo+2),S3=CHI.SLEEP;for(const key of CUT.slk)S3[key]=CUT.sl0[key]*(1-kk)}   // the head comes out of its tuck as the eye opens, so the eye can be seen
    if(t>=T.tEo&&!CUT.flown){CHI.EYEX.mood=2;CHI.eye(1-u(T.tEo,T.tE1))}
    // 3 it gets up, slowly
    if(t>=T.tG0&&!CUT.flown){const k=1-u(T.tG0,T.tG1);CHI.SLEEP.asleep=CHI.sleepK=k}
    // 4 it walks about, its head on the boat; 5 stretches its wings; 6 slowly flaps, and lifts off
    if(t>=T.tE1&&F.mode==='ground'&&CUT.landed<0){const q=chiLook();CHI.head(q[0]*.9,q[1]);if(!CUT.flown&&t>=T.tG0+2)chiFace(dt)}   // the body stays turned to the boat
    if(t>=T.tF&&CUT.ev<1){CHI.flare();CUT.ev=1}
    // agitated: it shakes its head, flares its wings and stumbles, again and again, from when it is up until it lifts off
    if(t>=T.tE1&&!CUT.flown&&F.mode==='ground'){const q=t-T.tE1;if(q>CUT.agN&&t<T.tF-.5){CHI.shake();CUT.agN=q+1+.9*Math.abs(Math.sin(q*1.7))}if(q>CUT.stN&&t<T.tF-.5){CHI.stumble();CUT.stN=q+2.4+1.2*Math.abs(Math.sin(q))}if(q>CUT.fN&&t<T.tF){CHI.flare();CUT.fN=q+4.2}
      CHI.WALK.drunk=CUT.w0.drunk*(1+.9*u(T.tG0,T.tG1));CHI.WALK.stumble=CUT.w0.stumble*(1+1.5*u(T.tG0,T.tG1));CHI.WALK.speed=CUT.w0.speed*(1+.5*u(T.tG0,T.tG1))*(1-.9*u(T.tF-1.5,T.tF+.5))}   // it comes to a stand to stretch its wings, then lifts off from stillness
    if(!CUT.flown&&t>=T.tT&&F.mode==='ground'&&(Math.abs(chiFaceErr())<.6||t>T.tT+8)){   // never lifts off with its back to the boat

      const FL=CHI.FLY,R=CUTP.flyR*10;Object.assign(FL,{radius:R,height:CUTP.flyH,wander:5,speed:2*Math.PI*R/CUTP.lap,dip:0,clumsy:.1,bounce:1.2,bank:14,laps:1,again:0,look:75,takeSlow:CUTP.takeSlow,land:CUTP.land});
      const sw=chiHost.localToWorld(chiW.set(CHI.WS.x,0,CHI.WS.z));CUT.sx=sw.x-ISL.x;CUT.sz=sw.z-ISL.z;CUT.a0=Math.atan2(CUT.sz-zC,CUT.sx);
      CHI.EYEX.mood=1;CHI.head(null,null);CHI.setPath(chiPath);CHI.setLook(chiLook);CHI.flyNow();CUT.flown=true;CHI.SLEEP.asleep=0}
    // 7 it comes down, stands, faces the boat; then the camera goes back to her
    if(CUT.flown&&F.mode==='ground'&&t>T.tT+4){if(CUT.landed<0){CUT.landed=t;CHI.setPath(null);CHI.setLook(null);CHI.WALK.on=0}
      chiFace(dt);const q=chiLook();CHI.head(q[0]*.9,q[1]);if(t>CUT.landed+P.dwell)chiCutEnd()}
    if(t>P.maxT&&F.mode==='ground')chiCutEnd()}
  else if(S2.mode==='rest'){chiFace(dt);const q=chiLook();CHI.head(q[0]*.9,q[1]);   // it stands and watches the boat
    S2.far=S2.dist>CHIP.calm?S2.far+dt:0;if(S2.far>CHIP.settle){S2.mode='sleep';S2.t=0;S2.far=0;CHI.SLEEP.asleep=1;CHI.eye(-1);CHI.EYEX.mood=5;CHI.WALK.on=1;CHI.head(null,null)}}}
// the camera: eased onto the bird (k), looks at it close, then follows it round on the inside of its loop, then lets go. k is 0 in normal play
const chiAim=new THREE.Vector3(),chiOff=new THREE.Vector3();
const cbT=document.getElementById('cbt'),cbB=document.getElementById('cbb');let cbK=-1;
function chiBars(k){if(Math.abs(k-cbK)<.001)return;cbK=k;cbT.style.transform='translateY('+(-100*(1-k))+'%)';cbB.style.transform='translateY('+(100*(1-k))+'%)'}
const chiPn=new THREE.Vector3(),chiPd=new THREE.Vector3(),chiAn=new THREE.Vector3(),chiFw=new THREE.Vector3(),chiSd=new THREE.Vector3(),chiHp=new THREE.Vector3(),chiBw=new THREE.Vector3();
const angD=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a)),angL=(a,b,t)=>a+angD(a,b)*t,lnL=(a,b,t)=>Math.exp(Math.log(a)+(Math.log(b)-Math.log(a))*t),DEG=Math.PI/180;
// THE SCENES' CAMERAS (Ady, 5 Nov: "scene by scene"). every shot is from the boat's side, looking at the bird. D: distance from the bird (world units; the bird is about 2 long),
// el: height of the camera above it (degrees), off: swing away from the line to the boat (degrees, + or -; for the face shots: from straight out of the eye). press C for the panel
const CAMS={appr:{D:3.4,el:11,off:0,up:0},orb:{D:3.4,el:11,off:0,up:0},face:{D:.55,el:0,off:0,up:0},body:{D:6,el:10,off:25,up:.4},fly0:{D:20,el:14,off:15,up:0},fill:{D:3.6,el:10,off:20,up:0},faceF:{D:.9,el:6,off:0,up:0},bodyF:{D:3.6,el:10,off:20,up:0},cave:{D:30,el:12,off:15,up:0}};
const CAMN={appr:'1 approach: where it ends',orb:'2 orbit round the sleeper',face:'3 the face, eyes opening',body:'4 gets up, walks, stretches',fly0:'5 take-off: wide',fill:'6 flight: bird fills the screen',faceF:'7 flight: the face',bodyF:'8 flight: the body',cave:'9 flight: the whole cave'};
// follow a point without its beat: smooth, and (in flight) lead it by its own speed so it stays in the middle of the picture
function chiTrack(s,v,X,dt,first,r,lead){if(first){s.p.copy(X);s.o.copy(X);v.set(0,0,0);return}
  const px=s.p.x,py=s.p.y,pz=s.p.z,a=1-Math.exp(-dt*r);
  s.p.x+=(X.x-px)*a;s.p.z+=(X.z-pz)*a;s.p.y+=(X.y-py)*a;
  if(dt>1e-4)v.set((s.p.x-px)/dt,(s.p.y-py)/dt,(s.p.z-pz)/dt);
  if(lead)s.o.set(s.p.x+v.x/r,s.p.y+v.y/r,s.p.z+v.z/r);else s.o.copy(s.p)}
const chiEP=[new THREE.Vector3(),new THREE.Vector3()],chiEN=[new THREE.Vector3(),new THREE.Vector3()],chiEe=new THREE.Vector3(),chiTm=new THREE.Vector3(),chiRH=new THREE.Vector3(),chiRE=[new THREE.Vector3(),new THREE.Vector3()],chiEc=[new THREE.Vector3(),new THREE.Vector3()],chiHc=new THREE.Vector3();
function chiLookCam(nx,ny,nz,dt,camT){const k=CUT.k;chiBars(k);if(k<.002){if(cam.near<.5){cam.near=.5;cam.updateProjectionMatrix()}cam.lookAt(nx,ny,nz);return}
  const P=CUTP,T=CUT.T,t=CUT.t,first=!CUT.have,C=CAMS,fl0=CUT.flown;
  if(first)CUT.Pc.copy(cam.position);else CUT.Pc.lerp(camT,1-Math.exp(-dt*7));chiPn.copy(CUT.Pc);   // the ordinary chase camera, kept going on its own (the page's own lerp starts from where we left the camera)
  // where the bird is, without the beat of its wings. in the air this is exactly its own (smooth) path, so nothing is filtered and nothing can lag or shake
  const Yb=CHI.FS.mode==='ground'?CHI.FS.Y:CHI.FS.y,bt=(CHI.FS.Y-Yb)*CHIP.s;
  chiHost.localToWorld(chiBw.set(CHI.WS.x,Yb+6,CHI.WS.z));
  if(fl0&&CUT.tfl<0)CUT.tfl=CUT.t;chiTrack(CUT.sB,CUT.vB,chiBw,dt,first,3.2,false);const wr=fl0?sm01((CUT.t-CUT.tfl)/2.5):0;CUT.wr=wr;
  const Bc=CUT.sB.o.copy(CUT.sB.p).lerp(chiBw,wr);   // on the ground it is eased; in the air it is exactly the bird's own smooth path; in between, blended
  // its head and its eyes: where they are from its body, eased, so the wing beat and the neck do not shake the picture
  CHI.headFrame(chiHp,chiFw,chiSd);CHI.eyeFrame(0,chiEP[0],chiEN[0]);CHI.eyeFrame(1,chiEP[1],chiEN[1]);
  const ra=first?1:1-Math.exp(-dt*(fl0?6:3.2));
  chiHp.y-=bt;chiEP[0].y-=bt;chiEP[1].y-=bt;
  chiRH.lerp(chiTm.copy(chiHp).sub(chiBw),ra);chiHc.copy(Bc).add(chiRH);
  for(let i=0;i<2;i++){chiRE[i].lerp(chiTm.copy(chiEP[i]).sub(chiBw),ra);chiEc[i].copy(Bc).add(chiRE[i])}
  const azR=Math.atan2(state.z-Bc.z,state.x-Bc.x);
  if(first){CUT.azB=azR;CUT.az0=Math.atan2(chiPn.z-Bc.z,chiPn.x-Bc.x);CUT.dir=C.face.off>=0?1:-1;CUT.have=true;CUT.es=-1}
  CUT.azB=angL(CUT.azB,azR,1-Math.exp(-dt*3));const aB=CUT.azB;   // the line from the bird to the boat
  // the eye to look at: the one that faces the boat more (it changes only when the other is clearly better)
  const bdx=Math.cos(azR),bdz=Math.sin(azR),dE=[0,1].map(i=>{const h=Math.hypot(chiEN[i].x,chiEN[i].z)||1;return(chiEN[i].x*bdx+chiEN[i].z*bdz)/h});
  if(CUT.esF>=0)CUT.es=CUT.esF;else if(CUT.es<0)CUT.es=dE[0]>=dE[1]?0:1;else if(dE[1-CUT.es]>dE[CUT.es]+.35)CUT.es=1-CUT.es;
  {const n=chiEN[CUT.es],f=chiFw,nh=Math.hypot(n.x,n.z)||1,fh=Math.hypot(f.x,f.z)||1,tz=n.z/nh+f.z/fh*CUT.fb,tx=n.x/nh+f.x/fh*CUT.fb,ta=Math.atan2(tz,tx);   // straight out of the eye, a little from the front
    if(first)CUT.azE=ta;else CUT.azE=angL(CUT.azE,ta,1-Math.exp(-dt*4))}
  chiEe.copy(chiEc[CUT.es]).lerp(chiHc,CUT.flown?.3:0);const azEye=CUT.azE;
  const A=chiAn;let az,el,D,dolly=-1;
  const sh=(c)=>c.off*DEG;
  if(!CUT.flown){
    if(t<T.dol){dolly=t/T.dol;A.copy(Bc);az=CUT.az0;el=C.appr.el*DEG;D=C.appr.D}
    else if(t<T.tO1){const w=sm01((t-T.dol)/P.orbit),e=sm01(Math.min(1,w*5));A.copy(Bc);az=CUT.az0+CUT.dir*2*Math.PI*w;el=(C.appr.el+(C.orb.el-C.appr.el)*e)*DEG;D=lnL(C.appr.D,C.orb.D,e)}
    else if(t<T.tFg){const w=sm01((t-T.tO1)/P.faceGlide);A.lerpVectors(Bc,chiEe,w);az=angL(CUT.az0,azEye+sh(C.face),w);el=(C.orb.el+(C.face.el-C.orb.el)*w)*DEG;D=lnL(C.orb.D,C.face.D,w)}
    else if(t<T.tB0){A.copy(chiEe);az=azEye+sh(C.face);el=C.face.el*DEG;D=C.face.D}
    else{const w=sm01((t-T.tB0)/(T.tB1-T.tB0)),w2=sm01((t-T.tB1)/(T.tT-T.tB1));A.lerpVectors(chiEe,Bc,w);A.y+=C.body.up*w;az=angL(azEye+sh(C.face),aB+sh(C.body),w);el=(C.face.el+(C.body.el-C.face.el)*w)*DEG;D=lnL(lnL(C.face.D,C.body.D,w),C.body.D*.92,w2)}
    CUT.flAz=sh(C.body);CUT.flEl=C.body.el;CUT.flD=C.body.D*.92}
  else{const p=CUT.p,K=[[.10,C.fly0,0],[.26,C.fill,0],[.40,C.faceF,1],[.52,C.faceF,1],[.66,C.bodyF,0],[.82,C.cave,0],[1,C.cave,0]];
    const base=(c,e)=>e>.5?azEye+c.off*DEG:aB+c.off*DEG;
    let i=0;while(i<K.length-1&&p>K[i+1][0])i++;
    if(p<K[0][0]){const w=sm01(p/K[0][0]);D=lnL(CUT.flD,K[0][1].D,w);az=angL(aB+CUT.flAz,base(K[0][1],0),w);el=(CUT.flEl+(K[0][1].el-CUT.flEl)*w)*DEG;A.copy(Bc)}
    else{const a=K[i],b=K[Math.min(i+1,K.length-1)],w=b===a?1:sm01((p-a[0])/(b[0]-a[0])),ae=a[2]+(b[2]-a[2])*w;D=lnL(a[1].D,b[1].D,w);az=angL(base(a[1],a[2]),base(b[1],b[2]),w);el=(a[1].el+(b[1].el-a[1].el)*w)*DEG;A.lerpVectors(Bc,chiEe,ae);A.y+=a[1].up+(b[1].up-a[1].up)*w}}
  if(dolly>=0){const f=1-Math.pow(1-sm01(dolly),2);   // straight at the bird, soft start, a long taper
    chiPd.set(Bc.x+D*Math.cos(el)*Math.cos(az),Bc.y+D*Math.sin(el),Bc.z+D*Math.cos(el)*Math.sin(az));
    chiPd.sub(chiPn).multiplyScalar(f).add(chiPn);const aw=sm01(Math.min(1,dolly*7));chiAim.set(nx+(Bc.x-nx)*aw,ny+(Bc.y-ny)*aw,nz+(Bc.z-nz)*aw)}
  else{chiPd.set(A.x+D*Math.cos(el)*Math.cos(az),A.y+D*Math.sin(el),A.z+D*Math.cos(el)*Math.sin(az));chiAim.copy(A)}
  {const lx=chiPd.x-ISL.x,lz=chiPd.z-ISL.z,fl=floorH(lx,lz)+Math.min(1.2,Math.max(.14,D*.28)),ce=ceilY(lx,lz)-6;/* close to the ground the camera may come down to the eye, not be lifted over it */if(ce>fl&&chiPd.y>ce)chiPd.y=ce;if(chiPd.y<fl)chiPd.y=fl}
  if(first||dolly>=0)CUT.Pf.copy(chiPd);else if(!CUT.flown)CUT.Pf.lerp(chiPd,1-Math.exp(-dt*5));else CUT.Pf.lerp(chiPd,1-Math.exp(-dt*(5+400*CUT.wr)));   // on the ground the camera itself is eased as well
  {const nr=Math.min(.5,Math.max(.08,D*.3));if(Math.abs(nr-cam.near)>.01*cam.near){cam.near=nr;cam.updateProjectionMatrix()}}
  const wc=CUT.on&&!CUT.camOff?1:k;
  cam.position.copy(chiPn).lerp(CUT.Pf,wc);chiAim.set(nx+(chiAim.x-nx)*wc,ny+(chiAim.y-ny)*wc,nz+(chiAim.z-nz)*wc);cam.lookAt(chiAim)}
// jump straight to a scene: the boat is put 95 from the chimera, the story is run on (no drawing) up to that scene, then it plays on from there
function chiSeek(kind,v){if(!chiMound)chiStep(0);ensureChimera(true);chiHost.visible=true;state.x=0;state.z=chiHost.position.z-95;state.h=Math.PI/2;state.camH=Math.PI/2;state.v=0;state.yv=0;
  CHI.setPath(null);CHI.setLook(null);CHIS.mode='sleep';CHI.SLEEP.asleep=CHI.sleepK=1;CHI.eye(-1);CHI.EYEX.mood=5;CHI.WALK.on=1;CHI.head(null,null);CHI.uneasy(0);CHI.FS.mode='ground';CHI.FS.k=0;CHI.FS.y=0;CHI.FS.Y=0;CUT.kr=0;
  chiCutStart();let g=0;const ok=()=>kind==='t'?CUT.t>=v:(CUT.flown&&CUT.p>=v);
  while(!ok()&&g<30000&&CHIS.mode==='cut'){chiStep(1/30);g++}CUT.have=false;CUT.kr=1;CUT.k=1;
  cam.position.set(state.x,chiHost.position.y+8,state.z-40)}
(function(){let pan=null;const mk=()=>{pan=document.createElement('div');pan.style.cssText='position:fixed;left:8px;top:8px;z-index:20;background:rgba(0,0,0,.78);color:#ddd;font:11px/1.35 system-ui,sans-serif;padding:8px 10px;max-height:92vh;overflow:auto;width:250px;border-radius:6px';
  const h=(t)=>{const d=document.createElement('div');d.style.cssText='font-weight:600;margin:8px 0 3px;color:#fff';d.textContent=t;pan.appendChild(d)};
  const sl=(label,o,key,min,max,st)=>{const r=document.createElement('label');r.style.cssText='display:grid;grid-template-columns:54px 1fr 38px;gap:4px;align-items:center';const n=document.createElement('span');n.textContent=label;const i=document.createElement('input');i.type='range';i.min=min;i.max=max;i.step=st;i.value=o[key];const v=document.createElement('span');v.textContent=o[key];i.oninput=()=>{o[key]=+i.value;v.textContent=i.value};r.append(n,i,v);pan.appendChild(r)};
  h('camera, scene by scene  (C hides)');
  const jump=[['1 approach','t',0],['2 orbit','t','O'],['3 eyes open','t','E'],['4 gets up','t','G'],['4 walks','t','W'],['5 take-off','t','T'],['6 flight, fills screen','p',.1],['7 flight, face','p',.26],['8 flight, body','p',.52],['9 flight, cave','p',.66],['landing','p',.9]];
  const sel=document.createElement('select');sel.style.cssText='width:100%;margin:3px 0';jump.forEach((j,i)=>{const o=document.createElement('option');o.value=i;o.textContent='from '+j[0];sel.appendChild(o)});pan.appendChild(sel);
  const bt=document.createElement('button');bt.textContent='play from this scene (boat put 95 from it)';bt.style.cssText='width:100%;padding:4px';bt.onclick=()=>{const j=jump[+sel.value];let v=j[2];const P=CUTP;if(typeof v==='string'){const tt={O:P.dolly,E:P.dolly+P.orbit,G:P.dolly+P.orbit+P.eyes,W:P.dolly+P.orbit+P.eyes+6.5,T:P.dolly+P.orbit+P.eyes+P.getup+P.walk+P.stretch}[v];v=tt}chiSeek(j[1],v)};pan.appendChild(bt);
  Object.keys(CAMS).forEach(k=>{h(CAMN[k]);sl('distance',CAMS[k],'D',.5,60,.1);sl('aim up',CAMS[k],'up',-2,3,.05);sl('height °',CAMS[k],'el',-5,50,1);sl('swing °',CAMS[k],'off',-150,150,1)});
  h('how long (seconds)');['dolly','orbit','eyes','faceGlide','getup','walk','stretch','lap','out'].forEach(k=>sl(k,CUTP,k,1,40,.5));
  const cp=document.createElement('button');cp.textContent='show my settings (to copy)';cp.style.cssText='width:100%;margin-top:8px;padding:4px';const ta=document.createElement('textarea');ta.style.cssText='width:100%;height:90px;margin-top:4px;display:none;font:10px monospace';ta.readOnly=true;
  cp.onclick=()=>{ta.value=JSON.stringify({CAMS,CUTP});ta.style.display='block';ta.select()};pan.append(cp,ta);document.body.appendChild(pan)};
  addEventListener('keydown',e=>{if(e.code==='KeyC'&&!e.metaKey&&!e.ctrlKey&&!/INPUT|TEXTAREA|SELECT/.test((e.target||{}).tagName||'')){if(!pan)mk();else pan.style.display=pan.style.display==='none'?'block':'none'}})})();
// the roof of the void, as a surface: the arch of the tunnel and the dome of the chamber. outside the void it sits at the channel floor, under the sea bed
const ceilY=(x,z)=>{const mT=chanTun(x,z),mC=chanCh(x,z),m=Math.max(mT,mC);if(m<=0)return INL;let C=-1e9;
  if(mT>0){const xx=x-cxz(z),hw=hwE(xx,z),n=Math.min(1,Math.abs(xx)/hw),s=sm01((z-zMouth)/(zT-zMouth)),mw=1-sm01((z-zMouth)/160);
    C=CAVE.wallY+(CAVE.Ht*(1-.25*s)+9*(fbm(x*.02+3,z*.02+8)-.45)*2)*Math.sqrt(1-n*n)+(8+16*mw)*(fbm(x*.045+1,z*.045+9)-.45)*2}
  if(mC>0){const d=Math.hypot(x,z-zC),rho=Math.min(1,d/chRad(Math.atan2(z-zC,x)));
    C=Math.max(C,CAVE.wallY+CAVE.Hd*Math.sqrt(1-rho*rho)+8*(fbm(x*.04+13,z*.04+2)-.45)*2)}
  C=Math.min(C,islandH(x,z)-14);   // never through the top of the land
  return INL+(C-INL)*m};
