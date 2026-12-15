// ---- ANIMA.motion: motion worked out from the body (roadmap A5). Loaded after src/33-creature-parts.js.
// Nothing is keyframed: the creature's own layout decides how it moves, the Spore way.
//   legs:  feet that plant and step. Each leg is solved with two-joint IK (hip and knee) in the side plane, so a planted foot stays where it was put while
//          the body goes over it. The gait comes from the number of legs: two step in turn; four walk in the order back-left, front-left, back-right, front-right.
//          Stride and pace come from the leg's length, so long legs stride and short legs patter.
//   wings: flap or soar by span: wings long for the body soar on still wings with the odd beat (as the eagle does in 19); short ones beat.
//   the rest: the neck and tail sway (only bones that carry no leg), the head glances now and then, the eyes blink, the chest breathes; asleep it folds down.
// Character dials (spec.character, all 1 by default, drunk 0): speed, stride, bounce, sway, blink, drunk (the chimera's stagger: a wandering heading and stumbles).
// ANIMA.motion(creature) returns {set({mode, speed, inPlace}), step(dt), time(t)}; mode: 'stand', 'walk', 'fly', 'sleep'.
(function(A){
if(typeof THREE==='undefined')return;
const TAU=Math.PI*2,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),ang=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x),d2=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y);
// a small smooth noise for glances and stagger (the same every run for the same seed)
const noise=(t,s)=>Math.sin(t*.73+s)*.5+Math.sin(t*1.37+s*2.1)*.3+Math.sin(t*2.11+s*3.7)*.2;
A.rest=function(c){for(const b of c.mesh.skeleton.bones)b.rotation.set(0,0,0);for(const w of c.parts.wings){w.rotation.set(0,0,0);w.userData.wing.wrist.rotation.set(0,0,0)}
  for(const e of c.parts.eyes)e.children.forEach(m=>m.scale.set(1,1,1));for(const t of c.parts.tails)t.rotation.set(0,0,0);c.mesh.position.set(0,0,0)};
A.motion=function(c){const B=c.body.bones,bones=c.mesh.skeleton.bones,rig=c.rig,ch=Object.assign({speed:1,stride:1,bounce:1,sway:1,blink:1,drunk:0},c.spec.character||{});
  // the legs, measured once at rest
  const legs=rig.legs.filter(l=>l.bones.length>=3).map(l=>{const [a,b,f]=l.bones,H=B[a].head,K=B[b].head,F=B[f].head,l0=d2(H,K),l1=d2(K,F),a0=ang(H,K),b0=ang(K,F);
    let s=Math.sign(((K.x-H.x)*(F.y-H.y)-(K.y-H.y)*(F.x-H.x)))||1;return {a,b,f,H,F,l0,l1,a0,b0,bend:-s,len:H.y-F.y,phase:((l.side<0?.5:0)+l.pair*.25)%1}});
  const legLen=legs.length?legs.reduce((s,l)=>s+l.len,0)/legs.length:5,
    // bones that carry a leg (their sway would lift a planted foot), and the free ones (neck, head, tail)
    carry=new Set();for(const l of rig.legs)for(let i=B[l.bones[0]].parent;i>=0;i=B[i].parent)carry.add(i);
  const free=rig.spine.filter(i=>!carry.has(i)),head=rig.head,headSide=new Set();for(let i=head;i>=0&&!carry.has(i);i=B[i].parent)headSide.add(i);
  c.mesh.geometry.computeBoundingBox();const bb=c.mesh.geometry.boundingBox,L=bb.max.x-bb.min.x;   // the body's length, nose to tail
  const soar=c.parts.wings.length&&c.parts.wings[0].userData.wing.span*2/Math.max(1,L)>1.1;   // wings wider than the body is long soar
  const st={mode:'stand',speed:1,inPlace:false,t:0,heading:0,alt:0,sleepK:0,flyK:0,walkK:0};
  const accZ=i=>{let s=0;for(let p=B[i].parent;p>=0;p=B[p].parent)s+=bones[p].rotation.z;return s};
  // two-joint IK in the side plane: put the ankle at T (creature space), the knee bending the way it does at rest
  function reach(l,T){const dx=T.x-l.H.x,dy=T.y-l.H.y,d=clamp(Math.hypot(dx,dy),Math.abs(l.l0-l.l1)+1e-3,(l.l0+l.l1)*.999),th=Math.atan2(dy,dx),
      al=Math.acos(clamp((l.l0*l.l0+d*d-l.l1*l.l1)/(2*l.l0*d),-1,1)),hip=th+l.bend*al,K={x:l.H.x+l.l0*Math.cos(hip),y:l.H.y+l.l0*Math.sin(hip)},shin=Math.atan2(T.y-K.y,T.x-K.x);
    bones[l.a].rotation.z=hip-l.a0-accZ(l.a);bones[l.b].rotation.z=(shin-l.b0)-(hip-l.a0);bones[l.f].rotation.z=-(shin-l.b0)}
  function pose(t){const sp=ch.speed*st.speed,f=.55*sp/Math.sqrt(Math.max(.5,legLen)/5),stride=ch.stride*.85*legLen,duty=.62,wk=st.walkK,fk=st.flyK,sk=st.sleepK;
    const cyc=t*f,bob=ch.bounce*.035*legLen*wk*Math.cos(cyc*TAU*2),drop=sk*.42*legLen;
    for(const b of bones)b.rotation.set(0,0,0);
    // legs: walking feet, folded under in flight, bent asleep
    for(const l of legs){let ph=(cyc+l.phase)%1,dx=0,dy=0;
      if(ph<duty){dx=stride*(.5-ph/duty)}else{const u=(ph-duty)/(1-duty);dx=stride*(-.5+(u-Math.sin(TAU*u)/TAU));dy=.22*legLen*Math.sin(Math.PI*u)}
      const T={x:l.F.x+dx*wk,y:l.F.y+dy*wk-bob+drop};reach(l,T);
      if(fk>0){bones[l.a].rotation.z+=fk*(-1.35-bones[l.a].rotation.z);bones[l.b].rotation.z+=fk*(.5-bones[l.b].rotation.z);bones[l.f].rotation.z+=fk*(.4-bones[l.f].rotation.z)}   /* in flight the legs trail back under the tail */}
    // the free spine: sway and nod; the head glances; asleep the neck lowers
    let k=0;for(const i of free){const nearHead=headSide.has(i),w=ch.sway*(nearHead?1:1.4);
      bones[i].rotation.y=w*(.05*Math.sin(t*1.1+k)+.04*wk*Math.sin(cyc*TAU+k))+(i===head?(.35*noise(t*.4,3)+ch.drunk*.3*noise(t*.9,7))*(1-sk):0);
      bones[i].rotation.z=w*.025*Math.sin(t*1.7+k*.7)+(nearHead?-.22*sk-.1*fk:.15*sk)+(nearHead?.04*wk*Math.sin(cyc*TAU*2):0);k++}
    // wings: folded at rest and walking; in flight they beat or soar
    const beat=soar?Math.max(0,Math.sin(t*.8))**12:1;
    for(const w of c.parts.wings){const s=w.userData.wing.side,fl=soar?(.1+.05*Math.sin(t*.6)+beat*.6*Math.sin(t*9)):(.15+.8*Math.sin(t*TAU*2.2));
      w.rotation.set(-s*fk*fl+(1-fk)*-s*.15,-s*1.35*(1-fk),0);w.userData.wing.wrist.rotation.set(-s*fk*(soar?.05:.35*Math.sin(t*TAU*2.2-.7)),-s*1.2*(1-fk),0)}
    for(const tl of c.parts.tails)tl.rotation.y=.12*ch.sway*Math.sin(t*1.3)*(1-fk);
    // eyes blink (closed asleep)
    const bl=Math.max(sk,ch.blink*Math.max(0,Math.sin(t*.9+Math.sin(t*.31)*2))**60);for(const e of c.parts.eyes)e.children.forEach(m=>m.scale.set(1,1-.9*bl,1));
    // the body: up and down with the steps, breathing, lower asleep, up in the air flying
    c.mesh.position.y=bob-drop+.012*legLen*Math.sin(t*(1.6-.8*sk));c.mesh.rotation.z=fk*(.08*Math.sin(t*(soar?.6:TAU*2.2)))+ch.drunk*.06*noise(t*1.3,11)*wk;
    return stride*f/duty}
  const ease=(k,on,dt,r=2)=>k+((on?1:0)-k)*Math.min(1,dt*r);
  const canFly=c.parts.wings.length>0;   // no wings, no flight: 'fly' walks instead
  return {state:st,canFly,soar:!!soar,
    set(o){Object.assign(st,o);if(st.mode==='fly'&&!canFly)st.mode='walk';if(o.mode&&o.inPlace!==false&&st.inPlace){st.walkK=o.mode==='walk'?1:0;st.flyK=o.mode==='fly'?1:0;st.sleepK=o.mode==='sleep'?1:0}},
    // a still frame t seconds into the current mode, without moving the creature (for pictures and checks)
    time(t){st.walkK=st.mode==='walk'?1:0;st.flyK=st.mode==='fly'?1:0;st.sleepK=st.mode==='sleep'?1:0;st.t=t;pose(t);c.group.position.y=st.flyK*10;c.mesh.updateMatrixWorld(true)},
    step(dt){st.t+=dt;st.walkK=ease(st.walkK,st.mode==='walk'||st.mode==='fly',dt);st.flyK=ease(st.flyK,st.mode==='fly',dt,1);st.sleepK=ease(st.sleepK,st.mode==='sleep',dt,.8);
      const v=pose(st.t)*(st.mode==='walk'?1:0)+(st.flyK*12*ch.speed*st.speed);
      if(!st.inPlace){st.heading+=dt*(v/40+ch.drunk*.6*noise(st.t*.7,5));c.group.rotation.y=st.heading;c.group.position.x+=Math.cos(st.heading)*v*dt;c.group.position.z-=Math.sin(st.heading)*v*dt}
      c.group.position.y+=((st.flyK>.01?10*st.flyK:0)-c.group.position.y)*Math.min(1,dt*2);c.mesh.updateMatrixWorld(true)}}};
})(ANIMA);
