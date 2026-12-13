// 24 · Profile and the Ark ID (draft): a first, plain library card to build on. No backend and no real names: every value is a placeholder
// or something you typed yourself, kept in this browser only. The top right menu's "Customise boat" becomes "Profile", which opens the card;
// your boat, drawn in its own colours, is the card's picture, and clicking it opens the boat customiser as before.
// Consent: each line on the card has its own switch, "shared" or "only you", and every line starts as "only you". "As others see it" shows the
// card with only the shared lines, which is what the directory of all cards will show later (K2). Globals: ARKID.
const ARKID=(()=>{
  const KEY='navis-arkid';
  const FIELDS=[['name','name','your name, once you claim it'],['codename','codename',''],['note','a note to visitors',''],['first','first session','appears when you claim your name'],['sessions','sessions','appears when you claim your name'],['contrib','contributions','appears when you claim your name'],['borrowed','borrowed','nothing yet'],['lent','lent','nothing yet'],['contact','contact (optional)','']];
  const EDIT=new Set(['name','codename','note','contact']);   // the rest will come from the archive once you have claimed your name
  let D={v:{},share:{}};try{D=Object.assign(D,JSON.parse(localStorage.getItem(KEY)||'{}'))}catch(_){}
  const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(D))}catch(_){}};
  const css=document.createElement('style');css.textContent=`
.aid{position:fixed;inset:0;z-index:9;display:grid;place-items:center;background:var(--scrim);backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px);font-family:var(--font);color:var(--ink);padding:16px}
.aid[hidden]{display:none}
.aid-card{position:relative;width:min(680px,100%);max-height:calc(100% - 8px);overflow:auto;box-sizing:border-box;background:var(--bg);border:1px solid var(--line);padding:22px 26px 18px;box-shadow:0 18px 60px rgba(0,0,0,.35)}
.aid-card:before{content:'';position:absolute;left:50%;top:10px;width:46px;height:9px;margin-left:-23px;border:1px solid var(--line);border-radius:6px}
.aid-head{display:flex;justify-content:space-between;align-items:baseline;gap:16px;padding-bottom:10px;border-bottom:1px solid var(--line);margin-top:8px}
.aid-head h2{margin:0;font-size:24px;font-weight:600;letter-spacing:-.02em}
.aid-head small{color:var(--mute);font-size:12px;letter-spacing:.06em}
.aid-body{display:grid;grid-template-columns:minmax(150px,210px) minmax(0,1fr);gap:22px;padding-top:16px}
.aid-pic{display:flex;flex-direction:column;gap:8px}
.aid-pic button{display:block;padding:0;border:1px solid var(--line);background:none;cursor:pointer;line-height:0}
.aid-pic button:hover{border-color:var(--ink)}
.aid-pic canvas{position:static;inset:auto;width:100%;height:auto;aspect-ratio:4/5;display:block;cursor:pointer}
.aid-pic span{font-size:12px;color:var(--mute);text-align:center}
.aid-rows{display:flex;flex-direction:column}
.aid-row{display:grid;grid-template-columns:110px minmax(0,1fr) auto;align-items:baseline;gap:10px;padding:7px 0;border-bottom:1px solid var(--line)}
.aid-row label,.aid-row .k{font-size:11px;color:var(--mute);letter-spacing:.06em}
.aid-row input{font:inherit;font-size:15px;color:var(--ink);background:none;border:0;border-bottom:1px dashed transparent;padding:0;min-width:0;width:100%}
.aid-row input:hover{border-bottom-color:var(--line)}
.aid-row input:focus{outline:none;border-bottom-color:var(--ink)}
.aid-row input::placeholder{color:var(--mute);opacity:.8;font-size:13px}
.aid-row .val{font-size:15px}.aid-row .val.ph{color:var(--mute);font-size:13px}
.aid-sw{font:inherit;font-size:11px;color:var(--mute);background:none;border:1px solid var(--line);border-radius:20px;padding:2px 9px;cursor:pointer;white-space:nowrap}
.aid-sw[aria-pressed=true]{color:var(--bg);background:var(--ink);border-color:var(--ink)}
.aid-foot{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:baseline;gap:10px 18px;margin-top:14px}
.aid-foot p{margin:0;font-size:11px;color:var(--mute);line-height:1.5;max-width:340px}
.aid-foot span{display:flex;gap:18px}
.aid button.ln{font:inherit;font-size:14px;font-weight:500;color:var(--ink);background:none;border:0;padding:2px 0;text-decoration:underline;text-underline-offset:4px;text-decoration-thickness:1px;cursor:pointer}
.aid button.ln:hover{text-decoration-thickness:2px}
.aid button:focus-visible,.aid input:focus-visible{outline:2px solid var(--mute);outline-offset:2px}
.aid.others .aid-row[data-share=false]{display:none}.aid.others .aid-sw{display:none}.aid.others .aid-row input{pointer-events:none}
@media (max-width:600px){.aid-body{grid-template-columns:1fr}.aid-pic{max-width:180px;margin:0 auto}.aid-row{grid-template-columns:90px minmax(0,1fr) auto}}
`;document.head.appendChild(css);
  const root=document.createElement('div');root.className='aid';root.hidden=true;root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-labelledby','aid-t');
  root.innerHTML='<div class="aid-card"><div class="aid-head"><h2 id="aid-t">Ark ID</h2><small>library card · Noah\'s Arkhive</small></div>'+
    '<div class="aid-body"><div class="aid-pic"><button type="button" data-boat aria-label="your boat. Open the boat customiser"><canvas width="400" height="500"></canvas></button><span>your boat · click to customise</span></div><div class="aid-rows"></div></div>'+
    '<div class="aid-foot"><p>Draft. Placeholder data, kept in this browser only. Every line starts as "only you"; switch a line to "shared" to show it on your card in the directory of all cards, which comes later.</p><span><button type="button" class="ln" data-others aria-pressed="false">as others see it</button><button type="button" class="ln" data-close>close</button></span></div></div>';
  document.body.appendChild(root);
  const rows=root.querySelector('.aid-rows'),pic=root.querySelector('canvas'),othersBtn=root.querySelector('[data-others]');
  function draw(){rows.innerHTML='';FIELDS.forEach(([k,label,ph])=>{const row=document.createElement('div');row.className='aid-row';const sh=!!D.share[k];row.dataset.share=sh;const id='aid-'+k;
      if(EDIT.has(k)){row.innerHTML='<label for="'+id+'"></label><input id="'+id+'" maxlength="80" autocomplete="off" spellcheck="false">';row.querySelector('label').textContent=label;const inp=row.querySelector('input');inp.value=D.v[k]||'';inp.placeholder=ph||'add if you like';
        inp.addEventListener('input',()=>{D.v[k]=inp.value;save()});inp.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape'){inp.blur();close()}else if(e.key==='Enter')inp.blur()});inp.addEventListener('keyup',e=>e.stopPropagation())}
      else{row.innerHTML='<span class="k"></span><span class="val ph"></span>';row.querySelector('.k').textContent=label;row.querySelector('.val').textContent=ph}
      const sw=document.createElement('button');sw.type='button';sw.className='aid-sw';const set=()=>{const on=!!D.share[k];sw.textContent=on?'shared':'only you';sw.setAttribute('aria-pressed',on);sw.setAttribute('aria-label',label+': '+(on?'shared on your card':'only you')+'. Switch');row.dataset.share=on};set();
      sw.onclick=()=>{D.share[k]=!D.share[k];save();set()};row.appendChild(sw);rows.appendChild(row)})}
  // the picture: the player's own boat, drawn on its own against the card, three-quarters from the bow
  const P=new THREE.Scene(),pcam=new THREE.PerspectiveCamera(30,4/5,.5,2000),_b=new THREE.Box3(),_c=new THREE.Vector3(),_s=new THREE.Vector3();
  P.add(new THREE.HemisphereLight(0xffffff,0x445566,1.6));const dl=new THREE.DirectionalLight(0xffffff,2.2);dl.position.set(-30,50,40);P.add(dl);
  function portrait(){const g2=pic.getContext('2d');try{
      const W=200,H=250,pr=R.getPixelRatio(),par=boat.parent,p0=boat.position.clone(),r0=boat.rotation.y,bg=getComputedStyle(document.documentElement).getPropertyValue('--bg').trim()||'#04110c';
      P.add(boat);boat.position.set(0,0,0);boat.rotation.y=0;boat.updateMatrixWorld(true);if(typeof PB!=='undefined'&&PB.all){_b.copy(PB.all);_b.getCenter(_c);_b.getSize(_s);bob.localToWorld(_c)}else{_b.setFromObject(bob);_b.getCenter(_c);_b.getSize(_s)}   /* PB.all: the customiser's own box round the boat, in her frame */
      const d=Math.max(_s.x,_s.y*1.1,_s.z)*.9/Math.tan(15*Math.PI/180),az=2.25,el=.24;
      pcam.position.set(_c.x+Math.cos(az)*Math.cos(el)*d,_c.y+Math.sin(el)*d,_c.z+Math.sin(az)*Math.cos(el)*d);pcam.lookAt(_c);pcam.updateProjectionMatrix();
      P.background=new THREE.Color(bg).lerp(new THREE.Color(LIGHT?0xd8dce4:0x2a3a44),LIGHT?.5:.55);const col=new THREE.Color();R.getClearColor(col);const ca=R.getClearAlpha();
      R.setRenderTarget(null);R.setScissorTest(true);R.setScissor(0,0,W,H);R.setViewport(0,0,W,H);R.render(P,pcam);
      g2.clearRect(0,0,pic.width,pic.height);g2.drawImage(R.domElement,0,R.domElement.height-H*pr,W*pr,H*pr,0,0,pic.width,pic.height);
      R.setScissorTest(false);const sz=new THREE.Vector2();R.getSize(sz);R.setViewport(0,0,sz.x,sz.y);R.setClearColor(col,ca);
      par.add(boat);boat.position.copy(p0);boat.rotation.y=r0;boat.updateMatrixWorld(true);R.render(S,cam);   // put her back and draw the sea again at once, so nothing flickers
    }catch(e){g2.fillStyle='#888';g2.font='14px sans-serif';g2.fillText('your boat',20,40)}}
  let lastFocus=null;
  function open(){if(typeof SAT!=='undefined'&&SAT.on)SAT.close();lastFocus=document.activeElement;draw();root.hidden=false;root.classList.remove('others');othersBtn.setAttribute('aria-pressed','false');othersBtn.textContent='as others see it';for(const k in K)K[k]=0;
    portrait();root.querySelector('[data-boat]').focus({preventScroll:true})}
  function close(){if(root.hidden)return;root.hidden=true;const pf=document.getElementById('pf');(pf||lastFocus||document.body).focus({preventScroll:true})}
  root.querySelector('[data-close]').onclick=close;
  root.addEventListener('pointerdown',e=>{if(e.target===root)close()});
  root.querySelector('[data-boat]').onclick=()=>{close();if(typeof czSet==='function')czSet(true);else{const cu=document.getElementById('cu');if(cu)cu.click()}};
  othersBtn.onclick=()=>{const on=!root.classList.contains('others');root.classList.toggle('others',on);othersBtn.setAttribute('aria-pressed',on);othersBtn.textContent=on?'back to editing':'as others see it'};
  // keys inside the card stay in the card: the boat does not row, Tab stays within it, Escape closes it
  root.addEventListener('keydown',e=>{if(e.key==='Escape'){close();e.preventDefault()}else if(e.key==='Tab'){const f=[...root.querySelectorAll('button,input')].filter(x=>x.offsetParent);if(!f.length)return;const a=f[0],b=f[f.length-1];
      if(e.shiftKey&&document.activeElement===a){b.focus();e.preventDefault()}else if(!e.shiftKey&&document.activeElement===b){a.focus();e.preventDefault()}}e.stopPropagation()});
  root.addEventListener('keyup',e=>e.stopPropagation());
  root.addEventListener('wheel',e=>e.stopPropagation(),{passive:true});   // scrolling the card does not zoom the camera behind it
  // the menu: "Profile" takes the place of "Customise boat" (which stays in the page, hidden, so the customiser works as it did)
  {const pm=document.getElementById('pm'),cu=document.getElementById('cu');if(pm){const b=document.createElement('button');b.id='prof';b.className='bx';b.type='button';b.setAttribute('role','menuitem');b.setAttribute('aria-haspopup','dialog');b.innerHTML='<span>Profile</span><span class="v">→</span>';
    b.addEventListener('click',open);pm.insertBefore(b,pm.firstChild);if(cu){cu.hidden=true;cu.style.display='none'}}}
  return{open,close,get data(){return JSON.parse(JSON.stringify(D))},portrait};
})();
