// 26 · The in-game camera (draft). A camera button sits at the bottom right of the screen (key G does the same). It opens the viewfinder: the
// view is drawn through a small effects shader (exposure, contrast, colour, grain, vignette, fringe, tilt blur, posterise, ink dither), live, so
// what you see is what the photo keeps. The shutter (the round button, Space or Enter) takes the photo; the boat can be left in or out.
// Photos go to your own photo library in this browser (IndexedDB), never anywhere else; each photo has its own "offer to the gallery" switch,
// off until you turn it on, for when the main site's gallery is connected (P3). Effects dev panel: "effects" in the viewfinder, or Shift+G,
// with presets, "copy values" and reset. Draws through PHOTO.render(), called from frame() in 10 in place of R.render. Globals: PHOTO.
const PHOTO=(()=>{
  const FX0={exp:1,con:1,sat:1,warm:0,tint:0,lift:0,vig:.25,grain:.04,fringe:0,tilt:0,poster:0,dither:0,mono:0};
  const PRESETS={clear:{},silver:{con:1.15,sat:0,mono:1,grain:.09,vig:.4,lift:.04},dusk:{exp:1.05,warm:.35,tint:.08,sat:1.15,vig:.5,lift:.03},ink:{dither:1,mono:1,con:1.3,vig:0,grain:0},glass:{fringe:2.5,tilt:1,sat:1.1,vig:.3,con:1.05},faded:{con:.85,sat:.7,lift:.12,warm:.12,grain:.06}};
  const cfg={fx:Object.assign({},FX0),boat:true,stamp:true,live:true};
  try{const v=JSON.parse(localStorage.getItem('navis-camera')||'{}');if(v.fx)Object.assign(cfg.fx,v.fx);['boat','stamp','live'].forEach(k=>{if(k in v)cfg[k]=v[k]})}catch(_){}
  const saveCfg=()=>{try{localStorage.setItem('navis-camera',JSON.stringify(cfg))}catch(_){}};
  // ---- the effects pass: the scene is drawn into a target first, then through this shader onto the screen ----
  const rt=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,samples:4});
  const U={tD:{value:rt.texture},uRes:{value:new THREE.Vector2(4,4)},uT:{value:0}};Object.keys(FX0).forEach(k=>U['u_'+k]={value:cfg.fx[k]});
  const mat=new THREE.ShaderMaterial({uniforms:U,depthTest:false,depthWrite:false,
    vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:'uniform sampler2D tD;uniform vec2 uRes;uniform float uT,u_exp,u_con,u_sat,u_warm,u_tint,u_lift,u_vig,u_grain,u_fringe,u_tilt,u_poster,u_dither,u_mono;varying vec2 vUv;\n'+
      'float bay(vec2 p){vec2 a=mod(floor(p),4.);float b=mod(a.x,2.)*2.+mod(a.y,2.)*3.;b=mod(b,4.);vec2 c=floor(a/2.);float d=mod(c.x,2.)*2.+mod(c.y,2.)*3.;d=mod(d,4.);return (4.*b+d+.5)/16.;}\n'+
      'float hsh(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233))+uT*7.13)*43758.5453);}\n'+
      'vec3 tap(vec2 uv){vec2 d=(uv-.5)*u_fringe/uRes.x*2.;return vec3(texture2D(tD,uv+d).r,texture2D(tD,uv).g,texture2D(tD,uv-d).b);}\n'+
      'void main(){vec2 uv=vUv;vec3 c=tap(uv);\n'+
      ' if(u_tilt>0.){float k=pow(abs(uv.y-.5)*2.,2.4)*u_tilt*.009;vec3 s=c;for(int i=0;i<8;i++){float a=float(i)*.785398;s+=tap(uv+vec2(cos(a)*uRes.y/uRes.x,sin(a))*k);}c=s/9.;}\n'+
      ' c=pow(max(c*u_exp,0.),vec3(1./2.2));\n'+
      ' c=(c-.5)*u_con+.5;float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,u_sat*(1.-u_mono));\n'+
      ' c+=vec3(u_warm*.08+u_tint*.02,-u_tint*.04,-u_warm*.08+u_tint*.02);c=u_lift+c*(1.-u_lift);\n'+
      ' vec2 q=uv-.5;q.x*=uRes.x/uRes.y;c*=1.-u_vig*smoothstep(.25,.95,length(q));\n'+
      ' if(u_poster>0.){float n=mix(24.,3.,u_poster);c=floor(c*n+.5)/n;}\n'+
      ' if(u_dither>0.){float t=bay(gl_FragCoord.xy);vec3 d=step(vec3(t),c);c=mix(c,d,u_dither);}\n'+
      ' c+=(hsh(gl_FragCoord.xy)-.5)*u_grain;\n'+
      ' c=pow(clamp(c,0.,1.),vec3(2.2));gl_FragColor=vec4(c,1.);\n#include <encodings_fragment>\n}'});
  const quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),mat);quad.frustumCulled=false;const PS=new THREE.Scene();PS.add(quad);const PC=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
  const _sz=new THREE.Vector2();
  function pass(t){R.getDrawingBufferSize(_sz);if(rt.width!==_sz.x||rt.height!==_sz.y)rt.setSize(_sz.x,_sz.y);U.uRes.value.copy(_sz);U.uT.value=t||0;Object.keys(FX0).forEach(k=>U['u_'+k].value=cfg.fx[k]);
    const bv=boat.visible,sv=typeof shadow!=='undefined'?shadow.visible:true;if(!cfg.boat){boat.visible=false;if(typeof shadow!=='undefined')shadow.visible=false}
    R.setRenderTarget(rt);R.render(S,cam);R.setRenderTarget(null);R.render(PS,PC);boat.visible=bv;if(typeof shadow!=='undefined')shadow.visible=sv}
  // ---- the photo library: IndexedDB, this browser only ----
  let dbP=null;const db=()=>dbP||(dbP=new Promise((ok,no)=>{const r=indexedDB.open('navis-photos',1);r.onupgradeneeded=()=>r.result.createObjectStore('photos',{keyPath:'id',autoIncrement:true});r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)}));
  const tx=(mode,fn)=>db().then(d=>new Promise((ok,no)=>{const t=d.transaction('photos',mode),s=t.objectStore('photos');const out=fn(s);t.oncomplete=()=>ok(out&&out.result!==undefined?out.result:out);t.onerror=()=>no(t.error)}));
  const putP=p=>tx('readwrite',s=>s.put(p)),allP=()=>tx('readonly',s=>s.getAll()),delP=id=>tx('readwrite',s=>s.delete(id));
  // ---- the page ----
  const css=document.createElement('style');css.textContent=`
.phb{position:fixed;z-index:6;right:max(18px,env(safe-area-inset-right,0px));bottom:calc(18px + env(safe-area-inset-bottom,0px));width:46px;height:46px;display:grid;place-items:center;padding:0;color:var(--ink);background:var(--scrim);border:1px solid var(--line);border-radius:50%;cursor:pointer;backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px)}
.phb:hover{border-color:var(--ink)}.phb:focus-visible{outline:2px solid var(--mute);outline-offset:3px}.phb svg{width:22px;height:22px;display:block}
.phb[aria-pressed=true]{background:var(--ink);color:var(--bg)}
@media (pointer:coarse){.phb{bottom:calc(86px + env(safe-area-inset-bottom,0px))}}
.czon .phb,.saton .phb{display:none}
.phon .ll,.phon .hud{visibility:hidden}
.hud[aria-live]{padding-right:calc(max(16px,env(safe-area-inset-right,0px)) + 62px)!important}
.phv{position:fixed;inset:0;z-index:5;pointer-events:none;font-family:var(--font);color:#fff}
.phv[hidden]{display:none}
.phv .fr{position:absolute;inset:max(22px,4vmin);pointer-events:none}
.phv .fr i{position:absolute;width:28px;height:28px;border:0 solid rgba(255,255,255,.85)}
.phv .fr i:nth-child(1){left:0;top:0;border-left-width:1.5px;border-top-width:1.5px}.phv .fr i:nth-child(2){right:0;top:0;border-right-width:1.5px;border-top-width:1.5px}
.phv .fr i:nth-child(3){left:0;bottom:0;border-left-width:1.5px;border-bottom-width:1.5px}.phv .fr i:nth-child(4){right:0;bottom:0;border-right-width:1.5px;border-bottom-width:1.5px}
.phv .bar{position:absolute;left:50%;bottom:calc(26px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);display:flex;align-items:center;gap:22px;pointer-events:auto;padding:8px 18px;background:rgba(0,0,0,.35);border-radius:40px;backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px)}
.phv .bar button{font:inherit;font-size:13px;font-weight:500;color:#fff;background:none;border:0;padding:2px 0;cursor:pointer;text-decoration:underline;text-underline-offset:4px;text-decoration-thickness:1px}
.phv .bar button.sh{width:56px;height:56px;border-radius:50%;border:3px solid #fff;background:rgba(255,255,255,.18);text-decoration:none;padding:0}
.phv .bar button.sh:active{background:#fff}
.phv button:focus-visible,.php button:focus-visible,.php input:focus-visible{outline:2px solid #6f8fff;outline-offset:3px}
.phv .flash{position:fixed;inset:0;background:#fff;opacity:0;pointer-events:none;transition:opacity .45s}
.phv .msg{position:absolute;left:50%;top:calc(22px + env(safe-area-inset-top,0px));transform:translateX(-50%);font-size:13px;text-shadow:0 1px 4px rgba(0,0,0,.6)}
.php{position:fixed;z-index:9;right:max(16px,env(safe-area-inset-right,0px));top:calc(56px + env(safe-area-inset-top,0px));width:min(330px,calc(100% - 32px));max-height:calc(100% - 170px);overflow:auto;box-sizing:border-box;padding:12px 14px;background:var(--panel);color:var(--ink);border:1px solid var(--line);font-family:var(--font);font-size:12px;backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px)}
.php[hidden]{display:none}
.php h2{margin:0 0 8px;font-size:11px;font-weight:500;letter-spacing:.1em;color:var(--mute);text-transform:uppercase}
.php label{display:grid;grid-template-columns:minmax(0,1fr) 44px;gap:2px 8px;padding:5px 0;border-top:1px solid var(--line)}
.php label.ck{grid-template-columns:minmax(0,1fr) auto}
.php input[type=range]{grid-column:1/3;width:100%;accent-color:var(--ink);margin:2px 0}
.php output{text-align:right;color:var(--mute)}
.php button{font:inherit;font-size:12px;color:var(--ink);background:none;border:0;padding:1px 0;cursor:pointer;text-decoration:underline;text-underline-offset:3px}
.php .pre{display:flex;flex-wrap:wrap;gap:4px 14px;padding:4px 0 8px}
.php .pre button[aria-pressed=true]{text-decoration-thickness:2px;font-weight:600}
.php .row{display:flex;justify-content:flex-end;gap:16px;padding-top:8px;border-top:1px solid var(--line)}
.php .grid{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}
.php .grid button{padding:0;line-height:0;border:1px solid var(--line);text-decoration:none;aspect-ratio:16/10;overflow:hidden}
.php .grid img{width:100%;height:100%;object-fit:cover}
.php .one img{width:100%;height:auto;display:block;border:1px solid var(--line)}
.php .one p{margin:6px 0;color:var(--mute);line-height:1.5}
.php .one .row{flex-wrap:wrap;justify-content:space-between}
`;document.head.appendChild(css);
  const btn=document.createElement('button');btn.className='phb';btn.type='button';btn.setAttribute('aria-label','camera: open the viewfinder (G)');btn.setAttribute('aria-pressed','false');
  btn.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><path d="M3 8.5h3.2l1.6-2.5h8.4l1.6 2.5H21V19H3z"/><circle cx="12" cy="13" r="3.6"/></svg>';document.body.appendChild(btn);
  const vf=document.createElement('div');vf.className='phv';vf.hidden=true;vf.setAttribute('role','region');vf.setAttribute('aria-label','viewfinder');
  vf.innerHTML='<div class="fr"><i></i><i></i><i></i><i></i></div><div class="msg" aria-live="polite"></div><div class="bar"><button type="button" data-fx aria-expanded="false">effects</button><button type="button" data-boat aria-pressed="true">boat in</button><button type="button" class="sh" data-shoot aria-label="take the photo (Space)"></button><button type="button" data-lib aria-expanded="false">photos</button><button type="button" data-x>close</button></div><div class="flash"></div>';
  document.body.appendChild(vf);
  const fxP=document.createElement('div');fxP.className='php';fxP.hidden=true;fxP.setAttribute('role','dialog');fxP.setAttribute('aria-label','camera effects');document.body.appendChild(fxP);
  const libP=document.createElement('div');libP.className='php';libP.hidden=true;libP.setAttribute('role','dialog');libP.setAttribute('aria-label','your photos');document.body.appendChild(libP);
  [fxP,libP].forEach(p=>{p.addEventListener('keydown',e=>{if(e.key==='Escape'){p.hidden=true;sync();vf.querySelector('[data-shoot]').focus()}e.stopPropagation()});p.addEventListener('keyup',e=>e.stopPropagation());p.addEventListener('wheel',e=>e.stopPropagation(),{passive:true})});
  const msg=vf.querySelector('.msg');let msgT=0;const say=t=>{msg.textContent=t;clearTimeout(msgT);msgT=setTimeout(()=>msg.textContent='',2600)};
  let on=false;
  const sync=()=>{vf.querySelector('[data-fx]').setAttribute('aria-expanded',!fxP.hidden);vf.querySelector('[data-lib]').setAttribute('aria-expanded',!libP.hidden);const b=vf.querySelector('[data-boat]');b.textContent=cfg.boat?'boat in':'boat out';b.setAttribute('aria-pressed',cfg.boat)};
  function open(){if(on||(typeof SAT!=='undefined'&&SAT.on)||(typeof cz!=='undefined'&&cz.on))return;on=true;vf.hidden=false;document.body.classList.add('phon');btn.setAttribute('aria-pressed','true');btn.setAttribute('aria-label','camera: close the viewfinder (G)');sync();say('Space or the round button takes the photo');vf.querySelector('[data-shoot]').focus({preventScroll:true})}
  function close(){if(!on)return;on=false;vf.hidden=true;document.body.classList.remove('phon');fxP.hidden=true;libP.hidden=true;btn.setAttribute('aria-pressed','false');btn.setAttribute('aria-label','camera: open the viewfinder (G)');const c=document.getElementById('c');if(c)c.focus({preventScroll:true})}
  btn.onclick=()=>on?close():open();
  vf.querySelector('[data-x]').onclick=close;
  vf.querySelector('[data-boat]').onclick=()=>{cfg.boat=!cfg.boat;saveCfg();sync()};
  vf.querySelector('[data-fx]').onclick=()=>{libP.hidden=true;fxP.hidden=!fxP.hidden;if(!fxP.hidden)drawFx();sync()};
  vf.querySelector('[data-lib]').onclick=()=>{fxP.hidden=true;libP.hidden=!libP.hidden;if(!libP.hidden)drawLib();sync()};
  // ---- taking a photo ----
  let want=false,busy=false;
  vf.querySelector('[data-shoot]').onclick=()=>{want=true};
  function render(){
    if(on&&((typeof cz!=='undefined'&&cz.on)||(typeof SAT!=='undefined'&&SAT.on)||(window.ISLAND_LAB&&ISLAND_LAB.godMode)))close();   // the customiser, the Satellite or God-View took the screen
    if(!want&&!(on&&cfg.live))return false;
    pass(state.t);
    if(want&&!busy){want=false;busy=true;const src=R.domElement,c=document.createElement('canvas');c.width=src.width;c.height=src.height;const g=c.getContext('2d');const cf=src.style.filter||'';if(cf&&'filter' in g)g.filter=cf;g.drawImage(src,0,0);if(cf&&'filter' in g)g.filter='none';else if(/grayscale/.test(cf)){const d=g.getImageData(0,0,c.width,c.height),a=d.data;for(let i=0;i<a.length;i+=4){const l=a[i]*.2126+a[i+1]*.7152+a[i+2]*.0722;a[i]=a[i+1]=a[i+2]=l}g.putImageData(d,0,0)}   /* day mode greys the sea with a CSS filter on the canvas: the photo keeps what you saw */   // read now, in the same task as the draw
      const I=typeof SESS!=='undefined'?SESS.at:null,isle=I&&I.s?'island '+I.s.n:'the open sea',at=Date.now();
      if(cfg.stamp){const k=c.height/800;g.font='500 '+Math.round(13*k)+'px "DM Sans",Helvetica,Arial,sans-serif';g.textAlign='right';g.fillStyle='rgba(255,255,255,.85)';g.shadowColor='rgba(0,0,0,.6)';g.shadowBlur=4*k;
        g.fillText("Noah's Arkhive · "+isle+' · '+new Date(at).toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'}),c.width-22*k,c.height-20*k)}
      const fl=vf.querySelector('.flash');fl.style.transition='none';fl.style.opacity='.85';requestAnimationFrame(()=>{fl.style.transition='opacity .45s';fl.style.opacity='0'});
      c.toBlob(b=>{if(!b){busy=false;say('the photo could not be kept');return}putP({at,blob:b,w:c.width,h:c.height,place:isle,gallery:false,fx:Object.assign({},cfg.fx),boat:cfg.boat}).then(()=>{busy=false;say('kept in your photos');if(!libP.hidden)drawLib()},()=>{busy=false;say('the photo could not be kept in this browser')})},'image/jpeg',.92)}
    return true}
  // ---- effects panel ----
  const SL=[['exp','exposure',.3,2.5,.01],['con','contrast',.5,2,.01],['sat','saturation',0,2,.01],['warm','warmth',-1,1,.01],['tint','tint (green to magenta)',-1,1,.01],['lift','faded blacks',0,.4,.01],['vig','vignette',0,1,.01],['grain','grain',0,.3,.005],['fringe','colour fringe',0,8,.1],['tilt','tilt blur',0,2,.01],['poster','posterise',0,1,.01],['dither','ink dither',0,1,.01],['mono','black and white',0,1,.01]];
  let preset=null;
  function drawFx(){fxP.innerHTML='<h2>camera · effects</h2><div class="pre" role="group" aria-label="presets"></div>';const pre=fxP.querySelector('.pre');
    Object.keys(PRESETS).forEach(n=>{const b=document.createElement('button');b.type='button';b.textContent=n;b.setAttribute('aria-pressed',preset===n);b.onclick=()=>{cfg.fx=Object.assign({},FX0,PRESETS[n]);preset=n;saveCfg();drawFx()};pre.appendChild(b)});
    SL.forEach(([k,label,a,b2,st])=>{const l=document.createElement('label');l.innerHTML='<span></span><output></output><input type="range" min="'+a+'" max="'+b2+'" step="'+st+'">';l.querySelector('span').textContent=label;const i=l.querySelector('input'),o=l.querySelector('output');i.value=cfg.fx[k];o.textContent=(+cfg.fx[k]).toFixed(2);
      i.oninput=()=>{cfg.fx[k]=+i.value;o.textContent=(+i.value).toFixed(2);preset=null;saveCfg()};fxP.appendChild(l)});
    [['live','show the effects live in the viewfinder'],['stamp','stamp the place and date in the corner'],['boat','the boat in the photo']].forEach(([k,label])=>{const l=document.createElement('label');l.className='ck';l.innerHTML='<span></span><input type="checkbox">';l.querySelector('span').textContent=label;const i=l.querySelector('input');i.checked=!!cfg[k];i.onchange=()=>{cfg[k]=i.checked;saveCfg();sync()};fxP.appendChild(l)});
    const row=document.createElement('div');row.className='row';row.innerHTML='<button type="button" data-r>reset</button><button type="button" data-c>copy values</button><button type="button" data-x>close</button>';fxP.appendChild(row);
    row.querySelector('[data-r]').onclick=()=>{cfg.fx=Object.assign({},FX0);preset=null;saveCfg();drawFx()};
    row.querySelector('[data-c]').onclick=e=>{const t=JSON.stringify(cfg);(navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(()=>e.target.textContent='copied',()=>prompt('camera values',t))};
    row.querySelector('[data-x]').onclick=()=>{fxP.hidden=true;sync()};
    const f=fxP.querySelector('button');if(f)f.focus({preventScroll:true})}
  // ---- photo library panel ----
  const urls=new Set();const url=b=>{const u=URL.createObjectURL(b);urls.add(u);return u};const freeUrls=()=>{urls.forEach(u=>URL.revokeObjectURL(u));urls.clear()};
  function drawLib(one){freeUrls();libP.innerHTML='<h2>your photos · this browser only</h2>';
    allP().then(list=>{list.sort((a,b)=>b.at-a.at);
      if(one){const p=list.find(x=>x.id===one);if(p){const d=document.createElement('div');d.className='one';const im=document.createElement('img');im.src=url(p.blob);im.alt='photo taken at '+p.place+', '+new Date(p.at).toLocaleString();d.appendChild(im);
        const t=document.createElement('p');t.textContent=p.place+' · '+new Date(p.at).toLocaleString();d.appendChild(t);
        const g=document.createElement('label');g.className='ck';g.innerHTML='<span>offer to the gallery (off until you choose; the gallery is not connected yet, so it stays here for now)</span><input type="checkbox">';const gi=g.querySelector('input');gi.checked=!!p.gallery;gi.onchange=()=>{p.gallery=gi.checked;putP(p)};d.appendChild(g);
        const row=document.createElement('div');row.className='row';const back=document.createElement('button'),dl=document.createElement('a'),del=document.createElement('button');back.type=del.type='button';back.textContent='all photos';del.textContent='delete';
        dl.textContent='download';dl.href=im.src;dl.download='noahs-arkhive-'+new Date(p.at).toISOString().slice(0,19).replace(/:/g,'-')+'.jpg';dl.style.cssText='color:var(--ink);font-size:12px';
        back.onclick=()=>drawLib();del.onclick=()=>{if(del.dataset.sure)delP(p.id).then(()=>drawLib());else{del.dataset.sure='1';del.textContent='press again to delete'}};
        row.append(back,dl,del);d.appendChild(row);libP.appendChild(d);back.focus({preventScroll:true});return}}
      if(!list.length){const p=document.createElement('p');p.style.color='var(--mute)';p.textContent='No photos yet. Open the viewfinder and press the round button, or Space.';libP.appendChild(p)}
      const g=document.createElement('div');g.className='grid';list.forEach(p=>{const b=document.createElement('button');b.type='button';b.setAttribute('aria-label','photo, '+p.place+', '+new Date(p.at).toLocaleString()+(p.gallery?', offered to the gallery':''));const im=document.createElement('img');im.alt='';im.src=url(p.blob);b.appendChild(im);b.onclick=()=>drawLib(p.id);g.appendChild(b)});libP.appendChild(g);
      const row=document.createElement('div');row.className='row';row.style.marginTop='8px';const x=document.createElement('button');x.type='button';x.textContent='close';x.onclick=()=>{libP.hidden=true;sync()};row.appendChild(x);libP.appendChild(row);
      const f=libP.querySelector('.grid button')||x;f.focus({preventScroll:true})},()=>{libP.innerHTML+='<p>Photos cannot be kept in this browser (private mode may block it).</p>'})}
  // ---- keys: G opens and closes the viewfinder, Shift+G the effects; in the viewfinder Space or Enter takes the photo ----
  addEventListener('keydown',e=>{const typing=/INPUT|TEXTAREA|SELECT/.test((e.target||{}).tagName||'');if(typing||e.metaKey||e.ctrlKey||e.altKey)return;
    if(e.code==='KeyG'){if(e.shiftKey){open();vf.querySelector('[data-fx]').click()}else on?close():open();e.preventDefault()}
    else if(on&&e.key==='Escape'){if(!fxP.hidden||!libP.hidden){fxP.hidden=libP.hidden=true;sync()}else close()}
    else if(on&&(e.key===' '||e.key==='Enter')&&(e.target===vf.querySelector('[data-shoot]')||e.target===document.body||e.target===document.getElementById('c'))){want=true;e.preventDefault()}});
  return{render,open,close,shoot:()=>{want=true},get on(){return on},cfg,photos:allP,effects:()=>{open();vf.querySelector('[data-fx]').click()}};
})();
