/* 15: the session islands, live (draft, to push against).
   The islands and their boxes (11) are built at once from data/sessions.js, the copy of the
   club's sheet. This then asks the database behind the MANGO website for the same sessions
   and items, which MANGO copies from the sheet every morning, and rebuilds the islands if
   anything has changed: a new session gets its island, new items go into their box.
   Read-only: nothing is written and nothing about the person sailing is sent. The view it reads,
   sea_sessions, has no people in it (no one who brought, borrowed or read).
   It also brings each item's cover (the ones curators added in MANGO), drawn on the item when it is in focus. See docs/live-sessions.md.
   If the read fails, the islands stay as data/sessions.js has them. */
const NAVDB={
  url:'https://mncjlfcnpnpwbrxfozsa.supabase.co',
  key:'sb_publishable_JeZ4S5ojspGgvSzLutkcsQ_X7RMNmnV', // public by design: it can only read what the database already lets anyone read
  view:'sea_sessions',wait:8000,
  openLibrary:/book|poem|essay|novel|script|manga|magazine|play/i,   // media that Open Library may have a cover for (titles only, so not films or songs)
  src:'sheet copy',changed:0
};

/* an item's cover, as MANGO shows it: the cover a curator added (the public covers bucket), else Open Library by title */
function navdbCover(title,media,path){
  if(path&&!/\.\.|\\/.test(path)){
    if(/^https:\/\//i.test(path))return path;
    if(!/^\/|^[a-z]+:/i.test(path))return NAVDB.url+'/storage/v1/object/public/covers/'+path.split('/').filter(Boolean).map(encodeURIComponent).join('/');
  }
  return NAVDB.openLibrary.test(media||'')?'https://covers.openlibrary.org/b/title/'+encodeURIComponent(title)+'-M.jpg?default=false':null;
}

/* one database row to the shape 11 uses: {n,date:'dd/mm/yyyy',theme,loc,items:[{title,media,author,status,re}]} */
function navdbRow(r){
  const n=parseFloat(r.number);if(!Number.isFinite(n))return null;
  const d=/^(\d{4})-(\d{2})-(\d{2})$/.exec(r.date||'');if(!d)return null;
  const th=(Array.isArray(r.themes)?r.themes:[]).filter(t=>t&&!/^(n\/a|pending)$/i.test(t));
  const s=v=>v==null||v===''?null:String(v);
  const items=(Array.isArray(r.items)?r.items:[]).filter(a=>Array.isArray(a)&&a[0]).map(([title,media,author,status,re,cover])=>({title:String(title),media:s(media),author:s(author),status:s(status),re:s(re),cover:navdbCover(String(title),s(media),s(cover))}));
  return {n,date:d[3]+'/'+d[2]+'/'+d[1],theme:th.length?th.join(' / '):null,loc:s(r.location)||'',items};
}

/* keep each box's items in the order the sheet copy has them (the database has no row order),
   so that the ledger's item ids (session:index) still point at the same items; new items go last */
function navdbMerge(live){
  const old=new Map(SESS.data.map(s=>[s.n,s]));
  const out=live.map(L=>{
    const O=old.get(L.n);if(!O)return L;
    const rest=L.items.slice(),items=[];
    O.items.forEach(it=>{const j=rest.findIndex(x=>x.title.trim().toLowerCase()===it.title.trim().toLowerCase());if(j>=0){const L1=rest.splice(j,1)[0];it.cover=L1.cover;items.push(L1)}});   /* the cover also goes on the item already in its box, so no rebuild is needed for covers alone */
    return Object.assign({},L,{enc:O.enc||null,items:items.concat(rest)});
  }).sort((a,b)=>a.n-b.n);
  const key=d=>JSON.stringify(d.map(s=>[s.n,s.date,s.theme,s.loc,s.items.map(i=>[i.title,i.media,i.author,i.status,i.re])]));
  return key(out)===key(SESS.data)?null:out;
}

/* without the database, Open Library covers can still be found by title */
function navdbOffline(){SESS.data.forEach(x=>x.items.forEach(it=>{if(!it.cover)it.cover=navdbCover(it.title,it.media,null)}))}

(async function(){
  try{
    const ac=new AbortController(),t=setTimeout(()=>ac.abort(),NAVDB.wait);
    const res=await fetch(NAVDB.url+'/rest/v1/'+NAVDB.view+'?select=number,date,themes,location,items&order=date.asc',{headers:{apikey:NAVDB.key},signal:ac.signal});
    clearTimeout(t);
    if(!res.ok){console.info('session islands: live read gave',res.status,'- keeping the sheet copy');navdbOffline();return}
    const live=(await res.json()).map(navdbRow).filter(Boolean);
    if(live.length<SESS.data.length/2){console.info('session islands: live read looked short ('+live.length+') - keeping the sheet copy');return}
    NAVDB.src='live';
    const next=navdbMerge(live);
    if(!next){console.info('session islands: live, same as the sheet copy');return}
    NAVDB.changed=1;SESS.data=next;SESS.rebuild&&SESS.rebuild();
    console.info('session islands: live,',next.length,'sessions,',next.reduce((a,s)=>a+s.items.length,0),'items');
  }catch(e){console.info('session islands: live read failed - keeping the sheet copy');navdbOffline()}
})();
