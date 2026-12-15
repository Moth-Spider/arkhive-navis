// The creature maker's spine and limbs (roadmap A3), checked on the sketch creatures in data/creatures.js:
//   node scripts/anima-check.mjs [--out <folder>]   builds each one in the worker, checks it, and writes pictures (rest and posed) to the folder
// Checks: the body is one piece; every point's bone weights add up to one; turning a knee moves the shin and leaves the head where it was;
// the feet are on the ground; the parts are hung; walking, a foot on the ground stays put (A5); flying, the wings move. Pictures: at rest, walking, flying and asleep, from the side and three-quarters.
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
  if(c.lowest>.6||c.lowest<-.6)fails.push('the feet are not on the ground ('+c.lowest.toFixed(2)+')');
  const want=Object.entries(c.kinds).filter(([k])=>['eye','beak','horn','shell','tail','wing','claws'].includes(k));if(want.length&&!c.parts)fails.push('no parts were hung');
  if((c.kinds.eye||0)&&c.eyes<1)fails.push('no eyes');if((c.kinds.wing||0)&&c.wings<1)fails.push('no wings');
  console.log(`${n}: ${c.shapes} shapes, ${c.bones} bones, ${c.points} points, ${c.parts} parts (${Object.entries(c.kinds).map(([k,v])=>k+(v>1?' x'+v:'')).join(', ')}), ${Math.round(c.ms)} ms; knee turned: shin moves ${k.shinMoves.toFixed(2)}, head ${k.headMovesAtMost.toExponential(1)}: `+(fails.length?'FAILS '+fails.join('; '):'ok'));
  const w=await p.evaluate(n=>TEST.walkCheck(n),n);
  if(!(w.plantedFrames>4&&w.footSlip<.3*w.bodyStep))fails.push(`a planted foot slides (${w.footSlip.toFixed(3)} a frame against the body's ${w.bodyStep.toFixed(3)})`);
  if(w.canFly&&!w.soar&&!(w.wingMoves>.2))fails.push('the wings do not beat in flight');if(w.canFly&&w.soar&&!(w.wingOut<.1))fails.push('the wings are not held out to soar');
  console.log(`  walking: the body moves ${w.bodyStep.toFixed(3)} a frame, a planted foot ${w.footSlip.toFixed(3)} (${w.plantedFrames} frames on the ground)`+(w.canFly?(w.soar?`; flying: soars, wings held out (folded by ${w.wingOut.toFixed(2)})`:`; flying: beats, the wing turns through ${w.wingMoves.toFixed(2)}`):'')+(fails.length?': FAILS '+fails.join('; '):''));
  if(fails.length)bad++;
  for(const [mode,t] of [[null,0],['walk',.7],['fly',.35],['sleep',0]])for(const v of ['side','threeq']){const url=await p.evaluate(a=>TEST.shot(...a),[n,mode,v,t]);fs.writeFileSync(path.join(out,`${n}-${mode||'rest'}-${v}.png`),Buffer.from(url.split(',')[1],'base64'))}}
console.log('pictures in',out);
await b.close();
if(errors.length){console.error('errors:\n'+errors.join('\n'));process.exit(1)}
if(bad){console.error(bad+' creature(s) failed');process.exit(1)}
