// ---- ANIMA's parts and looks (roadmap A4). Loaded after src/32-creature-body.js. Parts snap to the skin the way 03 seats the chimera's eyes: from inside the body,
// search out along a direction until the skin is found (ANIMA.seat), and turn the part to lie along the skin there (ANIMA.normal).
// Soft parts (comb, wattle, ear, ridge, bulge) are more soft shapes, melted into the body like the chimera's comb and wattle.
// Hard parts (eye, beak, horn, wing, tail, shell, claws) are their own crisp meshes, as the chimera's are, each hung on a bone so it follows the pose.
// Looks: the chimera's glass, its bright rim and its patterns (03's withRim, PATGL and withPat, copied), as paint for any creature.
//
// A part (plain data, in spec.parts):
//   {kind, at, around, fwd, mirror, size, color, ...}   at: where along the spine (0 the tail .. 1 the head); around: degrees round the spine from the top
//   (0 on top, 90 on the right side, 180 underneath); fwd: -1..1 tilts the search towards the tail or the head; mirror: a pair, right and left.
//   Or, for a body that is not a spine (the chimera): p:[x,y,z] a point on the skin, n:[x,y,z] its outward direction, bone: the bone's name.
// ANIMA.creature(spec) builds the whole creature (body in the worker, then the parts) and resolves to {group, mesh, body, parts, rig}.
(function(A){
if(typeof THREE==='undefined')return;
const V=A.V,T3=p=>new THREE.Vector3(p.x,p.y,p.z),P=a=>Array.isArray(a)?V(a[0],a[1],a[2]||0):a;
const D=Math.PI/180;

/* ---------- looks: copied from 03 (glass, rim, patterns) ---------- */
const rimU={uRim:{value:new THREE.Color(1,1,1)},uRimK:{value:.55}};
A.withRim=m=>{const prev=m.onBeforeCompile;m.onBeforeCompile=(sh,r)=>{if(prev)prev(sh,r);Object.assign(sh.uniforms,rimU);sh.fragmentShader=sh.fragmentShader.replace('void main() {','uniform vec3 uRim;uniform float uRimK;\nvoid main() {')
  .replace('#include <dithering_fragment>','float fr=pow(1.0-abs(dot(normalize(normal),normalize(vViewPosition))),3.0);gl_FragColor.rgb+=uRim*fr*uRimK;\n#include <dithering_fragment>')};return m};
// patterns (Ady, 2 Nov): 1..6 and 14 as in 03; uv patterns follow a loft's length (wings, tail, shell)
A.PATGL=`varying vec3 vObj;varying vec2 vUv2;varying float vPw;uniform int uPat;uniform vec3 uPC;uniform float uPS,uPK,uUV,uHasPw,uPW;
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
vec2 vor(vec3 p){vec3 i=floor(p),f=fract(p);float d1=8.,d2=8.;for(int z=-1;z<=1;z++)for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec3 g=vec3(float(x),float(y),float(z));vec3 o=vec3(h3(i+g),h3(i+g+17.1),h3(i+g+31.7));float d=length(g+o-f);if(d<d1){d2=d1;d1=d;}else if(d<d2){d2=d;}}return vec2(d1,d2);}
float patMask(){if(uPat==0)return 0.;vec3 p=vObj*uPS;float m=0.;
 if(uUV>.5){float u=vUv2.x*uPS*18.,v=vUv2.y,k=floor(2.+uPS*3.);
  if(uPat==1)m=smoothstep(.55,.62,fract(u));
  else if(uPat==2)m=smoothstep(.45,.52,fract(v*k));
  else if(uPat==3)m=smoothstep(.45,.52,fract(u*.5+abs(fract(v*k)-.5)*1.4));
  else if(uPat==4){vec2 d=vor(vec3(u*.6,v*k*2.,0.));m=1.-smoothstep(.22,.28,d.x);}
  else if(uPat==5)m=smoothstep(.5,.6,n3(p*.8)+.5*n3(p*2.)-.25);
  else if(uPat==6)m=step(fract(u*.5),abs(fract(v*k)-.5)*2.);}
 else{
  if(uPat==1){vec2 d=vor(p*1.4);m=1.-smoothstep(.18,.24,d.x);}
  else if(uPat==2)m=smoothstep(.45,.55,fract(p.x*.55+.25*sin(p.y*1.3)+.15*sin(p.z*2.)));
  else if(uPat==3){vec2 d=vor(p*1.2);m=1.-smoothstep(.04,.09,d.y-d.x);}
  else if(uPat==4)m=step(.86,h3(floor(p*5.)));
  else if(uPat==5){vec2 d=vor(p*1.1);m=1.-smoothstep(.15,.3,abs(fract(d.x*3.5)-.5)*2.);}
  else if(uPat==6)m=smoothstep(.52,.62,n3(p*.7)+.5*n3(p*1.7)-.25);
  else if(uPat==14){float c=p.x*1.1+sin(p.y*1.7)*.35+(n3(p)-.5)*.9;float w=uPW*(.2+1.6*n3(vec3(p.x*.2,p.y*1.1,p.z*.3)+5.));m=1.-smoothstep(w*.7,w,abs(fract(c+.5)-.5));}}
 return m;}`;
A.PATTERNS={none:0,cells:1,bands:2,scales:3,flecks:4,rings:5,mottle:6,tiger:14};   // names for the maker page; uv patterns (on wings, tail, shell) read 1..6 their own way
A.withPat=(m,U)=>{const prev=m.onBeforeCompile;m.onBeforeCompile=(sh,r)=>{if(prev)prev(sh,r);Object.assign(sh.uniforms,U);
  sh.vertexShader=sh.vertexShader.replace('void main() {','attribute vec2 auv;attribute float pmask;varying vec3 vObj;varying vec2 vUv2;varying float vPw;\nvoid main() {vObj=position;vUv2=auv;vPw=pmask;');
  sh.fragmentShader=sh.fragmentShader.replace('void main() {',A.PATGL+'\nvoid main() {').replace('#include <color_fragment>','#include <color_fragment>\n{float pm=patMask()*uPK*(uHasPw>.5?vPw:1.);diffuseColor.rgb=mix(diffuseColor.rgb,uPC,clamp(pm,0.,1.));}')};return m};
// a look: the chimera's material (03's mkM: white clearcoat glass-like, the rim) with a colour and a pattern
let LN=0;
// glass, shine and reflect as the chimera's COL (glass 1, shine .63, reflect 2: 03's applyCol): see-through glass that takes its colour faintly
A.look=function(o={}){const gl=o.glass==null?1:o.glass,m=new THREE.MeshPhysicalMaterial({color:new THREE.Color(o.color||'#ffffff'),metalness:0,roughness:1-(o.shine==null?.63:o.shine),clearcoat:1,clearcoatRoughness:.03,envMapIntensity:o.reflect==null?2:o.reflect,specularIntensity:1,side:THREE.DoubleSide,vertexColors:!!o.vertexColors,transmission:gl,thickness:3,ior:1.45});
  const pat=typeof o.pat==='string'?(A.PATTERNS[o.pat]||0):(o.pat||0);
  const U={uPat:{value:pat},uPC:{value:new THREE.Color(o.patColor||'#000000')},uPS:{value:o.patScale==null?.5:o.patScale},uPK:{value:o.patStrength==null?1:o.patStrength},uUV:{value:o.uv?1:0},uHasPw:{value:o.vertexColors?1:0},uPW:{value:o.patWidth==null?.2:o.patWidth}};
  A.withRim(m);A.withPat(m,U);m.customProgramCacheKey=()=>'anima'+(o.uv?'u':'')+(o.vertexColors?'v':'');m.userData.pat=U;return m};
A.setDay=d=>{rimU.uRim.value.set(d?0x000000:0xffffff);rimU.uRimK.value=d?.35:.55};

/* ---------- where a part sits ---------- */
// one placement per side: the skin point q, its outward direction n, the spine's frame there, the bone that carries it
A.place=function(b,part){const out=[],sides=part.mirror?[1,-1]:[1];
  if(part.p){for(const s of sides){const p=P(part.p),n=A.norm(P(part.n||[0,1,0]));out.push({q:V(p.x,p.y,p.z*s),n:V(n.x,n.y,n.z*s),fr:{X:V(1,0,0),Y:V(0,1,0),Z:V(0,0,s)},bone:b.index[part.bone]||0,s})}return out}
  const t=part.at==null?.5:Math.max(0,Math.min(1,part.at)),S=A.spineAt(b,t),skin=b.skin||(b.skin=A.group(b.F.filter(f=>!f.sub)));
  for(const s of sides){const a=(part.around||0)*D*s,f=part.fwd||0,fr=S.fr;
    let d=A.norm(A.add(A.add(A.mul(fr.Y,Math.cos(a)*(1-Math.abs(f))),A.mul(fr.Z,Math.sin(a)*(1-Math.abs(f)))),A.mul(fr.X,f)));
    const q=A.seat(skin,S.p,d,3*Math.max(S.h,S.w)+8),n=A.normal(skin,q);out.push({q,n,fr:{X:fr.X,Y:fr.Y,Z:A.mul(fr.Z,s)},bone:S.bone,s,d})}
  return out};
const basis=(Y,X0)=>{const Yn=A.norm(Y);let X=A.sub(X0,A.mul(Yn,A.dot(X0,Yn)));if(A.len(X)<1e-4)X=V(1,0,0);X=A.norm(X);const Z=A.cross(X,Yn);return [X.x,Yn.x,Z.x,X.y,Yn.y,Z.y,X.z,Yn.z,Z.z]};

/* ---------- soft parts: more soft shapes in the field ---------- */
A.SOFT={
  comb(b,pt,o,add){const sz=o.size||1,lobes=o.lobes==null?7:o.lobes,c=A.adds(pt.q,pt.n,.5*sz);add(A.ell(c,V(1.4*sz,1.1*sz,.3*sz),.5,0,0,basis(pt.n,pt.fr.X)));
    for(let i=0;i<lobes;i++){const u=lobes>1?i/(lobes-1)-.5:0,a=u*(o.spread||200)*D,dir=A.norm(A.add(A.mul(pt.n,Math.cos(a)),A.mul(pt.fr.X,Math.sin(a))));add(A.ell(A.adds(c,dir,1.3*sz),V(.45*sz,.45*sz,.3*sz),.3))}},
  wattle(b,pt,o,add){const sz=o.size||1;for(const z of[-1,1]){const top=A.adds(pt.q,pt.fr.Z,z*.45*sz),c=A.adds(top,pt.fr.Y,-1.1*sz);add(A.ell(c,V(.5*sz,1.2*sz,.35*sz),.6))}},
  ear(b,pt,o,add){const sz=o.size||1,n=A.norm(A.add(pt.n,A.mul(pt.fr.Y,o.lift==null?.6:o.lift)));add(A.ell(A.adds(pt.q,n,.9*sz),V(.45*sz,1.1*sz,.14*sz),.4,0,0,basis(n,pt.fr.X)))},
  ridge(b,pt,o,add){const sz=o.size||1,k=o.count||6,t0=o.at==null?.3:o.at,t1=o.to==null?.7:o.to,skin=b.skin;
    for(let i=0;i<k;i++){const t=t0+(t1-t0)*(k>1?i/(k-1):.5),S=A.spineAt(b,t),q=A.seat(skin,S.p,S.fr.Y,3*Math.max(S.h,S.w)+8),h=sz*(.7+.3*Math.sin(Math.PI*(k>1?i/(k-1):.5)));
      add(A.cone(A.adds(q,S.fr.Y,-.3),A.adds(A.adds(q,S.fr.Y,h),S.fr.X,-.35*h),.35*sz,.05,.3),S.bone)}},
  bulge(b,pt,o,add){const sz=o.size||1;add(A.ell(A.adds(pt.q,pt.n,-.3*sz),V(1.2*sz,sz,1.1*sz),.8))}};
// soft parts go in before the body is meshed
A.addSoftParts=function(b){for(const part of b.spec.parts||[]){const fn=A.SOFT[part.kind];if(!fn)continue;
  for(const pt of A.place(b,part)){const tag=part.tag||part.kind;fn(b,pt,part,(f,bone)=>{f.tag=tag;f.bone=bone==null?pt.bone:bone;b.F.push(f)})}}
  if(b.spec.colors)for(const k in b.spec.colors)b.opts.paint.colors[k]=b.spec.colors[k];
  const soft=(b.spec.parts||[]).some(p=>A.SOFT[p.kind]);delete b.skin;if(soft||!b.opts.lo)A.bounds(b);return b};

/* ---------- hard parts: crisp meshes, each on a bone ---------- */
const mat=(part,def,uv)=>A.look({color:part.color||def,pat:part.pat,patColor:part.patColor,patScale:part.patScale,patWidth:part.patWidth,glass:part.glass,shine:part.shine,reflect:part.reflect,uv});
A.HARD={
  eye(b,pt,o){const s=o.size||.6,g=new THREE.Group(),c=A.adds(pt.q,pt.n,-.25*s);
    const bead=new THREE.Mesh(new THREE.SphereGeometry(s,24,16),A.withRim(new THREE.MeshPhysicalMaterial({color:new THREE.Color(o.color||'#ffffff'),roughness:0,clearcoat:1,envMapIntensity:1.6})));bead.position.copy(T3(c));
    const core=new THREE.Mesh(new THREE.SphereGeometry(s*.55,16,12),new THREE.MeshBasicMaterial({color:new THREE.Color(o.pupil||'#000000')}));core.position.copy(T3(A.adds(c,pt.n,s*.55)));
    g.add(bead,core);g.userData.blink={center:T3(c),n:T3(pt.n)};return [g]},
  beak(b,pt,o){const len=o.length||4,pitch=o.pitch==null?-8:o.pitch,hook=o.hook==null?90:o.hook,hs=o.hookStart==null?.3:o.hookStart,base=o.base||.9,wid=o.width||1,X=pt.fr.X,Y=pt.fr.Y;
    const line=(S,L,p,h,N=20)=>{const pts=[T3(S)];let x=0,y=0;for(let i=1;i<=N;i++){const t=i/N,u=Math.max(0,Math.min(1,(t-hs)/Math.max(.01,1-hs))),a=(p-h*u*u*(3-2*u))*D;x+=Math.cos(a)*L/N;y+=Math.sin(a)*L/N;pts.push(T3(A.adds(A.adds(S,X,x),Y,y)))}return pts};
    const S=A.adds(pt.q,X,-.4*base),up=A.loft(line(S,len,pitch,hook),[base,base*.85,base*.6,base*.3,.03],{n:48,m:20,hint:T3(pt.fr.Z),sz:()=>wid});
    const out=[new THREE.Mesh(up,mat(o,'#000000'))];
    if(o.lower!==0){const S2=A.adds(S,Y,-base*.7),lo=A.loft(line(S2,len*(o.lower||.6),pitch-(o.open||6),hook*.2),[base*.7,base*.5,base*.25,.03],{n:32,m:16,hint:T3(pt.fr.Z),sz:()=>wid*.85});out.push(new THREE.Mesh(lo,mat(o,'#000000')))}return out},
  horn(b,pt,o){const L=o.length||3,r=o.size||.5,X=pt.fr.X,Y=pt.fr.Y,curl=o.curl==null?.4:o.curl;
    const pts=[A.adds(pt.q,pt.n,-.3),A.adds(A.adds(pt.q,pt.n,L*.45),Y,L*.15),A.adds(A.adds(A.adds(pt.q,pt.n,L*.8),X,-L*curl*.6),Y,L*.35),A.adds(A.adds(A.adds(pt.q,pt.n,L),X,-L*curl),Y,L*.4)].map(T3);
    return [new THREE.Mesh(A.loft(pts,[r,r*.75,r*.4,.02],{n:32,m:16}),mat(o,'#000000'))]},
  shell(b,pt,o){const sz=o.size||5,gr=o.growth||.186,turns=o.turns||4,aEnd=(o.mouth==null?-22:o.mouth)*D,T=turns*2*Math.PI,pts=[],rad=[],N=300,c=A.adds(pt.q,pt.n,sz*.35);
    for(let i=0;i<=N;i++){const u=i/N,a=aEnd+T*(1-u),R=sz*Math.exp(-gr*(a-aEnd));pts.push(new THREE.Vector3(c.x+R*Math.cos(a),c.y+R*Math.sin(a),c.z));rad.push(R*(o.tube||.58)*(1+.05*Math.sin(u*90*2*Math.PI)))}
    return [new THREE.Mesh(A.loft(pts,rad,{n:600,m:36,open1:true,sz:()=>o.width||.6}),mat(o,'#9900ff',true))]},
  tail(b,pt,o){const k=o.feathers||9,L=o.length||5,W=o.width||.9,spread=(o.spread==null?70:o.spread)*D,lift=(o.lift==null?15:o.lift)*D,out=[];
    for(let i=0;i<k;i++){const u=k>1?i/(k-1)-.5:0,a=u*spread,back=A.mul(pt.fr.X,-1),dir=A.norm(A.add(A.add(A.mul(back,Math.cos(a)),A.mul(pt.fr.Z,Math.sin(a))),A.mul(pt.fr.Y,Math.sin(lift))));
      const wide=A.norm(A.cross(pt.fr.Y,dir)),g=A.blade(A.feather(L*(1-.25*Math.abs(u)*2*(o.taper==null?.5:o.taper)),W),.12);A.placeBlade(g,T3(A.adds(A.adds(pt.q,pt.fr.Y,i*.01),dir,-.6)),T3(dir),T3(wide),.02);out.push(new THREE.Mesh(g,mat(o,'#000000',true)))}
    const grp=new THREE.Group();out.forEach(m=>grp.add(m));grp.userData.tail=true;return [grp]},
  // wings: an arm out to the side, secondaries along its inner half and primaries fanning from the wrist. Two joints (shoulder, wrist) for motion
  wing(b,pt,o){const span=o.span||10,chord=o.chord||3.2,np=o.primaries||9,ns=o.secondaries||8,X=pt.fr.X,Z=pt.fr.Z,Y=pt.fr.Y,s=pt.s;
    const root=new THREE.Group(),wrist=new THREE.Group(),rootP=pt.q,wristP=A.adds(rootP,Z,span*.45);root.position.copy(T3(rootP));wrist.position.copy(T3(A.sub(wristP,rootP)));root.add(wrist);
    const put=(grp,origin,g)=>{g.translate(-origin.x,-origin.y,-origin.z);grp.add(new THREE.Mesh(g,mat(o,'#000000',true)))};
    for(let i=0;i<ns;i++){const u=ns>1?i/(ns-1):0,p0=A.adds(A.adds(rootP,Z,span*(.05+.42*u)),Y,.02*i),dir=A.norm(A.add(A.mul(X,-1),A.mul(Z,.08))),g=A.blade(A.feather(chord*(.85+.2*u),chord*.28),.1);
      A.placeBlade(g,T3(A.adds(p0,dir,-.3)),T3(dir),T3(Z),-.01);put(root,rootP,g)}
    for(let i=0;i<np;i++){const u=np>1?i/(np-1):0,p0=A.adds(A.adds(wristP,Z,span*.5*u*.35),Y,.03+.02*i),dir=A.norm(A.add(A.mul(X,-(1-u*.75)),A.mul(Z,.25+u*.9))),g=A.blade(A.feather(chord*(1.05+u*.7),chord*.26,o.notch==null?.06:o.notch),.1);
      A.placeBlade(g,T3(A.adds(p0,dir,-.3)),T3(dir),T3(A.norm(A.cross(dir,Y))),-.015);put(wrist,wristP,g)}
    // a soft covert over the arm, so the wing has a leading edge
    const arm=A.loft([rootP,A.adds(A.adds(rootP,Z,span*.25),X,.2),wristP,A.adds(A.adds(wristP,Z,span*.18),X,-.3)].map(T3),[.45,.4,.3,.1],{n:24,m:12});arm.translate(-rootP.x,-rootP.y,-rootP.z);root.add(new THREE.Mesh(arm,mat(o,'#000000')));
    root.userData.wing={side:s,span,wrist};return [root]},
  claws(b,pt,o){const out=[],rig=b.rig;
    for(const leg of rig.legs.concat(rig.arms)){if(!leg.claws&&!o.all)continue;const last=b.bones[leg.bones[leg.bones.length-1]],d=A.norm(A.sub(last.tail,last.head)),p=last.tail,L=o.length||.8,r=o.size||.2;
      const pts=[A.adds(p,d,-.1),A.add(A.adds(p,d,L*.55),V(0,-L*.15,0)),A.add(A.adds(p,d,L),V(0,-L*.5,0))].map(T3);const m=new THREE.Mesh(A.loft(pts,[r,r*.6,.01],{n:12,m:10,hint:new THREE.Vector3(0,1,0)}),mat(o,'#000000'));m.userData.bone=leg.bones[leg.bones.length-1];out.push(m)}
    return out}};
// default places for each kind, so a part can be added with just its kind
A.PART_DEFAULTS={eye:{at:.97,around:62,fwd:.25,mirror:true,size:.5},beak:{at:1,fwd:1,length:3.5},comb:{at:.97,around:0,size:.9},wattle:{at:.97,around:180,fwd:.4,size:.7},
  ear:{at:.94,around:40,mirror:true,size:1.2},horn:{at:.96,around:30,mirror:true,length:3,size:.45},ridge:{at:.25,to:.75,count:6,size:1},bulge:{at:.5,around:180,size:1.5},
  shell:{at:.4,around:0,size:5},tail:{at:0,fwd:-1,feathers:9,length:5},wing:{at:.62,around:62,mirror:true,span:10,chord:3},claws:{}};
A.part=(kind,o)=>Object.assign({kind},A.PART_DEFAULTS[kind]||{},o||{});

/* ---------- the whole creature ---------- */
// a body: a spine creature (ANIMA.body), or one of FAUNA's own bodies (spec.from, the chimera), then its soft parts
A.bodyOf=function(spec){const own=spec.from&&typeof FAUNA!=='undefined'&&FAUNA[spec.from]&&FAUNA[spec.from].makerBody;const b=own?FAUNA[spec.from].makerBody(spec):A.body(spec);b.spec=spec;return A.addSoftParts(b)};
// hang the hard parts on the posable mesh's bones
A.dress=function(c){const b=c.body,bones=c.mesh.skeleton.bones,parts={eyes:[],wings:[],tails:[],all:[]};
  const hang=(obj,bi)=>{const h=b.bones[bi].head;obj.position.sub(new THREE.Vector3(h.x,h.y,h.z));bones[bi].add(obj);parts.all.push(obj)};
  for(const part of c.spec.parts||[]){const fn=A.HARD[part.kind];if(!fn)continue;
    if(part.kind==='claws'){for(const m of fn(b,null,part))hang(m,m.userData.bone);continue}
    for(const pt of A.place(b,part))for(const obj of fn(b,pt,part)){hang(obj,part.bone!=null&&b.index[part.bone]!=null?b.index[part.bone]:pt.bone);
      if(part.kind==='eye')parts.eyes.push(obj);if(obj.userData.wing)parts.wings.push(obj);if(obj.userData.tail)parts.tails.push(obj)}}
  return parts};
A.creature=async function(spec,o={}){const b=A.bodyOf(spec),built=await A.build(b.F,o.h?A.coarse(b.opts,o.h):b.opts);
  const look=Object.assign({vertexColors:true,pat:0,patScale:.54,patWidth:.2,patColor:'#000000'},spec.look||{});look.vertexColors=true;
  const mesh=A.skin(built,b.bones,A.look(look)),group=new THREE.Group();group.add(mesh);
  const c={spec,body:b,built,mesh,group,rig:b.rig};c.parts=A.dress(c);mesh.frustumCulled=false;return c};
A.dispose=function(c){c.group.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>m.dispose())})};
})(ANIMA);
