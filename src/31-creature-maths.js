// ---- ANIMA, the creature maker's maths (roadmap A2). Copied from Ady's chimera (src/03), which stays exactly as it is: this is a copy, never a replacement.
// The core needs no three.js, so the same file runs in the page and in src/workers/creature-worker.js. Points are plain {x,y,z}; three.js vectors work too.
// The arithmetic is kept in the same order as 03, so a body made here is the same, number for number, as the chimera's (checked by npm run ref:chimera).
//   ANIMA.sdf(p,f)        the distance from p to one soft shape (f.t 0: an ellipsoid, 1: a tapered tube, 9: any function f.fn)
//   ANIMA.smin(a,b,k)     the smooth union that melts two shapes together
//   ANIMA.mesh(F,o)       the surface nets: one melted surface for a list of shapes, on a grid (o.lo, o.hi, o.h)
//   ANIMA.paint(F,pos,o)  each point's colour, pattern mask and four bone weights, from the shapes nearest it
//   ANIMA.seat(fn,o,d,r)  where a ray from o along d leaves a shape (the eye's search in 03), and ANIMA.normal(fn,p) the skin's direction there
//   ANIMA.loft, blade, feather, placeBlade: the chimera's crisp parts (need three.js, so the page only)
var ANIMA=(function(){
// small vector sums, each the same arithmetic as three.js's own (so results match 03 exactly)
const V=(x,y,z=0)=>({x,y,z});
const add=(a,b)=>V(a.x+b.x,a.y+b.y,a.z+b.z),sub=(a,b)=>V(a.x-b.x,a.y-b.y,a.z-b.z),mul=(a,s)=>V(a.x*s,a.y*s,a.z*s);
const adds=(a,b,s)=>V(a.x+b.x*s,a.y+b.y*s,a.z+b.z*s);   // three's addScaledVector
const lerp=(a,b,t)=>V(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t,a.z+(b.z-a.z)*t);
const dot=(a,b)=>a.x*b.x+a.y*b.y+a.z*b.z,len=a=>Math.sqrt(a.x*a.x+a.y*a.y+a.z*a.z);
const norm=a=>mul(a,1/(len(a)||1));
const cross=(a,b)=>V(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x);
const cat1=(a,t)=>{const n=a.length-1,f=t*n,i=Math.min(n-1,Math.floor(f)),u=f-i,p0=a[Math.max(0,i-1)],p1=a[i],p2=a[i+1],p3=a[Math.min(n,i+2)];
  return .5*((2*p1)+(-p0+p2)*u+(2*p0-5*p1+4*p2-p3)*u*u+(-p0+3*p1-3*p2+p3)*u*u*u)};

// the shapes. ell: an ellipsoid at c with radii r, blend k, turned rz about z, then by the 3x3 m (column-major, as three's Matrix3 elements), then ry about y.
// cone: a tube from a to b, radius r1 to r2. sub: carved away instead of added. tag: which colour it takes; bone: which bone carries it.
const ell=(c,r,k=1,rz=0,ry=0,m=null,sub=false,tag='body',bone=0)=>({t:0,c,r,k,rz,ry,m,sub,tag,bone,b:Math.max(r.x,r.y,r.z)});
const cone=(a,b,r1,r2,k=.6,tag='body',bone=0)=>({t:1,a,b,r1,r2,k,tag,bone});
// the field: a polynomial smooth union of all the shapes (03's sdf and smin, unchanged)
function sdf(p,f){if(f.t===9)return f.fn(p);if(f.t===0){let x=p.x-f.c.x,y=p.y-f.c.y,z=p.z-f.c.z;
    if(f.rz){const c=Math.cos(-f.rz),s=Math.sin(-f.rz),X=x*c-y*s;y=x*s+y*c;x=X}
    if(f.m){const e=f.m.elements||f.m,X=e[0]*x+e[3]*y+e[6]*z,Y=e[1]*x+e[4]*y+e[7]*z,Z=e[2]*x+e[5]*y+e[8]*z;x=X;y=Y;z=Z}
    if(f.ry){const c=Math.cos(-f.ry),s=Math.sin(-f.ry),X=x*c+z*s;z=-x*s+z*c;x=X}
    const k0=Math.hypot(x/f.r.x,y/f.r.y,z/f.r.z),k1=Math.hypot(x/(f.r.x*f.r.x),y/(f.r.y*f.r.y),z/(f.r.z*f.r.z));return k0*(k0-1)/k1}
  const ax=f.b.x-f.a.x,ay=f.b.y-f.a.y,az=f.b.z-f.a.z,px=p.x-f.a.x,py=p.y-f.a.y,pz=p.z-f.a.z,L2=ax*ax+ay*ay+az*az;
  const t=Math.max(0,Math.min(1,(px*ax+py*ay+pz*az)/L2)),dx=px-ax*t,dy=py-ay*t,dz=pz-az*t;return Math.hypot(dx,dy,dz)-(f.r1+(f.r2-f.r1)*t)}
function smin(a,b,k){const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25}
// a group of shapes melted together, as one shape (03's headF): for searching its skin
const group=F=>({t:9,k:0,fn:p=>{let d=9;for(const f of F)d=smin(d,sdf(p,f),f.k);return d}});

// the surface nets (03's surface(), with its box and step as options): each shape is only evaluated near itself; one vertex per cell the
// surface passes through, at the average of its edge crossings; a quad for every crossed edge. Returns plain arrays (pos, idx) and the grid size.
// o: {lo:[x,y,z], hi:[x,y,z], h}. The chimera's: lo [-9.6,-.4,-4.6], hi [16.4,17.6,4.6], h .12 (.12+.45*GEO in 03).
function mesh(F,o){const h=o.h,X0=o.lo[0],Y0=o.lo[1],Z0=o.lo[2],nx=Math.ceil((o.hi[0]-X0)/h),ny=Math.ceil((o.hi[1]-Y0)/h),nz=Math.ceil((o.hi[2]-Z0)/h);
  const G=new Float32Array(nx*ny*nz).fill(9),id=(i,j,k)=>(k*ny+j)*nx+i,P=V(0,0,0);
  for(const f of F){let lx,ly,lz,hx,hy,hz;const m=f.k+.4;
    if(f.t===0){const e=f.b+m;lx=f.c.x-e;ly=f.c.y-e;lz=f.c.z-e;hx=f.c.x+e;hy=f.c.y+e;hz=f.c.z+e}
    else{const r=Math.max(f.r1,f.r2)+m;lx=Math.min(f.a.x,f.b.x)-r;ly=Math.min(f.a.y,f.b.y)-r;lz=Math.min(f.a.z,f.b.z)-r;hx=Math.max(f.a.x,f.b.x)+r;hy=Math.max(f.a.y,f.b.y)+r;hz=Math.max(f.a.z,f.b.z)+r}
    const i0=Math.max(0,Math.floor((lx-X0)/h)),i1=Math.min(nx-1,Math.ceil((hx-X0)/h)),j0=Math.max(0,Math.floor((ly-Y0)/h)),j1=Math.min(ny-1,Math.ceil((hy-Y0)/h)),k0=Math.max(0,Math.floor((lz-Z0)/h)),k1=Math.min(nz-1,Math.ceil((hz-Z0)/h));
    for(let k=k0;k<=k1;k++)for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){P.x=X0+i*h;P.y=Y0+j*h;P.z=Z0+k*h;const n=id(i,j,k);G[n]=f.sub?-smin(-G[n],sdf(P,f),f.k):smin(G[n],sdf(P,f),f.k)}}
  const V2=new Int32Array(nx*ny*nz).fill(-1),pos=[],idx=[];const E=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]];
  const co=[[0,0,0],[1,0,0],[0,1,0],[1,1,0],[0,0,1],[1,0,1],[0,1,1],[1,1,1]],v=new Float32Array(8);
  for(let k=0;k<nz-1;k++)for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){let m=0;for(let c=0;c<8;c++){v[c]=G[id(i+co[c][0],j+co[c][1],k+co[c][2])];if(v[c]<0)m|=1<<c}
    if(m===0||m===255)continue;let sx=0,sy=0,sz=0,n=0;
    for(const [a,b] of E){if((v[a]<0)===(v[b]<0))continue;const t=v[a]/(v[a]-v[b]);sx+=co[a][0]+(co[b][0]-co[a][0])*t;sy+=co[a][1]+(co[b][1]-co[a][1])*t;sz+=co[a][2]+(co[b][2]-co[a][2])*t;n++}
    V2[id(i,j,k)]=pos.length/3;pos.push(X0+(i+sx/n)*h,Y0+(j+sy/n)*h,Z0+(k+sz/n)*h)}
  const quad=(a,b,c,d,flip)=>{if(a<0||b<0||c<0||d<0)return;flip?idx.push(a,c,b,a,d,c):idx.push(a,b,c,a,c,d)};
  for(let k=1;k<nz-1;k++)for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){const g0=G[id(i,j,k)]<0;
    if((G[id(i+1,j,k)]<0)!==g0)quad(V2[id(i,j-1,k-1)],V2[id(i,j,k-1)],V2[id(i,j,k)],V2[id(i,j-1,k)],!g0);
    if((G[id(i,j+1,k)]<0)!==g0)quad(V2[id(i-1,j,k-1)],V2[id(i-1,j,k)],V2[id(i,j,k)],V2[id(i,j,k-1)],!g0);
    if((G[id(i,j,k+1)]<0)!==g0)quad(V2[id(i-1,j-1,k)],V2[id(i,j-1,k)],V2[id(i,j,k)],V2[id(i-1,j,k)],!g0)}
  return {pos:new Float32Array(pos),idx:new Uint32Array(idx),grid:[nx,ny,nz]}}

// colours: '#rrggbb' to linear [r,g,b], as three's Color(...).convertSRGBToLinear()
const lin=c=>c<.04045?c*.0773993808:Math.pow(c*.9478672986+.0521327014,2.4);
const linear=hex=>{const n=parseInt(hex.replace('#',''),16);return[lin((n>>16&255)/255),lin((n>>8&255)/255),lin((n&255)/255)]};
// paint the one surface (03's paint()): each point takes the colour of the shapes nearest it, blended softly where they meet; pmask: how much of it is
// feathered skin (o.maskTags); and the four bones that carry it most, from the nearest shapes of each bone, softly (so joints bend smoothly).
// pos must be a Float32Array (as 03 reads its positions back from the geometry). o: {colors:{tag:'#rrggbb'}, blend, nb, maskTags}
function paint(F,pos,o){const n=pos.length/3,NB=o.nb||16,mt=o.maskTags||['body','head'],c=new Float32Array(n*3),pm=new Float32Array(n),SI=new Float32Array(n*4),SW=new Float32Array(n*4),bm=new Float32Array(NB),P=V(0,0,0),cs={},F2=F.filter(f=>!f.sub),bl=o.blend==null?1:o.blend;
  for(const t in o.colors){const l=linear(o.colors[t]);cs[t]={r:l[0],g:l[1],b:l[2]}}
  for(let i=0;i<n;i++){P.x=pos[i*3];P.y=pos[i*3+1];P.z=pos[i*3+2];let dm=1e9;const ds=F2.map(f=>{const d=sdf(P,f);if(d<dm)dm=d;return d});let r=0,gg=0,b=0,w=0,fw=0;
    F2.forEach((f,k)=>{const e=ds[k]-dm;if(e>1.5)return;const q=Math.exp(-e*bl),cc=cs[f.tag]||cs.body;r+=cc.r*q;gg+=cc.g*q;b+=cc.b*q;w+=q;if(mt.includes(f.tag))fw+=q});c.set([r/w,gg/w,b/w],i*3);pm[i]=fw/w;
    bm.fill(1e9);F2.forEach((f,k)=>{if(ds[k]<bm[f.bone])bm[f.bone]=ds[k]});const ws=[];for(let q=0;q<NB;q++)if(bm[q]<1e8)ws.push([q,Math.exp(-(bm[q]-dm)*2.2)]);
    ws.sort((a,b)=>b[1]-a[1]);const top=ws.slice(0,4),tw=top.reduce((a,x)=>a+x[1],0);top.forEach(([q,x],k)=>{SI[i*4+k]=q;SW[i*4+k]=x/tw})}
  return {color:c,pmask:pm,skI:SI,skW:SW}}

// snapping a part onto the skin (03's eye search, made general): from o along the unit direction d, how far (up to r) the point stays inside shape f;
// 30 halvings, as the eye's. Returns the point on the skin.
function seat(f,o,d,r,it=30){let lo=0,hi=r;const q=V(o.x,o.y,o.z);
  for(let i=0;i<it;i++){const m=(lo+hi)/2;q.x=o.x+d.x*m;q.y=o.y+d.y*m;q.z=o.z+d.z*m;if(sdf(q,f)<0)lo=m;else hi=m}
  return V(o.x+d.x*lo,o.y+d.y*lo,o.z+d.z*lo)}
// the skin's outward direction at p (the field's gradient, as 03 turns each eye)
function normal(f,p,e=.01){return norm(V(sdf(V(p.x+e,p.y,p.z),f)-sdf(V(p.x-e,p.y,p.z),f),sdf(V(p.x,p.y+e,p.z),f)-sdf(V(p.x,p.y-e,p.z),f),sdf(V(p.x,p.y,p.z+e),f)-sdf(V(p.x,p.y,p.z-e),f)))}

const A={V,add,sub,mul,adds,lerp,dot,len,norm,cross,cat1,ell,cone,sdf,smin,group,mesh,paint,linear,seat,normal};

// the crisp parts (03's loft, blade, feather, placeBlade), for the page only. geo: 0 smooth .. 1 geometric (03's GEO)
if(typeof THREE!=='undefined'){
  const TV=(x,y,z=0)=>new THREE.Vector3(x,y,z);
  // a smooth closed form along a line of points: a ring at every step, its two radii (across, up) graded along the line; ends closed unless left open
  A.loft=function(pts,rad,o={},geo=0){const curve=new THREE.CatmullRomCurve3(pts,false,'centripetal'),N=Math.max(3,Math.round((o.n||64)*(1-.88*geo))),M=Math.max(3,Math.round((o.m||28)*(1-.85*geo))),hint=o.hint||TV(0,0,1);
    const sy=o.sy||(()=>1),sz=o.sz||(()=>1),pos=[],idx=[],uv=[];
    for(let i=0;i<=N;i++){const t=i/N,p=curve.getPoint(t),T=curve.getTangent(t).normalize();
      const B=hint.clone().sub(T.clone().multiplyScalar(T.dot(hint))).normalize(),Nn=new THREE.Vector3().crossVectors(B,T);
      const r=Math.max(0,cat1(rad,t));
      for(let j=0;j<M;j++){const a=j/M*Math.PI*2,q=p.clone().addScaledVector(Nn,Math.cos(a)*r*sy(t)).addScaledVector(B,Math.sin(a)*r*sz(t));pos.push(q.x,q.y,q.z);uv.push(t,j/M)}}
    for(let i=0;i<N;i++)for(let j=0;j<M;j++){const a=i*M+j,b=i*M+(j+1)%M,c=a+M,d=b+M;idx.push(a,c,b,b,c,d)}
    const cap=(i,flip)=>{const p=curve.getPoint(i/N),k=pos.length/3;pos.push(p.x,p.y,p.z);uv.push(i/N,0);for(let j=0;j<M;j++){const a=i*M+j,b=i*M+(j+1)%M;flip?idx.push(k,a,b):idx.push(k,b,a)}};
    if(!o.open0)cap(0,true);if(!o.open1)cap(N,false);
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('auv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g};
  // a thin blade (feather, wing) from an outline: drawn flat, given a little thickness, rounded at its edges
  A.blade=function(outline,depth=.22,geo=0){const sh=new THREE.Shape(outline.map(([x,y])=>new THREE.Vector2(x,y)));
    const g=new THREE.ExtrudeGeometry(sh,{depth,bevelEnabled:true,bevelThickness:.12,bevelSize:.12,bevelSegments:Math.max(1,Math.round(3*(1-geo))),curveSegments:Math.max(2,Math.round(32*(1-.9*geo)))});g.translate(0,0,-depth/2);return g};
  // place a flat piece: its length along dir, its width along wide, bowed by bow (curling its far end)
  A.placeBlade=function(g,root,dir,wide,bow=0){const p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i);p.setZ(i,p.getZ(i)+bow*x*x)}
    const X=dir.clone().normalize(),Y=wide.clone().sub(X.clone().multiplyScalar(X.dot(wide))).normalize(),Z=new THREE.Vector3().crossVectors(X,Y);
    g.applyMatrix4(new THREE.Matrix4().makeBasis(X,Y,Z).setPosition(root));g.computeVertexNormals();return g};
  // a melted body as a three.js geometry, from mesh() and paint() (made here or in the worker)
  A.geometry=function(m,p){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(m.pos,3));g.setIndex(new THREE.BufferAttribute(m.idx,1));g.computeVertexNormals();
    if(p){g.setAttribute('color',new THREE.BufferAttribute(p.color,3));g.setAttribute('pmask',new THREE.BufferAttribute(p.pmask,1));g.setAttribute('skI',new THREE.BufferAttribute(p.skI,4));g.setAttribute('skW',new THREE.BufferAttribute(p.skW,4))}
    return g};
}
// a feather's outline (length L, width W, notched trailing edge)
A.feather=(L,W,notch=0)=>{const o=[];const n=40;for(let i=0;i<=n;i++){const u=i/n;o.push([u*L,W*Math.pow(Math.sin(Math.PI*Math.min(1,u*1.02)),.8)*(.45+.55*Math.min(1,u*2.5))])}
  for(let i=n;i>=0;i--){const u=i/n;o.push([u*L,-W*.55*Math.pow(Math.sin(Math.PI*Math.min(1,u*1.02)),.9)*(.4+.6*Math.min(1,u*2.5))-(notch&&u>.25&&u<.95?notch*Math.max(0,Math.sin(u*Math.PI*9)):0)])}return o};

// meshing off the main thread: ANIMA.build(F,o) posts the shapes to the worker and resolves to {mesh, paint}. Shapes made with t 9 (functions) cannot be
// posted; leave them out of F (03 only uses them for searching). Falls back to the page if workers are not available.
let W=null,WN=0;const WP={};
A.build=function(F,o){const data=F.map(f=>{const g=Object.assign({},f);if(g.m&&g.m.elements)g.m=Array.from(g.m.elements);return g});
  if(typeof Worker==='undefined'||typeof document==='undefined'||A.noWorker)return Promise.resolve(A.buildHere(data,o));
  if(!W){W=new Worker(A.workerUrl||new URL('workers/creature-worker.js',A.src||location.href).href);
    W.onmessage=e=>{const r=WP[e.data.id];delete WP[e.data.id];if(!r)return;e.data.err?r[1](new Error(e.data.err)):r[0](e.data)};
    W.onerror=e=>{for(const k in WP){WP[k][1](new Error(e.message||'creature worker failed'));delete WP[k]}}}
  const id=++WN;return new Promise((res,rej)=>{WP[id]=[res,rej];W.postMessage({id,F:data,o})})};
A.buildHere=function(F,o){const m=mesh(F,o);return {mesh:m,paint:o.paint?paint(F,m.pos,o.paint):null}};
if(typeof document!=='undefined'&&document.currentScript)A.src=document.currentScript.src;
return A})();
