// ---- ANIMA.body: spine and limbs (roadmap A3). Loaded after src/31-creature-maths.js. A creature is drawn the way Ady drew the chimera, as soft shapes
// melted together, but laid out the Spore way: a spine (a line of points, each with a height and a width) strung with soft shapes, and limbs as chains of
// tapered tubes (the chimera's cone). Bones come from the same layout: one for each stretch of spine and one for each limb segment. Their weights come from
// ANIMA.paint, which already gives every point of the skin its four nearest bones, softly, as the chimera's paint step does.
//
// A spec (plain data, so it can be saved, sent to the worker and blended later):
//   spine:  [{x,y,z,h,w}, ...]   from tail to head; h: half height, w: half width at that point. At least 3 points.
//   root:   which stretch of the spine is the root bone (default: the middle one); bones run out from it both ways
//   blend:  how softly the spine's shapes melt together (default .6)
//   limbs:  [{name, from, joints:[[x,y,z,r], ...], mirror, tag, blend}]   from: where on the spine it hangs (a point number; 2.5 is half way from 2 to 3);
//           joints: from the shoulder or hip out to the tip, with a radius each; mirror: true for a pair (z flipped for the other side)
//   shapes: [{c:[x,y,z], r:[x,y,z], k, bone, tag, rz, sub}]   free soft shapes (a crop, a brow, a belly); bone: a bone's name ('spine3', 'legR1')
//   colors: {tag:'#rrggbb'}; mask: the tags that are feathered skin (pattern), default ['body']
//   h:      the grid step for the finished body (default .2). The maker meshes coarser while a handle is dragged.
// ANIMA.body(spec) returns {F, bones:[{name, parent, head:{x,y,z}, tail:{x,y,z}}], opts}: F goes to ANIMA.build(F, opts), and ANIMA.skin(...) makes it posable.
(function(A){
const V=A.V;
// a point along the spine, and its height and width: a Catmull-Rom through the spine's points (03's cat1), so the spine bends smoothly between handles
const along=(S,t)=>({p:V(A.cat1(S.map(s=>s.x),t),A.cat1(S.map(s=>s.y),t),A.cat1(S.map(s=>s.z||0),t)),h:A.cat1(S.map(s=>s.h),t),w:A.cat1(S.map(s=>s.w),t)});
// a frame lying along a direction: X forward, Y up (as near the world's up as it can), Z to the side. As a column-major 3x3 for ANIMA's ell (rows are the axes)
function frame(T){const t=A.norm(T);let Z=A.cross(t,V(0,1,0));if(A.len(Z)<1e-4)Z=A.cross(t,V(0,0,1));Z=A.norm(Z);const Y=A.cross(Z,t);
  return {X:t,Y,Z,m:[t.x,Y.x,Z.x,t.y,Y.y,Z.y,t.z,Y.z,Z.z]}}
const P=a=>Array.isArray(a)?V(a[0],a[1],a[2]||0):V(a.x,a.y,a.z||0);

A.body=function(spec){const S=spec.spine,F=[],bones=[],n=S.length-1,root=spec.root==null?Math.floor((n-1)/2):spec.root,k=spec.blend==null?.6:spec.blend;
  if(!S||S.length<3)throw new Error('a spine needs at least 3 points');
  const bi={},addBone=(name,parent,head,tail)=>{bi[name]=bones.length;bones.push({name,parent,head,tail});return bones.length-1};
  // spine bones: stretch i runs from point i to point i+1. From the root stretch outward: towards the head each bone turns at its tail-end point,
  // towards the tail each turns at its head-end point, so bending one carries everything beyond it.
  const pt=i=>P(S[i]);
  addBone('spine'+root,-1,pt(root),pt(root+1));
  for(let i=root+1;i<n;i++)addBone('spine'+i,bi['spine'+(i-1)],pt(i),pt(i+1));
  for(let i=root-1;i>=0;i--)addBone('spine'+i,bi['spine'+(i+1)],pt(i+1),pt(i));
  // the spine's soft shapes: ellipsoids along the curve, close enough that they melt into one smooth trunk; each carried by its stretch's bone
  let L=0;for(let i=0;i<n;i++)L+=A.len(A.sub(pt(i+1),pt(i)));
  const rmin=Math.max(.05,Math.min(...S.map(s=>Math.min(s.h,s.w)))),N=Math.max(8,Math.min(400,Math.ceil(L/(rmin*.5))));
  for(let j=0;j<=N;j++){const t=j/N,a=along(S,t),e=.5/N,T=A.sub(along(S,Math.min(1,t+e)).p,along(S,Math.max(0,t-e)).p),fr=frame(T),seg=Math.min(n-1,Math.floor(t*n));
    const ax=Math.max(L/N*1.5,.55*Math.min(a.h,a.w));
    let tag=spec.spineTag||'body';for(const r of spec.spineTags||[])if(t>=r.from&&t<=(r.to==null?1:r.to))tag=r.tag;
    F.push(A.ell(a.p,V(ax,Math.max(.02,a.h),Math.max(.02,a.w)),k,0,0,fr.m,false,tag,bi['spine'+seg]))}
  // limbs: tapered tubes from joint to joint, each segment its own bone, hung from the spine's bone where the limb meets it
  for(const Lm of spec.limbs||[]){const sides=Lm.mirror?[['R',1],['L',-1]]:[['',1]],seg=Math.min(n-1,Math.max(0,Math.floor(Lm.from||0))),kb=Lm.blend==null?.4:Lm.blend;
    for(const [sfx,s] of sides){if(Lm.joints.some(j=>j.length!==4))throw new Error(Lm.name+': each joint is [x,y,z,r]');const J=Lm.joints.map(j=>({p:V(j[0],j[1],j[2]*s),r:j[3]}));let parent=bi['spine'+seg];
      for(let i=0;i<J.length-1;i++){const name=Lm.name+sfx+i,b=addBone(name,parent,J[i].p,J[i+1].p);parent=b;
        F.push(A.cone(J[i].p,J[i+1].p,J[i].r,J[i+1].r,i?kb*.6:kb,Lm.tag||'limb',b))}}}
  // free shapes
  for(const s of spec.shapes||[]){const b=s.bone in bi?bi[s.bone]:0;F.push(A.ell(P(s.c),P(s.r),s.k==null?.5:s.k,s.rz||0,0,null,!!s.sub,s.tag||'body',b))}
  // the rig: which bones are legs (limbs whose tip is near the ground), the spine from tail to head, for motion (A5)
  const legs=[],arms=[];let pair=0;
  for(const Lm of spec.limbs||[]){const tip=Lm.joints[Lm.joints.length-1],isLeg=Lm.leg!=null?Lm.leg:tip[1]<1.5,sides=Lm.mirror?[['R',1],['L',-1]]:[['',1]];
    for(const [sfx,s] of sides){const ch=Lm.joints.slice(0,-1).map((_,i)=>bi[Lm.name+sfx+i]);(isLeg?legs:arms).push({name:Lm.name+sfx,bones:ch,side:s,pair,claws:!!Lm.claws})}pair++}
  const spineBones=[];for(let i=0;i<n;i++)spineBones.push(bi['spine'+i]);
  const colors=Object.assign({body:'#ffffff',limb:'#000000'},spec.colors||{});
  const opts={lo:null,hi:null,h:spec.h||.2,paint:{colors,blend:1,nb:bones.length,maskTags:spec.mask||['body']}};
  const out={F,bones,opts,index:bi,rig:{legs,arms,spine:spineBones,head:spineBones[n-1],tail:spineBones[0]},spec};A.bounds(out);return out};
// the grid's box: round every shape, with room for its blend
A.bounds=function(b){const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9],grow=(p,r)=>{const q=[p.x,p.y,p.z];for(let i=0;i<3;i++){lo[i]=Math.min(lo[i],q[i]-r);hi[i]=Math.max(hi[i],q[i]+r)}};
  for(const f of b.F){if(f.sub)continue;const m=f.k+.6;if(f.t===0)grow(f.c,f.b+m);else{grow(f.a,Math.max(f.r1,f.r2)+m);grow(f.b,Math.max(f.r1,f.r2)+m)}}
  b.opts.lo=lo;b.opts.hi=hi;return b};
// where a spine stretch is: the point at t (0 tail .. 1 head), its height and width, its frame, and the bone that carries it
A.spineAt=function(b,t){const S=b.spec.spine,n=S.length-1,a=along(S,t),e=.5/Math.max(8,n*8),fr=frame(A.sub(along(S,Math.min(1,t+e)).p,along(S,Math.max(0,t-e)).p));
  return Object.assign(a,{fr,bone:b.index['spine'+Math.min(n-1,Math.floor(t*n))]})};

// a coarser grid for while a handle is dragged (the same body, fewer points)
A.coarse=(opts,h=.45)=>Object.assign({},opts,{h:Math.max(opts.h,h)});

// posable: a three.js SkinnedMesh from a built body (ANIMA.build's result) and its bones. Bones start unturned; turn bones[i] to pose it.
if(typeof THREE!=='undefined')A.skin=function(built,bones,material){const g=A.geometry(built.mesh,built.paint);
  g.setAttribute('skinIndex',new THREE.BufferAttribute(built.paint.skI,4));g.setAttribute('skinWeight',new THREE.BufferAttribute(built.paint.skW,4));
  const B=bones.map(b=>{const o=new THREE.Bone();o.name=b.name;return o});
  bones.forEach((b,i)=>{const pp=b.parent<0?V(0,0,0):bones[b.parent].head;B[i].position.set(b.head.x-pp.x,b.head.y-pp.y,b.head.z-pp.z);if(b.parent>=0)B[b.parent].add(B[i])});
  const mesh=new THREE.SkinnedMesh(g,material||new THREE.MeshStandardMaterial({vertexColors:true,roughness:.4}));
  bones.forEach((b,i)=>{if(b.parent<0)mesh.add(B[i])});mesh.bind(new THREE.Skeleton(B));return mesh};
})(ANIMA);
