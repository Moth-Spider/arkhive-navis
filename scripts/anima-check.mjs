// The creature maker's spine and limbs (roadmap A3), checked on the sketch creatures in data/creatures.js:
//   node scripts/anima-check.mjs [--out <folder>]   builds each one in the worker, checks it, and writes pictures (rest and posed) to the folder
// Checks: the body is one piece; every point's bone weights add up to one; turning a knee moves the shin and leaves the head where it was.
// Needs Playwright with its Chromium, and three@0.147.0 in node_modules (npm install). Software GL, so slow but the same everywhere.
import {createRequire} from 'node:module';
import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import {fileURLToPath} from 'node:url';
const require=createRequire(import.meta.url),{chromium}=require('playwright');
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),three=path.join(root,'node_modules/three');
const oi=process.argv.indexOf('--out'),out=oi>0?path.resolve(process.argv[oi+1]):path.join(os.tmpdir(),'anima-check');
if(!fs.existsSync(path.join(three,'build/three.min.js'))){console.error('three@0.147.0 is missing: run npm install');process.exit(2)}
const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:640,height:420}});const errors=[];
p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
await p.route('https://cdn.jsdelivr.net/npm/three@0.147.0/**',r=>r.fulfill({path:path.join(three,new URL(r.request().url()).pathname.replace('/npm/three@0.147.0','')),contentType:'text/javascript'}));
// the repo from a made-up origin (not file://), so the worker can start
const ORIGIN='http://anima-check.local',TYPES={'.js':'text/javascript','.html':'text/html'};
await p.route(ORIGIN+'/**',r=>{const f=path.join(root,decodeURIComponent(new URL(r.request().url()).pathname));if(!f.startsWith(root+path.sep)||!fs.existsSync(f))return r.fulfill({status:404,body:'not found'});
  r.fulfill({path:f,contentType:TYPES[path.extname(f)]||'application/octet-stream'})});
await p.goto(ORIGIN+'/tools/anima-test/index.html');await p.waitForFunction(()=>window.TEST,null,{timeout:120000});
fs.mkdirSync(out,{recursive:true});let bad=0;
const {names,views}=await p.evaluate(()=>({names:TEST.names,views:TEST.views}));
for(const n of names){await p.evaluate(n=>TEST.make(n),n);const c=await p.evaluate(n=>TEST.check(n),n),k=c.kneeTurn;
  const fails=[];if(c.pieces!==1)fails.push(c.pieces+' pieces');if(c.weightsOff)fails.push(c.weightsOff+' points whose weights do not add up');
  if(!(k.shinMoves>.5))fails.push('the shin barely moves when the knee turns');if(!(k.headMovesAtMost<1e-3))fails.push('the head moves when the knee turns');
  if(c.lowest>.5||c.lowest<-.5)fails.push('the feet are not on the ground ('+c.lowest.toFixed(2)+')');
  console.log(`${n}: ${c.shapes} shapes, ${c.bones} bones, ${c.points} points, ${Math.round(c.workerMs)} ms in the worker; knee turned: shin moves ${k.shinMoves.toFixed(2)} on average, head ${k.headMovesAtMost.toExponential(1)} at most: `+(fails.length?'FAILS '+fails.join('; '):'ok'));
  if(fails.length)bad++;
  for(const posed of [false,true])for(const v of views){const url=await p.evaluate(a=>TEST.shot(...a),[n,posed,v]);fs.writeFileSync(path.join(out,`${n}-${posed?'posed':'rest'}-${v}.png`),Buffer.from(url.split(',')[1],'base64'))}}
console.log('pictures in',out);
await b.close();
if(errors.length){console.error('errors:\n'+errors.join('\n'));process.exit(1)}
if(bad){console.error(bad+' creature(s) failed');process.exit(1)}
