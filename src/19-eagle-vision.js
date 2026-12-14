// 19 · eagle vision (draft, Gabriel 14 Dec 2026)
// Shift+E (or "Eagle vision" in the menu): an eagle comes to follow the boat, and you see through its eyes. You cannot steer it: it wanders round
// the boat on its own, soaring in long slow curves on still wings, with only the odd few wingbeats to climb, and the camera rides a little
// above and behind it, looking over its wing, so the eagle stays in view. While it lasts the edge of the screen falls into shadow, with a few
// pale motes and, now and then, the ghost of a flower opening (a monotone nod to the cover of Castaneda's "The Teachings of Don Juan").
// Shift+E again hands the view back to the boat.
// The eagle (assets/eagle.glb) is only fetched the first time eagle vision is called. It came rigged; tools/eagle-glb.py made its soaring clip
// and folded the legs up under the body in Blender. The boat is still rowed as usual while you see as the eagle.
// Two hooks in the main loop (10): EAGLE.pre() at the start of a frame gives the chase camera back its own place, and EAGLE.step() just before
// the render moves the camera to the eagle, so the chase camera keeps easing on underneath and the hand-back is smooth.
// The dials below are drafts to push against.
const EAGLE={
  on:false,
  k:0,              // 0 the boat's camera, 1 the eagle's (eased)
  ease:.9,          // how fast it eases in and out (per second)
  scale:9,          // the eagle's size (the model is about 1.6 across the wings; 9 makes it about 14, half the boat's length)
  height:[34,64],   // it wanders between these heights above the water
  radius:[30,95],   // and this far from the boat
  clear:22,         // it keeps at least this far above land
  speed:[30,170],   // its slowest and fastest air speed
  behind:24,        // the middle of its wandering sits this far behind the boat
  turn:.42,         // how fast it can turn (radians a second): slow, wide curves
  bank:.45,         // the most it leans into a turn (radians)
  wander:[6,12],    // it changes its mind about where to drift every this many seconds
  trim:.3,          // the model's nose lifted by this much (radians), so it flies level
  beats:{rest:9,n:[2,3],rate:.7},   // the odd wingbeats: at least this many seconds apart, this many at a time, this slow
  cam:{back:17,up:6.5,side:6,tilt:.19,toBoat:.3,roll:.2,follow:3.5},   // the camera: behind, above, beside (over the right wing); how far it looks down (radians), how far it turns towards the boat
  glow:{night:.55,day:.12},   // the eagle's own soft light, so it reads against dark land at night
  border:1,         // the border's strength
};
(function(){
  const fwdV=new THREE.Vector3(),P=new THREE.Vector3(),B=new THREE.Vector3(),R0=new THREE.Quaternion(),Z0=new THREE.Vector3(0,0,1),L=new THREE.Vector3(),Q=new THREE.Quaternion(),M=new THREE.Matrix4();
  const chP=new THREE.Vector3(),chQ=new THREE.Quaternion(),eP=new THREE.Vector3(),eL=new THREE.Vector3();let held=false,fresh=true;
  const E={x:0,y:40,z:0,a:0,v:40,vy:0,bank:0,pitch:0,th:0,om:.3,r:60,h:45,next:0,flap:0,beat:0,rest:4};
  const rnd=(a,b)=>a+Math.random()*(b-a),sm=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
  const ground=(x,z)=>Math.max(-60,typeof islGround==='function'?islGround(x,z):-60,typeof sessGround==='function'?sessGround(x,z):-60);
  const wrapA=a=>Math.atan2(Math.sin(a),Math.cos(a));

  // the model, fetched once, on first use
  const grp=new THREE.Group();grp.rotation.order='YZX';grp.visible=false;S.add(grp);
  let mixer=null,act={},loading=false;
  function load(){if(loading)return;loading=true;
    fetch('assets/eagle.glb').then(r=>{if(!r.ok)throw new Error('eagle.glb '+r.status);return r.arrayBuffer()}).then(buf=>new THREE.GLTFLoader().parse(buf,'',g=>{
      const m=g.scene;m.traverse(o=>{if(o.isMesh){o.frustumCulled=false;o.castShadow=false;const mt=o.material;mt.alphaTest=.5;mt.transparent=false;mt.depthWrite=true;mt.side=THREE.DoubleSide;mt.envMapIntensity=.6;mt.specularColor&&mt.specularColor.setScalar(1);mt.emissiveMap=mt.map;mt.emissive=new THREE.Color(1,1,1);EAGLE.mat=mt;mt.needsUpdate=true}});
      mixer=new THREE.AnimationMixer(m);g.animations.forEach(c=>{const a=mixer.clipAction(c);a.play();a.setEffectiveWeight(c.name==='fly'?0:1);if(c.name==='fly')a.timeScale=EAGLE.beats.rate;act[c.name]=a});
      // the model's own centre (the top of its spine) goes to the group's origin, so it turns and banks about its body
      mixer.setTime(0);m.updateMatrixWorld(true);const sp=m.getObjectByName('Bip01_Spine1'),c=new THREE.Vector3();if(sp)sp.getWorldPosition(c);m.position.sub(c);
      const s=new THREE.Group();s.scale.setScalar(EAGLE.scale);s.rotation.z=EAGLE.trim;s.add(m);grp.add(s);EAGLE.model=s},e=>console.warn('eagle',e))).catch(e=>{console.warn(e);loading=false})}

  // where the eagle starts: behind the boat, a little above the chase camera, flying her way
  function start(){const s=state;fwdV.set(-Math.cos(s.h),0,Math.sin(s.h));
    E.x=s.x-fwdV.x*70;E.z=s.z-fwdV.z*70;E.y=Math.max(40,ground(E.x,E.z)+EAGLE.clear);E.a=Math.atan2(fwdV.z,fwdV.x);E.v=Math.max(40,Math.abs(s.v)+20);E.vy=0;E.bank=0;
    E.th=Math.atan2(fwdV.z,fwdV.x)+rnd(-.8,.8);E.om=rnd(-.15,.15);E.r=rnd(40,70);E.h=rnd(40,55);E.next=rnd(3,6);E.flap=0;E.beat=0;E.rest=3;fresh=true}

  // its flight: it wanders round the boat on a slowly changing circle and height, and flies towards that point as an eagle does:
  // on still wings, in long slow curves, leaning gently into them, never stopping in the air; it beats its wings only now and then,
  // two or three slow beats to climb or catch up, and then holds them out again
  function fly(dt){const s=state,sp=Math.abs(s.v+(s.vb||0));
    E.next-=dt;if(E.next<=0){E.next=rnd(EAGLE.wander[0],EAGLE.wander[1]);E.om=rnd(-.22,.22);E.r=rnd(EAGLE.radius[0],EAGLE.radius[1]);E.h=rnd(EAGLE.height[0],EAGLE.height[1])}
    E.th+=E.om*dt;
    fwdV.set(-Math.cos(s.h),0,Math.sin(s.h));const lead=Math.min(60,sp*.3)-EAGLE.behind;   // the ring it wanders on sits a little behind her, so it follows rather than leads
    const tx=s.x+fwdV.x*lead+Math.cos(E.th)*E.r,tz=s.z+fwdV.z*lead+Math.sin(E.th)*E.r;
    const dx=tx-E.x,dz=tz-E.z,d=Math.hypot(dx,dz);
    const want=Math.max(EAGLE.speed[0],Math.min(EAGLE.speed[1],d*.5+sp*.9));
    E.v+=(want-E.v)*Math.min(1,dt*.35);
    // turning: it eases into a turn and out of it, never quicker than EAGLE.turn
    const tr=Math.max(-EAGLE.turn,Math.min(EAGLE.turn,wrapA(Math.atan2(dz,dx)-E.a)*.6));E.tr=(E.tr||0)+(tr-(E.tr||0))*Math.min(1,dt*.9);E.a+=E.tr*dt;
    E.bank+=(Math.max(-EAGLE.bank,Math.min(EAGLE.bank,E.tr*E.v/45))-E.bank)*Math.min(1,dt*1.2);
    const fx=Math.cos(E.a),fz=Math.sin(E.a);E.x+=fx*E.v*dt;E.z+=fz*E.v*dt;
    // height: over the water its wandering height; over land it rises to clear it (looking well ahead)
    let g=ground(E.x,E.z);g=Math.max(g,ground(E.x+fx*E.v*1.5,E.z+fz*E.v*1.5));const ty=Math.max(E.h,g+EAGLE.clear+12);
    E.vy+=(Math.max(-7,Math.min(14,(ty-E.y)*.35))-E.vy)*Math.min(1,dt*.8);E.y+=E.vy*dt;if(E.y<g+EAGLE.clear)E.y=g+EAGLE.clear;
    E.pitch+=(Math.atan2(E.vy,E.v)*.6-E.pitch)*Math.min(1,dt*1.5);
    // the odd wingbeats: a few slow beats when it has to climb or catch up, then long rests on still wings
    const B=EAGLE.beats;E.rest-=dt;
    if(E.beat<=0&&E.rest<=0&&(ty-E.y>12||want>E.v+25)){E.beat=(B.n[0]+Math.round(Math.random()*(B.n[1]-B.n[0])))*(act.fly?act.fly.getClip().duration/B.rate:1.6);if(act.fly)act.fly.time=act.fly.getClip().duration*.1;E.rest=B.rest}
    E.beat-=dt;E.flap+=((E.beat>0?1:0)-E.flap)*Math.min(1,dt*2);
    grp.position.set(E.x,E.y,E.z);grp.rotation.set(E.bank,-E.a,E.pitch);
    if(mixer){if(act.fly)act.fly.setEffectiveWeight(E.flap);if(act.soar)act.soar.setEffectiveWeight(1-E.flap);mixer.update(dt)}}

  // where the camera wants to be: a little above, behind and to the right of the eagle, looking ahead and down,
  // drawn partway towards the boat when she is in front of it (so she drifts in and out of view as it wanders)
  function aim(){const C=EAGLE.cam,fx=Math.cos(E.a),fz=Math.sin(E.a),rx=-fz,rz=fx;
    P.set(E.x-fx*C.back+rx*C.side,E.y+C.up,E.z-fz*C.back+rz*C.side);
    const g=ground(P.x,P.z)+4;if(P.y<g)P.y=g;
    // it looks along the eagle's way, a little down, turned partway towards the boat when she is ahead
    const bx=boat.position.x-P.x,bz=boat.position.z-P.z,bd=Math.hypot(bx,bz)||1,w=C.toBoat*Math.max(0,(bx*fx+bz*fz)/bd),ya=E.a+wrapA(Math.atan2(bz,bx)-E.a)*w;
    L.set(P.x+Math.cos(ya)*Math.cos(C.tilt)*100,P.y-Math.sin(C.tilt)*100,P.z+Math.sin(ya)*Math.cos(C.tilt)*100)}

  // the frame: called by 10 at the start (give the chase camera its own place back) and before the render (move the camera to the eagle)
  EAGLE.pre=function(){if(held){cam.position.copy(chP);cam.quaternion.copy(chQ);held=false}};
  EAGLE.step=function(dt,s){
    const busy=(typeof cz!=='undefined'&&cz.on)||(typeof CUT!=='undefined'&&CUT.on&&!CUT.camOff)||(window.ISLAND_LAB&&ISLAND_LAB.godMode)||(typeof cine!=='undefined'&&cine.on)||(typeof schoolK!=='undefined'&&schoolK>.01);
    const want=EAGLE.on&&!busy&&!!EAGLE.model?1:0;
    EAGLE.k+=(want-EAGLE.k)*Math.min(1,dt*EAGLE.ease*(want?1:1.4));if(EAGLE.k<.002&&!want)EAGLE.k=0;if(EAGLE.k>.998)EAGLE.k=1;
    if(EAGLE.on||EAGLE.k>0){fly(dt)}
    grp.visible=!!EAGLE.model&&(EAGLE.on||EAGLE.k>0);
    if(EAGLE.mat)EAGLE.mat.emissiveIntensity=document.documentElement.dataset.theme==='light'?EAGLE.glow.day:EAGLE.glow.night;
    border(dt,sm(EAGLE.on&&!busy?Math.max(EAGLE.k,.35*!!EAGLE.on):EAGLE.k));
    if(EAGLE.k<=0){fresh=true;return}
    aim();
    if(fresh){eP.copy(P);eL.copy(L);fresh=false}
    const f=1-Math.exp(-dt*EAGLE.cam.follow);eP.lerp(P,f);eL.lerp(L,f);
    chP.copy(cam.position);chQ.copy(cam.quaternion);held=true;
    M.lookAt(eP,eL,cam.up);Q.setFromRotationMatrix(M);
    Q.multiply(R0.setFromAxisAngle(Z0,-E.bank*EAGLE.cam.roll));   // the view leans a little with the eagle's bank
    const k=sm(EAGLE.k);cam.position.lerpVectors(chP,eP,k);cam.quaternion.slerpQuaternions(chQ,Q,k);
    cam.updateMatrixWorld();
    if(typeof surf!=='undefined'&&surf.material.uniforms.cam)surf.material.uniforms.cam.value.copy(cam.position);
    if(typeof bed!=='undefined'&&bed.material.uniforms.cam)bed.material.uniforms.cam.value.copy(cam.position)};

  // ---- the border: the edge of the screen falls into shadow ----
  // In the sea's own graphic language: one colour (the ink of the page, pale at night, dark by day), a hairline frame like the panels,
  // plain type like the lat/lon readout, and a deep shadow closing in from the edges. In the shadow a few pale motes drift, each with a soft
  // halo (drawn on a half-size canvas and stretched, so they bloom), and now and then the ghost of a flower opens and fades: the only
  // trace of the Castaneda cover. (Gabriel, 14 Dec 2026: monotone, less rainbow and gradient, more shadow.)
  const css=document.createElement('style');css.textContent=
    '#egb{position:fixed;inset:0;width:100%;height:100%;z-index:2;pointer-events:none;opacity:0}'+
    '#egf{position:fixed;z-index:2;pointer-events:none;inset:calc(12px + env(safe-area-inset-top,0px)) max(12px,env(safe-area-inset-right,0px)) calc(12px + env(safe-area-inset-bottom,0px)) max(12px,env(safe-area-inset-left,0px));border:1px solid var(--line);opacity:0}'+
    '#egl{position:fixed;z-index:4;left:0;right:0;bottom:calc(24px + env(safe-area-inset-bottom,0px));text-align:center;font-family:var(--font);font-size:13px;letter-spacing:.04em;color:var(--ink);text-shadow:0 0 12px var(--bg),0 0 4px var(--bg);pointer-events:none;opacity:0}'+
    '#egl small{display:block;font-size:11px;color:var(--mute);margin-top:2px}'+
    '@media (pointer:coarse){#egl small{display:none}}';
  document.head.appendChild(css);
  const bc=document.createElement('canvas');bc.id='egb';bc.setAttribute('aria-hidden','true');
  const fr=document.createElement('div');fr.id='egf';fr.setAttribute('aria-hidden','true');
  const lb=document.createElement('div');lb.id='egl';lb.setAttribute('role','status');lb.innerHTML='eagle vision<small>shift e to come back to the boat</small>';
  const cvEl=document.getElementById('c');document.body.insertBefore(bc,cvEl.nextSibling);document.body.insertBefore(fr,bc.nextSibling);document.body.appendChild(lb);
  const bx=bc.getContext('2d');
  const still=matchMedia('(prefers-reduced-motion: reduce)');
  const sprite=(w,h)=>{const o=document.createElement('canvas');o.width=w;o.height=h||w;return o};
  const ink=light=>light?[29,27,34]:[227,239,232],shade=light=>light?[29,27,34]:[4,17,12];   // the page's --ink and (night) --bg
  let W=0,H=0,still0=null,GL=null,PT=null,theme=null;const motes=[],blooms=[];let nextBloom=2;
  // a mote: a small light with a soft halo (halation) in the page's ink
  function glow([r,g,b]){const o=sprite(64),x=o.getContext('2d'),gr=x.createRadialGradient(32,32,0,32,32,32);
    gr.addColorStop(0,`rgba(${r},${g},${b},1)`);gr.addColorStop(.1,`rgba(${r},${g},${b},.75)`);gr.addColorStop(.32,`rgba(${r},${g},${b},.2)`);gr.addColorStop(1,`rgba(${r},${g},${b},0)`);x.fillStyle=gr;x.fillRect(0,0,64,64);return o}
  // a petal: long, soft, faint
  function petal([r,g,b]){const o=sprite(96,24),x=o.getContext('2d');x.translate(48,12);x.scale(4,1);const gr=x.createRadialGradient(0,0,0,0,0,12);
    gr.addColorStop(0,`rgba(${r},${g},${b},.7)`);gr.addColorStop(.5,`rgba(${r},${g},${b},.25)`);gr.addColorStop(1,`rgba(${r},${g},${b},0)`);x.fillStyle=gr;x.fillRect(-12,-12,24,24);return o}
  // the still layer (built when the size or the theme changes): the shadow closing in from the edges, deepest in the corners
  function build(light){W=Math.max(2,Math.round(innerWidth*.5));H=Math.max(2,Math.round(innerHeight*.5));bc.width=W;bc.height=H;theme=light;
    GL=glow(ink(light));PT=petal(ink(light));
    still0=sprite(W,H);const x=still0.getContext('2d'),[r,g,b]=shade(light),A=light?.5:1;
    const v=x.createRadialGradient(W/2,H/2,Math.min(W,H)*.3,W/2,H/2,Math.hypot(W,H)*.55);
    v.addColorStop(0,`rgba(${r},${g},${b},0)`);v.addColorStop(.5,`rgba(${r},${g},${b},${A*.4})`);v.addColorStop(.8,`rgba(${r},${g},${b},${A*.85})`);v.addColorStop(1,`rgba(${r},${g},${b},${A})`);x.fillStyle=v;x.fillRect(0,0,W,H);
    // and a narrower band of shadow along each edge, so it reads as a frame and not only a vignette
    const m=Math.min(W,H)*.12;[[0,0,0,m,0,0,W,m],[0,H,0,H-m,0,H-m,W,m],[0,0,m,0,0,0,m,H],[W,0,W-m,0,W-m,0,m,H]].forEach(([x0,y0,x1,y1,rx,ry,rw,rh])=>{
      const e=x.createLinearGradient(x0,y0,x1,y1);e.addColorStop(0,`rgba(${r},${g},${b},${A*.75})`);e.addColorStop(1,`rgba(${r},${g},${b},0)`);x.fillStyle=e;x.fillRect(rx,ry,rw,rh)});
    motes.length=0;for(let i=0;i<46;i++)motes.push(mote(true))}
  // a mote lives in the band round the edge, drifting slowly along it
  function mote(any){const e=Math.random()*4|0,m=Math.min(W,H),d=Math.abs((Math.random()+Math.random()+Math.random()-1.5)/1.5)*m*.15,t=Math.random();
    const x=e===0?t*W:e===1?t*W:e===2?d:W-d,y=e===0?d:e===1?H-d:t*H;
    return{x,y,r:m*rnd(.008,.035),life:rnd(6,12),age:any?rnd(0,8):0,vx:(e<2?rnd(-1,1):rnd(-.2,.2))*m*.008,vy:(e<2?rnd(-.2,.2):rnd(-1,1))*m*.008,ph:rnd(0,6.28)}}
  // the ghost of a flower: petals unfolding from a small bright heart, somewhere in the shadow, then fading
  function bloom(){const m=Math.min(W,H),e=Math.random()*4|0,t=rnd(.1,.9),d=m*rnd(.03,.09);
    blooms.push({x:e===0?t*W:e===1?t*W:e===2?d:W-d,y:e===0?d:e===1?H-d:t*H,n:14+(Math.random()*6|0),R:m*rnd(.06,.1),age:0,life:rnd(5,7),rot:rnd(0,6.28),spin:rnd(-.05,.05)})}
  function border(dt,a){
    const o=a*EAGLE.border;bc.style.opacity=o;fr.style.opacity=o;lb.style.opacity=o;
    if(o<=.001){bc.hidden=true;return}bc.hidden=false;
    const light=document.documentElement.dataset.theme==='light';if(Math.round(innerWidth*.5)!==W||Math.round(innerHeight*.5)!==H||theme!==light)build(light);
    const slow=still.matches?.2:1,T=performance.now()/1000;
    bx.globalCompositeOperation='source-over';bx.globalAlpha=1;bx.clearRect(0,0,W,H);bx.drawImage(still0,0,0);
    bx.globalCompositeOperation=light?'source-over':'lighter';const amp=light?.35:.5;
    for(let i=0;i<motes.length;i++){const p=motes[i];p.age+=dt*slow;if(p.age>p.life){motes[i]=mote(false);continue}
      p.x+=p.vx*dt*slow;p.y+=p.vy*dt*slow;const f=Math.sin(Math.PI*p.age/p.life),tw=.8+.2*Math.sin(T*.9+p.ph);
      const edge=1-sm(Math.min(p.x,W-p.x,p.y,H-p.y)/(Math.min(W,H)*.18));   // strongest at the very edge
      bx.globalAlpha=Math.max(0,f*tw*edge)*amp;const r=p.r;bx.drawImage(GL,p.x-r,p.y-r,r*2,r*2)}
    if(!still.matches){nextBloom-=dt;if(nextBloom<=0){bloom();nextBloom=rnd(4,7)}}
    for(let i=blooms.length-1;i>=0;i--){const b=blooms[i];b.age+=dt;if(b.age>b.life){blooms.splice(i,1);continue}
      const u=b.age/b.life,open=1-Math.pow(1-Math.min(1,u*1.4),3),fade=(u<.3?u/.3:1-sm((u-.5)/.5))*amp*.55,len=b.R*open;b.rot+=b.spin*dt;
      bx.save();bx.translate(b.x,b.y);bx.globalAlpha=fade;
      for(let k=0;k<b.n;k++){bx.save();bx.rotate(b.rot+k*Math.PI*2/b.n);bx.drawImage(PT,len*.14,-len*.09,len,len*.18);bx.restore()}
      const hr=len*.18+1;bx.drawImage(GL,-hr,-hr,hr*2,hr*2);bx.restore()}
    bx.globalAlpha=1;bx.globalCompositeOperation='source-over'}

  // ---- turning it on and off: Shift+E, or the menu ----
  function set(on){EAGLE.on=on;if(on){load();if(EAGLE.k<=0)start()}
    if(mb){mb.querySelector('.v').textContent=on?'On':'Off';mb.setAttribute('aria-pressed',on?'true':'false')}}
  EAGLE.set=set;
  addEventListener('keydown',e=>{if(e.code!=='KeyE'||!e.shiftKey||e.metaKey||e.ctrlKey||e.altKey||e.repeat||/INPUT|TEXTAREA|SELECT/.test((e.target||{}).tagName||''))return;
    if(window.ISLAND_LAB&&ISLAND_LAB.godMode)return;e.preventDefault();set(!EAGLE.on)});
  // in the menu too (for phones and tablets, which have no Shift+E)
  const pm=document.getElementById('pm');let mb=null;
  if(pm){mb=document.createElement('button');mb.className='bx';mb.type='button';mb.setAttribute('role','menuitemcheckbox');mb.setAttribute('aria-pressed','false');mb.setAttribute('aria-label','eagle vision (shift e)');
    mb.innerHTML='<span>Eagle vision</span><span class="v">Off</span>';pm.appendChild(mb);
    mb.addEventListener('click',()=>{set(!EAGLE.on);const pf=document.getElementById('pf');if(pf&&pf.getAttribute('aria-expanded')==='true')pf.click();if(cvEl)cvEl.focus({preventScroll:true})})}
})();
