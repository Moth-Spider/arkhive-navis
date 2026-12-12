function islandH(x,z){
  const r=Math.hypot(x,z),th=Math.atan2(z,x),t=coastR(th)-r,fr=Math.max(0,-Math.sin(th));   // fr: 1 on the north side, where the cave is
  const gm=z<zMouth?chanTun(x,z):0,cf=gm>0?chanFloor(x,z):0;   // the open gorge. past the mouth the land is whole: the tunnel is a roofed void under it
  if(t<0){const k=1-Math.exp(t/190);let h=-125*k+(fbm(x*.03+60,z*.03+60)-.45)*40*k*Math.exp(t/220);if(gm>0&&h>cf)h+=(cf-h)*gm;return h}   // the sea floor falls away from the coast
  let h=ISL.cliff*(.35+.65*sm01(fr*1.4))*(1-.6*sm01(t/700))*(1-Math.exp(-t/18))+(fbm(x*.014+40,z*.014+40)-.45)*30*Math.min(1,t/40);   // sheer coast, broken rock
  h+=(fbm(x*.05+2,z*.05+2)-.45)*38*sm01(t/24)*(1-sm01((t-200)/300));   // boulders and ledges
  h+=(fbm(x*.15+9,z*.15+3)-.45)*3*sm01(t/20);                           // grit
  h+=40*sm01(t/1000);                                                   // the land rises inland
  // Mount Chimera, after the photograph of Vesuvius: a broad low cone, a sharp ragged rim, a deep steep-walled bowl, gullies running down the flanks
  const cs=Math.cos(.35),sn=Math.sin(.35),ex=(x*cs-z*sn)/1.15,ez=(x*sn+z*cs)/.88,re=Math.hypot(ex,ez),ra=Math.atan2(ez,ex);
  const rimR=ISL.craterR*(1+.1*(vn(Math.cos(ra)*2+7,Math.sin(ra)*2+3)-.5)+.04*(vn(Math.cos(ra)*6+1,Math.sin(ra)*6+9)-.5));
  h+=ISL.coneH*Math.pow(Math.max(0,1-Math.max(re,rimR)/ISL.coneR),1.5);                      // the cone
  h+=26*Math.sin(ra-.6)*Math.exp(-Math.pow((re-rimR)/(rimR*.5),2));                           // the rim is higher on one side
  h+=16*Math.exp(-Math.pow((re-rimR)/22,2))*(.6+(fbm(ra*3+4,2.2)));                          // a sharp crest
  h+=16*(fbm(th*7+2,r*.003+5)-.45)*2*sm01((re-rimR)/150)*sm01((ISL.coneR-r)/250);             // gullies down the flanks
  if(re<rimR){const w=sm01((rimR-re)/(rimR*.2));h-=ISL.craterD*w;h+=(fbm(x*.03+5,z*.03+1)-.45)*10*w}   // the crater: steep walls, a rough floor
  if(gm>0)h+=(cf-h)*gm;
  return h}
const islM=new THREE.MeshPhysicalMaterial({color:0x000000,metalness:0,roughness:.05,transmission:1,thickness:50,ior:1.5,attenuationColor:new THREE.Color(0x4a12a0),attenuationDistance:150,specularIntensity:1,envMapIntensity:.9,clearcoat:.15,clearcoatRoughness:.05,flatShading:true});
const UND={color:'#000000',roughness:0,metalness:1,reflections:0,specular:1};   // the rock under the water: Ady's values from the panel (v74)
const islU=new THREE.MeshPhysicalMaterial({color:UND.color,metalness:UND.metalness,roughness:UND.roughness,flatShading:true,envMapIntensity:UND.reflections,clearcoat:0,specularIntensity:UND.specular});   // the rock under the water: opaque, so the green sea bed does not show through it
const islMeshes=[],islLandMeshes=[],islCaveMeshes=[];let islLodMesh=null,islWorker=null,islBuildGen=0,islHiReady=false;
const mkMesh=(arr,mat)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(arr,3));g.computeVertexNormals();g.computeBoundingSphere();const m=new THREE.Mesh(g,mat);islG.add(m);islMeshes.push(m);return m};
const mkIdxMesh=(pos,nrm,idx,mat,bucket)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));if(nrm)g.setAttribute('normal',new THREE.BufferAttribute(nrm,3));g.setIndex(new THREE.BufferAttribute(idx,1));if(!nrm)g.computeVertexNormals();g.computeBoundingSphere();const m=new THREE.Mesh(g,mat);islG.add(m);islMeshes.push(m);if(bucket)bucket.push(m);return m};
// fast coarse distant LOD (~4k tris, <3 ms at boot) so Mount Chimera appears immediately while high-res indexed chunks build off-thread
function islBuildLod(){
  if(islLodMesh){islG.remove(islLodMesh);islLodMesh.geometry.dispose();islLodMesh=null}
  const E=Math.max(1800,Math.ceil(ISL.R*1.3/10)*10),N=46,pos=new Float32Array((N+1)*(N+1)*3),idx=new Uint32Array(N*N*6);
  let k=0;for(let j=0;j<=N;j++){const z=-E+2*E*j/N;for(let i=0;i<=N;i++){const x=-E+2*E*i/N;pos[k++]=x;pos[k++]=islandH(x,z);pos[k++]=z}}
  k=0;for(let j=0;j<N;j++)for(let i=0;i<N;i++){const a=j*(N+1)+i,b=a+1,c=a+N+1,d=c+1;idx[k++]=a;idx[k++]=c;idx[k++]=b;idx[k++]=b;idx[k++]=c;idx[k++]=d}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setIndex(new THREE.BufferAttribute(idx,1));g.computeVertexNormals();g.computeBoundingSphere();
  islLodMesh=new THREE.Mesh(g,islM);islG.add(islLodMesh);
}
const islClearHi=()=>{islMeshes.forEach(m=>{islG.remove(m);m.geometry.dispose()});islMeshes.length=0;islLandMeshes.length=0;islCaveMeshes.length=0;islHiReady=false};
// synchronous indexed fallback (used only if Web Workers are unavailable)
function islBuildSync(){
  islClearHi();const E=Math.max(1800,Math.ceil(ISL.R*1.3/10)*10);const ax=(lo,hi,fa,fb)=>{const o=[lo];let p=lo;while(p<hi-1e-6){const d=Math.max(0,fa-p,p-fb),s=5+13*sm01(d/150);p=Math.min(p+s,hi);o.push(p)}return o};
  const xs=ax(-E,E,-250,250),zA=ax(-E,zMouth-.02,zCoast-90,zMouth),zB=ax(zMouth,E,zCoast-90,zMouth+20),zs=zA.concat(zB),seam=zA.length-1,nx=xs.length,nz=zs.length;
  const H=new Float32Array(nx*nz);for(let j=0;j<nz;j++)for(let i=0;i<nx;i++)H[j*nx+i]=islandH(xs[i],zs[j]);
  const pos=new Float32Array(nx*nz*3);let k=0;for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){pos[k++]=xs[i];pos[k++]=H[j*nx+i];pos[k++]=zs[j]}
  const idx=[];for(let j=0;j<nz-1;j++){if(j===seam)continue;for(let i=0;i<nx-1;i++){const a=j*nx+i,b=a+1,c=a+nx,d=c+1;idx.push(a,c,b,b,c,d)}}
  mkIdxMesh(pos,null,new Uint32Array(idx),islM,islLandMeshes);
  const zf=zMouth-.01,bot=[],top=[],M2=[];for(let i=0;i<nx;i++){const A=H[seam*nx+i],B=H[(seam+1)*nx+i],hi=Math.max(A,B),b=Math.min(hi,ceilY(xs[i],zMouth));bot.push(b);top.push(Math.max(B,b))}
  const K=6;for(let i=0;i<nx-1;i++){if(top[i]-bot[i]<.01&&top[i+1]-bot[i+1]<.01)continue;
    const col=(ii,kk)=>{const y=bot[ii]+(top[ii]-bot[ii])*kk/K;return [xs[ii],y,zf+(fbm(xs[ii]*.05+20,y*.05+4)-.45)*2*16*Math.sin(Math.PI*kk/K)]};
    for(let kk=0;kk<K;kk++){const p0=col(i,kk),p1=col(i+1,kk),p2=col(i,kk+1),p3=col(i+1,kk+1);M2.push(...p0,...p2,...p1,...p1,...p2,...p3)}}
  if(M2.length){const m=mkMesh(M2,islM);islLandMeshes.push(m)}
  const GX=Math.max(340,Math.ceil(CAVE.chR*1.45)),gx=[],gz=[];for(let x=-GX;x<-250;x+=6)gx.push(x);xs.forEach(x=>{if(x>=-250&&x<=250)gx.push(x)});for(let x=Math.ceil(250/6)*6;x<=GX;x+=6)gx.push(x);for(let z=zMouth;z<=zC+CAVE.chR*1.3;z+=6)gz.push(z);
  const W=gx.length,V=gz.length,C=new Float32Array(W*V),M=new Uint8Array(W*V);
  for(let j=0;j<V;j++)for(let i=0;i<W;i++){C[j*W+i]=ceilY(gx[i],gz[j]);M[j*W+i]=C[j*W+i]>INL+.01?1:0}
  const rp=[],ri=[],rm=new Int32Array(W*V).fill(-1);const rv=(i,j)=>{const id=j*W+i;if(rm[id]>=0)return rm[id];const v=rp.length/3;rm[id]=v;rp.push(gx[i],C[id],gz[j]);return v};
  for(let j=0;j<V-1;j++)for(let i=0;i<W-1;i++){if(!(M[j*W+i]||M[j*W+i+1]||M[(j+1)*W+i]||M[(j+1)*W+i+1]))continue;const a=rv(i,j),b=rv(i+1,j),c=rv(i,j+1),d=rv(i+1,j+1);ri.push(a,b,c,b,d,c)}
  if(ri.length)mkIdxMesh(new Float32Array(rp),null,new Uint32Array(ri),islM,islCaveMeshes);
  const fx=[],fz=[];for(let x=-GX;x<=GX;x+=6)fx.push(x);for(let z=zMouth-18;z<=zC+CAVE.chR*1.3+6;z+=6)fz.push(z);
  const fw=fx.length,fh=fz.length,fm=new Int32Array(fw*fh).fill(-1),fp=[],fi=[];const fv=(i,j)=>{const id=j*fw+i;if(fm[id]>=0)return fm[id];const x=fx[i],z=fz[j],v=fp.length/3;fm[id]=v;fp.push(x,floorH(x,z)-(z<zMouth?.6:0),z);return v};
  for(let j=0;j<fh-1;j++)for(let i=0;i<fw-1;i++){if(chanAll(fx[i]+3,fz[j]+3)<.3)continue;const a=fv(i,j),b=fv(i+1,j),c=fv(i,j+1),d=fv(i+1,j+1);fi.push(a,c,b,b,c,d)}
  if(fi.length)mkIdxMesh(new Float32Array(fp),null,new Uint32Array(fi),islM,islCaveMeshes);
  islHiReady=true;if(islLodMesh)islLodMesh.visible=false;
}
const islBuild=()=>{
  const gen=++islBuildGen;islClearHi();islBuildLod();
  if(typeof Worker==='function'){
    try{
      if(!islWorker){
        islWorker=new Worker('src/workers/island-worker.js');
        islWorker.onmessage=e=>{
          if(e.data.gen!==islBuildGen)return;
          islClearHi();
          e.data.chunks.forEach(c=>mkIdxMesh(c.pos,c.nrm,c.idx,islM,c.kind==='cave'?islCaveMeshes:islLandMeshes));
          islHiReady=true;if(islLodMesh)islLodMesh.visible=false;
        };
        islWorker.onerror=()=>{islWorker=null;islBuildSync()};
      }
      islWorker.postMessage({gen,ISL,CAVE,INL});return;
    }catch(e){}
  }
  islBuildSync();
};islBuild();
// light in the cave: a warm lamp on the quay, two dim ones along the tunnel (served by the 2-slot point light pool)
const caveL=vLight(0xffc48a,1.8,520,1.1,islG);caveL.position.set(0,45,zW-30);
const tunLamps=[220,520].map(o=>{const l=vLight(0x9db8ff,.8,380,1.2,islG);l.userData.o=o;return l});
const islLamps=()=>{caveL.position.set(0,45,zW-30);tunLamps.forEach(l=>{const z=zMouth+l.userData.o;l.position.set(cxz(z),38,z)})};islLamps();
// fire: a lake in the crater and a column of magma inside the cone, both seen through the glass
const lavaMat=(vert)=>new THREE.ShaderMaterial({uniforms:{t:{value:0},y0:{value:-20},y1:{value:ISL.craterD}},side:THREE.DoubleSide,
  vertexShader:'varying vec3 vp;void main(){vp=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec3 vp;uniform float t,y0,y1;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}'+
  'void main(){vec2 q=vp.xz*.04+vec2(0.,t*.08);float a=n(q)*.6+n(q*2.3-t*.12)*.4;vec3 c=mix(vec3(.55,.05,0.),vec3(1.,.5,.08),a);c+=vec3(1.,.75,.3)*pow(a,4.)*1.5;'+(vert?'c*=mix(.35,1.,smoothstep(y0,y1,vp.y));':'')+'gl_FragColor=vec4(c,1.);}'});
let crF=islandH(0,0),lakeY=crF+6;
const lakeM=lavaMat(false),shaftM=lavaMat(true);
const lakeMesh=new THREE.Mesh(new THREE.BufferGeometry(),lakeM),shaftMesh=new THREE.Mesh(new THREE.BufferGeometry(),shaftM);islG.add(lakeMesh,shaftMesh);
const crL=vLight(0xff6a24,2.4,3200,1.5,islG);crL.position.set(0,lakeY+100,0);
const glowT=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),r=g.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,'rgba(255,205,130,1)');r.addColorStop(.22,'rgba(255,115,32,.55)');r.addColorStop(.6,'rgba(200,40,10,.15)');r.addColorStop(1,'rgba(120,10,0,0)');g.fillStyle=r;g.fillRect(0,0,128,128);return new THREE.CanvasTexture(c)})();
const glowMk=()=>{const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:glowT,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,fog:false}));sp.position.set(0,lakeY+120,0);sp.renderOrder=3;islG.add(sp);return sp};
const glowNear=glowMk(),glowFar=glowMk(),islW=new THREE.Vector3();
// step 4: the smoke plume. billboards drawn as instanced hexagons (cuts wasted square corners), animated in the shader. Van der Corput prefix LOD keeps optical depth matched at 4x-9x lower fill-rate
const SMK={n:2000,life:162,Hc:500,Rc:550,stemR:500,s0:600,s1:100,drift:0,al:.05,r:ISL.craterR*.4};
const bbGeo=()=>{const g=new THREE.InstancedBufferGeometry(),q=new THREE.CircleGeometry(.5774,6);g.index=q.index;g.setAttribute('position',q.attributes.position);return g};
const smkM=new THREE.ShaderMaterial({transparent:true,depthWrite:false,
  uniforms:{uT:{value:0},uLife:{value:SMK.life},uHc:{value:SMK.Hc},uRc:{value:SMK.Rc},uStemR:{value:SMK.stemR},uS0:{value:SMK.s0},uS1:{value:SMK.s1},uDrift:{value:SMK.drift},uY0:{value:lakeY+20},uR:{value:SMK.r},uCol:{value:new THREE.Color(0x5a5470)},uAl:{value:SMK.al}},
  vertexShader:'attribute float aSeed;uniform float uT,uLife,uHc,uRc,uStemR,uS0,uS1,uDrift,uY0,uR;varying vec2 vUv;varying float vAge,vSeed;float hh(float n){return fract(sin(n*127.1)*43758.5453);}'+
   'vec3 stemAt(float u,float az,float k){float rr=(uR+(uStemR-uR)*u)*(.25+.75*sqrt(k));vec3 c=vec3(cos(az)*rr,uY0+u*uHc,sin(az)*rr);c.x+=sin(u*5.+az*3.)*50.*u+uDrift*u;c.z+=cos(u*4.+az*2.)*50.*u;return c;}'+
   'void main(){float age=fract(uT/uLife+aSeed);float k=hh(aSeed*37.3),az=hh(aSeed*91.7)*6.2832;float stemF=.4;vec3 c;float sz;'+
   'if(age<stemF){float u=age/stemF;c=stemAt(u,az,k);sz=mix(uS0,uS0*1.5,u);}'+
   'else{float u=(age-stemF)/(1.-stemF);float rc=uRc*(.5+.5*k);float th=3.14159-u*4.712;float rho0=uRc+uStemR;'+
   'float rho=rho0+rc*cos(th);float y=uY0+uHc+uRc*.8+rc*.78*sin(th);vec3 tor=vec3(cos(az)*rho,y,sin(az)*rho);tor.x+=uDrift;'+
   'c=mix(stemAt(1.,az,k),tor,smoothstep(0.,.18,u));sz=mix(uS0*1.5,uS1,smoothstep(0.,.3,u));}'+
   'vec4 mv=modelViewMatrix*vec4(c,1.);mv.xy+=position.xy*sz;gl_Position=projectionMatrix*mv;vUv=position.xy+.5;vAge=age;vSeed=aSeed;}',
  fragmentShader:'varying vec2 vUv;varying float vAge,vSeed;uniform vec3 uCol;uniform float uAl;void main(){float r=length(vUv-.5)*2.;if(r>=1.)discard;float soft=smoothstep(1.,0.,r);soft*=soft;'+
   'float fade=smoothstep(0.,.06,vAge)*(1.-smoothstep(.82,1.,vAge));float v=.65+.35*sin(vSeed*91.+vAge*3.);vec3 col=mix(uCol,vec3(.95,.38,.1),(1.-smoothstep(0.,.22,vAge))*.7);gl_FragColor=vec4(col,soft*fade*v*uAl);}'});
const smkGeo=bbGeo();let smkMesh=null;
{const g=smkGeo,a=new Float32Array(2000);for(let i=0;i<2000;i++){let x=0,f=.5,k=i;while(k){if(k&1)x+=f;f*=.5;k>>=1}a[i]=x*.9996+.0002+.0002*vh(i,1)}g.setAttribute('aSeed',new THREE.InstancedBufferAttribute(a,1));g.instanceCount=500;
 g.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,lakeY+20+SMK.Hc+SMK.Rc*.6,0),SMK.Rc*2+SMK.stemR+SMK.s0);
 smkMesh=new THREE.Mesh(g,smkM);smkMesh.frustumCulled=true;smkMesh.renderOrder=2;islG.add(smkMesh)}
function islFire(){crF=islandH(0,0);lakeY=crF+6;lakeMesh.geometry.dispose();lakeMesh.geometry=new THREE.CircleGeometry(ISL.craterR*.6,48).rotateX(-Math.PI/2);lakeMesh.position.y=lakeY;
 const hgt=Math.max(20,lakeY-60);shaftMesh.geometry.dispose();shaftMesh.geometry=new THREE.CylinderGeometry(ISL.craterR*.42,ISL.craterR*.62,hgt,32,1,true);shaftMesh.position.y=lakeY-hgt/2;shaftM.uniforms.y0.value=lakeY-hgt;shaftM.uniforms.y1.value=lakeY;
 crL.position.set(0,lakeY+100,0);glowNear.position.y=glowFar.position.y=lakeY+120;smkM.uniforms.uY0.value=lakeY+20;SMK.r=ISL.craterR*.4;smkM.uniforms.uR.value=SMK.r;
 if(smkGeo.boundingSphere)smkGeo.boundingSphere.set(new THREE.Vector3(0,lakeY+20+SMK.Hc+SMK.Rc*.6,0),SMK.Rc*2+SMK.stemR+SMK.s0)}
islFire();
const islRebuild=()=>{islDerive();islBuild();islFire();islLamps();if(typeof chiMound!=='undefined')chiMound=null};
function islTheme(light){smkM.uniforms.uCol.value.set(light?0x201d2a:0x5a5470);const needM=!islM.envMap,needU=!islU.envMap;islM.color.set(0x000000);islM.transmission=light?.35:1;islM.attenuationColor.set(light?0x000000:0x4a12a0);islM.envMap=light?ENV.light:ENV.dark;if(needM)islM.needsUpdate=true;islU.envMap=light?ENV.light:ENV.dark;if(light){islU.color.set(0x6a6a6a);islU.metalness=0;islU.roughness=.85;islU.envMapIntensity=.6;islU.specularIntensity=.3}else{islU.color.set(UND.color);islU.metalness=UND.metalness;islU.roughness=UND.roughness;islU.envMapIntensity=UND.reflections;islU.specularIntensity=UND.specular}if(needU)islU.needsUpdate=true;
  [glowNear,glowFar].forEach(g=>{g.material.blending=light?THREE.NormalBlending:THREE.AdditiveBlending;g.material.needsUpdate=true})}
function islStep(t){
  lakeM.uniforms.t.value=t;shaftM.uniforms.t.value=t;smkM.uniforms.uT.value=t;
  islW.set(ISL.x,lakeY+120,ISL.z);const d=cam.position.distanceTo(islW),k=ISL.glow;
  glowFar.scale.setScalar(Math.max(900,Math.min(9000,d*.11)));glowFar.material.opacity=sm01((d-7000)/20000)*.95*k;           // seen from far away: a red glow on the horizon
  glowNear.scale.setScalar(900);glowNear.material.opacity=(1-sm01((d-3000)/14000))*.9*k;crL.intensity=2.4*k*(.9+.1*Math.sin(t*1.7));
  // distance LOD: show ~4k-tri coarse island when far (>4800u), indexed chunks when close; hide cave roof/floor until near mouth
  const useLod=!islHiReady||d>4800;
  if(islLodMesh)islLodMesh.visible=useLod;
  for(let i=0;i<islLandMeshes.length;i++)islLandMeshes[i].visible=!useLod;
  const nearCave=!useLod&&Math.hypot(cam.position.x-ISL.x,cam.position.z-(ISL.z+zMouth))<1650;
  for(let i=0;i<islCaveMeshes.length;i++)islCaveMeshes[i].visible=nearCave;
  // smoke plume & volcano exterior: hide when sealed inside cave, adapt Van der Corput prefix count with optical-depth compensation
  const inCave=caveK(cam.position.x-ISL.x,cam.position.z-ISL.z)>.65;
  lakeMesh.visible=shaftMesh.visible=glowNear.visible=glowFar.visible=!inCave;
  if(smkMesh){
    smkMesh.visible=!inCave;
    if(!inCave){
      const n=Math.min(SMK.n,Math.max(220,Math.round(520-300*sm01((d-2200)/8000))));
      smkGeo.instanceCount=n;
      const f=.35;smkM.uniforms.uAl.value=(1-Math.pow(1-f*SMK.al,SMK.n/n))/f;
    }
  }}

const islSolid=(x,z)=>{const lx=x-ISL.x,lz=z-ISL.z;if(Math.abs(lx)>ISL.R*1.45||Math.abs(lz)>ISL.R*1.45)return false;
  if(lz>zMouth-18&&chanAll(lx,lz)>.5&&floorH(lx,lz)>-2.5)return true;        // the rock floor, where it comes up out of the water
  if(chanAll(lx,lz)>.9)return false;   // open water only well clear of the wall foot                                       // water: the gorge, the tunnel, the chamber lake
  return islandH(lx,lz)>-1.2};
const HITP=[[11.5,0],[-11.5,0],[0,5],[0,-5],[10.5,4.5],[10.5,-4.5],[-10.5,4.5],[-10.5,-4.5],[0,11],[0,-11],[-4,11],[-4,-11],[4,10],[4,-10]];   // hull with a margin of about 1.5, and the oars' reach
const islHit=(x,z,fx,fz)=>{const sx=-fz,sz=fx;for(const[a,b]of HITP)if(islSolid(x+fx*a+sx*b,z+fz*a+sz*b))return true;return false};
// the height of whatever is under the water at a world point: the cave floor, the gorge, the island's slope, or the sea bed
const islGround=(x,z)=>{const lx=x-ISL.x,lz=z-ISL.z;if(Math.abs(lx)>ISL.R*1.45||Math.abs(lz)>ISL.R*1.45)return -60;const g=(lz>zMouth-18&&chanAll(lx,lz)>.3)?floorH(lx,lz):islandH(lx,lz);return Math.max(-60,g)};
// how far inside the cave she is, 0 to 1: the camera comes down and in so it never goes through the roof
const caveK=(lx,lz)=>{if(Math.abs(lx)>420||lz>zW+80)return 0;return sm01((lz-(zMouth-50))/100)*(1-.4*sm01((lz-zT)/120))};

// soft contact shadow
const sc=document.createElement('canvas');sc.width=sc.height=128;
{const g=sc.getContext('2d'),r=g.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,'rgba(40,36,30,.14)');r.addColorStop(1,'rgba(40,36,30,0)');g.fillStyle=r;g.fillRect(0,0,128,128);}
const shadow=new THREE.Mesh(new THREE.PlaneGeometry(32,15),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(sc),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));
shadow.rotation.x=-Math.PI/2;shadow.position.y=0.05;shadow.visible=false;

const starMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-6,
  uniforms:{t:{value:0},lt:{value:0},uStar:{value:new THREE.Color(0xd1c2ff)}},
  vertexShader:`attribute vec2 q;attribute float ph;varying vec2 c;varying float tw;uniform float t;
   void main(){c=q;float a=sin(t*(1.5+fract(ph*7.13)*2.4)+ph*40.);float b=sin(t*(.6+fract(ph*3.7))+ph*91.);
    tw=pow(max(0.,.5+.5*a*b),2.)*1.2+.1;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform float lt;uniform vec3 uStar;varying vec2 c;varying float tw;void main(){
   // c in [-1,1]^2 along the tilted diamond axes; the diamond boundary sits at |x|+|y|=.667
   float f=abs(c.x)+abs(c.y);
   float fill=exp(-f*5.5);
   float edge=exp(-pow((f-.667)*13.,2.))*.55;
   float rays=exp(-abs(c.y)*30.)*exp(-abs(c.x)*3.2)+exp(-abs(c.x)*30.)*exp(-abs(c.y)*3.2)*.6;
   float v=(fill*1.1+edge+rays*.9)*tw*smoothstep(1.,.78,max(abs(c.x),abs(c.y)));
   if(lt>.5){float halo=exp(-f*2.4)*.45*tw;float al=clamp(v*1.15+halo,0.,1.);vec3 col=mix(vec3(1.,.74,0.),vec3(1.,.98,.45),clamp(fill*1.4,0.,1.));gl_FragColor=vec4(col,al);}else gl_FragColor=vec4(uStar*v+vec3(.3)*fill*tw,v);}`});
