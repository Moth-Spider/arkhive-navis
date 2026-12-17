/* 36 · The hold, roadmap 2.2. Adapted from the approved 16 Dec sketch.
   No scene, textures or audio until the first trip below deck. */
const HOLD=(()=>{
const cfg={fov:55,swing:4,roll:.62,ledge:2.4,cluster:1.3,step:.7,ambient:.035,threads:.09,floor:.05,haze:.027,flicker:.12};
const KEY='navis-hold',MAXP=8;
let lastFrame=0;
let NAMES={},PICKS=[],room=null,active=false,closing=false,inside=false,fade=0;
try{
  const saved=localStorage.getItem(KEY);
  const data=JSON.parse(saved??localStorage.getItem('hold-books-v1')??'{}');
  for(const [slot,n] of Object.entries(data.names||{})){
    if(/^(0|[1-9]\d*)$/.test(slot)&&typeof n?.t==='string'&&n.t.trim())
      NAMES[slot]={t:n.t.slice(0,80),a:String(n.a||'').slice(0,60)};
  }
  if(Array.isArray(data.picks))PICKS=[...new Set(data.picks.filter(j=>Number.isInteger(j)&&NAMES[j]))].slice(0,MAXP);
  if(saved===null&&localStorage.getItem('hold-books-v1')!==null)localStorage.setItem(KEY,JSON.stringify({names:NAMES,picks:PICKS}));
}catch(_){}

const entry=document.createElement('button');
entry.className='phb';
entry.style.cssText='position:fixed;z-index:6;right:calc(76px + env(safe-area-inset-right,0px));font:14px var(--font);color:var(--ink);width:54px;height:46px;border:1px solid var(--line);background:var(--scrim);border-radius:0;cursor:pointer';
if(typeof PHOTO==='undefined')entry.style.bottom='calc(86px + env(safe-area-inset-bottom,0px))';
entry.textContent='hold';
entry.title='The hold (H)';
document.body.append(entry);
function open(){
  if(active||cz.on||CUT.on||(typeof PHOTO!=='undefined'&&PHOTO.on)||(typeof SAT!=='undefined'&&SAT.on)||EAGLE.on||window.ISLAND_LAB?.godMode)return;
  room??=build();
  K.l=K.r=K.u=K.d=0;
  active=true;closing=false;inside=false;fade=0;
  room.enter();
  lastFrame=performance.now();
}
function close(){if(active&&!closing){closing=true;room.silence()}}
entry.onclick=open;
addEventListener('keydown',e=>{
  const typing=e.composedPath()[0].matches?.('input,textarea,select,[contenteditable=true]');
  const hot=e.code==='KeyH'&&!typing&&!e.metaKey&&!e.ctrlKey&&!e.altKey;
  if(!active&&!hot)return;
  e.stopImmediatePropagation();
  if(hot){e.preventDefault();if(!e.repeat)active?close():open();return}
  if(!closing)room.key(e,typing);
},true);
addEventListener('keyup',e=>{if(active)e.stopImmediatePropagation()},true);

function render(dt){
  if(!active)return false;
  const now=performance.now();
  /* Sea physics clamps dt. Keep the descent on real time on slower GPUs. */
  const elapsed=Math.min(.5,(now-lastFrame)/1000);
  lastFrame=now;
  const darken=closing?inside:!inside;
  fade=THREE.MathUtils.clamp(fade+(darken?1:-1)*elapsed/.3,0,1);
  if(fade===1&&darken){
    inside=!closing;
    document.body.classList.toggle('below-deck',inside);
  }
  room.veil(fade,inside);
  if(!inside){
    if(closing&&fade===0){active=false;room.exit()}
    return false;
  }
  const sm=R.shadowMap,enabled=sm.enabled,type=sm.type;
  try{sm.enabled=true;sm.type=THREE.PCFShadowMap;room.frame(dt,elapsed)}
  finally{sm.enabled=enabled;sm.type=type}
  return true;
}

function build(){
const style=document.createElement('style');
style.textContent=`
body.below-deck > :not(#c):not(#hold-room){visibility:hidden!important}
body.below-deck #c{filter:none!important}
#hold-room{position:fixed;inset:0;width:100%;height:100%;max-width:none;max-height:none;margin:0;padding:0;border:0;background:transparent;overflow:hidden}
#hold-room::backdrop{background:transparent}`;
document.head.append(style);
const dialog=document.createElement('dialog');
dialog.id='hold-room';dialog.setAttribute('aria-label','The hold');
document.body.append(dialog);
const host=document.createElement('div');dialog.append(host);
const root=host.attachShadow({mode:'open'});
root.innerHTML=`<style>

:host{color-scheme:dark;--bg:#000;--ink:#efece4;--dim:#8a877f;--line:#efece4;--hot:#ffe7b3}
*{box-sizing:border-box;min-width:0}
:host{color:var(--ink);font:16px/1.45 var(--font,system-ui);overflow:hidden}
header{background:linear-gradient(#000c,transparent);position:fixed;top:0;left:0;right:0;padding:16px 20px;display:flex;justify-content:space-between;align-items:flex-start;gap:12px;pointer-events:none}
h1{margin:0;font-size:clamp(28px,4.4vw,44px);line-height:1;font-weight:700;letter-spacing:-.02em}
header p{margin:6px 0 0;font-size:14px;color:#c2beb4;text-shadow:0 1px 4px #000;max-width:42em}
.tools{display:flex;gap:8px;pointer-events:auto;flex-wrap:wrap;justify-content:flex-end}
button,input{font:inherit;font-size:16px;color:var(--ink);background:#000;border:1px solid #efece466;border-radius:0;padding:9px 14px;min-height:44px}
button{cursor:pointer}button:hover{border-color:var(--ink)}button:focus-visible,input:focus-visible{outline:2px solid var(--hot);outline-offset:2px}
button[aria-pressed=true]{background:var(--ink);color:#000}
input{background:#0b0b0b;width:100%}
#cap{position:fixed;left:50%;bottom:18px;transform:translateX(-50%);width:min(620px,94vw);transition:opacity .5s;background:#000c;border:1px solid #efece433;padding:14px 16px}
#cap h2{margin:0;font-size:24px;line-height:1.1;font-weight:700}
#cap p{margin:4px 0 0;color:var(--dim);font-size:15px}
#cap form{display:none;grid-template-columns:minmax(0,1.4fr) minmax(0,1fr) auto auto;gap:8px;margin-top:10px}
#cap.book form{display:grid}
@media(max-width:600px){#cap form{grid-template-columns:1fr 1fr}}
#ed{position:fixed;top:0;right:0;bottom:0;width:min(380px,100vw);background:#050505;border-left:1px solid #efece433;padding:18px;overflow:auto;transform:translateX(105%);transition:transform .35s;z-index:2}
#ed.on{transform:none}
#ed h2{margin:0 0 4px;font-size:26px;font-weight:700}
#ed h3{margin:22px 0 8px;font-size:17px;font-weight:600;border-top:1px solid #efece433;padding-top:12px}
#ed p{margin:0 0 10px;color:var(--dim);font-size:14px}
#ed ol,#ed ul{list-style:none;margin:0;padding:0;display:grid;gap:6px}
#ed li{display:grid;grid-template-columns:minmax(0,1fr) auto auto auto;gap:4px;align-items:center;border:1px solid #efece422;padding:4px 4px 4px 10px}
#ed li b{font-weight:600;display:block;overflow-wrap:anywhere}#ed li span{display:block;color:var(--dim);font-size:13px}
#ed li button{min-height:36px;padding:4px 9px;font-size:14px}
#ed form{display:grid;gap:8px}
.row{display:flex;gap:8px;flex-wrap:wrap}
#ed .x{position:absolute;top:14px;right:14px}
#msg{position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);font-size:18px;background:#000;border:1px solid var(--ink);padding:10px 16px;opacity:0;transition:opacity .4s;pointer-events:none;z-index:4}
@media(prefers-reduced-motion:reduce){#cap,#gate,#ed,#msg{transition:none}}

:host{touch-action:manipulation}
:host(.crossing) header,:host(.crossing) #cap,:host(.crossing) aside,:host(.crossing) #msg{opacity:0!important}
#surface,#fade{position:fixed;inset:0;outline:none}
#surface{touch-action:none}
#fade{background:black;pointer-events:none;z-index:10}
#ed,#dials{touch-action:pan-y;overscroll-behavior:contain}
#dials{position:fixed;right:12px;top:84px;width:min(300px,94vw);padding:14px;border:1px solid #efece466;background:black;max-height:75vh;overflow:auto}
#dials label{display:grid;grid-template-columns:1fr auto;align-items:center}
#dials input{grid-column:1/-1;padding:0;min-height:24px;accent-color:var(--ink)}
#cap{overflow-wrap:anywhere;max-height:42vh;overflow:auto}
input{user-select:text}
:host(.editing) .tools,:host(.editing) #cap{visibility:hidden}
#stepNav{float:right;margin-left:8px}
#stepNav button{padding:6px 10px;min-width:42px}
@media(max-width:480px){header{flex-direction:column}#ed{width:100vw}}
@media(pointer:fine){#stepNav{display:none}}
@media(max-width:720px),(max-height:530px){
 header{padding:8px;gap:6px}header p{display:none}h1{font-size:22px}
 .tools{gap:4px}.tools button{font-size:13px;padding:5px 7px;min-height:38px}
 #cap{padding:8px;bottom:8px}#cap h2{font-size:19px}#cap p{font-size:13px}
}
header{padding:20px 26px 36px;background:linear-gradient(#030911e6,transparent);align-items:center}
header h1{font-weight:500;font-size:23px;letter-spacing:-.035em;white-space:nowrap}
header h1::before{content:"✦";color:#ffe3ad;margin-right:12px;font-size:19px}
header p{display:none}
.tools{gap:18px;align-items:center}
.tools button{font-size:14px;min-height:36px;background:none;border:0;color:#f5eddb;padding:4px 2px}
.tools button:hover{color:white;text-decoration:underline;text-underline-offset:6px}
.tools #snd::before{content:"○";margin-right:6px}
.tools #snd[aria-pressed=true]::before{content:"●";color:#ffdc9c}
.tools #leave{border:1px solid #cddff35c;padding:6px 14px;background:#08132177}
#cap{background:linear-gradient(105deg,#07121af5,#07121ae6);border-color:#abbec448;backdrop-filter:blur(10px)}
#cap:not(.book){background:radial-gradient(ellipse,#02101ada,transparent 72%);border:0;text-align:center;text-shadow:0 2px 5px #000;backdrop-filter:none;padding:10px}
#cap:not(.book) h2{font-size:18px;font-weight:500}
#cap:not(.book) p{color:#dbd9d3;font-size:14px}
#cap.idle{background:linear-gradient(0deg,#020813fa,transparent);bottom:0;width:100%;padding:56px 12px 22px;pointer-events:none}
#cap.idle h2{display:none}
#cap.idle p{letter-spacing:.025em}
#stepNav{pointer-events:auto}
@media(max-width:640px){
 header{flex-direction:column;padding:12px 10px;align-items:flex-start}.tools{gap:12px}
 .tools button{font-size:13px}#cap.idle{padding-bottom:22px}
}
</style>
<div id="surface" tabindex="0" role="group" aria-label="Shelves. Arrow keys move, Enter chooses."></div>
<header>
  <div><h1>The hold</h1><p>Tap a book to pull it out, name it, pick it. ← → move, Enter pulls, Esc puts back, P picks.</p></div>
  <div class="tools"><button id="edit" aria-expanded="false" aria-controls="ed">Edit shelves</button><button id="snd" aria-pressed="true">Sound</button><button id="tune">Dials</button><button id="leave">Back to sea</button></div>
</header>
<div id="cap" aria-live="polite">
  <div id="stepNav"><button id="prev" aria-label="Previous">←</button> <button id="take" aria-label="Choose or return">↵</button> <button id="next" aria-label="Next">→</button></div><h2></h2><p></p>
  <form id="nameF" autocomplete="off"><input id="nT" placeholder="Title" aria-label="Title" maxlength="80"><input id="nA" placeholder="By" aria-label="Author" maxlength="60"><button type="submit">Save</button><button type="button" id="pickB" aria-pressed="false">Pick</button></form>
</div>
<aside inert id="ed" aria-label="Edit shelves">
  <button class="x" id="edX">Close</button>
  <h2>Edit shelves</h2>
  <p>Kept in this browser only, for now.</p>
  <h3>Your picks</h3>
  <p>Up to eight, face-out on the ledge, left to right.</p>
  <ol id="picks"></ol>
  <h3>Add a book</h3>
  <form id="addF" autocomplete="off"><input id="aT" placeholder="Title" aria-label="Title" maxlength="80" required><input id="aA" placeholder="By" aria-label="Author" maxlength="60"><div class="row"><button type="submit">Shelve it</button><button type="button" id="addPick">Shelve and pick</button></div></form>
  <h3>Named books</h3>
  <input id="q" placeholder="Search titles and authors" aria-label="Search named books">
  <ul id="named" style="margin-top:8px"></ul>
  <h3>Take it with you</h3>
  <div class="row"><button id="copy">Copy my picks</button><button id="reset">Clear everything</button></div>
</aside>
<div id="msg" role="status"></div>
<aside id="dials" aria-label="Hold dials" hidden><button id="done">Close</button></aside>
<div id="fade"></div>`;
const byId=id=>root.getElementById(id),surface=byId('surface'),dials=byId('dials');
const family=getComputedStyle(document.body).fontFamily;
dialog.addEventListener('wheel',e=>e.stopPropagation(),{passive:true});
dialog.oncancel=e=>{e.preventDefault();close()};
byId('leave').onclick=close;
byId('tune').onclick=()=>{dials.hidden=!dials.hidden};
byId('done').onclick=()=>{dials.hidden=true;surface.focus()};
for(const [key,min,max,step] of [
  ['fov',35,75,1],['swing',1,8,.1],['roll',0,2,.05],['ledge',0,5,.1],
  ['cluster',0,4,.1],['step',0,3,.1],['ambient',0,.2,.005],['threads',0,.25,.01],
  ['floor',0,.2,.01],['haze',0,.08,.001],['flicker',0,.3,.01]
]){
  const label=document.createElement('label');
  label.innerHTML=`${key}<output>${cfg[key]}</output><input type="range" min="${min}" max="${max}" step="${step}" value="${cfg[key]}">`;
  label.oninput=e=>{cfg[key]=+e.target.value;label.querySelector('output').value=e.target.value};
  dials.append(label);
}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify({names:NAMES,picks:PICKS}))}catch(_){say('Could not save in this browser')}};
const width=()=>innerWidth,height=()=>innerHeight;
const interior=new THREE.Scene();interior.background=new THREE.Color(0x000000);
interior.fog=new THREE.FogExp2(0x313e59,cfg.haze);
const eye=new THREE.PerspectiveCamera(cfg.fov,width()/height(),.1,200);
const hull=new THREE.Group();interior.add(hull);

// sea light: thin hard white threads, like the glyph water outside
const cc=document.createElement('canvas');cc.width=cc.height=256;const cx=cc.getContext('2d');
const caus=new THREE.CanvasTexture(cc);caus.wrapS=caus.wrapT=THREE.RepeatWrapping;caus.repeat.set(3,1.5);
function drawCaus(t){
  cx.fillStyle='#000';cx.fillRect(0,0,256,256);cx.lineWidth=1;
  for(let k=0;k<16;k++){cx.strokeStyle=`rgba(239,236,228,${.18+.14*Math.sin(t*.9+k*1.7)})`;cx.beginPath();for(let x=0;x<=256;x+=4){const y=k*16+Math.sin(x*.09+t*1.1+k)*2.5+((x+k*13+Math.floor(t*3))%64<3?3:0);x?cx.lineTo(x,y):cx.moveTo(x,y)}cx.stroke()}
  caus.needsUpdate=true;
}
const floorM=new THREE.MeshStandardMaterial({color:0x030303,roughness:.35,metalness:.4,emissive:0xaec7ea,emissiveIntensity:.05,emissiveMap:caus});
const add=(g,m,x,y,z,rx=0,ry=0)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.rotation.set(rx,ry,0);o.receiveShadow=true;hull.add(o);return o};
/* The waterline stays in world space while the ribs roll past it.
   One continuous curved sheet joins both sides, stern and overhead. */
const tide={value:0},drift={value:0},swell={value:0};
const seaGlass=new THREE.ShaderMaterial({
  side:THREE.DoubleSide,uniforms:{time:tide,course:drift,seaLevel:swell},
  vertexShader:`
    varying vec3 at;
    varying vec3 local;
    void main(){
      local=position;
      at=(modelMatrix*vec4(position,1.)).xyz;
      gl_Position=projectionMatrix*viewMatrix*vec4(at,1.);
    }`,
  fragmentShader:`
    varying vec3 at,local;
    uniform float time,course,seaLevel;
    float hash(vec2 p){
      vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));
      q+=dot(q,q.yzx+33.33);
      return fract((q.x+q.y)*q.z);
    }
    float noise(vec2 p){
      vec2 i=floor(p),f=fract(p);
      f=f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
    }
    float bank(vec2 p){return .56*noise(p)+.29*noise(p*2.2)+.15*noise(p*5.3);}
    void main(){
      vec3 dir=normalize(at-cameraPosition);
      float t=time;
      float x=at.x+.18*at.z+course;

      float roll=sin(x*1.17+t*.94)+.58*sin(x*2.8-t*1.35);
      float edge=3.05+seaLevel+.23*roll+.17*sin(t*.77)+.07*noise(vec2(x*7.,t*1.3));
      float y=at.y-edge;
      vec2 rip=vec2(x*.86+sin(t*.48),at.y*4.+t*.5);
      float bend=bank(rip);
      float h=at.y-3.48+dir.y*1.2+.09*(bend-.5);
      float skyX=dir.x*14.+course+.04*roll;
      vec2 uv=vec2(skyX,h);
      vec3 sky=mix(vec3(.66,.71,.83),vec3(.07,.135,.27),smoothstep(-.28,2.5,h));
      float vapour=bank(uv*vec2(.51,1.16)+t*vec2(.04,-.014));
      sky+=vec3(.32,.25,.22)*(vapour-.42);
      vec2 m=uv-vec2(1.27,.76);
      float r=length(m);
      sky+=vec3(.48,.31,.18)*exp(-r*1.28);
      sky=mix(sky,vec3(1.,.96,.82),1.-smoothstep(.203,.23,r));
      for(int i=0;i<3;i++){
        float j=float(i);
        float shore=abs(skyX-1.27)*(.11+.024*j)-.23*j;
        float ridge=shore+bank(vec2(skyX*(.5+.12*j),j*6.8))*1.02-.43;
        vec3 stone=mix(vec3(.42,.48,.63),vec3(.09,.18,.32),j*.46);
        sky=mix(sky,stone+vapour*.085,1.-smoothstep(ridge-.045,ridge+.035,h));
      }
      float sparkle=hash(floor(uv*vec2(75.,65.)));
      sky+=step(.998, sparkle)*.35*smoothstep(.7,1.8,h);
      if(h<0.){
        float glitter=pow(noise(vec2(x*8.+t,h*130.+t*3.)),4.);
        sky=mix(vec3(.145,.25,.41),sky,.42)+glitter*vec3(1.,.78,.53)*exp(-abs(m.x)*2.);
      }
      float depth=max(0.,-y);
      float rays=bank(vec2(x*2.2+at.y*.77+t*.17+bend*.25,t*.28));
      vec3 sea=mix(vec3(.085,.34,.47),vec3(.012,.042,.115),smoothstep(.0,3.,depth));
      sea+=vec3(.24,.5,.53)*(rays-.45)*exp(-depth*.36);
      sea+=vec3(.41,.68,.75)*exp(-abs(y)*11.)*(.3+.65*bend);
      sea+=vec3(.2,.56,.69)*pow(max(0.,1.-abs(bend-.5)*9.),3.)*exp(-depth*2.);
      vec2 s=vec2(x*17.+depth*2.,h*24.+t*.83);
      sea+=step(.973,hash(floor(s)))*(1.-smoothstep(.02,.21,length(fract(s)-.5)))*.5;
      vec3 colour=mix(sea,sky,smoothstep(-.014,.022,y));
      float face=1.-smoothstep(4.2,8.6,abs(local.x));
      colour*=mix(.26,1.,face)*(.95-.57*smoothstep(1.33,3.6,abs(local.y-3.5)));
      float reflection=pow(abs(sin(local.x*1.45+local.z*.71)),42.);
      colour+=reflection*vec3(.04,.067,.09)+.018*(hash(gl_FragCoord.xy)-.5);
      gl_FragColor=vec4(colour,1.);
    }`
});
const skin=new THREE.PlaneGeometry(1,1,96,10),pos=skin.attributes.position;
for(let i=0;i<pos.count;i++){
  const a=pos.getX(i)*4.3,h=pos.getY(i);
  pos.setXYZ(i,Math.sign(a)*Math.abs(Math.sin(a))**.62*(7.93-.5*h*h),3.55+9*h,2.5-7.3*Math.sign(Math.cos(a))*Math.abs(Math.cos(a))**.43);
}
const glass=new THREE.Mesh(skin,seaGlass);hull.add(glass);
const iron=new THREE.MeshStandardMaterial({color:0x091324,metalness:.56,roughness:.31});
const bronze=new THREE.MeshStandardMaterial({color:0xbca880,metalness:.45,roughness:.42,emissive:0x473520,emissiveIntensity:.21});
const rim=new THREE.MeshBasicMaterial({color:0xaacde5,transparent:true,opacity:.35});
function rail(path,r,material){
  const tube=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path),40,r,7,false);
  const mesh=new THREE.Mesh(tube,material);hull.add(mesh);
}
const V=THREE.Vector3;
for(const z of [-3.45,-1.9,.4,2.85]){
  const path=[];
  for(let i=0;i<=32;i++){
    const a=i*Math.PI/32;
    path.push(new V(7.3*Math.cos(a),-.88+8.45*Math.pow(Math.sin(a),.59),z));
  }
  rail(path,.117,iron);
  rail(path.map(p=>new V(p.x*.985,p.y-.08,z+.06)),.013,bronze);
}
for(const sign of [-1,1]){
  for(const x of [2.48,5.19]){
    const post=[new V(sign*x*.84,-.5,-3.48),new V(sign*x,3.25,-3.48),new V(sign*x*.8,7.5,-3.48)];
    rail(post,.054,iron);
    rail(post.map(v=>new V(v.x-.042*sign,v.y,v.z+.044)),.009,rim);
  }
  rail([new V(sign*6.62,-.5,3.22),new V(sign*6.15,.03,3.22),new V(sign*3.6,-.31,3.22),new V(0,-.47,3.22)],.028,iron);
}
const deck=add(new THREE.PlaneGeometry(14,8),floorM,0,-.5,0,-Math.PI/2);
/* The floor catches the rippling underside of the water. */
floorM.onBeforeCompile=shader=>{
  shader.uniforms.phase=tide;
  shader.vertexShader='varying vec2 planks;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nplanks=position.xy;');
  shader.fragmentShader='varying vec2 planks;uniform float phase;\n'+shader.fragmentShader.replace('#include <dithering_fragment>',`
    #include <dithering_fragment>
    vec2 q=planks;
    float v=sin(1.8*q.x+1.35*phase+sin(2.*q.y+.61*phase));
    float band=sin(3.6*q.x+q.y*2.2+v*2.3+1.2*phase);
    float ray=pow(max(0.,.5+.5*band),10.);
    float shine=(.11+.06*v+.075*ray)*smoothstep(-4.,3.,q.y);
    gl_FragColor.rgb+=vec3(.18,.66,.93)*shine;
    gl_FragColor.rgb*=.67+.33*smoothstep(.0,.035,abs(fract(q.x*.85)-.5));
  `);
};
const ceiling=add(new THREE.PlaneGeometry(14,8),iron,0,7.6,0,Math.PI/2);
const blue=new THREE.PointLight(0x71c6ff,1.8,14,1.6);
blue.position.set(1,3.16,-2.54);hull.add(blue);
const fill=new THREE.DirectionalLight(0x8dbdff,.31);
fill.position.set(-4,7,2);interior.add(fill);
/* Motes at the inside surface of the hull. */
const edgeM=new THREE.LineBasicMaterial({color:0xefece4,transparent:true,opacity:.22});
const bx=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(14,8,7)),edgeM);bx.position.set(0,3.5,0);hull.add(bx);
const hatch=new THREE.Mesh(new THREE.PlaneGeometry(3,2),new THREE.MeshBasicMaterial({color:0xefece4,transparent:true,opacity:.08}));hatch.position.set(0,7.49,1);hatch.rotation.x=Math.PI/2;hull.add(hatch);
const ledgeM=new THREE.MeshStandardMaterial({color:0x0a0a0a,roughness:.3,metalness:.5});
const ledge=new THREE.Mesh(new THREE.BoxGeometry(13,.25,1.5),ledgeM);ledge.position.set(0,1.6,-2.7);ledge.castShadow=ledge.receiveShadow=true;hull.add(ledge);
const ll=new THREE.LineSegments(new THREE.EdgesGeometry(ledge.geometry),edgeM);ll.position.copy(ledge.position);hull.add(ll);
// low step in front of the ledge for the other forms
const step=new THREE.Mesh(new THREE.BoxGeometry(5,.35,1),ledgeM);step.position.set(4.2,-.33,-.6);step.castShadow=step.receiveShadow=true;hull.add(step);

// candles: wax, wick, a flame, and warm light that shivers
const waxM=new THREE.MeshStandardMaterial({color:0xd8d4ca,roughness:.85});
const flameM=new THREE.MeshBasicMaterial({color:0xffc477,transparent:true,opacity:.95,blending:THREE.AdditiveBlending,depthWrite:false});
const haloTex=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(255,196,119,.9)');r.addColorStop(.25,'rgba(255,160,70,.25)');r.addColorStop(1,'rgba(255,140,50,0)');g.fillStyle=r;g.fillRect(0,0,64,64);return new THREE.CanvasTexture(c)})();
const CANDLES=[];
function candle(x,y,z,h,r,light,shadow){
  const g=new THREE.Group();g.position.set(x,y,z);hull.add(g);
  const w=new THREE.Mesh(new THREE.CylinderGeometry(r,r*1.04,h,18),waxM);w.position.y=h/2;w.castShadow=!shadow;w.receiveShadow=true;g.add(w);
  const drip=new THREE.Mesh(new THREE.TorusGeometry(r*.92,r*.12,6,18),waxM);drip.rotation.x=Math.PI/2;drip.position.y=h-.01;g.add(drip);
  const wick=new THREE.Mesh(new THREE.CylinderGeometry(.008,.008,.06,4),new THREE.MeshBasicMaterial({color:0x111111}));wick.position.y=h+.03;g.add(wick);
  const fl=new THREE.Mesh(new THREE.SphereGeometry(.045,12,10),flameM);fl.scale.set(1,2.4,1);fl.position.y=h+.1;g.add(fl);
  const halo=new THREE.Sprite(new THREE.SpriteMaterial({map:haloTex,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true}));halo.scale.set(.9,.9,.9);halo.position.y=h+.1;g.add(halo);
  let L=null;if(light){L=new THREE.PointLight(0xffa552,light,16,1.7);L.position.y=h+.18;if(shadow){L.castShadow=true;L.shadow.mapSize.set(1024,1024);L.shadow.bias=-.003;L.shadow.camera.near=.05}g.add(L)}
  CANDLES.push({g,fl,halo,L,base:light,ph:Math.random()*100,h});return g;
}
candle(0,1.725,-2.1,.42,.07,2.4,true);           // on the ledge, between the picks
candle(-4.6,-.5,.6,.9,.11,1.3,false);candle(-4.25,-.5,.85,.55,.09,0,false);candle(-4.9,-.5,.95,.35,.1,0,false); // a cluster on the floor
candle(6.25,-.15,-.55,.3,.08,.7,false);           // on the step, by the forms
const ambient=new THREE.AmbientLight(0xffffff,cfg.ambient);interior.add(ambient);

/* Read the boat's existing hull and rigging for the view down through the
   hatch. Share only the geometry, never reparent the boat or its parts. */
const outline=new THREE.Group(),shell=new THREE.MeshBasicMaterial({color:0x99adcf,transparent:true,depthWrite:false,side:THREE.DoubleSide});
function traceHull(){
  if(outline.children.length)return;
  const inv=new THREE.Matrix4().copy(bob.matrixWorld).invert();
  bob.traverse(o=>{
    if(!o.isMesh||! /^(A_hull|C_mast|E[1-4]_rope)/.test(o.name))return;
    const mesh=new THREE.Mesh(o.geometry,shell);
    mesh.applyMatrix4(inv.clone().multiply(o.matrixWorld));
    outline.add(mesh);
  });
  outline.position.set(-1.52,-.5,0);outline.scale.set(.7,.78,1.35);
  hull.add(outline);
}

// forms
const itM=new THREE.MeshStandardMaterial({color:0xd8d4ca,roughness:.6});
const glassM=new THREE.MeshPhysicalMaterial({color:0xffffff,roughness:.05,transmission:1,thickness:.4,ior:1.4,transparent:true,opacity:.5});
function form(f){
  const g=new THREE.Group(),m=(geo,mt=itM)=>{const o=new THREE.Mesh(geo,mt);o.castShadow=true;g.add(o);o.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo,30),new THREE.LineBasicMaterial({color:0xefece4,transparent:true,opacity:mt===glassM?.9:.35})));return o};
  if(f==='disc'){m(new THREE.BoxGeometry(.9,.8,.07));const d=m(new THREE.CylinderGeometry(.36,.36,.03,40));d.rotation.x=Math.PI/2;d.position.set(.22,0,.06)}
  if(f==='bottle'){m(new THREE.CylinderGeometry(.2,.22,.8,20),glassM);const n=m(new THREE.CylinderGeometry(.07,.12,.35,16),glassM);n.position.y=.55}
  if(f==='panel'||f==='paper')m(new THREE.BoxGeometry(.63,.91,f==='panel'?.045:.14));
  if(f==='case'){m(new THREE.BoxGeometry(.7,1.05,.12))}
  if(f==='object'){m(new THREE.DodecahedronGeometry(.38,0))}
  return g;
}
/* FORMS in 11 is private. Mirror its media order without changing the
   ledger. Library books may take shelf slots later, outside 2.2. */
const kinds=[[/cd|album|soundtrack|song|vinyl/,'disc'],[/film|documentary|tv|anime|cartoon|video/,'case'],[/poem|telephone|radio|podcast|speech|watched/,'bottle'],[/painting|artwork|tarot/,'panel'],[/object|fossil|found|toy|sculpture|game/,'object']];
const ITEMS=[],objs=[];
function removeForm(o){
  hull.remove(o);
  o.traverse(m=>{m.geometry?.dispose();if(m.isLineSegments)m.material.dispose()});
}
function loadStep(){
  objs.forEach(removeForm);
  ITEMS.length=objs.length=0;
  for(const id of LEDGER.library){
    const [n,j]=id.split(':');
    const it=SESS.data.find(s=>String(s.n)===n)?.items[+j];
    if(!it)continue;
    const kind=kinds.find(([rx])=>rx.test(String(it.media).toLowerCase()))?.[1]||'paper';
    ITEMS.push({f:kind,name:it.title,line:[it.author,it.media].filter(Boolean).join(' · ')});
  }
  NI=ITEMS.length;
  for(let i=0;i<Math.min(NI,4);i++){
    const g=form(ITEMS[i].f);
    g.scale.setScalar(.8);g.userData={i,home:new THREE.Vector3(2.6+i*1.05,.25,-.6)};
    g.position.copy(g.userData.home);hull.add(g);objs.push(g);
  }
}

// ---- shelves of books
const shelfRows=[];
[.18,4.93,6.11].forEach(y=>shelfRows.push({a:new THREE.Vector3(-6.6,y,-3.05),b:new THREE.Vector3(6.6,y,-3.05),face:0}));
[1.0,2.2,3.4,4.6,5.8].forEach(y=>{shelfRows.push({a:new THREE.Vector3(-6.55,y,-2.6),b:new THREE.Vector3(-6.55,y,2.4),face:1});shelfRows.push({a:new THREE.Vector3(6.55,y,-2.6),b:new THREE.Vector3(6.55,y,2.4),face:-1})});
const bookList=[];let seed=11;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
const tones=[0x0d121b,0x162030,0x262337,0x3a3231,0x324056,0x505666,0x161c29,0x293437,0xd8d4ca,0x88745d];
shelfRows.forEach((r,ri)=>{
  const len=r.a.distanceTo(r.b),dir=r.b.clone().sub(r.a).normalize();
  const plank=new THREE.Mesh(new THREE.BoxGeometry(r.face?.9:len,.06,r.face?len:.9),ledgeM);plank.position.copy(r.a).add(r.b).multiplyScalar(.5);plank.position.y-=.03;plank.castShadow=plank.receiveShadow=true;hull.add(plank);
  const pe=new THREE.LineSegments(new THREE.EdgesGeometry(plank.geometry),edgeM);pe.position.copy(plank.position);hull.add(pe);
  let x=.08;while(x<len-.15){
    if(rnd()<.07){x+=.2+rnd()*.5;continue}
    if(rnd()<.08){const n=2+Math.floor(rnd()*4);for(let k=0;k<n;k++){const h=.09+rnd()*.07;bookList.push({lay:true,w:.7+rnd()*.3,h,d:.5+rnd()*.15,along:x+.42,y:k*.14+h/2,r,dir,rot:(rnd()-.5)*.25,row:ri})}x+=.92;continue}
    const w=.08+rnd()*.2,h=.55+rnd()*.5,d=.48+rnd()*.2,lean=rnd()<.1?(.1+rnd()*.22):0;
    bookList.push({w,h,d,along:x+w/2+lean*.4,y:h/2,lean,r,dir,row:ri});x+=w+.01+lean*.8;
  }
});
for(const slot of Object.keys(NAMES))if(!bookList[slot])delete NAMES[slot];
PICKS=PICKS.filter(j=>NAMES[j]);
const bookGeo=new THREE.BoxGeometry(1,1,1);
const books=new THREE.InstancedMesh(bookGeo,new THREE.MeshStandardMaterial({roughness:.55,metalness:.05}),bookList.length);books.castShadow=books.receiveShadow=true;
const _m=new THREE.Matrix4(),_q=new THREE.Quaternion(),_e=new THREE.Euler(),_c=new THREE.Color(),FAR=new THREE.Vector3(0,-500,0),TINY=new THREE.Vector3(.001,.001,.001);
bookList.forEach((b,j)=>{
  const base=b.r.a.clone().addScaledVector(b.dir,b.along);base.y+=b.y;
  const yaw=b.r.face===0?0:Math.PI/2;_e.set(0,yaw+(b.rot||0),b.lean?-b.lean:0);_q.setFromEuler(_e);
  b.pos=base;b.quat=_q.clone();b.scale=b.lay?new THREE.Vector3(b.w,b.h,b.d):new THREE.Vector3(b.w,b.h,b.d);
  b.col=tones[Math.floor(rnd()*tones.length)];
});
const bookCol=j=>NAMES[j]?0xd8d4ca:bookList[j].col;
function setBook(j){const b=bookList[j],hide=PICKS.includes(j)||j===pulled||j===returning;_m.compose(hide?FAR:b.pos,b.quat,hide?TINY:b.scale);books.setMatrixAt(j,_m);books.setColorAt(j,_c.set(j===hov?0xffe7b3:bookCol(j)))}
let pulled=-1,returning=-1,hov=-1;
bookList.forEach((_,j)=>setBook(j));hull.add(books);
/* Gilt bands catch light along the individual spines, in one draw. */
books.material.onBeforeCompile=shader=>{
  shader.uniforms.holdTime=tide;
  shader.vertexShader='varying vec3 page; varying vec3 shelf;\n'+shader.vertexShader.replace(
    '#include <begin_vertex>', '#include <begin_vertex>\npage=position;shelf=instanceMatrix[3].xyz;');
  shader.fragmentShader='varying vec3 page; varying vec3 shelf; uniform float holdTime;\n'+shader.fragmentShader.replace(
    '#include <dithering_fragment>',`
    #include <dithering_fragment>
    float seed=fract(sin(dot(shelf,vec3(7.1,24.8,3.7)))*531.);
    float bar=abs(abs(page.y)-.36+seed*.04);
    float ink=1.-smoothstep(.009,.024,bar);
    ink+=step(.58,seed)*(1.-smoothstep(.004,.014,abs(bar-.056)));
    ink*=smoothstep(.23,.48,seed)*step(.47,abs(page.z));
    float ripple=sin(shelf.x*4.+shelf.z*3.+holdTime*1.2+page.y*2.);
    gl_FragColor.rgb+=vec3(.28,.206,.105)*ink+vec3(.02,.06,.088)*(.5+.5*ripple);
    `);
};
const upd=()=>{books.instanceMatrix.needsUpdate=true;books.instanceColor.needsUpdate=true};

// covers: a canvas per named book
function cover(j,w=256,h=360){
  const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');const n=NAMES[j]||{};
  const light=bookCol(j)===0xd8d4ca;g.fillStyle=light?'#d8d4ca':'#111';g.fillRect(0,0,w,h);
  g.fillStyle=light?'#000':'#efece4';g.fillRect(16,16,w-32,2);g.fillRect(16,h-18,w-32,2);
  g.font='700 34px '+family;g.textBaseline='top';
  // A different tide chart on every cover, stable for that shelf slot.
  g.strokeStyle=g.fillStyle;g.lineWidth=1.2;
  for(let k=0;k<11;k++){
    g.beginPath();
    for(let x=16;x<=240;x+=2){
      const y=244+k*4.2+Math.sin(x*.04+j+k*.16)*7+Math.sin(x*.08+j*1.1)*3;
      g.lineTo(x,y);
    }
    g.stroke();
  }
  const moonX=64+(j*47)%130;
  g.beginPath();g.arc(moonX,212,12,0,Math.PI*2);g.fill();
  for(let k=0;k<22;k++)g.fillRect(20+((k*71+j*11)%215),164+((k*k*11+j)%58),2,2);
  const words=(n.t||'Untitled').split(/\s+/);let line='',y=34;const lines=[];
  words.forEach(wd=>{const tt=line?line+' '+wd:wd;if(g.measureText(tt).width>w-40&&line){lines.push(line);line=wd}else line=tt});lines.push(line);
  const lineH=Math.min(36,122/lines.length);
  g.font='600 '+(lineH*.94)+'px '+family;
  lines.forEach(l=>{g.fillText(l,20,y,w-40);y+=lineH});
  g.font='400 20px '+family;g.fillText(n.a||'',20,h-48,w-40);
  const tx=new THREE.CanvasTexture(c);tx.encoding=THREE.sRGBEncoding;return tx;
}
const plainM=c=>new THREE.MeshStandardMaterial({color:c,roughness:.55});
function bookMats(j){
  const m=plainM(bookCol(j)),map=cover(j);
  /* A little reflected sea light keeps the print legible in shadow. */
  const face=new THREE.MeshStandardMaterial({map,emissiveMap:map,emissive:0xdbe5fa,emissiveIntensity:.26,roughness:.6});
  return [face,m,m,m,m,m];
}
// the book you pull out
const pull=new THREE.Mesh(bookGeo,bookMats(0));pull.castShadow=true;pull.visible=false;
pull.add(new THREE.LineSegments(new THREE.EdgesGeometry(bookGeo),new THREE.LineBasicMaterial({color:0xefece4,transparent:true,opacity:.6})));hull.add(pull);
// picks, face-out on the ledge
const pickG=new THREE.Group();hull.add(pickG);
function disposeBook(o){for(const m of new Set(o.material)){m.map?.dispose();m.dispose()}}
function dress(j){disposeBook(pull);pull.material=bookMats(j)}
function layPicks(){
  pickG.children.slice().forEach(o=>{pickG.remove(o);o.geometry.dispose();disposeBook(o)});
  PICKS.forEach((j,k)=>{if(j===pulled)return;const m=new THREE.Mesh(new THREE.BoxGeometry(.12,1.3,.92),bookMats(j));m.castShadow=true;m.position.set(-5.6+k*1.6*(8/Math.max(8,MAXP)),2.4,-2.65);m.rotation.set(0,-Math.PI/2,0);m.rotateZ(-.1);m.userData.j=j;pickG.add(m)});
}
function refreshAll(){bookList.forEach((_,j)=>setBook(j));upd();layPicks();drawEd()}

// dust
const dN=180,dp=new Float32Array(dN*3);for(let i=0;i<dN;i++){dp[i*3]=(Math.random()-.5)*12;dp[i*3+1]=Math.random()*7;dp[i*3+2]=(Math.random()-.5)*6}
const dg=new THREE.BufferGeometry();dg.setAttribute('position',new THREE.BufferAttribute(dp,3));
hull.add(new THREE.Points(dg,new THREE.PointsMaterial({color:0xefece4,size:.025,transparent:true,opacity:.45})));

// ---- sound: low sea, hull groans, a dry knock for each book
let groanTimer,AC=null,master=null,sea=null,soundOn=true;
function silence(){
  clearTimeout(groanTimer);
  if(!AC)return;
  const ctx=AC;
  master.gain.cancelScheduledValues(ctx.currentTime);
  master.gain.setTargetAtTime(0,ctx.currentTime,.035);
  AC=master=sea=null;
  setTimeout(()=>ctx.close().catch(()=>{}),220);
}
function startSound(){
  if(!soundOn||AC)return;
  try{AC=new (window.AudioContext||window.webkitAudioContext)()}catch(_){return}
  master=AC.createGain();master.gain.value=0;master.connect(AC.destination);master.gain.setValueAtTime(0,AC.currentTime);master.gain.linearRampToValueAtTime(.9,AC.currentTime+3);
  const len=AC.sampleRate*4,buf=AC.createBuffer(1,len,AC.sampleRate),d=buf.getChannelData(0);let last=0;
  for(let i=0;i<len;i++){last=(last+.02*(Math.random()*2-1))/1.02;d[i]=last*3.2}
  const src=AC.createBufferSource();src.buffer=buf;src.loop=true;const lp=AC.createBiquadFilter();lp.type='lowpass';lp.frequency.value=220;
  sea=AC.createGain();sea.gain.value=.4;src.connect(lp).connect(sea).connect(master);src.start();
  [41,41.7].forEach(f=>{const o=AC.createOscillator(),g=AC.createGain();o.frequency.value=f;g.gain.value=.03;o.connect(g).connect(master);o.start()});
  groan();
}
function groan(){
  if(!AC)return;const t=AC.currentTime,o=AC.createOscillator(),g=AC.createGain(),bp=AC.createBiquadFilter();
  o.type='sawtooth';o.frequency.setValueAtTime(38+Math.random()*20,t);o.frequency.linearRampToValueAtTime(52+Math.random()*25,t+2.2);
  bp.type='bandpass';bp.frequency.value=260;bp.Q.value=9;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.08,t+.8);g.gain.linearRampToValueAtTime(0,t+2.4);
  o.connect(bp).connect(g).connect(master);o.start(t);o.stop(t+2.5);groanTimer=setTimeout(groan,6000+Math.random()*9000);
}
function knock(soft){
  if(!AC||!soundOn)return;const t=AC.currentTime;
  const n=AC.createBufferSource(),b=AC.createBuffer(1,AC.sampleRate*.08,AC.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,4);n.buffer=b;
  const f=AC.createBiquadFilter();f.type='bandpass';f.frequency.value=soft?1800:700;f.Q.value=2;const g=AC.createGain();g.gain.value=soft?.12:.5;n.connect(f).connect(g).connect(master);n.start(t);
  if(!soft){const o=AC.createOscillator(),e=AC.createGain();o.type='triangle';o.frequency.setValueAtTime(110,t);o.frequency.exponentialRampToValueAtTime(55,t+.25);e.gain.setValueAtTime(.18,t);e.gain.exponentialRampToValueAtTime(.0001,t+.4);o.connect(e).connect(master);o.start(t);o.stop(t+.45)}
}
function slide(){if(!AC||!soundOn)return;const t=AC.currentTime,n=AC.createBufferSource(),b=AC.createBuffer(1,AC.sampleRate*.35,AC.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.sin(Math.PI*i/d.length)*.5;n.buffer=b;const f=AC.createBiquadFilter();f.type='highpass';f.frequency.value=2500;const g=AC.createGain();g.gain.value=.2;n.connect(f).connect(g).connect(master);n.start(t)}

// Library items first, then stable shelf slots.
let NI=0;const N=()=>NI+bookList.length;
let hi=0,chosen=-1,intro=0,started=false;
const cap=byId('cap'),nT=byId('nT'),nA=byId('nA'),pickB=byId('pickB');
byId('prev').onclick=()=>move(-1);
byId('next').onclick=()=>move(1);
byId('take').onclick=()=>choose(hi);
function caption(){
  /* Four places on the step. Arrow navigation brings further items into view. */
  if(hi<NI&&!objs.some(o=>o.userData.i===hi)){
    const slot=hi%4,prev=objs[slot],obj=form(ITEMS[hi].f);
    obj.position.copy(prev.userData.home);obj.scale.setScalar(.8);
    obj.userData={i:hi,home:prev.userData.home};
    removeForm(prev);
    hull.add(obj);objs[slot]=obj;
  }
  const i=chosen>=0?chosen:hi,isB=i>=NI,j=i-NI;
  cap.classList.toggle('book',chosen>=NI);
  if(!isB){cap.querySelector('h2').textContent=ITEMS[i].name;cap.querySelector('p').textContent=chosen>=0?ITEMS[i].line:'On the step. Enter or tap.'}
  else{const n=NAMES[j];cap.querySelector('h2').textContent=n?n.t:'Untitled';cap.querySelector('p').textContent=chosen>=0?(n?(n.a?'by '+n.a+'. ':'')+(PICKS.includes(j)?'One of your picks.':'Pick it to keep it face-out on the ledge.'):'Unnamed. Give it a title, or leave it nameless.'):(n?(n.a||'')+' · tap to pull it out':'Unnamed · tap to pull it out')}
  if(chosen>=NI){const n=NAMES[j]||{};if(root.activeElement!==nT)nT.value=n.t||'';if(root.activeElement!==nA)nA.value=n.a||'';pickB.setAttribute('aria-pressed',PICKS.includes(j));pickB.textContent=PICKS.includes(j)?'Picked':'Pick'}
  const idle=chosen<0&&isB&&!NAMES[j];
  cap.classList.toggle('idle',idle);
  if(idle)cap.querySelector('p').textContent=width()/height()<1.2?'Drag to look around · Tap a book to open it':matchMedia('(pointer:coarse)').matches?'Tap a book to open it':'Choose a book   ·   ← → to browse   ·   Enter to open';
  cap.style.opacity=started?1:0;
}
function takeBook(j){
  if(returning>=0){const r=returning;returning=-1;setBook(r)}
  const b=bookList[j],k=PICKS.indexOf(j);pulled=j;
  dress(j);pull.visible=true;
  if(k>=0){const pm=pickG.children.find(o=>o.userData.j===j);pull.position.copy(pm.position);pull.quaternion.copy(pm.quaternion);pull.scale.set(.12,1.3,.92);layPicks()}
  else{pull.position.copy(b.pos);pull.quaternion.copy(b.quat);pull.scale.copy(b.scale)}
  origin.copy(pull.position);wakeMat.uniforms.life.value=0;setBook(j);upd();slide();
}
function putBack(){if(pulled<0)return;returning=pulled;pulled=-1;if(PICKS.includes(returning)){const r=returning;returning=-1;pull.visible=false;layPicks();setBook(r);upd()}}
function choose(i){if(i===chosen){back();return}if(chosen>=NI)putBack();chosen=i;hi=i;if(i>=NI)takeBook(i-NI);knock();caption()}
function back(){if(chosen<0)return;if(chosen>=NI)putBack();chosen=-1;knock(true);caption()}
function move(d){if(chosen>=0)back();hi=(hi+d+N())%N();setHov(hi>=NI?hi-NI:-1);knock(true);caption()}
function setHov(j){if(j===hov)return;const o=hov;hov=j;if(o>=0)setBook(o);if(j>=0)setBook(j);upd()}
function togglePick(j){
  if(!NAMES[j]){say('Name it first, then pick it');nT.focus();return}
  const k=PICKS.indexOf(j);if(k>=0)PICKS.splice(k,1);else{if(PICKS.length>=MAXP){say('The ledge holds eight. Unpick one first');return}PICKS.push(j)}
  save();knock();refreshAll();caption();
}
const msg=byId('msg');let mt;function say(s){msg.textContent=s;msg.style.opacity=1;clearTimeout(mt);mt=setTimeout(()=>msg.style.opacity=0,2200)}
byId('nameF').addEventListener('submit',e=>{e.preventDefault();if(chosen<NI)return;const j=chosen-NI,t=nT.value.trim(),a=nA.value.trim();
  if(t)NAMES[j]={t,a};else{delete NAMES[j];const k=PICKS.indexOf(j);if(k>=0)PICKS.splice(k,1)}
  save();dress(j);refreshAll();caption();knock();nT.blur();nA.blur()});
pickB.onclick=()=>{if(chosen>=NI){const j=chosen-NI;if(!NAMES[j]&&nT.value.trim()){NAMES[j]={t:nT.value.trim(),a:nA.value.trim()};dress(j);save();refreshAll();caption()}togglePick(j)}};

// ---- input
const ray=new THREE.Raycaster(),mp=new THREE.Vector2(),look=new THREE.Vector2();
function hitAt(e){mp.set(e.clientX/width()*2-1,-(e.clientY/height())*2+1);ray.setFromCamera(mp,eye);if(pull.visible&&pulled>=0&&ray.intersectObject(pull,false).length)return chosen;
  const h=ray.intersectObjects(objs.concat([books],pickG.children),true).find(h=>!h.object.isLineSegments&&(h.object!==books||(!PICKS.includes(h.instanceId)&&h.instanceId!==pulled&&h.instanceId!==returning)));if(!h)return -1;if(h.object===books)return NI+h.instanceId;if(h.object.parent===pickG)return NI+h.object.userData.j;let o=h.object;while(o&&!objs.includes(o))o=o.parent;return o?o.userData.i:-1}
function key(e,typing){
  const target=e.composedPath()[0];
  if(e.key==='Escape'){
    e.preventDefault();
    if(!ed.inert)openEd(false);
    else if(!dials.hidden){dials.hidden=true;surface.focus()}
    else if(chosen>=0){back();surface.focus()}
    else close();
    return;
  }
  if(!started||typing||!ed.inert||!dials.hidden||e.metaKey||e.ctrlKey||e.altKey)return;
  if(e.key.startsWith('Arrow')){e.preventDefault();surface.focus();move(/Right|Down/.test(e.key)?1:-1)}
  else if((e.key==='Enter'||e.key===' ')&&!target.closest('button')){e.preventDefault();choose(hi)}
  else if(e.code==='KeyP'&&chosen>=NI&&!e.repeat)togglePick(chosen-NI);
}
let lastHover=0,pan=0,aim=0,drag=null,swiped=false;
surface.style.touchAction='none';
surface.addEventListener('pointerdown',e=>{
  swiped=false;
  if(width()/height()<1.2&&chosen<0){
    drag={x:e.clientX,aim};
    surface.setPointerCapture(e.pointerId);
  }
});
surface.addEventListener('lostpointercapture',()=>drag=null);
surface.addEventListener('pointermove',e=>{
  if(drag){
    const dx=drag.x-e.clientX;
    if(Math.abs(dx)>6)swiped=true;
    if(swiped)aim=THREE.MathUtils.clamp(drag.aim+dx/width()*.68,-.49,.49);
    return;
  }
  look.set(e.clientX/width()-.5,e.clientY/height()-.5);if(!started||e.target!==surface)return;const now=performance.now();if(now-lastHover<50)return;lastHover=now;const i=hitAt(e);
  if(chosen<0&&i>=0&&i!==hi){hi=i;knock(true);caption()}setHov(chosen<0&&i>=NI?i-NI:-1);surface.style.cursor=i>=0?'pointer':''});
surface.addEventListener('click',e=>{if(!started||swiped)return;const i=hitAt(e);if(i>=0&&i!==chosen)choose(i);else back()});
const sb=byId('snd');
sb.onclick=()=>{soundOn=!soundOn;sb.setAttribute('aria-pressed',soundOn);if(soundOn)startSound();else silence()};

// ---- edit panel
const ed=byId('ed'),eb=byId('edit');
const openEd=o=>{ed.classList.toggle('on',o);eb.setAttribute('aria-expanded',o);ed.inert=!o;
  host.classList.toggle('editing',o);
  surface.inert=o;
  if(o){dials.hidden=true;drawEd();byId('edX').focus()}else surface.focus()};
eb.onclick=()=>openEd(!ed.classList.contains('on'));byId('edX').onclick=()=>openEd(false);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function drawEd(){
  const pl=byId('picks');
  pl.innerHTML=PICKS.length?PICKS.map((j,k)=>`<li><div><b>${esc(NAMES[j].t)}</b><span>${esc(NAMES[j].a||'')}</span></div><button data-a="up" data-j="${j}" aria-label="Move left" ${k?'':'disabled'}>←</button><button data-a="down" data-j="${j}" aria-label="Move right" ${k<PICKS.length-1?'':'disabled'}>→</button><button data-a="unpick" data-j="${j}">Unpick</button></li>`).join(''):'<li><span>Nothing picked yet. Name a book and pick it.</span></li>';
  const q=byId('q').value.trim().toLowerCase();
  const js=Object.keys(NAMES).map(Number).filter(j=>!q||(NAMES[j].t+' '+NAMES[j].a).toLowerCase().includes(q)).sort((a,b)=>NAMES[a].t.localeCompare(NAMES[b].t));
  byId('named').innerHTML=js.length?js.map(j=>`<li><div><b>${esc(NAMES[j].t)}</b><span>${esc(NAMES[j].a||'')}</span></div><button data-a="show" data-j="${j}">Show</button><button data-a="pick" data-j="${j}" aria-pressed="${PICKS.includes(j)}">${PICKS.includes(j)?'Picked':'Pick'}</button><button data-a="clear" data-j="${j}" aria-label="Unname">✕</button></li>`).join(''):'<li><span>'+(q?'No match.':'No named books yet. Every book starts unnamed.')+'</span></li>';
}
ed.addEventListener('click',e=>{const b=e.target.closest('button[data-a]');if(!b)return;const j=+b.dataset.j,a=b.dataset.a,k=PICKS.indexOf(j);
  if(a==='up'&&k>0){[PICKS[k-1],PICKS[k]]=[PICKS[k],PICKS[k-1]]}
  else if(a==='down'&&k<PICKS.length-1){[PICKS[k+1],PICKS[k]]=[PICKS[k],PICKS[k+1]]}
  else if(a==='unpick'||a==='pick'){togglePick(j);return}
  else if(a==='clear'){delete NAMES[j];if(k>=0)PICKS.splice(k,1);if(chosen===NI+j)back()}
  else if(a==='show'){openEd(false);if(chosen!==NI+j)choose(NI+j);nT.focus();nT.select();return}
  save();knock(true);refreshAll();caption()});
byId('q').addEventListener('input',drawEd);
function addBook(pick){const t=byId('aT').value.trim(),a=byId('aA').value.trim();if(!t){byId('aT').focus();return}
  const free=bookList.map((_,j)=>j).filter(j=>!NAMES[j]&&j!==pulled);const j=free[Math.floor(Math.random()*free.length)];if(j==null){say('Every book has a name');return}
  NAMES[j]={t,a};if(pick){if(PICKS.length<MAXP)PICKS.push(j);}
  save();byId('aT').value='';byId('aA').value='';refreshAll();knock();say(pick&&PICKS.includes(j)?'On the ledge':pick?'Shelved. The ledge holds eight.':'Shelved');
  if(!pick){hi=NI+j;setHov(j);setTimeout(()=>{if(hov===j&&chosen<0)setHov(-1)},2500)}}
byId('addF').addEventListener('submit',e=>{e.preventDefault();addBook(false)});
byId('addPick').onclick=()=>addBook(true);
byId('copy').onclick=async()=>{const txt=PICKS.map(j=>NAMES[j].t+(NAMES[j].a?' — '+NAMES[j].a:'')).join('\n')||'(no picks yet)';try{await navigator.clipboard.writeText(txt);say('Copied')}catch(_){say('Could not copy here')}};
let armed=0;const rb=byId('reset');rb.onclick=()=>{if(Date.now()-armed>3000){armed=Date.now();rb.textContent='Tap again to clear';setTimeout(()=>rb.textContent='Clear everything',3000);return}armed=0;NAMES={};PICKS=[];save();if(chosen>=0)back();refreshAll();rb.textContent='Clear everything';say('Cleared')};

/* A wake of loose type follows a book out, then circles its cover. */
const letters=document.createElement('canvas');letters.width=512;letters.height=64;
const ink=letters.getContext('2d');ink.font='40px '+family;ink.fillStyle='#ffeac5';
ink.textBaseline='middle';ink.textAlign='center';
Array.from('✦·≈N/A⁕~').forEach((c,i)=>ink.fillText(c,i*64+32,32));
const wakeGeo=new THREE.BufferGeometry(),letterN=84,wakePos=new THREE.BufferAttribute(new Float32Array(letterN*3),3);
wakeGeo.setAttribute('position',wakePos);
wakeGeo.setAttribute('offset',new THREE.BufferAttribute(Float32Array.from({length:letterN},(_,i)=>i/letterN),1));
const wakeMat=new THREE.ShaderMaterial({
  transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
  uniforms:{sheet:{value:new THREE.CanvasTexture(letters)},life:{value:0},scalePx:{value:1}},
  vertexShader:`
    attribute float offset; uniform float life,scalePx; varying float id,fade;
    void main(){
      id=mod(floor(offset*103.),8.);
      fade=(.54+.35*sin(75.*offset+life*4.))*smoothstep(0.,.4,life);
      vec4 mv=modelViewMatrix*vec4(position,1.);
      gl_Position=projectionMatrix*mv;
      gl_PointSize=(.06+.105*fract(offset*33.))*scalePx/max(1.,-mv.z);
    }`,
  fragmentShader:`
    varying float id,fade;uniform sampler2D sheet;
    void main(){
      vec4 c=texture2D(sheet,vec2((id+gl_PointCoord.x)/8.,1.-gl_PointCoord.y));
      gl_FragColor=vec4(c.rgb,c.a*fade);
    }`
});
const wake=new THREE.Points(wakeGeo,wakeMat),origin=new V();
wake.frustumCulled=false;wake.visible=false;hull.add(wake);
function typeWake(dt){
  wake.visible=pulled>=0&&!still;
  if(!wake.visible)return;
  const age=wakeMat.uniforms.life.value+=dt;
  wakeMat.uniforms.scalePx.value=R.domElement.height;
  for(let i=0;i<letterN;i++){
    const f=i/letterN,p=THREE.MathUtils.smoothstep(age-f*.94,0,1.6);
    const a=age*.62+f*18.85+Math.sin(i*12.1)*.14,b=p*(1.22+.42*Math.sin(i*17.7+age*.51));
    wakePos.setXYZ(i,origin.x+(front.x-origin.x)*p+Math.cos(a)*b,
      origin.y+(front.y-origin.y)*p+Math.sin(a)*b*.58+(f-.5)*1.91*p,
      origin.z+(front.z-origin.z)*p+Math.sin(a)*b*.7);
  }
  wakePos.needsUpdate=true;
}

// ---- loop
const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
const camFrom=new THREE.Vector3(0,22,5),camTo=new THREE.Vector3(0,3.7,10.6),tgt=new THREE.Vector3(0,3.1,-1.5),front=new THREE.Vector3(0,3.4,2.2);
const ease=x=>x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2;
let t=0,flick=0;
const goalPos=new THREE.Vector3(),goalScale=new THREE.Vector3(),swingEye=new THREE.Vector3(),swingTarget=new THREE.Vector3();
function frame(dt,elapsed){
  t+=dt;
  const aspect=width()/height();
  const retreat=Math.max(0,Math.min(1.4,11*(1.32/aspect-1)));
  pan+=((aspect<1.2&&chosen<0?aim:0)-pan)*(1-Math.exp(-dt*12));
  front.z=2.2+retreat;
  const sway=still?0:cfg.roll;
  hull.rotation.z=bob.rotation.x*sway;
  hull.rotation.x=bob.rotation.z*sway;
  hull.position.y=(bob.position.y+DEPTH)*.75*sway;
  ambient.intensity=cfg.ambient;interior.fog.density=cfg.haze*12/(12+retreat);
  tide.value=still?0:t;drift.value=Math.sin(state.h)*.68;
  const reach=16,theta=state.h;
  swell.value=still?0:.23*Math.tanh(swH(state.x-reach*Math.cos(theta),state.z+reach*Math.sin(theta),state.t)-boat.position.y);
  blue.position.x=1.2+2.25*Math.sin(t*.48);
  blue.intensity=(1.45+.29*Math.sin(t*1.2))*cfg.threads/.09;floorM.emissiveIntensity=cfg.floor;
  CANDLES[0].base=cfg.ledge;CANDLES[1].base=cfg.cluster;CANDLES[4].base=cfg.step;
  CANDLES.forEach(c=>{const n=Math.sin(t*9.1+c.ph)*.5+Math.sin(t*23.7+c.ph*2)*.3+Math.sin(t*3.3+c.ph)*.4+(Math.random()-.5)*.25;
    const gust=flick>0?.55:1;if(c.L)c.L.intensity=c.base*(1+n*cfg.flicker)*gust;c.fl.scale.set(1+n*.08,2.4+n*.35,1+n*.08);
    c.fl.position.x=Math.sin(t*1.7+c.ph)*.012-hull.rotation.z*.4;c.fl.rotation.z=-hull.rotation.z*2.5+n*.05;c.halo.material.opacity=.75+n*.15});
  if(!still&&Math.random()<dt*.08)flick=.5+Math.random()*.4;flick=Math.max(0,flick-dt);
  if(sea&&AC)sea.gain.value=.3+Math.min(.18,Math.abs(hull.rotation.z)*1.6);
  drawCaus(t*(still?.2:1));
  const p=dg.attributes.position.array;for(let i=0;i<dN;i++){p[i*3+1]+=dt*.04;if(p[i*3+1]>7)p[i*3+1]=0}dg.attributes.position.needsUpdate=true;
  const k=1-Math.pow(.02,dt);
  objs.forEach((o,i)=>{const sel=o.userData.i===chosen,h=o.userData.i===hi&&chosen<0,goal=sel?front:o.userData.home;
    o.position.lerp(goalPos.set(goal.x,goal.y+(h?.12:0),goal.z),k);const s=sel?1.8:.8;o.scale.lerp(goalScale.setScalar(s),k);
    o.rotation.y=sel?o.rotation.y+dt*.5:o.rotation.y*(1-k)});
  if(pulled>=0){
    const b=bookList[pulled],big=goalScale.set(b.lay?b.h:Math.max(b.w,.1),2.31,1.64);
    pull.position.lerp(front,k);pull.scale.lerp(big,k);_q.setFromEuler(_e.set(0,-Math.PI/2+Math.sin(t*.5)*.5,0));pull.quaternion.slerp(_q,k)}
  else if(returning>=0){const b=bookList[returning];pull.position.lerp(b.pos,k*1.5);pull.scale.lerp(b.scale,k*1.5);pull.quaternion.slerp(b.quat,k*1.5);if(pull.position.distanceTo(b.pos)<.03){const r=returning;returning=-1;pull.visible=false;setBook(r);upd();knock(true)}}
  if(intro>0&&intro<1)intro=Math.min(1,intro+elapsed/(still?.5:cfg.swing));
  const e=ease(intro),c=swingEye.copy(camFrom).lerp(camTo,e);
  // Cross the hatch before arcing out to see the whole room.
  c.z-=9.1*Math.sin(Math.PI*Math.pow(e,1.86))**2;
  c.x+=look.x*.66*e;c.y-=look.y*.5*e;
  if(eye.aspect!==aspect||eye.fov!==cfg.fov){eye.aspect=aspect;eye.fov=cfg.fov;eye.updateProjectionMatrix()}
  c.z+=e*retreat;
  eye.position.copy(c);eye.lookAt(swingTarget.set(0,-2,0).lerp(tgt,e));
  eye.rotateY(-pan*e);
  outline.visible=e<.62;shell.opacity=.065*(1-THREE.MathUtils.smoothstep(e,.14,.62));
  typeWake(dt);
  R.render(interior,eye);
}
function enter(){
  loadStep();traceHull();
  started=true;hi=0;chosen=pulled=returning=hov=-1;pull.visible=false;
  pan=aim=0;drag=null;swiped=false;look.set(0,0);intro=still?1:.0001;
  byId('q').value='';byId('addF').reset();armed=0;rb.textContent='Clear everything';
  msg.style.opacity=0;dials.hidden=true;
  refreshAll();caption();startSound();
  veil(0,false);dialog.showModal();openEd(false);
}
function exit(){started=false;dialog.close();R.domElement.focus({preventScroll:true})}
const fadeLayer=byId('fade');
function veil(value,show){
  fadeLayer.style.opacity=value;
  host.classList.toggle('crossing',!show);
}
return {enter,exit,key,frame,silence,veil};
}
return {cfg,open,close,render,get on(){return active}};
})();
