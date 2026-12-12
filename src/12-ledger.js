// 12 · the ledger and the library: a draft, kept only in this browser until the archive has a backend.
// The ledger is everything you have met: opening an island's box is meeting what is in it.
// The library is what you chose to keep. Keeping is a copy: the item stays in its box for everyone else, nothing is taken from the island.
// Key L opens both as plain lists. Globals: LEDGER.
const LEDGER=(()=>{
  const load=k=>{try{return JSON.parse(localStorage.getItem(k)||'[]')}catch(_){return[]}};
  const met=new Set(load('navis-ledger')),kept=new Set(load('navis-library'));
  const save=()=>{try{localStorage.setItem('navis-ledger',JSON.stringify([...met]));localStorage.setItem('navis-library',JSON.stringify([...kept]))}catch(_){}};
  const id=(s,j)=>s.n+':'+j;   // session number and the item's place in it; stands in for a real record id later
  const find=k=>{const [n,j]=k.split(':');const s=(typeof SESS!=='undefined'?SESS.data:[]).find(x=>String(x.n)===n);return s&&s.items[+j]?{s,it:s.items[+j],j:+j}:null};
  const say=document.createElement('div');say.className='hud';say.setAttribute('aria-live','polite');say.style.cssText='bottom:calc(16px + env(safe-area-inset-bottom,0px));text-align:right;color:var(--mute);font-family:var(--font)';document.body.appendChild(say);
  let sayT=0;const tell=txt=>{say.textContent=txt;clearTimeout(sayT);sayT=setTimeout(()=>say.textContent='',4000)};
  // the box opened: everything in it goes into the ledger
  function meet(s){let fresh=0;s.items.forEach((_,j)=>{const k=id(s,j);if(!met.has(k)){met.add(k);fresh++}});if(fresh){save();tell(fresh+(fresh===1?' new item':' new items')+' in your ledger · L to read it');draw()}}
  // the focus card gets one more button: keep a copy, or let it go again
  function card(el,s,j,it){const row=el.querySelector('[data-back]').parentNode,k=id(s,j);if(!met.has(k)){met.add(k);save()}
    const b=document.createElement('button');b.type='button';b.className='tg';b.style.marginRight='8px';
    const set=()=>{const on=kept.has(k);b.textContent=on?'kept · let it go':'keep a copy';b.setAttribute('aria-pressed',on)};set();
    b.onclick=()=>{kept.has(k)?kept.delete(k):kept.add(k);save();set();tell(kept.has(k)?'"'+it.title+'" is in your library':'"'+it.title+'" is back with its island only');draw()};
    row.insertBefore(b,row.firstChild)}
  // key L: the two lists, by island
  let pan=null;
  function draw(){if(!pan||pan.style.display==='none')return;pan.innerHTML='';
    const h=document.createElement('h2');h.textContent='ledger and library · draft, this browser only';pan.appendChild(h);
    const list=(title,set,empty)=>{const sec=document.createElement('section'),h3=document.createElement('h3');h3.style.cssText='font-size:11px;font-weight:500;margin:12px 0 6px';h3.textContent=title+' · '+set.size;sec.appendChild(h3);
      const ul=document.createElement('ul');ul.style.cssText='list-style:none;margin:0;padding:0;text-transform:none;letter-spacing:.02em;font-size:12px;line-height:1.6';
      const rows=[...set].map(find).filter(Boolean).sort((a,b)=>a.s.n-b.s.n||a.j-b.j);
      if(!rows.length){const li=document.createElement('li');li.style.color='var(--mute)';li.textContent=empty;ul.appendChild(li)}
      rows.forEach(({s,it,j})=>{const li=document.createElement('li'),k=id(s,j);li.style.cssText='display:flex;gap:8px;justify-content:space-between;align-items:baseline;padding:2px 0';
        const t=document.createElement('span');t.textContent=it.title+(it.author?' · '+it.author:'')+' · '+String(it.media||'').toLowerCase()+' · island '+s.n;li.appendChild(t);
        const b=document.createElement('button');b.type='button';b.style.cssText='font:inherit;font-size:11px;color:var(--ink);background:transparent;border:1px solid var(--line);border-radius:2px;padding:1px 7px;cursor:pointer;flex:none';
        b.textContent=kept.has(k)?'let go':'keep';b.setAttribute('aria-label',(kept.has(k)?'let go of ':'keep ')+it.title);b.onclick=()=>{kept.has(k)?kept.delete(k):kept.add(k);save();draw()};li.appendChild(b);ul.appendChild(li)});
      sec.appendChild(ul);pan.appendChild(sec)};
    list('library, what you chose to keep',kept,'nothing kept yet');
    list('ledger, everything you have met',met,'open an island\'s box to meet what is in it');
    const f=document.createElement('div');f.className='pfoot';f.style.marginTop='12px';const c=document.createElement('button');c.type='button';c.textContent='close';c.onclick=()=>{pan.style.display='none'};f.appendChild(c);pan.appendChild(f)}
  function toggle(){if(!pan){pan=document.createElement('div');pan.className='pnl';pan.setAttribute('role','dialog');pan.setAttribute('aria-label','ledger and library');document.body.appendChild(pan);pan.style.display='none'}
    pan.style.display=pan.style.display==='none'?'':'none';draw();if(pan.style.display!=='none'){const b=pan.querySelector('button');if(b)b.focus({preventScroll:true})}}
  addEventListener('keydown',e=>{if(e.code==='KeyL'&&!e.metaKey&&!e.ctrlKey&&!/INPUT|TEXTAREA|SELECT/.test((e.target||{}).tagName||''))toggle();else if(e.key==='Escape'&&pan&&pan.style.display!=='none')pan.style.display='none'});
  return {met:meet,card,toggle,has:k=>kept.has(k),get ledger(){return[...met]},get library(){return[...kept]},forget(){met.clear();kept.clear();save();draw()}};
})();
