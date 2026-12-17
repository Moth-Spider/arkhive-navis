// Creatures in the sea (roadmap A8, src/36), driven as a person would and checked:
//   node scripts/sea-creatures-check.mjs [--out <folder>]   (npm run check:sea)
// Opens the sea with the creature store answered here (the real api/creature-specs.js rules, kept in memory), then: with nothing put down the maker's
// code is not fetched; the God-View island maker has a Creature tool; a click on the island puts a creature down and a click on the water does not (a
// walker needs land); a herd stays on the land and apart while it wanders; an eagle set to circle stays clear of the ground; the places are kept and come
// back after a reload; one is taken away. The sea's own chimera (03, 04) is still there. No errors in the console. Pictures go to the folder.
// Needs Playwright with its Chromium, and npm install (three@0.147.0, @vercel/blob). Software GL, so slow (a few minutes).
import {createRequire} from 'node:module';
import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import {fileURLToPath} from 'node:url';
const require=createRequire(import.meta.url),{chromium}=require('playwright');
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),three=path.join(root,'node_modules/three');
const oi=process.argv.indexOf('--out'),out=oi>0?path.resolve(process.argv[oi+1]):path.join(os.tmpdir(),'sea-creatures-check');
if(!fs.existsSync(path.join(three,'build/three.min.js'))){console.error('three@0.147.0 is missing: run npm install');process.exit(2)}
const api=await import('../api/creature-specs.js');
let bad=0;const ok=(cond,what)=>{console.log((cond?'ok    ':'FAILS ')+what);if(!cond)bad++};
// the store's own rules for a place, without a browser
ok(api.sanitizePlaced({id:'abcd1234',creature:'eagle',island:'3',x:1,u:2,count:99,size:50,who:'me'}).count===12,'the store bounds a place (12 at most in a herd)');
ok(!('who' in api.sanitizePlaced({id:'abcd1234',creature:'eagle',island:'3',x:1,u:2,who:'me'})),'the store keeps only what a place needs');
ok(api.sanitizePlaced({id:'abcd1234',creature:'<script>',island:'3',x:1,u:2})===null&&api.sanitizePlaced({id:'abcd1234',creature:'eagle',island:'x',x:1,u:2})===null,'the store refuses junk');
let store={version:0,updatedAt:null,creatures:{},placed:[]};
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const errors=[],fetched=[];
const open=async()=>{const p=await b.newPage({viewport:{width:1280,height:800}});
  p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource/.test(m.text()))errors.push(m.text())});   /* the archive and the weather are cut off here on purpose */
  await p.route('https://cdn.jsdelivr.net/npm/three@0.147.0/**',r=>r.fulfill({path:path.join(three,new URL(r.request().url()).pathname.replace('/npm/three@0.147.0','')),contentType:'text/javascript'}));
  await p.route(/^https?:\/\/(?!sea-check\.local|cdn\.jsdelivr\.net)/,r=>r.abort());   // nothing else leaves the page (the archive, the weather)
  await p.route(ORIGIN+'/**',async r=>{const u=new URL(r.request().url());fetched.push(u.pathname);
    if(u.pathname==='/api/creature-specs'){const m=r.request().method();
      if(m==='GET')return r.fulfill({contentType:'application/json',body:JSON.stringify({ok:true,store:'local-file',persistent:false,...store})});
      const {next,error}=api.applyAction(store,JSON.parse(r.request().postData()||'{}'),new Date().toISOString());
      if(error)return r.fulfill({status:400,contentType:'application/json',body:JSON.stringify({ok:false,error})});
      store=next;return r.fulfill({contentType:'application/json',body:JSON.stringify({ok:true,store:'local-file',persistent:false,...store})})}
    if(u.pathname.startsWith('/api/'))return r.fulfill({status:503,contentType:'application/json',body:'{"ok":false}'});
    const f=path.join(root,decodeURIComponent(u.pathname));if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||fs.statSync(f).isDirectory())return r.fulfill({status:404,body:'not found'});
    r.fulfill({path:f,contentType:TYPES[path.extname(f)]||'application/octet-stream'})});
  await p.goto(ORIGIN+'/index.html');
  await p.waitForFunction(()=>{const l=document.getElementById('load');return (!l||getComputedStyle(l).opacity==='0'||l.style.display==='none')&&typeof BEASTS!=='undefined'&&BEASTS.ready&&SESS.placed.length>0},null,{timeout:240000});
  return p};
const ORIGIN='http://sea-check.local',TYPES={'.js':'text/javascript','.html':'text/html','.json':'application/json','.glb':'model/gltf-binary','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml'};
fs.mkdirSync(out,{recursive:true});
let p=await open();const E=(f,a)=>p.evaluate(f,a);
ok(true,'the sea loads and the boat appears');
ok(!fetched.some(f=>/3[1-5]-creature|data\/creatures/.test(f))&&await E(()=>typeof ANIMA==='undefined'),'with no creature put down, the maker\'s code is not fetched');
ok(await E(()=>typeof chimera!=='undefined'||typeof makeChimera==='function'),'the sea\'s own chimera code is there as before');
await E(()=>applyTheme(true));
// the island to work on: the first with a good piece of land; a land spot and a water spot on it, island-local
const spot=await E(()=>{for(const I of SESS.placed){let land=null,water=null;
    for(let r=0;r<I.R*1.6&&!(land&&water);r+=6)for(let a=0;a<6.28;a+=.4){const x=Math.cos(a)*r,u=Math.sin(a)*r,[dx,dz]=TERRA.toWorldOffset(I,x,u),h=TERRA.hAt(I,dx,dz);
      const room=[[25,0],[-25,0],[0,25],[0,-25]].every(([ox,ou])=>{const [ex,ez]=TERRA.toWorldOffset(I,x+ox,u+ou);return TERRA.hAt(I,ex,ez)>3});
      if(!land&&h>4&&room)land=[x,u];if(!water&&h<-8)water=[x,u]}
    if(land&&water)return {n:I.s.n,land,water}}return null});
ok(!!spot,'an island with land and water round it is found'+(spot?' (#'+spot.n+')':''));
await E(n=>ISLAND_LAB.enterGodMode('focus',n),spot.n);
await p.getByRole('button',{name:'Creature',exact:true}).click();
await p.waitForFunction(()=>document.querySelector('.beasts.on select[data-k=creature] option[value=eagle]'),null,{timeout:60000});
ok(true,'the God-View island maker has a Creature tool, and its panel lists the maker\'s creatures');
ok(fetched.some(f=>/31-creature-maths/.test(f)),'opening the tool fetches the maker\'s code');
// a real click on the island: wait for the camera to settle over it, then click where the land spot is on the screen
await p.waitForTimeout(6000);
const scr=async q=>E(([n,x,u])=>{const I=SESS.getIsland(n),[dx,dz]=TERRA.toWorldOffset(I,x,u),v=new THREE.Vector3(I.cx+dx,0,I.cz+dz).project(cam),rc=cv.getBoundingClientRect();return [rc.left+(v.x+1)/2*rc.width,rc.top+(1-v.y)/2*rc.height]},[spot.n,...q]);
await p.selectOption('.beasts select[data-k=creature]','grazer');
let xy=await scr(spot.water);await p.mouse.click(xy[0],xy[1]);await p.waitForTimeout(500);
ok(store.placed.length===0&&/land/.test(await p.textContent('.beasts .say')),'a click on the water does not put a walker down, and says why');
await E(()=>{const i=document.querySelector('.beasts input[data-k=count]');i.value='4';i.dispatchEvent(new Event('change',{bubbles:true}))});
xy=await scr(spot.land);await p.mouse.click(xy[0],xy[1]);
await p.waitForFunction(()=>BEASTS.placed.length===1,null,{timeout:20000});await p.waitForTimeout(800);
ok(store.placed.length===1&&store.placed[0].creature==='grazer'&&store.placed[0].count===4&&Math.hypot(store.placed[0].x-spot.land[0],store.placed[0].u-spot.land[1])<12,'a click on the island puts a herd of four grazers there, and the store keeps the place');
const built=n=>p.waitForFunction(n=>[...BEASTS.herds.values()].filter(H=>H.holder&&H.members.length&&H.members[0].set).length===n,n,{timeout:240000});
await built(1);
// an eagle circling over the same spot, put down through the tool's own entry
await E(([n,x,u])=>{Object.assign(BEASTS.pick,{creature:'eagle',count:1,mode:'fly',spread:60});BEASTS.labDown(SESS.getIsland(n),x+30,u)},[spot.n,...spot.land]);
await built(2);
// two minutes of their time, stepped here
const walk=await E(n=>{const I=SESS.getIsland(n),g=(x,z)=>TERRA.hAt(I,x-I.cx,z-I.cz),Hs=[...BEASTS.herds.values()],hd=Hs.find(H=>H.q.creature==='grazer'),eg=Hs.find(H=>H.q.creature==='eagle');
  const at0=hd.members.map(m=>[m.x,m.z]);let low=1e9,sink=0,near=1e9,clear=1e9,far=0;const [hx,hz]=(()=>{const [dx,dz]=TERRA.toWorldOffset(I,hd.q.x,hd.q.u);return [I.cx+dx,I.cz+dz]})();
  for(let i=0;i<2400;i++){BEASTS.tick(.05);
    for(const m of hd.members){low=Math.min(low,g(m.x,m.z));sink=Math.max(sink,Math.abs(m.g.position.y-Math.max(0,g(m.x,m.z))));far=Math.max(far,Math.hypot(m.x-hx,m.z-hz))}
    if(i>20)for(const a of hd.members)for(const c of hd.members)if(a!==c)near=Math.min(near,Math.hypot(a.x-c.x,a.z-c.z));
    if(i>200)for(const m of eg.members)clear=Math.min(clear,m.g.position.y+m.c.group.position.y*m.s-Math.max(0,g(m.x,m.z)))}
  return {moved:Math.max(...hd.members.map((m,k)=>Math.hypot(m.x-at0[k][0],m.z-at0[k][1]))),low,sink,near,clear,far,spread:hd.q.spread,flies:eg.members[0].flies,tall:hd.members[0].s}},spot.n);
ok(walk.moved>3,`the herd wanders (one went ${walk.moved.toFixed(1)} from where it began)`);
ok(walk.low>1.5&&walk.sink<1e-6,`every step is on the land, feet on its ground (lowest ground walked ${walk.low.toFixed(1)})`);
ok(walk.far<walk.spread+8,`they keep to their place (furthest ${walk.far.toFixed(0)} of ${walk.spread})`);
ok(walk.near>1,`they do not walk through each other (nearest ${walk.near.toFixed(1)})`);
ok(walk.flies&&walk.clear>6,`the eagle circles clear of the ground (lowest ${walk.clear.toFixed(1)} above it)`);
await E(()=>{BEASTS.sel=null});await p.waitForTimeout(4000);await p.screenshot({path:path.join(out,'sea-creatures-tool.png')});
// a picture from close by, drawn here from a camera of its own beside the herd
const close=await E(()=>{const H=[...BEASTS.herds.values()].find(H=>H.q.creature==='grazer'),m=H.members[0],c=cam.clone();c.fov=40;c.aspect=cv.width/cv.height;c.updateProjectionMatrix();
  c.position.set(m.x+26,m.y+9,m.z+30);c.lookAt(m.x,m.y+4,m.z);c.updateMatrixWorld(true);R.render(S,c);return cv.toDataURL('image/png')});
fs.writeFileSync(path.join(out,'sea-creatures-close.png'),Buffer.from(close.split(',')[1],'base64'));
// from the boat: sail there and look
await E(([n,x,u])=>{ISLAND_LAB.exitGodMode();const I=SESS.getIsland(n),[dx,dz]=TERRA.toWorldOffset(I,x,u);SESS.teleportTo(n)},[spot.n,...spot.land]);
await p.waitForTimeout(6000);await p.screenshot({path:path.join(out,'sea-creatures-from-the-boat.png')});
await p.close();
// a reload: the places come back and the creatures with them
p=await open();
await E(n=>ISLAND_LAB.enterGodMode('focus',n),spot.n);
await built(2);ok(await E(()=>BEASTS.placed.length)===2,'after a reload the places are there and the creatures are made again');
// take the eagle away
await p.getByRole('button',{name:'Creature',exact:true}).click();await p.waitForSelector('.beasts.on .row[data-id]');
await p.locator('.beasts .row[data-id]',{hasText:'eagle'}).click();await p.getByRole('button',{name:'take it away'}).click();
await p.waitForFunction(()=>BEASTS.herds.size===1,null,{timeout:20000});await p.waitForTimeout(500);
ok(store.placed.length===1&&store.placed[0].creature==='grazer','one taken away is gone from the island and from the store');
ok(errors.length===0,'no errors in the console'+(errors.length?': '+errors.slice(0,4).join(' | '):''));
await b.close();
console.log(bad?`FAIL: ${bad} check(s)`:'ok: creatures in the sea');console.log('pictures: '+out);process.exit(bad?1:0);
