// The creature maker's page (roadmap A7, maker.html), driven as a person would and checked:
//   node scripts/maker-check.mjs [--out <folder>]   (npm run check:maker)
// Opens the page with the kept-creatures store answered here (the real api/creature-specs.js rules, kept in memory), then: every starting point builds;
// a spine handle pulled moves the body and undo brings it back; a pair of legs added by its button walks; a horn added by its button is put on the head
// by clicking there; the paint changes the look; blends (two spine creatures, and with the chimera both sides of halfway) build and stand on the ground;
// a creature is kept, listed and let go; a surprise builds; the store refuses junk. No errors in the console. Pictures of the page go to the folder.
// Needs Playwright with its Chromium, and npm install (three@0.147.0, @vercel/blob). Software GL, so slow but the same everywhere.
import {createRequire} from 'node:module';
import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import {fileURLToPath} from 'node:url';
const require=createRequire(import.meta.url),{chromium}=require('playwright');
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),three=path.join(root,'node_modules/three');
const oi=process.argv.indexOf('--out'),out=oi>0?path.resolve(process.argv[oi+1]):path.join(os.tmpdir(),'maker-check');
if(!fs.existsSync(path.join(three,'build/three.min.js'))){console.error('three@0.147.0 is missing: run npm install');process.exit(2)}
const api=await import('../api/creature-specs.js');
let bad=0;const ok=(cond,what)=>{console.log((cond?'ok    ':'FAILS ')+what);if(!cond)bad++};
// the store's own rules, without a browser
ok(api.sanitizeSpec({name:'x'})===null,'the store refuses a creature with no body');
const cleaned=api.sanitizeSpec({spine:[{x:0,y:1,h:1,w:1},{x:1,y:1,h:1,w:1},{x:2,y:1,h:1,w:1,email:'a@b.c'}],who:'me',parts:[{kind:'eye',size:1e9,'bad key':1}]});
ok(cleaned&&!('who' in cleaned)&&cleaned.parts[0].size===1e5&&!('bad key' in cleaned.parts[0]),'the store keeps only what ANIMA reads, numbers in bounds');
let store={version:0,updatedAt:null,creatures:{}};
const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:1280,height:800}});const errors=[];
p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
await p.route('https://cdn.jsdelivr.net/npm/three@0.147.0/**',r=>r.fulfill({path:path.join(three,new URL(r.request().url()).pathname.replace('/npm/three@0.147.0','')),contentType:'text/javascript'}));
const ORIGIN='http://maker-check.local',TYPES={'.js':'text/javascript','.html':'text/html','.json':'application/json'};
await p.route(ORIGIN+'/**',async r=>{const u=new URL(r.request().url());
  if(u.pathname==='/api/creature-specs'){const m=r.request().method();
    if(m==='GET')return r.fulfill({contentType:'application/json',body:JSON.stringify({ok:true,store:'local-file',persistent:false,...store})});
    const {next,error}=api.applyAction(store,JSON.parse(r.request().postData()||'{}'),new Date().toISOString());
    if(error)return r.fulfill({status:400,contentType:'application/json',body:JSON.stringify({ok:false,error})});
    store=next;return r.fulfill({contentType:'application/json',body:JSON.stringify({ok:true,store:'local-file',persistent:false,...store})})}
  const f=path.join(root,decodeURIComponent(u.pathname));if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||fs.statSync(f).isDirectory())return r.fulfill({status:404,body:'not found'});
  r.fulfill({path:f,contentType:TYPES[path.extname(f)]||'application/octet-stream'})});
fs.mkdirSync(out,{recursive:true});
const pic=async(name,view,mode,t)=>{const url=await p.evaluate(a=>ANIMA.maker.shot(...a),[view||'threeq',mode||null,t||0]);fs.writeFileSync(path.join(out,name+'.png'),Buffer.from(url.split(',')[1],'base64'))};
const page=async name=>{await p.evaluate(()=>ANIMA.maker.shot('threeq'));await p.screenshot({path:path.join(out,name+'.png')})};
const E=(f,a)=>p.evaluate(f,a),idle=()=>E(()=>ANIMA.maker.idle());
const info=()=>E(()=>{const S=ANIMA.maker.state,c=S.cur;let lo=1e9;const g=c.mesh.geometry.attributes.position;for(let i=0;i<g.count;i++)lo=Math.min(lo,g.getY(i));
  return {name:S.spec.name,points:g.count,bones:c.body.bones.length,legs:c.rig.legs.length,parts:c.parts.all.length,coarse:!!c.coarse,lowest:lo,spine:S.spec.spine?S.spec.spine.length:0,limbs:(S.spec.limbs||[]).length}});

await p.goto(ORIGIN+'/maker.html#eagle');await p.waitForFunction(()=>window.ANIMA&&ANIMA.maker&&ANIMA.maker.ready,null,{timeout:180000});
let i0=await info();ok(i0.name==='eagle'&&i0.points>1000,`the page opens on the eagle from its address (${i0.points} points)`);
await page('maker-page-start');
// every starting point
for(const n of await E(()=>Object.keys(FAUNA.starts))){await E(n=>ANIMA.maker.load(n),n);const i=await info();ok(i.points>1000&&!i.coarse&&Math.abs(i.lowest)<.7,`${n} builds (${i.points} points, ${i.bones} bones, ${i.parts} parts, feet at ${i.lowest.toFixed(2)})`);await pic('maker-'+n)}
// shape: pull the eagle's neck up, then undo
await E(()=>ANIMA.maker.load('eagle'));await E(()=>ANIMA.maker.tab('shape'));
const handles=await E(()=>ANIMA.maker.scene.children.find(g=>g.renderOrder===10).children.filter(c=>c.isMesh&&c.userData.kind).length);
ok(handles===7+4,`shape shows a handle for each spine point and joint (${handles})`);
const y0=await E(()=>ANIMA.maker.state.spec.spine[4].y);
await E(()=>{const M=ANIMA.maker,s=M.state.spec.spine[4];M.state.sel={kind:'spine',i:4};M.moveHandle(M.state.sel,{x:s.x+1,y:s.y+2,z:0},true)});await idle();
const rough=await info();await E(()=>{const M=ANIMA.maker;M.moveHandle(M.state.sel,{x:M.state.spec.spine[4].x,y:M.state.spec.spine[4].y,z:0},false)});await idle();
const fine=await info();ok(rough.points<fine.points&&!fine.coarse,`pulling a handle meshes roughly (${rough.points} points), letting go finely (${fine.points})`);
ok(Math.abs(await E(()=>ANIMA.maker.state.spec.spine[4].y)-(y0+2))<1e-6,'the neck point went up by 2');
await page('maker-page-shape');
await E(()=>ANIMA.maker.undo());await idle();ok(Math.abs(await E(()=>ANIMA.maker.state.spec.spine[4].y)-y0)<1e-6,'undo puts it back');
// shape: a second pair of legs, by the button
await E(()=>{ANIMA.maker.state.sel={kind:'spine',i:1};ANIMA.maker.draw()});await p.getByRole('button',{name:'add a pair of legs'}).click();await idle();
const legs=await info();ok(legs.limbs===2&&legs.legs===4,`a pair of legs added by its button: ${legs.limbs} limbs, ${legs.legs} legs that walk`);
const walk=await E(()=>{const S=ANIMA.maker.state;S.motion.set({mode:'walk',inPlace:true});S.motion.time(.5);return S.motion.state.walkK});ok(walk===1,'it walks');
// parts: a horn, added by its button and put on the head by clicking there
await E(()=>ANIMA.maker.load('grazer'));await E(()=>ANIMA.maker.tab('parts'));
await p.locator('#panel select').first().selectOption('horn');await p.getByRole('button',{name:'add',exact:true}).click();await idle();
const placing=await E(()=>ANIMA.maker.state.placing);ok(placing,'a new part waits to be put where you click');
const at=await E(()=>{const M=ANIMA.maker,c=M.state.cur;M.shot('side');const S=ANIMA.spineAt(c.body,.93),v=new THREE.Vector3(S.p.x,S.p.y+S.h*.9,S.p.z).project(M.cam),r=M.R.domElement.getBoundingClientRect();
  return {x:r.left+(v.x+1)/2*r.width,y:r.top+(1-v.y)/2*r.height}});
await p.mouse.click(at.x,at.y);await idle();
const horn=await E(()=>{const S=ANIMA.maker.state,h=S.spec.parts[S.spec.parts.length-1];return {kind:h.kind,at:h.at,around:h.around,placing:S.placing}});
ok(horn.kind==='horn'&&horn.at>.8&&Math.abs(horn.around)<90&&!horn.placing,`the horn went on the top half of the head, where it was clicked (at ${horn.at}, around ${horn.around})`);
await page('maker-page-parts');
// paint: a pattern and solid skin, the look alone changes (no rebuild)
const pts=await E(()=>ANIMA.maker.state.cur.mesh.geometry.uuid);
await E(()=>{const M=ANIMA.maker;M.state.spec.look={pat:ANIMA.PATTERNS.tiger,glass:0,shine:.4,reflect:.6,patColor:'#000000'};M.relook()});
ok(await E(()=>ANIMA.maker.state.cur.mesh.geometry.uuid)===pts,'paint changes the look without building the body again');
await E(()=>ANIMA.maker.tab('paint'));await page('maker-page-paint');
// blend: two spine creatures; the chimera both sides of halfway
await E(()=>ANIMA.maker.open(ANIMA.maker.toGround(ANIMA.maker.blend(FAUNA.starts.eagle(),FAUNA.starts.grazer(),.5))));let bl=await info();
ok(bl.spine===7&&bl.limbs===2&&Math.abs(bl.lowest)<.7,`eagle × grazer at a half builds (${bl.points} points, ${bl.legs} legs, feet at ${bl.lowest.toFixed(2)})`);await pic('maker-blend-eagle-grazer');
await E(()=>ANIMA.maker.tab('blend'));await page('maker-page-blend');
await E(()=>ANIMA.maker.open(ANIMA.maker.blend(FAUNA.starts.chimera(),FAUNA.starts.eagle(),.3)));bl=await info();ok(bl.spine===0&&bl.bones===16,`chimera × eagle at .3 keeps her body (${bl.bones} bones)`);await pic('maker-blend-chimera-eagle-3');
await E(()=>ANIMA.maker.open(ANIMA.maker.toGround(ANIMA.maker.blend(FAUNA.starts.chimera(),FAUNA.starts.eagle(),.7))));bl=await info();ok(bl.spine===7,`chimera × eagle at .7 has the eagle's body with her colours mixed in (${bl.points} points)`);await pic('maker-blend-chimera-eagle-7');
// keep, list, let go
await E(()=>ANIMA.maker.load('wader'));const kept=await E(async()=>{const M=ANIMA.maker;await M.keep('long legs');return {store:M.state.store,ids:Object.keys(M.state.kept)}});
ok(kept.store==='local-file'&&kept.ids.includes('long-legs')&&store.creatures['long-legs'],'a creature is kept on the server under its name');
await E(()=>ANIMA.maker.tab('keep'));await page('maker-page-keep');
await E(()=>ANIMA.maker.letGo('long-legs'));ok(!store.creatures['long-legs'],'and let go');
// a surprise
await E(()=>ANIMA.maker.surprise(42));const sp=await info();ok(sp.points>1000&&Math.abs(sp.lowest)<.7,`a surprise builds (${sp.points} points, ${sp.legs} legs)`);await pic('maker-surprise');
await E(()=>ANIMA.maker.tab('try'));await page('maker-page-try');
console.log('pictures in',out);
await b.close();
if(errors.length){console.error('errors:\n'+errors.join('\n'));process.exit(1)}
if(bad){console.error(bad+' check(s) failed');process.exit(1)}
