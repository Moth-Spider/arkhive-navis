// 25 · Comments on each item (draft), written like notes in a book's margin. They sit on the item's card, under its details, and every member
// who meets the item can read them. Only one Mother, the moderator, may edit or remove a comment, and only in the worst case (racist or
// offensive). Until the archive has a backend (B5) they are kept in this browser only, and the moderator is a test switch in the comments'
// own dev options. A comment is signed with your boat's colour and the name on your Ark ID if you share it there, otherwise "a voyager".
// Hooks onto the item card through LEDGER.card (12), so 11 is untouched. Globals: NOTES.
const NOTES=(()=>{
  const KEY='navis-notes',MODKEY='navis-notes-mod',MAX=600;
  let all={};try{all=JSON.parse(localStorage.getItem(KEY)||'{}')||{}}catch(_){all={}}
  let mod=false;try{mod=localStorage.getItem(MODKEY)==='1'}catch(_){}
  const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(all))}catch(_){}};
  const css=document.createElement('style');css.textContent=`
.nt{margin-top:12px;padding-top:10px;border-top:1px solid var(--line)}
.nt-h{display:flex;justify-content:space-between;align-items:baseline;gap:10px;font-size:11px;letter-spacing:.06em;color:var(--mute);margin-bottom:6px}
.nt-list{list-style:none;margin:0;padding:0;max-height:min(220px,32vh);overflow:auto}
.nt-list li{position:relative;margin:0 0 10px;padding:0 0 0 12px;border-left:1px solid var(--line)}
.nt-list li p{margin:0;font-size:13px;line-height:1.5;font-style:italic;white-space:pre-wrap;overflow-wrap:anywhere}
.nt-by{display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px;margin-top:2px;font-size:11px;color:var(--mute);font-style:normal}
.nt-by i{display:inline-block;width:8px;height:8px;border-radius:50%;box-shadow:inset 0 0 0 1px rgba(127,127,127,.5)}
.nt-empty{font-size:12px;color:var(--mute);margin:0 0 8px}
.nt-form{display:flex;flex-direction:column;gap:6px}
.nt textarea{font:inherit;font-size:13px;line-height:1.5;color:var(--ink);background:transparent;border:0;border-bottom:1px solid var(--line);resize:none;padding:4px 0;min-height:22px;max-height:120px;-webkit-user-select:text;user-select:text}
.nt textarea:focus{outline:none;border-bottom-color:var(--ink)}
.nt textarea::placeholder{color:var(--mute);font-style:italic}
.nt-row{display:flex;justify-content:space-between;align-items:baseline;gap:10px;font-size:11px;color:var(--mute)}
.nt button{font:inherit;font-size:12px;color:var(--ink);background:none;border:0;padding:1px 0;text-decoration:underline;text-underline-offset:3px;text-decoration-thickness:1px;cursor:pointer}
.nt button:disabled{opacity:.35;cursor:default;text-decoration:none}
.nt button:focus-visible,.nt textarea:focus-visible{outline:2px solid var(--mute);outline-offset:2px}
.nt-mod{font-size:11px}.nt-mod button{font-size:11px;margin-left:8px}
.nt-dev{margin-top:8px;padding:8px 0 0;border-top:1px dashed var(--line);font-size:11px;color:var(--mute);display:flex;flex-direction:column;gap:6px}
.nt-dev[hidden]{display:none}
.nt-dev label{display:flex;justify-content:space-between;gap:8px;align-items:center}
`;document.head.appendChild(css);
  const list=id=>all[id]||(all[id]=[]);
  const count=id=>(all[id]||[]).length;
  const myColour=()=>{try{const c=typeof CUSTOM!=='undefined'?CUSTOM:{};const v=c.A2b_upper_panel??c.A2a_bow_panel??Object.values(c)[0];return v==null?'#7e9a8d':'#'+new THREE.Color(v).getHexString()}catch(_){return'#7e9a8d'}};
  const myName=()=>{const d=typeof ARKID!=='undefined'?ARKID.data:null;return d&&d.share&&d.share.name&&d.v.name&&d.v.name.trim()?d.v.name.trim().slice(0,40):'a voyager'};
  const when=t=>{const d=new Date(t);return d.toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'})};
  const stop=e=>e.stopPropagation();   // typing here must not row the boat or press the game's keys
  function section(card,s,j,it){
    const id=s.n+':'+j,old=card.querySelector('.nt');if(old)old.remove();
    const sec=document.createElement('section');sec.className='nt';sec.setAttribute('aria-label','comments on '+it.title);
    sec.innerHTML='<div class="nt-h"><span>comments · in the margin</span><span data-n></span></div><ul class="nt-list" aria-live="polite"></ul>'+
      '<form class="nt-form"><label class="sat-sr" style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)" for="nt-in">leave a comment</label><textarea id="nt-in" rows="1" maxlength="'+MAX+'" placeholder="leave a note in the margin…"></textarea>'+
      '<div class="nt-row"><span data-sign></span><span><button type="button" data-dev aria-expanded="false" style="margin-right:12px;color:var(--mute)">dev</button><button type="submit" data-add disabled>add</button></span></div></form>'+
      '<div class="nt-dev" hidden><label>test as the moderating Mother (edit and remove)<input type="checkbox" data-mod></label><span>Only one Mother may edit or remove comments, in the worst case. Until there are logins, this switch stands in for her account.</span><span><button type="button" data-wipe>clear every comment in this browser</button></span></div>';
    const ul=sec.querySelector('ul'),ta=sec.querySelector('textarea'),add=sec.querySelector('[data-add]'),form=sec.querySelector('form'),dev=sec.querySelector('.nt-dev');
    ta.id='nt-in-'+id.replace(/\W/g,'-');sec.querySelector('label[for]').setAttribute('for',ta.id);
    const sign=()=>{sec.querySelector('[data-sign]').innerHTML='signed <i style="display:inline-block;width:8px;height:8px;border-radius:50%;vertical-align:0;background:'+myColour()+'"></i> ';sec.querySelector('[data-sign]').appendChild(document.createTextNode(myName()))};
    function draw(){ul.innerHTML='';const L=list(id);sec.querySelector('[data-n]').textContent=L.length?String(L.length):'';
      if(!L.length){const p=document.createElement('li');p.style.borderLeft='0';p.style.paddingLeft='0';p.innerHTML='<span class="nt-empty">No comments yet. The first note in the margin can be yours.</span>';ul.appendChild(p)}
      L.forEach((n,k)=>{const li=document.createElement('li'),p=document.createElement('p');p.textContent=n.c;li.appendChild(p);
        const by=document.createElement('div');by.className='nt-by';by.innerHTML='<i style="background:'+(/^#[0-9a-f]{6}$/i.test(n.col)?n.col:'#7e9a8d')+'"></i>';by.appendChild(document.createTextNode(n.by+' · '+when(n.at)+(n.ed?' · edited by the moderator':'')));
        if(mod){const m=document.createElement('span');m.className='nt-mod';const e=document.createElement('button'),r=document.createElement('button');e.type=r.type='button';e.textContent='edit';r.textContent='remove';
          e.setAttribute('aria-label','edit this comment');r.setAttribute('aria-label','remove this comment');
          e.onclick=()=>{const t=document.createElement('textarea');t.value=n.c;t.maxLength=MAX;t.rows=2;t.addEventListener('keydown',stop);t.addEventListener('keyup',stop);p.replaceWith(t);t.focus();
            const ok=document.createElement('button');ok.type='button';ok.textContent='save';ok.onclick=()=>{const v=t.value.trim();if(v){n.c=v;n.ed=Date.now();save()}draw()};m.replaceChildren(ok)};
          r.onclick=()=>{const y=document.createElement('button'),no=document.createElement('button');y.type=no.type='button';y.textContent='yes, remove';no.textContent='keep';m.replaceChildren(document.createTextNode('remove it?'),y,no);y.focus();
            y.onclick=()=>{L.splice(k,1);save();draw();ta.focus()};no.onclick=draw};
          m.append(e,r);by.appendChild(m)}
        li.appendChild(by);ul.appendChild(li)});
      ul.scrollTop=ul.scrollHeight}
    const grow=()=>{ta.style.height='auto';ta.style.height=Math.min(120,ta.scrollHeight)+'px';add.disabled=!ta.value.trim()};
    ta.addEventListener('input',grow);ta.addEventListener('keyup',stop);
    ta.addEventListener('keydown',e=>{stop(e);if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();form.requestSubmit?form.requestSubmit():form.dispatchEvent(new Event('submit',{cancelable:true}))}else if(e.key==='Escape'){ta.blur()}});
    form.addEventListener('submit',e=>{e.preventDefault();const v=ta.value.trim().slice(0,MAX);if(!v)return;list(id).push({c:v,by:myName(),col:myColour(),at:Date.now()});save();ta.value='';grow();draw()});
    sec.querySelector('[data-dev]').onclick=e=>{dev.hidden=!dev.hidden;e.currentTarget.setAttribute('aria-expanded',!dev.hidden)};
    const mk=sec.querySelector('[data-mod]');mk.checked=mod;mk.onchange=()=>{mod=mk.checked;try{localStorage.setItem(MODKEY,mod?'1':'0')}catch(_){}draw()};
    sec.querySelector('[data-wipe]').onclick=e=>{if(e.currentTarget.dataset.sure){all={};save();draw();e.currentTarget.textContent='cleared';delete e.currentTarget.dataset.sure}else{e.currentTarget.dataset.sure='1';e.currentTarget.textContent='press again to clear them all'}};
    sec.addEventListener('pointerdown',stop);sec.addEventListener('wheel',stop,{passive:true});
    const row=card.querySelector('[data-back]');const anchor=row?row.parentNode:null;card.insertBefore(sec,anchor&&anchor.parentNode===card?anchor:null);
    sign();draw()}
  // the item card is built in 11 and handed to the ledger; the comments join it there
  if(typeof LEDGER!=='undefined'&&LEDGER.card){const card0=LEDGER.card;LEDGER.card=function(el,s,j,it){card0.apply(this,arguments);try{section(el,s,j,it)}catch(e){console.warn('comments',e)}}}
  return{count,get(id){return(all[id]||[]).map(n=>Object.assign({},n))},get moderator(){return mod},forget(){all={};save()}};
})();
