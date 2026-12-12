// ---- the chimera (chicken with a snail shell), from the chimera lab v81. 1/10 of the boat. asleep on the mound at the back of the cave
function makeChimera(R,HOST,syncBody){
let EYEK=-1,HEADY=null,HEADR=null,UNE=0,TAKEK=1.2;

const S=HOST;let ENV=window.__chiEnv;if(!ENV){const pm=new THREE.PMREMGenerator(R),re=new THREE.RoomEnvironment();ENV=window.__chiEnv=pm.fromScene(re,.04).texture;re.dispose();pm.dispose()}

/* ---------- the model. units: the boat is about 25 long; x forward along the body, y up, z to the creature's right ---------- */
const V=(x,y,z=0)=>new THREE.Vector3(x,y,z);
const cat1=(a,t)=>{const n=a.length-1,f=t*n,i=Math.min(n-1,Math.floor(f)),u=f-i,p0=a[Math.max(0,i-1)],p1=a[i],p2=a[i+1],p3=a[Math.min(n,i+2)];
  return .5*((2*p1)+(-p0+p2)*u+(2*p0-5*p1+4*p2-p3)*u*u+(-p0+3*p1-3*p2+p3)*u*u*u)};
// a smooth closed form along a line of points: a ring at every step, its two radii (across, up) graded along the line;
// ends closed to a point unless left open (the shell's mouth)
let GEO=0;   // 0 smooth .. 1 geometric (fewer, flat facets)
function loft(pts,rad,o={}){
  const curve=new THREE.CatmullRomCurve3(pts,false,'centripetal'),N=Math.max(3,Math.round((o.n||64)*(1-.88*GEO))),M=Math.max(3,Math.round((o.m||28)*(1-.85*GEO))),hint=o.hint||V(0,0,1);
  const sy=o.sy||(()=>1),sz=o.sz||(()=>1),pos=[],idx=[],uv=[];
  for(let i=0;i<=N;i++){const t=i/N,p=curve.getPoint(t),T=curve.getTangent(t).normalize();
    const B=hint.clone().sub(T.clone().multiplyScalar(T.dot(hint))).normalize(),Nn=new THREE.Vector3().crossVectors(B,T);
    const r=Math.max(0,cat1(rad,t));
    for(let j=0;j<M;j++){const a=j/M*Math.PI*2,q=p.clone().addScaledVector(Nn,Math.cos(a)*r*sy(t)).addScaledVector(B,Math.sin(a)*r*sz(t));pos.push(q.x,q.y,q.z);uv.push(t,j/M)}}
  for(let i=0;i<N;i++)for(let j=0;j<M;j++){const a=i*M+j,b=i*M+(j+1)%M,c=a+M,d=b+M;idx.push(a,c,b,b,c,d)}
  const cap=(i,flip)=>{const p=curve.getPoint(i/N),k=pos.length/3;pos.push(p.x,p.y,p.z);uv.push(i/N,0);for(let j=0;j<M;j++){const a=i*M+j,b=i*M+(j+1)%M;flip?idx.push(k,a,b):idx.push(k,b,a)}};
  if(!o.open0)cap(0,true);if(!o.open1)cap(N,false);
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('auv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g}
// a thin blade (feather, wing) from an outline: drawn flat, given a little thickness, rounded at its edges
function blade(outline,depth=.22){const sh=new THREE.Shape(outline.map(([x,y])=>new THREE.Vector2(x,y)));
  const g=new THREE.ExtrudeGeometry(sh,{depth,bevelEnabled:true,bevelThickness:.12,bevelSize:.12,bevelSegments:1,curveSegments:Math.max(2,Math.round(8*(1-.9*GEO)))});g.translate(0,0,-depth/2);return g}
const feather=(L,W,notch=0)=>{const o=[];const n=14;for(let i=0;i<=n;i++){const u=i/n;o.push([u*L,W*Math.pow(Math.sin(Math.PI*Math.min(1,u*1.02)),.8)*(.45+.55*Math.min(1,u*2.5))])}
  for(let i=n;i>=0;i--){const u=i/n;o.push([u*L,-W*.55*Math.pow(Math.sin(Math.PI*Math.min(1,u*1.02)),.9)*(.4+.6*Math.min(1,u*2.5))-(notch&&u>.25&&u<.95?notch*Math.max(0,Math.sin(u*Math.PI*9)):0)])}return o};
// place a flat piece: its length along dir, its width along wide, bowed by bow (curling its far end)
function placeBlade(g,root,dir,wide,bow=0){const p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i);p.setZ(i,p.getZ(i)+bow*x*x)}
  const X=dir.clone().normalize(),Y=wide.clone().sub(X.clone().multiplyScalar(X.dot(wide))).normalize(),Z=new THREE.Vector3().crossVectors(X,Y);
  g.applyMatrix4(new THREE.Matrix4().makeBasis(X,Y,Z).setPosition(root));g.computeVertexNormals();return g}

/* ---------- glass: white glass by night, black by day (always the opposite of its ground), a soft bright rim ---------- */
const rimU={uRim:{value:new THREE.Color(1,1,1)},uRimK:{value:.55}};
const withRim=m=>{m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,rimU);sh.fragmentShader=sh.fragmentShader.replace('void main() {','uniform vec3 uRim;uniform float uRimK;\nvoid main() {')
  .replace('#include <dithering_fragment>','float fr=pow(1.0-abs(dot(normalize(normal),normalize(vViewPosition))),3.0);gl_FragColor.rgb+=uRim*fr*uRimK;\n#include <dithering_fragment>')};return m};
const glass=withRim(new THREE.MeshPhysicalMaterial({color:0xb9b9bd,metalness:0,roughness:.2,clearcoat:1,clearcoatRoughness:.03,envMapIntensity:.9,specularIntensity:1,side:THREE.DoubleSide}));   // (v5, Ady: opaque and reflective, not translucent)
// the mask round the head: opaque, the colour opposite to the glass. its edge is half a turn of a golden spiral
const PHI=(1+Math.sqrt(5))/2,EDGE=[];(()=>{const cx=-.55,cy=.9,sx=1.55,sy=1.9/PHI;for(let th=0;th>=-Math.PI-1e-9;th-=Math.PI/23){const r=Math.pow(PHI,-2*th/Math.PI);EDGE.push(new THREE.Vector2(cx-sx*r*Math.cos(th),cy+sy*r*Math.sin(th)))}})();
const maskU={uEdge:{value:EDGE},uX0:{value:EDGE[0].x},uX1:{value:EDGE[EDGE.length-1].x}};
const mask=new THREE.MeshPhysicalMaterial({color:0x050505,roughness:.35,metalness:0,clearcoat:.6,clearcoatRoughness:.2,envMapIntensity:.6});
mask.onBeforeCompile=sh=>{Object.assign(sh.uniforms,maskU);
  sh.vertexShader=sh.vertexShader.replace('void main() {','varying vec3 vLoc;\nvoid main() {vLoc=position;');
  sh.fragmentShader=sh.fragmentShader.replace('void main() {',`varying vec3 vLoc;uniform vec2 uEdge[${EDGE.length}];uniform float uX0,uX1;
float edgeY(float x){float y=uEdge[0].y;for(int i=1;i<${EDGE.length};i++){vec2 a=uEdge[i-1],b=uEdge[i];if(x>=a.x&&x<=b.x){y=mix(a.y,b.y,(x-a.x)/max(1e-4,b.x-a.x));}}if(x>uX1)y=-9.0;if(x<uX0)y=9.0;return y;}
void main() {if(vLoc.y<edgeY(vLoc.x))discard;`)};
// the eyes: glass beads, the core lightest by night and darkest by day
const beadM=withRim(new THREE.MeshPhysicalMaterial({color:0xffffff,roughness:0,transmission:1,thickness:1.2,ior:1.5,clearcoat:1,envMapIntensity:1.6}));
const coreM=new THREE.MeshBasicMaterial({color:0xffffff});

const ck=new THREE.Group();S.add(ck);
// patterns (Ady, 2 Nov): feather patterns on the body, wings and tail; shell patterns along and round the coil
const PATGL=`varying vec3 vObj;varying vec2 vUv2;varying float vPw;uniform int uPat;uniform vec3 uPC;uniform float uPS,uPK,uUV,uHasPw,uPW;
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float patMask(){if(uPat==0)return 0.;vec3 p=vObj*uPS;float m=0.;
 if(uUV>.5){float u=vUv2.x*uPS*18.,v=vUv2.y,k=floor(2.+uPS*3.);
  if(uPat==1)m=smoothstep(.55,.62,fract(u));
  else if(uPat==2)m=smoothstep(.45,.52,fract(v*k));
  else if(uPat==3)m=smoothstep(.45,.52,fract(u*.5+abs(fract(v*k)-.5)*1.4));
  else if(uPat==5)m=smoothstep(.5,.6,n3(p*.8)+.5*n3(p*2.)-.25);
  else if(uPat==6)m=step(fract(u*.5),abs(fract(v*k)-.5)*2.);}
 else{
  if(uPat==2)m=smoothstep(.45,.55,fract(p.x*.55+.25*sin(p.y*1.3)+.15*sin(p.z*2.)));
  else if(uPat==4)m=step(.86,h3(floor(p*5.)));
  else if(uPat==6)m=smoothstep(.52,.62,n3(p*.7)+.5*n3(p*1.7)-.25);
  else if(uPat==14){float c=p.x*1.1+sin(p.y*1.7)*.35+(n3(p)-.5)*.9;float w=uPW*(.2+1.6*n3(vec3(p.x*.2,p.y*1.1,p.z*.3)+5.));m=1.-smoothstep(w*.7,w,abs(fract(c+.5)-.5));}}
 return m;}`;
const mkPatU=uv=>({uPat:{value:0},uPC:{value:new THREE.Color(0x333333)},uPS:{value:1},uPK:{value:1},uUV:{value:uv},uHasPw:{value:0},uPW:{value:.2}});
const withPat=(m,U)=>{const prev=m.onBeforeCompile;m.onBeforeCompile=(sh,r)=>{if(prev)prev(sh,r);Object.assign(sh.uniforms,U);
  sh.vertexShader=sh.vertexShader.replace('void main() {','attribute vec2 auv;attribute float pmask;varying vec3 vObj;varying vec2 vUv2;varying float vPw;\nvoid main() {vObj=position;vUv2=auv;vPw=pmask;');
  sh.fragmentShader=sh.fragmentShader.replace('void main() {',PATGL+'\nvoid main() {').replace('#include <color_fragment>','#include <color_fragment>\n{float pm=patMask()*uPK*(uHasPw>.5?vPw:1.);diffuseColor.rgb=mix(diffuseColor.rgb,uPC,clamp(pm,0.,1.));}')};return m};
const mkM=()=>withRim(new THREE.MeshPhysicalMaterial({color:0xffffff,metalness:0,roughness:.2,clearcoat:1,clearcoatRoughness:.03,envMapIntensity:.6,specularIntensity:1,side:THREE.DoubleSide}));
const MAT={body:mkM(),claws:mkM(),beak:mkM(),shell:mkM(),wings:mkM(),tail:mkM()};MAT.body.vertexColors=true;
const NB=16,BM=[...Array(NB)].map(()=>new THREE.Matrix4())   // bones 0-7 as before; 8-12: one for each wattle lobe (v39)
,skinU={uB:{value:BM}};
// the floor (v72, Ady: it "adapts to whatever floor it's sitting on ... the things under its chin fall on the floor and ... lay"): in every piece's vertex shader, a point
// that would go below the floor (world height uFloor) is put on it, so what presses on the floor flattens against it (the grid is the floor for now)
const floorU={uFloor:{value:.02},uHost:{value:new THREE.Matrix4()},uHostInv:{value:new THREE.Matrix4()}};
let floorN=0;const withFloor=(m)=>{const prev=m.onBeforeCompile,id='floor'+(floorN++);m.customProgramCacheKey=()=>id;   /* its own cache key: three.js keys a shader by this function's text, which is the same for every material here, so they were sharing one another's shaders */
  m.onBeforeCompile=(sh,r)=>{if(prev)prev(sh,r);Object.assign(sh.uniforms,floorU);
  sh.vertexShader=sh.vertexShader.replace('void main() {','uniform float uFloor;uniform mat4 uHost,uHostInv;\nvoid main() {').replace('#include <project_vertex>','vec4 wpF=modelMatrix*vec4(transformed,1.0);vec4 hpF=uHostInv*wpF;if(hpF.y<uFloor){hpF.y=uFloor;wpF=uHost*hpF;}vec4 mvPosition=viewMatrix*wpF;gl_Position=projectionMatrix*mvPosition;')};return m};
const withSkin=(m)=>{const prev=m.onBeforeCompile;m.onBeforeCompile=(sh,r)=>{if(prev)prev(sh,r);Object.assign(sh.uniforms,skinU);
  sh.vertexShader=sh.vertexShader.replace('void main() {','attribute vec4 skI;attribute vec4 skW;uniform mat4 uB[16];\nvoid main() {')
   .replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nmat4 SKM=uB[int(skI.x+.5)]*skW.x+uB[int(skI.y+.5)]*skW.y+uB[int(skI.z+.5)]*skW.z+uB[int(skI.w+.5)]*skW.w;objectNormal=mat3(SKM)*objectNormal;')
   .replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed=(SKM*vec4(transformed,1.)).xyz;')};return m};
const tailAnimU={uTFan:{value:0},uTJig:{value:0},uTTime:{value:0},uTRate:{value:5},uTWave:{value:3}};
const withTailAnim=(m)=>{const prev=m.onBeforeCompile;m.onBeforeCompile=(sh,r)=>{if(prev)prev(sh,r);Object.assign(sh.uniforms,tailAnimU);
  sh.vertexShader=sh.vertexShader.replace('void main() {','attribute vec3 aTRoot;attribute vec2 aTInfo;uniform float uTFan,uTJig,uTTime,uTRate,uTWave;\nvoid main() {')
   .replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nfloat tJ=uTJig*sin(uTTime*uTRate*6.283185-aTInfo.x*uTWave+aTInfo.y*.7);float tRz=tJ+uTFan*(aTInfo.x-.5)*2.,tRx=tJ*.5*sign(aTInfo.y+1e-5);float cZ=cos(tRz),sZ=sin(tRz),cX=cos(tRx),sX=sin(tRx);{vec3 nn=objectNormal;nn=vec3(nn.x,nn.y*cX-nn.z*sX,nn.y*sX+nn.z*cX);objectNormal=vec3(nn.x*cZ-nn.y*sZ,nn.x*sZ+nn.y*cZ,nn.z);}')
   .replace('#include <begin_vertex>','#include <begin_vertex>\n{vec3 tp=transformed-aTRoot;tp=vec3(tp.x,tp.y*cX-tp.z*sX,tp.y*sX+tp.z*cX);transformed=aTRoot+vec3(tp.x*cZ-tp.y*sZ,tp.x*sZ+tp.y*cZ,tp.z);}')};return m};
const PU={body:mkPatU(0),wings:mkPatU(0),tail:mkPatU(0),shell:mkPatU(1)};PU.body.uHasPw.value=1;for(const k in PU)withPat(MAT[k],PU[k]);withSkin(MAT.body);withTailAnim(MAT.tail);
// 128x128 2D shell half-thickness LUT (replaces 91-sphere loops in BOTH wing fragment shader and wing vertex shader -> ~90x faster!)
const _sLutSz=128,_sLutData=new Uint8Array(_sLutSz*_sLutSz*4);
const _sLutTex=new THREE.DataTexture(_sLutData,_sLutSz,_sLutSz,THREE.RGBAFormat);_sLutTex.minFilter=THREE.LinearFilter;_sLutTex.magFilter=THREE.LinearFilter;_sLutTex.needsUpdate=true;
const cutU={uInvBody:{value:new THREE.Matrix4()},uSTex:{value:_sLutTex},uSBox:{value:new THREE.Vector4(0,0,1,1)},uSZMax:{value:1},uSW:{value:1},uEC:{value:[0,1,2].map(()=>new THREE.Vector4())},uER:{value:[0,1,2].map(()=>new THREE.Vector3())}};
const hugU={uPush:{value:0},uCurl:{value:0},uWR0:{value:[V(0,0,0),V(0,0,0)]},uWSD:{value:[V(0,0,0),V(0,0,0)]},uWNM:{value:[V(0,0,0),V(0,0,0)]},uWLt:{value:1},uWCam:{value:0},uHug:{value:0},uGap:{value:.15},uHinge:{value:new THREE.Vector3()},uBodyM:{value:new THREE.Matrix4()},uWFC:{value:[0,0]},uWFSc:{value:[1,1]}};
{const m=MAT.wings,prev=m.onBeforeCompile;m.customProgramCacheKey=()=>'wingsLut';m.onBeforeCompile=(sh,r)=>{if(prev)prev(sh,r);Object.assign(sh.uniforms,hugU,cutU);
  sh.vertexShader=sh.vertexShader.replace('void main() {',`attribute vec3 aFRoot;attribute vec2 aFMeta;uniform float uPush,uCurl,uWLt,uWCam,uHug,uGap,uSZMax;uniform vec3 uWR0[2],uWSD[2],uWNM[2];uniform float uWFC[2],uWFSc[2];uniform vec3 uHinge;uniform vec4 uSBox;uniform sampler2D uSTex;uniform mat4 uInvBody,uBodyM;varying vec3 vBF;
  float shellZfV(vec2 xy){vec2 uv=(xy-uSBox.xy)*uSBox.zw;if(uv.x<=0.||uv.x>=1.||uv.y<=0.||uv.y>=1.)return -1.;float v=texture2D(uSTex,uv).r;return v>.002?v*uSZMax:-1.;}
  void main() {`)
  .replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
  if(aFMeta.y>.5){int fi=aFMeta.y<1.5?0:1;float fang=uWFC[fi]*aFMeta.x;vec3 fax=uWNM[fi];float fca=cos(fang),fsa=sin(fang);objectNormal=objectNormal*fca+cross(fax,objectNormal)*fsa+fax*dot(fax,objectNormal)*(1.-fca);}`)
  .replace('#include <begin_vertex>',`#include <begin_vertex>
  if(aFMeta.y>.5){int fi=aFMeta.y<1.5?0:1;float fang=uWFC[fi]*aFMeta.x;vec3 fax=uWNM[fi];float fca=cos(fang),fsa=sin(fang);vec3 fp=(transformed-aFRoot)*uWFSc[fi];transformed=aFRoot+fp*fca+cross(fax,fp)*fsa+fax*dot(fax,fp)*(1.-fca);}
  if(uCurl>.001){int wi=position.z>0.?0:1;float a=clamp(dot(transformed-uWR0[wi],uWSD[wi]),0.,uWLt);transformed+=uWNM[wi]*(2.*uWCam*(a/uWLt)*(a/uWLt)*uWLt*.15*uCurl);}`)
  .replace('#include <project_vertex>',`vec4 wpW=modelMatrix*vec4(transformed,1.);vec3 bf=(uInvBody*wpW).xyz;bool modW=false;
  if(uPush>.001){float sg=position.z>0.?1.:-1.,az=max(0.,bf.z*sg),zf=shellZfV(bf.xy);float tg=zf+.12,k=smoothstep(.25,.9,distance(bf,vec3(uHinge.xy,sg*uHinge.z)));if(zf>0.&&az<tg)bf.z=sg*mix(az,tg,uPush*k);float zs=bf.z*sg;bf.z=sg*mix(zs,.45+.15*log(1.+exp((zs-.45)/.15)),uPush);modW=true;}
  if(uHug>.001){float sg=bf.z<0.?-1.:1.,az=abs(bf.z),zf=shellZfV(bf.xy);float tg=zf+uGap,k=smoothstep(.25,.9,distance(bf,vec3(uHinge.xy,sg*uHinge.z)));if(zf>0.){float nz=tg+clamp((az-uHinge.z)*.12,-.1,.35),w=k*uHug*smoothstep(0.,.8,zf);if(az<tg)w=min(1.,w*4.);bf.z=sg*mix(az,nz,w);modW=true;}}
  vBF=bf;vec4 mvPosition=viewMatrix*(modW?(uBodyM*vec4(bf,1.)):wpW);gl_Position=projectionMatrix*mvPosition;`);
  sh.fragmentShader=sh.fragmentShader.replace('void main() {',`varying vec3 vBF;uniform sampler2D uSTex;uniform vec4 uSBox;uniform float uSZMax;uniform vec4 uEC[3];uniform vec3 uER[3];
  bool cutIn(){vec2 uv=(vBF.xy-uSBox.xy)*uSBox.zw;if(uv.x>0.&&uv.x<1.&&uv.y>0.&&uv.y<1.){float zf=texture2D(uSTex,uv).g*uSZMax;if(zf>.002&&abs(vBF.z)<zf)return true;}
   for(int i=0;i<3;i++){vec3 d=vBF-uEC[i].xyz;float a=uEC[i].w,cs=cos(a),sn=sin(a);vec2 q=vec2(d.x*cs+d.y*sn,-d.x*sn+d.y*cs);vec3 e=vec3(q,d.z)/uER[i];if(dot(e,e)<1.)return true;}return false;}
  void main() {if(cutIn())discard;`)}}
// the nostrils as real holes (v46, Ady: "a literal hole ... later on i want it to breathe fire and blow fire out of its nose"): the beak's skin is not drawn inside
// each nostril's opening (an elliptical tube through the skin, in the beak's own coordinates), and a lined tunnel runs from the opening down into the beak
const noseU={uNoM:{value:[new THREE.Matrix4(),new THREE.Matrix4()]},uNoOn:{value:0}};
{const m=MAT.beak,prev=m.onBeforeCompile;m.onBeforeCompile=(sh,r)=>{prev(sh,r);Object.assign(sh.uniforms,noseU);
  sh.vertexShader=sh.vertexShader.replace('void main() {','varying vec3 vBk;\nvoid main() {vBk=position;');
  sh.fragmentShader=sh.fragmentShader.replace('void main() {','varying vec3 vBk;uniform mat4 uNoM[2];uniform float uNoOn;\nvoid main() {if(uNoOn>.5){for(int i=0;i<2;i++){vec3 q=(uNoM[i]*vec4(vBk,1.0)).xyz;if(q.x*q.x+q.y*q.y<1.0&&abs(q.z)<1.0)discard;}}')}}
const add=(g,m=glass,par=ck)=>{const o=new THREE.Mesh(g,m);par.add(o);return o};
const eyeM=new THREE.MeshPhysicalMaterial({color:0x070707,roughness:.05,clearcoat:1,clearcoatRoughness:.02,envMapIntensity:1.6});
// (v5, Ady: ONE creature. The body, neck, head, comb, wattle, thighs, legs, toes and the tail's root are one surface: a field of
// soft shapes melted together (each joint filleted), drawn as one mesh. The shell sits on its back; the body comes out of the shell's
// mouth at the bottom front, the back hidden inside it; the tail grows from the back of the body behind the shell.)
// the dev panel's values, a body part at a time (step 1: the head and the eye)
// colour (Ady, 2 Nov): each part its own colour at night; by day everything stays black, as the whole scene goes to black, white and grey
const COL={body:'#ffffff',head:'#ff0000',comb:'#000000',wattle:'#000000',legs:'#000000',claws:'#ffffff',beak:'#000000',shell:'#9900ff',wings:'#000000',tail:'#000000',eye:'#ff0000',iris:'#000000',
  shine:.63,reflect:2,coat:1,softBlend:1,bodyPat:14,bodyPatCol:'#000000',bodyPatScale:.54,bodyPatStr:1,bodyPatWidth:.2,wingsPatWidth:.2,tailPatWidth:.2,shellPatWidth:.2,wingsPat:2,wingsPatCol:'#000000',wingsPatScale:.28,wingsPatStr:1,
  tailPat:2,tailPatCol:'#ffffff',tailPatScale:.2,tailPatStr:1,shellPat:3,shellPatCol:'#000000',shellPatScale:.2,shellPatStr:1,glass:1,opacity:1,geometry:0};   // colour: LOCKED, Ady's values (2 Nov 2026); the same look by night and by day (Ady)
const PH={head:{x:9.35,y:8.6,length:3.3,height:2,width:1.75,tilt:1,blend:.6,face:.7,faceThick:.4,faceTip:.2,faceDrop:-.25,faceBlend:.1,crown:0,brow:1.6,cheeks:1.4,chin:0,nape:0,crownX:-.06,crownY:.3,browX:.3,browY:.42,browOut:.5,browTilt:0,browBlend:.5,cheekX:.3,cheekY:-.35,cheekOut:.55,cheekBlend:.7,chinX:.5,chinY:-.6,napeX:-.7,napeY:-.2,bridge:0,bridgeY:.4,jowls:0,jowlX:-.3,temple:0,dish:0,dishX:.6},   // the head: LOCKED again, Ady's values (2 Nov 2026)   // the head: LOCKED, Ady's values (2 Nov 2026)
  eye:{forward:.7,up:.18,length:1.22,height:.58,depth:.47,sink:0,tilt:-.08,socket:.6,rim:1.5,rimWidth:.26,lidTop:1,lidBottom:1,lidThick:.01,pupil:.59,pupilShape:1,pupilX:-.03,pupilY:-.02,glint:0},   // the eye: LOCKED, Ady's values (2 Nov 2026)
  beak:{x:-.5,y:.35,pitch:-6,length:5.05,hook:126,hookStart:.19,arch:-.5,base:.88,taper:1.14,depth:.92,width:1.5,
    lower:2.3,lowerBase:1,lowerDrop:-60,lowerHook:-60,gap:.95,open:2,lowerWidth:.86},   // the beak: LOCKED, Ady's values (2 Nov 2026)
  comb:{x:-.16,y:2.9,length:2.22,height:2.2,thick:.46,tilt:-11,blend:.82,lobes:9,lobeSize:.52,spread:246,reach:2.64,lobeTaper:0,stalk:0,stalkBlend:1.5},   // the comb: LOCKED, Ady's values (2 Nov 2026)
  wattle:{lobes:2,x:-.06,y:-1.48,spacing:0,spread:1.14,length:2.32,width:.57,thick:.39,tear:.64,swing:9,fan:-9,shorter:.04,blend:.72,curl:-.08},   // the wattle: LOCKED, Ady's values (2 Nov 2026)
  neck:{x:10,y:10.1,endX:-3,endY:-.32,base:1.52,middle:1.28,top:.8,curve:.36,blend:1.72,crop:0,cropAt:0,cropDrop:-1,nape:0},   // the neck: LOCKED, Ady's values (2 Nov 2026)
  body:{x:1.75,y:8.85,length:7.35,height:4.75,width:4,tilt:-7,blend:3,breastX:.8,breastY:9,breast:4.2,breastWidth:.5,breastBlend:.9,backX:3,backY:13,backLength:2.95,backHeight:1.25,backWidth:.7,backTilt:40,backBlend:1.4,belly:1.5,bellyX:5,bellyDrop:-.02,hips:.4,hipsX:2.35,rump:0,rumpX:0,rumpY:5,shoulders:0,shouldersX:4,shouldersY:10,keel:0,keelX:5,underTail:0},   // the body: LOCKED again, Ady's values (2 Nov 2026)   // the body: LOCKED, Ady's values (2 Nov 2026)
  shell:{x:-5.1,y:14.75,size:7.4,growth:.186,turns:5,mouth:-22,tube:.58,width:.6,helix:0,lean:0,turn:0,lip:0,ridges:90,ridgeDepth:.05,flatten:1},   // the shell: LOCKED, Ady's values (2 Nov 2026)
  wing:{x:1.35,y:17.9,z:1.05,raise:60,back:5,pitch:15,camber:-3,upper:4.9,fore:.5,hand:.5,elbow:-60,wrist:-90,bone:.39,primaries:14,primLen:6.1,secondaries:12,secLen:4.65,featherW:.84,fan:51,covert:1.2,bow:-.06,overlap:0,tips:.8},   // the wings: LOCKED, Ady's values (2 Nov 2026)
  leg:{x:-.55,stance:.4,apart:1.44,thighY:6.95,thighLen:.5,thighH:3,thighW:.3,thighTilt:-53,thighBlend:1.18,hockX:-.34,hockY:4.18,hock:1.19,drum:.78,drumLow:1.19,footX:-.6,footY:.62,shank:.43,shankLow:.26,pad:.56,toes:1,toeLen:2.16,sideToe:3.04,toeSpread:18,toeThick:.37,toeDrop:.48,hindToe:1,toeBlend:.02,claw:.58,clawDrop:.3,clawThick:.2},   // legs and feet: LOCKED, Ady's values (2 Nov 2026)
  tail:{x:-6,y:10.7,feathers:20,arcDrop:3.25,arcBack:-2,spreadZ:1.25,startAngle:166,fanAngle:93,curl:81,curlLess:-60,length:4.1,longer:2.8,thick:.89,flat:.15,twist:0,root:3,mid:1,midZ:.27,midLen:.91,midOut:.72,midShift:.57,midCurl:-7}};   // the tail: LOCKED, Ady's values (2 Nov 2026)
const F=[];   // [kind, params, blend]
// the beaks hollow, and the mouth (v53, Ady 3 Nov: "the beaks need to have an inside curve and an opening mouth hole"): each beak a curved shell (wrap: how far round its
// section the shell goes, from its back; shell: its wall as a share of its radius; solid towards the tip), and a hollow into the head between them, the mouth
let MOUTHC=null;var MOUTH={wrap:149,shell:.05,lowerWrap:136,lowerShell:1,solidTip:1,size:.67,depth:2.12,height:.78,width:.81,forward:0,up:-.08};/* the beaks and the mouth: LOCKED, Ady's values (3 Nov 2026) */
let TAG='body',BONE=0;const WTOP=[],CROWN={base:V(0,0,0),c:V(0,0,0)};const LEGR=[{},{}];let HEADPIV=V(7,9,0);   // which colour each shape takes
const ell=(c,r,k=1,rz=0,ry=0,m=null,sub=false)=>F.push({t:0,c,r,k,rz,ry,m,sub,tag:TAG,bone:BONE,b:Math.max(r.x,r.y,r.z)});
const cone=(a,b2,r1,r2,k=.6)=>F.push({t:1,a,b:b2,r1,r2,k,tag:TAG,bone:BONE});
const FEET=[];let EYES=[],FACE_TIP=V(13.8,11.4,0);
function buildF(){F.length=0;FEET.length=0;TAG='body';BONE=0;const H=PH.head,dH=V(H.x-11.3,H.y-11.7,0);
// the torso: breast forward and full, the back running under the shell
{const Bd=PH.body,dg=Math.PI/180;   // the body (part 7): the main barrel, the breast, the back under the shell, and optional belly and hips
ell(V(Bd.x,Bd.y,0),V(Bd.length,Bd.height,Bd.width),Bd.blend,Bd.tilt*dg);
ell(V(Bd.breastX,Bd.breastY,0),V(Bd.breast,Bd.breast,Bd.breastWidth),Bd.breastBlend);                 // the breast
ell(V(Bd.backX,Bd.backY,0),V(Bd.backLength,Bd.backHeight,Bd.backWidth),Bd.backBlend,Bd.backTilt*dg);
if(Bd.belly>0)ell(V(Bd.x+Bd.bellyX,Bd.y-Bd.height*Bd.bellyDrop,0),V(Bd.belly*1.6,Bd.belly,Bd.belly*1.1),1.0);
if(Bd.hips>0)for(const s of[1,-1])ell(V(Bd.x+Bd.hipsX,Bd.y-.6,s*Bd.width*.75),V(Bd.hips*1.3,Bd.hips,Bd.hips*.8),1.0);
if(Bd.rump>0)ell(V(Bd.rumpX,Bd.rumpY,0),V(Bd.rump*1.2,Bd.rump,Bd.rump*1.05),1.2);                          // a round rump where the tail grows
if(Bd.shoulders>0)for(const s of[1,-1])ell(V(Bd.shouldersX,Bd.shouldersY,s*Bd.width*.6),V(Bd.shoulders*1.4,Bd.shoulders,Bd.shoulders*.8),1.0);
if(Bd.keel>0)ell(V(Bd.keelX,Bd.y-Bd.height*.55,0),V(Bd.keel*1.6,Bd.keel,Bd.keel*.55),1.0);                   // a keel down the middle of the chest
if(Bd.underTail>0)ell(V(Bd.rumpX+.8,Bd.rumpY-Bd.underTail*1.2,0),V(Bd.underTail*1.3,Bd.underTail,Bd.underTail*.9),1.0)}   // fluff under the tail             // the back, under the shell
// the neck rising forward out of the shell's mouth, a short thick curve, into the head
{const N=PH.neck,A=V(N.x,N.y,0),B=V(H.x+N.endX,H.y+N.endY,0),_hp=(HEADPIV=V(H.x+N.endX,H.y+N.endY,0)),d=B.clone().sub(A),pr=V(-d.y,d.x,0).normalize(),M=A.clone().add(B).multiplyScalar(.5).addScaledVector(pr,N.curve);   // the neck (part 6)
  cone(A,M,N.base,N.middle,N.blend);cone(M,B,N.middle,N.top,N.blend);
  if(N.crop>0){const c=A.clone().lerp(B,N.cropAt).addScaledVector(pr,-N.cropDrop*N.middle);ell(c,V(N.crop*1.2,N.crop,N.crop*.9),.8)}       // a full crop at the front of the neck
  if(N.nape>0){const c=A.clone().lerp(B,.55).addScaledVector(pr,N.middle*.7);ell(c,V(N.nape*1.6,N.nape*.7,N.nape*.8),.8,Math.atan2(d.y,d.x))}}   // a ridge of hackles along the back of the neck
// the head (its own panel): the skull, the face drawing forward into the beak, and optional crown, brow, cheeks, chin and nape
TAG='head';BONE=1;const h0=F.length,tl=H.tilt*Math.PI/180;
ell(V(H.x,H.y,0),V(H.length,H.height,H.width),H.blend,tl);
const fa=V(H.x+1.3*H.length/2.4,H.y-.1,0),fb=fa.clone().add(V(H.face,H.faceDrop,0));cone(fa,fb,H.faceThick,H.faceTip,H.faceBlend);
if(H.crown>0)ell(V(H.x+H.crownX,H.y+H.height*H.crownY,0),V(H.length*.8*H.crown,H.height*.5*H.crown,H.width*.85*H.crown),.8,tl);
if(H.brow>0)for(const s of[1,-1])ell(V(H.x+H.length*H.browX,H.y+H.height*H.browY,s*H.width*H.browOut),V(H.length*.42*H.brow,H.height*.22*H.brow,H.width*.3*H.brow),H.browBlend,tl+H.browTilt*Math.PI/180);
if(H.cheeks>0)for(const s of[1,-1])ell(V(H.x+H.cheekX,H.y+H.height*H.cheekY,s*H.width*H.cheekOut),V(H.length*.5*H.cheeks,H.height*.45*H.cheeks,H.width*.5*H.cheeks),H.cheekBlend);
if(H.chin>0)ell(V(H.x+H.chinX,H.y+H.height*H.chinY,0),V(H.length*.6*H.chin,H.height*.55*H.chin,H.width*.7*H.chin),.7);
if(H.nape>0)ell(V(H.x+H.length*H.napeX,H.y+H.napeY,0),V(H.length*.6*H.nape,H.height*.7*H.nape,H.width*.85*H.nape),.9);
if(H.bridge>0)cone(V(H.x+H.length*.3,H.y+H.height*H.bridgeY,0),V(fb.x-.2,fb.y+H.faceTip*.5,0),H.bridge*.6,H.bridge*.35,.5);           // a ridge from the brow down to the beak
if(H.jowls>0)for(const s of[1,-1])ell(V(H.x+H.jowlX,H.y-H.height*.75,s*H.width*.4),V(H.length*.35*H.jowls,H.height*.4*H.jowls,H.width*.35*H.jowls),.6);   // soft folds under the cheeks
if(H.temple>0)for(const s of[1,-1])ell(V(H.x-H.length*.25,H.y+H.height*.2,s*H.width*.6),V(H.length*.4*H.temple,H.height*.4*H.temple,H.width*.3*H.temple),.6);
const HP=F.slice(h0),headF={t:9,k:0,fn:p=>{let d=9;for(const f of HP)d=smin(d,sdf(p,f),f.k);return d}};
FACE_TIP=fb;
if(MOUTH.size>.02){const Bk=PH.beak,M=MOUTH,S0=fb.clone().add(V(Bk.x,Bk.y,0)),rx=M.depth*.5*M.size,cy=S0.y-Bk.gap*.5+M.up;let fx=fb.x;while(fx<fb.x+4&&headF.fn(V(fx,cy,0))<0)fx+=.04;   /* fx: where the face's front is at the mouth's height */
  const c=V(fx+.2+M.forward-rx,cy,0);   // the mouth: a hollow opening at the front of the face, between the beaks, going back into the head
  ell(c,V(rx,M.height*M.size,M.width*M.size),.25,0,0,null,true);MOUTHC=c.clone()}
if(H.dish>0)for(const s of[1,-1])ell(V(H.x+H.dishX,H.y,s*H.width*1.02),V(H.length*.35,H.height*.3,H.width*.18*H.dish),.5,0,0,null,true);   // a soft hollow in each side of the face
// the comb: one rounded lobe standing on the crown; the wattle: two lobes hanging under the beak
TAG='comb';BONE=13;{const C=PH.comb,c=V(H.x+C.x,H.y+C.y,0),tr=C.tilt*Math.PI/180;CROWN.base=V(c.x,H.y+H.height*.85,0);CROWN.c=c.clone();   // the comb (part 4): a blade, and optionally a row of rounded lobes along its edge
  ell(c,V(C.length,C.height,C.thick),C.blend,tr);
  if(C.stalk>0)cone(V(H.x+C.x*.5,H.y+H.height*.6,0),c,C.stalk,C.stalk*.8,C.stalkBlend);
  for(let i=0;i<C.lobes;i++){const u=C.lobes>1?i/(C.lobes-1):.5,a=(-C.spread/2+C.spread*u)*Math.PI/180-tr,bell=Math.sin(Math.PI*(C.lobes>1?u:.5));
    const r=C.lobeSize*(1-C.lobeTaper+C.lobeTaper*bell);BONE=14;ell(c.clone().add(V(Math.sin(a)*C.reach,Math.cos(a)*C.reach,0)),V(r,r,C.thick),.35);BONE=13}}BONE=1;
TAG='wattle';WTOP.length=0;{const W=PH.wattle;   // the wattle (part 5): lobes hanging from under the beak, their tops level, each turned a little more (fan), each a little shorter
  for(let i=0;i<W.lobes;i++){const L=W.length*Math.pow(1-W.shorter,i),a=(W.swing+W.fan*i)*Math.PI/180,ax=V(-Math.sin(a),Math.cos(a),0),
    top=V(H.x+W.x+W.spacing*i,H.y+W.y,W.lobes>1?W.spread*(i/(W.lobes-1)-.5):0),c=top.clone().addScaledVector(ax,-L);BONE=Math.min(NB-1,8+i);WTOP.push({p:top.clone(),L})
    const lo=c.clone().addScaledVector(ax,-L*.25).add(V(W.curl*L*.3,0,0)),up=c.clone().addScaledVector(ax,L*.35);
    ell(lo,V(W.width,L*.75,W.thick),W.blend,a+W.curl*.4);ell(up,V(W.width*(1-.7*W.tear),L*.6,W.thick*(1-.3*W.tear)),.4,a)}BONE=1}
TAG='body';BONE=0;// the tail's root at the back of the body, coming out from under the back of the shell
BONE=15;ell(V(-6.6,9.6,0),V(2.4,1.7,1.5),1.2,.35);BONE=0;   // the rump: its own bone (v72), so it can sag asleep
// the legs: a full feathered thigh (drumstick) into a hock joint, a slender scaly shank angled a little forward, three toes forward and one back
{const Lg=PH.leg,dg=Math.PI/180;   // the legs and feet (part 10): thigh, drumstick, hock, shank, foot pad, toes; the near leg set back by `stance`
for(const [s,dx] of [[1,0],[-1,Lg.stance]]){const z=Lg.apart*s,X=Lg.x+dx,b0=s>0?2:5;TAG='body';BONE=0;
  ell(V(X,Lg.thighY,z),V(Lg.thighLen,Lg.thighH,Lg.thighW),Lg.thighBlend,Lg.thighTilt*dg);TAG='legs';BONE=b0;       // the thigh, blended into the side of the body
  const Hk=V(X+Lg.hockX,Lg.hockY,z*.95);cone(V(X-.7,Lg.thighY-.5,z),Hk,Lg.drum,Lg.drumLow,.5);      // the drumstick down to the hock
  ell(Hk,V(Lg.hock,Lg.hock,Lg.hock*.9),.25);BONE=b0+1;                                                     // the hock
  const A=V(X+Lg.footX,Lg.footY,z*.9);cone(Hk,A.clone().add(V(0,.13,0)),Lg.shank,Lg.shankLow,.25);  // the shank
  LEGR[s>0?0:1]={H:V(X-.7,Lg.thighY-.5,z),Hk:Hk.clone(),A:A.clone(),s};BONE=b0+2;ell(A,V(Lg.pad,Lg.pad*.75,Lg.pad*.88),.2);
  for(let i=0;i<Lg.toes;i++){const u=Lg.toes>1?i/(Lg.toes-1)*2-1:0,a=u*Lg.toeSpread*dg,d=V(Math.cos(a),0,Math.sin(a)*s).normalize(),L=u?Lg.sideToe:Lg.toeLen;
    const j1=A.clone().addScaledVector(d,L*.55).add(V(0,-Lg.toeDrop*.6)),j2=A.clone().addScaledVector(d,L).add(V(0,-Lg.toeDrop));
    cone(A,j1,Lg.toeThick,Lg.toeThick*.85,Lg.toeBlend);cone(j1,j2,Lg.toeThick*.85,Lg.toeThick*.67,Lg.toeBlend);FEET.push([j2,d])}
  if(Lg.hindToe>0){const h=A.clone().add(V(-Lg.hindToe,-.3,.12*s));cone(A,h,Lg.toeThick*.9,Lg.toeThick*.67,Lg.toeBlend);FEET.push([h,V(-1,0,.1*s).normalize()])}}}
// the eyes: each set INTO the head. find where the head's surface is, turn the eye to lie along it, and carve a socket there for it
TAG='head';BONE=1;const E=PH.eye;EYES=[];
for(const s of[1,-1]){const q=V(H.x+E.forward,H.y+E.up,0);let lo=0,hi=H.width*1.6;
  for(let i=0;i<30;i++){const m=(lo+hi)/2;q.z=m*s;if(sdf(q,headF)<0)lo=m;else hi=m}q.z=lo*s;
  const e=.01,n=V(sdf(q.clone().add(V(e,0,0)),headF)-sdf(q.clone().add(V(-e,0,0)),headF),sdf(q.clone().add(V(0,e,0)),headF)-sdf(q.clone().add(V(0,-e,0)),headF),sdf(q.clone().add(V(0,0,e)),headF)-sdf(q.clone().add(V(0,0,-e)),headF)).normalize();
  let X=V(1,0,0).addScaledVector(n,-n.x).normalize(),Y=new THREE.Vector3().crossVectors(n,X);
  const ct=Math.cos(E.tilt),st=Math.sin(E.tilt),X2=X.clone().multiplyScalar(ct).addScaledVector(Y,st),Y2=Y.clone().multiplyScalar(ct).addScaledVector(X,-st);
  const T=E.depth,c=q.clone().addScaledVector(n,-(T+E.sink)),basis=new THREE.Matrix4().makeBasis(X2,Y2,n);
  EYES.push({c,basis,n,X:X2,Y:Y2,T});
  const m=new THREE.Matrix3().setFromMatrix4(basis).transpose();
  if(E.rim>0)ell(c,V(E.length*(1+E.rimWidth),E.height*(1+E.rimWidth*1.6),T+.14*E.rim),.3,0,0,m);       // a raised rim of skin round the eye
  ell(c,V(E.length*1.04,E.height*1.08,Math.max(T*1.05,T+.14*E.rim+.06)),Math.max(.02,E.socket),0,0,m,true);   // the socket (clearing the rim, so the rim is a ring)
  // eyelids: skin coming down from above and up from below over the eye (0 = open)
  if(E.lidTop>0)ell(c.clone().addScaledVector(Y2,E.height*(2.05-1.05*E.lidTop)),V(E.length*1.12,E.height,T+E.lidThick),.15,0,0,m);
  if(E.lidBottom>0)ell(c.clone().addScaledVector(Y2,-E.height*(2.05-1.05*E.lidBottom)),V(E.length*1.12,E.height,T+E.lidThick),.15,0,0,m)}}
buildF();
// the field: a polynomial smooth union of all the shapes, evaluated only near each one
function sdf(p,f){if(f.t===9)return f.fn(p);if(f.t===0){let x=p.x-f.c.x,y=p.y-f.c.y,z=p.z-f.c.z;
    if(f.rz){const c=Math.cos(-f.rz),s=Math.sin(-f.rz),X=x*c-y*s;y=x*s+y*c;x=X}
    if(f.m){const e=f.m.elements,X=e[0]*x+e[3]*y+e[6]*z,Y=e[1]*x+e[4]*y+e[7]*z,Z=e[2]*x+e[5]*y+e[8]*z;x=X;y=Y;z=Z}
    if(f.ry){const c=Math.cos(-f.ry),s=Math.sin(-f.ry),X=x*c+z*s;z=-x*s+z*c;x=X}
    const k0=Math.hypot(x/f.r.x,y/f.r.y,z/f.r.z),k1=Math.hypot(x/(f.r.x*f.r.x),y/(f.r.y*f.r.y),z/(f.r.z*f.r.z));return k0*(k0-1)/k1}
  const ax=f.b.x-f.a.x,ay=f.b.y-f.a.y,az=f.b.z-f.a.z,px=p.x-f.a.x,py=p.y-f.a.y,pz=p.z-f.a.z,L2=ax*ax+ay*ay+az*az;
  const t=Math.max(0,Math.min(1,(px*ax+py*ay+pz*az)/L2)),dx=px-ax*t,dy=py-ay*t,dz=pz-az*t;return Math.hypot(dx,dy,dz)-(f.r1+(f.r2-f.r1)*t)}
function smin(a,b,k){const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25}
function surface(){const h=.15+.45*GEO,X0=-9.6,Y0=-.4,Z0=-4.6,nx=Math.ceil((16.4-X0)/h),ny=Math.ceil((17.6-Y0)/h),nz=Math.ceil((4.6-Z0)/h),nxy=nx*ny;
  const G=new Float32Array(nx*ny*nz).fill(9),id=(i,j,k)=>(k*ny+j)*nx+i;
  for(const f of F){const m=f.k+.4,fk=f.k,ifk=1/fk;
    let x0,y0,z0,x1,y1,z1;
    if(f.t===0){const b=f.b+m;x0=f.c.x-b;y0=f.c.y-b;z0=f.c.z-b;x1=f.c.x+b;y1=f.c.y+b;z1=f.c.z+b}
    else{const r=Math.max(f.r1,f.r2)+m;x0=Math.min(f.a.x,f.b.x)-r;y0=Math.min(f.a.y,f.b.y)-r;z0=Math.min(f.a.z,f.b.z)-r;x1=Math.max(f.a.x,f.b.x)+r;y1=Math.max(f.a.y,f.b.y)+r;z1=Math.max(f.a.z,f.b.z)+r}
    const i0=Math.max(0,Math.floor((x0-X0)/h)),i1=Math.min(nx-1,Math.ceil((x1-X0)/h)),j0=Math.max(0,Math.floor((y0-Y0)/h)),j1=Math.min(ny-1,Math.ceil((y1-Y0)/h)),k0=Math.max(0,Math.floor((z0-Z0)/h)),k1=Math.min(nz-1,Math.ceil((z1-Z0)/h));
    if(f.t===0){
      const cx=f.c.x,cy=f.c.y,cz=f.c.z,irx=1/f.r.x,iry=1/f.r.y,irz=1/f.r.z,irx2=irx*irx,iry2=iry*iry,irz2=irz*irz;
      const czr=f.rz?Math.cos(-f.rz):1,szr=f.rz?Math.sin(-f.rz):0,cyr=f.ry?Math.cos(-f.ry):1,syr=f.ry?Math.sin(-f.ry):0,me=f.m?f.m.elements:null;
      for(let k=k0;k<=k1;k++){const pz=Z0+k*h,ko=k*nxy;for(let j=j0;j<=j1;j++){const py=Y0+j*h,jo=ko+j*nx;for(let i=i0;i<=i1;i++){
        let x=X0+i*h-cx,y=py-cy,z=pz-cz;
        if(f.rz){const X=x*czr-y*szr;y=x*szr+y*czr;x=X}
        if(me){const X=me[0]*x+me[3]*y+me[6]*z,Y=me[1]*x+me[4]*y+me[7]*z,Z=me[2]*x+me[5]*y+me[8]*z;x=X;y=Y;z=Z}
        if(f.ry){const X=x*cyr+z*syr;z=-x*syr+z*cyr;x=X}
        const k0v=Math.sqrt(x*x*irx2+y*y*iry2+z*z*irz2),k1v=Math.sqrt((x*irx2)*(x*irx2)+(y*iry2)*(y*iry2)+(z*irz2)*(z*irz2))||1e-9,d=k0v*(k0v-1)/k1v;
        const n=jo+i,a=f.sub?-G[n]:G[n],hm=Math.max(fk-Math.abs(a-d),0)*ifk,res=Math.min(a,d)-hm*hm*fk*.25;G[n]=f.sub?-res:res}}}
    }else{
      const ax=f.a.x,ay=f.a.y,az=f.a.z,abx=f.b.x-ax,aby=f.b.y-ay,abz=f.b.z-az,iL2=1/(abx*abx+aby*aby+abz*abz||1),r1=f.r1,dr=f.r2-r1;
      for(let k=k0;k<=k1;k++){const pz=Z0+k*h,ko=k*nxy;for(let j=j0;j<=j1;j++){const py=Y0+j*h,jo=ko+j*nx;for(let i=i0;i<=i1;i++){
        const qx=X0+i*h-ax,qy=py-ay,qz=pz-az;let t=(qx*abx+qy*aby+qz*abz)*iL2;if(t<0)t=0;else if(t>1)t=1;
        const dx=qx-abx*t,dy=qy-aby*t,dz=qz-abz*t,d=Math.sqrt(dx*dx+dy*dy+dz*dz)-(r1+dr*t);
        const n=jo+i,a=f.sub?-G[n]:G[n],hm=Math.max(fk-Math.abs(a-d),0)*ifk,res=Math.min(a,d)-hm*hm*fk*.25;G[n]=f.sub?-res:res}}}
    }
  }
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
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return g}
// paint the one surface: each point takes the colour of the shapes nearest it, blended softly where they meet (zero per-vertex allocations)
function paint(g){const pa=g.attributes.position,n=pa.count,c=new Float32Array(n*3),pm=new Float32Array(n),SI=new Float32Array(n*4),SW=new Float32Array(n*4),bm=new Float32Array(NB),P=V(0,0,0),cs={},F2=F.filter(f=>!f.sub),ds=new Float32Array(F2.length);
  for(const t of['body','head','comb','wattle','legs'])cs[t]=new THREE.Color(COL[t]).convertSRGBToLinear();
  for(let i=0;i<n;i++){P.set(pa.getX(i),pa.getY(i),pa.getZ(i));let dm=1e9;
    for(let k=0;k<F2.length;k++){const d=sdf(P,F2[k]);ds[k]=d;if(d<dm)dm=d}
    let r=0,gg=0,b=0,w=0,fw=0;bm.fill(1e9);
    for(let k=0;k<F2.length;k++){const f=F2[k],dk=ds[k];if(dk<bm[f.bone])bm[f.bone]=dk;const e=dk-dm;if(e>1.5)continue;const q=Math.exp(-e*COL.softBlend),cc=cs[f.tag]||cs.body;r+=cc.r*q;gg+=cc.g*q;b+=cc.b*q;w+=q;if(f.tag==='body'||f.tag==='head')fw+=q}
    const iw=1/(w||1);c[i*3]=r*iw;c[i*3+1]=gg*iw;c[i*3+2]=b*iw;pm[i]=fw*iw;
    let i0=0,i1=0,i2=0,i3=0,w0=-1,w1=-1,w2=-1,w3=-1;
    for(let q=0;q<NB;q++){if(bm[q]>=1e8)continue;const wq=Math.exp(-(bm[q]-dm)*2.2);if(wq>w0){w3=w2;i3=i2;w2=w1;i2=i1;w1=w0;i1=i0;w0=wq;i0=q}else if(wq>w1){w3=w2;i3=i2;w2=w1;i2=i1;w1=wq;i1=q}else if(wq>w2){w3=w2;i3=i2;w2=wq;i2=q}else if(wq>w3){w3=wq;i3=q}}
    let tw=0;if(w0>0)tw+=w0;else w0=0;if(w1>0)tw+=w1;else w1=0;if(w2>0)tw+=w2;else w2=0;if(w3>0)tw+=w3;else w3=0;const itw=1/(tw||1),o4=i*4;
    SI[o4]=i0;SI[o4+1]=i1;SI[o4+2]=i2;SI[o4+3]=i3;SW[o4]=w0*itw;SW[o4+1]=w1*itw;SW[o4+2]=w2*itw;SW[o4+3]=w3*itw}
  g.setAttribute('color',new THREE.BufferAttribute(c,3));g.setAttribute('pmask',new THREE.BufferAttribute(pm,1));g.setAttribute('skI',new THREE.BufferAttribute(SI,4));g.setAttribute('skW',new THREE.BufferAttribute(SW,4));return g}
const bodyMesh=add(syncBody?paint(surface()):new THREE.BufferGeometry(),MAT.body);
let _bodyWorker=null,_bodySyncDone=!!syncBody;
function ensureBodySync(){if(_bodySyncDone)return;if(_bodyWorker){_bodyWorker.terminate();_bodyWorker=null}bodyMesh.geometry.dispose();bodyMesh.geometry=paint(surface());_bodySyncDone=true;WTOP.forEach(T=>{T.geo=null})}
function buildBodyAsync(){
  if(syncBody||typeof Worker!=='function'){ensureBodySync();return}
  try{
    if(_bodyWorker){_bodyWorker.terminate();_bodyWorker=null}
    const sF=F.map(f=>f.t===0?{t:0,c:[f.c.x,f.c.y,f.c.z],r:[f.r.x,f.r.y,f.r.z],k:f.k,rz:f.rz||0,ry:f.ry||0,m:f.m?Array.from(f.m.elements):null,sub:!!f.sub,tag:f.tag,bone:f.bone,b:f.b}:{t:1,a:[f.a.x,f.a.y,f.a.z],b:[f.b.x,f.b.y,f.b.z],r1:f.r1,r2:f.r2,k:f.k,tag:f.tag,bone:f.bone});
    const w=_bodyWorker=new Worker('src/workers/chimera-worker.js');
    w.onmessage=e=>{if(_bodyWorker!==w)return;w.terminate();_bodyWorker=null;const d=e.data,g=new THREE.BufferGeometry();
      g.setAttribute('position',new THREE.BufferAttribute(d.pos,3));g.setAttribute('normal',new THREE.BufferAttribute(d.nrm,3));g.setIndex(new THREE.BufferAttribute(d.idx,1));
      g.setAttribute('color',new THREE.BufferAttribute(d.color,3));g.setAttribute('pmask',new THREE.BufferAttribute(d.pmask,1));g.setAttribute('skI',new THREE.BufferAttribute(d.skI,4));g.setAttribute('skW',new THREE.BufferAttribute(d.skW,4));
      g.computeBoundingSphere();bodyMesh.geometry.dispose();bodyMesh.geometry=g;_bodySyncDone=true;WTOP.forEach(T=>{T.geo=null})};
    w.onerror=()=>{if(_bodyWorker===w){w.terminate();_bodyWorker=null;ensureBodySync()}};
    w.postMessage({F:sF,COL,NB,GEO});
  }catch(e){ensureBodySync()}
}
if(!syncBody)buildBodyAsync();
// v74: the lowest points of each wattle lobe (its real skin, not a guess at its length), relative to the lobe's top, so the floor test uses the lobe's true bottom
function wattlePts(T,i){const g=bodyMesh.geometry;if(!g.attributes.position||!g.attributes.skI)return [];if(T.geo===g)return T.pts;const P=g.attributes.position,I=g.attributes.skI,W=g.attributes.skW,c=[];
 for(let n=0;n<P.count;n++)for(let j=0;j<4;j++)if(I.array[n*4+j]===8+i&&W.array[n*4+j]>.5){c.push(V(P.getX(n),P.getY(n),P.getZ(n)).sub(T.p));break}
 c.sort((a,b)=>a.y-b.y);T.geo=g;return T.pts=c.slice(0,40).filter((_,k)=>k%2==0).concat(c.filter((_,k)=>k%25==0))}
// the claws: short dark hooks at the tips of the toes
const clawG=new THREE.Group(),clawR=new THREE.Group();ck.add(clawG,clawR);
function buildClaws(){[clawG,clawR].forEach(G=>G.children.slice().forEach(m=>{G.remove(m);m.geometry.dispose()}));const Lg=PH.leg;if(Lg.claw<=0)return;
  for(const [p,d] of FEET)add(loft([p.clone().addScaledVector(d,-.1),p.clone().addScaledVector(d,Lg.claw*.56).add(V(0,-Lg.clawDrop*.27)),p.clone().addScaledVector(d,Lg.claw).add(V(0,-Lg.clawDrop))],[Lg.clawThick,Lg.clawThick*.6,.01],{n:10,m:8,hint:V(0,1,0)}),MAT.claws,p.z>0?clawG:clawR)}
buildClaws();
// the shell: a large coil sitting on the back, its centre low and towards the tail, the whorl growing over the top and down the front
// to its mouth at the bottom front, opening downward: the body comes up into it
// the shell (part 8): a log spiral coil. built in its own group so it can lean and turn about its centre
const shellG=new THREE.Group();ck.add(shellG);let _shellSC=[],_shellW=1;
function updateShellSC(){const Sh=PH.shell,b=Sh.growth,R1=Sh.size,aE=Sh.mouth*Math.PI/180,T=Sh.turns*2*Math.PI;_shellW=Sh.width||1;_shellSC=[];
  for(let i=0;i<=90;i++){const u=i/90,a=aE+T*(1-u),Rr=R1*Math.exp(-b*(a-aE));_shellSC.push([Sh.x+Rr*Math.cos(a)*Sh.flatten,Sh.y+Rr*Math.sin(a),Rr*Sh.tube*1.08])}}
function buildShell(){shellG.children.slice().forEach(m=>{shellG.remove(m);m.geometry.dispose()});updateShellSC();const Sh=PH.shell,b=Sh.growth,R1=Sh.size,aEnd=Sh.mouth*Math.PI/180,T=Sh.turns*2*Math.PI,pts=[],rad=[],N=220;
  for(let i=0;i<=N;i++){const u=i/N,a=aEnd+T*(1-u),R=R1*Math.exp(-b*(a-aEnd));
    pts.push(V(R*Math.cos(a)*Sh.flatten,R*Math.sin(a),Sh.helix*(R1-R)*.5));
    const lip=1+Sh.lip*Math.pow(Math.max(0,(u-.94)/.06),2),rid=1+Sh.ridgeDepth*(Sh.ridges>0?Math.sin(u*Sh.ridges*2*Math.PI):0);rad.push(R*Sh.tube*lip*rid)}
  add(loft(pts,rad,{n:220,m:22,open1:true,sz:t=>Sh.width}),MAT.shell,shellG);
  shellG.position.set(Sh.x,Sh.y,0);shellG.rotation.set(Sh.lean*Math.PI/180,Sh.turn*Math.PI/180,0)}
buildShell();
// the head's parts that stay crisp: the hooked beak, the eyes
// the beak (part 3): an upper beak that runs forward from the face's tip and curls down into a hook, and a shorter lower beak
const head=new THREE.Group();ck.add(head);
function beakLine(S,len,pitch,hook,hs,arch,N=24){const pts=[S.clone()];let q=S.clone();for(let i=1;i<=N;i++){const t=i/N,u=Math.max(0,Math.min(1,(t-hs)/Math.max(.01,1-hs))),a=(pitch-hook*u*u*(3-2*u))*Math.PI/180;
  q=q.clone().add(V(Math.cos(a)*len/N,Math.sin(a)*len/N,0));pts.push(q.clone().add(V(0,arch*Math.sin(Math.PI*t),0)))}return pts.map((p,i)=>i?p:p)}
// the nostrils (v45, Ady 3 Nov: "some nostrils on the top beak"): one each side near the base of the upper beak, a hole sunk into a raised rim
var NOSE={along:.27,height:.48,size:.17,slit:.63,angle:4,depth:.1,aim:15,colour:'#ffffff'};/* the nostrils: LOCKED, Ady's values (3 Nov 2026) */const NOSEPTS=[];   // NOSEPTS: each nostril's opening, outward direction, tunnel and end, in the head's frame (for the fire, later)
for(const k of ["body","claws","beak","tail"])withFloor(MAT[k]);
const noseM=withFloor(mkM());   // v48: made exactly like the beak's own material (it was a plain material, and looked white)
let JAW=null,BEAKTIP=null;   // the lower beak's hinge (v40): a group at the corner of the beak, turned to open it
// a beak as a shell: along the curve, a crescent section: the outer curve from -wrap to +wrap round the section (0 = the beak's back, `face` = which way that is),
// then the inner curve back, its radius (1 - shell) of the outer, closing to solid by `solidTip` of the way along; both ends capped
function shellLoft(pts,rad,o){const curve=new THREE.CatmullRomCurve3(pts,false,'centripetal'),N=Math.max(3,Math.round((o.n||60)*(1-.88*GEO))),M=Math.max(4,Math.round((o.m||22)*(1-.85*GEO))),hint=V(0,0,1);
  const sy=o.sy||1,sz=o.sz||1,A=o.wrap*Math.PI/180,face=o.face||0,pos=[],idx=[],ring=2*M;
  for(let i=0;i<=N;i++){const t=i/N,p=curve.getPoint(t),T=curve.getTangent(t).normalize(),Bv=hint.clone().sub(T.clone().multiplyScalar(T.dot(hint))).normalize(),Nn=new THREE.Vector3().crossVectors(Bv,T);
    const r=Math.max(.012,cat1(rad,t)),k=Math.min(.999,1-o.shell)*(1-Math.min(1,t/Math.max(.05,o.solidTip)));   // inner radius share
    for(let j=0;j<M;j++){const a=face-A+2*A*j/(M-1);pos.push(...p.clone().addScaledVector(Nn,Math.cos(a)*r*sy).addScaledVector(Bv,Math.sin(a)*r*sz).toArray())}
    for(let j=0;j<M;j++){const a=face+A-2*A*j/(M-1),ri=r*k;pos.push(...p.clone().addScaledVector(Nn,Math.cos(a)*ri*sy+Math.cos(face)*r*(1-k)*sy*.15).addScaledVector(Bv,Math.sin(a)*ri*sz).toArray())}}
  for(let i=0;i<N;i++)for(let j=0;j<ring;j++){const a=i*ring+j,b=i*ring+(j+1)%ring,c=a+ring,d=b+ring;idx.push(a,c,b,b,c,d)}
  // the ends: only the crescent wall itself (outer point j joined to the inner point across from it), so the hollow stays open at the face
  const cap=(i,flip)=>{for(let j=0;j<M-1;j++){const o0=i*ring+j,o1=o0+1,n0=i*ring+M+(M-1-j),n1=i*ring+M+(M-2-j);flip?idx.push(o0,n0,o1,o1,n0,n1):idx.push(o0,o1,n0,o1,n1,n0)}};cap(0,true);cap(N,false);
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return g}
function buildBeak(){head.traverse(o=>{if(o.geometry)o.geometry.dispose()});head.clear();const B=PH.beak,S=FACE_TIP.clone().add(V(B.x,B.y,0));
  const up=beakLine(S,B.length,B.pitch,B.hook,B.hookStart,B.arch),rad=[];for(let i=0;i<=8;i++){const t=i/8;rad.push(Math.max(.015,B.base*Math.pow(1-t,B.taper)))}
  add(MOUTH.wrap<179?shellLoft(up,rad,{n:60,m:24,sy:B.depth,sz:B.width,wrap:MOUTH.wrap,shell:MOUTH.shell,solidTip:MOUTH.solidTip,face:0}):loft(up,rad,{n:60,m:22,sy:t=>B.depth,sz:t=>B.width}),MAT.beak,head);
  // the nostrils: a point on the upper beak's surface (as loft builds it: up the curve by `along`, round its section by `height`), its own small frame there;
  // the skin is cut away there, and a tunnel (open at the top, closed at its far end) goes in along the frame's inward direction, tipped back towards the head by `aim`
  NOSEPTS.length=0;noseU.uNoOn.value=0;
  {const N=NOSE,cv=new THREE.CatmullRomCurve3(up,false,'centripetal'),t=Math.max(.02,Math.min(.9,N.along)),p=cv.getPoint(t),T=cv.getTangent(t).normalize(),hint=V(0,0,1),
    Bv=hint.clone().sub(T.clone().multiplyScalar(T.dot(hint))).normalize(),Nn=new THREE.Vector3().crossVectors(Bv,T),r=Math.max(.015,cat1(rad,t)),h=N.height*Math.PI/2;
   if(N.size>.01){noseU.uNoOn.value=1;[1,-1].forEach((sd,k)=>{const q=p.clone().addScaledVector(Nn,Math.sin(h)*r*B.depth).addScaledVector(Bv,sd*Math.cos(h)*r*B.width),
     nrm=Nn.clone().multiplyScalar(Math.sin(h)/B.depth).addScaledVector(Bv,sd*Math.cos(h)/B.width).normalize(),ax=T.clone().addScaledVector(nrm,-T.dot(nrm)).normalize();
     ax.applyAxisAngle(nrm,sd*N.angle*Math.PI/180);const ay=new THREE.Vector3().crossVectors(nrm,ax);
     const L=N.size,H=N.size*N.slit,D=Math.max(.05,N.depth);
     // the cut: within the opening's ellipse, from a little outside the skin to a little inside it
     const Mo=new THREE.Matrix4().makeBasis(ax.clone().multiplyScalar(L),ay.clone().multiplyScalar(H),nrm.clone().multiplyScalar(r*.45)).setPosition(q);noseU.uNoM.value[k].copy(Mo).invert();
     // the tunnel: from just outside the skin inward (and back by `aim`), its far end closed
     const inw=nrm.clone().negate().addScaledVector(T,-Math.tan(N.aim*Math.PI/180)).normalize(),top=q.clone().addScaledVector(nrm,.04),bot=top.clone().addScaledVector(inw,D+.04);
     const yx=ax.clone().addScaledVector(inw,-ax.dot(inw)).normalize(),zz=new THREE.Vector3().crossVectors(yx,inw);
     const Mt=new THREE.Matrix4().makeBasis(yx.clone().multiplyScalar(L),inw.clone().multiplyScalar(-(D+.04)),zz.clone().multiplyScalar(H)).setPosition(top.clone().add(bot).multiplyScalar(.5));
     const tg=new THREE.CylinderGeometry(1,1,1,28,1,true);tg.applyMatrix4(Mt);add(tg,noseM,head);
     const cg=new THREE.CircleGeometry(1,28);cg.rotateX(Math.PI/2);cg.applyMatrix4(new THREE.Matrix4().makeBasis(yx.clone().multiplyScalar(L),inw.clone(),zz.clone().multiplyScalar(H)).setPosition(bot));add(cg,noseM,head);
     NOSEPTS.push({p:q.clone(),out:nrm.clone(),inw:inw.clone(),end:bot.clone()})})}}
  BEAKTIP=up[up.length-1].clone();
  const L0=S.clone().add(V(.1,-B.gap,0)),lo=beakLine(L0,B.lower,B.lowerDrop-B.open,B.lowerHook,.2,0,12),lr=[];for(let i=0;i<=6;i++){const t=i/6;lr.push(Math.max(.015,B.lowerBase*Math.pow(1-t,B.taper)))}
  JAW=new THREE.Group();JAW.position.copy(L0);const jo=new THREE.Group();jo.position.copy(L0).negate();JAW.add(jo);head.add(JAW);
  if(B.lower>.05)add(MOUTH.lowerWrap<179?shellLoft(lo,lr,{n:30,m:20,sy:1,sz:B.lowerWidth,wrap:MOUTH.lowerWrap,shell:MOUTH.lowerShell,solidTip:MOUTH.solidTip,face:Math.PI}):loft(lo,lr,{n:30,m:18,sz:t=>B.lowerWidth}),MAT.beak,jo);JAW.rotation.z=-(typeof BKS!=='undefined'?BKS.a:0)*Math.PI/180}
buildBeak();
const pupilM=new THREE.MeshPhysicalMaterial({color:0xf2f2f2,roughness:.05,clearcoat:1,envMapIntensity:1.2});
// the iris: a layer on the eyeball itself (the same ellipsoid, a hair larger), drawn only within its round, so it follows the eye's curve and stays inside its outline and the socket
const irisU={uC:{value:new THREE.Vector2()},uR:{value:new THREE.Vector2(1,1)}};
pupilM.onBeforeCompile=sh=>{Object.assign(sh.uniforms,irisU);sh.vertexShader=sh.vertexShader.replace('void main() {','varying vec3 vLoc;\nvoid main() {vLoc=position;');
  sh.fragmentShader=sh.fragmentShader.replace('void main() {','varying vec3 vLoc;uniform vec2 uC,uR;\nvoid main() {if(vLoc.z<0.0)discard;vec2 q=(vLoc.xy-uC)/uR;if(dot(q,q)>1.0)discard;')};
pupilM.polygonOffset=true;pupilM.polygonOffsetFactor=-2;pupilM.polygonOffsetUnits=-2;
const eyeMs=[1,-1].map(()=>{const e=add(new THREE.SphereGeometry(1,24,16),eyeM);const c=add(new THREE.SphereGeometry(1,10,8),coreM);const pu=add(new THREE.SphereGeometry(1,28,18),pupilM);return [e,c,pu]});
// the eyelids (v41, Ady 3 Nov: the eyes "close and open, get angry etc"): over each eyeball a thin shell of the head's skin, a hair larger, drawn only above the
// upper lid's edge and below the lower one's (in the eye's own round: x forward, y up, -1..1). Edge: y = h + tilt·x − curve·x² (upper), y = h + tilt·x + curve·x² (lower)
const lidU=[0,1].map(()=>({uU:{value:new THREE.Vector3(1.1,0,0)},uL:{value:new THREE.Vector3(-1.1,0,0)},uLash:{value:new THREE.Color(0)},uLW:{value:.08},uS:{value:1}}));
const lidMs=lidU.map(U=>{const m=mkM(),prev=m.onBeforeCompile;m.onBeforeCompile=(sh,r)=>{prev(sh,r);Object.assign(sh.uniforms,U);
  sh.vertexShader=sh.vertexShader.replace('void main() {','varying vec3 vLid;\nvoid main() {vLid=position;');
  sh.fragmentShader=sh.fragmentShader.replace('void main() {','varying vec3 vLid;uniform vec3 uU,uL,uLash;uniform float uLW,uS;\nvoid main() {vec3 lp=vec3(vLid.x,vLid.y*uS,vLid.z);if(lp.z<-.15)discard;float eu=uU.x+uU.y*lp.x-uU.z*lp.x*lp.x,el=uL.x+uL.y*lp.x+uL.z*lp.x*lp.x;bool lu=lp.y>eu,ll=lp.y<el;if(!lu&&!ll)discard;float dE=(lu&&ll)?1.0:(lu?lp.y-eu:el-lp.y);')
   .replace('#include <color_fragment>','#include <color_fragment>\nif(uLW>.001)diffuseColor.rgb=mix(uLash,diffuseColor.rgb,smoothstep(0.0,uLW,dE));')};m.side=THREE.FrontSide;return m});
const lidMeshes=lidMs.map(m=>add(new THREE.SphereGeometry(1,28,18),m));
function placeEyes(){const P=PH.eye;EYES.forEach((E,k)=>{const [e,c,pu]=eyeMs[k];e.position.copy(E.c);e.quaternion.setFromRotationMatrix(E.basis);e.scale.set(P.length,P.height,E.T);
  // a point on the eye's own surface, (a, b) across and up it
  const on=(a,b,lift)=>{const z=E.T*Math.sqrt(Math.max(0,1-(a/P.length)**2-(b/P.height)**2));return E.c.clone().addScaledVector(E.X,a).addScaledVector(E.Y,b).addScaledVector(E.n,z+lift)};
  // the pupil lies on the eye (forward/back with pupilX: towards the beak is +, on both sides)
  const px=P.pupilX*P.length,py=P.pupilY*P.height;pu.position.copy(E.c);pu.quaternion.copy(e.quaternion);pu.scale.copy(e.scale).multiplyScalar(1.004);pu.visible=P.pupil>.01;
  irisU.uC.value.set(px/P.length,py/P.height);irisU.uR.value.set(P.pupil/P.length,P.pupil*P.pupilShape/P.height);
  c.position.copy(on(px+P.pupil*.35,py+P.pupil*P.pupilShape*.4,.03));c.scale.setScalar(P.glint);c.visible=P.glint>.005;
  const ld=lidMeshes[k];lidU[k].uS.value=E.Y.y<0?-1:1;   // v42: the left eye's own frame is upside down (its 'up' = n × forward points down), so its lids opened from the bottom
  ld.position.copy(E.c);ld.quaternion.copy(e.quaternion);ld.scale.set(P.length*1.07,P.height*1.1,E.T*1.12)})}
placeEyes();
// the wings: the same both sides, thick smooth arms rising from the top front of the shell (their roots run down inside it to the
// back), sweeping back to a point, a row of spikes along their underside
// the wings (part 9, v2: Ady "more like wings"): a bird's wing. a leading edge of bone (upper arm, forearm, hand) held in a wing plane,
// a smooth covert surface behind it, and long feathers: secondaries along the forearm, primaries fanning from the hand. mirrored both sides
const wingG=new THREE.Group();ck.add(wingG);
// each wing hangs from its own shoulder hinge (wPiv), so it can move while walking and, later, fly
const wPiv=[1,-1].map(s=>{const p=new THREE.Group(),i=new THREE.Group();p.add(i);wingG.add(p);return {p,i,s}});
const WGS=[{a:0,v:0,sw:0,swv:0,f:0,fv:0},{a:0,v:0,sw:0,swv:0,f:0,fv:0}];
// opening and closing the wings (v34, Ady 2 Nov): 0 = open as built, 1 = closed
const FOLD={shoulder:0,tuck:.7,rest:1,elbow:180,wrist:-180,feathers:2.5,speed:1,flapOpen:1,stepOpen:.41,stretchEvery:8,stretchHold:5,uneven:.15,hold:-1};   // opening and closing: LOCKED, Ady's values (3 Nov 2026)
const WJ=[];   // the wings' joints (v34, Ady: the wings open and close): per wing {s, NM (the axis, normal to the wing), j1 elbow, j2 wrist, F feathers [{j, cl}]}
function buildWings(){wPiv.forEach(w=>{w.i.traverse(o=>{if(o.geometry)o.geometry.dispose()});w.i.clear()});WJ.length=0;const G=PH.wing,dg=Math.PI/180;
 wPiv.forEach(w=>{w.p.position.set(G.x,G.y,G.z*w.s);w.i.position.set(-G.x,-G.y,-G.z*w.s)});
 for(const s of[1,-1]){const wgr0=wPiv[s>0?0:1].i,R0=V(G.x,G.y,G.z*s),ra=G.raise*dg,bk=G.back*dg;
  const SD=V(-Math.sin(bk)*Math.cos(ra),Math.sin(ra),s*Math.cos(bk)*Math.cos(ra)).normalize();          // along the span
  let CD=V(-1,0,0).addScaledVector(SD,SD.x).normalize();CD.applyAxisAngle(SD,s*G.pitch*dg);           // across it, towards the back
  const NM=new THREE.Vector3().crossVectors(SD,CD).multiplyScalar(s);                                  // its upper face
  const Lt=G.upper+G.fore+G.hand,toW=(a,b,z=0)=>R0.clone().addScaledVector(SD,a).addScaledVector(CD,b).addScaledVector(NM,z-G.camber*(a/Lt)**2*Lt*.15);
  // the bones in the wing plane: (a along the span, b back); the forearm bends back by elbow, the hand by wrist
  const t1=G.elbow*dg,t2=t1+G.wrist*dg,E=[G.upper,0],Wr=[E[0]+G.fore*Math.cos(t1),E[1]+G.fore*Math.sin(t1)],Tp=[Wr[0]+G.hand*Math.cos(t2),Wr[1]+G.hand*Math.sin(t2)];
  // the joints: the forearm turns at the elbow, the hand at the wrist (inside the forearm), both in the wing's own plane; each feather on its own root
  const jt=(par,piv)=>{const j=new THREE.Group(),o=new THREE.Group();j.position.copy(piv);o.position.copy(piv).negate();j.add(o);par.add(j);return [j,o]};
  const [j0,wgr]=jt(wgr0,R0);   // v38: the whole wing also turns at the shoulder, in its own plane, so closing swings it back along the shell
  const PE=toW(...E),PW=toW(...Wr),[j1,o1]=jt(wgr,PE),[j2,o2]=jt(o1,PW),FF=[],mid=(A,B)=>[(A[0]+B[0])/2,(A[1]+B[1])/2];
  add(loft([toW(0,0),toW(...mid([0,0],E)),PE],[G.bone,G.bone*.92,G.bone*.85],{n:24,m:18,hint:NM}),MAT.wings,wgr);
  add(loft([PE,toW(...mid(E,Wr)),PW],[G.bone*.85,G.bone*.72,G.bone*.6],{n:24,m:18,hint:NM}),MAT.wings,o1);
  add(loft([PW,toW(...mid(Wr,Tp)),toW(...Tp)],[G.bone*.6,G.bone*.32,.05],{n:24,m:18,hint:NM}),MAT.wings,o2);
  const ball=(P,r,par)=>{const g=new THREE.SphereGeometry(r,18,12);g.translate(P.x,P.y,P.z);add(g,MAT.wings,par)};ball(PE,G.bone*.86,wgr);ball(PW,G.bone*.62,o1);
  const lerp2=(A,B,t)=>[A[0]+(B[0]-A[0])*t,A[1]+(B[1]-A[1])*t];
  // the coverts: a smooth surface from the leading edge back by `covert`, thinning towards the tip; in three pieces, one on each bone, overlapping a little at the joints
  const cov=(u0,u1,par)=>{const front=[],backL=[];for(let i=0;i<=10;i++){const t=u0+(u1-u0)*i/10,p=t<.33?lerp2([0,0],E,t/.33):t<.66?lerp2(E,Wr,(t-.33)/.33):lerp2(Wr,Tp,(t-.66)/.34);front.push(p);backL.push([p[0],p[1]+G.covert*(1-.75*t)])}
   const ol=front.concat(backL.reverse()),g=blade(ol.map(([a,b])=>[a,-b]),.3),pa=g.attributes.position;
   for(let i=0;i<pa.count;i++){const q=toW(pa.getX(i),-pa.getY(i),pa.getZ(i));pa.setXYZ(i,q.x,q.y,q.z)}g.computeVertexNormals();add(g,MAT.wings,par)};
  cov(0,.345,wgr);cov(.315,.675,o1);cov(.645,1,o2);
  // merged wing feathers per segment (wgr, o1, o2): 52 draw calls -> 6 draw calls, folded in vertex shader via aFRoot/aFMeta
  const segF=new Map([[wgr,[]],[o1,[]],[o2,[]]]),wiTag=s>0?1:2;
  const fth=(a,b,phi,L,k,par,cl)=>{const d=SD.clone().multiplyScalar(Math.cos(phi)).addScaledVector(CD,Math.sin(phi)),w=SD.clone().multiplyScalar(-Math.sin(phi)).addScaledVector(CD,Math.cos(phi)),rt=toW(a,b,-.12-G.overlap*k);
    const fg=placeBlade(blade(feather(L,G.featherW),.14),rt,d,w,G.bow*s);segF.get(par).push({g:fg,rt,cl:s*cl})};
  const sd2=(p,A,B)=>{const dx=B[0]-A[0],dy=B[1]-A[1],u=Math.max(0,Math.min(1,((p[0]-A[0])*dx+(p[1]-A[1])*dy)/(dx*dx+dy*dy||1)));return Math.hypot(p[0]-A[0]-u*dx,p[1]-A[1]-u*dy)};
  for(let k=0;k<G.secondaries;k++){const t=(k+.5)/G.secondaries,p=lerp2([G.upper*.35,0],Wr,t);fth(p[0],p[1]+G.covert*.4,(90-12*t)*dg,G.secLen*(.85+.15*t),k,sd2(p,[0,0],E)<sd2(p,E,Wr)?wgr:o1,12*t*dg)}
  for(let k=0;k<G.primaries;k++){const t=G.primaries>1?k/(G.primaries-1):1,p=lerp2(Wr,Tp,.15+.85*t);fth(p[0],p[1]+G.covert*.2,(90-G.fan*t)*dg+t2*t*.5,G.primLen*(.85+.3*t),G.secondaries+k,o2,G.fan*t*dg)}
  segF.forEach((list,par)=>{if(!list.length)return;let nv=0;list.forEach(o=>{nv+=o.g.index?o.g.index.count:o.g.attributes.position.count});
    const pos=new Float32Array(nv*3),nrm=new Float32Array(nv*3),fr=new Float32Array(nv*3),fm=new Float32Array(nv*2);let c=0;
    list.forEach(o=>{const P=o.g.attributes.position,N=o.g.attributes.normal,ix=o.g.index,cnt=ix?ix.count:P.count;
      for(let i=0;i<cnt;i++){const v=ix?ix.getX(i):i;pos[c*3]=P.getX(v);pos[c*3+1]=P.getY(v);pos[c*3+2]=P.getZ(v);
        if(N){nrm[c*3]=N.getX(v);nrm[c*3+1]=N.getY(v);nrm[c*3+2]=N.getZ(v)}
        fr[c*3]=o.rt.x;fr[c*3+1]=o.rt.y;fr[c*3+2]=o.rt.z;fm[c*2]=o.cl;fm[c*2+1]=wiTag;c++}o.g.dispose()});
    const mg=new THREE.BufferGeometry();mg.setAttribute('position',new THREE.BufferAttribute(pos,3));mg.setAttribute('normal',new THREE.BufferAttribute(nrm,3));
    mg.setAttribute('aFRoot',new THREE.BufferAttribute(fr,3));mg.setAttribute('aFMeta',new THREE.BufferAttribute(fm,2));mg.computeBoundingSphere();
    const mm=add(mg,MAT.wings,par);mm.userData.isMergedFeathers=true;mm.userData.wi=s>0?0:1});
  WJ.push({s,NM,SD,CD:CD.clone(),R0,Lt,cam:G.camber,j0,j1,j2,F:FF})}
 WJ.forEach((J,k)=>setFold(k,WGS[k].f));if(typeof hugU!=='undefined'&&WJ.length===2){WJ.forEach((J,k)=>{hugU.uWR0.value[k].copy(J.R0);hugU.uWSD.value[k].copy(J.SD);hugU.uWNM.value[k].copy(J.NM)});hugU.uWLt.value=WJ[0].Lt;hugU.uWCam.value=WJ[0].cam}flyDirty=true}
// fold one wing: f 0 = open (as built), 1 = closed; the forearm turns back at the elbow, the hand at the wrist, the feathers turn in at their roots
// the wing connectors (v47, Ady 3 Nov: "where the wing connects to the shell, add a kind of connector so the wings connection doesn't go in and out of the shell"):
// a rounded mound fixed on the shell at each wing's shoulder, covering the root, so the wing turns inside it instead of slipping in and out of the shell
var CONN={size:1.85,height:.72,out:.49,forward:-.3,up:.48,look:0};/* the wing connectors: LOCKED, Ady's values (3 Nov 2026) */const connG=new THREE.Group();wingG.add(connG);
function buildConn(){if(typeof wSurfC!=="undefined")for(const k in wSurfC)delete wSurfC[k];connG.traverse(o=>{if(o.geometry)o.geometry.dispose()});connG.clear();const G=PH.wing,X=CONN;if(X.size<.05)return;
 const mat=[MAT.shell,MAT.wings,MAT.beak][X.look|0]||MAT.shell;
 for(const s of[1,-1]){const m=add(new THREE.SphereGeometry(1,20,14),mat,connG);m.position.set(G.x+X.forward,G.y+X.up,G.z*s+X.out*s);m.scale.set(X.size,X.size*X.height,X.size)}}
function setFold(k,f){const J=WJ[k];if(!J)return;const dg=Math.PI/180,X=FOLD;J.j0.quaternion.setFromAxisAngle(J.NM,J.s*f*(X.shoulder||0)*dg);J.j1.quaternion.setFromAxisAngle(J.NM,J.s*f*X.elbow*dg);J.j2.quaternion.setFromAxisAngle(J.NM,J.s*f*X.wrist*dg);
 hugU.uWFC.value[k]=f*X.feathers;hugU.uWFSc.value[k]=1-f*(X.tuck||0)}
buildWings();buildConn();
// the tail: a fan of long spiky feathers growing from the tail's root, every one curling downward
// the tail (part 11): a fan of long spiky feathers growing from the tail's root, each curling downward
const tailG=new THREE.Group();ck.add(tailG);
// more feathers in between (v56, Ady 3 Nov: "add alot more feathers in between the feathers on the butt"): between each two neighbouring feathers of the outer rows, `between` more,
// a little shorter (length), set between them side to side (spread), further out on the rump (out), and curling a little more or less (curl)
var TAILB={between:2,length:.85,spread:.6,out:.35,curl:0};
// the tail moving (v58, Ady: "bring out a dev panel to work on its movement"): the whole tail lifts, wags and bounces on the body; each feather on its own root,
// jiggling a little after the others (a wave across the fan), and the fan opens out when it stumbles
var TAILM={lift:0,wag:0,wagRate:.1,bounce:2,follow:1,jiggle:0,jiggleRate:5,wave:3,fanOut:12,fanHold:.8};/* the tail moving: LOCKED, Ady's values (3 Nov 2026) */const TFS=[];let tFan=0,tFanCur=0,tWag={a:0,v:0},tLift={a:0,v:0};
// how far a point is inside the shell (> 0 inside), using precomputed _shellSC (~40x faster than recomputing exp/cos/sin per query)
function shellIn(p,pad=0){const SC=_shellSC,invW=1/_shellW;let best=-9;
  for(let i=0;i<SC.length;i++){const s=SC[i],dx=p.x-s[0],dy=p.y-s[1],dz=p.z*invW,v=s[2]+pad-Math.sqrt(dx*dx+dy*dy+dz*dz);if(v>best)best=v}return best}
let TAILFIX=0,TAILDROP=0;const TAILCLEAR=3;   /* degrees of the tail's own swing it is kept clear for */   // how many feathers were moved down so that none comes out of the shell (v59)
function buildTail(){tailG.traverse(o=>{if(o.geometry)o.geometry.dispose()});tailG.clear();TFS.length=0;const T=PH.tail,dg=Math.PI/180,n=Math.max(1,T.feathers);
 // the outer two rows (alternating sides), and (mid) two more rows in the middle, set between them and a little further out on the rump, filling it
 const F2=[];for(let i=0;i<n;i++){const u=n>1?i/(n-1):.5;F2.push([u,(i%2?1:-1)*(.2+T.spreadZ*Math.sin(Math.PI*u)),0,1,0])}
 if(T.mid>0)for(let i=0;i<n;i++){const u=Math.min(1,(n>1?(i+T.midShift)/(n-1):.5));if(u>1)continue;F2.push([u,(i%2?-1:1)*T.midZ,T.midOut,T.midLen,T.midCurl])}
 if(TAILB.between>0&&n>1)for(let i=0;i<n-1;i++)for(let m=1;m<=TAILB.between;m++){const u=(i+m/(TAILB.between+1))/(n-1),sd=((i*TAILB.between+m)%2?1:-1);F2.push([u,sd*(.2+T.spreadZ*Math.sin(Math.PI*u))*TAILB.spread,TAILB.out,TAILB.length,TAILB.curl])}
 TAILFIX=0;TAILDROP=0;const tfld=p=>{let d=9;for(const f of F)d=f.sub?-smin(-d,sdf(p,f),f.k):smin(d,sdf(p,f),f.k);return d};
 const TRt=V(T.x,T.y,0),sw=[[0,0],[1,0],[-1,0],[0,1],[0,-1]].map(([z,x])=>new THREE.Matrix4().makeTranslation(TRt.x,TRt.y,0).multiply(new THREE.Matrix4().makeRotationZ(z*TAILCLEAR*dg)).multiply(new THREE.Matrix4().makeRotationX(x*TAILCLEAR*dg)).multiply(new THREE.Matrix4().makeTranslation(-TRt.x,-TRt.y,0)));
 const Ccand=[];for(let lo=0;lo<=.8001;lo+=.1)for(let si=0;si<=2.4001;si+=.1)for(const an of [0,6,12,18,24])Ccand.push([si+2*lo+an/6,si,lo,an]);Ccand.sort((a,b)=>a[0]-b[0]);
 const r=[1,.93,.84,.67,.44,.22,.02].map(v=>v*T.thick),tHint=V(0,Math.sin(T.twist*dg),Math.cos(T.twist*dg)),tq=V(0,0,0),built=[];
 for(const [u,zz,out,lm,cx] of F2){const root0=V(T.x-T.arcBack*Math.sin(Math.PI*u)-out,T.y-T.arcDrop*u,zz),a00=(T.startAngle+T.fanAngle*u)*dg,curl=(T.curl-T.curlLess*u+cx)*dg,L=(T.length+T.longer*Math.sin(Math.PI*Math.min(1,u*1.3)))*lm;
  let rl=T.root;const path=(rt,an)=>{const pts=[rt.clone().add(V(rl,0,0))];let q=rt.clone();pts.push(q);const z=rt.z;for(let k=1;k<=12;k++){const t=k/12,a=an+curl*t*t;q=q.clone().add(V(Math.cos(a)*L/12,Math.sin(a)*L/12,z*.06));pts.push(q)}return pts};
  const pad=T.thick*1.05+.15,hits=ps=>sw.some(Mx=>ps.slice(1).some((q,k)=>shellIn(tq.copy(q).applyMatrix4(Mx),pad*(1-.9*k/ps.length))>0));
  let root=root0.clone(),a0=a00,pts=path(root,a0);
  if(hits(pts)){const sd=zz>=0?1:-1;
   let ok=false;for(const [c,si,lo,an] of Ccand){root=root0.clone().add(V(0,-lo,sd*si));for(let g=0;g<40&&tfld(root)>-.3*T.thick;g++)root.x+=.06;a0=a00+an*dg;rl=T.root;pts=path(root,a0);if(hits(pts))continue;
     for(let g=0;g<10&&rl>.05&&shellIn(pts[0],T.thick*1.1)>-.05;g++){rl*=.7;pts=path(root,a0)}ok=true;break}
   if(!ok){TAILDROP++;continue}
   TAILFIX++}
  for(let g=0;g<40&&tfld(root)>-.3*T.thick;g++)root.x+=.06;pts=path(root,a0);
  for(let g=0;g<10&&rl>.05&&shellIn(pts[0],T.thick*1.1)>-.05;g++){rl*=.7;pts=path(root,a0)}
  if(hits(pts)){TAILDROP++;continue}
  built.push({g:loft(pts,r,{n:16,m:8,sz:t=>T.flat,hint:tHint}),root,u,z:zz})}
 // merge all tail feathers into ONE indexed BufferGeometry (78 draw calls -> 1 draw call)
 if(built.length){
  let tv=0,ti=0;built.forEach(o=>{tv+=o.g.attributes.position.count;ti+=o.g.index.count});
  const pos=new Float32Array(tv*3),nrm=new Float32Array(tv*3),uv=new Float32Array(tv*2),rt=new Float32Array(tv*3),inf=new Float32Array(tv*2),idx=new Uint32Array(ti);
  let vo=0,io=0;
  built.forEach(o=>{const P=o.g.attributes.position,N=o.g.attributes.normal,U=o.g.attributes.auv,ix=o.g.index,cnt=P.count;
    pos.set(P.array,vo*3);nrm.set(N.array,vo*3);if(U)uv.set(U.array,vo*2);
    for(let i=0;i<cnt;i++){rt[(vo+i)*3]=o.root.x;rt[(vo+i)*3+1]=o.root.y;rt[(vo+i)*3+2]=o.root.z;inf[(vo+i)*2]=o.u;inf[(vo+i)*2+1]=o.z}
    for(let i=0;i<ix.count;i++)idx[io+i]=ix.getX(i)+vo;
    vo+=cnt;io+=ix.count;o.g.dispose()});
  const mg=new THREE.BufferGeometry();mg.setAttribute('position',new THREE.BufferAttribute(pos,3));mg.setAttribute('normal',new THREE.BufferAttribute(nrm,3));mg.setAttribute('auv',new THREE.BufferAttribute(uv,2));
  mg.setAttribute('aTRoot',new THREE.BufferAttribute(rt,3));mg.setAttribute('aTInfo',new THREE.BufferAttribute(inf,2));mg.setIndex(new THREE.BufferAttribute(idx,1));mg.computeBoundingSphere();
  add(mg,MAT.tail,tailG)}}
buildTail();



/* ---------- day and night ---------- */
let day=false;
function applyCol(){const C=COL;for(const k in MAT){const m=MAT[k];m.color.set(k==='body'?0xffffff:C[k]);
   m.roughness=1-C.shine;m.envMapIntensity=C.reflect;m.clearcoat=C.coat}
  eyeM.color.set(C.eye);/* v56: back to the eye's own colour and the glass (Ady did not like the opaque white of v55) */pupilM.color.set(C.iris);noseM.color.set(C.beak);noseM.roughness=1-C.shine;noseM.envMapIntensity=C.reflect;noseM.clearcoat=C.coat;/* the nostrils' inside like the beak (Ady, v47) */lidMs.forEach(m=>{m.color.set(C.head);m.roughness=1-C.shine;m.envMapIntensity=C.reflect;m.clearcoat=C.coat;/* v48: the head's colour and glassiness, like the rest of the head (Ady) */m.thickness=1;m.ior=1.45;m.flatShading=C.geometry>.02});if(typeof EYEX!=="undefined"&&EYEX)lidU.forEach(U=>{U.uLash.value.set(EYEX.lashColour);U.uLW.value=EYEX.lash})
  for(const k in PU){const U=PU[k];U.uPat.value=C[k+'Pat']|0;U.uPC.value.set(C[k+'PatCol']);U.uPS.value=C[k+'PatScale'];U.uPK.value=C[k+'PatStr'];U.uPW.value=C[k+'PatWidth']}
  const flat=C.geometry>.02;for(const m of[...Object.values(MAT),eyeM,pupilM,noseM,...lidMs]){m.transmission=C.glass;m.thickness=3;m.ior=1.45;m.opacity=C.opacity;m.transparent=C.opacity<.999;m.depthWrite=C.opacity>.6;if(m.flatShading!==flat){m.flatShading=flat;m.needsUpdate=true}}}
function rebuildAll(){if(typeof buildOrb==='function')setTimeout(buildOrb,0);WSP=null;GEO=COL.geometry;buildF();bodyMesh.geometry.dispose();bodyMesh.geometry=paint(surface());placeEyes();buildBeak();buildClaws();buildShell();buildWings();buildTail();if(typeof wingLimits==='function')wingLimits()}
function theme(){glass.color.set(day?0x0b0b0b:0x8e8e94);glass.envMapIntensity=day?.9:.6;rimU.uRimK.value=day?.3:.35;applyCol();mask.color.set(day?0xf2f2f2:0x050505);coreM.color.set(0xffffff)}
theme();

let turning=false,goal=null,goalT=null;const press=()=>{};
// ---- step 3: the walk (Ady, 2 Nov): a chicken's walk, but stumbling, as if drunk. one continuous gait made of steps; the body only goes forward
// because a foot pushes; each step shifts the weight over the standing leg, the body bobs, rolls and lurches on loose springs; the head holds
// still in the air and then thrusts forward (a chicken's head-bob), wobbling; now and then a stumble: a lurch to one side, caught by quick steps
const WW={rest:33,droop:18,breath:20,breathRate:.2,bounce:40,balance:58,flaps:8,flapStrength:21,flapRate:1,flapSweep:40,flutter:10,flutterRate:5,uneven:1.5,springiness:.16,stumbleOnly:1,randomFlap:0};   // wings while walking: LOCKED, Ady's values (2 Nov 2026), degrees   // wings while walking (degrees)
// how far each wing may close (for each sweep) before a feather would touch the body or pass through the shell (Ady, 2 Nov): found once, by bisection
let WSP=null;const WA0=-1.4,WA1=1.6,WS0=-1.2,WS1=1.2,WST=3*Math.PI/180,NF=5;   // NF: the fold levels the map is worked out at (0, 1/4 ... closed)
const wCell=(k,a,sw)=>{const S=WSP[k],i=Math.max(0,Math.min(S.na-1,Math.round((a-WA0)/WST))),j=Math.max(0,Math.min(S.ns-1,Math.round((sw-WS0)/WST)));return i*S.ns+j};
// the map at a fold between two levels: a pose must be allowed at both (worked out once per pair, with the nearest allowed cell for every cell)
const wPair=(k,f)=>{const S=WSP[k],x=Math.max(0,Math.min(S.L.length-1,f*(NF-1))),i0=Math.floor(x),i1=Math.ceil(x),key=i0*NF+i1;if(S.pair[key])return S.pair[key];
  const na=S.na,ns=S.ns,D=new Uint8Array(na*ns);for(let c=0;c<na*ns;c++)D[c]=S.L[i0][c]&S.L[i1][c];
  const near=new Int32Array(na*ns).fill(-1),Q=[];for(let c=0;c<na*ns;c++)if(D[c]){near[c]=c;Q.push(c)}
  for(let h=0;h<Q.length;h++){const c=Q[h],i=Math.floor(c/ns),j=c%ns;for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1]]){const a=i+di,b=j+dj;if(a>=0&&a<na&&b>=0&&b<ns&&near[a*ns+b]<0){near[a*ns+b]=near[c];Q.push(a*ns+b)}}}
  return S.pair[key]={D,near}};
const wCap=()=>WSP?(Math.min(WSP[0].L.length,WSP[1].L.length)-1)/(NF-1):1;   // how far the wings may close so far
const wOk=(k,a,sw,f=0)=>!WSP||!!wPair(k,f).D[wCell(k,a,sw)];
const wNear=(k,a,sw,f=0)=>{if(!WSP)return [a,sw];const S=WSP[k],P=wPair(k,f),c=wCell(k,a,sw);if(P.D[c])return [a,sw];const n=P.near[c];if(n<0)return [a,sw];return [WA0+Math.floor(n/S.ns)*WST,WS0+(n%S.ns)*WST]};
// a mesh's matrix relative to the wing's inner group (through the elbow, wrist and feather joints)
const wRel=(m,top)=>{const M=new THREE.Matrix4();for(let x=m;x&&x!==top;x=x.parent){x.updateMatrix();M.premultiply(x.matrix)}return M};
var wHit={};let wGen=0;
function wingLimits(sync){const gen=++wGen;updateShellSC();const Sh=PH.shell,SC=_shellSC,sw=_shellW;
  cutU.uSW.value=sw;
  {const B=PH.body,dg=Math.PI/180;[[B.x,B.y,B.tilt,B.length,B.height,B.width],[B.backX,B.backY,B.backTilt,B.backLength,B.backHeight,B.backWidth],[B.breastX,B.breastY,0,B.breast,B.breast,B.breastWidth]].forEach(([x,y,t,a,b,c],i)=>{cutU.uEC.value[i].set(x,y,0,t*dg);cutU.uER.value[i].set(a*.97,b*.97,c*.97)})}
  let bx0=1e9,bx1=-1e9,by0=1e9,by1=-1e9,bz=0;for(const [cx,cy,r] of SC){bx0=Math.min(bx0,cx-r);bx1=Math.max(bx1,cx+r);by0=Math.min(by0,cy-r);by1=Math.max(by1,cy+r);bz=Math.max(bz,r*sw)}
  // rasterize 128x128 2D shell Z-half-thickness LUT: R = full shell (wingsHug), G = 0.98x shell (withCut)
  {const pad=.35,lx0=bx0-pad,ly0=by0-pad,lx1=bx1+pad,ly1=by1+pad,dx=(lx1-lx0)/_sLutSz,dy=(ly1-ly0)/_sLutSz,zMax=Math.max(.1,bz*1.05),invZ=255/zMax;
   _sLutData.fill(0);
   for(let s=0;s<SC.length;s++){const cx=SC[s][0],cy=SC[s][1],r=SC[s][2],r2=r*r,rc=r*.98,rc2=rc*rc;
     const i0=Math.max(0,Math.floor((cx-r-lx0)/dx)),i1=Math.min(_sLutSz-1,Math.ceil((cx+r-lx0)/dx));
     const j0=Math.max(0,Math.floor((cy-r-ly0)/dy)),j1=Math.min(_sLutSz-1,Math.ceil((cy+r-ly0)/dy));
     for(let j=j0;j<=j1;j++){const py=ly0+(j+.5)*dy-cy,py2=py*py,row=j*_sLutSz;for(let i=i0;i<=i1;i++){
       const px=lx0+(i+.5)*dx-cx,d2=px*px+py2;if(d2>=r2)continue;
       const o=(row+i)*4,z0=Math.min(255,Math.round(sw*Math.sqrt(r2-d2)*invZ));if(z0>_sLutData[o])_sLutData[o]=z0;
       if(d2<rc2){const z1=Math.min(255,Math.round(sw*Math.sqrt(rc2-d2)*invZ));if(z1>_sLutData[o+1])_sLutData[o+1]=z1}}}}
   cutU.uSBox.value.set(lx0,ly0,1/(lx1-lx0),1/(ly1-ly0));cutU.uSZMax.value=zMax;_sLutTex.needsUpdate=true}
  const inShell=p=>{if(p.x<bx0||p.x>bx1||p.y<by0||p.y>by1||Math.abs(p.z)>bz)return false;const isw=1/sw;for(let s=0;s<SC.length;s++){const c=SC[s],dx=p.x-c[0],dy=p.y-c[1],dz=p.z*isw;if(dx*dx+dy*dy+dz*dz<c[2]*c[2])return true}return false};
  const F2=F.filter(f=>!f.sub&&f.bone===0),inBody=p=>{let d=9;for(const f of F2){d=smin(d,sdf(p,f),f.k);if(d<-.05)return true}return d<.15};
  const E=new THREE.Euler(),M=new THREE.Matrix4(),q=V(0,0,0),rv=V(0,0,0);
  const bodyE=[];{const B=PH.body,dg=Math.PI/180;[[B.x,B.y,B.tilt,B.length,B.height,B.width],[B.backX,B.backY,B.backTilt,B.backLength,B.backHeight,B.backWidth],[B.breastX,B.breastY,0,B.breast,B.breast,B.breastWidth]].forEach(([x,y,t,a,b,c])=>bodyE.push([x,y,Math.cos(t*dg),Math.sin(t*dg),a,b,c]))}
  const inBodyE=p=>{for(const [x,y,cs,sn,a,b,c] of bodyE){const dx=p.x-x,dy=p.y-y,u=(dx*cs+dy*sn)/a,v=(-dx*sn+dy*cs)/b,w=p.z/c;if(u*u+v*v+w*w<1)return true}return false};wHit.shell=inShell;wHit.body=inBodyE;
  WSP=wPiv.map((w,k)=>{const R0=w.p.position.clone(),ms=[];w.i.traverse(o=>{if(o.isMesh)ms.push(o)});const lv=[],inn=[],keep=[],J=WJ[k];
    for(let L=0;L<NF;L++){setFold(k,L/(NF-1));const fc=hugU.uWFC.value[k],fsc=hugU.uWFSc.value[k],ax=J.NM,pts=[];let n2=0;
      ms.forEach(m=>{const pa=m.geometry.attributes.position,fr=m.geometry.attributes.aFRoot,fm=m.geometry.attributes.aFMeta,M=wRel(m,w.i),st=Math.max(1,Math.floor(pa.count/400));
        for(let n=0;n<pa.count;n+=st,n2++){
          let vx=pa.getX(n),vy=pa.getY(n),vz=pa.getZ(n);
          if(fr&&fm&&fm.getY(n)>.5){const rx=fr.getX(n),ry=fr.getY(n),rz=fr.getZ(n),ang=fc*fm.getX(n),px=(vx-rx)*fsc,py=(vy-ry)*fsc,pz=(vz-rz)*fsc,ca=Math.cos(ang),sa=Math.sin(ang),dot=ax.x*px+ax.y*py+ax.z*pz;
            vx=rx+px*ca+(ax.y*pz-ax.z*py)*sa+ax.x*dot*(1-ca);vy=ry+py*ca+(ax.z*px-ax.x*pz)*sa+ax.y*dot*(1-ca);vz=rz+pz*ca+(ax.x*py-ax.y*px)*sa+ax.z*dot*(1-ca)}
          const v=V(vx,vy,vz).applyMatrix4(M);
          if(L===0){keep[n2]=v.distanceTo(R0)>1.2;inn[n2]=keep[n2]&&(inShell(v)||inBodyE(v))}if(keep[n2])pts.push(v.sub(R0))}});lv.push(pts)}
    const IN=inn.filter((x,n)=>keep[n]);setFold(k,WGS[k].f);
    const NA=WA1-WA0,NS=WS1-WS0,na=Math.round(NA/WST)+1,ns=Math.round(NS/WST)+1,Ls=[];
    const level=L=>{const pts=lv[L];let last=0;
      const ok=(a,sw2)=>{E.set(w.s*a,w.s*sw2,0);M.makeRotationFromEuler(E);const N=pts.length;for(let h=0;h<N;h++){const n=(h+last)%N;q.copy(pts[n]).applyMatrix4(M).add(R0);if(IN[n]?q.z*w.s<-.2:(inShell(q)||inBodyE(q))){last=n;return false}}return true};
      const G=new Uint8Array(na*ns);for(let i=0;i<na;i++)for(let j=0;j<ns;j++)G[i*ns+j]=ok(WA0+i*WST,WS0+j*WST)?1:0;
      let D=G;for(let pass=0;pass<2;pass++){const D2=D.slice();for(let i=0;i<na;i++)for(let j=0;j<ns;j++)if(D[i*ns+j])for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1]]){const a=i+di,b=j+dj;if(a>=0&&a<na&&b>=0&&b<ns&&!D[a*ns+b]){D2[i*ns+j]=0;break}}D=D2}   // two cells of margin
      Ls.push(D)};
    level(0);return {na,ns,L:Ls,pair:{},level}});
  if(sync)for(let L=1;L<NF;L++)WSP.forEach(S=>S.level(L));
  else{const job=[];for(let L=1;L<NF;L++)for(let k=0;k<2;k++)job.push([k,L]);const next=()=>{if(gen!==wGen||!job.length)return;const [k,L]=job.shift();WSP[k].level(L);setTimeout(next,30)};setTimeout(next,300)}
  let REST=null;window.__wingDense=(det)=>{const DT={};if(!REST)REST=wPiv.map((w,k)=>{const r=[];setFold(k,0);w.i.traverse(m=>{if(!m.isMesh)return;const pa=m.geometry.attributes.position,M=wRel(m,w.i),a=new Uint8Array(pa.count);for(let n=0;n<pa.count;n++){const v=V(pa.getX(n),pa.getY(n),pa.getZ(n)).applyMatrix4(M);a[n]=v.distanceTo(w.p.position)<=1.2?2:(inShell(v)||inBodyE(v))?1:0}r.push(a)});setFold(k,WGS[k].f);return r});
   let bad=0;wPiv.forEach((w,k)=>{const R0=w.p.position,M2=new THREE.Matrix4().makeRotationFromEuler(w.p.rotation);let mi=0;w.i.traverse(m=>{if(!m.isMesh)return;const pa=m.geometry.attributes.position,M=wRel(m,w.i),a=REST[k][mi++];for(let n=0;n<pa.count;n++){if(a[n]===2)continue;const r=V(pa.getX(n),pa.getY(n),pa.getZ(n)).applyMatrix4(M).sub(R0).applyMatrix4(M2).add(R0);if(a[n]?r.z*w.s<-.2:(inShell(r)||inBodyE(r))){bad++;if(det){const J=WJ[k];let lab='arm';for(let x=m;x;x=x.parent){if(x===J.j2){lab='hand';break}if(x===J.j1){lab='fore';break}}const fe=m.userData.isMergedFeathers?' feather':' bone/covert';const key=k+' '+lab+fe+(a[n]?' crossed':(inShell(r)?' in shell':' in body'));DT[key]=(DT[key]||0)+1}}}})});return det?DT:bad}}
// the wattle swinging (v39, Ady 3 Nov: "the bits dangling under the chin"): each lobe a pendulum hanging from its top under the beak, pulled by gravity and thrown by the head's moves
const WAT={follow:1,hang:.8,weight:99,wobble:2.2,damping:.18,side:1,apart:.25,limit:22,kick:1};   // the wattle swinging: LOCKED, Ady's values (3 Nov 2026)
// the beak moving (v40, Ady 3 Nov): the lower beak opens and shuts: clucking now and then, gasping when it stumbles, panting, a drunk chatter
var BKS={a:0,v:0,t:0,n:0,c:3,g:0};
// the eyes (v41): blinking, moods, pupils. Moods: [upper lid down, lower lid up, tilt (+ = angry: lower at the front), edge curve, pupil size]
const MOODS={calm:[.12,.05,0,.15,1],angry:[.5,.25,.7,.05,.7],sad:[.38,.02,-.6,.25,1.15],surprised:[-.1,-.1,0,.3,.6],sleepy:[.62,.12,-.1,.1,1.1],suspicious:[.5,.32,.25,.05,.8],drunk:[.42,.12,-.15,.2,1.3]};
const MOODN=['auto','calm','angry','sad','surprised','sleepy','suspicious','drunk'];
var EYEX={drunkEyes:.3,mood:5,strength:1,moodSpeed:4,blinkEvery:2.4,blinkTime:.18,doubleBlink:.25,wink:.05,uneven:.3,lazy:.3,meet:-.15,lookAround:.6,lookEvery:2.5,stumbleAnger:4,pupils:1,lash:.08,lashColour:'#000000',lidGlass:0};   // the eyes: LOCKED, Ady's values (3 Nov 2026); mood 5 = sleepy
var EYS={p:[MOODS.calm.slice(),MOODS.calm.slice()],o:[1,1],bl:[0,0],bt:2,look:0,lookT:1,lookTo:0,ang:0,sur:0};
const BEAK={clucksEvery:12,clucks:3,cluckOpen:24,cluckSpeed:7,gasp:26,gaspHold:.5,pant:2.5,pantRate:1.2,chatter:1.9,chatterRate:18,step:3,snap:52,maxOpen:40};   // the beak moving: LOCKED, Ady's values (3 Nov 2026)
// the crown (the comb) moving (v44, Ady 3 Nov): it wobbles like jelly on top of the head, thrown by the head's moves; its lobes flop a little after it
const COMB={floppy:1,wobble:1.5,damping:.2,tips:.6,limit:25,lean:0,kick:1,walk:1};   // the crown moving: LOCKED, Ady's values (3 Nov 2026)
const CRS={z:0,zv:0,x:0,xv:0,tz:0,tzv:0,tx:0,txv:0,P:null,v:null};
const WTS=[...Array(5)].map(()=>({z:0,zv:0,x:0,xv:0,P:null,v:null}));let wKick=0;
let wFlap=0,wPh=0,wStr=0,wStrT=4,wBlk=0,wErr='',wSeq=0;
const WALK={on:1,speed:.8,stepLen:6,stepTime:.32,lift:1.58,drunk:1.5,stumble:.2,stumbleEvery:5,sway:.14,bob:.35,lean:-.3,looseness:.2,headBob:0,headWobble:0,tailLag:.58,range:120};   // the walk: LOCKED, Ady's values (2 Nov 2026)
const carry=[...Array(8)].map(()=>{const g=new THREE.Group();g.matrixAutoUpdate=false;ck.add(g);return g}),tailC=new THREE.Group();tailC.matrixAutoUpdate=false;ck.add(tailC);
carry[1].add(head);eyeMs.forEach(a=>a.forEach(m=>carry[1].add(m)));lidMeshes.forEach(m=>carry[1].add(m));carry[0].add(shellG,wingG);tailC.add(tailG);carry[4].add(clawG);carry[7].add(clawR);
// the firefly orb (v62, Ady 3 Nov: "a small orange flaming orb in the centre of its rump that illuminates it like a firefly"): a hot core, a soft halo, a few licking
// flames, and an orange light that lights the rump around it; it glows up and dims slowly like a firefly, and flickers like a flame. Rides the body (carry[0])
var ORB={size:.42,out:-1.5,up:-.3,side:0,colour:'#ff6a1a',glow:8,reach:30,halo:6,pulse:1,pulseRate:.3,flicker:.41,flames:2.5};/* the firefly orb: LOCKED, Ady's values (3 Nov 2026); the fire breathing (v64 to v66) taken out (Ady, 4 Nov) */
const orbG=new THREE.Group();carry[0].add(orbG);
const orbTex=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),gr=g.createRadialGradient(64,64,0,64,64,64);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.25,'rgba(255,255,255,.55)');gr.addColorStop(.6,'rgba(255,255,255,.12)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,128,128);const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;return t})();
const orbCore=new THREE.Mesh(new THREE.SphereGeometry(1,32,20),new THREE.MeshBasicMaterial({color:0xffffff,toneMapped:false}));orbG.add(orbCore);
const orbHalo=new THREE.Sprite(new THREE.SpriteMaterial({map:orbTex,color:0xff7a1a,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,toneMapped:false}));orbG.add(orbHalo);
const orbFl=[...Array(5)].map((_,i)=>{const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:orbTex,color:0xffa040,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true,toneMapped:false}));orbG.add(sp);return {sp,ph:i*1.3,k:i}});
const orbL=vLight(0xff7a1a,2,10,2,orbG);
function buildOrb(){const X=ORB,c=new THREE.Color(X.colour);let q=V(-6.53,9.61,.001);const fl=p=>{let d=9;for(const f of F)d=f.sub?-smin(-d,sdf(p,f),f.k):smin(d,sdf(p,f),f.k);return d};
  for(let g=0;g<200&&fl(q)<0;g++)q.x-=.03;   /* out along the back from the middle of the rump to its surface */
  orbG.position.set(q.x-X.out,q.y+X.up,X.side);orbG.userData.y0=orbG.position.y;orbCore.scale.setScalar(X.size);orbCore.material.color.copy(c).lerp(new THREE.Color(0xffffff),.3);
  orbHalo.material.color.copy(c);orbL.color.copy(c);orbL.distance=X.reach;orbFl.forEach(f=>{f.sp.material.color.copy(c).lerp(new THREE.Color(0xffe0a0),.3);f.sp.visible=X.flames>0})}
buildOrb();setTimeout(buildOrb,0);
function orbStep(t,dt){if(orbG.userData.y0!==undefined)orbG.position.y=orbG.userData.y0-SLEEP.rumpSag*sleepK;const X=ORB,fire=.5+.5*Math.sin(t*X.pulseRate*2*Math.PI),lv=(1-X.pulse)+X.pulse*fire*fire,fk=1+X.flicker*(nz(t*6,31)*.8+Math.sin(t*23.7)*.2);const b=Math.max(0,lv*fk)*(1-(1-SLEEP.orb)*sleepK);   /* v74 (sheet: asleep the orb 'glows dimmer') */
  orbL.intensity=X.glow*b;orbHalo.scale.setScalar(X.size*X.halo*2*(.55+.45*b));orbHalo.material.opacity=Math.min(1,.25+.75*b);orbCore.scale.setScalar(X.size*(.9+.1*b));
  orbFl.forEach(f=>{const u=((t*1.6+f.ph)%1),w=nz(t*3+f.k,f.k*7);f.sp.position.set(-X.size*.3*u+w*X.size*.25,X.size*(.4+1.8*u),Math.sin(f.k*2.1)*X.size*.35*u);const sc=X.size*X.flames*(1.1-u)*(.8+.4*b);f.sp.scale.set(sc*.8,sc*1.5,1);f.sp.material.opacity=Math.max(0,(1-u)*.8*b)})}
const WS={x:0,z:0,h:0,v:0,lv:0,roll:0,rollV:0,pitch:0,pitchV:0,hx:0,thrust:false,hy:0,hyV:0,hr:0,hrV:0,tp:0,tr:0,t:0,stT:3,quick:0,last:1,
  legs:[0,1].map(i=>({P:null,yaw:0,sw:false,t:0,dur:.4,from:null,sc:0,pitch:0}))};
const fwd=h=>V(Math.cos(h),0,-Math.sin(h)),rgt=h=>V(Math.sin(h),0,Math.cos(h));
const toW=(l,x,z,h)=>V(x,0,z).addScaledVector(fwd(h),l.x).addScaledVector(rgt(h),l.z).add(V(0,l.y,0));
const toL=(w,x,z,h)=>{const d=V(w.x-x,0,w.z-z);return V(d.dot(fwd(h)),w.y,d.dot(rgt(h)))};
const sprg=(x,v,to,w,z,dt)=>{v=(v+w*w*(to-x)*dt)/(1+2*z*w*dt+w*w*dt*dt);return [x+v*dt,v]};
const nz=(t,k)=>Math.sin(t*.71+k)*.55+Math.sin(t*1.37+k*2.1)*.3+Math.sin(t*2.9+k*3.7)*.15;
const M4=()=>new THREE.Matrix4(),Tm=v=>M4().makeTranslation(v.x,v.y,v.z),qv=new THREE.Quaternion();
wingLimits();
// the feet (v49, Ady 3 Nov: "the feet are overlapping ... they abnormally twist"): a foot never lands (or swings) closer than `gap` to the other one side to side,
// and a planted foot is never turned more than `twist` from where the body faces: past that it pivots on its pad, and it steps sooner
const FOOT={gap:0,twist:90};/* LOCKED, Ady's values (3 Nov 2026) */let feetNow={gap:0,tw:0};
const wrapA=a=>Math.atan2(Math.sin(a),Math.cos(a));
// asleep (v71, Ady 4 Nov, from two photographs of sleeping hens: "its head sort of tucked in, its legs gone in ... its entire body into a sort of like ball ... wings
// tucked in ... to the side"). SLEEP.asleep 0 awake .. 1 asleep (hold) blends everything: the body sinks to the ground and fluffs out round, the legs fold up into it,
// the head pulls back into the shoulders and turns down, the eyes shut, the beak stops, the wings fold and drop down the sides, the tail sinks, a slow breath
var SLEEP={wattleIn:1,wattleRest:0,headRest:.15,asleep:0,rumpSag:.5,crownFlop:20,floor:0,sink:3.4,fluff:.1,breath:.025,breathRate:.22,headBack:2.4,headDown:1.3,headTurn:0,headTilt:-35,legsUp:1,wingOpen:130,wingSweep:0,wingRoll:-10,wingFold:1,feathers:.2,beakPart:0,hug:1,hugGap:.33,tail:12,orb:.6};   /* asleep: LOCKED, Ady's values (4 Nov 2026) */
// v78 (Ady: "its leaning to the side the whole time ... give the wings more movement, not only in the connecting hinge to the shell, i want it to flap its wings elegantly,
// also instead of the head bobbing let it look around"): no lean into the turn by default (bank 0), lurches only when it drops; the elbow (elbow) and the wrist (wrist) bend in on
// the upstroke and open out on the downstroke, the wrist a little after the elbow and the elbow after the shoulder (wave), so a smooth wave runs out along each wing;
// the head turns and tilts to look around, a new glance every lookEvery seconds or so, up to `look` degrees.
// the flight (v77, Ady 4 Nov: "now lets make it fly!" — clumsy and heavy, legs dangling, the head bobbing; for now it loops round the lab and lands where it took off).
// flapRate beats a second; the wings beat between flapUp and flapDown (degrees from their walking rest) and sweep forward on the downstroke; it bounces up with each beat (bounce),
// drops now and then and flaps frantically to recover (clumsy, dip); leans its nose down (lean), banks into the turn (bank); the head pumps with each beat (headBob);
// the legs hang and swing (legSwing); the tail fans out (tailFan). It flies `laps` circles of `radius` at `speed`, at `height` above the floor, rising and falling by `wander`.
var FLY={flapRate:1,flapUp:120,flapDown:9,sweep:0,elbow:.11,wrist:0,wave:0,curl:1,bounce:.7,clumsy:.5,dip:1,lean:8,bank:0,look:55,lookEvery:2.2,legSwing:1,tailFan:1,height:40,wander:4,radius:26,speed:11,laps:2,again:0};   /* the flight: LOCKED, Ady's values (5 Nov 2026) */
// v79 (Ady: "regularly it should be curled upward in this way that it already is, but during the flying it turns and curls the other way" and "make sure that ... the wings
// don't go into the body"): in flight each wing's built-in upward curl (its camber) turns over to curl down (curl 1 = as far down as it curled up); and before each flight
// the wingbeat is checked against the shell and the body at 24 points of the beat: wherever a wing would go in, that part of the beat is lifted just enough to clear them
var flyDirty=false;
const wCurl=(J,p,c)=>{const a=Math.max(0,Math.min(J.Lt,p.clone().sub(J.R0).dot(J.SD)));return J.NM.clone().multiplyScalar(2*J.cam*(a/J.Lt)**2*J.Lt*.15*c)};
// v80 (Ady: "totally rigid and glitchy"): the elbow and wrist no longer fold the wing in its own plane (that fanned the feathers and tore the coverts at the joints);
// instead the forearm and the hand flop up and down out of the wing's plane, each lagging behind the one before (wave), so the tips trail the beat: up as the wing comes down, down as it goes up
const flyBend=ph=>{const F=FLY,dg=Math.PI/180,sc=x=>x>0?x*FLYR.fu:x*FLYR.fd;return [sc(-F.elbow*60*dg*Math.sin(ph-F.wave)),sc(-F.wrist*60*dg*Math.sin(ph-2*F.wave))]};   // + towards the shell side of the wing
const qA=new THREE.Quaternion(),qB=new THREE.Quaternion();
function flyJoints(J,f,be,bw){const dg=Math.PI/180,ki=J.s>0?0:1;J.j1.quaternion.setFromAxisAngle(J.NM,J.s*f*FOLD.elbow*dg).multiply(qA.setFromAxisAngle(J.CD,J.s*be));
 J.j2.quaternion.setFromAxisAngle(J.NM,J.s*f*FOLD.wrist*dg).multiply(qB.setFromAxisAngle(J.CD,J.s*bw));hugU.uWFC.value[ki]=f*FOLD.feathers;hugU.uWFSc.value[ki]=1-f*(FOLD.tuck||0)}
// v80b: the beat keeps its smooth shape. Instead of correcting each moment of it (which flattened the beat into a stiff plateau), the two ends of the beat are moved, once,
// just far enough in that the whole beat (with the flop and the curl) stays out of the shell, the body and the middle; the wing then swings smoothly between them
var FLYR={a:null,b:null,fu:1,fd:1,sf:1,sb:1};
const beatSw=ph=>{const x=FLY.sweep*Math.PI/180*Math.sin(ph);return x>0?x*FLYR.sf:x*FLYR.sb};   // forward (+) or back (-)
const beatEnds=()=>{const F=FLY,dg=Math.PI/180;let A=F.flapUp*dg,B=F.flapDown*dg;if(FLYR.a!==null){A=FLYR.a;B=FLYR.b}return [A,B]};   // A at ph 0, B at ph pi
const beatA=ph=>{const [A,B]=beatEnds(),c=.5+.5*Math.cos(ph);return B+(A-B)*c};
function flyPose(k,ph,aOv){const F=FLY,dg=Math.PI/180,J=WJ[k],P=wPiv[k],sd=k?-1:1,a=aOv!==undefined?aOv:beatA(ph),sw=beatSw(ph);
 const [be,bw]=flyBend(ph);P.p.quaternion.setFromEuler(new THREE.Euler(sd*a,sd*sw,0));J.j0.quaternion.identity();flyJoints(J,0,be,bw)}
var flyJob=null;function flyClear(){}   /* v80c: no corrections to the beat any more; the shell pushes the wing out instead (below) */
const FS={lk:{y:0,yv:0,x:0,xv:0,tY:0,tX:0,t:0},mode:'ground',k:0,t:0,th:0,y:0,yv:0,Y:0,ph:0,dipT:3,fr:0,roll:0,rollV:0,pitch:0,pitchV:0,c:null,R:0,s0:0,dir:1,crouch:0,legS:[{x:0,v:0,z:0,w:0},{x:0,v:0,z:0,w:0}],wait:0,lastY:0};
function flyNow(){if(FS.mode!=='ground')return;SLEEP.asleep=0;sleepK=Math.min(sleepK,.2);FS.mode='takeoff';FS.t=0;FS.dir=1;const h=WS.h,r=rgt(h);FS.R=FLY.radius;FS.c=V(WS.x+r.x*FS.R,0,WS.z+r.z*FS.R);
 FS.s0=Math.atan2(WS.z-FS.c.z,WS.x-FS.c.x);FS.th=0;FS.y=0;FS.yv=0;FS.ph=0;FS.dipT=2+Math.random()*3}
// one step of the flight: where it is on its loop, how high, its lurches; returns nothing, moves WS and FS
function flyStep(dt){const X=FLY,dg=Math.PI/180,TS=X.takeSlow||1;FS.k+=((FS.mode==='ground'?0:1)-FS.k)*Math.min(1,dt*(FS.mode==='ground'?1.1:FS.mode==='takeoff'&&TS>1?TAKEK:4));
 if(FS.mode==='ground'){FS.Y+=(0-FS.Y)*Math.min(1,dt*8);FS.crouch*=1-Math.min(1,dt*6);if(X.again>.5&&FS.k<.05){FS.wait+=dt;if(FS.wait>2.5){FS.wait=0;flyNow()}}return}
 FS.t+=dt;{const Lk=FS.lk;Lk.t-=dt;if(Lk.t<=0){Lk.t=X.lookEvery*(.5+Math.random());Lk.tY=(Math.random()*2-1)*X.look*dg;Lk.tX=(Math.random()*2-1)*X.look*.35*dg}
  if(LOOKAT){const q=LOOKAT();Lk.tY=q[0];Lk.tX=q[1]}
  [Lk.y,Lk.yv]=sprg(Lk.y,Lk.yv,Lk.tY,LOOKAT?7:4,.6,dt);[Lk.x,Lk.xv]=sprg(Lk.x,Lk.xv,Lk.tX,4,.6,dt)}
 const tot=2*Math.PI*Math.max(.25,X.laps),p=Math.min(1,FS.th/tot),sm=(a,b,x)=>{const u=Math.max(0,Math.min(1,(x-a)/(b-a)));return u*u*(3-2*u)};
 // the beat: faster and uneven when clumsy, frantic after a dip and when taking off
 FS.fr=Math.max(0,FS.fr-dt);const rate=X.flapRate*(1+.25*X.clumsy*nz(FS.t*.9,41))*(FS.fr>0?1.5:1)*(FS.mode==='takeoff'?(TS>1?.3+1*sm(0,1.6*TS,FS.t):1.3):1)*(1-.55*sm(.86,1,p));   /* the last stretch of the descent: slow, gentle beats */FS.ph+=dt*rate*2*Math.PI;
 let go=FS.mode==='takeoff'?sm(.35*TS,1.6*TS,FS.t):1;if(p>.85)go*=Math.max(.55,1-sm(.85,1,p));
 if(FS.mode==='takeoff'){FS.crouch=FS.t<.35*TS?sm(0,.35*TS,FS.t)*1.2:Math.max(0,1.2*(1-sm(.35*TS,.55*TS,FS.t)));if(FS.t>1.6*TS)FS.mode='air'}
 FS.th+=dt*X.speed/Math.max(4,FS.R)*go;
 // height: up to cruising height, wandering up and down, down to the floor at the end
 const up=FS.mode==='takeoff'&&FS.t<.4*TS?0:1,hT=up*(X.height+X.wander*Math.sin(p*tot*1.3+.7)*sm(0,.15,p)*(1-sm(.75,.95,p)))*sm(0,.1,p+(FS.mode==='takeoff'?.02*FS.t:0))*(1-sm(1-(X.land||.18),1,p));
 FS.dipT-=dt;if(FS.mode==='air'&&p<.8&&X.clumsy>0&&FS.dipT<=0){FS.yv-=X.dip*(4+4*Math.random());FS.rollV+=(Math.random()<.5?-1:1)*X.dip*3*X.clumsy;FS.pitchV+=X.dip*2*X.clumsy;FS.fr=.9;FS.dipT=(2+Math.random()*4)/Math.max(.2,X.clumsy)}
 [FS.y,FS.yv]=sprg(FS.y,FS.yv,hT,1.6,.55,dt);if(FS.y<0){FS.y=0;FS.yv=Math.max(0,FS.yv)}
 const beat=X.bounce*(.5+.5*Math.sin(FS.ph))*sm(0,.6,FS.y)*(1+.3*X.clumsy*nz(FS.t*2.3,43));FS.Y=FS.y+beat;
 // along the loop: heading along it, banking into the turn
 let tx,tz;if(FPATH){const q=FPATH(p);WS.x=q[0];WS.z=q[1];tx=q[2];tz=q[3]}else{const a=FS.s0+FS.th*FS.dir;WS.x=FS.c.x+Math.cos(a)*FS.R;WS.z=FS.c.z+Math.sin(a)*FS.R;tx=-Math.sin(a)*FS.dir;tz=Math.cos(a)*FS.dir}
 const hd=Math.atan2(-tz,tx);WS.h+=wrapA(hd-WS.h)*Math.min(1,dt*(FS.mode==='takeoff'?.5+5.5*sm(.2*TS,1.6*TS,FS.t):6));WS.v=0;WS.lv=0;   /* turns slowly into the loop while it lifts, never a snap */
 const air=sm(0,1.2,FS.y);[FS.roll,FS.rollV]=sprg(FS.roll,FS.rollV,-X.bank*dg*air*go+X.clumsy*.06*nz(FS.t*1.7,45),4,.3,dt);[FS.pitch,FS.pitchV]=sprg(FS.pitch,FS.pitchV,X.lean*dg*air+X.clumsy*.12*nz(FS.t*1.3,47)-FS.yv*.02,5,.35,dt);
 // landing: back where it took off, legs down
 if(p>=1&&FS.y<.08){FS.mode='ground';FS.crouch=1;WS.legs.forEach((L,k)=>{L.sw=false;L.P=null;L.yaw=WS.h})}}
var SLEEP_LOCK=1;
let sleepK=0;const M0R=new THREE.Matrix4();
var wSurfC={};const wSurf=(x,y)=>{const key=x.toFixed(2)+','+y.toFixed(2);if(wSurfC[key]!==undefined)return wSurfC[key];let z=0;while(z<12&&shellIn(V(x,y,z))>0)z+=.03;return wSurfC[key]=z};
var editStill=false;   // v42: the chicken stands still while the eyes panel is open (Ady)
const _wM0=new THREE.Matrix4(),_wM1=new THREE.Matrix4(),_wM2=new THREE.Matrix4(),_wM3=new THREE.Matrix4(),_wHW=new THREE.Matrix4(),_wRi=new THREE.Matrix4(),_wMx=new THREE.Matrix4(),_wP0=V(1,7,0),_wPB=V(0,0,0),_wTR=V(0,0,0),_wPv=V(0,0,0),_wV0=V(0,0,0),_wV1=V(0,0,0),_wV2=V(0,0,0),_wV3=V(0,0,0),_wQ0=new THREE.Quaternion(),_wQ1=new THREE.Quaternion(),_wE0=new THREE.Euler(),_wE1=new THREE.Euler();
const _mT=(m,x,y,z)=>m.makeTranslation(x,y,z);
function walkStep(dt){const W=WALK,S2=WS;sleepK+=((SLEEP.asleep)-sleepK)*Math.min(1,dt*1.2);flyStep(dt);const on=W.on>.5&&!editStill&&sleepK<.3&&FS.mode==='ground'&&FS.k<.1;S2.t+=dt;const t=S2.t,dr=W.drunk;
  // speed: comes from the pushes of the steps
  let push=0;S2.legs.forEach(L=>{if(L.sw)push=Math.max(push,Math.sin(Math.PI*L.t))});
  const vT=on?W.speed*(1+.35*dr*nz(t*.6,4))*(.45+.9*push):0;S2.v+=(vT-S2.v)*Math.min(1,dt*3);
  // heading wanders (drunk), and turns back towards the middle when it strays
  const dist=Math.hypot(S2.x,S2.z),toC=Math.atan2(S2.z,-S2.x)*-1;let steer=0;
  if(dist>W.range){let a=Math.atan2(-(0-S2.z),(0-S2.x))-S2.h;a=Math.atan2(Math.sin(a),Math.cos(a));steer=a*.9}
  S2.h+=(on?dr*.9*nz(t*.5,1):0)*dt+steer*dt;
  // sideways drift, and the stumble
  S2.lv+=((on?dr*1.4*nz(t*.8,7):0)-S2.lv)*Math.min(1,dt*1.5);
  S2.stT-=dt;if(on&&S2.stT<=0&&W.stumble>0){const sd=Math.random()<.5?-1:1;S2.lv+=sd*W.stumble*7;S2.rollV+=sd*W.stumble*4;S2.pitchV+=W.stumble*2.2;S2.hyV+=sd*W.stumble*6;S2.hrV+=sd*W.stumble*5;S2.quick=2;S2.stT=W.stumbleEvery*(.5+Math.random());wFlap=Math.max(wFlap,WW.flaps);wKick=WAT.kick>0?1:0;BKS.g=BEAK.gaspHold;tFan=TAILM.fanHold;EYS.sur=.7;EYS.ang=.7+EYEX.stumbleAnger}
  const f=fwd(S2.h),r=rgt(S2.h);S2.x+=(f.x*S2.v+r.x*S2.lv)*dt;S2.z+=(f.z*S2.v+r.z*S2.lv)*dt;
  // the feet: where each would like to be (under its hip, a little ahead), and stepping one at a time
  const des=k=>{const A=LEGR[k].A;return toW(V(A.x+S2.v*W.stepTime*.6,A.y,A.z+S2.lv*W.stepTime*.5),S2.x,S2.z,S2.h)};
  S2.legs.forEach((L,k)=>{if(!L.P){L.P=des(k);L.yaw=S2.h}});
  const apart=(k,pt)=>{const o=S2.legs[1-k].P,sd=LEGR[k].s,lat=((pt.x-o.x)*r.x+(pt.z-o.z)*r.z)*sd;if(lat<FOOT.gap)pt.addScaledVector(r,sd*(FOOT.gap-lat));return pt};
  const twMax=FOOT.twist*Math.PI/180;S2.legs.forEach(L=>{if(L.sw)return;const d=wrapA(L.yaw-S2.h);if(Math.abs(d)>twMax)L.yaw=S2.h+Math.sign(d)*twMax});
  if(!S2.legs.some(L=>L.sw)){const err=S2.legs.map((L,k)=>L.P.distanceTo(des(k))+Math.abs(wrapA(L.yaw-S2.h))/Math.max(.05,twMax)*W.stepLen*.3);let k=err[0]>err[1]?0:1;if(Math.abs(err[0]-err[1])<.3)k=1-S2.last;
    if(err[k]>W.stepLen*.35){const L=S2.legs[k];L.sw=true;L.t=0;L.from=L.P.clone();L.fromYaw=L.yaw;L.dur=W.stepTime*(1+dr*.5*(Math.random()-.5))*(S2.quick>0?.6:1);L.sc=(Math.random()-.5)*dr*.9;if(S2.quick>0)S2.quick--;S2.last=k}}
  S2.legs.forEach((L,k)=>{if(!L.sw)return;L.t=Math.min(1,L.t+dt/L.dur);const e=L.t*L.t*(3-2*L.t),to=apart(k,des(k).addScaledVector(r,L.sc));
    L.P=apart(k,L.from.clone().lerp(to,e));L.P.y=LEGR[k].A.y+W.lift*Math.sin(Math.PI*L.t)*(1+.4*dr*Math.sin(L.sc*9));L.yaw=L.fromYaw+wrapA(S2.h-L.fromYaw)*e;L.pitch=-.5*Math.sin(Math.PI*L.t);
    if(L.t>=1){L.sw=false;L.P=to;L.P.y=LEGR[k].A.y;L.pitch=0}});
  // the body: weight over the standing leg, bob, lean, loose (under-damped) springs
  let rollT=0,bob=-W.bob*.5;S2.legs.forEach((L,k)=>{if(L.sw){const st=LEGR[1-k].s;rollT+=W.sway*st*Math.sin(Math.PI*L.t);bob+=W.bob*Math.sin(Math.PI*L.t)}});rollT+=S2.lv*.04;
  const zt=Math.max(.08,.6-W.looseness);[S2.roll,S2.rollV]=sprg(S2.roll,S2.rollV,rollT,7,zt,dt);[S2.pitch,S2.pitchV]=sprg(S2.pitch,S2.pitchV,W.lean+S2.v*.01,6,zt,dt);
  // the head: holds still in the air while the body walks on, then thrusts forward; and wobbles
  S2.hx-=S2.v*dt*.9;if(S2.hx<-W.headBob)S2.thrust=true;if(S2.thrust){S2.hx+=(W.headBob*.6-S2.hx)*Math.min(1,dt*16);if(S2.hx>W.headBob*.45)S2.thrust=false}if(!on)S2.hx*=1-Math.min(1,dt*3);
  [S2.hy,S2.hyV]=sprg(S2.hy,S2.hyV,HEADY!==null?HEADY:W.headWobble*dr*.35*nz(t*1.3,9),5,.5,dt);[S2.hr,S2.hrV]=sprg(S2.hr,S2.hrV,HEADR!==null?HEADR:W.headWobble*dr*.25*nz(t*1.1,5)-S2.roll*.6,5,.5,dt);
  [S2.tp]=[S2.tp+((-S2.pitchV*.12+bob*.1)*W.tailLag-S2.tp)*Math.min(1,dt*5)];S2.tr+=((-S2.rollV*.15)*W.tailLag-S2.tr)*Math.min(1,dt*5);
  // the bones (in the creature's own frame, rest to posed; uses preallocated scratch matrices for zero GC churn)
  ck.position.set(S2.x,FS.Y,S2.z);ck.rotation.y=S2.h;const FK=FS.k;
  const SK=sleepK,SL=SLEEP,br=1+SK*(SL.fluff+SL.breath*Math.sin(t*SL.breathRate*2*Math.PI));_wPB.set(PH.body.x,PH.body.y,0);
  const M0=_wM0.makeTranslation(UNE*.16*nz(t*8,61),bob*(1-SK)*(1-FK)-SL.sink*SK-FS.crouch*.9+UNE*.1*nz(t*9,63),UNE*.16*nz(t*7,65)).multiply(_mT(_wM1,_wP0.x,_wP0.y,_wP0.z)).multiply(_wM1.makeRotationX(S2.roll*(1-SK)*(1-FK)+FS.roll*FK+UNE*.022*nz(t*10,67))).multiply(_wM1.makeRotationZ(-S2.pitch*(1-SK)*(1-FK)-FS.pitch*FK+UNE*.016*nz(t*11,69))).multiply(_mT(_wM1,-_wP0.x,-_wP0.y,-_wP0.z));
  /* v76 (Ady: "the shell should not swell up and down when asleep"): only the body's flesh fluffs and breathes; the shell (and the wings on it) ride the body without swelling */
  M0R.copy(M0);M0.multiply(_mT(_wM1,_wPB.x,_wPB.y,0)).multiply(_wM1.makeScale(br,br*(1-.3*(br-1)),br)).multiply(_mT(_wM1,-_wPB.x,-_wPB.y,0));BM[0].copy(M0);
  const hp=HEADPIV,dgS=Math.PI/180;BM[1].copy(M0).multiply(_mT(_wM1,S2.hx*(1-SK)*(1-FK)-SL.headBack*SK+FK*.4,-SL.headDown*SK,0)).multiply(_mT(_wM1,hp.x,hp.y,hp.z)).multiply(_wM1.makeRotationY(S2.hy*(1-SK)*(1-FK)+SL.headTurn*dgS*SK+FK*FS.lk.y)).multiply(_wM1.makeRotationX(S2.hr*(1-SK)*(1-FK)+FK*FS.lk.x))
    .multiply(_wM1.makeRotationZ(SL.headTilt*dgS*SK)).multiply(_mT(_wM1,-hp.x,-hp.y,-hp.z));
  {const H=PH.head,Mh=_wM2.copy(ck.matrix).multiply(BM[1]);let lo=1e9;
   lo=Math.min(lo,_wV0.set(H.x,H.y-H.height,0).applyMatrix4(Mh).y);
   lo=Math.min(lo,_wV0.copy(FACE_TIP).applyMatrix4(Mh).y);
   lo=Math.min(lo,(BEAKTIP?_wV0.copy(BEAKTIP):_wV0.copy(FACE_TIP).add(_wV1.set(2,-2,0))).applyMatrix4(Mh).y);
   const need=floorU.uFloor.value+SL.headRest-lo;if(need>0)BM[1].premultiply(_mT(_wM1,0,need,0))}   /* v73: the head (and beak) rest on the floor, lifted out of it, not cut by it */
  _wTR.set(PH.tail.x,PH.tail.y,0);const X=TAILM,dgT=Math.PI/180;let stp=0;S2.legs.forEach(L=>{if(L.sw)stp=Math.max(stp,Math.sin(Math.PI*L.t))});
  [tWag.a,tWag.v]=sprg(tWag.a,tWag.v,X.wag*dgT*Math.sin(t*X.wagRate*2*Math.PI)*(.6+.4*nz(t*.3,21))-S2.lv*.02*X.follow,6,.35,dt);
  [tLift.a,tLift.v]=sprg(tLift.a,tLift.v,X.lift*dgT+X.bounce*dgT*stp,10,.3,dt);
  tailC.matrix.copy(M0).multiply(_mT(_wM1,0,-SLEEP.rumpSag*sleepK,0)).multiply(_mT(_wM1,_wTR.x,_wTR.y,0)).multiply(_wM1.makeRotationZ(S2.tp*X.follow-tLift.a+SLEEP.tail*Math.PI/180*sleepK)).multiply(_wM1.makeRotationX(S2.tr*X.follow)).multiply(_wM1.makeRotationY(tWag.a)).multiply(_mT(_wM1,-_wTR.x,-_wTR.y,0));
  if(tFan>0)tFan-=dt;if(FS.k>.3&&FLY.tailFan>0)tFan=Math.max(tFan,.1);const fo=(tFan>0?1:0)*X.fanOut*dgT;
  tFanCur+=(fo-tFanCur)*Math.min(1,dt*10);tailAnimU.uTFan.value=tFanCur;tailAnimU.uTJig.value=X.jiggle*dgT;tailAnimU.uTTime.value=t;tailAnimU.uTRate.value=X.jiggleRate;tailAnimU.uTWave.value=X.wave;
  LEGR.forEach((G,k)=>{const L=S2.legs[k],b=k?5:2,H0=_wV0.copy(G.H).applyMatrix4(M0);let A2=toL(L.P,S2.x,S2.z,S2.h);if(SK>0)A2.lerp(_wV1.copy(H0).add(_wV2.set(-.2,-.7,0)),SK*SLEEP.legsUp);
   if(FK>.001){const reach=G.Hk.distanceTo(G.H)+G.A.distanceTo(G.Hk),Sw=FS.legS[k],dr2=FLY.legSwing;   /* v77: in the air the legs hang loose under the hips and swing (pushed by the beat, the dips and the turns) */
    [Sw.x,Sw.v]=sprg(Sw.x,Sw.v,dr2*(-.35-.25*Math.sin(FS.ph+k*.8)+FS.pitchV*.15),3.2,.12,dt);[Sw.z,Sw.w]=sprg(Sw.z,Sw.w,dr2*(FS.rollV*.2+.15*Math.sin(FS.ph*.5+k*2)),3,.12,dt);
    _wV1.copy(H0).add(_wV2.set(Sw.x*reach*.45,-reach*.86,Sw.z*reach*.35+G.s*.15));A2.lerp(_wV1,FK);L.pitch=(L.pitch||0)*(1-FK)-.9*FK}
    const L1=G.Hk.distanceTo(G.H),L2=G.A.distanceTo(G.Hk),d=_wV1.copy(A2).sub(H0);let dl=d.length();if(dl>(L1+L2)*.995){d.setLength((L1+L2)*.995);A2.copy(H0).add(d);dl=d.length()}
    const u=_wV2.copy(d).normalize(),r0=_wV3.copy(G.Hk).sub(G.H),ar=_wPv.copy(G.A).sub(G.H).normalize(),pole=r0.addScaledVector(ar,-r0.dot(ar)).normalize().transformDirection(M0);
    const pp=pole.addScaledVector(u,-pole.dot(u)).normalize(),a=(L1*L1-L2*L2+dl*dl)/(2*dl),hh=Math.sqrt(Math.max(0,L1*L1-a*a)),Hk2=_wPv.copy(H0).addScaledVector(u,a).addScaledVector(pp,hh);
    qv.setFromUnitVectors(_wV1.copy(G.Hk).sub(G.H).normalize(),_wV2.copy(Hk2).sub(H0).normalize());BM[b].copy(_mT(_wM1,H0.x,H0.y,H0.z)).multiply(_wM2.makeRotationFromQuaternion(qv)).multiply(_mT(_wM1,-G.H.x,-G.H.y,-G.H.z));
    qv.setFromUnitVectors(_wV1.copy(G.A).sub(G.Hk).normalize(),_wV2.copy(A2).sub(Hk2).normalize());BM[b+1].copy(_mT(_wM1,Hk2.x,Hk2.y,Hk2.z)).multiply(_wM2.makeRotationFromQuaternion(qv)).multiply(_mT(_wM1,-G.Hk.x,-G.Hk.y,-G.Hk.z));
    BM[b+2].copy(_mT(_wM1,A2.x,A2.y,A2.z)).multiply(_wM2.makeRotationY(L.yaw-S2.h)).multiply(_wM2.makeRotationZ(L.pitch)).multiply(_mT(_wM1,-G.A.x,-G.A.y,-G.A.z))});
  // the wings while walking: breathing, lifting with each step, thrown out against the roll for balance, a few clumsy flaps when it stumbles (and now and then for no reason), a tremble; never quite together
  {const dg=Math.PI/180,X=WW;if(!X.stumbleOnly&&Math.random()<X.randomFlap*dt)wFlap=Math.max(wFlap,1+Math.floor(Math.random()*X.flaps));
   if(wFlap>0){const p0=wPh;wPh+=dt*X.flapRate;if(Math.floor(wPh/(2*Math.PI))>Math.floor(p0/(2*Math.PI)))wFlap--}else{wPh+=((Math.round(wPh/(2*Math.PI))*2*Math.PI)-wPh)*Math.min(1,dt*4)}
   wStrT-=dt;if(FOLD.stretchEvery>0&&wStrT<=0){wStr=FOLD.stretchHold;wStrT=FOLD.stretchEvery*(.6+.8*Math.random())}if(wStr>0)wStr-=dt;const wStrE=wStr>0?1:0;if(wSeq>0)wSeq-=dt;
   const env=Math.min(1,wFlap);let step=0;S2.legs.forEach(L=>{if(L.sw)step=Math.max(step,Math.sin(Math.PI*L.t))});
   WGS.forEach((G,k)=>{const sd=k?-1:1,un=1+X.uneven*dr*.6*nz(t*.9,k*3+11),ph=wPh+sd*X.uneven*.6;
     const to=(X.rest-X.droop+X.breath*Math.sin(t*X.breathRate+k*.4)+X.bounce*step+X.balance*S2.roll*sd*-1+env*X.flapStrength*un*(.5-.5*Math.cos(ph))+X.flutter*dr*Math.sin(t*X.flutterRate+k*1.9))*dg;
     const FX=FOLD;let fT=FX.hold>=0?FX.hold:FX.rest-FX.flapOpen*env*(.5-.5*Math.cos(ph))-FX.stepOpen*step-wStrE+FX.uneven*dr*nz(t*.7,k*5+3);if(wSeq>0)fT=wSeq>1.4?1:0;
     fT=Math.max(0,Math.min(wCap(),fT));
     const zt=Math.max(.06,.5-X.springiness),swT=env*X.flapSweep*un*Math.sin(ph)*dg,[aT,sT]=wNear(k,to,swT,G.f),a0=G.a,s0=G.sw,f0=G.f;
     [G.a,G.v]=sprg(G.a,G.v,aT,14,zt,dt);[G.sw,G.swv]=sprg(G.sw,G.swv,sT,12,zt,dt);[G.f,G.fv]=sprg(G.f,G.fv,fT,FX.speed,.7,dt);if(G.f<0){G.f=0;G.fv=0}if(G.f>wCap()){G.f=wCap();G.fv=0}
     if(!wOk(k,G.a,G.sw,G.f)){
       const n1=[G.a,G.sw,G.f],o1=[a0,s0,f0];let done=false;
       for(const m of [[0,1,0],[1,0,0],[1,1,0],[0,0,1],[0,1,1],[1,0,1],[1,1,1]]){const c=n1.map((x,i)=>m[i]?o1[i]:x);if(wOk(k,c[0],c[1],c[2])){if(m[0]){G.a=c[0];G.v=0}if(m[1]){G.sw=c[1];G.swv=0}if(m[2]){G.f=c[2];G.fv=0}done=true;break}}
       if(G.f===f0&&fT!==f0)wBlk++;
       if(!done){const n=wNear(k,a0,s0,f0);G.a=n[0];G.sw=n[1];G.f=f0;G.v=G.swv=G.fv=0}}
     if(sleepK>.001)G.f+=(SLEEP.wingFold-G.f)*sleepK;
     if(FS.k>.001){const F=FLY,ph=FS.ph,aF=beatA(ph),sF=beatSw(ph);
      G.a+=(aF-G.a)*FS.k;G.sw+=(sF-G.sw)*FS.k;G.f+=(0-G.f)*FS.k;G.v=G.swv=G.fv=0}
     setFold(k,G.f);if(FS.k>.001){const J=WJ[k],ph=FS.ph;if(J){
       const [be,bw]=flyBend(ph);flyJoints(J,G.f,be*FS.k,bw*FS.k)}}
     if(sleepK>.001){const sc0=1-G.f*(FOLD.tuck||0);hugU.uWFSc.value[k]=sc0+(SLEEP.feathers-sc0)*sleepK}
     const P=wPiv[k],q=sleepK,SLp=SLEEP,dg2=Math.PI/180,G0=PH.wing;
     P.p.position.set(G0.x,G0.y,G0.z*sd);
     _wQ0.setFromEuler(_wE0.set(sd*G.a,sd*G.sw,0));_wQ1.setFromEuler(_wE1.set(sd*SLp.wingOpen*dg2,sd*SLp.wingSweep*dg2,SLp.wingRoll*dg2));
     P.p.quaternion.copy(_wQ0).slerp(_wQ1,q)})
   hugU.uHug.value=sleepK*SLEEP.hug;hugU.uCurl.value=FS.k*FLY.curl;hugU.uPush.value=FS.k;hugU.uGap.value=SLEEP.hugGap;hugU.uHinge.value.set(PH.wing.x,PH.wing.y,PH.wing.z)}
  // the wattle: where each lobe's top is in the world (preallocated matrices: 0 allocs vs up to 480 Matrix4s/frame!)
  {const X=WAT,dg=Math.PI/180;ck.updateMatrix();const HW=_wHW.copy(ck.matrix).multiply(BM[1]),Rinv=_wRi.extractRotation(HW).invert(),lim=X.limit*dg;
   for(let q=8;q<NB;q++)BM[q].copy(BM[1]);
   WTOP.forEach((T,i)=>{const S=WTS[i],Pw=_wV0.copy(T.p).applyMatrix4(HW),acc=_wV1.set(0,0,0);
     if(S.P&&dt>0){_wV2.copy(Pw).sub(S.P).divideScalar(dt);if(S.v)acc.copy(_wV2).sub(S.v).divideScalar(dt);if(!S.v)S.v=V(0,0,0);S.v.copy(_wV2)}if(!S.P)S.P=V(0,0,0);S.P.copy(Pw);
     acc.clampLength(0,X.weight*4);const g=_wV2.set(0,-X.weight,0).addScaledVector(acc,-X.follow).applyMatrix4(Rinv);
     const g0=_wV3.set(0,-X.weight,0).applyMatrix4(Rinv),tz=X.hang*Math.atan2(g0.x,-g0.y)+(Math.atan2(g.x,-g.y)-Math.atan2(g0.x,-g0.y)),tx=X.side*(-X.hang*Math.atan2(g0.z,-g0.y)-(Math.atan2(g.z,-g.y)-Math.atan2(g0.z,-g0.y)));
     const w=2*Math.PI*X.wobble*(1+X.apart*(i%2?.5:-.5));
     if(wKick>0){S.zv+=X.kick*(4+3*Math.random())*(i%2?1:-1)*.6;S.xv+=X.kick*(3*Math.random()-1.5)}
     [S.z,S.zv]=sprg(S.z,S.zv,Math.max(-lim,Math.min(lim,tz)),w,X.damping,dt);[S.x,S.xv]=sprg(S.x,S.xv,Math.max(-lim,Math.min(lim,tx)),w,X.damping,dt);
     if(Math.abs(S.z)>lim){S.z=Math.sign(S.z)*lim;S.zv*=-.3}if(Math.abs(S.x)>lim){S.x=Math.sign(S.x)*lim;S.xv*=-.3}
     const wi=sleepK*SLEEP.wattleIn,ws=1-.7*wi;let sq=Math.max(.02,1-wi);{const fl=floorU.uFloor.value+SLEEP.wattleRest,pts=wattlePts(T,i);
       _wM3.copy(HW).multiply(_mT(_wM1,T.p.x,T.p.y,T.p.z)).multiply(_wM1.makeRotationZ(S.z)).multiply(_wM1.makeRotationX(S.x));
       for(let g2=0;g2<60&&pts.length;g2++){const sx=ws+(1-sq)*.3*(1-wi);_wMx.copy(_wM3).multiply(_wM1.makeScale(sx,sq,sx));let m=1e9;for(let pi=0;pi<pts.length;pi++){const y=_wPv.copy(pts[pi]).applyMatrix4(_wMx).y;if(y<m)m=y}if(m>=fl||sq<=.05)break;sq*=.96}}
     const sx=ws+(1-sq)*.3*(1-wi);BM[Math.min(NB-1,8+i)].copy(BM[1]).multiply(_mT(_wM1,T.p.x,T.p.y,T.p.z)).multiply(_wM1.makeRotationZ(S.z)).multiply(_wM1.makeRotationX(S.x)).multiply(_wM1.makeScale(sx,sq,sx)).multiply(_mT(_wM1,-T.p.x,-T.p.y,-T.p.z))});
   // the crown: the felt push at its top (minus the head's acceleration, plus a little gravity) leans it; a spring stands it back up
   {const X=COMB,S=CRS,top=CROWN.c,Pw=_wV0.copy(top).applyMatrix4(HW),acc=_wV1.set(0,0,0);if(S.P&&dt>0){_wV2.copy(Pw).sub(S.P).divideScalar(dt);if(S.v)acc.copy(_wV2).sub(S.v).divideScalar(dt);if(!S.v)S.v=V(0,0,0);S.v.copy(_wV2)}if(!S.P)S.P=V(0,0,0);S.P.copy(Pw);
    acc.clampLength(0,400);const f=acc.multiplyScalar(-X.floppy).applyMatrix4(Rinv),G0=80,lim=X.limit*dg;
    let tz=-Math.atan2(f.x,G0),tx=Math.atan2(f.z,G0)+X.lean*dg+SLEEP.crownFlop*dg*sleepK;const w=2*Math.PI*X.wobble;
    if(wKick>0){S.zv+=X.kick*(3*Math.random()-1.5)*2;S.xv+=X.kick*(Math.random()<.5?-1:1)*(3+2*Math.random())}
    [S.z,S.zv]=sprg(S.z,S.zv,Math.max(-lim,Math.min(lim,tz)),w,X.damping,dt);[S.x,S.xv]=sprg(S.x,S.xv,Math.max(-lim,Math.min(lim,tx)),w,X.damping,dt);
    if(Math.abs(S.z)>lim){S.z=Math.sign(S.z)*lim;S.zv*=-.3}if(Math.abs(S.x)>lim){S.x=Math.sign(S.x)*lim;S.xv*=-.3}
    [S.tz,S.tzv]=sprg(S.tz,S.tzv,S.z*X.tips,w*.7,X.damping,dt);[S.tx,S.txv]=sprg(S.tx,S.txv,S.x*X.tips,w*.7,X.damping,dt);
    const B=CROWN.base;BM[13].copy(BM[1]).multiply(_mT(_wM1,B.x,B.y,B.z)).multiply(_wM1.makeRotationZ(S.z)).multiply(_wM1.makeRotationX(S.x)).multiply(_mT(_wM1,-B.x,-B.y,-B.z));
    const c=CROWN.c;BM[14].copy(BM[13]).multiply(_mT(_wM1,c.x,c.y,c.z)).multiply(_wM1.makeRotationZ(S.tz)).multiply(_wM1.makeRotationX(S.tx)).multiply(_mT(_wM1,-c.x,-c.y,-c.z));BM[15].copy(BM[0]).multiply(_mT(_wM1,0,-SLEEP.rumpSag*sleepK,0))}
   wKick=0}
  // the beak: target opening (degrees beyond the locked shape) from clucks, a gasp, panting, chatter and the steps; a quick spring
  {const X=BEAK,K=BKS;let step=0;S2.legs.forEach(L=>{if(L.sw)step=Math.max(step,Math.sin(Math.PI*L.t))});K.c-=dt;if(X.clucksEvery>0&&K.c<=0&&K.n<=0){K.n=Math.max(1,Math.round(X.clucks*(.6+.8*Math.random())));K.t=0;K.c=X.clucksEvery*(.5+Math.random())}
   let to=X.pant*(.5+.5*Math.sin(t*X.pantRate*2*Math.PI))+X.chatter*dr*.5*(1+Math.sin(t*X.chatterRate*2*Math.PI+Math.sin(t*3)))+X.step*step;
   if(K.n>0){K.t+=dt*X.cluckSpeed;const ph=K.t%1;to+=X.cluckOpen*Math.max(0,Math.sin(ph*Math.PI*1.6));if(K.t>=1){K.t-=1;K.n--}}
   if(K.g>0){K.g-=dt;to=Math.max(to,X.gasp)}
   to=to*(1-sleepK)+SLEEP.beakPart*sleepK;   /* v74 (sheet: asleep the beak is just parted, as if breathing) */to=Math.max(-2,Math.min(X.maxOpen,to));[K.a,K.v]=sprg(K.a,K.v,to,X.snap,.55,dt);if(K.a<-2){K.a=-2;K.v=0}if(K.a>X.maxOpen){K.a=X.maxOpen;K.v=0}
   if(JAW)JAW.rotation.z=-K.a*Math.PI/180}
  // the eyes: the mood sets where the lids rest and how big the pupils are; blinks close them; drunk: heavy, uneven, one lid lagging
  {const X=EYEX,E=EYS,ex=X.strength;if(E.sur>0)E.sur-=dt;if(E.ang>0)E.ang-=dt;
   let mood=MOODN[X.mood|0]||'auto';if(mood==='auto')mood=E.sur>0?'surprised':E.ang>0?'angry':'drunk';
   const M=MOODS[mood],C=MOODS.calm;
   E.bt-=dt;if(X.blinkEvery>0&&E.bt<=0){const w=Math.random()<X.wink?(Math.random()<.5?0:1):-1;for(let k=0;k<2;k++)if(w<0||w===k)E.bl[k]=1e-6;
     E.bt=Math.random()<X.doubleBlink?X.blinkTime*2.2:X.blinkEvery*(.4+1.2*Math.random())}
   E.lookT-=dt;if(E.lookT<=0){E.lookTo=(Math.random()*2-1)*X.lookAround;E.lookT=X.lookEvery*(.4+1.2*Math.random())}E.look+=(E.lookTo-E.look)*Math.min(1,dt*18);
   for(let k=0;k<2;k++){const p=E.p[k],un=X.drunkEyes*dr*.35*(k?1:-1)*(.6+.4*nz(t*.4,k*7+2)),rate=Math.min(1,dt*X.moodSpeed*(k?1-X.drunkEyes*.6:1));
     for(let q=0;q<5;q++){let to=C[q]+(M[q]-C[q])*ex;if(q===0)to+=un;p[q]+=(to-p[q])*rate}
     let o=1-(EYEK<0?sleepK:EYEK);if(E.bl[k]>0&&(EYEK<0?sleepK:EYEK)<.5){E.bl[k]+=dt/Math.max(.04,X.blinkTime*(k?1+X.drunkEyes:1));const b=E.bl[k];o=b<.45?1-b/.45:b<.55?0:Math.min(1,(b-.55)/.45);if(b>=1)E.bl[k]=0}
     const up=1.05-2*p[0],lo=-1.05+2*p[1],m=X.meet,hU=m+(Math.max(up,m)-m)*o,hL=m+(Math.min(lo,hU)-m)*o,tt=p[2]*(.3+.7*o);
     lidU[k].uU.value.set(hU,-tt,p[3]);lidU[k].uL.value.set(hL,-tt*.4,p[3]*.6);E.o[k]=o}
   const P0=PH.eye,ps=X.pupils?E.p[0][4]:1;irisU.uR.value.set(P0.pupil*ps/P0.length,P0.pupil*ps*P0.pupilShape/P0.height);irisU.uC.value.set(P0.pupilX+E.look,P0.pupilY)}
  orbStep(t,dt);
  carry.forEach((g,i)=>g.matrix.copy(BM[i]));carry[0].matrix.copy(M0R);ck.updateMatrixWorld(true);cutU.uInvBody.value.copy(carry[0].matrixWorld).invert();hugU.uBodyM.value.copy(carry[0].matrixWorld)}

SLEEP.asleep=1;sleepK=1;
const envAll=()=>HOST.traverse(o=>{const ms=o.material?(Array.isArray(o.material)?o.material:[o.material]):[];ms.forEach(m=>{if(m.isMeshPhysicalMaterial||m.isMeshStandardMaterial)m.envMap=ENV})});envAll();
const rb0=rebuildAll;rebuildAll=function(){rb0();envAll()};
let FPATH=null,LOOKAT=null;
return{group:HOST,floorU,WS,FS,SLEEP,FLY,WALK,flyNow,envAll,ensureBodySync,setPath(f){FPATH=f},setLook(f){LOOKAT=f},eye(v){EYEK=v},head(y,r){HEADY=y;HEADR=r},uneasy(v){UNE=v},eyeFrame(i,P,N){ck.updateMatrix();const Mh=ck.matrix.clone().multiply(BM[1]),e=EYES[i];P.copy(e.c).applyMatrix4(Mh);N.copy(e.n).transformDirection(Mh);HOST.updateMatrix();HOST.matrixWorld.copy(HOST.matrix);HOST.localToWorld(P);N.transformDirection(HOST.matrixWorld)},headFrame(Hp,Fw,Sd){ck.updateMatrix();const Mh=ck.matrix.clone().multiply(BM[1]),a=HEADPIV.clone().applyMatrix4(Mh),b=FACE_TIP.clone().applyMatrix4(Mh);Hp.copy(a).add(b).multiplyScalar(.5);Fw.copy(b).sub(a).normalize();Sd.set(0,0,1).transformDirection(Mh);HOST.updateMatrix();HOST.matrixWorld.copy(HOST.matrix);HOST.localToWorld(Hp);Fw.transformDirection(HOST.matrixWorld);Sd.transformDirection(HOST.matrixWorld)},EYEX,WALK,
  shake(){wKick=1;WS.hrV+=3;WS.hyV+=4},flare(){wSeq=2.8},stumble(){WS.stT=0},
  step(dt){try{HOST.updateMatrixWorld(true);floorU.uHost.value.copy(HOST.matrixWorld);floorU.uHostInv.value.copy(HOST.matrixWorld).invert();walkStep(dt)}catch(e){wErr=String(e&&e.message||e)}},
  setDay(d){day=!!d;theme()},get err(){return wErr},get sleepK(){return sleepK},set sleepK(v){sleepK=v}}

}

