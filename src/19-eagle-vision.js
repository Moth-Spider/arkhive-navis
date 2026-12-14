// 19 · eagle vision (draft, Gabriel 14 Dec 2026)
// Shift+E (or "Eagle vision" in the menu): an eagle comes to follow the boat, and you see through its eyes. You cannot steer it: it wanders round
// the boat on its own, circling, climbing and gliding, and the camera rides a little above and behind it, looking over its wing, so the eagle
// stays in view. A soft border of halation-like light comes up round the screen while it lasts (pinks, a rainbow arch, flowers opening),
// after the cover of Castaneda's "The Teachings of Don Juan". Shift+E again hands the view back to the boat.
// The eagle (assets/eagle.glb) is only fetched the first time eagle vision is called. It came rigged with its own flight cycles; the legs were
// folded back under the tail for flight in Blender (tools/eagle-glb.py). The boat is still rowed as usual while you see as the eagle.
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
  speed:[26,190],   // its slowest and fastest air speed
  behind:24,       // the middle of its wandering sits this far behind the boat
  turn:1.05,        // how fast it can turn (radians a second)
  cam:{back:17,up:6.5,side:6,tilt:.19,toBoat:.3,roll:.3,follow:7},   // the camera: behind, above, beside (over the right wing); how far it looks down (radians), how far it turns towards the boat
  glow:{night:.55,day:.12},   // the eagle's own soft light, so it reads against dark land at night
  border:1,         // the border's strength
};
(function(){
  const fwdV=new THREE.Vector3(),P=new THREE.Vector3(),B=new THREE.Vector3(),R0=new THREE.Quaternion(),Z0=new THREE.Vector3(0,0,1),L=new THREE.Vector3(),Q=new THREE.Quaternion(),M=new THREE.Matrix4();
  const chP=new THREE.Vector3(),chQ=new THREE.Quaternion(),eP=new THREE.Vector3(),eL=new THREE.Vector3();let held=false,fresh=true;
  const E={x:0,y:40,z:0,a:0,v:40,vy:0,bank:0,pitch:0,th:0,om:.3,r:60,h:45,next:0,flap:1};
  const rnd=(a,b)=>a+Math.random()*(b-a),sm=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
  const ground=(x,z)=>Math.max(-60,typeof islGround==='function'?islGround(x,z):-60,typeof sessGround==='function'?sessGround(x,z):-60);
  const wrapA=a=>Math.atan2(Math.sin(a),Math.cos(a));

  // the model, fetched once, on first use
  const grp=new THREE.Group();grp.rotation.order='YZX';grp.visible=false;S.add(grp);
  let mixer=null,act={},loading=false;
  function load(){if(loading)return;loading=true;
    fetch('assets/eagle.glb').then(r=>{if(!r.ok)throw new Error('eagle.glb '+r.status);return r.arrayBuffer()}).then(buf=>new THREE.GLTFLoader().parse(buf,'',g=>{
      const m=g.scene;m.traverse(o=>{if(o.isMesh){o.frustumCulled=false;o.castShadow=false;const mt=o.material;mt.alphaTest=.5;mt.transparent=false;mt.depthWrite=true;mt.side=THREE.DoubleSide;mt.envMapIntensity=.6;mt.specularColor&&mt.specularColor.setScalar(1);mt.emissiveMap=mt.map;mt.emissive=new THREE.Color(1,1,1);EAGLE.mat=mt;mt.needsUpdate=true}});
      mixer=new THREE.AnimationMixer(m);g.animations.forEach(c=>{const a=mixer.clipAction(c);a.play();a.setEffectiveWeight(c.name==='fly'?1:0);act[c.name]=a});
      // the model's own centre (the top of its spine) goes to the group's origin, so it turns and banks about its body
      mixer.setTime(0);m.updateMatrixWorld(true);const sp=m.getObjectByName('Bip01_Spine1'),c=new THREE.Vector3();if(sp)sp.getWorldPosition(c);m.position.sub(c);
      const s=new THREE.Group();s.scale.setScalar(EAGLE.scale);s.add(m);grp.add(s);EAGLE.model=s},e=>console.warn('eagle',e))).catch(e=>{console.warn(e);loading=false})}

  // where the eagle starts: behind the boat, a little above the chase camera, flying her way
  function start(){const s=state;fwdV.set(-Math.cos(s.h),0,Math.sin(s.h));
    E.x=s.x-fwdV.x*70;E.z=s.z-fwdV.z*70;E.y=Math.max(40,ground(E.x,E.z)+EAGLE.clear);E.a=Math.atan2(fwdV.z,fwdV.x);E.v=Math.max(40,Math.abs(s.v)+20);E.vy=0;E.bank=0;
    E.th=Math.atan2(fwdV.z,fwdV.x)+rnd(-.8,.8);E.om=rnd(-.4,.4);E.r=rnd(40,70);E.h=rnd(40,55);E.next=rnd(2,4);fresh=true}

  // its flight: it wanders round the boat on a slowly changing circle and height, and flies towards that point as a bird does
  // (never stopping in the air, turning only so fast, banking into turns, flapping to climb or catch up, gliding otherwise)
  function fly(dt){const s=state,sp=Math.abs(s.v+(s.vb||0));
    E.next-=dt;if(E.next<=0){E.next=rnd(2.5,6);E.om=rnd(-.55,.55);E.r=rnd(EAGLE.radius[0],EAGLE.radius[1]);E.h=rnd(EAGLE.height[0],EAGLE.height[1])}
    E.th+=E.om*dt;
    fwdV.set(-Math.cos(s.h),0,Math.sin(s.h));const lead=Math.min(60,sp*.3)-EAGLE.behind;   // the ring it wanders on sits a little behind her, so it follows rather than leads
    const tx=s.x+fwdV.x*lead+Math.cos(E.th)*E.r,tz=s.z+fwdV.z*lead+Math.sin(E.th)*E.r;
    const dx=tx-E.x,dz=tz-E.z,d=Math.hypot(dx,dz);
    const want=Math.max(EAGLE.speed[0],Math.min(EAGLE.speed[1],d*.8+sp*.9));
    E.v+=(want-E.v)*Math.min(1,dt*.8);
    const da=Math.max(-EAGLE.turn*dt,Math.min(EAGLE.turn*dt,wrapA(Math.atan2(dz,dx)-E.a)));E.a+=da;
    E.bank+=(Math.max(-.85,Math.min(.85,da/Math.max(dt,1e-4)*.75))-E.bank)*Math.min(1,dt*2.5);
    const fx=Math.cos(E.a),fz=Math.sin(E.a);E.x+=fx*E.v*dt;E.z+=fz*E.v*dt;
    // height: over the water its wandering height; over land it rises to clear it (looking a little ahead)
    let g=ground(E.x,E.z);g=Math.max(g,ground(E.x+fx*E.v*.8,E.z+fz*E.v*.8));const ty=Math.max(E.h,g+EAGLE.clear+12);
    E.vy+=(Math.max(-18,Math.min(30,(ty-E.y)*.7))-E.vy)*Math.min(1,dt*1.5);E.y+=E.vy*dt;if(E.y<g+EAGLE.clear)E.y=g+EAGLE.clear;
    E.pitch+=(Math.atan2(E.vy,E.v)*.8-E.pitch)*Math.min(1,dt*3);
    // flap when climbing or catching up, glide otherwise
    E.flap+=(((E.vy>4||want>E.v+12)?1:0)-E.flap)*Math.min(1,dt*1.6);
    grp.position.set(E.x,E.y,E.z);grp.rotation.set(E.bank,-E.a,E.pitch);
    if(mixer){if(act.fly)act.fly.setEffectiveWeight(E.flap);if(act.glide)act.glide.setEffectiveWeight(1-E.flap);mixer.update(dt*(.85+.3*E.flap))}}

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

  // ---- the border: a hairline frame and soft light round the edge of the screen ----
  // drawn on a half-size canvas and stretched, so every light blooms and bleeds (halation): a white-hot core, a pink body, a red-orange fringe.
  const css=document.createElement('style');css.textContent=
    '#egb{position:fixed;inset:0;width:100%;height:100%;z-index:2;pointer-events:none;opacity:0;transition:none}'+
    '#egf{position:fixed;z-index:2;pointer-events:none;inset:calc(12px + env(safe-area-inset-top,0px)) max(12px,env(safe-area-inset-right,0px)) calc(12px + env(safe-area-inset-bottom,0px)) max(12px,env(safe-area-inset-left,0px));border:1px solid rgba(255,186,222,.5);border-radius:2px;opacity:0;box-shadow:0 0 18px rgba(255,90,170,.35),inset 0 0 18px rgba(255,90,170,.25)}'+
    '#egl{position:fixed;z-index:4;left:0;right:0;bottom:calc(24px + env(safe-area-inset-bottom,0px));text-align:center;font-family:var(--font);font-size:13px;letter-spacing:.04em;color:#ffd9ec;text-shadow:0 0 10px rgba(255,80,170,.8);pointer-events:none;opacity:0}'+
    '#egl small{display:block;font-size:11px;color:rgba(255,217,236,.7);margin-top:2px}'+
    ':root[data-theme="light"] #egf{border-color:rgba(214,40,120,.45)}:root[data-theme="light"] #egl{color:#b0145f;text-shadow:0 0 10px rgba(255,255,255,.9)}:root[data-theme="light"] #egl small{color:rgba(176,20,95,.75)}'+
    '@media (pointer:coarse){#egl small{display:none}}';
  document.head.appendChild(css);
  const bc=document.createElement('canvas');bc.id='egb';bc.setAttribute('aria-hidden','true');
  const fr=document.createElement('div');fr.id='egf';fr.setAttribute('aria-hidden','true');
  const lb=document.createElement('div');lb.id='egl';lb.setAttribute('role','status');lb.innerHTML='eagle vision<small>shift e to come back to the boat</small>';
  const cvEl=document.getElementById('c');document.body.insertBefore(bc,cvEl.nextSibling);document.body.insertBefore(fr,bc.nextSibling);document.body.appendChild(lb);
  const bx=bc.getContext('2d');
  const still=matchMedia('(prefers-reduced-motion: reduce)');
  // the colours of the cover: hot pinks above all, then coral, peach, violet, and a little of the rainbow's green, cyan and gold
  const PAL=[[255,79,163],[255,45,138],[255,110,180],[255,122,107],[255,194,168],[255,140,200],[176,107,255],[89,217,255],[184,255,106],[255,211,90]],PW=[5,4,4,3,2,3,2,1,1,1];
  const pick=()=>{let t=Math.random()*PW.reduce((a,b)=>a+b,0);for(let i=0;i<PAL.length;i++){t-=PW[i];if(t<=0)return i}return 0};
  const sprite=(c,w,h)=>{const o=document.createElement('canvas');o.width=w;o.height=h||w;return o};
  // a bloom: a round light with a hot core and a red fringe
  const GL=PAL.map(([r,g,b])=>{const o=sprite(0,64),x=o.getContext('2d'),gr=x.createRadialGradient(32,32,0,32,32,32);
    gr.addColorStop(0,'rgba(255,250,246,1)');gr.addColorStop(.12,`rgba(${r},${g},${b},.95)`);gr.addColorStop(.4,`rgba(${r},${g},${b},.38)`);gr.addColorStop(.72,'rgba(255,70,60,.1)');gr.addColorStop(1,'rgba(255,40,40,0)');
    x.fillStyle=gr;x.fillRect(0,0,64,64);return o});
  // a petal: long and soft, pale at the tip, the flower's colour at the heart
  const PT=PAL.map(([r,g,b])=>{const o=sprite(0,96,24),x=o.getContext('2d');x.translate(48,12);x.scale(4,1);const gr=x.createRadialGradient(0,0,0,0,0,12);
    gr.addColorStop(0,'rgba(255,246,250,.95)');gr.addColorStop(.35,`rgba(${r},${g},${b},.8)`);gr.addColorStop(.75,`rgba(${r},${g},${b},.22)`);gr.addColorStop(1,`rgba(${r},${g},${b},0)`);
    x.fillStyle=gr;x.fillRect(-12,-12,24,24);return o});
  let W=0,H=0,still0=null;const motes=[],blooms=[];let nextBloom=1;
  // the still layer (built when the size or the theme changes): a plum vignette and a faint rainbow arch rising from the bottom edge
  function build(){W=Math.max(2,Math.round(innerWidth*.5));H=Math.max(2,Math.round(innerHeight*.5));bc.width=W;bc.height=H;
    const light=document.documentElement.dataset.theme==='light';still0=sprite(0,W,H);const x=still0.getContext('2d');
    const v=x.createRadialGradient(W/2,H/2,Math.min(W,H)*.32,W/2,H/2,Math.hypot(W,H)*.56);
    v.addColorStop(0,'rgba(60,0,40,0)');v.addColorStop(.7,light?'rgba(255,120,190,.12)':'rgba(90,8,70,.28)');v.addColorStop(1,light?'rgba(255,90,170,.32)':'rgba(120,10,90,.62)');x.fillStyle=v;x.fillRect(0,0,W,H);
    const RB=['#ff3b6b','#ff8a3b','#ffd94a','#7dff6a','#3fd8ff','#6a7bff','#c45cff'];
    const arch=(cy,R,dir)=>{const bw=Math.max(2,Math.min(W,H)*.011);x.save();x.globalCompositeOperation='lighter';
      for(let p=0;p<3;p++){x.globalAlpha=[light?.04:.05,light?.06:.07,light?.1:.12][p];x.lineWidth=bw*[6,2.6,1][p];
        RB.forEach((c,i)=>{x.strokeStyle=c;x.beginPath();x.arc(W/2,cy,R-dir*i*bw*1.05,0,Math.PI*2);x.stroke()})}x.restore()};
    const R=Math.max(W,H)*.78;arch(H+R-H*.075,R,1);
    // keep the arches to the edge: fade them out towards the middle of the screen
    x.globalCompositeOperation='destination-out';const m=x.createRadialGradient(W/2,H/2,0,W/2,H/2,Math.min(W,H)*.5);m.addColorStop(0,'rgba(0,0,0,1)');m.addColorStop(.7,'rgba(0,0,0,.9)');m.addColorStop(1,'rgba(0,0,0,0)');
    x.globalAlpha=1;x.fillStyle=m;x.fillRect(0,0,W,H);x.globalCompositeOperation='source-over';
    motes.length=0;for(let i=0;i<70;i++)motes.push(mote(true));build.theme=light}
  // a mote: a small soft light living in the band round the edge, drifting along it
  function mote(any){const e=Math.random()*4|0,m=Math.min(W,H),d=Math.abs((Math.random()+Math.random()+Math.random()-1.5)/1.5)*m*.16,t=Math.random();
    const x=e===0?t*W:e===1?t*W:e===2?d:W-d,y=e===0?d:e===1?H-d:t*H;
    return{x,y,c:pick(),r:m*rnd(.012,.06),life:rnd(4,9),age:any?rnd(0,6):0,vx:(e<2?rnd(-1,1):rnd(-.3,.3))*m*.02,vy:(e<2?rnd(-.3,.3):rnd(-1,1))*m*.02,ph:rnd(0,6.28)}}
  // a flower opening: petals unfolding from a bright heart, somewhere near the edge, then fading
  function bloom(){const m=Math.min(W,H),e=Math.random()*4|0,t=rnd(.08,.92),d=m*rnd(.02,.11);
    blooms.push({x:e===0?t*W:e===1?t*W:e===2?d:W-d,y:e===0?d:e===1?H-d:t*H,c:pick(),n:12+(Math.random()*8|0),R:m*rnd(.07,.14),age:0,life:rnd(2.8,4.2),rot:rnd(0,6.28),spin:rnd(-.15,.15)})}
  function border(dt,a){
    const o=a*EAGLE.border;bc.style.opacity=o;fr.style.opacity=Math.min(1,o*1.2);lb.style.opacity=o;
    if(o<=.001){bc.hidden=true;return}bc.hidden=false;
    const light=document.documentElement.dataset.theme==='light';if(Math.round(innerWidth*.5)!==W||Math.round(innerHeight*.5)!==H||build.theme!==light)build();
    const slow=still.matches?.2:1,T=performance.now()/1000;
    bx.globalCompositeOperation='source-over';bx.globalAlpha=1;bx.clearRect(0,0,W,H);bx.drawImage(still0,0,0);
    bx.globalCompositeOperation='lighter';
    for(let i=0;i<motes.length;i++){const p=motes[i];p.age+=dt*slow;if(p.age>p.life){motes[i]=mote(false);continue}
      p.x+=p.vx*dt*slow;p.y+=p.vy*dt*slow;const f=Math.sin(Math.PI*p.age/p.life),tw=.75+.25*Math.sin(T*1.7+p.ph);
      const ed=Math.min(p.x,W-p.x,p.y,H-p.y)/(Math.min(W,H)*.2),edge=1-sm(ed);   // strongest at the very edge
      bx.globalAlpha=Math.max(0,f*tw*edge)*(light?.75:.9);const r=p.r*(1+.15*Math.sin(T+p.ph));bx.drawImage(GL[p.c],p.x-r,p.y-r,r*2,r*2)}
    if(!still.matches){nextBloom-=dt;if(nextBloom<=0){bloom();nextBloom=rnd(1.2,2.6)}}
    for(let i=blooms.length-1;i>=0;i--){const b=blooms[i];b.age+=dt;if(b.age>b.life){blooms.splice(i,1);continue}
      const u=b.age/b.life,open=1-Math.pow(1-Math.min(1,u*1.8),3),fade=u<.25?u/.25:1-sm((u-.45)/.55),len=b.R*open;b.rot+=b.spin*dt;
      bx.save();bx.translate(b.x,b.y);
      for(let k=0;k<b.n;k++){const an=b.rot+k*Math.PI*2/b.n+.08*Math.sin(k*2.3);bx.save();bx.rotate(an);bx.globalAlpha=fade*.55;bx.drawImage(PT[b.c],len*.12,-len*.11,len,len*.22);bx.restore()}
      // an inner ring of shorter petals, then the bright heart
      for(let k=0;k<b.n;k++){const an=b.rot+(k+.5)*Math.PI*2/b.n;bx.save();bx.rotate(an);bx.globalAlpha=fade*.45;bx.drawImage(PT[(b.c+1)%PT.length],len*.06,-len*.08,len*.55,len*.16);bx.restore()}
      bx.globalAlpha=fade*.9;const hr=len*.32+2;bx.drawImage(GL[b.c],-hr,-hr,hr*2,hr*2);bx.restore()}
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
