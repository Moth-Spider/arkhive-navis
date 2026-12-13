function applyTheme(light){
  document.getElementById('c').style.filter=light?'grayscale(1)':'';   // day: everything in the scene in black, white and grey (boat colours, smoke, fire), whatever the customiser says
  LIGHT=light;document.documentElement.dataset.theme=light?'light':'dark';
  const bg=light?0xffffff:0x04110c;S.background.set(bg);S.environment=light?ENV.light:ENV.dark;
  hemi.color.set(0xffffff);hemi.groundColor.set(light?0xa89cc8:0xffffff);hemi.intensity=light?.55:.15;sun.intensity=light?.65:.7;
  surfU.uBase.value.set(light?0xffffff:0x051a12);surfU.uLine.value.set(light?0x0a0910:0xffffff);surfU.uBG.value.set(bg);surfU.uAl.value=light?.45:.42;
  bedU.uLine.value.set(light?0x6a6575:0xffffff);bedU.uLs.value=light?.55:.85;
  islTheme(light);try{CHI.setDay(light)}catch(e){}
  hullM.forEach(m=>{m.color.set(light?0x000000:0x341a66);m.transmission=light?.35:1;{const k=m.userData.k||1;m.thickness=9*k;m.attenuationDistance=(light?1.2:3.2)*k}m.attenuationColor.set(light?0x000000:0x4a12a0);
    m.roughness=m.userData.r||(light?.05:.04);m.envMapIntensity=(light?.6:.85)*(m.userData.r?.6:1);m.clearcoat=light?.4:.5;m.envMap=light?ENV.light:ENV.dark;m.needsUpdate=true});
  ropeM.forEach(m=>{m.color.set(light?0x000000:0x3a2860);m.transmission=light?.35:1;m.thickness=light?9:2;m.attenuationColor.set(light?0x000000:0x4a12a0);m.attenuationDistance=light?1.2:2;
    m.roughness=light?.05:.04;m.envMapIntensity=light?.6:.85;m.envMap=light?ENV.light:ENV.dark;m.needsUpdate=true});
  hullM.concat(ropeM).forEach(m=>{m.emissive.set(0);m.emissiveIntensity=0});
  boxMs.forEach(boxM=>{boxM.color.set(0);boxM.transmission=.35;boxM.thickness=9;boxM.attenuationColor.set(0);boxM.attenuationDistance=1.2;boxM.roughness=.05;boxM.envMapIntensity=.6;boxM.clearcoat=.4;boxM.emissive.set(0);boxM.emissiveIntensity=0;boxM.needsUpdate=true});
  starMat.uniforms.uStar.value.set(0xd1c2ff);
  Object.keys(CUSTOM).forEach(applyCustom);
  starMat.visible=!light;paintFleet(light);starMat.needsUpdate=true;
  if(typeof refreshPanel==='function')refreshPanel();
  shadow.visible=light;boxMs.forEach(b=>b.envMap=light?ENV.light:ENV.dark);
  const tg=document.getElementById('tg');if(tg){tg.querySelector('.v').textContent=light?'Day':'Night';tg.setAttribute('aria-label','display is '+(light?'day':'night')+' — switch to '+(light?'night':'day')+' mode')}
  try{localStorage.setItem('safina-theme',light?'light':'dark')}catch(e){}
}
document.getElementById('tg').addEventListener('click',e=>{applyTheme(!LIGHT);e.currentTarget.blur();cv.focus()});
{let l=false;try{l=localStorage.getItem('safina-theme')==='light'}catch(e){}LIGHT=l;}
// input
const K={};
const map={ArrowUp:'u',ArrowDown:'d',ArrowLeft:'l',ArrowRight:'r',w:'u',s:'d',a:'l',d:'r',W:'u',S:'d',A:'l',D:'r'};
addEventListener('keydown',e=>{const k=map[e.key];if(k){K[k]=1;e.preventDefault()}});
addEventListener('keyup',e=>{const k=map[e.key];if(k){K[k]=0;e.preventDefault()}});
addEventListener('blur',()=>{for(const k in K)K[k]=0});
cv.addEventListener('pointerdown',()=>cv.focus());
[['bu','u'],['bd','d'],['bl','l'],['br','r']].forEach(([id,k])=>{const b=document.getElementById(id);
  const on=e=>{K[k]=1;e.preventDefault()},off=()=>{K[k]=0};
  b.addEventListener('pointerdown',on);b.addEventListener('pointerup',off);b.addEventListener('pointerleave',off);b.addEventListener('pointercancel',off);});
cv.focus();
function zmax(){return schoolOn?1:2.2}
addEventListener('wheel',e=>{if(window.ISLAND_LAB&&ISLAND_LAB.godMode)return;e.preventDefault();if(cine.on)return;const f=Math.exp(Math.max(-120,Math.min(120,e.deltaY))*.0042);if(cz.on){cz.zm=Math.min(2.2,Math.max(.45,cz.zm*f));return}zoomT=Math.min(zmax(),Math.max(.22,zoomT*f))},{passive:false});
const ptr=new Map();let pd=0;
cv.addEventListener('dblclick',()=>{if(window.ISLAND_LAB&&ISLAND_LAB.godMode)return;if(cz.on){cz.dAz=cz.dEl=0;cz.zm=1;return}uYaw=CAMD.yaw;uEl=CAMD.el;zoomT=1});
cv.addEventListener('pointerdown',e=>{if(window.ISLAND_LAB&&ISLAND_LAB.godMode)return;try{cv.setPointerCapture(e.pointerId)}catch(_){}ptr.set(e.pointerId,[e.clientX,e.clientY])});
cv.addEventListener('pointermove',e=>{if(window.ISLAND_LAB&&ISLAND_LAB.godMode)return;if(!ptr.has(e.pointerId))return;const o=ptr.get(e.pointerId);if(ptr.size==1&&!cine.on&&cz.on){cz.dAz+=(e.clientX-o[0])*.0065;cz.dEl=Math.min(1.2,Math.max(-.5,cz.dEl+(e.clientY-o[1])*.005))}else if(ptr.size==1&&!cine.on){uYaw-=(e.clientX-o[0])*.0065;uEl=Math.min(1.45,Math.max(-.3,uEl+(e.clientY-o[1])*.005))}ptr.set(e.pointerId,[e.clientX,e.clientY]);if(ptr.size==2){const [a,b]=[...ptr.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pd)zoomT=Math.min(zmax(),Math.max(.22,zoomT*pd/d));pd=d}});
['pointerup','pointercancel'].forEach(n=>cv.addEventListener(n,e=>{ptr.delete(e.pointerId);pd=0}));

let rw=0,rh=0;
function resize(){const w=innerWidth,h=innerHeight;if(!w||!h)return;rw=w;rh=h;R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()}
addEventListener('resize',resize);resize();

// handling: every number the boat feels like is here, and the dev panel moves them live
/* top speed and pull 30% faster (Ady, 12 Dec 2026): were top 90, acc 40 */
const TUNE_DEF={top:117,acc:52,brake:45,coast:.5,turn:.72,turnV:0,resp:5,row:2.5,rowSlow:0,heel:.6,pull:30,wake:1,rev:28.5,stop:12};
const TUNE=Object.assign({},TUNE_DEF);
let MAXV=TUNE.top,ACC=TUNE.acc,BRAKE=TUNE.brake,DRAG=TUNE.coast;
function applyTune(){MAXV=TUNE.top;ACC=TUNE.acc;BRAKE=TUNE.brake;DRAG=TUNE.coast}
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
let ROW_OUT=.58,ROW_RW=.12,ROW_IN=.78,ROW_SQ=-Math.PI/2;
function rowStep(r,dt,v,want,t,brk,tn){
  if(!r.oarS)return;
  r.amt+=((want?1:0)-r.amt)*Math.min(1,dt*.9);
  if(r.dr===undefined)r.dr=1;r.dr+=(((brk?-1:1)*(v<0?-1:1))-r.dr)*Math.min(1,dt*5);   // braking: back-paddle, the stroke runs the other way
  const amt=r.amt,dir=r.dr,DR=.58,spd=TUNE.row/(1+Math.abs(v)*TUNE.rowSlow);
  // slow in the water (drive ~4.5 s), a little quicker through the air (~2.4 s)
  // turning: each oar has its own stroke. the side the boat is turning away from pulls a little harder, the side it is turning towards checks, and at the sharpest turn (or at rest) back-paddles, so the oars pivot her round
  if(r.tn===undefined){r.tn=0;r.ph2=(r.phase+.94)%1}
  r.tn+=((tn||0)-r.tn)*Math.min(1,dt*4);const aT=Math.abs(r.tn),q=r.tn*dir;
  const dS=dir*(q>0?1+.2*aT:1-1.7*aT),dP=dir*(q<0?1+.2*aT:1-1.7*aT);
  const adv=(ph,d)=>(ph+d*dt*spd*(ph<DR?DR/4.5:(1-DR)/2.4)*(1+.1*Math.sin(t*.6+r.k))+1)%1;
  if(amt>.02){r.phase=adv(r.phase,dS);r.ph2=adv(r.ph2,dP)}
  if(aT<.08){let df=(r.phase+.94)%1-r.ph2;df-=Math.round(df);r.ph2=(r.ph2+df*Math.min(1,dt*.7)+1)%1}   // back in step once she is straight
  const pose=(p,dd)=>{
    const A0=.28*amt,A1=.8*amt,LF=1.2*amt,TW=.5*amt;   // forward reach ~16deg, sweep all the way back ~46deg
    let sw,lf=0,tw=0;
    if(p<DR){const u=p/DR,e=.5-.5*Math.cos(Math.PI*u);sw=-A0+(A0+A1)*e;tw=TW*.2*Math.pow(Math.sin(Math.PI*u),2)}
    else{const u=(p-DR)/(1-DR),e=.5-.5*Math.cos(Math.PI*u),sn=Math.sin(Math.PI*u);sw=A1-(A0+A1)*e;lf=LF*sn*sn*(3-2*sn);tw=TW*sn*sn}
    // the blade turns about the shaft: feathered (edge first, as now) in the air and while leaving the water, squared up to push only from just before it dips in until just before it lifts out
    const sm=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
    const rl=(p<ROW_OUT-ROW_RW?1:p<ROW_OUT?1-sm((p-(ROW_OUT-ROW_RW))/ROW_RW):p<ROW_IN?0:p<ROW_IN+ROW_RW?sm((p-ROW_IN)/ROW_RW):1)*amt*ROW_SQ*Math.max(-1,Math.min(1,dd));   // back-paddling (braking, or reversing) opens the other way: outward
    return [sw,lf,tw,rl]};
  const setO=(o,sg,[sw,lf,tw,rl])=>{
    if(!o.userData.ax)o.userData.ax=tipOf(o).normalize();
    Q1.setFromAxisAngle(AX,sg*lf);Q2.setFromAxisAngle(AZ,sw);Q3.setFromAxisAngle(AY,sg*tw);Q4.setFromAxisAngle(o.userData.ax,sg*rl);
    o.quaternion.copy(Q1).multiply(Q2).multiply(Q3).multiply(Q4)};
  setO(r.oarS,1,pose(r.phase,dS));setO(r.oarP,-1,pose(r.ph2,dP));
  const nY=typeof islGround==='function'&&Math.abs(state.z-ISL.z)<ISL.R*1.6,nS=typeof sessGround==='function';   /* Yanartas, and the session islands (11) */
  if(r===MR&&(nY||nS)){   // shallow water: each oar lifts until its blade clears the rock by a margin
    boat.updateMatrixWorld(true);
    [[r.oarS,1,pose(r.phase,dS)],[r.oarP,-1,pose(r.ph2,dP)]].forEach(([o,sg,ps])=>{if(!o.userData.tip)o.userData.tip=tipOf(o);
      // how much extra lift the blade needs right now (found in small steps, then refined), against a smoothed ground so pebbles in the floor do not jerk it
      const gAt=(x,z)=>Math.min(-1,Math.max(nY?islGround(x,z):-60,nS?sessGround(x,z):-60));
      const clr=l=>{setO(o,sg,[ps[0],ps[1]+l,ps[2],ps[3]]);o.updateMatrixWorld(true);_ot.copy(o.userData.tip);o.localToWorld(_ot);return _ot.y-(gAt(_ot.x,_ot.z)+2.5)};
      let need=0;if(clr(0)<0){let lo=0,hi=1.4;if(clr(hi)<0)need=hi;else{for(let k=0;k<10;k++){const m=(lo+hi)/2;if(clr(m)<0)lo=m;else hi=m}need=hi}}
      // ease into it: lifts quickly when the floor rises, settles back slowly, so the stroke stays smooth
      const xl=o.userData.xl||0;o.userData.xl=xl+(need-xl)*Math.min(1,dt*(need>xl?14:2.5));
      setO(o,sg,[ps[0],ps[1]+o.userData.xl,ps[2],ps[3]])});
  }
}
const _ot=new THREE.Vector3();
