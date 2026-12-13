// 14 · sky and colours (draft, Ady 13 Dec 2026)
// 1. loose clouds always spread across the sky, drifting slowly (they follow the camera, so they are everywhere)
// 2. the boat's glass reflects the scene round her, the glyph water included: a small cube camera at the boat, updated every few frames (SKY.reflect)
// 3. a colour panel for night and day (key K): sky, water, sea bed, islands, clouds. Changes show at once and are kept in this browser
//    (navis-colours); "copy values" puts them on the clipboard so they can be written into the code and locked, as with the other panels.
const SKY={clouds:36,height:[420,980],size:[700,1600],drift:6,reflect:true,every:4,res:128};
(function(){
  // ---- 1. clouds
  const tex=(()=>{const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');
    for(let k=0;k<30;k++){const px=50+Math.random()*156,py=80+Math.random()*96,r=26+Math.random()*64,g=x.createRadialGradient(px,py,0,px,py,r);g.addColorStop(0,'rgba(255,255,255,.2)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,256,256)}
    return new THREE.CanvasTexture(c)})();
  const cloudMat=new THREE.SpriteMaterial({map:tex,color:0xcfd8d3,transparent:true,opacity:.32,depthWrite:false,fog:false});
  const CL=new THREE.Group();CL.name='sky-clouds';S.add(CL);const SPAN=9000;
  for(let k=0;k<SKY.clouds;k++){const sp=new THREE.Sprite(cloudMat),s=SKY.size[0]+Math.random()*(SKY.size[1]-SKY.size[0]);
    sp.userData={ox:Math.random()*SPAN,oz:Math.random()*SPAN,y:SKY.height[0]+Math.random()*(SKY.height[1]-SKY.height[0])};sp.scale.set(s,s*.42,1);sp.renderOrder=-1;CL.add(sp)}
  let wind=0;
  const cloudStep=dt=>{CL.visible=!(window.ISLAND_LAB&&ISLAND_LAB.godMode);if(!CL.visible)return;wind+=dt*SKY.drift;const cx=cam.position.x,cz=cam.position.z,w=(v,c)=>c+((v-c)%SPAN+SPAN*1.5)%SPAN-SPAN/2;
    CL.children.forEach(sp=>{const u=sp.userData;sp.position.set(w(u.ox+wind,cx),u.y,w(u.oz+wind*.4,cz))})};

  // ---- 2. the boat's glass reflects what is round her
  const rt=new THREE.WebGLCubeRenderTarget(SKY.res);const cc=new THREE.CubeCamera(1,6000,rt);S.add(cc);
  const glass=()=>[].concat(typeof hullM!=='undefined'?hullM:[],typeof ropeM!=='undefined'?ropeM:[],typeof boxMs!=='undefined'?boxMs:[]);
  const useCube=()=>{const on=SKY.reflect;glass().forEach(m=>{const e=on?rt.texture:(LIGHT?ENV.light:ENV.dark);if(m.envMap!==e){m.envMap=e;m.needsUpdate=true}})};
  let fr=0;
  const reflectStep=()=>{if(!SKY.reflect||typeof boat==='undefined'||!boat)return;if(window.ISLAND_LAB&&ISLAND_LAB.godMode)return;if(++fr%SKY.every)return;
    const v=boat.visible;boat.visible=false;
    const sg=typeof SESS!=='undefined'&&SESS._groups?SESS._groups:null,pVis=sg?sg.proxyLayer.visible:false,hVis=sg?sg.hotLayer.visible:false;
    if(sg){sg.proxyLayer.visible=false;sg.hotLayer.visible=false}   /* avoid 6x transmissive terrain re-render inside boat CubeCamera */
    cc.position.set(boat.position.x,boat.position.y+4,boat.position.z);cc.update(R,S);
    if(sg){sg.proxyLayer.visible=pVis;sg.hotLayer.visible=hVis}
    boat.visible=v};

  // ---- 3. colours for night and day
  const DEF={
    dark:{sky:'#04110c',waterBase:'#051a12',waterLine:'#ffffff',waterAlpha:.42,bedLine:'#ffffff',islandTint:'#4a12a0',underRock:null,clouds:'#cfd8d3',cloudAlpha:.32,grey:false},
    light:{sky:'#ffffff',waterBase:'#ffffff',waterLine:'#0a0910',waterAlpha:.45,bedLine:'#6a6575',islandTint:'#000000',underRock:'#6a6a6a',clouds:'#9a9a9a',cloudAlpha:.28,grey:true}};
  const COL=(()=>{let s={};try{s=JSON.parse(localStorage.getItem('navis-colours')||'{}')}catch(_){}return{dark:Object.assign({},DEF.dark,s.dark),light:Object.assign({},DEF.light,s.light)}})();
  const save=()=>{try{localStorage.setItem('navis-colours',JSON.stringify(COL))}catch(_){}};
  function applyColours(){const c=COL[LIGHT?'light':'dark'];
    S.background.set(c.sky);surfU.uBG.value.set(c.sky);surfU.uBase.value.set(c.waterBase);surfU.uLine.value.set(c.waterLine);surfU.uAl.value=+c.waterAlpha;
    bedU.uLine.value.set(c.bedLine);islM.attenuationColor.set(c.islandTint);islM.needsUpdate=true;
    if(c.underRock&&typeof islU!=='undefined')islU.color.set(c.underRock);
    cloudMat.color.set(c.clouds);cloudMat.opacity=+c.cloudAlpha;
    document.getElementById('c').style.filter=LIGHT&&c.grey?'grayscale(1)':'';
    useCube()}
  const _theme=applyTheme;applyTheme=function(l){_theme(l);applyColours()};applyColours();

  // the panel
  const F=[['sky','sky and far sea','color'],['waterBase','water','color'],['waterLine','water letters and lines','color'],['waterAlpha','water opacity','range'],
    ['bedLine','sea-bed grid','color'],['islandTint','island glass tint','color'],['underRock','underwater rock (Yanartas)','color'],
    ['clouds','clouds','color'],['cloudAlpha','cloud opacity','range'],['grey','day mode in greys only','check']];
  const pan=document.createElement('div');pan.id='colour-panel';pan.hidden=true;pan.setAttribute('role','dialog');pan.setAttribute('aria-label','colour panel');
  pan.style.cssText='position:fixed;right:12px;top:60px;z-index:30;background:rgba(10,12,12,.88);color:#eee;font:12px/1.5 system-ui,sans-serif;padding:10px 12px;border-radius:8px;max-height:80vh;overflow:auto;width:250px';
  const draw=()=>{const mode=LIGHT?'light':'dark',c=COL[mode];
    pan.innerHTML=`<div style="display:flex;justify-content:space-between;align-items:center"><strong>colours · ${mode==='light'?'day':'night'}</strong><button data-x aria-label="close">×</button></div>
      <p style="margin:4px 0 8px;opacity:.7">switch day and night to edit the other set</p>`+
      F.map(([k,l,t])=>{const v=c[k];if(t==='color')return `<label style="display:flex;justify-content:space-between;margin:3px 0">${l}<input type="color" data-k="${k}" value="${v||'#000000'}"></label>`;
        if(t==='range')return `<label style="display:block;margin:3px 0">${l} <input type="range" min="0" max="1" step=".01" data-k="${k}" value="${v}" style="width:100%"></label>`;
        return `<label style="display:block;margin:3px 0"><input type="checkbox" data-k="${k}" ${v?'checked':''}> ${l}</label>`}).join('')+
      `<div style="margin-top:8px;display:flex;gap:6px"><button data-copy>copy values</button><button data-reset>reset ${mode==='light'?'day':'night'}</button></div>`};
  pan.addEventListener('input',e=>{const k=e.target.dataset.k;if(!k)return;const c=COL[LIGHT?'light':'dark'];c[k]=e.target.type==='checkbox'?e.target.checked:e.target.type==='range'?+e.target.value:e.target.value;save();applyColours()});
  pan.addEventListener('click',e=>{const t=e.target;if(t.dataset.x!==undefined){pan.hidden=true}
    if(t.dataset.copy!==undefined){const s=JSON.stringify(COL,null,1);(navigator.clipboard?navigator.clipboard.writeText(s):Promise.reject()).then(()=>{t.textContent='copied'},()=>{console.log(s);t.textContent='in console'})}
    if(t.dataset.reset!==undefined){const m=LIGHT?'light':'dark';COL[m]=Object.assign({},DEF[m]);save();applyColours();draw()}});
  document.body.appendChild(pan);
  addEventListener('keydown',e=>{if(e.code==='KeyK'&&!e.metaKey&&!e.ctrlKey&&!/INPUT|TEXTAREA|SELECT/.test((e.target||{}).tagName||'')){pan.hidden=!pan.hidden;if(!pan.hidden){draw();pan.querySelector('input').focus()}}});
  const _redraw=applyTheme;applyTheme=function(l){_redraw(l);if(!pan.hidden)draw()};

  let last=performance.now();
  (function step(now){const dt=Math.min(.1,(now-last)/1000);last=now;cloudStep(dt);reflectStep();requestAnimationFrame(step)})(last);
})();
