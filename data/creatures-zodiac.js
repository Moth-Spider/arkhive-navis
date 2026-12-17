// The twelve animals of the Chinese zodiac and a cat, made in the creature maker to test its strength (Gabriel with his Claude, 17 Dec 2026).
// Loaded after data/creatures.js; adds them to FAUNA.starts, so the maker's Start tab and the sea's Creature tool (36) list them.
// They are sketches to push against, not finished looks: each is only a spine, limbs and the maker's own parts, with no part made for it.
// Same units as the rest: x forward, y up, z to the right, feet on y 0. A mammal's tail is the thin start of its spine; a nose is a small dark bulge.
(function(F){
// a four-legged body from a few measures. o: hip and shoulder x, back height y, body half height r and half width w, the neck's rise and reach,
// the head's size, the muzzle's length and drop, the tail as points behind the rump, and the legs' thickness
const quad=o=>{const sp=[],y=o.y,r=o.r,w=o.w||r*.9,hx=o.hip,sx=o.sho,hd=o.head,nx=sx+o.neck[0],ny=y+o.neck[1];
  for(const t of o.tail)sp.push({x:hx+t[0],y:y+t[1],z:t[3]||0,h:t[2],w:t[2]});
  sp.push({x:hx,y:y,h:r*(o.rump||.95),w:w*(o.rump||.95)},{x:(hx+sx)/2,y:y+(o.sag||0),h:r*(o.belly||1.05),w:w*(o.belly||1.05)},{x:sx,y:y+.2,h:r,w:w*.95},
    {x:(sx+nx)/2+(o.neckBow||0),y:(y+ny)/2+.3,h:o.neckR||r*.6,w:(o.neckR||r*.6)*.9},{x:nx,y:ny,h:hd,w:hd*(o.headW||.95)},
    {x:nx+o.muzzle[0],y:ny+o.muzzle[1],h:o.muzzle[2],w:o.muzzle[3]||o.muzzle[2]});
  const nt=o.tail.length,lr=o.leg||r*.42,z=w*.62,fy=y-r*.45,k=o.knee==null?.45:o.knee,foot=o.foot||lr*.5,fl=o.footLen==null?.5:o.footLen,
    leg=(name,x,bend,from)=>({name,from,mirror:true,claws:!!o.claws,joints:[[x,fy,z,lr*1.5],[x+bend,fy*k+.4,z+.1,lr*.8],[x-bend*.5,1.1,z+.1,lr*.55],[x-bend*.5+fl,foot*.7,z+.1,foot]]});
  return {spine:sp,limbs:[leg('hind',hx-.2,o.hock==null?.8:o.hock,nt),leg('fore',sx+.1,o.elbow==null?-.3:o.elbow,nt+2)]}};
const glass={pat:0,glass:1,shine:.63,reflect:2},half={pat:0,glass:.3,shine:.6,reflect:1.4},matte={pat:0,glass:0,shine:.4,reflect:.6};
const eye=(at,around,size,o)=>Object.assign({kind:'eye',at,around,fwd:.2,mirror:true,size},o||{});
const nose=(size,o)=>Object.assign({kind:'bulge',at:1,fwd:1,size,tag:'nose'},o||{});
const Z={};
Z.rat=()=>Object.assign({name:'rat'},quad({hip:-4,sho:2.2,y:3.4,r:2,w:1.9,rump:1.05,belly:1.1,neck:[2.4,-.3],neckR:1.5,head:1.25,muzzle:[2.2,-.5,.35],leg:.5,knee:.5,hock:.5,elbow:-.2,foot:.3,footLen:.9,claws:true,
    tail:[[-13,-2.9,.12],[-9.5,-2.6,.2],[-6,-1.9,.3],[-3,-.8,.5]]}),
  {colors:{body:'#5a5a5e',limb:'#e8b4b4',ear:'#e8b4b4',nose:'#e8a0a0'},look:matte,character:{speed:1.6,sway:.7,bounce:.5},
   parts:[eye(.93,60,.3),{kind:'ear',at:.9,around:42,mirror:true,size:1,lift:.9},nose(.3),{kind:'claws',length:.4,size:.08,color:'#e8b4b4',glass:0}]});
Z.ox=()=>Object.assign({name:'ox'},quad({hip:-7,sho:5,y:12,r:4.1,w:3.6,rump:.95,belly:1.08,neck:[5,.4],neckR:3,neckBow:.5,head:2.3,muzzle:[3.6,-2.6,1.6,1.5],leg:1.6,hock:.9,foot:.95,footLen:.3,
    tail:[[-4.6,-8.5,.5],[-4.2,-5,.22],[-3.2,-.5,.3]]}),
  {colors:{body:'#ffffff',limb:'#000000',horn:'#000000',ear:'#ffffff',nose:'#000000',hump:'#ffffff'},look:Object.assign({},half,{pat:'mottle',patScale:.3,patColor:'#000000'}),character:{speed:.7,sway:.5,bounce:.6},
   parts:[eye(.9,72,.45),{kind:'ear',at:.86,around:78,mirror:true,size:1.2,lift:.1},{kind:'horn',at:.87,around:38,mirror:true,length:4.2,size:.6,curl:-.5},nose(.9),{kind:'bulge',at:.68,around:0,size:2,tag:'hump'}]});
Z.tiger=()=>Object.assign({name:'tiger'},quad({hip:-7,sho:5,y:9.6,r:2.9,w:2.5,belly:1,sag:-.3,neck:[4.2,.9],neckR:2.3,head:2.3,headW:1.1,muzzle:[2.3,-.9,1.25,1.3],leg:1.25,hock:1,elbow:-.4,foot:.85,footLen:.8,claws:true,
    tail:[[-10.5,-3,.5],[-8.5,-5.5,.5],[-5,-4.5,.55],[-2.6,-1.2,.7]]}),
  {colors:{body:'#e58a2e',limb:'#e58a2e',ear:'#e58a2e',nose:'#000000',cheek:'#ffffff'},mask:['body','limb','ear'],look:Object.assign({},matte,{pat:'tiger',patScale:.54,patWidth:.2,patColor:'#000000'}),character:{speed:.9,sway:1.2,bounce:.7},
   parts:[eye(.9,58,.36,{color:'#d8c04a'}),{kind:'ear',at:.86,around:45,mirror:true,size:.8,lift:.8},nose(.4),{kind:'bulge',at:.93,around:110,mirror:true,size:.8,tag:'cheek'},{kind:'claws',length:.5,size:.12,color:'#ffffff',glass:0}]});
Z.rabbit=()=>{const q=quad({hip:-3.2,sho:2.4,y:5,r:2.6,w:2.3,rump:1.15,belly:1.05,neck:[2.4,1.8],neckR:1.6,head:1.6,muzzle:[1.7,-.5,.8,.8],leg:.6,knee:.5,hock:.3,elbow:-.2,foot:.35,footLen:.8,tail:[[-2.9,.4,.75]]});
  q.limbs[0].joints=[[-3,3.6,1.7,1.5],[-1.2,2.2,1.9,.9],[-3.6,.9,1.9,.5],[-.6,.35,1.9,.42]];   /* the long folded hind leg */
  return Object.assign({name:'rabbit'},q,{colors:{body:'#ffffff',limb:'#ffffff',ear:'#ffffff',nose:'#e8a0a0'},look:glass,character:{speed:1.3,bounce:2.5,stride:1.3},
   parts:[eye(.9,70,.34),{kind:'ear',at:.84,around:16,mirror:true,size:2.6,lift:1.6},nose(.25)]})};
Z.dragon=()=>{const sp=[],N=15;   // a long body that rises and falls, the head held high
  for(let i=0;i<N;i++){const t=i/(N-1),x=-24+44*t,th=Math.sin(Math.PI*Math.min(1,t*1.25));
    sp.push({x,y:6.2+2.2*Math.sin(t*Math.PI*3.2)+(t>.82?(t-.82)*36:0),h:.4+2.6*th*(t>.9?.85:1),w:.4+2.3*th})}
  sp.push({x:24.2,y:12.6,h:.9,w:1});
  const leg=(name,from)=>{const p=sp[from];return {name,from,mirror:true,claws:true,joints:[[p.x,p.y-1,2,1.4],[p.x+1.4,p.y*.5,3.2,.8],[p.x-.4,1.1,3.5,.5],[p.x+1.4,.4,3.5,.42]]}};
  return {name:'dragon',spine:sp,limbs:[leg('hind',4),leg('fore',10)],spineTags:[{from:.9,tag:'head'}],
   colors:{body:'#c8102e',head:'#c8102e',limb:'#c8102e',horn:'#f0c040',ridge:'#f0c040',wattle:'#f0c040',ear:'#f0c040',nose:'#000000'},mask:['body'],
   look:Object.assign({},half,{pat:'scales',patScale:.5,patColor:'#f0c040'}),character:{speed:.9,sway:1.6,bounce:.6},
   parts:[eye(.955,55,.42,{color:'#f0c040'}),{kind:'horn',at:.945,around:24,mirror:true,length:3.6,size:.36,curl:.7,color:'#f0c040',glass:.3},{kind:'ear',at:.94,around:70,mirror:true,size:1.1,lift:.2},
     {kind:'ridge',at:.06,to:.9,count:22,size:1.1},{kind:'wattle',at:.985,around:180,size:.7},nose(.3),{kind:'tail',at:0,fwd:-1,feathers:5,length:3,width:.7,spread:80,color:'#f0c040'},{kind:'claws',length:.6,size:.12,color:'#f0c040'}]}};
Z.snake=()=>{const sp=[],N=18;   // no limbs at all: a spine that winds from side to side on the ground and lifts its head
  for(let i=0;i<N;i++){const t=i/(N-1),r=.12+1.05*Math.sin(Math.PI*Math.min(1,t*1.15))**.6*(t>.93?1.15:1);
    sp.push({x:-20+34*t,y:Math.max(r,r+(t>.74?(t-.74)*26:0)),z:3.2*Math.sin(t*Math.PI*4.2)*(1-t*.75),h:r*.85,w:r})}
  sp.push({x:15.6,y:7.2,z:0,h:.45,w:.75});
  return {name:'snake',spine:sp,limbs:[],colors:{body:'#1f6b3a'},look:Object.assign({},half,{pat:'scales',patScale:.45,patColor:'#000000'}),character:{speed:.8,sway:2.2,bounce:0},
   parts:[eye(.975,62,.26,{color:'#f0c040'})]}};
Z.horse=()=>Object.assign({name:'horse'},quad({hip:-7,sho:5,y:14.5,r:3.3,w:2.7,rump:1.02,neck:[5.2,6.2],neckR:2,neckBow:-.4,head:1.9,headW:.8,muzzle:[4.2,-3.6,1.15,.95],leg:1.15,knee:.5,hock:1.1,foot:.75,footLen:.35,
    tail:[[-4.4,-9.5,.75],[-4.6,-5.5,1],[-3,-.6,.6]]}),
  {colors:{body:'#ffffff',limb:'#000000',ear:'#ffffff',ridge:'#000000',nose:'#000000'},spineTags:[{from:0,to:.2,tag:'ridge'}],look:half,character:{speed:1.2,bounce:1.3,stride:1.15},
   parts:[eye(.905,72,.4),{kind:'ear',at:.885,around:22,mirror:true,size:.85,lift:1.4},{kind:'ridge',at:.62,to:.87,count:11,size:1.5},nose(.45)]});
Z.goat=()=>Object.assign({name:'goat'},quad({hip:-4.6,sho:3.4,y:9.6,r:2.6,w:2.2,belly:1.12,neck:[3,3.2],neckR:1.4,head:1.45,headW:.85,muzzle:[2.6,-1.5,.8,.7],leg:.75,hock:.7,foot:.5,footLen:.3,
    tail:[[-1.6,1.9,.35],[-1.2,.9,.5]]}),
  {colors:{body:'#ffffff',limb:'#000000',horn:'#000000',ear:'#ffffff',wattle:'#ffffff',nose:'#000000'},look:half,character:{speed:1.1,bounce:1.4},
   parts:[eye(.9,74,.33,{color:'#d8c04a'}),{kind:'ear',at:.87,around:80,mirror:true,size:1,lift:-.3},{kind:'horn',at:.885,around:16,mirror:true,length:2.8,size:.45,curl:1.3},{kind:'wattle',at:.97,around:180,size:.55},nose(.3)]});
Z.monkey=()=>{const q=quad({hip:-3.6,sho:2.8,y:8.2,r:2.1,w:1.9,neck:[2,2.6],neckR:1.3,head:1.85,headW:1.05,muzzle:[1.5,-.7,.95,.95],leg:.6,knee:.5,hock:.5,elbow:-.5,foot:.45,footLen:1.1,
    tail:[[-6.5,6.5,.18],[-8.2,4.4,.22],[-8,1,.26],[-5.6,-1.2,.3],[-2.6,-.6,.4]]});
  return Object.assign({name:'monkey'},q,{colors:{body:'#6b4a2e',limb:'#6b4a2e',ear:'#e0b090',nose:'#e0b090',face:'#e0b090'},look:matte,character:{speed:1.2,sway:1.3,bounce:1.3},
   parts:[eye(.93,38,.3),{kind:'ear',at:.9,around:88,mirror:true,size:.75,lift:.2},{kind:'bulge',at:.97,fwd:.75,size:.95,tag:'face'},nose(.2)]})};
Z.rooster=()=>({name:'rooster',
  spine:[{x:-5.4,y:9.4,h:.5,w:.6},{x:-3.2,y:8.4,h:2.2,w:2.1},{x:0,y:8,h:2.9,w:2.6},{x:2.8,y:9.2,h:2.5,w:2.2},{x:4.2,y:11.6,h:1.3,w:1.2},{x:4.9,y:14,h:1.25,w:1.1},{x:6,y:14.1,h:.6,w:.55}],
  spineTags:[{from:.82,tag:'head'}],
  limbs:[{name:'leg',from:2,mirror:true,claws:true,joints:[[-.2,6.6,1.3,1.2],[.7,4,1.4,.55],[-.2,1.1,1.4,.28],[1.6,.3,1.4,.24]]}],
  colors:{body:'#ffffff',head:'#ffffff',limb:'#e0a030',comb:'#c8102e',wattle:'#c8102e'},look:glass,character:{speed:1,sway:1.2,bounce:1.2},
  parts:[eye(.93,72,.3),{kind:'beak',at:1,fwd:1,length:1.5,pitch:-10,hook:35,base:.5,width:.8,color:'#e0a030'},{kind:'comb',at:.9,around:0,size:.95,lobes:5,spread:150},{kind:'wattle',at:.95,around:180,size:.7},
    {kind:'wing',at:.42,around:70,mirror:true,span:5.5,chord:3.2,primaries:6,secondaries:7,color:'#ffffff'},{kind:'tail',at:.02,fwd:-.55,feathers:11,length:8.5,width:1.1,spread:42,lift:62,taper:.9,color:'#000000'},{kind:'claws',length:.6,size:.12,color:'#e0a030'}]});
Z.dog=()=>Object.assign({name:'dog'},quad({hip:-5,sho:3.6,y:9.2,r:2.5,w:2.1,belly:.92,sag:.3,neck:[3.2,2.8],neckR:1.7,head:1.8,headW:.95,muzzle:[3,-.9,.85,.8],leg:.85,hock:.9,elbow:-.3,foot:.6,footLen:.7,claws:true,
    tail:[[-5.4,4.6,.22],[-4,2.6,.4],[-2.2,.6,.5]]}),
  {colors:{body:'#ffffff',limb:'#ffffff',ear:'#000000',nose:'#000000'},look:Object.assign({},half,{pat:'mottle',patScale:.22,patColor:'#000000'}),character:{speed:1.3,sway:1.5,bounce:1.3},
   parts:[eye(.905,62,.34),{kind:'ear',at:.875,around:62,mirror:true,size:1.25,lift:-.9},nose(.42),{kind:'claws',length:.35,size:.1}]});
Z.pig=()=>Object.assign({name:'pig'},quad({hip:-5.2,sho:3.8,y:7.6,r:3.7,w:3.4,rump:1,belly:1.1,sag:-.3,neck:[4,-.2],neckR:3,head:2.5,muzzle:[2.9,-.6,1.2,1.25],leg:1,knee:.5,hock:.5,foot:.6,footLen:.25,
    tail:[[-3.4,2.6,.16,.5],[-3.6,1.6,.2,-.5],[-2.8,.9,.26,.3]]}),
  {colors:{body:'#f0b8b8',limb:'#f0b8b8',ear:'#f0b8b8',nose:'#d88a8a'},look:matte,character:{speed:.8,sway:1.3,bounce:.6},
   parts:[eye(.9,58,.3),{kind:'ear',at:.86,around:38,mirror:true,size:1.25,lift:.3},nose(.75)]});
Z.cat=()=>Object.assign({name:'cat'},quad({hip:-4.2,sho:3,y:6.6,r:1.9,w:1.6,belly:1,neck:[2.6,1.5],neckR:1.35,head:1.6,headW:1.05,muzzle:[1.45,-.45,.75,.85],leg:.6,hock:.7,elbow:-.25,foot:.42,footLen:.6,claws:true,
    tail:[[-5.8,7.6,.26],[-6.4,5.2,.3],[-5,2.2,.32],[-2.4,.4,.42]]}),
  {colors:{body:'#000000',limb:'#000000',ear:'#000000',nose:'#e8a0a0'},look:glass,character:{speed:1,sway:1.4,bounce:.8},
   parts:[eye(.9,56,.36,{color:'#9fd84a'}),{kind:'ear',at:.865,around:36,mirror:true,size:.85,lift:1},nose(.2),{kind:'claws',length:.3,size:.07,color:'#ffffff'}]});
F.zodiac=Z;for(const k in Z)F.starts[k]=Z[k];
})(FAUNA);
