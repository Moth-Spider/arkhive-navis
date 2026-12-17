// Session islands — Active-Island Streaming Engine + Composable Terraformer runtime.
// Only the single closest (or God-View focused) island builds & mounts full glass geometry, features,
// crystals, ribbons, upstream flow and box; distant islands stay lightweight (mist/cloud veil or
// optional low-poly non-transmissive silhouette proxy) for radically faster load & frame rates.
// Powered by src/17-island-terraform.js (shared with src/workers/island-lab-worker.js).
// Dev / God-View studio UI lives in src/18-island-lab.js (keys M / I).
const SESS = {
  // look and layout: dials for the lab, not locked
  toYan: 180,      // seconds at top speed from the archipelago's nearest shore to Yanartas' shore
  gap: 500,        // open sea between neighbouring islands
  r0: 220,         // radius of an island with no items
  rPer: 28,        // extra radius for each item
  tinyR: 110,      // radius of an in-between session's islet (3.1, 17.1)
  tinyGap: 140,
  kin: true,       // lay islands out by kinship (28), not along the date spiral
  oralR: 620,      // a spoken-only session (no items, like 17.1): a much larger ring of arches round a mound with a herd (Ady, 13 Dec)
  oralFar: 3200,   // and it lies far out, beyond the archipelago on the side away from Yanartas
  footGap: 60,     // sea bed left bare between two islands' underwater feet
  plateau: 14,     // height of the land above the sea
  cliff: 60,       // width of the slope from shore to plateau
  coast: .22,      // how ragged the coastline is
  ridgeH: 46,      // height of the rocky ridges inland
  crag: 1,         // how fine the ridges and crags are
  stacks: 5,       // sea stacks: rock pillars standing off the shore
  riverW: 64,      // passage width: wide enough for the oars' full reach (~23 span)
  floor: -22,      // depth of the passages and pools (oars reach -7.3)
  skirt: 140,      // land slopes down under water to the sea bed (y -60)
  camGap: 4,       // camera stays at least this far clear of rock
  draft: 10,       // boat + oars footprint (HITP) stops wherever rock is shallower than -draft
  meander: .16,    // passage meander as a share of radius
  pool: 70,        // pool radius
  gorgeH: 55,      // gorge wall height above plateau
  box: 1,          // size of the box (1 = 12 x 7 x 7)
  openAt: 90,      // lid opens when boat is this close to the box
  itemScale: 6,    // item display scale
  glow: '#ffe7b3',
  // visibility & streaming
  hide: true,              // unvisited islands sit under cloud (only while veil is on)
  veil: false,             // Ady, 13 Dec 2026: no fog or cloud over any island; unvisited islands need another way to stand out (to be chosen)
  glassFirst: true,        // glass before stone (Ady, 13 Dec): an island you have not reached is clear glass, and turns to stone as you enter it
  glassOpacity: 0.2,       // how much of an unvisited glass island you see (Ady, 14 Dec: glassy and almost transparent, not white)
  stoneR: 1.05,            // ...when the boat comes within this many island radii of its centre (the passage mouth)
  stoneSecs: 2.6,          // how long the turning takes
  cloud: .45,              // cloud thickness over hidden islands
  attended: [],            // sessions this player attended
  streamMode: 'active-only', // 'active-only' (1-2 nearby hot glass islands + horizon silhouettes) | 'nearby-2'
  proxyMode: 'silhouette',   // distant islands: 'silhouette' (horizon outlines + seamless fade) | 'mist' | 'none'
  fadeOuter: 560,            // distance outside shore where full glass begins seamless crossfade
  fadeInner: 200,            // distance outside shore where silhouette completes dissolve into full glass
  prewarmEdge: 760,          // distance outside shore where Web Worker pre-builds full mesh off-thread
  bedOff: false,             // hide sea-bed grid (matches PR #18)
  xrayRoof: false,         // God-View roof X-ray for sculpting caves & tunnels
  hideFogInGod: true,      // lift mist veil while sculpting in God-View
  encounters: ['pool', 'rocks', 'gorge'],
  specials: ['falls', 'bridge'],
  drafts: { 2: 'falls', 4: 'bridge' },
  forms: { 2: 'falls', 4: 'arches', 10: 'ribbon', 17.1: 'arcring', 3: 'cave', 3.1: 'stack', 18: 'terraces', 19: 'tunnel', 17: 'crater', 20: 'stacks', 21: 'rivers', 22: 'ledges', 1: 'ring', 5: 'cut', 6: 'cross', 7: 'bars', 8: 'spiral', 9: 'twin', 11: 'lagoon', 12: 'ponds', 13: 'square', 14: 'maze', 15: 'fjord', 16: 'delta' },
  // Live session data (base copy from data/sessions.js + any persisted custom sessions)
  baseData: SESSIONS.map(s => ({ n: s.n, date: s.date, theme: s.theme, loc: s.loc, enc: s.enc || null, items: s.items.map(([title, media, author, status, re]) => ({ title, media, author, status, re })) })),
  data: [],
  customSessions: [],
  specs: {},
  acknowledged: [],
  placed: [],
  at: null,
  active: null,
  stats: { activeN: null, activeTris: 0, proxyTris: 0, cachedSlots: 0, lastBuildMs: 0, workerOk: false },
};
SESS.data = SESS.baseData.map(s => Object.assign({}, s, { items: s.items.map(it => Object.assign({}, it)) }));

(function () {
  const G = new THREE.Group(); G.name = 'session-islands'; S.add(G);
  const hotLayer = new THREE.Group(); hotLayer.name = 'session-hot'; G.add(hotLayer);
  const proxyLayer = new THREE.Group(); proxyLayer.name = 'session-proxies'; G.add(proxyLayer);

  const islW = islM.clone(); islW.transmission = 0; // underwater glass without refraction pass
  const roofMat = islM.clone(); roofMat.side = THREE.DoubleSide; roofMat.flatShading = true;
  const boxMat = new THREE.MeshPhysicalMaterial({ color: 0x000000, metalness: 0, roughness: 0, transmission: .55, thickness: 6, ior: 1.7, attenuationColor: new THREE.Color(0x000000), attenuationDistance: 2, specularIntensity: 1, envMapIntensity: 1.1, clearcoat: 1, clearcoatRoughness: 0, flatShading: true, emissive: new THREE.Color(SESS.glow), emissiveIntensity: .03 });
  const glowMat = new THREE.LineBasicMaterial({ color: SESS.glow, transparent: true, opacity: .9 });
  const itemMat = new THREE.MeshStandardMaterial({ color: 0xf2efe8, roughness: .6, metalness: 0 });
  const seenMat = new THREE.MeshBasicMaterial({ color: 0x000000 });
  const bottleMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: .05, transmission: 1, thickness: 2, ior: 1.4 });
  // Canonical 4x4 ordered Bayer dither dissolve material for distant LOD1 horizon silhouettes (shared GLSL program, zero transparency sorting bugs, no transmission pass)
  let lastThemeLight = null;
  function makeSilMat() {
    const uCut = { value: 0 };
    const m = new THREE.MeshPhysicalMaterial({
      color: LIGHT ? 0x1f1e24 : 0x070c0d,
      metalness: 0,
      roughness: .12,
      clearcoat: .18,
      clearcoatRoughness: .1,
      specularIntensity: .9,
      envMapIntensity: .85,
      envMap: islM.envMap,
      emissive: new THREE.Color(LIGHT ? 0x000000 : 0x150826),
      emissiveIntensity: LIGHT ? 0 : .22,
      flatShading: false,   /* smooth, like the near island (Ady, 13 Dec: far islands looked blocky) */
      polygonOffset: true,
      polygonOffsetFactor: 2,   /* pushed behind, never in front: where the stand-in and the full island overlap, the full island always wins */
      polygonOffsetUnits: 4,    /* (with -1 they fought for the same pixels and the water near islands flashed; Ady, 13 Dec) */
    });
    m.userData.uCut = uCut; m.userData.landLike = true;   /* 20's land colours and texture apply to far islands too */
    m.customProgramCacheKey = () => 'sess-bayer-out';
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uCut = uCut;
      sh.fragmentShader = 'uniform float uCut;\nfloat _sb4(vec2 p){vec2 c=mod(floor(p),4.0);vec2 f=mod(c,2.0),g=floor(c*0.5);return (4.0*mod(2.0*f.x+3.0*f.y,4.0)+mod(2.0*g.x+3.0*g.y,4.0)+0.5)/16.0;}\n' +
        sh.fragmentShader.replace('#include <dithering_fragment>', 'if(uCut>0.001&&_sb4(gl_FragCoord.xy)<uCut)discard;\n#include <dithering_fragment>');
    };
    return m;
  }
  function syncSilMatTheme(m) {
    m.envMap = islM.envMap;
    m.color.set(LIGHT ? 0x1f1e24 : 0x070c0d);
    m.emissive.set(LIGHT ? 0x000000 : 0x150826);
    m.emissiveIntensity = LIGHT ? 0 : .22;
    m.needsUpdate = true;
  }
  // far islands wear the near islands' look: copy islM's colour, shine and facets every frame (cheap), so the land values chosen in 20 reach them too (Ady, 13 Dec: far islands looked pink until visited)
  // a far glass island: pale and clear-looking (a stand-in has no refraction pass, so shine stands in for see-through)
  function glassSilMat(m) {
    m.color.setHex(0xa9c1cf); m.emissive.setHex(0x000000); m.roughness = 0.05; m.clearcoat = 0.6; m.clearcoatRoughness = 0.04; m.envMapIntensity = 0.5;
    m.opacity = SESS.glassOpacity;
    if (m.flatShading !== true || !m.transparent) { m.flatShading = true; m.transparent = true; m.depthWrite = false; m.needsUpdate = true; }
  }
  // far stand-ins in the other looks wear their own shared material (not the land's, which 20 paints with the land texture)
  const proxyLook = {};
  function proxyLookMat(name) {
    if (!proxyLook[name]) {
      const m = name === 'lines' ? sketchMat(2, 0, 0.45) : name === 'dots' ? sketchMat(1, 0.03, 0.9) : name === 'contours' ? sketchMat(0, 0.04, 0.9)
        : AURA[name] !== undefined ? auraMat(AURA[name], 0.9)
        : new THREE.MeshPhysicalMaterial({ color: 0x060608, metalness: 0.1, roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.3, envMap: islM.envMap });
      m.polygonOffset = true; m.polygonOffsetFactor = 2; m.polygonOffsetUnits = 4; proxyLook[name] = m;
    }
    return proxyLook[name];
  }
  function matchSilMat(m) {
    if (m.transparent || m.wireframe) { m.transparent = false; m.wireframe = false; m.depthWrite = true; m.opacity = 1; m.needsUpdate = true; }   // back from glass
    if (LIGHT || islM.transmission > 0.01) return;   // day mode and see-through land keep the old silhouette look (a far proxy has no refraction pass)
    m.color.copy(islM.color); m.emissive.copy(islM.emissive); m.emissiveIntensity = islM.emissiveIntensity;
    m.roughness = islM.roughness; m.clearcoat = islM.clearcoat; m.clearcoatRoughness = islM.clearcoatRoughness;
    m.envMapIntensity = islM.envMapIntensity; m.specularIntensity = islM.specularIntensity;
    if (m.flatShading !== islM.flatShading) { m.flatShading = islM.flatShading; m.needsUpdate = true; }
  }

  const seen = new Set((() => { try { return JSON.parse(localStorage.getItem('navis-looked') || '[]'); } catch (_) { return []; } })());
  const markSeen = (m, gMat) => {
    m.material = seenMat;
    if (!m.userData.edge) {
      m.userData.edge = new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry, 30), gMat || glowMat);
      m.add(m.userData.edge);
    }
  };

  const haloTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(.35, 'rgba(255,255,255,.18)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  })();
  const haloMat = new THREE.SpriteMaterial({ map: haloTex, color: SESS.glow, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .6 });

  const cloudTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const x = c.getContext('2d');
    for (let k = 0; k < 26; k++) {
      const px = 60 + Math.random() * 136, py = 70 + Math.random() * 116, r = 30 + Math.random() * 60;
      const g = x.createRadialGradient(px, py, 0, px, py, r);
      g.addColorStop(0, 'rgba(255,255,255,.22)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g; x.fillRect(0, 0, 256, 256);
    }
    return new THREE.CanvasTexture(c);
  })();

  const visited = new Set((() => { try { return JSON.parse(localStorage.getItem('navis-visited') || '[]'); } catch (_) { return []; } })());
  const saveVisited = () => { try { localStorage.setItem('navis-visited', JSON.stringify([...visited])); } catch (_) {} };
  // glass before stone: islands of sessions you attended are stone from the start; any other stays glass until you sail into it
  const stone = new Set((() => { try { return JSON.parse(localStorage.getItem('navis-stone') || '[]'); } catch (_) { return []; } })());
  const saveStone = () => { try { localStorage.setItem('navis-stone', JSON.stringify([...stone])); } catch (_) {} };
  const glassy = (I) => SESS.glassFirst && !stone.has(I.s.n) && !SESS.attended.includes(I.s.n);
  // ---- How an island you have not reached looks (Ady, 14 Dec 2026: glass alone "is not doing it justice"; five looks to compare) ----
  // glass: nearly clear glass. lines: the island drawn in fine lines. dots: stippled in dots. contours: rings of equal height, like a
  // survey drawing. obsidian: black glossy volcanic glass. Switch with the "unvisited" button (bottom left) or the U key; the choice is
  // kept in the browser (navis-unvisited). Entering the passage, the look fades out while the stone fades in.
  // Five more (Ady, 14 Dec, unsure of the first five): halo: only the island's edges glow, like a rim of light, its body clear.
  // pearl: mother-of-pearl, colours that shift as you sail round it. mirror: polished metal that gives back the sky round it.
  // stars: a faint body scattered with points of light that twinkle. tide: slow bands of light that rise up the island from the shore.
  const LOOKS = ['glass', 'lines', 'dots', 'contours', 'obsidian', 'halo', 'pearl', 'mirror', 'stars', 'tide'];
  const AURA = { halo: 0, pearl: 1, stars: 2, tide: 3, mirror: 4 };
  SESS.unvisitedLook = (() => { try { const v = localStorage.getItem('navis-unvisited'); return LOOKS.includes(v) ? v : 'glass'; } catch (_) { return 'glass'; } })();
  const inkU = { value: new THREE.Color(0xe3edf3) };   // line/dot colour: pale on a dark sea, dark ink on a pale one (set each frame)
  const sketchMat = (mode, fill, a = 1) => new THREE.ShaderMaterial({ uniforms: { uCol: inkU, uA: { value: a }, uMode: { value: mode }, uFill: { value: fill } }, transparent: true, depthWrite: false, wireframe: mode > 1.5, extensions: { derivatives: true },
    vertexShader: 'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `uniform vec3 uCol;uniform float uA,uMode,uFill;varying vec3 vW;
      float dots(vec2 p){vec2 g=fract(p/3.2)-.5;return smoothstep(.2,.1,length(g));}
      void main(){float a;if(vW.y<-.5)discard;   /* only the land above the sea */
        if(uMode>1.5)a=1.;else if(uMode<.5){float h=vW.y/5.;float f=abs(fract(h)-.5);float w=fwidth(h)*1.2;a=smoothstep(w,0.,f-.5+w*1.5)+uFill;}   /* contours every 5 units of height */
        else{vec3 n=abs(normalize(cross(dFdx(vW),dFdy(vW))));n/=n.x+n.y+n.z;a=dots(vW.yz)*n.x+dots(vW.xz)*n.y+dots(vW.xy)*n.z+uFill;}
        if(a<.01)discard;gl_FragColor=vec4(uCol,min(1.,a)*uA);}` });
  const auraT = { value: 0 }, auraBg = { value: new THREE.Color(0x9fb8c8) };   // seconds and the sky's colour, set each frame
  const auraMat = (mode, a = 1) => new THREE.ShaderMaterial({ uniforms: { uCol: inkU, uBg: auraBg, uA: { value: a }, uMode: { value: mode }, uT: auraT }, transparent: true, depthWrite: mode === 1 || mode === 4, extensions: { derivatives: true },
    vertexShader: 'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `uniform vec3 uCol,uBg;uniform float uA,uMode,uT;varying vec3 vW;
      float h21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float star(vec2 p,float px){vec2 c=floor(p/7.);float h=h21(c);if(h<.45)return 0.;vec2 o=(c+.2+.6*vec2(h21(c+3.1),h21(c+7.7)))*7.;float r=max(.6,px*2.2);
        return smoothstep(r,r*.3,length(p-o))*(.55+.45*sin(uT*(1.5+h*2.)+h*60.));}   /* sparse points, each twinkling at its own pace */
      void main(){if(vW.y<-.5)discard;   /* only the land above the sea */
        vec3 n=normalize(cross(dFdx(vW),dFdy(vW))),v=normalize(cameraPosition-vW);if(dot(n,v)<0.)n=-n;float nv=clamp(dot(n,v),0.,1.);vec3 col=uCol;float a;
        if(uMode<.5)a=pow(1.-nv,1.6)*1.4+.04;   /* halo: edges facing away glow */
        else if(uMode<1.5){float k=nv*.9+vW.y*.025+uT*.02;vec3 ir=.5+.5*cos(6.2832*(k+vec3(0.,.33,.67)));col=mix(vec3(.93,.92,.95),ir,.22)*(.55+.45*max(n.y,0.))+pow(1.-nv,3.)*.35;a=.92;}   /* pearl: thin-film colours by view angle */
        else if(uMode<2.5){float px=length(fwidth(vW));vec3 m=abs(n);m/=m.x+m.y+m.z;a=(star(vW.yz,px)*m.x+star(vW.xz,px)*m.y+star(vW.xy,px)*m.z)*1.6+.08;}
        else if(uMode<3.5){float b=fract(vW.y/14.-uT*.07);a=smoothstep(0.,.12,b)*smoothstep(.45,.12,b)*.85*(.4+.6*smoothstep(0.,6.,vW.y))+.06+pow(1.-nv,3.)*.25;}   /* tide: bands rising from the shore */
        if(uMode>3.5){vec3 r=reflect(-v,n);col=mix(uBg*.62,min(vec3(1.),uBg*1.12+.06),smoothstep(-.25,.55,r.y))*(.82+.18*max(n.y,0.))+pow(max(dot(r,normalize(vec3(.3,.8,.2))),0.),60.)*.6;a=1.;}   /* mirror: gives back the sky's own colour, brighter facing up */
        if(a<.01)discard;gl_FragColor=vec4(col,min(1.,a)*uA);}` });
  function lookMats(name) {
    if (AURA[name] !== undefined) return [auraMat(AURA[name]), auraMat(AURA[name], 0)];
    if (name === 'lines') return [sketchMat(2, 0, 0.55), sketchMat(2, 0, 0)];
    if (name === 'dots') return [sketchMat(1, 0.04), sketchMat(1, 0)];
    if (name === 'contours') return [sketchMat(0, 0.05), sketchMat(0, 0)];
    if (name === 'obsidian') return [new THREE.MeshPhysicalMaterial({ color: 0x060608, metalness: 0.1, roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.03, specularIntensity: 1, envMapIntensity: 0.6, flatShading: true }),
      new THREE.MeshPhysicalMaterial({ color: 0x0b0c10, roughness: 0.1, clearcoat: 1, transparent: true, opacity: 0.7, depthWrite: false, envMapIntensity: 1 })];
    // glass: see-through by plain transparency, not transmission (transmission against a bright sky read as milky white, Ady 14 Dec)
    return [new THREE.MeshPhysicalMaterial({ color: 0xa9c1cf, metalness: 0, roughness: 0.04, transparent: true, opacity: SESS.glassOpacity, specularIntensity: 0.6, envMapIntensity: 0.5, clearcoat: 0.6, clearcoatRoughness: 0.04, flatShading: true }),
      new THREE.MeshPhysicalMaterial({ color: 0xbfd2de, metalness: 0, roughness: 0.08, transparent: true, opacity: SESS.glassOpacity * 0.6, depthWrite: false, specularIntensity: 1, envMapIntensity: 0.9, clearcoat: 0.6 })];
  }
  const baseA = (m) => m.uniforms ? 1 : m.opacity;
  const setA = (m, a) => { if (m.uniforms) m.uniforms.uA.value = a; else m.opacity = a; };
  function applyGlass(slot) {
    const [top, low] = lookMats(SESS.unvisitedLook); if (top.envMap !== undefined) top.envMap = islM.envMap; if (low.envMap !== undefined) low.envMap = islM.envMap; slot.ownMats.push(top, low);
    const list = [];
    slot.root.traverse(o => {
      if (!o.isMesh || o.userData.lookOverlay || (slot.box && isInside(o, slot.box.grp))) return;
      const ms = Array.isArray(o.material) ? o.material : [o.material];
      if (!ms.some(m => m === islM || m === islW || m === roofMat)) return;
      list.push([o, o.material]);
      o.material = Array.isArray(o.material) ? ms.map(m => m === islW ? low : m === islM || m === roofMat ? top : m) : (o.material === islW ? low : top);
    });
    if (SESS.unvisitedLook !== 'glass') low.visible = false;   // under the water these looks read as a wide flat disc round the island: keep them to the land above it
    slot.glass = { t: 0, top, low, a0: [baseA(top), baseA(low)], list, fade: null };
  }
  function undoGlass(slot) {
    const G = slot.glass; if (!G) return;
    G.list.forEach(([o, m]) => { o.material = m; const ov = o.children.find(c => c.userData.lookOverlay); if (ov) o.remove(ov); });
    slot.glass = null;
  }
  const isInside = (o, g) => { for (let p = o; p; p = p.parent) if (p === g) return true; return false; };
  // the turning: the stone fades in under the look while the look fades away, then the stone's own materials take over
  function stepGlass(slot, dt, go) {
    const G = slot.glass; if (!G) return;
    if (go && !G.fade) {
      const fTop = islM.clone(), fLow = islW.clone(), fRoof = roofMat.clone(); [fTop, fLow, fRoof].forEach(m => { m.transparent = true; m.opacity = 0; }); slot.ownMats.push(fTop, fLow, fRoof);
      G.fade = [fTop, fLow, fRoof]; if (!G.top.transparent) { G.top.transparent = true; G.top.needsUpdate = true; }
      G.list.forEach(([o, m]) => {
        const map = (x) => x === islW ? fLow : x === roofMat ? fRoof : x === islM ? fTop : x;
        const ov = new THREE.Mesh(o.geometry, o.material); ov.userData.lookOverlay = true; ov.renderOrder = 3; o.add(ov);
        o.material = Array.isArray(m) ? m.map(map) : map(m);
      });
    }
    if (go) G.t = Math.min(1, G.t + dt / SESS.stoneSecs);
    const e = G.t * G.t * (3 - 2 * G.t);
    setA(G.top, G.a0[0] * (1 - e)); setA(G.low, G.a0[1] * (1 - e));
    if (G.fade) G.fade.forEach((m, k) => { m.opacity = k === 1 ? e : Math.min(1, e * 1.4); m.depthWrite = e > 0.5; });
    if (G.t >= 1) { undoGlass(slot); stone.add(slot.I.s.n); saveStone(); }
  }
  SESS.setUnvisitedLook = (name) => {
    if (!LOOKS.includes(name)) return;
    SESS.unvisitedLook = name; try { localStorage.setItem('navis-unvisited', name); } catch (_) {}
    hotCache.forEach((sl) => { if (sl.glass && !sl.glass.fade) { undoGlass(sl); applyGlass(sl); } });
    const b = document.getElementById('look-btn'); if (b) b.textContent = 'unvisited: ' + name;
  };
  SESS.looks = LOOKS;
  (() => {   // the switch: a small button bottom left, under "colours", and the U key; both step to the next look
    const b = document.createElement('button'); b.id = 'look-btn'; b.type = 'button'; b.textContent = 'unvisited: ' + SESS.unvisitedLook;
    b.setAttribute('aria-label', 'change how islands you have not visited look');
    b.style.cssText = 'position:fixed;left:max(14px,env(safe-area-inset-left,0px));bottom:calc(20px + env(safe-area-inset-bottom,0px));z-index:8;font:12px system-ui,sans-serif;padding:6px 10px;border-radius:14px;border:1px solid rgba(255,255,255,.35);background:rgba(10,12,12,.7);color:#eee;cursor:pointer';
    const next = () => SESS.setUnvisitedLook(LOOKS[(LOOKS.indexOf(SESS.unvisitedLook) + 1) % LOOKS.length]);
    b.addEventListener('click', (e) => { e.stopPropagation(); next(); b.blur(); });
    addEventListener('keydown', (e) => { if (e.code === 'KeyU' && !e.metaKey && !e.ctrlKey && !/INPUT|TEXTAREA|SELECT/.test((e.target && e.target.tagName) || '')) next(); });
    (document.body ? Promise.resolve() : new Promise(r => addEventListener('DOMContentLoaded', r, { once: true }))).then(() => document.body.appendChild(b));
  })();
  const lamp = new THREE.PointLight(SESS.glow, 0, 260, 1.6); S.add(lamp);

  // Shared crystal & upstream flow primitives
  const crysGeo = new THREE.OctahedronGeometry(.9, 0);
  const crysMat = new THREE.MeshBasicMaterial({ color: 0xdff4ff, transparent: true, opacity: .85, blending: THREE.AdditiveBlending, depthWrite: false });
  const flowGeo = new THREE.PlaneGeometry(2.2, 10); flowGeo.rotateX(-Math.PI / 2);
  const flowMat = new THREE.MeshBasicMaterial({ color: 0xc8f6ff, transparent: true, opacity: .42, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false });
  const _cm = new THREE.Matrix4(), _cq = new THREE.Quaternion(), _ce = new THREE.Euler(), _cs = new THREE.Vector3(), _cp = new THREE.Vector3(), _rv = new THREE.Vector3();

  // ---- Off-thread Web Worker for zero-stutter high-res island meshes ----
  let worker = null, reqSeq = 0;
  const pendingJobs = new Map();
  try {
    if (typeof Worker !== 'undefined' && location.protocol !== 'file:') {
      worker = new Worker('src/workers/island-lab-worker.js');
      SESS.stats.workerOk = true;
      worker.onmessage = (e) => {
        const msg = e.data;
        if (!msg) return;
        const job = pendingJobs.get(msg.id);
        pendingJobs.delete(msg.id);
        if (!job) return;
        if (job.kind === 'proxy') {
          const p = proxyEntries.get(job.key);
          if (!p || p.gen !== job.gen || !p.silMesh) return;
          const g = buildThreeGeoFromBuffers(msg);
          g.clearGroups();
          p.silMesh.geometry.dispose();
          p.silMesh.geometry = g;
          p.triCount = msg.triCount;
          p.ready = true;
          let sum = 0;
          proxyEntries.forEach((pe) => { sum += pe.triCount || 0; });
          SESS.stats.proxyTris = sum;
          return;
        }
        const slot = hotCache.get(job.key);
        if (!slot || slot.gen !== job.gen) return; // stale build
        const g = buildThreeGeoFromBuffers(msg);
        if (slot.terrain) {
          slot.terrain.geometry.dispose();
          slot.terrain.geometry = g;
        }
        slot.triCount = msg.triCount;
        slot.highRes = true;
        slot.buildMs = msg.ms;
        if (activeIsland && activeIsland.key === job.key) {
          SESS.stats.activeTris = msg.triCount;
          SESS.stats.lastBuildMs = msg.ms;
        }
      };
      worker.onerror = () => { worker = null; SESS.stats.workerOk = false; };
    }
  } catch (_) { worker = null; }

  function buildThreeGeoFromBuffers(d) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(d.pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(d.nrm, 3));
    g.setIndex(new THREE.BufferAttribute(d.idx, 1));
    g.clearGroups();
    g.addGroup(0, d.upCount, 0);
    g.addGroup(d.upCount, d.dnCount, 1);
    g.computeBoundingSphere();
    return g;
  }

  function requestWorkerHighRes(I, slot, seg) {
    if (!worker) {
      const t0 = performance.now();
      const d = TERRA.buildGeometryData(I, seg);
      const g = buildThreeGeoFromBuffers(d);
      if (slot.terrain) { slot.terrain.geometry.dispose(); slot.terrain.geometry = g; }
      slot.triCount = d.triCount; slot.highRes = true;
      slot.buildMs = Math.round((performance.now() - t0) * 10) / 10;
      if (activeIsland === I) { SESS.stats.activeTris = d.triCount; SESS.stats.lastBuildMs = slot.buildMs; }
      return;
    }
    const id = ++reqSeq;
    pendingJobs.set(id, { key: I.key, gen: slot.gen, kind: 'hot' });
    worker.postMessage({ id, sessionN: I.s.n, kind: 'hot', plan: TERRA.serializePlan(I), seg });
  }

  function requestWorkerProxy(I, pEntry) {
    const seg = I.tiny ? 40 : 80; /* fine enough to read as the same island from afar, and down to the soft feet (Ady, 13 Dec) */
    const minY = undefined;
    if (!worker) {
      const d = TERRA.buildGeometryData(I, seg, minY);
      const g = buildThreeGeoFromBuffers(d);
      g.clearGroups();
      if (pEntry.silMesh) { pEntry.silMesh.geometry.dispose(); pEntry.silMesh.geometry = g; }
      pEntry.triCount = d.triCount;
      pEntry.ready = true;
      let sum = 0; proxyEntries.forEach((pe) => { sum += pe.triCount || 0; });
      SESS.stats.proxyTris = sum;
      return;
    }
    const id = ++reqSeq;
    pendingJobs.set(id, { key: I.key, gen: pEntry.gen, kind: 'proxy' });
    worker.postMessage({ id, sessionN: I.s.n, kind: 'proxy', plan: TERRA.serializePlan(I), seg, minY });
  }

  // ---- Visibility / Hidden logic per island (honors special shrouded & proximity-mist islands) ----
  function isHidden(I, boatDist) {
    if (!SESS.veil) return false;
    if (window.ISLAND_LAB && ISLAND_LAB.godMode && SESS.hideFogInGod) return false;
    const vis = I.visibility || 'auto';
    if (vis === 'always-visible') return false;
    if (vis === 'always-shrouded') return boatDist > I.R * 1.15;
    if (vis === 'proximity-mist') return boatDist > I.R * 1.45;
    return SESS.hide && !visited.has(I.s.n) && !SESS.attended.includes(I.s.n);
  }

  // ---- Item forms & session box ----
  const FORMS = [
    [/cd|album|soundtrack|song/, 'disc', [.142, .125, .01]],
    [/vinyl/, 'disc', [.31, .31, .004]],
    [/film|documentary|tv|anime|cartoon|video/, 'case', [.135, .19, .014]],
    [/poem|telephone|radio|podcast|speech|watched/, 'bottle', [.05, .26, .05]],
    [/painting|artwork|tarot/, 'panel', [.3, .4, .02]],
    [/object|fossil|found|toy|sculpture|game/, 'object', [.09, .09, .09]],
    [/./, 'paper', [.13, .2, .03]]
  ];
  const formOf = (m) => { const s = String(m || '').toLowerCase(); return FORMS.find(f => f[0].test(s)); };
  function itemMesh(it) {
    const f = formOf(it.media), [w, h, d] = f[2].map(v => v * 4 * SESS.itemScale);
    const m = f[1] === 'bottle'
      ? new THREE.Mesh(new THREE.CylinderGeometry(w * .5, w * .5, h, 16), bottleMat)
      : new THREE.Mesh(f[1] === 'object' ? new THREE.DodecahedronGeometry(w * .6, 0) : new THREE.BoxGeometry(w, h, d), itemMat);
    m.userData.mat0 = m.material;
    return m;
  }

  function makeBox(I, ownMats) {
    const k = I.cfg.box || SESS.box, W = 12 * k, H = 7 * k, D = 7 * k, grp = new THREE.Group();
    const customCol = I.cfg.glow && I.cfg.glow.toLowerCase() !== SESS.glow.toLowerCase();
    const bMat = customCol ? boxMat.clone() : boxMat;
    const gMat = customCol ? glowMat.clone() : glowMat;
    const hMat = customCol ? haloMat.clone() : haloMat;
    if (customCol) {
      bMat.emissive.set(I.cfg.glow);
      gMat.color.set(I.cfg.glow);
      hMat.color.set(I.cfg.glow);
      ownMats.push(bMat, gMat, hMat);
    }
    const body = new THREE.Mesh(new THREE.BoxGeometry(W, H * .7, D), bMat); body.position.y = H * .35; grp.add(body);
    body.add(new THREE.LineSegments(new THREE.EdgesGeometry(body.geometry), gMat));
    const hinge = new THREE.Group(); hinge.position.set(0, H * .7, -D / 2); grp.add(hinge);
    const lid = new THREE.Mesh(new THREE.BoxGeometry(W, H * .3, D), bMat); lid.position.set(0, H * .15, D / 2); hinge.add(lid);
    lid.add(new THREE.LineSegments(new THREE.EdgesGeometry(lid.geometry), gMat));
    const halo = new THREE.Sprite(hMat); halo.scale.set(W * 2.2, W * 2.2, 1); halo.position.y = H * 3.2; grp.add(halo);
    const items = new THREE.Group(); grp.add(items);
    I.s.items.forEach((it, j) => {
      const m = itemMesh(it); m.userData.it = it; m.userData.key = I.s.n + ':' + j; m.visible = false; items.add(m);
      if (seen.has(m.userData.key)) markSeen(m, gMat);
    });
    const by = Math.max(0, TERRA.hAt(I, I.worldBx - I.cx, I.worldBz - I.cz));
    grp.position.set(I.worldBx, by, I.worldBz);
    grp.rotation.y = Math.atan2(I.worldPx - I.worldBx, I.worldPz - I.worldBz);
    const boxObj = { grp, hinge, items, open: 0, H, home: grp.position.clone(), homeR: grp.rotation.y, gMat };
    I.box = boxObj;
    return boxObj;
  }

  // ---- Special feature builders (all inside island-local space rotated by -entryAngle!) ----
  function makeArch(cx, cz, span, top, thick, seed) {
    const g = new THREE.Group(); let r = seed * 9301 + 49297;
    const rnd = () => (r = (r * 9301 + 49297) % 233280) / 233280;
    const N = Math.round(span / thick * 1.6) + 6;
    for (let k = 0; k <= N; k++) {
      const a = Math.PI * k / N, x = -Math.cos(a) * span / 2, y = -4 + (top + 4) * Math.pow(Math.sin(a), .8);
      const s = thick * (.7 + .6 * rnd()) * (1 + .5 * (1 - Math.sin(a)));
      const m = new THREE.Mesh(new THREE.IcosahedronGeometry(s, 0), islM);
      m.position.set(cx + x + (rnd() - .5) * thick * .5, y + (rnd() - .5) * thick * .4, cz + (rnd() - .5) * thick * .6);
      m.rotation.set(rnd() * 6, rnd() * 6, rnd() * 6);
      m.scale.set(1 + .5 * rnd(), .7 + .4 * rnd(), 1 + .4 * rnd());
      g.add(m);
    }
    g.userData.under = top - thick * .9;
    return g;
  }

  // Waterfalls in the rain's look (Ady, 14 Dec 2026): thin white streaks like the rain in 20 (Ady's rain values: colour #ffffff,
  // opacity 0.37, length 9, speed 165), falling straight down the face, and at the foot small droplets that leap up and fall back,
  // with rings opening on the water. All moved on the GPU from one shared clock (FALLU.uT), so a fall costs nothing per frame on the CPU.
  const FALLU = { uT: { value: 0 }, uCol: { value: new THREE.Color(0xffffff) }, uA: { value: 0.37 * 1.2 }, uLen: { value: 9 * 1.6 }, uSp: { value: 165 } };
  const fallLineMat = new THREE.ShaderMaterial({ uniforms: FALLU, transparent: true, depthWrite: false,
    vertexShader: `uniform float uT,uLen,uSp;attribute vec3 aF;attribute float aEnd;varying float vE,vY;
      void main(){float top=position.y,y=top-mod(aF.x*top+uT*uSp*(.85+.3*aF.y),top+uLen);vec3 p=vec3(position.x,y+uLen*aEnd,position.z);
        vE=aEnd;vY=p.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    fragmentShader: 'uniform vec3 uCol;uniform float uA;varying float vE,vY;void main(){if(vY<0.)discard;gl_FragColor=vec4(uCol,uA*(1.-vE*.7));}' });
  const fallDropMat = new THREE.ShaderMaterial({ uniforms: FALLU, transparent: true, depthWrite: false,
    vertexShader: `uniform float uT;attribute vec3 aF;varying float vA;
      void main(){float life=.55+.5*aF.y,ph=fract(uT/life+aF.x),tt=ph*life;float up=10.+16.*aF.z,sd=(aF.y-.5)*14.;
        vec3 p=position+vec3(sd*tt*cos(aF.x*40.),up*tt-30.*tt*tt,sd*tt*sin(aF.x*40.)+6.*tt);p.y=max(p.y,.3);
        vA=1.-ph;vec4 mv=modelViewMatrix*vec4(p,1.);gl_PointSize=clamp(180./-mv.z,1.,6.);gl_Position=projectionMatrix*mv;}`,
    fragmentShader: 'uniform vec3 uCol;uniform float uA;varying float vA;void main(){vec2 c=gl_PointCoord-.5;if(dot(c,c)>.25)discard;gl_FragColor=vec4(uCol,min(1.,uA*1.6)*vA);}' });
  const fallRingMat = new THREE.ShaderMaterial({ uniforms: FALLU, transparent: true, depthWrite: false,
    vertexShader: 'varying vec2 vP;void main(){vP=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform float uT;uniform vec3 uCol;varying vec2 vP;
      float hs(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}
      void main(){const float C=4.5;float a=0.;
        for(int k=0;k<2;k++){vec2 o=vec2(float(k)*.5);vec2 gg=floor(vP/C+o);float h=hs(gg+float(k)*7.);if(h>.7)continue;
          vec2 cc=vec2(hs(gg+3.1),hs(gg+5.7))*.6+.2;vec2 ff=vP/C+o-gg;float ph=fract(uT*(1.2+h)+h*13.);
          a+=(1.-ph)*smoothstep(.04,0.,abs(length(ff-cc)-ph*.45));}
        gl_FragColor=vec4(uCol,a*.75);}` });
  function makeCrystals(cx, cz, w, top, n, fallsList) {
    const g = new THREE.Group(), N = Math.round(n * .9), D = Math.round(n * .6);
    const lp = new Float32Array(N * 6), lf = new Float32Array(N * 6), le = new Float32Array(N * 2);
    for (let k = 0; k < N; k++) {
      const x = cx + (Math.random() - .5) * w, z = cz + (Math.random() - .5) * 6, f = [Math.random(), Math.random(), Math.random()];
      lp.set([x, top, z, x, top, z], k * 6); lf.set([...f, ...f], k * 6); le[k * 2] = 0; le[k * 2 + 1] = 1;
    }
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(lp, 3)); lg.setAttribute('aF', new THREE.BufferAttribute(lf, 3)); lg.setAttribute('aEnd', new THREE.BufferAttribute(le, 1));
    lg.boundingSphere = new THREE.Sphere(new THREE.Vector3(cx, top / 2, cz), w + top);
    const lines = new THREE.LineSegments(lg, fallLineMat); lines.frustumCulled = false; g.add(lines);
    const dp = new Float32Array(D * 3), df = new Float32Array(D * 3);
    for (let k = 0; k < D; k++) { dp.set([cx + (Math.random() - .5) * w, 0.4, cz + (Math.random() - .5) * 8], k * 3); df.set([Math.random(), Math.random(), Math.random()], k * 3); }
    const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(dp, 3)); dg.setAttribute('aF', new THREE.BufferAttribute(df, 3));
    const drops = new THREE.Points(dg, fallDropMat); drops.frustumCulled = false; g.add(drops);
    const rg = new THREE.PlaneGeometry(w + 24, 34).rotateX(-Math.PI / 2); rg.translate(cx, 0.8, cz + 6);
    const rings = new THREE.Mesh(rg, fallRingMat); rings.renderOrder = 2; g.add(rings);
    g.userData = { top, cx, cz, w };
    fallsList.push(g);
    return g;
  }

  function makeRibbon(I, ribbonsList, ownMats) {
    const g = new THREE.Group(), u0 = I.R * 1.3, u1 = I.pu + I.P * .2, top = I.ribbonH || Math.max(110, I.R * .42), W = I.ribbonW || 26;
    const at = (t, v) => { const u = u0 + (u1 - u0) * t; v.set(TERRA.riv(I, u) + (I.bx - I.px) * t * t, top * 4 * t * (1 - t), u); return v; };
    const P = [], n = 60, tmp = new THREE.Vector3();
    for (let k = 0; k <= n; k++) { at(k / n, tmp); P.push(tmp.clone()); }
    const pos = [], idx = [];
    P.forEach((p, k) => { pos.push(p.x - W / 2, p.y, p.z, p.x + W / 2, p.y, p.z); if (k) { const a = 2 * k - 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } });
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    sg.setIndex(idx); sg.computeVertexNormals();
    const stripMat = new THREE.MeshBasicMaterial({ color: 0xdff4ff, transparent: true, opacity: .18, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
    ownMats.push(stripMat);
    g.add(new THREE.Mesh(sg, stripMat));
    const m = 1100, im = new THREE.InstancedMesh(crysGeo, crysMat, m); im.frustumCulled = false;
    const Q = [];
    for (let k = 0; k < m; k++) Q.push({ t: Math.random(), x: (Math.random() - .5) * W, y: Math.random() * 4, v: .05 + Math.random() * .03, ph: Math.random() * 6.3, s: 1.2 + Math.random() * 1.4 });
    im.userData = { Q, at };
    ribbonsList.push(im);
    g.add(im);
    return g;
  }

  function makeFlowStreaks(I, flowsList) {
    if (!I.upstream || !I.upstream.on || !I.upstream.strength) return null;
    const count = I.upstream.type === 'rapids' ? 220 : 140;
    const im = new THREE.InstancedMesh(flowGeo, flowMat, count); im.frustumCulled = false;
    const pts = [];
    for (let k = 0; k < count; k++) {
      pts.push({
        t: Math.random(),
        lat: (Math.random() - .5) * I.cfg.riverW * .78,
        ang: Math.random() * Math.PI * 2,
        rad: Math.max(14, (I.P || 60) * (.25 + .7 * Math.random())),
        spd: .18 + Math.random() * .2,
        s: .65 + Math.random() * .7,
      });
    }
    im.userData = { I, pts };
    flowsList.push(im);
    return im;
  }

  function makeFeatures(I, slot) {
    const g = new THREE.Group();
    g.position.set(I.cx, 0, I.cz);
    g.rotation.y = -(I.cfg.entryAngle || 0) * Math.PI / 180;
    const cfg = I.cfg;

    if (I.fallsFeature || I.enc === 'falls') {
      const u = I.fallsPos != null ? I.fallsPos : (I.pu + I.P * .98);
      const x = TERRA.riv(I, u), W = cfg.riverW + 60, top = cfg.plateau + cfg.gorgeH * .75;
      const arch = makeArch(x, u, W + 30, top, 11, I.seed + 1); g.add(arch);
      g.add(makeCrystals(x, u, cfg.riverW + 6, arch.userData.under, I.fallsCount || 520, slot.falls));
    }
    if (I.roof) {
      const { pos, idx } = TERRA.vaultMesh(I);
      const rg = new THREE.BufferGeometry();
      rg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      rg.setIndex(idx); rg.computeVertexNormals();
      const rm = new THREE.Mesh(rg, roofMat);
      rm.visible = !SESS.xrayRoof;
      slot.roofMesh = rm;
      g.add(rm);
    }
    if (I.arcs) I.arcs.forEach((u, k) => g.add(makeArch(TERRA.riv(I, u), u, cfg.riverW + 90, cfg.plateau + 14 + k * 5, 7, I.seed + 5 + k)));
    if (I.ring) {
      const n = I.stk.length;
      for (let k = 0; k < n; k++) {
        const A = I.stk[k], B = I.stk[(k + 1) % n], mx = (A.x + B.x) / 2, mu = (A.u + B.u) / 2, span = Math.hypot(B.x - A.x, B.u - A.u);
        const ar = makeArch(0, 0, span, Math.max(24, span * 0.34), Math.max(6, span * 0.045), I.seed + 11 + k);   /* a large ring has tall arches the boat sails under */
        ar.position.set(mx, 4, mu); ar.rotation.y = -Math.atan2(B.u - A.u, B.x - A.x);
        g.add(ar);
      }
    }
    if (I.ribbon) g.add(makeRibbon(I, slot.ribbons, slot.ownMats));
    if (I.terr) {
      for (const k of [-1, 0, 1]) {
        const a = -Math.PI * .5 + k * .7, x = I.px + Math.cos(a) * (I.P + 6), u = I.pu + Math.sin(a) * (I.P + 6);
        const [wx, wz] = TERRA.toWorldOffset(I, x + Math.cos(a) * 30, u + Math.sin(a) * 30);
        g.add(makeCrystals(x, u, 22, Math.max(6, TERRA.hAt(I, wx, wz)), 90, slot.falls));
      }
    }
    if (I.enc === 'bridge' && I.au != null) {
      const u = I.au, x = TERRA.riv(I, u), y = cfg.plateau + 16, W = cfg.riverW + 90;
      g.add(makeArch(x, u, W, y, 7, I.seed + 2));
    }
    // Direct canvas sculpt stamps that generate 3D features (arch & falls)
    if (I.stamps && I.stamps.length) {
      I.stamps.forEach((st, idx) => {
        if (st.type === 'arch') {
          const ar = makeArch(0, 0, Math.max(36, st.r * 2), Math.max(20, st.h || 38), Math.max(5, st.r * .16), I.seed + 40 + idx);
          ar.position.set(st.x, 0, st.u);
          ar.rotation.y = st.rot || 0;
          g.add(ar);
        } else if (st.type === 'falls') {
          const top = Math.max(18, st.h || 42), span = Math.max(36, st.r * 2);
          const ar = makeArch(0, 0, span, top, Math.max(6, st.r * .18), I.seed + 90 + idx);
          const fg = new THREE.Group();
          fg.position.set(st.x, 0, st.u);
          fg.rotation.y = st.rot || 0;
          fg.add(ar);
          fg.add(makeCrystals(0, 0, span * .72, ar.userData.under, 260, slot.falls));
          g.add(fg);
        }
      });
    }
    const fl = makeFlowStreaks(I, slot.flows);
    if (fl) g.add(fl);
    return g;
  }

  function makeActiveFog(I, ownMats) {
    const g = new THREE.Group();
    const n = I.tiny ? 4 : Math.min(12, 6 + Math.round(I.R / 70));
    const hMul = I.cloudHeight || 1;
    const m = new THREE.SpriteMaterial({ map: cloudTex, color: 0xc9d3ce, transparent: true, opacity: SESS.cloud, depthWrite: false });
    ownMats.push(m);
    for (let k = 0; k < n; k++) {
      const sp = new THREE.Sprite(m), a = k / n * Math.PI * 2 + Math.random(), rr = Math.sqrt(Math.random()) * I.R * .85, s = I.R * (.95 + Math.random() * .65);
      sp.position.set(I.cx + Math.cos(a) * rr, (16 + Math.random() * 44) * hMul, I.cz + Math.sin(a) * rr);
      sp.scale.set(s, s * .55, 1);
      sp.userData.ph = Math.random() * 6.28;
      sp.userData.baseY = sp.position.y;
      g.add(sp);
    }
    return { g, mat: m, a: 0 };
  }

  // ---- Distant proxy layer (worker-built LOD1 horizon silhouettes + seamless Bayer dissolve) ----
  const proxyEntries = new Map();
  let proxyGenSeq = 0;
  function disposeGroup(grp, ownMats) {
    if (!grp) return;
    grp.traverse((c) => { if (c.geometry && c.geometry !== crysGeo && c.geometry !== flowGeo) c.geometry.dispose(); });
    if (ownMats) ownMats.forEach((m) => m.dispose());
  }

  function rebuildProxies() {
    proxyEntries.forEach((p) => { proxyLayer.remove(p.grp); disposeGroup(p.grp, p.ownMats); });
    proxyEntries.clear();
    SESS.stats.proxyTris = 0;
    if (SESS.proxyMode === 'none') return;

    // Sort nearest-first so silhouettes right on the player's horizon stream in first (<15ms)
    const ordered = isl.slice().sort((a, b) => Math.hypot(a.cx - state.x, a.cz - state.z) - Math.hypot(b.cx - state.x, b.cz - state.z));
    for (const I of ordered) {
      const gen = ++proxyGenSeq;
      const grp = new THREE.Group();
      const ownMats = [];
      // Lightweight 2-sprite cloud bank (takes ~4 tris instead of 25 sprites!)
      const cm = new THREE.SpriteMaterial({ map: cloudTex, color: 0xc9d3ce, transparent: true, opacity: SESS.cloud * .85, depthWrite: false });
      ownMats.push(cm);
      const mistGrp = new THREE.Group();
      for (let k = 0; k < 2; k++) {
        const sp = new THREE.Sprite(cm);
        const s = I.R * (1.85 + k * .35);
        sp.position.set(I.cx + (k ? 22 : -22), 26 + k * 14, I.cz + (k ? -18 : 18));
        sp.scale.set(s, s * .42, 1);
        mistGrp.add(sp);
      }
      grp.add(mistGrp);

      let silMesh = null, silMat = null;
      if (SESS.proxyMode === 'silhouette') {
        silMat = makeSilMat();
        ownMats.push(silMat);
        silMesh = new THREE.Mesh(new THREE.BufferGeometry(), silMat);
        silMesh.position.set(I.cx, 0, I.cz);
        silMesh.frustumCulled = false;
        grp.add(silMesh);
      }
      proxyLayer.add(grp);
      const initEdge = Math.hypot(state.x - I.cx, state.z - I.cz) - I.R;
      const initBlend = initEdge < (SESS.fadeInner || 200) ? 1 : 0;
      const entry = { key: I.key, gen, grp, mistGrp, silMesh, silMat, mat: cm, ownMats, triCount: 0, ready: false, curBlend: initBlend };
      proxyEntries.set(I.key, entry);
      if (SESS.proxyMode === 'silhouette') requestWorkerProxy(I, entry);
    }
  }

  // ---- Hot Island LRU Cache (up to 2 nearby full-glass slots during smooth crossfade, LRU size 3) ----
  const hotCache = new Map();
  let slotGenSeq = 0;
  let isl = [];
  let activeIsland = null;
  let forcedFocusKey = null;

  function evictSlot(key) {
    const slot = hotCache.get(key);
    if (!slot) return;
    hotLayer.remove(slot.root);
    disposeGroup(slot.root, slot.ownMats);
    hotCache.delete(key);
    SESS.stats.cachedSlots = hotCache.size;
  }

  function trimCache(keepKeys) {
    const maxSlots = 3;
    if (hotCache.size <= maxSlots) return;
    const ordered = [...hotCache.entries()].sort((a, b) => a[1].lastUsed - b[1].lastUsed);
    for (const [k] of ordered) {
      if (hotCache.size <= maxSlots) break;
      if (keepKeys && keepKeys.has(k)) continue;
      evictSlot(k);
    }
    SESS.stats.cachedSlots = hotCache.size;
  }

  function createHotSlot(I, previewOnly) {
    const gen = ++slotGenSeq;
    const t0 = performance.now();
    const root = new THREE.Group();
    root.name = 'island-' + I.s.n;
    const ownMats = [];
    const slot = { key: I.key, I, gen, root, ownMats, falls: [], ribbons: [], flows: [], terrain: null, ftGrp: null, roofMesh: null, box: null, fog: null, highRes: false, triCount: 0, buildMs: 0, lastUsed: performance.now() };

    // Fast synchronous preview geometry (56-64 seg = ~1.5ms) so island is immediately available if entered rapidly
    const initSeg = previewOnly ? 56 : (worker ? 64 : Math.min(168, Math.round(I.maxSpan * 2 / 14)));
    const d = TERRA.buildGeometryData(I, initSeg);
    const geo = buildThreeGeoFromBuffers(d);
    const mesh = new THREE.Mesh(geo, [islM, islW]);
    mesh.position.set(I.cx, 0, I.cz);
    slot.terrain = mesh;
    slot.triCount = d.triCount;
    slot.buildMs = Math.round((performance.now() - t0) * 10) / 10;
    root.add(mesh);

    slot.box = makeBox(I, ownMats);
    root.add(slot.box.grp);
    slot.fog = makeActiveFog(I, ownMats);
    root.add(slot.fog.g);
    const ft = makeFeatures(I, slot);
    if (ft.children.length) { slot.ftGrp = ft; root.add(ft); }
    if (glassy(I)) applyGlass(slot);

    hotLayer.add(root);
    hotCache.set(I.key, slot);
    SESS.stats.cachedSlots = hotCache.size;

    if (!previewOnly) {
      const targetSeg = Math.min(184, Math.max(96, Math.round(I.maxSpan * 2 / 12)));
      if (worker) requestWorkerHighRes(I, slot, targetSeg);
      else slot.highRes = true;
    }
    return slot;
  }

  function ensureActive(I) {
    if (!I) return null;
    let slot = hotCache.get(I.key);
    if (!slot) slot = createHotSlot(I, false);
    slot.lastUsed = performance.now();
    activeIsland = I;
    SESS.active = I;
    SESS.stats.activeN = I.s.n;
    SESS.stats.activeTris = slot.triCount;
    SESS.stats.lastBuildMs = slot.buildMs;
    I.box = slot.box;

    const inGod = !!(window.ISLAND_LAB && ISLAND_LAB.godMode);
    const inChart = inGod && ISLAND_LAB.viewMode === 'overview';
    if (inGod) {
      hotCache.forEach((sl, k) => { sl.root.visible = !inChart && (k === I.key); });
      proxyEntries.forEach((p, k) => {
        if (inChart) { p.grp.visible = false; return; }
        // In God-View Island Focus, show crisp full focused island & keep distant horizon silhouettes gently visible
        p.grp.visible = (k !== I.key) && SESS.proxyMode === 'silhouette';
        if (p.silMesh) { p.silMesh.visible = p.ready; p.silMat.userData.uCut.value = 0; }
        p.mistGrp.visible = false;
      });
    }
    return slot;
  }

  // ---- Build & plan entire archipelago metadata (<2ms, zero heavy meshes!) ----
  function syncMergedSessions() {
    const byN = new Map();
    SESS.baseData.forEach((s) => byN.set(String(s.n), Object.assign({}, s, { items: s.items.map(it => Object.assign({}, it)) })));
    // Preserve live updates & new sessions arriving from 15-live-sessions.js (MANGO database)
    SESS.data.forEach((s) => {
      const k = String(s.n);
      if (!byN.has(k)) {
        byN.set(k, s);
      } else {
        const base = byN.get(k);
        // If live sync updated items, metadata, or covers, keep the live version
        if (s.items && (s.items.length !== base.items.length || s.items.some(it => it.cover) || s.theme !== base.theme || s.date !== base.date || s.loc !== base.loc)) {
          byN.set(k, Object.assign({}, base, s, { items: s.items.map(it => Object.assign({}, it)) }));
        }
      }
    });
    // Overlay custom sessions created in the Island Forming Lab (merged seamlessly once MANGO catches up)
    (SESS.customSessions || []).forEach((s) => {
      const k = String(s.n);
      if (!byN.has(k)) {
        byN.set(k, Object.assign({}, s, { custom: true, items: (s.items || []).map(it => Object.assign({}, it)) }));
      }
    });
    SESS.data = [...byN.values()].sort((a, b) => a.n - b.n);
  }

  function build(keepBoatPos) {
    syncMergedSessions();
    // Dispose cached hot islands
    [...hotCache.keys()].forEach(evictSlot);
    pendingJobs.clear();
    isl = [];
    activeIsland = null;

    const R1 = SESS.r0 + SESS.rPer * (SESS.data[0] ? SESS.data[0].items.length : 6);
    let th = 0, main = 0;
    const all = [];
    SESS.data.forEach((s, i) => {
      const tiny = s.n % 1 !== 0;
      const seed = (i * 1.37) % 6.28;
      const oral = tiny && s.items.length === 0;
      const baseR = oral ? SESS.oralR : tiny ? SESS.tinyR : SESS.r0 + SESS.rPer * s.items.length;
      const baseEnc = s.enc || SESS.drafts[s.n] || (tiny ? 'pool' : SESS.encounters[main++ % SESS.encounters.length]);
      const spec = (SESS.specs && SESS.specs[String(s.n)]) || {};
      all.push({
        key: String(s.n),
        cx: 0, cz: 0,
        R: baseR, baseR,
        s, seed, baseSeed: seed, tiny, oral,
        enc: baseEnc, baseEnc,
        spec,
      });
    });

    const foot = (J) => J.R * (1 + SESS.coast + .05) + SESS.skirt;
    const apart = (A, B, sea) => Math.max(A.R * 1.1 + B.R * 1.1 + sea, foot(A) + foot(B) + SESS.footGap);

    all.filter(I => !I.tiny).forEach((I, k0) => {
      if (k0) {
        for (let k = 0; k < 4000; k++) {
          th += .03;
          const g = R1 + I.R + SESS.gap, rr = g * .55 * th / Math.PI + g * .6;
          I.cx = rr * Math.sin(th); I.cz = -rr * Math.cos(th);
          if (isl.every(J => Math.hypot(J.cx - I.cx, J.cz - I.cz) > apart(I, J, SESS.gap))) break;
        }
      }
      isl.push(I);
    });
    if (SESS.kin && typeof KIN !== 'undefined') KIN.layout(isl, apart, SESS.gap, SESS.data);   // islands by kinship, not by date (28)
    all.filter(I => I.tiny).forEach((I) => {
      if (I.oral) {   // far out to the north (Yanartas lies to the south), clear of every island
        const mx = isl.reduce((t, J) => t + J.cx, 0) / Math.max(1, isl.length), top = Math.min(...isl.map(J => J.cz - J.R * 1.4));
        I.cx = mx; I.cz = top - SESS.oralFar - I.R;
        for (let k = 0; k < 40 && !isl.every(J => Math.hypot(J.cx - I.cx, J.cz - I.cz) > apart(I, J, SESS.gap)); k++) I.cz -= 200;
        isl.push(I); return;
      }
      const P = isl.find(J => !J.tiny && J.s.n === Math.floor(I.s.n)) || isl[0], d = apart(I, P, SESS.tinyGap);
      for (let k = 0; k < 16; k++) {
        const a = (k % 2 ? 1 : -1) * Math.ceil(k / 2) * Math.PI / 8;
        I.cx = P.cx + Math.cos(a) * d; I.cz = P.cz + Math.sin(a) * d;
        if (isl.every(J => J === P || Math.hypot(J.cx - I.cx, J.cz - I.cz) > apart(I, J, SESS.tinyGap))) break;
      }
      isl.push(I);
    });

    isl = all;
    SESS.placed = isl;
    const dz = (ISL.z - ISL.R - SESS.toYan * MAXV) - Math.max(...isl.map(J => J.cz + J.R * 1.1));
    isl.forEach((J) => {
      J.spiralCx = J.cx + ISL.x;
      J.spiralCz = J.cz + dz;
      const sp = J.spec || {};
      J.cx = typeof sp.cx === 'number' && Number.isFinite(sp.cx) ? sp.cx : J.spiralCx;
      J.cz = typeof sp.cz === 'number' && Number.isFinite(sp.cz) ? sp.cz : J.spiralCz;
      TERRA.plan(J, SESS, sp);
    });

    rebuildProxies();

    // Immediately activate the closest (or God-View focused) island
    const target = forcedFocusKey ? isl.find(I => I.key === forcedFocusKey) : pickClosest(state.x, state.z);
    if (target) ensureActive(target);
    if (window.ISLAND_LAB && typeof ISLAND_LAB.onRebuild === 'function') ISLAND_LAB.onRebuild();
    /* The saved island settings (18) arrive after the first build and move every island. While the boat still
       sits where we first put it, put it at the first island's mouth again, or it is left inside another island. */
    const unmoved = placedAt && Math.hypot(state.x - placedAt.x, state.z - placedAt.z) < 30;
    if ((!hasPlacedInitialBoat || unmoved) && isl[0]) {
      hasPlacedInitialBoat = true;
      const I = isl[0];
      state.x = I.mouthX; state.z = I.mouthZ; state.h = state.camH = I.mouthHeading;
      placedAt = { x: state.x, z: state.z };
    }
  }

  let hasPlacedInitialBoat = false, placedAt = null;

  // Rebuild ONLY one single island (for instant 60fps sculpting in the Island Forming Lab!)
  function rebuildSingleIsland(sessionN, previewOnly) {
    const key = String(sessionN);
    const I = isl.find(x => x.key === key);
    if (!I) return null;
    const sp = (SESS.specs && SESS.specs[key]) || {};
    I.spec = sp;
    I.cx = typeof sp.cx === 'number' && Number.isFinite(sp.cx) ? sp.cx : I.spiralCx;
    I.cz = typeof sp.cz === 'number' && Number.isFinite(sp.cz) ? sp.cz : I.spiralCz;
    TERRA.plan(I, SESS, sp);

    const prevOpen = I.box ? I.box.open : 0;
    evictSlot(key);
    const slot = createHotSlot(I, !!previewOnly);
    if (slot && slot.box) slot.box.open = prevOpen;
    if (activeIsland && activeIsland.key === key) ensureActive(I);
    else if (forcedFocusKey === key) ensureActive(I);

    // Update silhouette proxy asynchronously in Worker when finishing an edit
    if (!previewOnly && proxyEntries.has(key) && SESS.proxyMode === 'silhouette') {
      const p = proxyEntries.get(key);
      if (p.silMesh) {
        p.gen = ++proxyGenSeq;
        p.silMesh.position.set(I.cx, 0, I.cz);
        requestWorkerProxy(I, p);
      }
    }
    return I;
  }

  function pickClosest(x, z) {
    if (!isl.length) return null;
    let best = isl[0], bestD = Infinity;
    for (let k = 0; k < isl.length; k++) {
      const I = isl[k], d = Math.hypot(x - I.cx, z - I.cz) - I.R;
      if (d < bestD) { bestD = d; best = I; }
    }
    return best;
  }

  function pickActiveWithHysteresis(x, z) {
    if (forcedFocusKey) {
      const forced = isl.find(I => I.key === forcedFocusKey);
      if (forced) return forced;
    }
    if (!isl.length) return null;
    let best = isl[0], bestD = Infinity;
    for (let k = 0; k < isl.length; k++) {
      const I = isl[k], d = Math.hypot(x - I.cx, z - I.cz) - I.R;
      if (d < bestD) { bestD = d; best = I; }
    }
    if (activeIsland) {
      const curD = Math.hypot(x - activeIsland.cx, z - activeIsland.cz) - activeIsland.R;
      // Hysteresis: only swap if another island is clearly closer (prevents boundary flicker)
      if (best !== activeIsland && bestD > curD - 110) return activeIsland;
    }
    return best;
  }

  // ---- Per-frame animation helpers (ONLY tick the active hot island!) ----
  function stepSlotAnimations(slot, dt, t) {
    if (!slot) return;
    // Falling water: the streaks, droplets and rings move in their shaders
    FALLU.uT.value = t;
    // Arcing water ribbon
    for (const im of slot.ribbons) {
      const { Q, at } = im.userData;
      for (let k = 0; k < Q.length; k++) {
        const q = Q[k];
        q.t += q.v * dt; if (q.t > 1) q.t -= 1;
        at(q.t, _rv);
        _ce.set(t * 2 + q.ph, t * 1.3 + q.ph, 0); _cq.setFromEuler(_ce);
        const sh = q.s * (.6 + .4 * Math.sin(t * 9 + q.ph * 3));
        _cs.set(sh, sh * 1.6, sh); _cp.set(_rv.x + q.x, _rv.y + q.y, _rv.z);
        _cm.compose(_cp, _cq, _cs); im.setMatrixAt(k, _cm);
      }
      im.instanceMatrix.needsUpdate = true;
    }
    // Upstream / rapids / whirlpool water flow streaks
    for (const im of slot.flows) {
      const { I, pts } = im.userData;
      const type = I.upstream.type || 'current';
      const spdMul = Math.max(.2, (I.upstream.strength || 12) / 14);
      const uMin = I.pu, uMax = I.R * 1.18;
      for (let k = 0; k < pts.length; k++) {
        const q = pts[k];
        if (type === 'whirlpool') {
          q.ang += q.spd * spdMul * dt * 2.2;
          const x = I.px + Math.cos(q.ang) * q.rad, u = I.pu + Math.sin(q.ang) * q.rad;
          _ce.set(0, -q.ang, 0); _cq.setFromEuler(_ce);
          _cs.set(q.s, 1, q.s * 1.3); _cp.set(x, .55, u);
          _cm.compose(_cp, _cq, _cs); im.setMatrixAt(k, _cm);
        } else {
          const dir = type === 'tidal-in' ? -1 : 1;
          q.t = (q.t + dir * q.spd * spdMul * dt + 1) % 1;
          const u = uMin + (uMax - uMin) * q.t;
          const x = TERRA.riv(I, u) + q.lat + (type === 'rapids' ? Math.sin(t * 4 + k) * 3 : 0);
          const dx = TERRA.riv(I, u + 8) - TERRA.riv(I, u - 8);
          const ang = Math.atan2(dx, 16);
          _ce.set(0, ang, 0); _cq.setFromEuler(_ce);
          _cs.set(q.s, 1, q.s * (type === 'rapids' ? 1.6 : 1.1)); _cp.set(x, .55, u);
          _cm.compose(_cp, _cq, _cs); im.setMatrixAt(k, _cm);
        }
      }
      im.instanceMatrix.needsUpdate = true;
    }
  }

  // ---- Collision, Ground, Ceiling & Per-Frame Hook ----
  let near = null, lastT = 0;

  // Fast scoped ground check (tests active island first; falls back only if boat is inside another foot)
  window.sessGround = function (x, z) {
    if (activeIsland) {
      const dx = x - activeIsland.cx, dz = z - activeIsland.cz;
      if (dx * dx + dz * dz < activeIsland.maxSpan * activeIsland.maxSpan) {
        return Math.max(-60, TERRA.hAt(activeIsland, dx, dz));
      }
    }
    for (let k = 0; k < isl.length; k++) {
      const I = isl[k];
      if (I === activeIsland) continue;
      const dx = x - I.cx, dz = z - I.cz;
      if (dx * dx + dz * dz < I.maxSpan * I.maxSpan) return Math.max(-60, TERRA.hAt(I, dx, dz));
    }
    return -60;
  };

  const sessCeil = (x, z) => {
    if (activeIsland && activeIsland.roof) {
      const cy = TERRA.ceilAt(activeIsland, x - activeIsland.cx, z - activeIsland.cz);
      if (cy < Infinity) return cy;
    }
    return Infinity;
  };

  window.sessCam = function (tx, ty, tz, p) {
    if (window.ISLAND_LAB && ISLAND_LAB.godMode) return;
    const g = SESS.camGap, N = 32;
    for (let k = 1; k <= N; k++) {
      const t = k / N, x = tx + (p.x - tx) * t, y = ty + (p.y - ty) * t, z = tz + (p.z - tz) * t;
      if (sessGround(x, z) + g > y || sessCeil(x, z) - g < y) {
        const b = (k - 1) / N;
        p.set(tx + (p.x - tx) * b, ty + (p.y - ty) * b, tz + (p.z - tz) * b);
        break;
      }
    }
    const cy = sessCeil(p.x, p.z) - g; if (p.y > cy) p.y = cy;
    const gy = sessGround(p.x, p.z) + g; if (p.y < gy) p.y = gy;
  };

  window.sessHit = function (s, px, pz, h0) {
    if (islW.envMap !== islM.envMap || lastThemeLight !== LIGHT) {
      lastThemeLight = LIGHT;
      islW.envMap = islM.envMap; islW.attenuationColor.copy(islM.attenuationColor); islW.needsUpdate = true;
      roofMat.envMap = islM.envMap; roofMat.attenuationColor.copy(islM.attenuationColor); roofMat.needsUpdate = true;
      proxyEntries.forEach((p) => { if (p.silMat) syncSilMatTheme(p.silMat); });
    }
    proxyEntries.forEach((p, k) => { if (p.silMat) { const J = isl.find(X => X.key === k), gl = J && glassy(J), own = gl && SESS.unvisitedLook !== 'glass'; if (p.silMesh) p.silMesh.material = own ? proxyLookMat(SESS.unvisitedLook) : p.silMat; if (gl && !own) glassSilMat(p.silMat); else matchSilMat(p.silMat); } });
    const dt = Math.min(.1, Math.max(0, s.t - lastT)); lastT = s.t;
    { const bg = S.background && S.background.isColor ? S.background : null; auraT.value = performance.now() / 1000; if (bg) auraBg.value.copy(bg); if (bg) inkU.value.setHex(bg.r * .3 + bg.g * .55 + bg.b * .15 > 0.5 ? 0x1c2a33 : 0xe3edf3); }
    hotCache.forEach((sl) => { if (sl.glass) stepGlass(sl, dt, Math.hypot(s.x - sl.I.cx, s.z - sl.I.cz) < sl.I.R * SESS.stoneR); });
    const inGod = !!(window.ISLAND_LAB && ISLAND_LAB.godMode);
    const inChart = inGod && ISLAND_LAB.viewMode === 'overview';

    // 1. Pick primary active island (focused island in God-View, else closest island with hysteresis)
    const wanted = pickActiveWithHysteresis(s.x, s.z);
    if (wanted && wanted !== activeIsland) ensureActive(wanted);
    const activeSlot = activeIsland ? hotCache.get(activeIsland.key) : null;

    // 2. Check if boat is within the active island's waters
    near = null;
    if (activeIsland) {
      const dx = s.x - activeIsland.cx, dz = s.z - activeIsland.cz;
      if (dx * dx + dz * dz < (activeIsland.R * 1.35) ** 2) near = activeIsland;
    }
    SESS.at = near;
    if (near && !visited.has(near.s.n)) { visited.add(near.s.n); saveVisited(); }

    // 3. Seamless distance-driven LOD crossfade:
    //    - All distant islands display their lightweight non-transmissive LOD1 silhouette on the horizon (behind cloud if unvisited)
    //    - Approaching inside prewarmEdge pre-builds full glass in the Web Worker
    //    - Between fadeOuter (560) and fadeInner (200), LOD1 silhouette Bayer-dissolves cleanly into the full refractive glass island underneath (invisible to player!)
    const keepKeys = new Set();
    if (activeIsland) keepKeys.add(activeIsland.key);
    let hotVisibleCount = 0;

    if (inGod) {
      hotCache.forEach((sl, k) => {
        sl.root.visible = !inChart && activeIsland && (k === activeIsland.key);
        if (sl.root.visible) {
          hotVisibleCount++;
          if (sl.ftGrp) sl.ftGrp.visible = true;
          if (sl.roofMesh) sl.roofMesh.visible = !SESS.xrayRoof;
        }
      });
      proxyEntries.forEach((p, k) => {
        if (inChart || SESS.proxyMode !== 'silhouette') { p.grp.visible = false; return; }
        const isFoc = activeIsland && k === activeIsland.key;
        p.grp.visible = !isFoc;
        if (p.silMesh) { p.silMesh.visible = !isFoc && p.ready; p.silMat.userData.uCut.value = 0; }
        p.mistGrp.visible = false;
      });
    } else {
      const fadeOut = SESS.fadeOuter || 560, fadeIn = SESS.fadeInner || 200, preEdge = SESS.prewarmEdge || 760;
      const useSil = SESS.proxyMode === 'silhouette';
      const maxHot = SESS.proxyMode === 'none' ? 1 : 2;
      // Rank islands by distance from shore so at most 2 nearby islands are in hot full-glass crossfade
      let hotAssigned = 0;
      const distList = isl.map((I) => ({ I, dist: Math.hypot(s.x - I.cx, s.z - I.cz), edge: Math.hypot(s.x - I.cx, s.z - I.cz) - I.R }))
        .sort((a, b) => a.edge - b.edge);

      for (let i = 0; i < distList.length; i++) {
        const { I, dist, edge } = distList[i];
        const isPrimary = (I === activeIsland);
        const p = proxyEntries.get(I.key);
        const hid = isHidden(I, dist);
        let slot = hotCache.get(I.key);

        // Pre-warm full high-res mesh in Web Worker before reaching fadeOuter
        if (i < 2 && edge < preEdge && !slot) {
          slot = createHotSlot(I, false);
          slot.root.visible = false;
        }

        // Compute seamless target blend (0 = pure horizon silhouette, 1 = pure full refractive glass)
        let targetBlend = 0;
        if (isPrimary && (!useSil || edge < fadeOut)) {
          targetBlend = useSil ? (1 - TERRA.ss(fadeIn, fadeOut, edge)) : 1;
          if (!useSil) targetBlend = 1;
        } else if (useSil && hotAssigned < maxHot && edge < fadeOut) {
          targetBlend = 1 - TERRA.ss(fadeIn, fadeOut, edge);
        }

        // Hold back fade-in until the hot slot exists (so silhouette stays solid with zero gap)
        if (targetBlend > 0.005 && !slot) {
          slot = createHotSlot(I, false);
        }
        if (slot && targetBlend > 0.005) {
          keepKeys.add(I.key);
          slot.lastUsed = performance.now();
          hotAssigned++;
        }

        // Smooth temporal ease prevents any single-frame jump on rapid turns or teleports
        const prevB = p ? p.curBlend : (slot ? 1 : 0);
        const curB = useSil
          ? (Math.abs(targetBlend - prevB) < 0.004 ? targetBlend : prevB + (targetBlend - prevB) * Math.min(1, dt * 4.5))
          : targetBlend;
        if (p) p.curBlend = curB;

        const showHot = !!slot && curB > 0.005;
        const showSil = useSil && p && p.silMesh && p.ready && curB < 0.5;   /* the stand-in is gone by the time the full island is half in, so the two are never drawn fully together */

        if (slot) {
          slot.root.visible = showHot;
          if (showHot) {
            hotVisibleCount++;
            if (slot.roofMesh) slot.roofMesh.visible = !SESS.xrayRoof;
            if (slot.ftGrp) slot.ftGrp.visible = curB > 0.12;
            // Full active fog clouds on the hot island
            const f = slot.fog, want = hid ? 1 : 0;
            if (f.a !== want) {
              f.a += (want - f.a) * Math.min(1, dt * 1.5);
              if (Math.abs(f.a - want) < .01) f.a = want;
            }
            f.g.visible = f.a > 0 && curB > 0.35;
            slot.box.grp.visible = f.a < .6 && curB > 0.18;
            if (f.g.visible) {
              const dens = I.cloudDensity != null ? I.cloudDensity : SESS.cloud;
              f.mat.opacity = dens * f.a * TERRA.ss(.35, .85, curB);
              f.g.children.forEach((sp) => { sp.position.y = sp.userData.baseY + Math.sin(s.t * .2 + sp.userData.ph) * 2.4; });
            }
            // Animate active waterfalls / ribbons / upstream flow only while hot & visible
            stepSlotAnimations(slot, dt, s.t);
          }
        }

        if (p) {
          const showProxyMist = SESS.proxyMode !== 'none' && (hid || SESS.proxyMode === 'mist') && curB < 0.85;
          p.grp.visible = !!(showSil || showProxyMist);
          if (p.silMesh) {
            p.silMesh.visible = !!showSil;
            if (showSil && p.silMat) p.silMat.userData.uCut.value = Math.min(1, curB * 2);
          }
          p.mistGrp.visible = showProxyMist;
          if (showProxyMist) {
            const dens = I.cloudDensity != null ? I.cloudDensity : SESS.cloud;
            const mistFade = 1 - TERRA.ss(.35, .85, curB);
            p.mat.opacity = (hid ? dens : dens * .35) * mistFade;
          }
        }
      }
      trimCache(keepKeys);
    }

    if (inGod && activeSlot && activeSlot.root.visible) {
      const f = activeSlot.fog;
      const boatDist = Math.hypot(s.x - activeIsland.cx, s.z - activeIsland.cz);
      const want = isHidden(activeIsland, boatDist) ? 1 : 0;
      f.a = want; f.g.visible = want > 0;
      activeSlot.box.grp.visible = want < .6;
      if (f.g.visible) f.mat.opacity = (activeIsland.cloudDensity != null ? activeIsland.cloudDensity : SESS.cloud);
      stepSlotAnimations(activeSlot, dt, s.t);
    }
    SESS.stats.hotCount = hotVisibleCount;

    let bd = 1e9;
    if (activeSlot && activeIsland) {
      const b = activeSlot.box;
      const d = Math.hypot(s.x - b.grp.position.x, s.z - b.grp.position.z);
      if (activeIsland === near) bd = d;
      const openDist = activeIsland.cfg.openAt || SESS.openAt;
      const want = (!inGod && d < openDist) ? 1 : 0;
      if (b.open !== 0 || want) {
        b.open += (want - b.open) * Math.min(1, dt * 1.6);
        if (Math.abs(b.open - want) < .002) b.open = want;
        b.hinge.rotation.x = -1.9 * b.open;
        const n = b.items.children.length, ring = Math.max(10, n * 3.2), e = TERRA.ss(.15, 1, b.open);
        b.items.children.forEach((m, j) => {
          m.visible = b.open > .05;
          if (focus && focus.m === m) return;
          const a = j / Math.max(1, n) * Math.PI * 2 + s.t * .12;
          m.position.set(Math.cos(a) * ring * e, b.H * .5 + (14 + Math.sin(s.t * .9 + j) * 1.2) * e, Math.sin(a) * ring * e);
          m.rotation.y = s.t * .5 + j;
          m.scale.setScalar(.2 + .8 * e);
        });
      }
    }
    focusStep(dt);

    if (near && activeSlot) {
      lamp.color.set(near.cfg.glow || SESS.glow);
      lamp.position.copy(activeSlot.box.grp.position);
      lamp.position.y += activeSlot.box.H * 4;
      lamp.intensity = 1.2 + .6 * activeSlot.box.open;
    } else {
      lamp.intensity = 0;
    }

    const openDistNear = near ? (near.cfg.openAt || SESS.openAt) : SESS.openAt;
    hud(!inGod && !!near && bd < openDistNear * 1.2);
    if (!near || inGod) return;

    // 5. Upstream physical current (only while sailing inside an upstream island's navigable passage)
    if (near.upstream && near.upstream.on && near.upstream.strength) {
      const [fx, fz] = TERRA.flowAt(near, s.x - near.cx, s.z - near.cz, s.t);
      if (fx || fz) {
        const nx = s.x + fx * dt, nz = s.z + fz * dt;
        const sol = (x, z) => TERRA.hAt(near, x - near.cx, z - near.cz) > -SESS.draft;
        const hfx = -Math.cos(s.h), hfz = Math.sin(s.h);
        let safe = true;
        for (const [a, b] of HITP) if (sol(nx + hfx * a - hfz * b, nz + hfz * a + hfx * b)) { safe = false; break; }
        if (safe) { s.x = nx; s.z = nz; }
      }
    }

    // 6. Solid rock collision (HITP boat + oars footprint stopped before rock)
    const I = near;
    const sol = (x, z) => TERRA.hAt(I, x - I.cx, z - I.cz) > -SESS.draft;
    const hit = (x, z, h) => {
      const fx = -Math.cos(h), fz = Math.sin(h);
      for (const [a, b] of HITP) if (sol(x + fx * a - fz * b, z + fz * a + fx * b)) return true;
      return false;
    };
    if (window.boatSlide) boatSlide(s, px, pz, h0, hit);   // slide along rock, never stick (19-boat-slide.js)
    else if (hit(s.x, s.z, s.h)) {
      if (!hit(px, pz, h0)) { s.x = px; s.z = pz; s.h = h0; s.v = 0; s.vb = 0; s.yv = 0; }
      else if (s.v + s.vb > 0) { s.x = px; s.z = pz; s.v = 0; s.vb = 0; }
    }
  };

  // ---- Quiet HUD tag + screen-reader item list + item focus ----
  const tag = document.createElement('div'); tag.className = 'hud'; tag.setAttribute('aria-live', 'polite');
  tag.style.cssText = 'top:calc(60px + env(safe-area-inset-top,0px));text-align:center;color:var(--mute);font-family:var(--font)';
  document.body.appendChild(tag);
  let lastHud = null;
  function hud(open) {
    const key = near && !(window.ISLAND_LAB && ISLAND_LAB.godMode) ? near.s.n + '/' + open : '';
    if (key === lastHud) return;
    lastHud = key;
    tag.innerHTML = '';
    if (!key) return;
    const s = near.s;
    const l1 = document.createElement('div');
    l1.textContent = 'island of ' + (s.date || 'session ' + s.n) + (s.theme ? ' · ' + s.theme : '') + (s.loc ? ' · ' + s.loc : '') + ' · ' + s.items.length + (s.items.length === 1 ? ' item' : ' items');
    tag.appendChild(l1);
    if (open) {
      if (s.items.length) l1.textContent += ' · click an item, or enter, then arrows';
      const ul = document.createElement('ul'); ul.setAttribute('aria-label', 'in the box');
      ul.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);clip-path:inset(50%);white-space:nowrap;margin:0;padding:0;list-style:none';
      if (!s.items.length) {
        const li = document.createElement('li');
        li.textContent = s.theme === 'Ephemera' ? 'everything offered at this session was spoken aloud; nothing was brought to keep' : 'the box is empty';
        ul.appendChild(li);
      }
      ul.style.pointerEvents = 'auto';
      const I = near;
      s.items.forEach((it, j) => {
        const li = document.createElement('li'), bt = document.createElement('button'); bt.type = 'button';
        bt.style.cssText = 'font:inherit;color:inherit;background:none;border:0;padding:2px 6px;cursor:pointer;text-align:center';
        bt.textContent = it.title + (it.author ? ' · ' + it.author : '') + ' · ' + String(it.media || '').toLowerCase();
        bt.addEventListener('click', () => focusOn(I, j));
        li.appendChild(bt); ul.appendChild(li);
      });
      tag.appendChild(ul);
      if (typeof LEDGER !== 'undefined') LEDGER.met(s);
    }
  }

  let focus = null;
  const card = document.createElement('div'); card.hidden = true; card.setAttribute('role', 'dialog'); card.setAttribute('aria-label', 'item');
  card.style.cssText = 'position:fixed;z-index:6;left:max(16px,env(safe-area-inset-left,0px));bottom:calc(16px + env(safe-area-inset-bottom,0px));width:min(360px,calc(100% - 32px));padding:14px 16px;background:var(--panel);color:var(--ink);border:1px solid var(--line);font-family:var(--font);font-size:13px;line-height:1.5';
  document.body.appendChild(card);

  function coverTex(it, w, h) {
    const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * h / w);
    const x = c.getContext('2d'); x.fillStyle = '#f2efe8'; x.fillRect(0, 0, c.width, c.height);
    x.fillStyle = '#111'; const pad = 44; let y = pad + 40;
    const wrap = (txt, size, wt) => {
      x.font = wt + ' ' + size + 'px "DM Sans",Helvetica,Arial,sans-serif'; let line = '';
      for (const wd of String(txt).split(/\s+/)) {
        const tr = line ? line + ' ' + wd : wd;
        if (x.measureText(tr).width > c.width - pad * 2 && line) { x.fillText(line, pad, y); y += size * 1.15; line = wd; }
        else line = tr;
      }
      if (line) { x.fillText(line, pad, y); y += size * 1.15; }
    };
    wrap(it.title, Math.max(26, Math.min(46, 900 / Math.sqrt(String(it.title).length + 20))), '500');
    y += 16;
    if (it.author) wrap(it.author, 24, '400');
    const tx = new THREE.CanvasTexture(c); tx.encoding = THREE.sRGBEncoding;
    if (it.cover) {
      const im = new Image(); im.crossOrigin = 'anonymous';
      im.onload = () => {
        if (!im.naturalWidth) return;
        const k = Math.max(c.width / im.naturalWidth, c.height / im.naturalHeight), w2 = im.naturalWidth * k, h2 = im.naturalHeight * k;
        x.drawImage(im, (c.width - w2) / 2, (c.height - h2) / 2, w2, h2);
        tx.needsUpdate = true;
      };
      im.src = it.cover;
    }
    return tx;
  }

  function focusOn(I, j) {
    if (!I || !I.box) return;
    const b = I.box, m = b.items.children[j]; if (!m || b.open < .5) return;
    if (focus && focus.m !== m) unfocus();
    const it = m.userData.it, g = m.geometry.parameters || {};
    if (!m.userData.cov && m.geometry.type === 'BoxGeometry') {
      const cm = itemMat.clone(); cm.map = coverTex(it, g.width, g.height);
      m.userData.mat1 = [itemMat, itemMat, itemMat, itemMat, cm, itemMat]; m.userData.cov = cm;
    }
    focus = { I, m, home: m.position.clone(), s0: m.scale.x };
    if (!seen.has(m.userData.key)) { seen.add(m.userData.key); try { localStorage.setItem('navis-looked', JSON.stringify([...seen])); } catch (_) {} }
    m.material = m.userData.mat1 || m.userData.mat0;
    const row = (k, v) => v ? '<div style="color:var(--mute)">' + k + ' <span style="color:var(--ink)"></span></div>' : '';
    card.innerHTML = '<div style="font-size:16px;font-weight:500;margin-bottom:4px"></div><div data-a></div>' + row('media', 'x') + row('in the library', 'x') + (it.re ? row('responding to', 'x') : '') + '<div style="display:flex;justify-content:flex-end;margin-top:10px"><button type=button data-back class=tg>back</button></div>';
    card.firstChild.textContent = it.title; card.querySelector('[data-a]').textContent = it.author || '';
    const sp = card.querySelectorAll('div>span');
    [String(it.media || '').toLowerCase(), String(it.status || '').toLowerCase(), it.re].forEach((v, k) => { if (sp[k]) sp[k].textContent = v || ''; });
    card.querySelector('[data-back]').onclick = unfocus;
    if (typeof LEDGER !== 'undefined') LEDGER.card(card, I.s, j, it);
    card.hidden = false; tag.style.visibility = 'hidden';
    card.querySelector('[data-back]').focus({ preventScroll: true });
  }

  function unfocus() {
    if (!focus) return;
    const { I, m } = focus;
    focus = null; card.hidden = true; tag.style.visibility = '';
    markSeen(m, I && I.box ? I.box.gMat : glowMat);
  }

  const _t = new THREE.Vector3(), _q = new THREE.Quaternion(), _d = new THREE.Vector3();
  function focusStep(dt) {
    if (!focus) return;
    const { I, m } = focus, b = I.box;
    if (!b || b.open < .5 || near !== I || (window.ISLAND_LAB && ISLAND_LAB.godMode)) { unfocus(); return; }
    const D = 40; cam.getWorldDirection(_d); _t.copy(cam.position).addScaledVector(_d, D);
    const right = new THREE.Vector3().crossVectors(_d, cam.up).normalize(); _t.addScaledVector(right, D * .12);
    /* in the pool view (16-pool-camera.js) it comes to the boat's side instead, so boat, box and item are all in view */
    let Dd = D, fr = .5;
    if (typeof POOL !== 'undefined' && POOL.k > 0 && typeof POOL.beside === 'function') {
      POOL.beside(_t);
      Dd = _t.distanceTo(cam.position);
      fr = .5 + (POOL.item.frac - .5) * POOL.k;
    }
    b.items.worldToLocal(_t); const k = Math.min(1, dt * 4); m.position.lerp(_t, k);
    b.items.getWorldQuaternion(_q).invert().multiply(cam.quaternion); m.quaternion.slerp(_q, k);
    const g = m.geometry.parameters || {}, hh = g.height || (g.radius || 1) * 2;
    const visH = 2 * Dd * Math.tan(cam.fov * Math.PI / 360), sc = fr * visH / hh;
    m.scale.setScalar(m.scale.x + (sc - m.scale.x) * k);
  }

  addEventListener('keydown', (e) => { if (e.key === 'Escape' && focus) { unfocus(); e.stopPropagation(); } });
  addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || /INPUT|TEXTAREA|SELECT/.test((e.target || {}).tagName || '')) return;
    if (window.ISLAND_LAB && ISLAND_LAB.godMode) return;
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (focus && step) {
      const n = focus.I.box.items.children.length, j = focus.I.box.items.children.indexOf(focus.m);
      focusOn(focus.I, (j + step + n) % n); e.preventDefault(); e.stopImmediatePropagation(); return;
    }
    if (!focus && e.key === 'Enter' && near && near.box && near.box.open > .5 && near.s.items.length && !/^(BUTTON|A)$/.test((e.target || {}).tagName || '')) {
      focusOn(near, 0); e.preventDefault(); e.stopImmediatePropagation();
    }
  }, true);

  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(); let pd = null;
  cv.addEventListener('pointerdown', (e) => { pd = [e.clientX, e.clientY]; });
  cv.addEventListener('pointerup', (e) => {
    if (window.ISLAND_LAB && ISLAND_LAB.godMode) return;
    if (!pd || Math.hypot(e.clientX - pd[0], e.clientY - pd[1]) > 6 || !near || !near.box || near.box.open < .5) return;
    pd = null;
    const rc = cv.getBoundingClientRect();
    ndc.set((e.clientX - rc.left) / rc.width * 2 - 1, -(e.clientY - rc.top) / rc.height * 2 + 1);
    ray.setFromCamera(ndc, cam);
    const hit = ray.intersectObjects(near.box.items.children.filter(o => o.visible), false)[0];
    if (hit) focusOn(near, near.box.items.children.indexOf(hit.object));
    else if (focus) unfocus();
  });

  // ---- Public API for 18-island-lab.js & 15-live-sessions.js ----
  SESS.rebuild = () => build(true);
  SESS.rebuildIsland = rebuildSingleIsland;
  SESS.rebuildProxies = rebuildProxies;
  SESS.getIsland = (n) => isl.find(I => I.key === String(n)) || null;
  SESS.focusActive = (n) => {
    forcedFocusKey = n == null ? null : String(n);
    const target = forcedFocusKey ? isl.find(I => I.key === forcedFocusKey) : pickClosest(state.x, state.z);
    if (target) ensureActive(target);
    return target;
  };
  SESS.setGlow = (hex) => {
    SESS.glow = hex;
    glowMat.color.set(hex); haloMat.color.set(hex); lamp.color.set(hex);
    boxMat.emissive.set(hex);
  };
  SESS.forgetVisits = () => { visited.clear(); saveVisited(); stone.clear(); saveStone(); };
  SESS.teleportTo = (n, wx, wz, heading) => {
    const I = SESS.getIsland(n);
    if (!I) return;
    ensureActive(I);
    state.x = typeof wx === 'number' ? wx : I.mouthX;
    state.z = typeof wz === 'number' ? wz : I.mouthZ;
    state.h = state.camH = typeof heading === 'number' ? heading : I.mouthHeading;
    state.v = 0; state.vb = 0; state.yv = 0;
  };
  SESS.applySpecState = (st) => {
    if (!st || typeof st !== 'object') return;
    if (st.global && typeof st.global === 'object') {
      Object.keys(st.global).forEach((k) => {
        if (k in SESS) SESS[k] = st.global[k];
      });
      if (st.global.glow) SESS.setGlow(st.global.glow);
    }
    if (st.specs && typeof st.specs === 'object') {
      SESS.specs = Object.assign({}, st.specs);
    }
    if (Array.isArray(st.customSessions)) {
      SESS.customSessions = st.customSessions.map(s => Object.assign({}, s));
    }
    if (Array.isArray(st.acknowledged)) {
      SESS.acknowledged = st.acknowledged.slice();
    }
    build(true);
  };

  // Expose internal group references safely for CubeCamera culling in src/14
  SESS._groups = { G, hotLayer, proxyLayer };


  // Hide sea-bed grid lines only while keeping the plain bed floor colour covering what lies below (PR #18)
  bed.onBeforeRender = () => { if (SESS.bedOff) { bedU.uLs._on = bedU.uLs.value; bedU.uLs.value = 0; } };
  bed.onAfterRender = () => { if (bedU.uLs._on !== undefined) { bedU.uLs.value = bedU.uLs._on; bedU.uLs._on = undefined; } };

  // Boot with committed baseline defaults (before 18-island-lab.js hydrates localStorage + Vercel Blob)
  if (typeof ISLAND_SPECS_DEFAULT !== 'undefined') {
    SESS.applySpecState(ISLAND_SPECS_DEFAULT);
  } else {
    build(false);
  }
})();
