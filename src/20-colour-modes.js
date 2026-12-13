// 20 · colour panels (draft, Ady 13 Dec 2026)
// 1. land: the colours and surface texture of all land (Yanartas, the session islands, cave roofs): glass tint, transmission,
//    roughness, and a texture layer of speckles, grain and soft white dust on tops and edges. Starts exactly as the land is now.
// 2. sky and sea in five modes: sunrise, morning, afternoon, sunset and night. Each has its own colours for a gradient sky with a
//    sun glow, the sun's light, the ambient light, the water, its letters, the sea-bed grid and the clouds. "night" starts as the
//    current night look. "off" leaves the Night and Day display exactly as before (default, so nothing changes until chosen).
// Open with the "colours" button at the bottom left, or from the menu. Each panel has a box with its values: copy it into the chat,
// and Claude writes those values into this file as the new starting values (that is how a value is locked). Pasting values into
// the box and pressing "apply" loads them. Changes are also kept in this browser (navis-modes).
const MODES = { cur: 'off', names: ['sunrise', 'morning', 'afternoon', 'sunset', 'night'] };
(function () {
  if (typeof islM === 'undefined' || typeof surfU === 'undefined') return;

  // ---- starting values (lock values here)
  const LAND_DEF = { tint: '#4a12a0', colour: '#000000', glass: 1, rough: 0.05, shine: 0.15, reflect: 0.9, depth: 50, facets: true,
    speck: '#d8d8e0', speckAmt: 0, speckSize: 3, grain: 0, dust: '#eef0ee', dustTop: 0, dustEdge: 0, dustSoft: 0.25, dustScale: 0.05 };
  const MODE_DEF = {
    sunrise:   { zenith: '#2b3a5c', horizon: '#f2a477', glow: '#ffcf9e', glowAmt: 0.8, sunEl: 4,  sunAz: 90,  sunCol: '#ffb07a', sunInt: 0.8, ambSky: '#9fb3d9', ambGround: '#4a3a52', ambInt: 0.35, water: '#1c2a3a', letters: '#ffe2c8', waterAlpha: 0.45, bed: '#ffd8b8', bedAlpha: 0.6,  clouds: '#ffc9b0', cloudAlpha: 0.4 },
    morning:   { zenith: '#5f9fd6', horizon: '#cfe6f2', glow: '#fff6d8', glowAmt: 0.4, sunEl: 30, sunAz: 120, sunCol: '#fff2dc', sunInt: 1.0, ambSky: '#cfe3ff', ambGround: '#5a6a5a', ambInt: 0.5,  water: '#1d5d72', letters: '#eaf8ff', waterAlpha: 0.45, bed: '#d8f0f5', bedAlpha: 0.55, clouds: '#ffffff', cloudAlpha: 0.45 },
    afternoon: { zenith: '#3f7fc4', horizon: '#a9d0ea', glow: '#fff9e6', glowAmt: 0.3, sunEl: 55, sunAz: 200, sunCol: '#ffffff', sunInt: 1.1, ambSky: '#d6e8ff', ambGround: '#6b6b55', ambInt: 0.55, water: '#13506a', letters: '#ffffff', waterAlpha: 0.42, bed: '#e6f4f8', bedAlpha: 0.5,  clouds: '#ffffff', cloudAlpha: 0.5 },
    sunset:    { zenith: '#2a1e46', horizon: '#ee7a4a', glow: '#ffb35c', glowAmt: 0.9, sunEl: 3,  sunAz: 270, sunCol: '#ff8a4a', sunInt: 0.85, ambSky: '#b48ab8', ambGround: '#3a2430', ambInt: 0.35, water: '#2a1f33', letters: '#ffd2a8', waterAlpha: 0.45, bed: '#ffb890', bedAlpha: 0.55, clouds: '#f0a07a', cloudAlpha: 0.42 },
    night:     { zenith: '#04110c', horizon: '#04110c', glow: '#ffffff', glowAmt: 0,   sunEl: 48, sunAz: 37,  sunCol: '#ffffff', sunInt: 0.7, ambSky: '#ffffff', ambGround: '#ffffff', ambInt: 0.15, water: '#051a12', letters: '#ffffff', waterAlpha: 0.42, bed: '#ffffff', bedAlpha: 0.85, clouds: '#cfd8d3', cloudAlpha: 0.32 },
  };

  const KEY = 'navis-modes';
  const st = (() => { let s = {}; try { s = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (_) {} return s; })();
  const LAND = Object.assign({}, LAND_DEF, st.land);
  const MODE = {}; MODES.names.forEach(n => { MODE[n] = Object.assign({}, MODE_DEF[n], st.modes && st.modes[n]); });
  if (MODES.names.includes(st.cur)) MODES.cur = st.cur;
  let landOn = !!st.landOn;
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ cur: MODES.cur, land: LAND, landOn, modes: MODE })); } catch (_) {} };
  MODES.LAND = LAND; MODES.MODE = MODE;

  // ---- 1. land texture: one shared set of uniforms, injected into every land material
  const LTU = { uLtSp: { value: new THREE.Color() }, uLtSpA: { value: 0 }, uLtSpS: { value: 3 }, uLtGr: { value: 0 },
    uLtDu: { value: new THREE.Color() }, uLtDuT: { value: 0 }, uLtDuE: { value: 0 }, uLtDuS: { value: 0.25 }, uLtDuK: { value: 0.05 } };
  const ltDecl = `uniform vec3 uLtSp,uLtDu;uniform float uLtSpA,uLtSpS,uLtGr,uLtDuT,uLtDuE,uLtDuS,uLtDuK;varying vec3 vLtW;
float ltH(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453);}
float ltN(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(ltH(i),ltH(i+vec3(1,0,0)),f.x),mix(ltH(i+vec3(0,1,0)),ltH(i+vec3(1,1,0)),f.x),f.y),mix(mix(ltH(i+vec3(0,0,1)),ltH(i+vec3(1,0,1)),f.x),mix(ltH(i+vec3(0,1,1)),ltH(i+vec3(1,1,1)),f.x),f.y),f.z);}
float ltF(vec3 p){return .5*ltN(p)+.25*ltN(p*2.03)+.125*ltN(p*4.01)+.125*ltN(p*8.05);}
void main() {`;
  const ltFrag = `#include <normal_fragment_maps>
 float ltCov=0.;
 if(uLtSpA+uLtGr+uLtDuT+uLtDuE>0.){
  vec3 ltUp=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);
  float ltTop=max(dot(normal,ltUp),0.),ltEd=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.);
  float ltD=(ltTop*uLtDuT+ltEd*uLtDuE)*smoothstep(-3.,5.,vLtW.y);   // dust only above the water
  float ltDust=ltD>.001?smoothstep(1.-ltD,1.-ltD+uLtDuS,ltF(vLtW*uLtDuK)):0.;
  float ltSp=step(1.-uLtSpA*.5,ltH(floor(vLtW/max(.2,uLtSpS))));
  diffuseColor.rgb=mix(diffuseColor.rgb,uLtDu,ltDust);diffuseColor.rgb=mix(diffuseColor.rgb,uLtSp,ltSp);
  diffuseColor.rgb*=1.+(ltH(floor(vLtW*6.))-.5)*uLtGr;
  ltCov=clamp(max(max(ltDust,ltSp),uLtGr*.5),0.,1.);
 }`;
  const patched = new Set();
  const patch = m => {
    if (!m || !m.isMeshPhysicalMaterial || m.userData.lt) return;
    m.userData.lt = 1; m.userData.ltT = m.transmission; patched.add(m);
    m.userData.lt0 = { rough: m.roughness, shine: m.clearcoat, reflect: m.envMapIntensity, depth: m.thickness, facets: m.flatShading };
    const prev = m.onBeforeCompile, pk = m.customProgramCacheKey;
    m.onBeforeCompile = (sh, r) => {
      if (prev) prev(sh, r);
      Object.assign(sh.uniforms, LTU);
      sh.vertexShader = sh.vertexShader.replace('void main() {', 'varying vec3 vLtW;\nvoid main() {')
        .replace('#include <project_vertex>', '#include <project_vertex>\n vLtW=(modelMatrix*vec4(transformed,1.0)).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('void main() {', ltDecl)
        .replace('#include <normal_fragment_maps>', ltFrag)
        .replace('material.transmission = transmission;', 'material.transmission = transmission*(1.-ltCov);');
    };
    m.customProgramCacheKey = () => 'landtex|' + (pk ? pk.call(m) : '');
    m.needsUpdate = true;
    if (landOn) applyLandTo(m);
  };
  // land materials: islM and its clones (session islands' underwater glass, cave roofs: attenuationDistance 150), Yanartas' underwater rock
  const isLand = m => m === islM || (typeof islU !== 'undefined' && m === islU) || (m && m.isMeshPhysicalMaterial && m.attenuationDistance === 150);
  const scan = () => S.traverse(o => { if (!o.isMesh) return; (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { if (isLand(m)) patch(m); }); });
  patch(islM); if (typeof islU !== 'undefined') patch(islU);

  function applyLandTo(m) {
    if (LIGHT) return;   // day mode keeps its own greys
    m.attenuationColor.set(LAND.tint); if (m !== (typeof islU !== 'undefined' ? islU : null)) m.color.set(LAND.colour);
    if (m.userData.ltT > 0) m.transmission = +LAND.glass;
    m.roughness = +LAND.rough; m.clearcoat = +LAND.shine; m.envMapIntensity = +LAND.reflect; m.thickness = +LAND.depth;
    if (m.flatShading !== !!LAND.facets) { m.flatShading = !!LAND.facets; m.needsUpdate = true; }
  }
  function restoreLand() {   // "use these land values" off: back to the land as it was (colours come back from the theme)
    patched.forEach(m => { const o = m.userData.lt0; m.roughness = o.rough; m.clearcoat = o.shine; m.envMapIntensity = o.reflect; m.thickness = o.depth;
      if (m.flatShading !== o.facets) { m.flatShading = o.facets; m.needsUpdate = true; } });
    applyTheme(LIGHT);
  }
  function applyLand() {
    LTU.uLtSp.value.set(LAND.speck); LTU.uLtSpA.value = +LAND.speckAmt; LTU.uLtSpS.value = +LAND.speckSize; LTU.uLtGr.value = +LAND.grain;
    LTU.uLtDu.value.set(LAND.dust); LTU.uLtDuT.value = +LAND.dustTop; LTU.uLtDuE.value = +LAND.dustEdge; LTU.uLtDuS.value = Math.max(0.01, +LAND.dustSoft); LTU.uLtDuK.value = +LAND.dustScale;
    if (landOn) patched.forEach(applyLandTo);
  }

  // ---- 2. sky dome with a horizon gradient and a sun glow, drawn behind everything
  const skyU = { uZen: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uGlow: { value: new THREE.Color() }, uGA: { value: 0 }, uSun: { value: new THREE.Vector3(0, 1, 0) } };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(30000, 32, 16), new THREE.ShaderMaterial({
    uniforms: skyU, side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false,
    vertexShader: 'varying vec3 vD;void main(){vD=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform vec3 uZen,uHor,uGlow,uSun;uniform float uGA;varying vec3 vD;void main(){vec3 d=normalize(vD);float h=clamp(d.y,0.,1.);' +
      'vec3 c=mix(uHor,uZen,pow(h,.55));float s=max(dot(d,normalize(uSun)),0.);c+=uGlow*uGA*(pow(s,8.)*.6+pow(s,90.)*.9)*(1.-h*.5);' +
      'if(d.y<0.)c=uHor;gl_FragColor=vec4(c,1.);}'
  }));
  dome.name = 'sky-dome'; dome.renderOrder = -50; dome.frustumCulled = false; dome.visible = false; S.add(dome);
  const sunHome = sun.position.clone();
  let cloudMat = null;
  S.traverse(o => { if (!cloudMat && o.isSprite && o.parent && o.parent.name === 'sky-clouds') cloudMat = o.material; });

  function applyMode() {
    const on = MODES.cur !== 'off' && !LIGHT;
    dome.visible = on;
    if (!on) return;
    const c = MODE[MODES.cur], el = c.sunEl * Math.PI / 180, az = c.sunAz * Math.PI / 180;
    const dir = new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
    skyU.uZen.value.set(c.zenith); skyU.uHor.value.set(c.horizon); skyU.uGlow.value.set(c.glow); skyU.uGA.value = +c.glowAmt; skyU.uSun.value.copy(dir);
    S.background.set(c.horizon); surfU.uBG.value.set(c.horizon);
    sun.position.copy(dir).multiplyScalar(sunHome.length()); sun.color.set(c.sunCol); sun.intensity = +c.sunInt;
    hemi.color.set(c.ambSky); hemi.groundColor.set(c.ambGround); hemi.intensity = +c.ambInt;
    surfU.uBase.value.set(c.water); surfU.uLine.value.set(c.letters); surfU.uAl.value = +c.waterAlpha;
    bedU.uLine.value.set(c.bed); if (bedU.uLs) bedU.uLs.value = +c.bedAlpha;
    if (cloudMat) { cloudMat.color.set(c.clouds); cloudMat.opacity = +c.cloudAlpha; }
  }
  function leaveMode() {   // back to the plain Night/Day look
    dome.visible = false; sun.position.copy(sunHome); sun.color.set(0xffffff); applyTheme(LIGHT);
  }
  const _theme = applyTheme;
  applyTheme = function (l) { _theme(l); applyLand(); applyMode(); if (!pan.hidden) draw(); };
  (function loop() { dome.position.copy(cam.position); requestAnimationFrame(loop); })();
  let fr = 0; (function scanLoop() { if (++fr % 60 === 0) scan(); requestAnimationFrame(scanLoop); })();

  // ---- the panel
  const LAND_F = [['tint', 'glass tint', 'color'], ['colour', 'surface colour', 'color'], ['glass', 'see-through glass', 'range', 0, 1, 0.01],
    ['rough', 'roughness', 'range', 0, 1, 0.01], ['shine', 'clear shine', 'range', 0, 1, 0.01], ['reflect', 'reflections', 'range', 0, 2, 0.01],
    ['depth', 'glass depth', 'range', 1, 200, 1], ['facets', 'faceted (flat) faces', 'check'],
    ['speck', 'speckle colour', 'color'], ['speckAmt', 'speckles', 'range', 0, 1, 0.01], ['speckSize', 'speckle size', 'range', 0.3, 12, 0.1],
    ['grain', 'grain', 'range', 0, 1, 0.01], ['dust', 'dust colour', 'color'], ['dustTop', 'dust on tops', 'range', 0, 1.5, 0.01],
    ['dustEdge', 'dust on edges', 'range', 0, 1.5, 0.01], ['dustSoft', 'dust softness', 'range', 0.01, 1, 0.01], ['dustScale', 'dust patch size (small = big patches)', 'range', 0.005, 0.3, 0.005]];
  const MODE_F = [['zenith', 'sky overhead', 'color'], ['horizon', 'sky at the horizon', 'color'], ['glow', 'sun glow', 'color'], ['glowAmt', 'sun glow strength', 'range', 0, 2, 0.01],
    ['sunEl', 'sun height (degrees)', 'range', -5, 90, 1], ['sunAz', 'sun direction (degrees)', 'range', 0, 360, 1], ['sunCol', 'sunlight', 'color'], ['sunInt', 'sunlight strength', 'range', 0, 3, 0.01],
    ['ambSky', 'light from the sky', 'color'], ['ambGround', 'light from below', 'color'], ['ambInt', 'ambient light strength', 'range', 0, 2, 0.01],
    ['water', 'water', 'color'], ['letters', 'water letters and lines', 'color'], ['waterAlpha', 'water opacity', 'range', 0, 1, 0.01],
    ['bed', 'sea-bed grid', 'color'], ['bedAlpha', 'sea-bed grid strength', 'range', 0, 1, 0.01], ['clouds', 'clouds', 'color'], ['cloudAlpha', 'cloud opacity', 'range', 0, 1, 0.01]];

  const css = document.createElement('style');
  css.textContent = '#cm-btn{position:fixed;left:max(14px,env(safe-area-inset-left,0px));bottom:calc(56px + env(safe-area-inset-bottom,0px));z-index:8;font:12px system-ui,sans-serif;padding:6px 10px;border-radius:14px;border:1px solid rgba(255,255,255,.35);background:rgba(10,12,12,.7);color:#eee;cursor:pointer}' +
    '#cm-pan{position:fixed;left:12px;bottom:calc(92px + env(safe-area-inset-bottom,0px));z-index:30;background:rgba(10,12,12,.9);color:#eee;font:12px/1.5 system-ui,sans-serif;padding:10px 12px;border-radius:8px;max-height:70vh;overflow:auto;width:280px}' +
    '#cm-pan label{display:flex;justify-content:space-between;align-items:center;gap:8px;margin:3px 0}#cm-pan input[type=range]{width:120px}#cm-pan textarea{width:100%;height:110px;font:11px monospace;background:#111;color:#ddd;border:1px solid #444;border-radius:4px;box-sizing:border-box}' +
    '#cm-pan button{font:12px system-ui,sans-serif;margin:2px 4px 2px 0}#cm-pan .tabs button[aria-pressed=true]{font-weight:700;text-decoration:underline}#cm-pan select{font:12px system-ui,sans-serif}';
  document.head.appendChild(css);
  const btn = document.createElement('button'); btn.id = 'cm-btn'; btn.type = 'button'; btn.textContent = 'colours'; btn.setAttribute('aria-expanded', 'false'); btn.setAttribute('aria-controls', 'cm-pan');
  const pan = document.createElement('div'); pan.id = 'cm-pan'; pan.hidden = true; pan.setAttribute('role', 'dialog'); pan.setAttribute('aria-label', 'colour panels');
  document.body.append(btn, pan);
  let tab = 'land', edit = MODES.cur !== 'off' ? MODES.cur : 'sunrise';
  const fmt = v => typeof v === 'number' ? Math.round(v * 1000) / 1000 : v;
  const values = () => tab === 'land' ? JSON.stringify({ land: LAND }) : JSON.stringify({ mode: edit, values: MODE[edit] });
  const fields = (F, o) => F.map(([k, l, t, a, b, s]) => {
    const v = o[k], id = 'cm-' + k;
    if (t === 'color') return `<label for="${id}">${l}<input id="${id}" type="color" data-k="${k}" value="${v}"></label>`;
    if (t === 'check') return `<label for="${id}">${l}<input id="${id}" type="checkbox" data-k="${k}" ${v ? 'checked' : ''}></label>`;
    return `<label for="${id}">${l} <span><input id="${id}" type="range" min="${a}" max="${b}" step="${s}" data-k="${k}" value="${v}"> <output>${fmt(v)}</output></span></label>`;
  }).join('');
  function draw() {
    const head = `<div style="display:flex;justify-content:space-between;align-items:center"><span class="tabs"><button type="button" data-tab="land" aria-pressed="${tab === 'land'}">land</button><button type="button" data-tab="sky" aria-pressed="${tab === 'sky'}">sky and sea</button></span><button type="button" data-x aria-label="close">×</button></div>`;
    let body;
    if (tab === 'land') {
      body = `<label for="cm-landon">use these land values<input id="cm-landon" type="checkbox" data-landon ${landOn ? 'checked' : ''}></label>` +
        (LIGHT ? '<p style="opacity:.7;margin:4px 0">Day mode keeps its greys; switch Display to Night to see land colours.</p>' : '') + fields(LAND_F, LAND);
    } else {
      body = `<label for="cm-show">showing <select id="cm-show" data-show><option value="off" ${MODES.cur === 'off' ? 'selected' : ''}>off (plain Night / Day)</option>${MODES.names.map(n => `<option ${MODES.cur === n ? 'selected' : ''}>${n}</option>`).join('')}</select></label>` +
        `<label for="cm-edit">editing <select id="cm-edit" data-edit>${MODES.names.map(n => `<option ${edit === n ? 'selected' : ''}>${n}</option>`).join('')}</select></label>` +
        (LIGHT ? '<p style="opacity:.7;margin:4px 0">Modes show in Night display; switch Display to Night.</p>' : '') + fields(MODE_F, MODE[edit]);
    }
    pan.innerHTML = head + body + `<p style="margin:8px 0 2px;opacity:.8">values (copy into the chat to lock them in, or paste here and apply)</p><textarea data-vals aria-label="values">${values()}</textarea>` +
      `<div><button type="button" data-copy>copy values</button><button type="button" data-apply>apply pasted</button><button type="button" data-reset>reset ${tab === 'land' ? 'land' : edit}</button></div>`;
  }
  const refreshVals = () => { const t = pan.querySelector('[data-vals]'); if (t) t.value = values(); };
  const open = (t) => { if (t) tab = t; draw(); pan.hidden = false; btn.setAttribute('aria-expanded', 'true'); };
  btn.addEventListener('click', () => { if (pan.hidden) open(); else { pan.hidden = true; btn.setAttribute('aria-expanded', 'false'); } });
  pan.addEventListener('input', e => {
    const t = e.target, k = t.dataset.k;
    if (k) {
      const v = t.type === 'checkbox' ? t.checked : t.type === 'range' ? +t.value : t.value;
      if (tab === 'land') { LAND[k] = v; if (!landOn) { landOn = true; const c = pan.querySelector('[data-landon]'); if (c) c.checked = true; } applyLand(); }
      else { MODE[edit][k] = v; if (MODES.cur !== edit) { MODES.cur = edit; const s = pan.querySelector('[data-show]'); if (s) s.value = edit; } applyMode(); }
      const o = t.parentElement.querySelector('output'); if (o) o.textContent = fmt(v);
      save(); refreshVals(); return;
    }
    if (t.dataset.landon !== undefined) { landOn = t.checked; if (!landOn) restoreLand(); applyLand(); save(); }
  });
  pan.addEventListener('change', e => {
    const t = e.target;
    if (t.dataset.show !== undefined) { const was = MODES.cur; MODES.cur = t.value; if (MODES.names.includes(t.value)) edit = t.value; if (MODES.cur === 'off' && was !== 'off') leaveMode(); else applyMode(); save(); draw(); }
    if (t.dataset.edit !== undefined) { edit = t.value; MODES.cur = edit; applyMode(); save(); draw(); }
  });
  pan.addEventListener('click', e => {
    const t = e.target;
    if (t.dataset.tab) { tab = t.dataset.tab; draw(); }
    if (t.dataset.x !== undefined) { pan.hidden = true; btn.setAttribute('aria-expanded', 'false'); btn.focus(); }
    if (t.dataset.copy !== undefined) { const s = pan.querySelector('[data-vals]').value; (navigator.clipboard ? navigator.clipboard.writeText(s) : Promise.reject()).then(() => { t.textContent = 'copied'; }, () => { pan.querySelector('[data-vals]').select(); t.textContent = 'selected: press copy'; }); }
    if (t.dataset.apply !== undefined) {
      try {
        const o = JSON.parse(pan.querySelector('[data-vals]').value);
        if (o.land) { Object.assign(LAND, o.land); landOn = true; tab = 'land'; applyLand(); }
        if (o.mode && MODE[o.mode] && o.values) { Object.assign(MODE[o.mode], o.values); edit = MODES.cur = o.mode; tab = 'sky'; applyMode(); }
        save(); draw();
      } catch (_) { t.textContent = 'could not read those values'; }
    }
    if (t.dataset.reset !== undefined) {
      if (tab === 'land') { Object.assign(LAND, LAND_DEF); restoreLand(); applyLand(); }
      else { MODE[edit] = Object.assign({}, MODE_DEF[edit]); applyMode(); }
      save(); draw();
    }
  });
  // the menu gets two entries too
  const pm = document.getElementById('pm');
  if (pm) [['land', 'Land colours'], ['sky', 'Sky and sea colours']].forEach(([t, l]) => {
    const b = document.createElement('button'); b.className = 'bx'; b.type = 'button'; b.setAttribute('role', 'menuitem');
    b.innerHTML = `<span>${l}</span><span class="v">→</span>`;
    b.addEventListener('click', () => { const pf = document.getElementById('pf'); if (pf && pf.getAttribute('aria-expanded') === 'true') pf.click(); open(t); });
    pm.appendChild(b);
  });
  applyLand(); applyMode();
})();
