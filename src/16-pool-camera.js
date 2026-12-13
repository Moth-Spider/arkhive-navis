// 16 · the pool view (draft, Gabriel 13 Dec 2026)
// When the boat comes into an island's pool (the water round its box: I.P about I.px, I.pu in 11), or near enough that the box opens,
// the camera comes down low beside the boat with the box as the focus. An item brought into focus from the box then comes
// to the side of the boat, so the boat, the box and the item are all in view together. Leaving the pool gives the chase camera back.
// The camera is still held short of rock by sessCam (11) after this, so it never ends up inside the land (CLAUDE.md, foundations).
// Key V turns the pool view off and on (not kept). The dials below are drafts to push against.
const POOL={
  on:true,
  k:0,          // 0 the chase camera, 1 the pool view (eased in and out)
  ease:1.1,     // how fast it eases in and out (per second)
  margin:8,     // the pool view begins this far outside the pool's edge (or when the box opens, SESS.openAt)
  leave:25,     // and lets go this far outside it, so it does not flicker at the edge
  back:42,      // the camera: this far behind the boat (away from the box)
  side:40,      // this far to the side (right, looking at the box)
  up:8,         // this high above the water
  lookAt:.55,   // it looks at a point this share of the way from the boat to the box
  lookUp:10,    // at this height above the water (the items rise about 14 above the box)
  item:{side:20,near:6,up:11,frac:.24},   // an item in focus: this far beside the boat (on the far side from the box as you see it), this much nearer you, this high, filling this share of the view's height
  ux:0,uz:-1,   // the direction from the boat to the box, smoothed
  rot:0,        // how far round the boat the camera has had to go to see past rock
};
(function(){
  const P=new THREE.Vector3(),L=new THREE.Vector3(),bp=new THREE.Vector3();
  // is the boat in this island's pool? (with a little give on the way out)
  function inPool(I,s){const db=Math.hypot(s.x-I.box.grp.position.x,s.z-I.box.grp.position.z),dp=Math.hypot(s.x-(I.cx+I.px),s.z-(I.cz+I.pu)),g=POOL.k>.5?POOL.leave:POOL.margin;
    return dp<I.P+g||db<SESS.openAt+(POOL.k>.5?POOL.leave:0)}
  let I0=null;
  // how far along the line from the boat to a camera place it is clear of rock (1: all of it)
  const ROT=[0,-.4,.4,-.8,.8,-1.2,1.2,-1.6,1.6];
  function clear(x0,y0,z0,p){const N=16,g=SESS.camGap+2;for(let k=1;k<=N;k++){const t=k/N;if(sessGround(x0+(p.x-x0)*t,z0+(p.z-z0)*t)+g>y0+(p.y-y0)*t)return (k-1)/N}return 1}
  // 0 on a wide screen, up to 1 on a tall phone
  POOL.narrow=()=>{const a=(isFinite(cam.aspect)&&cam.aspect>.2)?cam.aspect:1.6;return Math.max(0,Math.min(1,(1.3-a)/.8))};
  // called by the main loop (10) with the chase camera's wanted place (camT) and what it looks at (lk); in the pool both are moved
  POOL.cam=function(s,dt,mc,camT,lk){
    const I=SESS.at,want=POOL.on&&I&&I.box&&I.box.grp.visible&&mc<.01&&inPool(I,s)?1:0;
    if(want)I0=I;
    POOL.k+=(want-POOL.k)*Math.min(1,dt*POOL.ease);if(POOL.k<.002){POOL.k=0;return}if(POOL.k>.998)POOL.k=1;
    const J=I0;if(!J||!J.box)return;
    J.box.grp.getWorldPosition(bp);
    const dx=bp.x-s.x,dz=bp.z-s.z,d=Math.hypot(dx,dz);
    if(d>12){const a=Math.min(1,dt*2);POOL.ux+=(dx/d-POOL.ux)*a;POOL.uz+=(dz/d-POOL.uz)*a;const n=Math.hypot(POOL.ux,POOL.uz)||1;POOL.ux/=n;POOL.uz/=n}
    const ux=POOL.ux,uz=POOL.uz,vx=-uz,vz=ux,y0=boat.position.y;
    // on a narrow (phone) screen there is less room across: the camera comes round behind the boat and a little higher, so the box stands above and beyond her
    const nw=POOL.narrow(),bk=POOL.back*(1+.5*nw),sd=POOL.side*(1-.7*nw),hu=POOL.up*(1+1.2*nw);
    // the viewer can still turn (drag) and draw in or out (wheel) round the boat
    const zf=Math.max(.6,Math.min(1.8,zoom)),ox=(-ux*bk+vx*sd)*zf,oz=(-uz*bk+vz*sd)*zf,y1=y0+hu*zf,ya=uYaw-CAMD.yaw;
    // in a tight pool the rock would pull the camera in on top of the boat (sessCam), so first look round her for a clear line of sight: the planned side, then further round either way
    const at=r=>{const c=Math.cos(ya+r),sn=Math.sin(ya+r);P.set(s.x+ox*c-oz*sn,y1,s.z+ox*sn+oz*c);return P};
    let best=0,bf=-1;for(const r of ROT){const f=clear(s.x,y0+9.6,s.z,at(r));if(f>bf+.02){bf=f;best=r}if(f>=1)break}
    POOL.rot+=(best-POOL.rot)*Math.min(1,dt*1.5);at(POOL.rot);
    // if from there the boat stands in front of the box, rise until the box shows over her
    {const a1=Math.atan2(s.z-P.z,s.x-P.x),a2=Math.atan2(bp.z-P.z,bp.x-P.x),sep=Math.abs(Math.atan2(Math.sin(a2-a1),Math.cos(a2-a1)));P.y+=Math.max(0,.25-sep)/.25*16*zf}
    L.set(s.x+dx*POOL.lookAt,y0+POOL.lookUp,s.z+dz*POOL.lookAt);
    camT.lerp(P,POOL.k);lk.lerp(L,POOL.k)};
  // where an item in focus goes: beside the boat, on the far side of her from the box as you see it, at about her distance from the camera and always well inside the view
  // (11's focusStep asks for it; t is the old place in front of the camera, in world space). On a phone it rises a little above her
  const C=new THREE.Vector3(),F=new THREE.Vector3();
  POOL.beside=function(t){const it=POOL.item,nw=POOL.narrow();
    C.copy(cam.position);cam.getWorldDirection(F);F.y=0;F.normalize();const rx=-F.z,rz=F.x;
    const bx=state.x-C.x,bz=state.z-C.z,depth=Math.max(18,bx*F.x+bz*F.z)-it.near,lat=bx*rx+bz*rz;
    I0.box.grp.getWorldPosition(bp);const sb=((bp.x-C.x)*rx+(bp.z-C.z)*rz)/Math.max(1,(bp.x-C.x)*F.x+(bp.z-C.z)*F.z)>lat/Math.max(1,depth+it.near)?1:-1;
    const tanH=Math.tan(cam.fov*Math.PI/360)*((isFinite(cam.aspect)&&cam.aspect>.2)?cam.aspect:1.6),lim=.5*depth*tanH;
    const l=Math.max(-lim,Math.min(lim,lat-sb*it.side*(1-.6*nw)));
    P.set(C.x+F.x*depth+rx*l,boat.position.y+it.up+10*nw,C.z+F.z*depth+rz*l);t.lerp(P,POOL.k)};
  addEventListener('keydown',e=>{if(e.code!=='KeyV'||e.metaKey||e.ctrlKey||/INPUT|TEXTAREA|SELECT/.test((e.target||{}).tagName||''))return;POOL.on=!POOL.on});
})();
