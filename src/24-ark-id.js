// 24 · The Ark ID (draft): a library card in pressed metal, laid out like a licence card. No backend and no real names: every value is a
// placeholder or something you typed yourself, kept in this browser only. "Ark ID" in the top right menu (in place of "Customise boat")
// spins the card onto the screen. The front is spare: your boat floating on the metal (no frame round it), name, codename, first session,
// card number and a note written like a signature. The back holds the rest: sessions, contributions, borrowed, lent, contact.
// "turn over" flips it; clicking the boat opens the boat customiser as before. The card is our own design: no crest, seal, flag or official
// wording, so it cannot pass for a real document.
// Consent: each line has its own switch, "shared" or "only you", and every line starts as "only you". "As others see it" shows only the
// shared lines, which is what the directory of all cards will show later (K2). Globals: ARKID.
const ARKID=(()=>{
  const KEY='navis-arkid';
  // [key, number on the card, label, placeholder, side]
  const FIELDS=[['name','1','name','your name, once you claim it','f'],['codename','2','codename','','f'],['first','3','first session','when you claim your name','f'],
    ['sessions','4','sessions','when you claim your name','b'],['contrib','5','contributions','when you claim your name','b'],['borrowed','6','borrowed','nothing yet','b'],['lent','7','lent','nothing yet','b'],['contact','8','contact','optional','b']];
  const EDIT=new Set(['name','codename','note','contact']);   // the rest will come from the archive once you have claimed your name
  let D={v:{},share:{}};try{D=Object.assign(D,JSON.parse(localStorage.getItem(KEY)||'{}'))}catch(_){}
  if(!D.no){D.no=String(Math.floor(Math.random()*1e8)).padStart(8,'0')}   // a made-up card number, only for the look; nothing is counted
  const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(D))}catch(_){}};save();
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  // fine wavy lines pressed into the metal, our own pattern
  const wav=(()=>{let p='';for(let i=0;i<26;i++){let d='M0 '+(i*9+4);for(let x=0;x<=400;x+=10)d+=' L'+x+' '+(i*9+4+Math.sin(x/38+i*.55)*5+Math.sin(x/11+i)*1.2).toFixed(1);p+='<path d="'+d+'"/>'}
    return 'url("data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="400" height="236" viewBox="0 0 400 236"><g fill="none" stroke="#000" stroke-opacity=".07" stroke-width=".7">'+p+'</g></svg>')+'")'})();
  // a sea of long swells pressed up from behind, where a licence carries its picture
  const swell='url("data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 200"><g fill="none" stroke-linecap="round">'+[0,1,2,3,4,5,6].map(i=>'<path stroke="#fff" stroke-opacity=".32" stroke-width="2.4" d="M-10 '+(60+i*22)+' C40 '+(40+i*22)+' 80 '+(80+i*22)+' 130 '+(60+i*22)+' S220 '+(40+i*22)+' 310 '+(62+i*22)+'"/><path stroke="#000" stroke-opacity=".12" stroke-width="2.4" d="M-10 '+(62.5+i*22)+' C40 '+(42.5+i*22)+' 80 '+(82.5+i*22)+' 130 '+(62.5+i*22)+' S220 '+(42.5+i*22)+' 310 '+(64.5+i*22)+'"/>').join('')+'</g></svg>')+'")';
  const css=document.createElement('style');css.textContent=`
.aid{position:fixed;inset:0;z-index:9;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;background:var(--scrim);backdrop-filter:blur(5px);-webkit-backdrop-filter:blur(5px);font-family:var(--font);color:var(--ink);padding:16px;overflow:auto;perspective:1600px}
.aid[hidden]{display:none}
.aid-spin{width:min(660px,100%);container-type:inline-size;transform-style:preserve-3d}
.aid.in .aid-spin{animation:aidIn 1.05s cubic-bezier(.2,.75,.25,1) both}
@keyframes aidIn{0%{transform:translateY(40px) scale(.32) rotateY(-360deg) rotateX(18deg);opacity:0}25%{opacity:1}100%{transform:none;opacity:1}}
.aid-tilt{transform-style:preserve-3d;transition:transform .5s cubic-bezier(.2,.7,.3,1)}
.aid-flip{display:grid;transform-style:preserve-3d;transition:transform .9s cubic-bezier(.45,.05,.25,1)}
.aid.back .aid-flip{transform:rotateY(180deg)}
.aid-face{grid-area:1/1;position:relative;aspect-ratio:85.6/54;border-radius:4.2cqw;overflow:hidden;backface-visibility:hidden;-webkit-backface-visibility:hidden;box-sizing:border-box;padding:4.6cqw 5cqw 4cqw;
  color:#2f343a;font-family:var(--font);
  background:radial-gradient(130% 90% at var(--mx,28%) var(--my,18%),rgba(255,255,255,.62),rgba(255,255,255,0) 52%),${wav},repeating-linear-gradient(90deg,rgba(255,255,255,.07) 0 1px,rgba(0,0,0,.045) 1px 2px,rgba(255,255,255,0) 2px 4px),linear-gradient(128deg,#878e96 0%,#d6dade 24%,#a3aab1 46%,#e8eaec 68%,#9aa1a8 86%,#7d848c 100%);
  background-size:auto,100% 100%,auto,auto;
  box-shadow:inset 0 0 0 .3cqw rgba(255,255,255,.55),inset 0 0 0 .75cqw rgba(0,0,0,.09),inset .5cqw .5cqw 1.2cqw rgba(255,255,255,.5),inset -.5cqw -.6cqw 1.4cqw rgba(0,0,0,.22),0 2.4cqw 6cqw rgba(0,0,0,.42),0 .5cqw 1cqw rgba(0,0,0,.25)}
.aid-back{transform:rotateY(180deg)}
.aid-face :where(h2,h3,p){margin:0}
.aid .em{text-shadow:0 .14cqw 0 rgba(255,255,255,.8),0 -.12cqw 0 rgba(0,0,0,.3)}
.aid .lab{color:#6b4434;font-size:2cqw;letter-spacing:.08em;text-transform:uppercase;font-weight:600;text-shadow:0 .12cqw 0 rgba(255,255,255,.7),0 -.1cqw 0 rgba(0,0,0,.25)}
.aid .lab b{font-weight:700;margin-right:.6em;color:#7a5141}
.aid-top{display:flex;justify-content:space-between;align-items:flex-start;gap:3cqw}
.aid-top .mark{font-family:Georgia,'Times New Roman',serif;font-style:italic;font-weight:700;font-size:6.4cqw;line-height:.95;letter-spacing:-.01em;color:#5d646c}
.aid-top .kind{text-align:right;font-size:3.6cqw;font-weight:700;letter-spacing:.14em;color:#3a4048}
.aid-top .kind small{display:block;font-size:1.9cqw;font-weight:500;letter-spacing:.12em;color:#555c64;margin-top:.5cqw}
.aid-front .body{display:grid;grid-template-columns:38cqw minmax(0,1fr);gap:3cqw;margin-top:2.2cqw}
.aid-boat{position:relative;align-self:start;padding:0;border:0;background:none;cursor:pointer;line-height:0;border-radius:2cqw;
  background-image:${swell};background-size:100% 100%;background-repeat:no-repeat}
.aid-boat canvas{position:static;inset:auto;display:block;width:100%;height:auto;aspect-ratio:1/1;filter:drop-shadow(0 .5cqw .5cqw rgba(0,0,0,.35)) drop-shadow(0 -.15cqw 0 rgba(255,255,255,.4))}
.aid.in-done .aid-boat canvas,.aid:not(.in) .aid-boat canvas{animation:aidBob 5.5s ease-in-out infinite}
@keyframes aidBob{0%,100%{transform:translateY(0) rotate(-.6deg)}50%{transform:translateY(-1.1cqw) rotate(.6deg)}}
.aid-rows{display:flex;flex-direction:column;gap:1.5cqw;min-width:0}
.aid-row{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:end;gap:.4cqw 1.5cqw;min-width:0}
.aid-row .lab{grid-column:1/-1}
.aid-row input,.aid-row .val{font:inherit;font-size:3.5cqw;font-weight:600;line-height:1.15;color:#2c3137;background:none;border:0;border-bottom:.2cqw dashed transparent;padding:0;min-width:0;width:100%;text-shadow:0 .14cqw 0 rgba(255,255,255,.75),0 -.12cqw 0 rgba(0,0,0,.28);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.aid-row .val.ph{white-space:normal}
.aid-row .val.ph,.aid-row input::placeholder{color:#59606a;font-weight:500;font-size:2.5cqw;opacity:1;font-style:italic}
.aid-row input:hover{border-bottom-color:rgba(0,0,0,.25)}
.aid-row input:focus{outline:none;border-bottom-color:#2c3137}
.aid-no{font-family:ui-monospace,Menlo,Consolas,monospace;font-size:3.9cqw;font-weight:600;letter-spacing:.12em;color:#3a4048}
.aid-sig{position:absolute;left:5cqw;right:5cqw;bottom:3.6cqw;display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:end;gap:1.5cqw}
.aid-sig input{font-family:'Snell Roundhand','Segoe Script','Bradley Hand','Brush Script MT',cursive;font-style:italic;font-size:4.2cqw;font-weight:400;color:#2b3c55;background:none;border:0;border-bottom:.2cqw solid rgba(0,0,0,.18);padding:0 0 .4cqw;width:100%;min-width:0;text-shadow:0 .12cqw 0 rgba(255,255,255,.6)}
.aid-sig input::placeholder{color:#5b6470;font-size:2.6cqw;font-family:var(--font);font-style:italic}
.aid-sig input:focus{outline:none;border-bottom-color:#2b3c55}
.aid-sig .lab{grid-column:1/-1;font-size:1.7cqw;order:2}
.aid-ghost{position:absolute;right:6cqw;top:36.5cqw;width:11cqw;opacity:.28;filter:grayscale(1) contrast(1.6) brightness(1.15);mix-blend-mode:luminosity;pointer-events:none}
.aid-stripe{margin:-4.6cqw -5cqw 3.4cqw;height:10cqw;background:linear-gradient(180deg,#2a2d31,#15171a 45%,#2a2d31);box-shadow:inset 0 -.3cqw 0 rgba(255,255,255,.25),inset 0 .3cqw .6cqw rgba(0,0,0,.6)}
.aid-back .grid{display:grid;grid-template-columns:1fr 1fr;gap:2.4cqw 5cqw}
.aid-back .grid .aid-row:last-child{grid-column:1/-1}
.aid-back .fine{position:absolute;left:5cqw;right:5cqw;bottom:3.4cqw;font-size:1.75cqw;line-height:1.45;color:#4a5159;letter-spacing:.02em}
.aid-sw{font:inherit;font-size:1.75cqw;font-weight:600;letter-spacing:.05em;color:#3d434a;background:linear-gradient(180deg,rgba(255,255,255,.55),rgba(255,255,255,.12));border:.18cqw solid rgba(0,0,0,.22);border-radius:3cqw;padding:.35cqw 1.4cqw;cursor:pointer;white-space:nowrap;box-shadow:0 .15cqw 0 rgba(255,255,255,.6)}
.aid-sw[aria-pressed=true]{color:#eef1f3;background:linear-gradient(180deg,#4b525a,#2f353b);border-color:#23282d;box-shadow:inset 0 .2cqw .3cqw rgba(0,0,0,.4)}
.aid-face button:focus-visible,.aid-face input:focus-visible{outline:.4cqw solid #1f5f8a;outline-offset:.4cqw}
.aid-face .aid-boat:focus-visible{outline:none}.aid-boat:focus-visible canvas{filter:drop-shadow(0 0 .6cqw #1f5f8a) drop-shadow(0 0 .3cqw #fff)}
.aid h2[tabindex]:focus{outline:none}
.aid-bar{display:flex;flex-wrap:wrap;justify-content:center;gap:10px 26px}
.aid button.ln{font:inherit;font-size:14px;font-weight:500;color:var(--ink);background:none;border:0;padding:4px 2px;text-decoration:underline;text-underline-offset:4px;text-decoration-thickness:1px;cursor:pointer}
.aid button.ln:hover{text-decoration-thickness:2px}
.aid button.ln:focus-visible{outline:2px solid var(--mute);outline-offset:3px}
.aid-note{font-size:12px;color:var(--mute);text-align:center;max-width:520px;line-height:1.5;margin:0}
.aid.others .aid-row[data-share=false],.aid.others .aid-sig[data-share=false]{visibility:hidden}.aid.others .aid-sw{display:none}.aid.others input{pointer-events:none}
@media (max-width:560px){.aid-spin{width:min(360px,100%)}.aid-face{aspect-ratio:auto;min-height:158cqw;padding:6cqw 6.5cqw;display:flex;flex-direction:column}
  .aid-top .mark{font-size:8.6cqw}.aid-top .kind{font-size:5.4cqw;white-space:nowrap}.aid-top .kind small{font-size:3cqw}
  .aid-front .body{grid-template-columns:1fr;margin-top:3cqw;gap:3cqw}.aid-boat{width:54cqw;margin:0 auto}
  .aid .lab{font-size:3.1cqw}.aid-row input,.aid-row .val{font-size:5.4cqw}.aid-row .val.ph{white-space:normal}
.aid-row .val.ph,.aid-row input::placeholder{font-size:3.8cqw}.aid-sw{font-size:2.8cqw;padding:.6cqw 2.2cqw}
  .aid-no{font-size:5.4cqw}.aid-sig{position:relative;left:auto;right:auto;bottom:auto;margin-top:auto;padding-top:5cqw}.aid-sig input{font-size:6.6cqw}.aid-sig input::placeholder{font-size:3.8cqw}.aid-sig .lab{font-size:2.8cqw}
  .aid-ghost{display:none}.aid-stripe{margin:-6cqw -6.5cqw 6cqw;height:15cqw}.aid-back .grid{grid-template-columns:1fr;gap:4cqw}.aid-back .fine{position:static;margin-top:auto;padding-top:6cqw;font-size:2.8cqw}
  .aid-rows{gap:2.6cqw}}
@media (prefers-reduced-motion:reduce){.aid.in .aid-spin{animation:none}.aid-flip,.aid-tilt{transition:none}.aid-boat canvas{animation:none!important}}
`;document.head.appendChild(css);
  const root=document.createElement('div');root.className='aid';root.hidden=true;root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-labelledby','aid-t');
  root.innerHTML='<div class="aid-spin"><div class="aid-tilt"><div class="aid-flip">'+
    '<section class="aid-face aid-front" aria-label="front of the card"><div class="aid-top"><span class="mark em" aria-hidden="true">Noah\'s Arkhive</span><h2 class="kind em" id="aid-t" tabindex="-1">ARK ID<small>library card</small></h2></div>'+
      '<div class="body"><button type="button" class="aid-boat" data-boat aria-label="your boat. Opens the boat customiser" title="your boat · click to customise"><canvas width="512" height="512"></canvas></button><div class="aid-rows" data-side="f"></div></div>'+
      '<img class="aid-ghost" alt="" aria-hidden="true"><div class="aid-sig" data-k="note"></div></section>'+
    '<section class="aid-face aid-back" aria-label="back of the card"><div class="aid-stripe" aria-hidden="true"></div><div class="grid aid-rows" data-side="b"></div>'+
      '<p class="fine em">Draft card. Placeholder data, kept in this browser only. Every line starts as "only you"; switch a line to "shared" to show it in the directory of all cards, which comes later.</p></section>'+
    '</div></div></div>'+
    '<div class="aid-bar"><button type="button" class="ln" data-turn>turn over</button><button type="button" class="ln" data-others aria-pressed="false">as others see it</button><button type="button" class="ln" data-close>close</button></div>';
  document.body.appendChild(root);
  const spin=root.querySelector('.aid-spin'),tilt=root.querySelector('.aid-tilt'),front=root.querySelector('.aid-front'),back=root.querySelector('.aid-back'),pic=root.querySelector('canvas'),ghost=root.querySelector('.aid-ghost'),
    othersBtn=root.querySelector('[data-others]'),turnBtn=root.querySelector('[data-turn]'),sig=root.querySelector('.aid-sig');
  const keys=el=>{el.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Escape'){el.blur();close()}else if(e.key==='Enter')el.blur()});el.addEventListener('keyup',e=>e.stopPropagation())};
  function swBtn(k,label,row){const sw=document.createElement('button');sw.type='button';sw.className='aid-sw';
    const set=()=>{const on=!!D.share[k];sw.textContent=on?'shared':'only you';sw.setAttribute('aria-pressed',on);sw.setAttribute('aria-label',label+': '+(on?'shared on your card':'only you')+'. Switch');row.dataset.share=on};set();
    sw.onclick=()=>{D.share[k]=!D.share[k];save();set()};return sw}
  function draw(){root.querySelectorAll('.aid-rows').forEach(r=>r.innerHTML='');
    FIELDS.forEach(([k,n,label,ph,side])=>{const row=document.createElement('div');row.className='aid-row';const id='aid-'+k;
      const lab=document.createElement(EDIT.has(k)?'label':'span');lab.className='lab';lab.innerHTML='<b></b>';lab.firstChild.textContent=n;lab.append(label);if(EDIT.has(k))lab.htmlFor=id;row.appendChild(lab);
      if(EDIT.has(k)){const inp=document.createElement('input');inp.id=id;inp.maxLength=60;inp.autocomplete='off';inp.spellcheck=false;inp.value=D.v[k]||'';inp.placeholder=ph||'add if you like';
        inp.addEventListener('input',()=>{D.v[k]=inp.value;save()});keys(inp);row.appendChild(inp)}
      else{const v=document.createElement('span');v.className='val ph';v.textContent=ph;row.appendChild(v)}
      row.appendChild(swBtn(k,label,row));root.querySelector('.aid-rows[data-side='+side+']').appendChild(row)});
    {const row=document.createElement('div');row.className='aid-row';row.innerHTML='<span class="lab">card no.</span><span class="aid-no em"></span>';row.querySelector('.aid-no').textContent=D.no.slice(0,4)+' '+D.no.slice(4);row.dataset.share='true';root.querySelector('.aid-rows[data-side=f]').appendChild(row)}
    sig.innerHTML='<input id="aid-note" maxlength="60" autocomplete="off" spellcheck="false" placeholder="a note to visitors, written like a signature"><label class="lab" for="aid-note">a note to visitors</label>';
    const ni=sig.querySelector('input');ni.value=D.v.note||'';ni.addEventListener('input',()=>{D.v.note=ni.value;save()});keys(ni);sig.appendChild(swBtn('note','a note to visitors',sig))}
  // the boat, drawn on its own with nothing behind it, so she floats on the metal with no frame
  const P=new THREE.Scene(),pcam=new THREE.PerspectiveCamera(30,1,.5,2000),_b=new THREE.Box3(),_c=new THREE.Vector3(),_s=new THREE.Vector3();
  P.add(new THREE.HemisphereLight(0xffffff,0x667788,1.7));const dl=new THREE.DirectionalLight(0xffffff,2.3);dl.position.set(-30,50,40);P.add(dl);
  let rt=null;
  function portrait(){const g2=pic.getContext('2d'),N=pic.width;try{
      if(!rt){rt=new THREE.WebGLRenderTarget(N,N,{samples:4});rt.texture.encoding=THREE.sRGBEncoding}
      const par=boat.parent,p0=boat.position.clone(),r0=boat.rotation.y;
      P.add(boat);boat.position.set(0,0,0);boat.rotation.y=0;boat.updateMatrixWorld(true);if(typeof PB!=='undefined'&&PB.all){_b.copy(PB.all);_b.getCenter(_c);_b.getSize(_s);bob.localToWorld(_c)}else{_b.setFromObject(bob);_b.getCenter(_c);_b.getSize(_s)}   /* PB.all: the customiser's own box round the boat, in her frame */
      const d=Math.max(_s.x,_s.y*1.1,_s.z)*.62/Math.tan(15*Math.PI/180),az=2.25,el=.26;
      pcam.position.set(_c.x+Math.cos(az)*Math.cos(el)*d,_c.y+Math.sin(el)*d,_c.z+Math.sin(az)*Math.cos(el)*d);pcam.lookAt(_c);pcam.updateProjectionMatrix();
      const col=new THREE.Color();R.getClearColor(col);const ca=R.getClearAlpha(),bg=P.background;P.background=null;P.environment=S.environment||null;
      const shot=c=>{R.setRenderTarget(rt);R.setClearColor(c,1);R.clear();R.render(P,pcam);const px=new Uint8Array(N*N*4);R.readRenderTargetPixels(rt,0,0,N,N,px);return px};
      const pb=shot(0x000000),pw=shot(0xffffff);R.setRenderTarget(null);R.setClearColor(col,ca);P.background=bg;   // drawn once on black and once on white: what changes between the two is how much the glass lets through
      const im=g2.createImageData(N,N),o=im.data;for(let y=0;y<N;y++){const sr=(N-1-y)*N*4,dr=y*N*4;for(let x=0;x<N*4;x+=4){const i=sr+x;
          const a=255-((pw[i]-pb[i])+(pw[i+1]-pb[i+1])+(pw[i+2]-pb[i+2]))/3;if(a<2)continue;const k=255/a;
          o[dr+x]=Math.min(255,pb[i]*k);o[dr+x+1]=Math.min(255,pb[i+1]*k);o[dr+x+2]=Math.min(255,pb[i+2]*k);o[dr+x+3]=Math.min(255,a*1.25)}}   /* a touch more body, so the glass reads on the metal */
      g2.putImageData(im,0,0);
      par.add(boat);boat.position.copy(p0);boat.rotation.y=r0;boat.updateMatrixWorld(true);R.render(S,cam);   // put her back and draw the sea again at once, so nothing flickers
      try{ghost.src=pic.toDataURL('image/png')}catch(_){}
    }catch(e){g2.fillStyle='#555';g2.font='28px sans-serif';g2.fillText('your boat',40,80)}}
  // a slow tilt that follows the pointer, so light moves over the metal
  root.addEventListener('pointermove',e=>{if(reduce.matches||e.pointerType==='touch')return;const r=spin.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;if(x<-.2||x>1.2||y<-.4||y>1.4)return;
    tilt.style.transform='rotateX('+((.5-y)*9).toFixed(2)+'deg) rotateY('+((x-.5)*12).toFixed(2)+'deg)';const f=root.classList.contains('back')?1-x:x;root.querySelectorAll('.aid-face').forEach(el=>{el.style.setProperty('--mx',(f*100).toFixed(1)+'%');el.style.setProperty('--my',(y*100).toFixed(1)+'%')})});
  root.addEventListener('pointerleave',()=>{tilt.style.transform=''});
  function side(b){root.classList.toggle('back',b);front.inert=b;back.inert=!b;front.setAttribute('aria-hidden',b);back.setAttribute('aria-hidden',!b);turnBtn.textContent=b?'turn to the front':'turn over';turnBtn.setAttribute('aria-label',b?'turn the card to the front':'turn the card over to the back')}
  let lastFocus=null;
  function open(){if(typeof SAT!=='undefined'&&SAT.on)SAT.close();lastFocus=document.activeElement;draw();side(false);root.classList.remove('others','in','in-done');othersBtn.setAttribute('aria-pressed','false');othersBtn.textContent='as others see it';tilt.style.transform='';
    for(const k in K)K[k]=0;root.hidden=false;portrait();void spin.offsetWidth;root.classList.add('in');setTimeout(()=>root.classList.add('in-done'),1100);root.querySelector('#aid-t').focus({preventScroll:true})}
  function close(){if(root.hidden)return;root.hidden=true;root.classList.remove('in','in-done');const pf=document.getElementById('pf');(pf||lastFocus||document.body).focus({preventScroll:true})}
  root.querySelector('[data-close]').onclick=close;
  turnBtn.onclick=()=>side(!root.classList.contains('back'));
  root.addEventListener('pointerdown',e=>{if(e.target===root)close()});
  root.querySelector('[data-boat]').onclick=()=>{close();if(typeof czSet==='function')czSet(true);else{const cu=document.getElementById('cu');if(cu)cu.click()}};
  othersBtn.onclick=()=>{const on=!root.classList.contains('others');root.classList.toggle('others',on);othersBtn.setAttribute('aria-pressed',on);othersBtn.textContent=on?'back to editing':'as others see it'};
  // keys inside the card stay in the card: the boat does not row, Tab stays within it, Escape closes it
  root.addEventListener('keydown',e=>{if(e.key==='Escape'){close();e.preventDefault()}else if(e.key==='Tab'){const f=[...root.querySelectorAll('button,input')].filter(x=>x.offsetParent&&!x.closest('[inert]')&&getComputedStyle(x).visibility!=='hidden');if(!f.length)return;const a=f[0],b=f[f.length-1];
      if(e.shiftKey&&document.activeElement===a){b.focus();e.preventDefault()}else if(!e.shiftKey&&document.activeElement===b){a.focus();e.preventDefault()}}e.stopPropagation()});
  root.addEventListener('keyup',e=>e.stopPropagation());
  root.addEventListener('wheel',e=>e.stopPropagation(),{passive:true});   // scrolling over the card does not zoom the camera behind it
  // the menu: "Ark ID" takes the place of "Customise boat" (which stays in the page, hidden, so the customiser works as it did)
  {const pm=document.getElementById('pm'),cu=document.getElementById('cu');if(pm){const b=document.createElement('button');b.id='prof';b.className='bx';b.type='button';b.setAttribute('role','menuitem');b.setAttribute('aria-haspopup','dialog');b.innerHTML='<span>Ark ID</span><span class="v">→</span>';
    b.addEventListener('click',open);pm.insertBefore(b,pm.firstChild);if(cu){cu.hidden=true;cu.style.display='none'}}}
  return{open,close,turn:()=>side(!root.classList.contains('back')),get data(){return JSON.parse(JSON.stringify(D))},portrait};
})();
