function tipOf(o){const pa=o.geometry.attributes.position;let b=-1,bi=0;for(let i=0;i<pa.count;i++){const d=pa.getX(i)**2+pa.getY(i)**2+pa.getZ(i)**2;if(d>b){b=d;bi=i}}return new THREE.Vector3(pa.getX(bi),pa.getY(bi),pa.getZ(bi))}
function wakeStep(dt,s){
  boat.updateMatrixWorld(true);
  const sp=Math.abs(s.v),k=Math.min(1,sp/MAXV),dirs=s.v>=0?1:-1;
  // the hull pushes a ring out of its bow every couple of units it travels (and a weaker one from the stern), so the rings line up into a wake
  WK.bd+=sp*dt;WK.sd+=sp*dt;
  while(WK.bd>=2.2){WK.bd-=2.2;_v.set(dirs*-9.4,0,0);boat.localToWorld(_v);emitRip(_v.x,_v.z,.3+.55*k)}
  while(WK.sd>=4.4){WK.sd-=4.4;_v.set(dirs*9,0,0);boat.localToWorld(_v);emitRip(_v.x,_v.z,.2+.35*k)}
  // a blade only stirs the water while it is in it, in proportion to how fast it is moving through it
  [MR.oarS,MR.oarP].forEach((o,i)=>{if(!o)return;
    if(!o.userData.tip)o.userData.tip=tipOf(o);
    _v.copy(o.userData.tip);o.localToWorld(_v);
    const hw0=swH(_v.x,_v.z,state.t),wasIn=WK.py[i]<.3,isIn=_v.y-hw0<.3,pe=WK.pe[i];
    let vt=0;if(pe)vt=Math.hypot(_v.x-pe[0],_v.z-pe[1])/Math.max(dt,.001);
    const rel=Math.min(1,vt/10);
    if(isIn&&!wasIn)emitRip(_v.x,_v.z,.25+.35*rel);
    else if(isIn){WK.oar[i]-=dt;if(WK.oar[i]<=0&&rel>.05){WK.oar[i]=.14;emitRip(_v.x,_v.z,.15+.5*rel)}}
    WK.py[i]=_v.y-hw0;WK.pe[i]=[_v.x,_v.z]});
}
const clk=new THREE.Clock(),spdEl=document.getElementById('spd');
// where she is on the chart. north is the way she starts out (-z), east to the right (+x). the origin and the scale are placeholders until the archipelago has a real place
const GEO={lat0:0,lon0:0,unitsPerDeg:3000};
const llEl=document.getElementById('ll'),latEl=document.getElementById('lat'),lonEl=document.getElementById('lon');let llT=0;
function llStep(s,dt){llT-=dt;if(llT>0)return;llT=.1;llEl.hidden=!!cz.on;if(cz.on)return;
  const la=GEO.lat0-s.z/GEO.unitsPerDeg,lo=GEO.lon0+s.x/(GEO.unitsPerDeg*Math.max(.05,Math.cos(GEO.lat0*Math.PI/180)));
  const a4=+la.toFixed(4),o4=+lo.toFixed(4);latEl.textContent=Math.abs(a4).toFixed(4)+'° '+(a4<0?'S':'N');lonEl.textContent=Math.abs(o4).toFixed(4)+'° '+(o4<0?'W':'E')}
const fwd=new THREE.Vector3(),tmp=new THREE.Vector3(),camT=new THREE.Vector3(),LKT=new THREE.Vector3();
function frame(){
  requestAnimationFrame(frame);
  if(typeof EAGLE!=='undefined')EAGLE.pre();   // eagle vision: the chase camera gets its own place back (19-eagle-vision.js)
  if(innerWidth!==rw||innerHeight!==rh)resize();
  const dt=Math.min(clk.getDelta(),.05),s=state;s.t+=dt;
  chiStep(dt);
  // speed
  const KK=cine.on||cz.on||(CUT.on&&!CUT.camOff)||(window.ISLAND_LAB&&ISLAND_LAB.godMode)?{}:K;
  const thr=(KK.u?1:0)-(KK.d?1:0);
  if(KK.u) s.v+=ACC*dt*(1-Math.max(s.v,0)/MAXV);
  if(KK.d){ if(s.v>0) s.v=Math.max(0,s.v-BRAKE*dt); else s.v=Math.max(-TUNE.rev,s.v-ACC*.7*dt); }
  const rel=!KK.u&&!KK.d&&Math.abs(s.v)>.3;   // let go: she checks herself
  if(rel){const dv=TUNE.stop*dt;s.v=s.v>0?Math.max(0,s.v-dv):Math.min(0,s.v+dv)}
  s.v-=s.v*DRAG*dt; if(!KK.u&&!KK.d&&Math.abs(s.v)<.02)s.v=0;
  // turning: slow pivot at rest, quicker when moving
  const steer=(KK.l?1:0)-(KK.r?1:0);
  const rate=TUNE.turn+TUNE.turnV*Math.min(Math.abs(s.v)/8,1);   // left always swings the bow left, rowing backwards too (Ady, 13 Dec 2026: it used to flip like a car in reverse, so left turned her right)
  s.yv+=(steer*rate-s.yv)*Math.min(1,dt*TUNE.resp);
  const h0=s.h;s.h+=s.yv*dt;
  // move (bow is -x in the model)
  fwd.set(-Math.cos(s.h),0,Math.sin(s.h));
  const px0=s.x,pz0=s.z;if(s.vb===undefined){s.vb=0;s.fwdT=0;s.swP=0;s.swR=0}const vT=s.v+s.vb;s.x+=fwd.x*vT*dt;s.z+=fwd.z*vT*dt;
  if(Math.abs(s.z-ISL.z)<ISL.R*1.6&&islHit(s.x,s.z,fwd.x,fwd.z)&&window.boatSlide){boatSlide(s,px0,pz0,h0,(x,z,h)=>islHit(x,z,-Math.cos(h),Math.sin(h)));fwd.set(-Math.cos(s.h),0,Math.sin(s.h))}   /* slides along rock, 19-boat-slide.js */
  else if(Math.abs(s.z-ISL.z)<ISL.R*1.6&&islHit(s.x,s.z,fwd.x,fwd.z)){const f0x=-Math.cos(h0),f0z=Math.sin(h0);if(!islHit(px0,pz0,f0x,f0z)){s.x=px0;s.z=pz0;s.h=h0;s.v=0;s.vb=0;s.yv=0;fwd.set(f0x,0,f0z)}else if(s.v+s.vb>0){s.x=px0;s.z=pz0;s.v=0;s.vb=0}}   // the island is solid
  if(window.sessHit)sessHit(s,px0,pz0,h0);   // the session islands are solid too, their rivers are not (11-session-islands.js)
  // the following wave: after she has rowed forward for a while, a long bump comes up from behind and carries her on
  swDir(dt);
  if(KK.u&&s.v>MAXV*.35)s.fwdT+=dt;else s.fwdT=Math.max(0,s.fwdT-dt*2);
  if(!PU.on&&(s.fwdT>=SEA.every||PU.req)){PU.req=false;PU.on=true;PU.dx=fwd.x;PU.dz=fwd.z;PU.ox=s.x-fwd.x*250;PU.oz=s.z-fwd.z*250;PU.pos=0;PU.c=Math.max(0,s.v)+SEA.fSpeed;s.fwdT=0}
  if(PU.on){PU.pos+=PU.c*dt;if(PU.pos>900)PU.on=false;
    const rx=s.x-PU.ox,rz=s.z-PU.oz,a=rx*PU.dx+rz*PU.dz-PU.pos,al=Math.max(0,fwd.x*PU.dx+fwd.z*PU.dz);
    if(PU.on)s.vb+=SEA.boost*al*puFade()*Math.exp(-a*a/(SEA.fLength*SEA.fLength*1.5))*dt}
  s.vb-=s.vb*.7*dt;if(Math.abs(s.vb)<.01)s.vb=0;
  swP0.set(PU.ox,PU.oz,PU.dx,PU.dz);swP1.set(PU.pos,PU.on?SEA.fHeight*puFade():0,Math.max(1,SEA.fLength),Math.max(1,SEA.fWidth));
  const sy=swH(s.x,s.z,s.t),sx2=Math.sin(s.h),sz2=Math.cos(s.h);
  const hb=swH(s.x+fwd.x*9,s.z+fwd.z*9,s.t),hs=swH(s.x-fwd.x*9,s.z-fwd.z*9,s.t),hp=swH(s.x+sx2*5,s.z+sz2*5,s.t),hm=swH(s.x-sx2*5,s.z-sz2*5,s.t);
  s.swP+=(-Math.atan((hb-hs)/18)*SEA.tilt-s.swP)*Math.min(1,dt*4);s.swR+=(-Math.atan((hp-hm)/10)*SEA.tilt-s.swR)*Math.min(1,dt*4);
  boat.position.set(s.x,sy,s.z);boat.rotation.y=s.h;
  // bob, heel in turns, pitch with speed
  const sp=Math.abs(s.v)/MAXV;
  const wave=Math.sin(s.t*1.25),wave2=Math.sin(s.t*.9+1);
  s.roll+=(-s.yv*sp*TUNE.heel-s.roll)*Math.min(1,dt*3);
  s.pitch=0;
  bob.position.y=wave*.12*(1+sp*.6)-DEPTH;
  bob.rotation.x=wave2*.025+s.roll+s.swR;   // heel about the long axis (x)
  bob.rotation.z=wave*.02+s.pitch+s.swP;       // pitch about the beam (z)
  shadow.position.x=s.x;shadow.position.z=s.z;shadow.rotation.z=s.h;
  // oars row with speed
  rowStep(MR,dt,s.v,thr!==0||Math.abs(s.v)>.4||steer!==0,s.t,(KK.d&&s.v>.3)||rel,Math.max(-1,Math.min(1,s.yv/Math.max(.2,TUNE.turn+TUNE.turnV))));
  wakeStep(dt,s);surfU.uT.value=s.t;islStep(s.t);
  // chase camera
  s.camH+=wrap(s.h-s.camH)*Math.min(1,dt*1.8);
  tmp.set(-Math.cos(s.camH),0,Math.sin(s.camH));
  zoom+=(zoomT-zoom)*Math.min(1,dt*9);
  if(cine.on){cine.t+=dt;if(cine.t>=cine.dur)cine.on=false}
  const asp=(isFinite(cam.aspect)&&cam.aspect>.2)?cam.aspect:1.6,tanV=Math.tan(cam.fov*Math.PI/360);
  schoolK+=((schoolOn?1:0)-schoolK)*Math.min(1,dt*1.1);
  const sm=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
  const w=cine.on?Math.min(sm(cine.t/2.4),sm((cine.dur-cine.t)/3)):0,mc=Math.max(schoolK,w);
  // school and cut-scene views are seen from the side, low over the water
  const elN=uEl+.2*Math.max(0,zoom-1),elS=Math.max(.08,Math.min(1.45,uEl-.12)),elW=Math.max(.12,Math.min(1.45,uEl+.12));
  let el=elN+(elS-elN)*schoolK;el+=(elW-el)*w;
  const yawE=uYaw+mc*Math.PI/2,ca=Math.cos(yawE),sa=Math.sin(yawE),bx=tmp.x*-1,bz=tmp.z*-1;   // horizontal "behind the boat", turned by the viewer's yaw and, in school view, to the side
  const hx=bx*ca+bz*sa,hz=-bx*sa+bz*ca,rx=hz,rz=-hx,fx2=-hx,fz2=-hz;
  // fit every ship on screen: extents across and along the view, then the distance that holds them with a little sea around
  let umin=0,umax=0,vmin=0,vmax=0;
  fleet.forEach(f=>{if(f.mode==='rise'&&f.t<0)return;const dx=f.x-s.x,dz=f.z-s.z,u=dx*rx+dz*rz,v=dx*fx2+dz*fz2;umin=Math.min(umin,u);umax=Math.max(umax,u);vmin=Math.min(vmin,v);vmax=Math.max(vmax,v)});
  const cu=(umin+umax)/2,cv=(vmin+vmax)/2,hu=(umax-umin)/2+16,hv=((vmax-vmin)/2+14)*Math.sin(Math.max(el,.25))+16;
  const need=1.18*Math.max(hu/(tanV*asp),hv/tanV);
  DF+=(need-DF)*Math.min(1,dt*(need>DF?5:1.2));
  const kc=Math.min(1,dt*3);CU+=(cu-CU)*kc;CV+=(cv-CV)*kc;
  const zf=1+(zoom-1)*(1-w);
  const distN=(CAMD.dist+sp*TUNE.pull)*zoom,distF=Math.max(DF,60)*zf*(1+.08*w);
  const cvK=caveK(s.x-ISL.x,s.z-ISL.z);el=el+(Math.min(el,.2)-el)*cvK;const distW=(distN+(distF-distN)*mc)*(1-.4*cvK),dist=Math.min(distW,Math.exp(Math.log(6000)*(1-cvK)+Math.log(58)*cvK));   // in the cave the camera cannot pull back past 58, so it never ends up behind the rock
  const lead=CAMD.lead*Math.max(0,ca)*(1-mc);
  const zk=Math.max(0,Math.min(1,(zoom-.22)/.78)),LK=boat.position.y+9.6+(CAMD.look-9.6)*zk*zk*(3-2*zk);   // zooming in closes on the top of the box, not the mast head; the target rides the swell with her
  const ox=s.x+(rx*CU+fx2*CV)*mc,oz=s.z+(rz*CU+fz2*CV)*mc;
  camT.set(ox+hx*Math.cos(el)*dist,LK+.5+Math.sin(el)*dist,oz+hz*Math.cos(el)*dist);
  const lookT=LKT.set(ox+tmp.x*lead,LK,oz+tmp.z*lead);if(typeof POOL!=='undefined')POOL.cam(s,dt,mc,camT,lookT);   // in an island's pool the camera comes down beside the boat, the box as its focus (16-pool-camera.js)
  if(typeof sessCam==='function')sessCam(ox,LK,oz,camT);   // the session islands: the camera is held short of rock (11-session-islands.js)
  if(!(window.ISLAND_LAB&&ISLAND_LAB.camStep(dt))&&!(typeof SAT!=='undefined'&&SAT.camStep(dt))/* the Satellite map takes the camera up (23-satellite.js) */&&!czCam(dt,asp,tanV,lookT.x,lookT.y,lookT.z,camT)){
  if(isFinite(camT.x+camT.y+camT.z)){if(!isFinite(cam.position.x+cam.position.y+cam.position.z))cam.position.copy(camT);cam.position.lerp(camT,1-Math.exp(-dt*(7-3*mc)));if(typeof sessCam==='function')sessCam(ox,LK,oz,cam.position)}
  chiLookCam(lookT.x,lookT.y,lookT.z,dt,camT);
  }
  const seaX=window.ISLAND_LAB&&ISLAND_LAB.godMode?ISLAND_LAB.tx:s.x,seaZ=window.ISLAND_LAB&&ISLAND_LAB.godMode?ISLAND_LAB.tz:s.z;
  surf.position.set(Math.round(seaX/25)*25,0,Math.round(seaZ/25)*25);bed.position.set(seaX,-60,seaZ);surf.material.uniforms.cam.value.copy(cam.position);bed.material.uniforms.cam.value.copy(cam.position);starMat.uniforms.t.value=s.t;
  updateFleet(dt,s);
  spdEl.textContent=(Math.abs(s.v)*.5).toFixed(1)+' kn';llStep(s,dt);
  if(typeof EAGLE!=='undefined')EAGLE.step(dt,s);   // eagle vision: the camera rides with the eagle (19-eagle-vision.js)
  if(typeof HOLD!=='undefined'&&HOLD.render(dt))return;   /* below deck, after the boat has moved */
  if(!(typeof PHOTO!=='undefined'&&PHOTO.render()))R.render(S,cam);   // the camera's viewfinder draws the frame through its effects (26-camera.js)
}
cam.position.set(0,15,40);frame();
