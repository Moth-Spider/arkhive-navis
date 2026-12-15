// ---- FAUNA: the creature maker's starting points (roadmap A2 onwards). Each is a recipe that ANIMA (src/31-creature-maths.js) turns into a body.
// For now one: Ady's chimera, its melted body made the same way 03 makes it, so the maker starts from her creature exactly. 03 stays the source of truth:
// the values below are copied line for line from src/03-chimera-model.js (PH, MOUTH and the body colours, all LOCKED, Ady's), and npm run ref:chimera
// checks that this copy still makes the same body as 03, number for number. If 03 changes, copy its values again here.
// The maker's chimera is only a starting point for new creatures; it never replaces the chimera in the sea.
var FAUNA=(function(){
const A=ANIMA,V=A.V;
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
var MOUTH={wrap:149,shell:.05,lowerWrap:136,lowerShell:1,solidTip:1,size:.67,depth:2.12,height:.78,width:.81,forward:0,up:-.08};/* the beaks and the mouth: LOCKED, Ady's values (3 Nov 2026) */
const COL={body:'#ffffff',head:'#ff0000',comb:'#000000',wattle:'#000000',legs:'#000000',softBlend:1};   // the melted body's colours (03's COL, LOCKED, Ady's)
// the chimera's soft shapes: 03's buildF(), step for step, with the same sums. Returns the shapes and the places the crisp parts hang from.
function chimeraField(PH,MOUTH){const F=[],FEET=[],EYES=[],WTOP=[],LEGR=[{},{}],CROWN={};let TAG='body',BONE=0,HEADPIV,MOUTHC=null;const NB=16;
const ell=(c,r,k=1,rz=0,ry=0,m=null,sub=false)=>F.push(A.ell(c,r,k,rz,ry,m,sub,TAG,BONE)),cone=(a,b,r1,r2,k=.6)=>F.push(A.cone(a,b,r1,r2,k,TAG,BONE));
const add=A.add,adds=A.adds,H=PH.head;
// the torso: breast forward and full, the back running under the shell
{const Bd=PH.body,dg=Math.PI/180;
ell(V(Bd.x,Bd.y,0),V(Bd.length,Bd.height,Bd.width),Bd.blend,Bd.tilt*dg);
ell(V(Bd.breastX,Bd.breastY,0),V(Bd.breast,Bd.breast,Bd.breastWidth),Bd.breastBlend);
ell(V(Bd.backX,Bd.backY,0),V(Bd.backLength,Bd.backHeight,Bd.backWidth),Bd.backBlend,Bd.backTilt*dg);
if(Bd.belly>0)ell(V(Bd.x+Bd.bellyX,Bd.y-Bd.height*Bd.bellyDrop,0),V(Bd.belly*1.6,Bd.belly,Bd.belly*1.1),1.0);
if(Bd.hips>0)for(const s of[1,-1])ell(V(Bd.x+Bd.hipsX,Bd.y-.6,s*Bd.width*.75),V(Bd.hips*1.3,Bd.hips,Bd.hips*.8),1.0);
if(Bd.rump>0)ell(V(Bd.rumpX,Bd.rumpY,0),V(Bd.rump*1.2,Bd.rump,Bd.rump*1.05),1.2);
if(Bd.shoulders>0)for(const s of[1,-1])ell(V(Bd.shouldersX,Bd.shouldersY,s*Bd.width*.6),V(Bd.shoulders*1.4,Bd.shoulders,Bd.shoulders*.8),1.0);
if(Bd.keel>0)ell(V(Bd.keelX,Bd.y-Bd.height*.55,0),V(Bd.keel*1.6,Bd.keel,Bd.keel*.55),1.0);
if(Bd.underTail>0)ell(V(Bd.rumpX+.8,Bd.rumpY-Bd.underTail*1.2,0),V(Bd.underTail*1.3,Bd.underTail,Bd.underTail*.9),1.0)}
// the neck rising forward out of the shell's mouth, a short thick curve, into the head
{const N=PH.neck,a=V(N.x,N.y,0),b=V(H.x+N.endX,H.y+N.endY,0);HEADPIV=V(H.x+N.endX,H.y+N.endY,0);const d=A.sub(b,a),pr=A.norm(V(-d.y,d.x,0)),M=adds(A.mul(add(a,b),.5),pr,N.curve);
  cone(a,M,N.base,N.middle,N.blend);cone(M,b,N.middle,N.top,N.blend);
  if(N.crop>0){const c=adds(A.lerp(a,b,N.cropAt),pr,-N.cropDrop*N.middle);ell(c,V(N.crop*1.2,N.crop,N.crop*.9),.8)}
  if(N.nape>0){const c=adds(A.lerp(a,b,.55),pr,N.middle*.7);ell(c,V(N.nape*1.6,N.nape*.7,N.nape*.8),.8,Math.atan2(d.y,d.x))}}
// the head: the skull, the face drawing forward into the beak, and the optional crown, brow, cheeks, chin and nape
TAG='head';BONE=1;const h0=F.length,tl=H.tilt*Math.PI/180;
ell(V(H.x,H.y,0),V(H.length,H.height,H.width),H.blend,tl);
const fa=V(H.x+1.3*H.length/2.4,H.y-.1,0),fb=add(fa,V(H.face,H.faceDrop,0));cone(fa,fb,H.faceThick,H.faceTip,H.faceBlend);
if(H.crown>0)ell(V(H.x+H.crownX,H.y+H.height*H.crownY,0),V(H.length*.8*H.crown,H.height*.5*H.crown,H.width*.85*H.crown),.8,tl);
if(H.brow>0)for(const s of[1,-1])ell(V(H.x+H.length*H.browX,H.y+H.height*H.browY,s*H.width*H.browOut),V(H.length*.42*H.brow,H.height*.22*H.brow,H.width*.3*H.brow),H.browBlend,tl+H.browTilt*Math.PI/180);
if(H.cheeks>0)for(const s of[1,-1])ell(V(H.x+H.cheekX,H.y+H.height*H.cheekY,s*H.width*H.cheekOut),V(H.length*.5*H.cheeks,H.height*.45*H.cheeks,H.width*.5*H.cheeks),H.cheekBlend);
if(H.chin>0)ell(V(H.x+H.chinX,H.y+H.height*H.chinY,0),V(H.length*.6*H.chin,H.height*.55*H.chin,H.width*.7*H.chin),.7);
if(H.nape>0)ell(V(H.x+H.length*H.napeX,H.y+H.napeY,0),V(H.length*.6*H.nape,H.height*.7*H.nape,H.width*.85*H.nape),.9);
if(H.bridge>0)cone(V(H.x+H.length*.3,H.y+H.height*H.bridgeY,0),V(fb.x-.2,fb.y+H.faceTip*.5,0),H.bridge*.6,H.bridge*.35,.5);
if(H.jowls>0)for(const s of[1,-1])ell(V(H.x+H.jowlX,H.y-H.height*.75,s*H.width*.4),V(H.length*.35*H.jowls,H.height*.4*H.jowls,H.width*.35*H.jowls),.6);
if(H.temple>0)for(const s of[1,-1])ell(V(H.x-H.length*.25,H.y+H.height*.2,s*H.width*.6),V(H.length*.4*H.temple,H.height*.4*H.temple,H.width*.3*H.temple),.6);
const headF=A.group(F.slice(h0)),FACE_TIP=fb;
if(MOUTH.size>.02){const Bk=PH.beak,M=MOUTH,S0=add(fb,V(Bk.x,Bk.y,0)),rx=M.depth*.5*M.size,cy=S0.y-Bk.gap*.5+M.up;let fx=fb.x;while(fx<fb.x+4&&headF.fn(V(fx,cy,0))<0)fx+=.04;   /* fx: where the face's front is at the mouth's height */
  const c=V(fx+.2+M.forward-rx,cy,0);
  ell(c,V(rx,M.height*M.size,M.width*M.size),.25,0,0,null,true);MOUTHC=c}
if(H.dish>0)for(const s of[1,-1])ell(V(H.x+H.dishX,H.y,s*H.width*1.02),V(H.length*.35,H.height*.3,H.width*.18*H.dish),.5,0,0,null,true);
// the comb: a blade on the crown with a row of rounded lobes along its edge
TAG='comb';BONE=13;{const C=PH.comb,c=V(H.x+C.x,H.y+C.y,0),tr=C.tilt*Math.PI/180;CROWN.base=V(c.x,H.y+H.height*.85,0);CROWN.c=c;
  ell(c,V(C.length,C.height,C.thick),C.blend,tr);
  if(C.stalk>0)cone(V(H.x+C.x*.5,H.y+H.height*.6,0),c,C.stalk,C.stalk*.8,C.stalkBlend);
  for(let i=0;i<C.lobes;i++){const u=C.lobes>1?i/(C.lobes-1):.5,a=(-C.spread/2+C.spread*u)*Math.PI/180-tr,bell=Math.sin(Math.PI*(C.lobes>1?u:.5));
    const r=C.lobeSize*(1-C.lobeTaper+C.lobeTaper*bell);BONE=14;ell(add(c,V(Math.sin(a)*C.reach,Math.cos(a)*C.reach,0)),V(r,r,C.thick),.35);BONE=13}}BONE=1;
// the wattle: lobes hanging from under the beak, their tops level, each turned a little more (fan), each a little shorter
TAG='wattle';{const W=PH.wattle;
  for(let i=0;i<W.lobes;i++){const L=W.length*Math.pow(1-W.shorter,i),a=(W.swing+W.fan*i)*Math.PI/180,ax=V(-Math.sin(a),Math.cos(a),0),
    top=V(H.x+W.x+W.spacing*i,H.y+W.y,W.lobes>1?W.spread*(i/(W.lobes-1)-.5):0),c=adds(top,ax,-L);BONE=Math.min(NB-1,8+i);WTOP.push({p:top,L});
    const lo=add(adds(c,ax,-L*.25),V(W.curl*L*.3,0,0)),up=adds(c,ax,L*.35);
    ell(lo,V(W.width,L*.75,W.thick),W.blend,a+W.curl*.4);ell(up,V(W.width*(1-.7*W.tear),L*.6,W.thick*(1-.3*W.tear)),.4,a)}BONE=1}
// the tail's root at the back of the body, coming out from under the back of the shell: the rump, its own bone so it can sag asleep
TAG='body';BONE=15;ell(V(-6.6,9.6,0),V(2.4,1.7,1.5),1.2,.35);BONE=0;
// the legs: a full feathered thigh (drumstick) into a hock joint, a slender scaly shank, three toes forward and one back; the near leg set back by stance
{const Lg=PH.leg,dg=Math.PI/180;
for(const [s,dx] of [[1,0],[-1,Lg.stance]]){const z=Lg.apart*s,X=Lg.x+dx,b0=s>0?2:5;TAG='body';BONE=0;
  ell(V(X,Lg.thighY,z),V(Lg.thighLen,Lg.thighH,Lg.thighW),Lg.thighBlend,Lg.thighTilt*dg);TAG='legs';BONE=b0;
  const Hk=V(X+Lg.hockX,Lg.hockY,z*.95);cone(V(X-.7,Lg.thighY-.5,z),Hk,Lg.drum,Lg.drumLow,.5);
  ell(Hk,V(Lg.hock,Lg.hock,Lg.hock*.9),.25);BONE=b0+1;
  const Af=V(X+Lg.footX,Lg.footY,z*.9);cone(Hk,add(Af,V(0,.13,0)),Lg.shank,Lg.shankLow,.25);
  LEGR[s>0?0:1]={H:V(X-.7,Lg.thighY-.5,z),Hk,A:Af,s};BONE=b0+2;ell(Af,V(Lg.pad,Lg.pad*.75,Lg.pad*.88),.2);
  for(let i=0;i<Lg.toes;i++){const u=Lg.toes>1?i/(Lg.toes-1)*2-1:0,a=u*Lg.toeSpread*dg,d=A.norm(V(Math.cos(a),0,Math.sin(a)*s)),L=u?Lg.sideToe:Lg.toeLen;
    const j1=add(adds(Af,d,L*.55),V(0,-Lg.toeDrop*.6)),j2=add(adds(Af,d,L),V(0,-Lg.toeDrop));
    cone(Af,j1,Lg.toeThick,Lg.toeThick*.85,Lg.toeBlend);cone(j1,j2,Lg.toeThick*.85,Lg.toeThick*.67,Lg.toeBlend);FEET.push([j2,d])}
  if(Lg.hindToe>0){const h=add(Af,V(-Lg.hindToe,-.3,.12*s));cone(Af,h,Lg.toeThick*.9,Lg.toeThick*.67,Lg.toeBlend);FEET.push([h,A.norm(V(-1,0,.1*s))])}}}
// the eyes: each set INTO the head. find where the head's skin is (ANIMA.seat), turn the eye to lie along it (ANIMA.normal), and carve a socket for it
TAG='head';BONE=1;const E=PH.eye;
for(const s of[1,-1]){const q=A.seat(headF,V(H.x+E.forward,H.y+E.up,0),V(0,0,s),H.width*1.6),n=A.normal(headF,q);
  const X=A.norm(adds(V(1,0,0),n,-n.x)),Y=A.cross(n,X);
  const ct=Math.cos(E.tilt),st=Math.sin(E.tilt),X2=adds(A.mul(X,ct),Y,st),Y2=adds(A.mul(Y,ct),X,-st);
  const T=E.depth,c=adds(q,n,-(T+E.sink)),m=[X2.x,Y2.x,n.x,X2.y,Y2.y,n.y,X2.z,Y2.z,n.z];   /* the eye's frame, turned into it (03's Matrix3 of the basis, transposed) */
  EYES.push({c,n,X:X2,Y:Y2,T});
  if(E.rim>0)ell(c,V(E.length*(1+E.rimWidth),E.height*(1+E.rimWidth*1.6),T+.14*E.rim),.3,0,0,m);
  ell(c,V(E.length*1.04,E.height*1.08,Math.max(T*1.05,T+.14*E.rim+.06)),Math.max(.02,E.socket),0,0,m,true);
  if(E.lidTop>0)ell(adds(c,Y2,E.height*(2.05-1.05*E.lidTop)),V(E.length*1.12,E.height,T+E.lidThick),.15,0,0,m);
  if(E.lidBottom>0)ell(adds(c,Y2,-E.height*(2.05-1.05*E.lidBottom)),V(E.length*1.12,E.height,T+E.lidThick),.15,0,0,m)}
return {F,FEET,EYES,WTOP,LEGR,CROWN,HEADPIV,FACE_TIP,MOUTHC,headF}}
const chimera={name:'chimera',by:'ekabo donyi ezhava',PH,MOUTH,COL,
  grid:{lo:[-9.6,-.4,-4.6],hi:[16.4,17.6,4.6],h:.12},   // 03's surface box and step (GEO 0)
  field(){return chimeraField(PH,MOUTH)},
  // the options for ANIMA.mesh / ANIMA.build: a step of h (.12 is 03's; bigger is coarser and quicker, for dragging)
  opts(h){return Object.assign({},this.grid,{h:h||this.grid.h,paint:{colors:{body:COL.body,head:COL.head,comb:COL.comb,wattle:COL.wattle,legs:COL.legs},blend:COL.softBlend,nb:16,maskTags:['body','head']}})}};
// sketches for the spine and limbs (A3): rough first creatures to test the layout, the bones and the weights on, not finished looks.
// Same units as the chimera (it is about 25 long): x forward, y up, z to the right; the feet stand on y 0.
const wader={name:'wader',sketch:true,   // two long legs, a long neck
  spine:[{x:-7,y:10.5,h:.35,w:.45},{x:-3.5,y:10.2,h:2.3,w:2.4},{x:0,y:10.6,h:3,w:2.9},{x:3.2,y:11.4,h:2.6,w:2.4},{x:5.2,y:13.6,h:1.1,w:1},{x:6.4,y:16.4,h:.8,w:.75},{x:8.2,y:18.2,h:1.35,w:1.1},{x:11.2,y:17.4,h:.3,w:.25}],
  limbs:[{name:'leg',from:2,mirror:true,claws:true,joints:[[-.4,9.2,1.4,1.1],[.8,5.4,1.3,.55],[-.4,1.1,1.25,.32],[2.2,.25,1.25,.22]]}],
  colors:{body:'#ffffff',limb:'#000000'},
  parts:[{kind:'eye',at:.97,around:70,fwd:.2,mirror:true,size:.42},{kind:'beak',at:1,fwd:1,length:4.5,pitch:-12,hook:20,base:.55},{kind:'tail',at:0,fwd:-1,feathers:7,length:3.5,spread:50},{kind:'claws',length:.6,size:.12}]};
const grazer={name:'grazer',sketch:true,   // four legs, a heavy body, a low head
  spine:[{x:-10,y:12.5,h:.3,w:.3},{x:-6.5,y:11.4,h:3,w:2.8},{x:-1.5,y:11.2,h:3.5,w:3.2},{x:3.5,y:11.8,h:3.3,w:3},{x:6.6,y:13.4,h:1.7,w:1.5},{x:9.4,y:13.2,h:1.7,w:1.3},{x:11.6,y:11.6,h:1,w:.9}],
  limbs:[{name:'hind',from:1,mirror:true,joints:[[-6.4,9.4,1.8,1.6],[-6.8,5,1.9,.75],[-6.2,1,1.9,.45],[-6,.35,1.9,.5]]},{name:'fore',from:3,mirror:true,joints:[[3.8,9.4,1.8,1.5],[4.1,5,1.9,.65],[3.9,1,1.9,.45],[4.1,.35,1.9,.5]]}],
  colors:{body:'#ffffff',limb:'#000000',horn:'#000000'},
  parts:[{kind:'eye',at:.9,around:75,fwd:.1,mirror:true,size:.4},{kind:'ear',at:.84,around:55,mirror:true,size:1.1},{kind:'horn',at:.86,around:22,mirror:true,length:2.6,size:.38},{kind:'ridge',at:.2,to:.65,count:7,size:.7,tag:'horn'}]};
// the chimera in the maker (A4): her exact body (above), its 16 bones made into a skeleton from the places 03 hangs them, and her crisp parts as maker parts.
// The body is number for number 03's; the parts are the maker's own (an eye, a beak, a shell, wings, a tail fan), placed where hers are, so they are close, not the same.
chimera.makerBody=function(spec){const f=chimeraField(PH,MOUTH),L=f.LEGR,o=this.opts(spec&&spec.h),bones=[],index={};
  const bone=(name,parent,head,tail)=>{index[name]=bones.length;bones.push({name,parent,head,tail:tail||A.add(head,V(1,0,0))})};
  bone('body',-1,V(PH.body.x,PH.body.y,0),f.HEADPIV);bone('head',0,f.HEADPIV,f.FACE_TIP);
  for(const [k,sd] of [[0,'R'],[1,'L']]){bone('thigh'+sd,0,L[k].H,L[k].Hk);bone('shank'+sd,index['thigh'+sd],L[k].Hk,L[k].A);bone('foot'+sd,index['shank'+sd],L[k].A,A.add(L[k].A,V(2,0,0)))}
  for(let i=0;i<5;i++){const w=f.WTOP[i];bone('wattle'+i,1,w?w.p:f.HEADPIV,w?A.add(w.p,V(0,-w.L,0)):undefined)}
  bone('comb',1,f.CROWN.base,f.CROWN.c);bone('combLobes',index.comb,f.CROWN.c);bone('rump',0,V(-6.6,9.6,0),V(-9,9.6,0));
  const legs=[{name:'legR',bones:[2,3,4],side:1,pair:0},{name:'legL',bones:[5,6,7],side:-1,pair:0}];
  return {F:f.F,bones,opts:o,index,rig:{legs,arms:[],spine:[15,0,1],head:1,tail:15},anchors:f}};
const B=PH.beak,EY=PH.eye;
chimera.spec=function(){const f=chimeraField(PH,MOUTH),P3=v=>[v.x,v.y,v.z],e=f.EYES[0],s=.6,tip=A.add(f.FACE_TIP,V(B.x,B.y,0));
  return {name:'chimera',from:'chimera',character:{legs:'chimera'},
    look:{pat:COL.bodyPat||14,patColor:'#000000',patScale:.54,patWidth:.2},
    parts:[{kind:'eye',p:P3(A.adds(e.c,e.n,.25*s)),n:P3(e.n),mirror:true,bone:'head',size:s,color:'#ff0000',pupil:'#000000'},
      {kind:'beak',p:P3(A.add(tip,V(.4*B.base,0,0))),n:[1,0,0],bone:'head',length:B.length,pitch:B.pitch,hook:B.hook,hookStart:B.hookStart,base:B.base,width:1,lower:B.lower/B.length,open:B.open*3,color:'#000000'},
      {kind:'shell',p:[PH.shell.x,PH.shell.y-PH.shell.size*.35,0],n:[0,1,0],bone:'body',size:PH.shell.size,growth:PH.shell.growth,turns:PH.shell.turns,mouth:PH.shell.mouth,tube:PH.shell.tube,width:PH.shell.width,color:'#9900ff',pat:3,patScale:.2},
      {kind:'wing',p:[1.35,13.6,2.7],n:[0,0,1],mirror:true,bone:'body',span:8,chord:3.6,primaries:14,secondaries:12,color:'#000000',pat:2,patScale:.28},
      {kind:'tail',p:[-7.6,10.7,0],n:[-1,0,0],bone:'rump',feathers:20,length:4.1+1.4,spread:93,lift:40,width:.89,color:'#000000',pat:2,patColor:'#ffffff',patScale:.2}]}};
// the eagle (A6), built in the maker from a spine, two legs and parts, after the eagle that follows the boat in eagle vision (19). That one is a model
// (assets/eagle.glb, CC BY-NC, AnimalMesh 3D); this one is our own, made the chimera's way, and is free of that licence. White head, dark body, broad
// wings wider than the body is long, so it soars on still wings with the odd beat, as the eagle in 19 does (Gabriel, 14 Dec: soar, don't flap).
const eagle={name:'eagle',
  spine:[{x:-6.2,y:9.6,h:.55,w:.8},{x:-3.6,y:10.1,h:2.1,w:2.2},{x:-.2,y:11.1,h:2.8,w:2.6},{x:2.6,y:12.7,h:2.4,w:2.25},{x:4.3,y:14.3,h:1.5,w:1.4},{x:5.9,y:15.1,h:1.55,w:1.35},{x:7.3,y:14.8,h:.75,w:.65}],
  spineTags:[{from:.8,tag:'head'}],
  limbs:[{name:'leg',from:2,mirror:true,claws:true,joints:[[-.3,9.6,1.2,1.05],[.2,6.2,1.3,.8],[-.2,2.2,1.3,.36],[1.5,.32,1.3,.26]]}],
  colors:{body:'#2b2b2b',head:'#ffffff',limb:'#2b2b2b'},mask:['body'],
  look:{pat:0,glass:0,shine:.35,reflect:.5},character:{speed:.8,sway:.6},
  parts:[{kind:'eye',at:.95,around:72,fwd:.3,mirror:true,size:.36,color:'#d8b24a',glass:0,shine:.6,reflect:.8},
    {kind:'beak',at:1,fwd:1,length:2.8,pitch:-4,hook:115,hookStart:.35,base:.8,width:.9,lower:.5,color:'#d8b24a',glass:0,shine:.35,reflect:.5},
    {kind:'wing',at:.62,around:66,mirror:true,span:13,chord:4.2,primaries:7,secondaries:12,notch:.12,color:'#2b2b2b',glass:0,shine:.35,reflect:.5},
    {kind:'tail',at:0,fwd:-1,feathers:12,length:6,width:1.1,spread:46,lift:8,taper:.2,color:'#2b2b2b',glass:0,shine:.35,reflect:.5},
    {kind:'claws',length:.9,size:.16,color:'#111111',glass:0}]};
// the starting points in the maker: the chimera, the eagle (A6) and the two sketches
const starts={chimera:()=>chimera.spec(),eagle:()=>JSON.parse(JSON.stringify(eagle)),wader:()=>JSON.parse(JSON.stringify(wader)),grazer:()=>JSON.parse(JSON.stringify(grazer))};
return {chimera,chimeraField,eagle,sketches:{wader,grazer},starts}})();
