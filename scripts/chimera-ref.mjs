// Reference pictures of Ady's chimera, exactly as src/03 builds it, for the creature maker (ANIMA) to be measured against.
//   node scripts/chimera-ref.mjs          render them again and compare with tests/reference/chimera/ (exit 1 if any differ)
//   node scripts/chimera-ref.mjs --write  (re)write the reference pictures
// Needs Playwright with its Chromium, and three@0.147.0 in node_modules (npm install). Renders with software GL, so it is slow but the same on every machine.
import {createRequire} from 'node:module';
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
const require=createRequire(import.meta.url),{chromium}=require('playwright');
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),three=path.join(root,'node_modules/three'),out=path.join(root,'tests/reference/chimera');
const write=process.argv.includes('--write'),TOL=8,MAXFRAC=.001;   // a pixel differs if any channel moves more than TOL; a picture fails if more than MAXFRAC of its pixels differ
if(!fs.existsSync(path.join(three,'build/three.min.js'))){console.error('three@0.147.0 is missing: run npm install');process.exit(2)}
const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:480,height:360}});const errors=[];
p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
await p.route('https://cdn.jsdelivr.net/npm/three@0.147.0/**',r=>r.fulfill({path:path.join(three,new URL(r.request().url()).pathname.replace('/npm/three@0.147.0','')),contentType:'text/javascript'}));
// the repo is served from a made-up origin (not file://), so the maker's worker can start
const ORIGIN='http://chimera-ref.local',TYPES={'.js':'text/javascript','.html':'text/html','.json':'application/json','.png':'image/png'};
await p.route(ORIGIN+'/**',r=>{const f=path.join(root,decodeURIComponent(new URL(r.request().url()).pathname));if(!f.startsWith(root+path.sep)||!fs.existsSync(f))return r.fulfill({status:404,body:'not found'});
  r.fulfill({path:f,contentType:TYPES[path.extname(f)]||'application/octet-stream'})});
await p.goto(ORIGIN+'/tools/chimera-ref/index.html');await p.waitForFunction(()=>window.REF,null,{timeout:300000});
const cams=await p.evaluate(()=>REF.cams),buildMs=await p.evaluate(()=>REF.buildMs);
console.log(`chimera built in ${Math.round(buildMs)} ms`);
// A2: the maker's copy of the chimera's body (ANIMA + FAUNA.chimera) against 03's own, in the page and in the worker
const par=await p.evaluate(()=>REF.parity());let parBad=0;
for(const k of ['page','worker']){const r=par[k],bad=Object.entries(r).filter(([,v])=>v&&typeof v==='object'&&!v.same);
  console.log(`maker body (${k}): ${r.verts} points against 03's ${par.verts03}, ${Math.round(k==='worker'?r.workerMs:r.ms)} ms: `+(r.same?'same':'DIFFERS '+JSON.stringify(Object.fromEntries(bad))));if(!r.same)parBad++}
fs.mkdirSync(out,{recursive:true});let bad=0;
for(const pose of ['asleep','walk'])for(const day of [false,true])for(const cam of cams){
  const name=`${pose}-${day?'day':'night'}-${cam}.png`,file=path.join(out,name);
  const url=await p.evaluate(a=>REF.render(...a),[pose,day,cam]);
  if(write){fs.writeFileSync(file,Buffer.from(url.split(',')[1],'base64'));console.log('wrote',name);continue}
  if(!fs.existsSync(file)){console.log('missing',name);bad++;continue}
  const ref='data:image/png;base64,'+fs.readFileSync(file).toString('base64');
  const frac=await p.evaluate(async([a,c,tol])=>{const px=async u=>{const im=new Image();im.src=u;await im.decode();const cv=document.createElement('canvas');cv.width=im.width;cv.height=im.height;const g=cv.getContext('2d');g.drawImage(im,0,0);return g.getImageData(0,0,cv.width,cv.height).data};
    const A=await px(a),C=await px(c);if(A.length!==C.length)return 1;let n=0;for(let i=0;i<A.length;i+=4)if(Math.abs(A[i]-C[i])>tol||Math.abs(A[i+1]-C[i+1])>tol||Math.abs(A[i+2]-C[i+2])>tol)n++;return n/(A.length/4)},[ref,url,TOL]);
  const ok=frac<=MAXFRAC;if(!ok)bad++;console.log(ok?'same':'DIFFERS',name,(frac*100).toFixed(3)+'% of pixels')}
const err=await p.evaluate(()=>REF.err);if(err)errors.push('chimera: '+err);
await b.close();
if(errors.length){console.error('errors:\n'+errors.join('\n'));process.exit(1)}
if(!write&&bad){console.error(bad+' picture(s) differ');process.exit(1)}
if(parBad){console.error("the maker's copy of the chimera's body differs from 03's");process.exit(1)}
