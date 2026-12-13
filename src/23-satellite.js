// 23 · Satellite (draft): the large map. A copy of the old site's Sextant ("a constellation lens over the whole sea"), remade for the new islands.
// The camera rises straight up over the archipelago and the live sea shows through a dark veil. Each island's items gather as stars in a loose
// cluster above it, coloured by kind (book, film, sound, other); "responding to" draws a faint line between two stars. Islands not yet visited
// sit under cloud, and their stars stay hidden until you have sailed there. Island positions are read from SESS.placed every time, never copied,
// so the map follows any new layout (kinship, new sessions). Old Sextant parts left out: the voyager filter (it lists people's names) and
// Open Record (there is no record page yet); a filter by kind and by your own library stands in.
// Opens from the menu ("Satellite") or key T. Space and the arrow keys step through the stars, Enter pins one, Escape or T surfaces.
// Dev panel: the "dev" button in the Satellite's corner, or Shift+T. Globals: SAT.
const SAT=(()=>{
  const cfg={veil:.58,star:1,glow:.35,cloud:true,cloudK:.6,drift:1,lines:true,labels:true,boatMark:true,rise:1.4,spread:.9,margin:1.12,jump:true};
  const CFG0=Object.assign({},cfg);
  try{Object.assign(cfg,JSON.parse(localStorage.getItem('navis-satellite')||'{}'))}catch(_){}
  const saveCfg=()=>{try{localStorage.setItem('navis-satellite',JSON.stringify(cfg))}catch(_){}};
  // the Sextant's star colours: all pale, so each holds its contrast on the dark sky, with a dark rim
  const KIND={b:['book','#ffffff'],f:['film','#a6fff0'],s:['sound','#ffc9ee'],o:['other','#fff4d6']};
  const kindOf=m=>{const v=String(m||'').toLowerCase();if(v.includes('book'))return'b';if(/film|movie|video|documentary|tv|series|anime|cartoon|screening/.test(v))return'f';if(/sound|music|album|song|audio|podcast|record|vinyl|cd|ost|radio/.test(v))return's';return'o'};
  const hash=s=>{let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0};
  const rng0=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
  const css=document.createElement('style');css.textContent=`
.sat{position:fixed;inset:0;z-index:8;pointer-events:none;font-family:var(--font);color:#f4f4f4}
.sat[hidden]{display:none}
.saton .ll,.saton .hud,.saton .menu,.saton .keys{visibility:hidden}
.sat-veil{position:absolute;inset:0;background:#050510;pointer-events:none}
.sat canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:auto;cursor:grab;outline:none}
.sat canvas.drag{cursor:grabbing}
.sat-top{position:absolute;top:calc(14px + env(safe-area-inset-top,0px));right:max(16px,env(safe-area-inset-right,0px));display:flex;gap:14px;align-items:baseline;pointer-events:auto}
.sat-title{position:absolute;top:calc(18px + env(safe-area-inset-top,0px));left:max(20px,env(safe-area-inset-left,0px));font-size:13px;letter-spacing:.04em;pointer-events:none}
.sat-title small{display:block;color:#9aa0b8;font-size:11px;margin-top:2px}
.sat button{font:inherit;color:#f4f4f4;background:none;border:0;padding:2px 0;font-size:14px;font-weight:500;text-decoration:underline;text-underline-offset:4px;text-decoration-thickness:1px;cursor:pointer}
.sat button:hover{text-decoration-thickness:2px}
.sat button:focus-visible{outline:2px solid #6f8fff;outline-offset:3px}
.sat-kinds{position:absolute;left:max(20px,env(safe-area-inset-left,0px));bottom:calc(18px + env(safe-area-inset-bottom,0px));display:flex;flex-wrap:wrap;gap:6px 18px;align-items:baseline;pointer-events:auto;font-size:13px}
.sat-kinds button{text-decoration:none;color:#9aa0b8;border-bottom:1.5px solid transparent;border-radius:0}
.sat-kinds button[aria-pressed=true]{color:#f4f4f4;border-bottom-color:#f4f4f4}
.sat-kinds i{display:inline-block;width:7px;height:7px;border-radius:50%;margin-right:6px;vertical-align:1px;box-shadow:0 0 0 1.5px #050510}
.sat-card{position:absolute;right:max(16px,env(safe-area-inset-right,0px));bottom:calc(18px + env(safe-area-inset-bottom,0px));width:min(290px,calc(100% - 32px));padding:14px 16px;background:rgba(5,5,16,.86);border:1px solid rgba(244,244,244,.28);pointer-events:auto;font-size:13px;line-height:1.5}
.sat-card[hidden]{display:none}
.sat-card h2{margin:0 0 2px;font-size:16px;font-weight:500;line-height:1.3;overflow-wrap:anywhere}
.sat-card p{margin:0;color:#9aa0b8}
.sat-card .sat-re{margin-top:6px;color:#6f8fff;font-style:italic}
.sat-card .sat-row{display:flex;gap:16px;justify-content:flex-end;margin-top:10px}
.sat-tip{position:absolute;pointer-events:none;max-width:15rem;padding:6px 9px;background:#f4f4f4;color:#050510;font-size:12px;line-height:1.4;box-shadow:0 4px 18px rgba(0,0,0,.4)}
.sat-tip[hidden]{display:none}
.sat-tip b{font-weight:500;display:block}
.sat-tip span{color:#55586a}
.sat-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.sat-sr:focus-within{position:absolute;left:max(20px,env(safe-area-inset-left,0px));top:70px;width:auto;height:auto;max-height:60vh;overflow:auto;clip:auto;white-space:normal;background:rgba(5,5,16,.92);padding:10px 14px;border:1px solid rgba(244,244,244,.28);pointer-events:auto;font-size:13px}
.sat-sr ul{list-style:none;margin:0;padding:0}.sat-sr li li{padding-left:12px}
.sat-dev{position:absolute;left:max(20px,env(safe-area-inset-left,0px));top:calc(64px + env(safe-area-inset-top,0px));width:min(300px,calc(100% - 40px));max-height:calc(100% - 150px);overflow:auto;padding:12px 14px;background:rgba(5,5,16,.9);border:1px solid rgba(244,244,244,.28);pointer-events:auto;font-size:12px}
.sat-dev[hidden]{display:none}
.sat-dev h3{margin:0 0 8px;font-size:11px;font-weight:500;letter-spacing:.1em;color:#9aa0b8;text-transform:uppercase}
.sat-dev label{display:grid;grid-template-columns:minmax(0,1fr) 44px;gap:2px 8px;padding:5px 0;border-top:1px solid rgba(244,244,244,.14)}
.sat-dev label.ck{grid-template-columns:minmax(0,1fr) auto}
.sat-dev input[type=range]{grid-column:1/3;width:100%;accent-color:#f4f4f4;margin:2px 0}
.sat-dev output{text-align:right;color:#9aa0b8}
.sat-dev .sat-row{display:flex;gap:16px;justify-content:flex-end;padding-top:8px;border-top:1px solid rgba(244,244,244,.14)}
`;document.head.appendChild(css);
  const root=document.createElement('div');root.className='sat';root.hidden=true;root.setAttribute('role','dialog');root.setAttribute('aria-label','Satellite: the map of the islands');
  root.innerHTML='<div class="sat-veil"></div><canvas tabindex="0" aria-label="the map. Space or the arrow keys step through the stars, Enter pins one, Escape returns to the sea"></canvas>'+
    '<div class="sat-title">Satellite<small>draft · the islands from above</small></div>'+
    '<div class="sat-top"><button type="button" data-dev aria-expanded="false">dev</button><button type="button" data-surface>Surface</button></div>'+
    '<div class="sat-kinds" role="group" aria-label="show stars of"></div>'+
    '<div class="sat-tip" hidden></div><div class="sat-card" hidden role="status" aria-live="polite"></div>'+
    '<nav class="sat-sr" aria-label="islands and their items"></nav><div class="sat-dev" hidden role="group" aria-label="Satellite dev panel"></div>';
  document.body.appendChild(root);
  const veil=root.querySelector('.sat-veil'),cv2=root.querySelector('canvas'),g=cv2.getContext('2d'),tip=root.querySelector('.sat-tip'),card=root.querySelector('.sat-card'),srNav=root.querySelector('.sat-sr'),dev=root.querySelector('.sat-dev'),kindsEl=root.querySelector('.sat-kinds');
  const S0={on:false,k:0,from:new THREE.Vector3(),fromQ:new THREE.Quaternion(),up0:new THREE.Vector3(),panX:0,panZ:0,zoom:1,filter:'all',pin:null,hover:null,hoverIsl:null,stars:[],isles:[],lines:[],t:0};
  // ---- what is on the map, read fresh from the islands each time it opens ----
  const visitedSet=()=>{let v=[];try{v=JSON.parse(localStorage.getItem('navis-visited')||'[]')}catch(_){}return new Set(v.map(String))};
  const hiddenIsl=(I,vis)=>{const vm=I.visibility||'auto';if(vm==='always-visible')return false;if(vm==='always-shrouded'||vm==='proximity-mist')return true;
    return !!SESS.hide&&!vis.has(String(I.s.n))&&!(SESS.attended||[]).map(String).includes(String(I.s.n))};
  const notesOf=id=>typeof NOTES!=='undefined'&&NOTES.count?NOTES.count(id):0;   // comments, once 25-comments.js is in: a star grows a little with its notes, as in the Sextant
  const keptHas=id=>typeof LEDGER!=='undefined'&&LEDGER.has(id);
  function build(){
    const vis=visitedSet(),placed=(typeof SESS!=='undefined'&&SESS.placed)||[];S0.isles=[];S0.stars=[];
    placed.forEach(I=>{if(!I||!I.s)return;const hid=hiddenIsl(I,vis);const isle={I,n:I.s.n,x:I.cx,z:I.cz,R:I.R||200,hid,stars:[]};S0.isles.push(isle);
      const items=I.s.items||[],r=rng0(hash('sat:'+I.s.n)),tilt=r()*Math.PI,squash=.65+r()*.35,rad=isle.R*cfg.spread+Math.sqrt(items.length)*isle.R*.06,placedPts=[];
      items.forEach((it,j)=>{let best=null,bd=-1;for(let c=0;c<16;c++){const a=r()*Math.PI*2,reach=rad*(.3+.7*Math.sqrt(r())),ex=reach*Math.cos(a),ez=reach*Math.sin(a)*squash;
          const x=isle.x+ex*Math.cos(tilt)-ez*Math.sin(tilt),z=isle.z+ex*Math.sin(tilt)+ez*Math.cos(tilt);let near=Infinity;placedPts.forEach(p=>{const d=(p.x-x)**2+(p.z-z)**2;if(d<near)near=d});if(near>bd){bd=near;best={x,z}}}
        placedPts.push(best);const st={id:I.s.n+':'+j,isle,j,it,k:kindOf(it.media),x:best.x,z:best.z,sx:0,sy:0};isle.stars.push(st);S0.stars.push(st)})});
    // "responding to": matched loosely by title, and split on " / " as the old site did
    const byTitle=new Map();S0.stars.forEach(st=>{const t=String(st.it.title||'').trim().toLowerCase();if(t&&!byTitle.has(t))byTitle.set(t,st)});
    S0.lines=[];S0.stars.forEach(st=>{if(!st.it.re)return;String(st.it.re).split(' / ').forEach(p=>{const o=byTitle.get(p.trim().toLowerCase());if(o&&o!==st)S0.lines.push([st,o])})});
    buildSR();
  }
  const shown=st=>!st.isle.hid&&(S0.filter==='all'||(S0.filter==='kept'?keptHas(st.id):st.k===S0.filter));
  // ---- the frame: straight down over every island, north up ----
  const _v=new THREE.Vector3(),_m=new THREE.Matrix4(),_q=new THREE.Quaternion(),_e=new THREE.Vector3(),_up=new THREE.Vector3(0,0,-1);
  function frameAll(){let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity;S0.isles.forEach(i=>{x0=Math.min(x0,i.x-i.R*1.4);x1=Math.max(x1,i.x+i.R*1.4);z0=Math.min(z0,i.z-i.R*1.4);z1=Math.max(z1,i.z+i.R*1.4)});
    if(!isFinite(x0)){x0=state.x-1500;x1=state.x+1500;z0=state.z-1500;z1=state.z+1500}
    const asp=Math.max(.3,innerWidth/Math.max(1,innerHeight)),tv=Math.tan(cam.fov*Math.PI/360),h=Math.max((z1-z0)/2/tv,(x1-x0)/2/(tv*asp))*cfg.margin;return{cx:(x0+x1)/2,cz:(z0+z1)/2,h:Math.max(900,h)}}
  let F=null;
  function camStep(dt){if(!S0.on&&S0.k<=0)return false;
    S0.k=Math.max(0,Math.min(1,S0.k+(S0.on?1:-1)*dt/Math.max(.2,cfg.rise)));
    if(!S0.on&&S0.k<=0){cam.up.copy(S0.up0);root.hidden=true;document.body.classList.remove('saton');return false}
    const e=S0.k*S0.k*(3-2*S0.k),h=F.h*S0.zoom,tx=F.cx+S0.panX,tz=F.cz+S0.panZ;
    _e.set(tx,h,tz+.01);cam.position.copy(S0.from).lerp(_e,e);
    _m.lookAt(_e,_v.set(tx,0,tz),_up);_q.setFromRotationMatrix(_m);cam.quaternion.copy(S0.fromQ).slerp(_q,e);
    cam.far=Math.max(42000,h*1.6);cam.updateProjectionMatrix();
    veil.style.opacity=(cfg.veil*e).toFixed(3);cv2.style.opacity=e.toFixed(3);
    S0.t+=dt;draw();return true}
  // ---- drawing ----
  const proj=(x,y,z)=>{_v.set(x,y,z).project(cam);return[(_v.x+1)/2*innerWidth,(1-_v.y)/2*innerHeight,_v.z<1]};
  const upp=()=>{const d=Math.max(1,cam.position.y);return 2*d*Math.tan(cam.fov*Math.PI/360)/innerHeight};   // world units per pixel at sea level
  function star(x,y,r,col,a,ring){g.globalAlpha=a*cfg.glow;const gr=g.createRadialGradient(x,y,0,x,y,r*3.4);gr.addColorStop(0,'rgba(207,217,255,.9)');gr.addColorStop(1,'rgba(207,217,255,0)');g.fillStyle=gr;g.beginPath();g.arc(x,y,r*3.4,0,7);g.fill();
    g.globalAlpha=a;g.beginPath();for(let k=0;k<10;k++){const an=k*Math.PI/5,rr=k%2?r*.45:r;g[k?'lineTo':'moveTo'](x+Math.sin(an)*rr,y-Math.cos(an)*rr)}g.closePath();g.fillStyle=col;g.strokeStyle='#050510';g.lineWidth=1.5;g.stroke();g.fill();
    if(ring){g.globalAlpha=1;g.strokeStyle='#6f8fff';g.lineWidth=1.5;g.beginPath();g.arc(x,y,r*2.2,0,7);g.stroke()}g.globalAlpha=1}
  function cloud(isle,px,py,rp){const r=rng0(hash('cloud:'+isle.n)),n=7+Math.floor(r()*5),t=S0.t*cfg.drift;
    for(let k=0;k<n;k++){const a=r()*Math.PI*2,d=r()*rp*.75,s=rp*(.45+r()*.5),ox=Math.cos(a+t*.03*(r()-.5))*d+Math.sin(t*.12+k)*rp*.05,oy=Math.sin(a)*d*.8;
      const gr=g.createRadialGradient(px+ox,py+oy,0,px+ox,py+oy,s);gr.addColorStop(0,'rgba(236,238,246,'+(.55*cfg.cloudK).toFixed(3)+')');gr.addColorStop(.6,'rgba(220,224,236,'+(.3*cfg.cloudK).toFixed(3)+')');gr.addColorStop(1,'rgba(220,224,236,0)');
      g.fillStyle=gr;g.beginPath();g.arc(px+ox,py+oy,s,0,7);g.fill()}}
  function draw(){const dpr=Math.min(devicePixelRatio||1,2),W=innerWidth,H=innerHeight;if(cv2.width!==Math.round(W*dpr)||cv2.height!==Math.round(H*dpr)){cv2.width=Math.round(W*dpr);cv2.height=Math.round(H*dpr)}
    g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,W,H);const u=upp();
    S0.isles.forEach(i=>{const p=proj(i.x,0,i.z);i.sx=p[0];i.sy=p[1];i.sr=i.R/u});
    S0.stars.forEach(st=>{const p=proj(st.x,40,st.z);st.sx=p[0];st.sy=p[1]});
    // islands: a hairline ring and the session number; hover shows its card
    S0.isles.forEach(i=>{g.globalAlpha=i===S0.hoverIsl?.5:.18;g.strokeStyle='#f4f4f4';g.lineWidth=1;g.setLineDash(i.hid?[3,5]:[]);g.beginPath();g.arc(i.sx,i.sy,i.sr*1.02,0,7);g.stroke();g.setLineDash([]);g.globalAlpha=1});
    if(cfg.lines){S0.lines.forEach(([a,b])=>{if(!shown(a)||!shown(b))return;const hot=S0.pin&&(S0.pin===a||S0.pin===b)||S0.hover&&(S0.hover===a||S0.hover===b);
      g.globalAlpha=hot?.85:.28;g.strokeStyle=hot?'#6f8fff':'#f4f4f4';g.lineWidth=hot?1.5:1;g.beginPath();g.moveTo(a.sx,a.sy);g.lineTo(b.sx,b.sy);g.stroke()});g.globalAlpha=1}
    const base=Math.max(3.2,Math.min(9,2.6+ (1/u)*30))*cfg.star;
    S0.stars.forEach(st=>{if(st.isle.hid)return;const on=shown(st),r=base*(1+Math.min(notesOf(st.id),4)*.12),hot=st===S0.hover||st===S0.pin;
      star(st.sx,st.sy,hot?r*1.25:r,KIND[st.k][1],on?.86:.07,st===S0.pin)});
    if(cfg.cloud)S0.isles.forEach(i=>{if(i.hid)cloud(i,i.sx,i.sy,i.sr*1.25)});
    if(cfg.labels){g.font='500 12px '+getComputedStyle(document.body).fontFamily;g.textAlign='center';S0.isles.forEach(i=>{const t=String(i.n);g.fillStyle='rgba(5,5,16,.75)';const w=g.measureText(t).width+8;g.fillRect(i.sx-w/2,i.sy+i.sr*1.1+2,w,16);g.fillStyle=i.hid?'#9aa0b8':'#f4f4f4';g.fillText(t,i.sx,i.sy+i.sr*1.1+14)})}
    if(cfg.boatMark){const p=proj(state.x,0,state.z),fx=-Math.cos(state.h),fz=Math.sin(state.h),q=proj(state.x+fx*60,0,state.z+fz*60),an=Math.atan2(q[1]-p[1],q[0]-p[0]);
      g.save();g.translate(p[0],p[1]);g.rotate(an);g.fillStyle='#f4f4f4';g.strokeStyle='#050510';g.lineWidth=1.5;g.beginPath();g.moveTo(9,0);g.lineTo(-6,5);g.lineTo(-3,0);g.lineTo(-6,-5);g.closePath();g.stroke();g.fill();g.restore();
      const pulse=(Math.sin(S0.t*2.4)+1)/2;g.globalAlpha=.5*(1-pulse);g.strokeStyle='#f4f4f4';g.beginPath();g.arc(p[0],p[1],8+pulse*14,0,7);g.stroke();g.globalAlpha=1}}
  // ---- cards ----
  const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const isleLine=s=>'island '+esc(s.n)+(s.date?' · '+esc(s.date):'')+(s.theme?' · '+esc(s.theme):'');
  function showTip(x,y){if(S0.hover){const st=S0.hover;tip.innerHTML='<b>'+esc(st.it.title)+'</b><span>'+esc([st.it.author,KIND[st.k][0]].filter(Boolean).join(' · '))+'</span>'}
    else if(S0.hoverIsl){const i=S0.hoverIsl;tip.innerHTML='<b>'+isleLine(i.I.s)+'</b><span>'+(i.hid?'not yet visited: sail there to see what it holds':(i.stars.length?i.stars.length+' items':'spoken only, no items'))+'</span>'}
    else{tip.hidden=true;return}tip.hidden=false;const w=tip.offsetWidth,h=tip.offsetHeight;tip.style.left=Math.min(innerWidth-w-8,x+14)+'px';tip.style.top=Math.max(8,y-h-10)+'px'}
  function pin(st,focusCard){S0.pin=st;if(!st){card.hidden=true;return}
    const n=notesOf(st.id);card.innerHTML='<h2></h2><p>'+esc([st.it.author,KIND[st.k][0]].filter(Boolean).join(' · '))+'</p><p>'+isleLine(st.isle.I.s)+'</p>'+(st.it.re?'<p class="sat-re">responding to “'+esc(st.it.re)+'”</p>':'')+(n?'<p>'+n+(n===1?' note':' notes')+' in the margin</p>':'')+
      '<div class="sat-row">'+(cfg.jump?'<button type="button" data-go>carry me there (test)</button>':'')+'<button type="button" data-x>let go</button></div>';
    card.querySelector('h2').textContent=st.it.title;card.hidden=false;
    card.querySelector('[data-x]').onclick=()=>{pin(null);cv2.focus()};const go=card.querySelector('[data-go]');if(go)go.onclick=()=>{if(SESS.teleportTo)SESS.teleportTo(st.isle.n);close()};
    if(focusCard)card.querySelector('button').focus({preventScroll:true})}
  // ---- a plain list for screen readers and keyboards: every visited island and its items ----
  function buildSR(){srNav.innerHTML='';const h=document.createElement('p');h.textContent='Islands on the map. Tab into the list to hear them; choosing an item pins its star.';srNav.appendChild(h);const ul=document.createElement('ul');
    S0.isles.slice().sort((a,b)=>a.n-b.n).forEach(i=>{const li=document.createElement('li');li.textContent=i.hid?'Island '+i.n+', not yet visited':'Island '+i.n+(i.I.s.date?', '+i.I.s.date:'')+(i.stars.length?'':', spoken only');
      if(!i.hid&&i.stars.length){const u2=document.createElement('ul');i.stars.forEach(st=>{const l2=document.createElement('li'),b=document.createElement('button');b.type='button';b.textContent=st.it.title+(st.it.author?', '+st.it.author:'')+', '+KIND[st.k][0];b.onclick=()=>pin(st,true);l2.appendChild(b);u2.appendChild(l2)});li.appendChild(u2)}ul.appendChild(li)});srNav.appendChild(ul)}
  function buildKinds(){kindsEl.innerHTML='';[['all','all',null],['b','books',KIND.b[1]],['f','films',KIND.f[1]],['s','sound',KIND.s[1]],['o','other',KIND.o[1]],['kept','your library',null]].forEach(([k,label,col])=>{
    const b=document.createElement('button');b.type='button';b.innerHTML=(col?'<i style="background:'+col+'"></i>':'')+esc(label);b.setAttribute('aria-pressed',S0.filter===k);b.onclick=()=>{S0.filter=k;if(S0.pin&&!shown(S0.pin))pin(null);buildKinds()};kindsEl.appendChild(b)})}
  // ---- the dev panel: try values, copy them, lock them ----
  const SL=[['veil','veil over the sea',0,1,.01],['star','star size',.4,2.5,.05],['glow','star glow',0,1,.01],['cloudK','cloud thickness',0,1.5,.01],['drift','cloud drift',0,4,.1],['spread','star cluster spread',.3,1.8,.05],['margin','room around the islands',.8,2,.01],['rise','rise time (s)',.2,4,.1]];
  const CK=[['cloud','cloud over unvisited islands'],['lines','"responding to" lines'],['labels','island numbers'],['boatMark','your boat'],['jump','"carry me there" button (test)']];
  function buildDev(){dev.innerHTML='<h3>Satellite · dev</h3>';
    SL.forEach(([k,label,a,b,st])=>{const l=document.createElement('label');l.innerHTML='<span>'+label+'</span><output>'+cfg[k]+'</output><input type="range" min="'+a+'" max="'+b+'" step="'+st+'" value="'+cfg[k]+'">';const inp=l.querySelector('input'),o=l.querySelector('output');
      inp.oninput=()=>{cfg[k]=+inp.value;o.textContent=inp.value;saveCfg();if(k==='spread')build();if(k==='margin'&&S0.on)F=frameAll()};dev.appendChild(l)});
    CK.forEach(([k,label])=>{const l=document.createElement('label');l.className='ck';l.innerHTML='<span>'+label+'</span><input type="checkbox"'+(cfg[k]?' checked':'')+'>';l.querySelector('input').onchange=e=>{cfg[k]=e.target.checked;saveCfg();if(S0.pin)pin(S0.pin)};dev.appendChild(l)});
    const row=document.createElement('div');row.className='sat-row';row.innerHTML='<button type="button" data-v>forget visits</button><button type="button" data-r>reset</button><button type="button" data-c>copy values</button>';dev.appendChild(row);
    row.querySelector('[data-c]').onclick=e=>{const t=JSON.stringify(cfg);(navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(()=>e.target.textContent='copied',()=>{prompt('Satellite values',t)})};
    row.querySelector('[data-r]').onclick=()=>{Object.assign(cfg,CFG0);saveCfg();build();buildDev()};
    row.querySelector('[data-v]').onclick=()=>{if(SESS.forgetVisits)SESS.forgetVisits();else try{localStorage.removeItem('navis-visited')}catch(_){}build()}}
  function toggleDev(){dev.hidden=!dev.hidden;root.querySelector('[data-dev]').setAttribute('aria-expanded',!dev.hidden);if(!dev.hidden){buildDev();const f=dev.querySelector('input');if(f)f.focus()}}
  // ---- open and close ----
  function open(){if(S0.on||(window.ISLAND_LAB&&ISLAND_LAB.godMode)||(typeof cz!=='undefined'&&cz.on))return;build();buildKinds();F=frameAll();S0.panX=S0.panZ=0;S0.zoom=1;
    if(S0.k<=0){S0.from.copy(cam.position);S0.fromQ.copy(cam.quaternion);S0.up0.copy(cam.up)}S0.on=true;root.hidden=false;document.body.classList.add('saton');for(const k in K)K[k]=0;cv2.focus({preventScroll:true})}
  function close(){if(!S0.on)return;S0.on=false;S0.k=0;cam.up.copy(S0.up0);cam.far=42000;cam.updateProjectionMatrix();root.hidden=true;document.body.classList.remove('saton');pin(null);tip.hidden=true;dev.hidden=true;const c=document.getElementById('c');if(c)c.focus({preventScroll:true})}
  // on Surface the chase camera takes over at once and eases back down to the boat by itself
  root.querySelector('[data-surface]').onclick=()=>close();root.querySelector('[data-dev]').onclick=toggleDev;
  // ---- pointer: hover, pin, drag to pan, wheel to zoom ----
  const ptrs=new Map();let drag=null;
  const nearest=(x,y)=>{let b=null,bd=14*14;S0.stars.forEach(st=>{if(!shown(st))return;const d=(st.sx-x)**2+(st.sy-y)**2;if(d<bd){bd=d;b=st}});return b};
  const isleAt=(x,y)=>S0.isles.find(i=>(i.sx-x)**2+(i.sy-y)**2<(i.sr*1.05)**2)||null;
  cv2.addEventListener('pointerdown',e=>{ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});cv2.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,px:S0.panX,pz:S0.panZ,moved:false}});
  cv2.addEventListener('pointermove',e=>{if(drag&&ptrs.has(e.pointerId)){const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.abs(dx)+Math.abs(dy)>4){drag.moved=true;cv2.classList.add('drag')}if(drag.moved){const u=upp();S0.panX=drag.px-dx*u;S0.panZ=drag.pz-dy*u}}
    S0.hover=nearest(e.clientX,e.clientY);S0.hoverIsl=S0.hover?null:isleAt(e.clientX,e.clientY);showTip(e.clientX,e.clientY)});
  cv2.addEventListener('pointerup',e=>{ptrs.delete(e.pointerId);cv2.classList.remove('drag');if(drag&&!drag.moved){const st=nearest(e.clientX,e.clientY);pin(st&&st!==S0.pin?st:null)}drag=null});
  cv2.addEventListener('pointerleave',()=>{S0.hover=null;S0.hoverIsl=null;tip.hidden=true});
  cv2.addEventListener('wheel',e=>{e.preventDefault();e.stopPropagation();S0.zoom=Math.max(.25,Math.min(1.6,S0.zoom*Math.exp(Math.max(-120,Math.min(120,e.deltaY))*.0018)))},{passive:false});
  // ---- keys: T opens and closes; inside, Space and the arrows step through the stars ----
  const order=()=>S0.stars.filter(shown).sort((a,b)=>a.isle.n-b.isle.n||a.j-b.j);
  function step(d){const o=order();if(!o.length){card.hidden=false;card.innerHTML='<p>No stars to show here yet: sail to an island to see what it holds.</p>';return}let i=o.indexOf(S0.pin);i=i<0?(d>0?0:o.length-1):(i+d+o.length)%o.length;pin(o[i])}
  addEventListener('keydown',e=>{const typing=/INPUT|TEXTAREA|SELECT/.test((e.target||{}).tagName||'');
    if(!S0.on){if(e.code==='KeyT'&&!typing&&!e.metaKey&&!e.ctrlKey&&!e.altKey){e.shiftKey?(open(),toggleDev()):open();e.preventDefault()}return}
    // while the map is open, its keys are its own: the boat does not row
    if(typing&&e.key!=='Escape')return;
    if(e.key==='Escape'||(e.code==='KeyT'&&!e.shiftKey)){if(!dev.hidden&&e.key==='Escape'){toggleDev();cv2.focus()}else close()}
    else if(e.code==='KeyT'&&e.shiftKey)toggleDev();
    else if(e.key===' '||e.key==='ArrowRight'||e.key==='ArrowDown'){if(e.target===cv2||e.target===document.body||e.target===document.getElementById('c'))step(1);else return}
    else if(e.key==='ArrowLeft'||e.key==='ArrowUp'){if(e.target===cv2||e.target===document.body||e.target===document.getElementById('c'))step(-1);else return}
    else if(e.key==='Enter'&&S0.pin&&e.target===cv2){pin(S0.pin,true)}
    else if(/^[wasdWASD]$/.test(e.key)){}else return;
    e.preventDefault();e.stopPropagation()},true);
  addEventListener('keyup',e=>{if(S0.on&&/^(Arrow|[wasdWASD]$)/.test(e.key))e.stopPropagation()},true);
  // ---- the menu: Satellite, before Display ----
  {const pm=document.getElementById('pm'),tg=document.getElementById('tg');if(pm){const b=document.createElement('button');b.id='sat';b.className='bx';b.type='button';b.setAttribute('role','menuitem');b.innerHTML='<span>Satellite</span><span class="v">T</span>';
    b.addEventListener('click',()=>open());pm.insertBefore(b,tg&&tg.parentNode===pm?tg:null)}}
  return{camStep,open,close,toggle:()=>S0.on?close():open(),next:()=>step(1),prev:()=>step(-1),get on(){return S0.on},get pinned(){return S0.pin?S0.pin.id:null},cfg,refresh:build,dev:toggleDev};
})();
