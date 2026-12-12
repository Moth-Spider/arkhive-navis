function sparkle(list,off){const n=list.length,pos=new Float32Array(n*12),qq=new Float32Array(n*8),ph=new Float32Array(n*4),idx=[];
  const C=[[-1,-1],[1,-1],[1,1],[-1,1]];
  list.forEach((d,i)=>{
    const P=d.slice(2,5),N=d.slice(5,8),U=d.slice(8,11),V=d.slice(11,14),A=d[14]*1.5,B=d[15]*1.5;
    for(let k=0;k<4;k++){const [cx,cy]=C[k];
      for(let m=0;m<3;m++)pos[i*12+k*3+m]=P[m]-off[m]+N[m]*.09+U[m]*cx*A+V[m]*cy*B;
      qq[i*8+k*2]=cx;qq[i*8+k*2+1]=cy;ph[i*4+k]=(d[1]*0.6180339)%1}
    idx.push(i*4,i*4+1,i*4+2,i*4,i*4+2,i*4+3)});
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('q',new THREE.BufferAttribute(qq,2));g.setAttribute('ph',new THREE.BufferAttribute(ph,1));g.setIndex(idx);
  const p=new THREE.Mesh(g,starMat);p.frustumCulled=false;p.renderOrder=3;return p}
const boat=new THREE.Group(),bob=new THREE.Group();boat.add(bob);S.add(boat);S.add(shadow);
const AX=new THREE.Vector3(1,0,0),AY=new THREE.Vector3(0,1,0),AZ=new THREE.Vector3(0,0,1),Q1=new THREE.Quaternion(),Q2=new THREE.Quaternion(),Q3=new THREE.Quaternion(),Q4=new THREE.Quaternion();
const partM={},PB={};let CUSTOM={};try{CUSTOM=JSON.parse(localStorage.getItem('safina-parts')||'{}')||{}}catch(e){CUSTOM={}}
delete CUSTOM.stars;if(CUSTOM.A_hull!=null){['A1_bow_cap','A2a_bow_panel','A2b_upper_panel','A2c_lower_band','A3_stern_horn','A4_hatch'].forEach(n=>{if(CUSTOM[n]==null)CUSTOM[n]=CUSTOM.A_hull});delete CUSTOM.A_hull}delete CUSTOM.A3_stern_horn;[['B_box',['B1_box_front','B2_box_back']],['C_mast',['C1_mast','C2_mast_tip','C3_mast_tip_top']],['D1_oar_starboard',['D1a_oar_shaft_starboard','D1b_oar_blade_starboard']],['D2_oar_port',['D2a_oar_shaft_port','D2b_oar_blade_port']]].forEach(([o,ns])=>{if(CUSTOM[o]!=null){ns.forEach(n=>{if(CUSTOM[n]==null)CUSTOM[n]=CUSTOM[o]});delete CUSTOM[o]}});if(CUSTOM.B1_box_starboard!=null){if(CUSTOM.B1_box_front==null)CUSTOM.B1_box_front=CUSTOM.B1_box_starboard;delete CUSTOM.B1_box_starboard}if(CUSTOM.B2_box_port!=null){if(CUSTOM.B2_box_back==null)CUSTOM.B2_box_back=CUSTOM.B2_box_port;delete CUSTOM.B2_box_port}if(CUSTOM.C2_mast_tip!=null&&CUSTOM.C3_mast_tip_top==null)CUSTOM.C3_mast_tip_top=CUSTOM.C2_mast_tip;
const boxMs=[];let LIGHT=false,shipRoot=null,DF=0,CU=0,CV=0,schoolK=0;const hullM=[],ropeM=[],fleetMats=[];const MR={oarS:null,oarP:null,phase:0,amt:0,k:0};
let oarS=null,oarP=null,phase=0,amt=0,zoom=1,zoomT=1,uYaw=CAMD.yaw,uEl=CAMD.el,state={x:0,z:0,h:-Math.PI/2,v:0,yv:0,roll:0,pitch:0,t:0,camH:-Math.PI/2};

const ZONES={"A4":[[[[-4.018,7.735],[-4.012,6.288],[-3.257,6.291],[-3.263,7.043],[-3.292,7.196],[-3.35,7.335],[-3.472,7.503],[-3.636,7.632],[-3.832,7.712],[-4.018,7.735]]]],"A3":[[[[6.443,6.099],[6.887,6.39],[7.321,6.73],[7.733,7.125],[7.925,7.344],[8.104,7.573],[8.272,7.821],[8.424,8.084],[8.561,8.368],[8.677,8.663],[8.77,8.97],[8.842,9.304],[8.889,9.649],[8.908,10.007],[8.898,10.394],[8.858,10.793],[8.785,11.206],[8.678,11.644],[8.532,12.104],[8.35,12.577],[8.126,13.074],[7.858,13.594],[7.549,14.13],[7.818,13.775],[8.045,13.447],[8.312,13.026],[8.605,12.517],[8.907,11.929],[9.056,11.606],[9.34,10.911],[9.471,10.538],[9.699,9.754],[9.792,9.341],[9.87,8.915],[9.928,8.48],[9.966,8.033],[9.98,7.578],[9.97,7.115],[9.933,6.644],[9.829,5.975],[6.23,5.975],[6.443,6.099]]]],"A1":[[[[-9.542,9.318],[-6.684,8.904],[-6.657,9.007],[-6.583,9.191],[-6.427,9.416],[-6.227,9.585],[-6.075,9.67],[-5.911,9.736],[-5.562,9.816],[-5.12,9.842],[-4.648,9.806],[-4.223,9.727],[-4.464,9.948],[-4.724,10.138],[-5.0,10.298],[-5.441,10.483],[-5.748,10.571],[-6.22,10.651],[-6.54,10.672],[-7.019,10.656],[-7.334,10.616],[-7.793,10.512],[-8.228,10.36],[-8.5,10.232],[-8.875,10.004],[-9.098,9.83],[-9.385,9.535],[-9.542,9.318]]]],"A2a":[[[[-6.19,8.08],[-6.295,8.132],[-6.385,8.196],[-6.459,8.27],[-6.537,8.379],[-6.595,8.493],[-6.643,8.633],[-6.684,8.904],[-9.542,9.318],[-9.722,8.913],[-9.849,8.494],[-9.93,8.068],[-9.978,7.505],[-9.971,6.965],[-9.91,6.351],[-9.802,5.753],[-9.671,5.259],[-6.19,8.08]]]],"A2c":[[[[6.051,0.262],[4.739,0.703],[3.46,1.057],[2.225,1.335],[1.433,1.481],[0.67,1.6],[-0.059,1.694],[-0.752,1.765],[-1.404,1.816],[-2.298,1.861],[-3.079,1.876],[-3.736,1.87],[-4.395,1.844],[-4.87,1.808],[-8.021,4.839],[-9.544,4.839],[-7.814,2.491],[-6.118,0.263],[-4.169,0.147],[-2.412,0.067],[-0.84,0.021],[0.979,-0.0],[2.493,0.017],[3.982,0.072],[5.212,0.161],[6.051,0.262]]]],"A2b":[[[[7.548,14.131],[7.859,13.593],[8.125,13.076],[8.349,12.579],[8.532,12.103],[8.677,11.646],[8.785,11.209],[8.858,10.791],[8.898,10.391],[8.908,10.01],[8.888,9.647],[8.842,9.301],[8.77,8.972],[8.676,8.661],[8.56,8.366],[8.425,8.087],[8.273,7.823],[8.105,7.575],[7.924,7.342],[7.732,7.124],[7.32,6.729],[7.105,6.553],[6.665,6.238],[6.444,6.1],[6.012,5.859],[5.603,5.663],[5.234,5.509],[4.788,5.351],[4.462,5.258],[4.462,2.802],[-1.431,2.802],[-1.431,6.299],[-4.012,6.288],[-4.018,7.735],[-4.671,7.748],[-5.273,7.812],[-5.544,7.863],[-5.812,7.932],[-6.036,8.009],[-6.19,8.081],[-9.671,5.259],[-9.544,4.839],[-8.021,4.839],[-4.869,1.808],[-4.425,1.838],[-3.545,1.871],[-2.257,1.858],[-1.017,1.784],[-0.223,1.705],[0.54,1.608],[1.269,1.495],[1.96,1.37],[2.61,1.238],[3.5,1.032],[4.277,0.828],[4.929,0.639],[5.582,0.429],[6.051,0.262],[6.628,0.747],[7.151,1.236],[7.622,1.729],[8.043,2.224],[8.417,2.72],[8.744,3.218],[9.028,3.715],[9.271,4.212],[9.474,4.706],[9.64,5.197],[9.77,5.685],[9.867,6.168],[9.933,6.645],[9.97,7.115],[9.98,7.579],[9.966,8.034],[9.928,8.48],[9.87,8.915],[9.793,9.34],[9.699,9.753],[9.471,10.539],[9.34,10.911],[9.056,11.606],[8.907,11.929],[8.605,12.518],[8.312,13.026],[8.044,13.448],[7.819,13.775],[7.548,14.131]]]]};
const ZN=['A1_bow_cap','A2a_bow_panel','A2b_upper_panel','A2c_lower_band','A3_stern_horn','A4_hatch'],ZK=['A1','A2a','A2b','A2c','A3','A4'];
function inPoly(P,x,y){let c=false;for(const r of P)for(let i=0,j=r.length-1;i<r.length;j=i++){const a=r[i],b=r[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])c=!c}return c}
function segD(P,x,y){let d=1e9;for(const r of P)for(let i=0,j=r.length-1;i<r.length;j=i++){const a=r[i],b=r[j],dx=b[0]-a[0],dy=b[1]-a[1],L=dx*dx+dy*dy;let t=L?((x-a[0])*dx+(y-a[1])*dy)/L:0;t=Math.max(0,Math.min(1,t));const ex=a[0]+t*dx-x,ey=a[1]+t*dy-y;d=Math.min(d,ex*ex+ey*ey)}return d}
// split the hull into its zones: each triangle goes to the zone whose side outline holds its centre (nearest outline otherwise)
function splitHull(o){
  let g=o.geometry;if(g.index)g=g.toNonIndexed();
  const pos=g.attributes.position,n=pos.count/3,cls=new Uint8Array(n),cnt=ZK.length;
  for(let t=0;t<n;t++){
    const x=(pos.getX(3*t)+pos.getX(3*t+1)+pos.getX(3*t+2))/3,y=(pos.getY(3*t)+pos.getY(3*t+1)+pos.getY(3*t+2))/3;
    let k=-1;
    for(const z of [5,4,0,1,3,2]){if(k<0&&ZONES[ZK[z]].some(p=>inPoly(p,x,y)))k=z}
    if(k<0){let best=1e9;for(let z=0;z<cnt;z++)for(const p of ZONES[ZK[z]]){const d=segD(p,x,y);if(d<best){best=d;k=z}}}
    cls[t]=k}
  const order=[];for(let z=0;z<cnt;z++)for(let t=0;t<n;t++)if(cls[t]===z)order.push(t);
  for(const nm in g.attributes){const a=g.attributes[nm],sz=a.itemSize,src=a.array,dst=new src.constructor(src.length);
    order.forEach((t,i)=>{for(let q=0;q<3*sz;q++)dst[i*3*sz+q]=src[t*3*sz+q]});
    g.setAttribute(nm,new THREE.BufferAttribute(dst,sz,a.normalized))}
  // crease normals: smooth across gentle curves (the thin stern horn and bow curl refract as clean glass), hard where edges are real
  {const PP=g.attributes.position,N=PP.count/3,fn=new Float32Array(N*3),key=new Map(),CR=Math.cos(35*Math.PI/180),A=new THREE.Vector3(),B=new THREE.Vector3(),C=new THREE.Vector3();
   for(let t=0;t<N;t++){A.fromBufferAttribute(PP,3*t);B.fromBufferAttribute(PP,3*t+1);C.fromBufferAttribute(PP,3*t+2);B.sub(A);C.sub(A);B.cross(C).normalize();fn[3*t]=B.x||0;fn[3*t+1]=B.y||0;fn[3*t+2]=B.z||0;
     for(let c=0;c<3;c++){const k=Math.round(PP.getX(3*t+c)*4000)+','+Math.round(PP.getY(3*t+c)*4000)+','+Math.round(PP.getZ(3*t+c)*4000);let l=key.get(k);if(!l)key.set(k,l=[]);l.push(t)}}
   const nn=new Float32Array(N*9);
   for(let t=0;t<N;t++)for(let c=0;c<3;c++){const k=Math.round(PP.getX(3*t+c)*4000)+','+Math.round(PP.getY(3*t+c)*4000)+','+Math.round(PP.getZ(3*t+c)*4000),l=key.get(k);let x=0,y=0,z=0;
     for(const u of l){const d=fn[3*u]*fn[3*t]+fn[3*u+1]*fn[3*t+1]+fn[3*u+2]*fn[3*t+2];if(d>CR){x+=fn[3*u];y+=fn[3*u+1];z+=fn[3*u+2]}}
     const L=Math.hypot(x,y,z)||1;nn[9*t+3*c]=x/L;nn[9*t+3*c+1]=y/L;nn[9*t+3*c+2]=z/L}
   g.setAttribute('normal',new THREE.BufferAttribute(nn,3))}
  g.clearGroups();let st=0;for(let z=0;z<cnt;z++){let c=0;for(let t=0;t<n;t++)if(cls[t]===z)c++;if(c)g.addGroup(st*3,c*3,z);st+=c}
  o.geometry=g;
  return ZK.map((_,z)=>[...cls].filter(v=>v===z).length)}
function b64buf(s){const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u.buffer}
// split a mesh in two along a plane (triangles that straddle it are cut), as two material groups: below the plane first, then above
function planeSplit(geo,n,d){
  const P=geo.attributes.position,N=geo.attributes.normal,ix=geo.index,cnt=ix?ix.count:P.count,A=[],B=[],AN=[],BN=[];
  const put=(poly,Ps,Ns)=>{for(let i=1;i<poly.length-1;i++)for(const j of [0,i,i+1]){const v=poly[j];Ps.push(v.p.x,v.p.y,v.p.z);Ns.push(v.n.x,v.n.y,v.n.z)}};
  for(let t=0;t<cnt;t+=3){
    const vs=[0,1,2].map(c=>{const i=ix?ix.getX(t+c):t+c,p=new THREE.Vector3().fromBufferAttribute(P,i),nn=N?new THREE.Vector3().fromBufferAttribute(N,i):new THREE.Vector3(0,1,0);return{p,n:nn,s:n.dot(p)-d}});
    const pa=[],pb=[];
    for(let i=0;i<3;i++){const a=vs[i],b=vs[(i+1)%3];
      if(a.s<=0)pa.push(a);if(a.s>=0)pb.push(a);
      if((a.s<0&&b.s>0)||(a.s>0&&b.s<0)){const k=a.s/(a.s-b.s),m={p:a.p.clone().lerp(b.p,k),n:a.n.clone().lerp(b.n,k).normalize()};pa.push(m);pb.push(m)}}
    if(pa.length>=3&&!vs.every(v=>v.s>=0))put(pa,A,AN);
    if(pb.length>=3&&!vs.every(v=>v.s<=0))put(pb,B,BN)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(A.concat(B),3));g.setAttribute('normal',new THREE.Float32BufferAttribute(AN.concat(BN),3));
  g.addGroup(0,A.length/3,0);g.addGroup(A.length/3,B.length/3,1);return g}
// the cuts come from the original drawing: the mast tip is the two sections drawn across the cap, the oar paddle is the drawn blade outline
function lineSplit(geo,p1,p2){const dx=p2[0]-p1[0],dy=p2[1]-p1[1],L=Math.hypot(dx,dy),n=new THREE.Vector3(-dy/L,dx/L,0);return planeSplit(geo,n,n.x*p1[0]+n.y*p1[1])}
function mastSplit(geo){
  const g1=lineSplit(geo,[-4.8832,14.825],[-3.7157,15.6567]);           // the line between mast body and tip
  const c=g1.groups[1],P=g1.attributes.position,N=g1.attributes.normal,h=new THREE.BufferGeometry();
  h.setAttribute('position',new THREE.Float32BufferAttribute(P.array.slice(c.start*3,(c.start+c.count)*3),3));h.setAttribute('normal',new THREE.Float32BufferAttribute(N.array.slice(c.start*3,(c.start+c.count)*3),3));
  const g2=lineSplit(h,[-5.2017,15.2299],[-3.9938,16.0905]);            // the line across the tip
  const nb=g1.groups[0].count,g=new THREE.BufferGeometry(),cat=(a,b)=>{const r=new Float32Array(a.length+b.length);r.set(a);r.set(b,a.length);return r};
  g.setAttribute('position',new THREE.Float32BufferAttribute(cat(P.array.slice(0,nb*3),g2.attributes.position.array),3));g.setAttribute('normal',new THREE.Float32BufferAttribute(cat(N.array.slice(0,nb*3),g2.attributes.normal.array),3));
  g.addGroup(0,nb,0);g.addGroup(nb,g2.groups[0].count,1);g.addGroup(nb+g2.groups[0].count,g2.groups[1].count,2);return g}
const BLADE=[[-6.241,-13.459],[-6.266,-13.269],[-6.268,-13.055],[-6.249,-12.865],[-6.205,-12.655],[-6.105,-12.345],[-5.919,-11.814],[-5.493,-10.65],[-5.437,-10.524],[-5.364,-10.413],[-5.275,-10.319],[-5.175,-10.245],[-5.104,-10.206],[-5.029,-10.175],[-4.953,-10.154],[-4.875,-10.141],[-4.755,-10.138],[-4.677,-10.148],[-4.601,-10.166],[-4.489,-10.214],[-4.388,-10.281],[-4.325,-10.339],[-4.266,-10.408],[-4.216,-10.487],[-4.215,-10.498],[-5.715,-14.226],[-5.728,-14.227],[-5.82,-14.175],[-5.921,-14.097],[-5.992,-14.024],[-6.064,-13.927],[-6.124,-13.821],[-6.172,-13.71],[-6.209,-13.596]];
function inBlade(x,y){let c=false;for(let i=0,j=BLADE.length-1;i<BLADE.length;j=i++){const a=BLADE[i],b=BLADE[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])c=!c}return c}
function bladeSplit(geo){
  const P=geo.attributes.position,N=geo.attributes.normal,ix=geo.index,cnt=ix?ix.count:P.count,A=[],B=[],AN=[],BN=[];
  const V=i=>({p:new THREE.Vector3().fromBufferAttribute(P,i),n:N?new THREE.Vector3().fromBufferAttribute(N,i):new THREE.Vector3(0,1,0)});
  const mid=(a,b)=>({p:a.p.clone().add(b.p).multiplyScalar(.5),n:a.n.clone().add(b.n).normalize()});
  const out=(t,inside)=>{const Ps=inside?B:A,Ns=inside?BN:AN;t.forEach(v=>{Ps.push(v.p.x,v.p.y,v.p.z);Ns.push(v.n.x,v.n.y,v.n.z)})};
  const rec=(a,b,c,d)=>{const ab=mid(a,b),bc=mid(b,c),ca=mid(c,a),ce=a.p.clone().add(b.p).add(c.p).multiplyScalar(1/3);
    const s=[a.p,b.p,c.p,ab.p,bc.p,ca.p,ce].map(p=>inBlade(p.x,p.y));
    if(s.every(Boolean))return out([a,b,c],true);if(!s.some(Boolean))return out([a,b,c],false);
    if(d>=5)return out([a,b,c],s[6]);
    rec(a,ab,ca,d+1);rec(ab,b,bc,d+1);rec(ca,bc,c,d+1);rec(ab,bc,ca,d+1)};
  for(let t=0;t<cnt;t+=3){const i=[0,1,2].map(c=>ix?ix.getX(t+c):t+c);rec(V(i[0]),V(i[1]),V(i[2]),0)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(A.concat(B),3));g.setAttribute('normal',new THREE.Float32BufferAttribute(AN.concat(BN),3));
  g.addGroup(0,A.length/3,0);g.addGroup(A.length/3,B.length/3,1);return g}
const SPLIT_DEF={
  B_box:{keys:['B1_box_front','B2_box_back'],fn:g=>planeSplit(g,new THREE.Vector3(.819,.574,0).normalize(),5.4)},
  C_mast:{keys:['C1_mast','C2_mast_tip','C3_mast_tip_top'],fn:mastSplit},
  D1_oar_starboard:{keys:['D1a_oar_shaft_starboard','D1b_oar_blade_starboard'],fn:bladeSplit},
  D2_oar_port:{keys:['D2a_oar_shaft_port','D2b_oar_blade_port'],fn:bladeSplit}};
let hullLodGeo=null;
function finishBoat(root,wOut){
  if(wOut&&wOut.A_hull_lod){hullLodGeo=new THREE.BufferGeometry();hullLodGeo.setAttribute('position',new THREE.BufferAttribute(wOut.A_hull_lod.pos,3));hullLodGeo.setAttribute('normal',new THREE.BufferAttribute(wOut.A_hull_lod.nrm,3));hullLodGeo.computeBoundingSphere()}
  root.traverse(o=>{
    if(o.isMesh){
      const rope=/^E/.test(o.name),sd=SPLIT_DEF[o.name],wr=wOut&&wOut[o.name];
      if(wr){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(wr.pos,3));g.setAttribute('normal',new THREE.BufferAttribute(wr.nrm,3));wr.groups.forEach(gp=>g.addGroup(gp[0],gp[1],gp[2]));g.computeBoundingSphere();o.geometry.dispose();o.geometry=g}
      else if(sd)o.geometry=sd.fn(o.geometry);
      if(o.name==='B_box'){const mkB=()=>new THREE.MeshPhysicalMaterial({color:0x000000,metalness:0,roughness:.05,transmission:.35,thickness:9,ior:1.55,attenuationColor:new THREE.Color(0x000000),attenuationDistance:1.2,specularIntensity:.6,envMapIntensity:.6,clearcoat:.4,clearcoatRoughness:.03,flatShading:true}),a=mkB(),b=mkB();boxMs.push(a,b);o.material=[a,b];partM[sd.keys[0]]=a;partM[sd.keys[1]]=b;return}
      const mk=(smooth)=>new THREE.MeshPhysicalMaterial({color:rope?0x3a2860:0x341a66,metalness:0,roughness:.04,transmission:1,thickness:rope?2:9,ior:1.5,
        attenuationColor:new THREE.Color(0x4a12a0),attenuationDistance:rope?2:3.2,specularIntensity:1,envMapIntensity:.85,clearcoat:.5,clearcoatRoughness:.05,flatShading:!smooth});
      if(o.name==='A_hull'){console.log('hull zone triangles',(wr?wr.counts:splitHull(o)).join(','));o.material=ZN.map(nm=>{if(nm==='A3_stern_horn')return partM['A2b_upper_panel'];const m=mk(true);m.userData.k=1;hullM.push(m);partM[nm]=m;return m});return}
      if(sd){const ms=sd.keys.map(()=>mk());hullM.push(...ms);o.material=ms;sd.keys.forEach((k,i)=>partM[k]=ms[i]);return}
      const m=o.material=mk();(rope?ropeM:hullM).push(m);
    }
  });
  root.traverse(o=>{if(o.isMesh&&o.name&&o.name!=='A_hull'&&!SPLIT_DEF[o.name])partM[o.name]=o.material});
  applyTheme(LIGHT);
  const sr=root.getObjectByName('ship_root');
  if(sr){sr.quaternion.identity();sr.position.set(0,0,0);bob.add(sr);}else bob.add(root);
  oarS=bob.getObjectByName('D1_oar_starboard');oarP=bob.getObjectByName('D2_oar_port');MR.oarS=oarS;MR.oarP=oarP;shipRoot=sr;
  sr.add(sparkle(SPECKS.filter(q=>!q[0]),[0,0,0]));
  oarS.add(sparkle(SPECKS.filter(q=>q[0]&&q[4]<0),oarS.position.toArray()));
  oarP.add(sparkle(SPECKS.filter(q=>q[0]&&q[4]>0),oarP.position.toArray()));
  // where each part sits, in the boat's own frame (so the customiser can fly to it)
  {bob.updateWorldMatrix(true,true);const inv=new THREE.Matrix4().copy(bob.matrixWorld).invert(),V=new THREE.Vector3(),M=new THREE.Matrix4();
   const grow=(b,o,i0,i1)=>{const g=o.geometry,P=g.attributes.position,ix=g.index;M.multiplyMatrices(inv,o.matrixWorld);
     for(let i=i0;i<i1;i++){V.fromBufferAttribute(P,ix?ix.getX(i):i).applyMatrix4(M);b.expandByPoint(V)}};
   bob.traverse(o=>{if(!o.isMesh||!o.name)return;
     if(o.name==='A_hull'){const gs=o.geometry.groups;ZN.forEach((nm,z)=>{const b=new THREE.Box3(),g=gs.find(q=>q.materialIndex===z);if(g){grow(b,o,g.start,g.start+g.count);PB[nm]=b}})}
     else if(SPLIT_DEF[o.name]){o.geometry.groups.forEach(gp=>{const b=new THREE.Box3();grow(b,o,gp.start,gp.start+gp.count);PB[SPLIT_DEF[o.name].keys[gp.materialIndex]]=b})}
     else{const b=new THREE.Box3(),P=o.geometry.attributes.position;grow(b,o,0,o.geometry.index?o.geometry.index.count:P.count);PB[o.name]=b}});
   if(PB.A3_stern_horn){PB.A2b_upper_panel.union(PB.A3_stern_horn);delete PB.A3_stern_horn}PB.all=new THREE.Box3();Object.keys(PB).forEach(k=>{if(k!=='all')PB.all.union(PB[k])})}
  const bb=new THREE.Box3().setFromObject(bob);console.log('ship size',bb.getSize(new THREE.Vector3()).toArray());
  window.__boatReadyMs=Math.round(performance.now());
  const L=document.getElementById('load');if(L){L.style.opacity=0;setTimeout(()=>L.remove(),700)}
  if(typeof cz!=='undefined'&&cz.on&&typeof ensureThumbs==='function')ensureThumbs();
}
fetch('assets/boat.glb').then(r=>{if(!r.ok)throw new Error('boat.glb '+r.status);return r.arrayBuffer()}).then(buf=>new THREE.GLTFLoader().parse(buf,'',g=>{
  const root=g.scene;
  if(typeof Worker==='function'){
    try{
      const payload={},xf=[];
      root.traverse(o=>{if(!o.isMesh)return;if(o.name==='A_hull'||SPLIT_DEF[o.name]){
        const ga=o.geometry.attributes,pos=new Float32Array(ga.position.array),nrm=ga.normal?new Float32Array(ga.normal.array):null,ix=o.geometry.index?o.geometry.index.array.slice():null;
        payload[o.name]={pos,nrm,idx:ix};xf.push(pos.buffer);if(nrm)xf.push(nrm.buffer);if(ix)xf.push(ix.buffer);
      }});
      const w=new Worker('src/workers/boat-worker.js');
      w.onmessage=e=>{w.terminate();finishBoat(root,e.data)};
      w.onerror=()=>{w.terminate();finishBoat(root,null)};
      w.postMessage({ZONES,ZK,BLADE,meshes:payload},xf);
      return;
    }catch(e){}
  }
  finishBoat(root,null);
},e=>{document.getElementById('load').textContent='could not load the ship'; console.error(e)})).catch(e=>{document.getElementById('load').textContent='could not load the ship'; console.error(e)});

// per-part colour: a tinted-glass override for the player's boat, kept between visits
function applyCustom(name){
  const hex=CUSTOM[name],m=partM[name];if(hex==null||!m)return;
  const rope=/^E/.test(name),needUp=!m.envMap||m.transmission===0;
  const k=m.userData.k||1;m.color.set(hex);m.transmission=1;m.thickness=rope?2:9*k;m.attenuationColor.set(hex);m.attenuationDistance=rope?2:3.2*k;
  m.roughness=m.userData.r||.04;m.envMapIntensity=.85*(m.userData.r?.6:1);m.clearcoat=.5;m.emissive.set(hex);m.emissiveIntensity=.08;m.envMap=LIGHT?ENV.light:ENV.dark;if(needUp)m.needsUpdate=true}
const PARTS=[['A1_bow_cap','A1 · hull, bow cap'],['A2a_bow_panel','A2a · hull, bow panel'],['A2b_upper_panel','A2b · hull, upper panel'],['A2c_lower_band','A2c · hull, lower band'],['A4_hatch','A4 · hull, hatch'],['B1_box_front','B1 · box front'],['B2_box_back','B2 · box back'],['C1_mast','C1 · mast'],['C2_mast_tip','C2 · mast tip, lower section'],['C3_mast_tip_top','C3 · mast tip, top section'],['D1a_oar_shaft_starboard','D1a · oar shaft starboard'],['D1b_oar_blade_starboard','D1b · oar blade starboard'],['D2a_oar_shaft_port','D2a · oar shaft port'],['D2b_oar_blade_port','D2b · oar blade port'],
  ['E1_rope_fore_starboard','E1 · rope fore starboard'],['E2_rope_fore_port','E2 · rope fore port'],['E3_rope_aft_starboard','E3 · rope aft starboard'],['E4_rope_aft_port','E4 · rope aft port']];
const toHex=n=>'#'+(n>>>0).toString(16).padStart(6,'0');
function defaultHex(name){if(/^B/.test(name)||LIGHT)return 0;return /^E/.test(name)?0x3a2860:0x341a66}
function saveParts(){try{localStorage.setItem('safina-parts',JSON.stringify(CUSTOM))}catch(e){}}
