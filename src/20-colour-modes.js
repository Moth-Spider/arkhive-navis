// 20 · light through the day (draft, Ady 13 Dec 2026)
// 1. land: the colours and surface texture of all land (Yanartas, the session islands, cave roofs): glass tint, transmission,
//    roughness, and a texture layer of speckles, grain and soft dust on tops and edges.
// 2. sky and sea: five anchor moods (sunrise, morning, afternoon, sunset, night), each with its own sky gradient, sun glow, light,
//    water, letters, sea-bed grid and clouds. The world follows the clock of the visitor's own device and blends from one mood to
//    the next through the day; no location or data leaves the device. A round dial at the bottom left turns the day by hand.
// 3. a moon in the night sky, in today's real phase (worked out from the date), and 4. a first rain look with its own panel.
// Open the panels with the "colours" button at the bottom left, or from the menu. Each panel has a box with its values: copy it into
// the chat, and Claude writes those values into this file as the new starting values (that is how a value is locked). Pasting values
// into the box and pressing "apply" loads them. Changes are also kept in this browser (navis-modes).
// Values locked from Ady's panels, 13 Dec 2026 (16:48 UTC): LAND_DEF and MODE_DEF.
const MODES = { cur: 'time', hour: 12, names: ['sunrise', 'morning', 'afternoon', 'sunset', 'night'] };
(function () {
  if (typeof islM === 'undefined' || typeof surfU === 'undefined') return;

  // ---- starting values (lock values here)
  const LAND_DEF = { tint: '#ededed', colour: '#000000', glass: 0, rough: 1, shine: 0.17, reflect: 0.9, depth: 200, facets: false,
    speck: '#000000', speckAmt: 0, speckSize: 0.3, grain: 0, dust: '#00ff00', dustTop: 0, dustEdge: 0, dustSoft: 0.25, dustScale: 0.005 };
  const MODE_DEF = {
    sunrise:   { zenith: '#2b3a5c', horizon: '#f2a477', glow: '#ffcf9e', glowAmt: 0.77, sunEl: -5, sunAz: 137, sunCol: '#ffb07a', sunInt: 3,    ambSky: '#9fb3d9', ambGround: '#4a3a52', ambInt: 0.39, water: '#001a38', letters: '#ffe2c8', waterAlpha: 0.24, bed: '#ffd8b8', bedAlpha: 0, clouds: '#ffc9b0', cloudAlpha: 0 },
    morning:   { zenith: '#5f9fd6', horizon: '#cfe6f2', glow: '#fff6d8', glowAmt: 0.4,  sunEl: 30, sunAz: 120, sunCol: '#fff2dc', sunInt: 1,    ambSky: '#cfe3ff', ambGround: '#5a6a5a', ambInt: 0.57, water: '#80bdff', letters: '#eaf8ff', waterAlpha: 0.17, bed: '#d8f0f5', bedAlpha: 0, clouds: '#ffffff', cloudAlpha: 0 },
    afternoon: { zenith: '#ffffff', horizon: '#b7dcf5', glow: '#ffc400', glowAmt: 2,    sunEl: 47, sunAz: 200, sunCol: '#ffffff', sunInt: 3,    ambSky: '#d6e8ff', ambGround: '#ffd500', ambInt: 2,    water: '#a3e3ff', letters: '#ffffff', waterAlpha: 0.32, bed: '#e6f4f8', bedAlpha: 0, clouds: '#ffffff', cloudAlpha: 0 },
    sunset:    { zenith: '#2a1e46', horizon: '#ee7a4a', glow: '#ffb35c', glowAmt: 0.9,  sunEl: 3,  sunAz: 270, sunCol: '#ff8a4a', sunInt: 0.85, ambSky: '#b48ab8', ambGround: '#3a2430', ambInt: 0.35, water: '#2a1f33', letters: '#ffd2a8', waterAlpha: 0.45, bed: '#ffb890', bedAlpha: 0, clouds: '#f0a07a', cloudAlpha: 0 },
    night:     { zenith: '#040511', horizon: '#04110c', glow: '#ffffff', glowAmt: 0,    sunEl: 48, sunAz: 37,  sunCol: '#ffffff', sunInt: 0,    ambSky: '#ffffff', ambGround: '#ffffff', ambInt: 0,    water: '#072217', letters: '#feb3ff', waterAlpha: 0.53, bed: '#ffffff', bedAlpha: 0, clouds: '#cfd8d3', cloudAlpha: 0 },
  };
  // the hour (device clock) at which each mood is at its fullest; between them the colours blend. Night holds from 21:30 to 04:30.
  const ANCHORS = [[4.5, 'night'], [6, 'sunrise'], [9, 'morning'], [14, 'afternoon'], [18, 'sunset'], [21.5, 'night'], [28.5, 'night']];
  const MOON_DEF = { on: true, phase: 'today', manual: 0.16, colour: '#ffffff', size: 1.2, el: 26, az: 160, glow: 3, halo: 2, look: 'line' };
  // clouds (Ady, 13 Dec: a panel to see how clouds could look). First suggestion: a few large, soft, slightly drawn-out high clouds,
  // pale and see-through, stippled with fine dots that echo the letters on the water. Off until ticked in the clouds tab.
  const CLOUD_DEF = { on: false, cover: 0.38, size: 1400, soft: 0.22, streak: 0.35, height: 900, speed: 6, windDir: 70, colour: '#f4f1ec', shade: '#8a93a6', shadeAmt: 0.45, opacity: 0.6, dots: 0.35, dotSize: 6, tint: 0.5, rainCover: 0.5 };
  const MOON_LOOKS = [['glow', 'glow: crisp crescent, glow off its edge'], ['mist', 'mist: soft and blurred, as through haze'], ['line', 'line: only the outline, like a drawing'], ['dots', 'stipple: dots, like the water letters']];
  const STAR_LOOKS = [['soft', 'soft points'], ['sparkle', 'sparkles with rays'], ['pin', 'sharp pinpricks'], ['haze', 'hazy glows']];
  const STARS_DEF = { on: true, count: 6000, bright: 0.66, size: 0.5, twinkle: 0.35, colour: '#e9eeff', look: 'pin' };
  const RAIN_DEF = { on: false, strength: 1, streak: '#ffffff', streakAlpha: 0.37, length: 9, speed: 165, wind: 0.25, windDir: 40, rings: 1, ring: '#ffffff', ringSize: 0.5 };   // Ady's values, 13 Dec 2026 (on stays false until rain has a source: real weather or the panel)
  const CLOUDS = false;   // Ady, 13 Dec: no clouds in the sky for now; clouds get their own pass later

  const KEY = 'navis-modes', VER = 4;
  const st = (() => { let s = {}; try { s = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (_) {} return s.v === VER ? s : {}; })();
  const LAND = Object.assign({}, LAND_DEF, st.land);
  const MODE = {}; MODES.names.forEach(n => { MODE[n] = Object.assign({}, MODE_DEF[n], st.modes && st.modes[n]); });
  const MOON = Object.assign({}, MOON_DEF, st.moon), RAIN = Object.assign({}, RAIN_DEF, st.rain), STARS = Object.assign({}, STARS_DEF, st.stars), CLOUD = Object.assign({}, CLOUD_DEF, st.clouds);
  if (st.cur && (st.cur === 'off' || st.cur === 'time' || MODES.names.includes(st.cur))) MODES.cur = st.cur;
  let landOn = st.landOn !== undefined ? !!st.landOn : true;
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ v: VER, cur: MODES.cur === 'dial' ? 'time' : MODES.cur, land: LAND, landOn, modes: MODE, moon: MOON, rain: RAIN, stars: STARS, clouds: CLOUD })); } catch (_) {} };
  MODES.LAND = LAND; MODES.MODE = MODE; MODES.MOON = MOON; MODES.RAIN = RAIN; MODES.STARS = STARS; MODES.CLOUD = CLOUD;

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
  const isLand = m => (m && m.userData && m.userData.landLike) || m === islM || (typeof islU !== 'undefined' && m === islU) || (m && m.isMeshPhysicalMaterial && m.attenuationDistance === 150);
  const scan = () => S.traverse(o => { if (!o.isMesh) return; (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { if (isLand(m)) patch(m); }); });
  patch(islM); if (typeof islU !== 'undefined') patch(islU);

  function applyLandTo(m) {
    if (m.userData.ltT > 0 && m.transmission !== +LAND.glass) m.transmission = +LAND.glass;   // in both displays: see-through land refracts the sea floor and made the near islands flash (Ady, 13 Dec)
    if (LIGHT) return;   // day mode keeps its own greys
    m.attenuationColor.set(LAND.tint); if (m !== (typeof islU !== 'undefined' ? islU : null)) m.color.set(LAND.colour);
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

  let knob = null, tlab = null, pan = null, tab = 'land', starNight = 0;   // set further down; declared here because applyMode can run early
  // ---- 2. sky dome: horizon gradient, sun glow and the moon, drawn behind everything
  const skyU = { uZen: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uGlow: { value: new THREE.Color() }, uGA: { value: 0 }, uSun: { value: new THREE.Vector3(0, 1, 0) },
    uMoon: { value: new THREE.Vector3(0, 1, 0) }, uMC: { value: new THREE.Color() }, uMA: { value: 0 }, uMR: { value: 0.02 }, uMPh: { value: 0.5 }, uMG: { value: 0.3 }, uMH: { value: 0.5 }, uMS: { value: 0 } };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(30000, 48, 24), new THREE.ShaderMaterial({
    uniforms: skyU, side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false,
    vertexShader: 'varying vec3 vD;void main(){vD=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform vec3 uZen,uHor,uGlow,uSun,uMoon,uMC;uniform float uGA,uMA,uMR,uMPh,uMG,uMH,uMS;varying vec3 vD;
      void main(){vec3 d=normalize(vD);float h=clamp(d.y,0.,1.);
        vec3 c=mix(uHor,uZen,pow(h,.55));float s=max(dot(d,normalize(uSun)),0.);c+=uGlow*uGA*(pow(s,8.)*.6+pow(s,90.)*.9)*(1.-h*.5);
        if(uMA>0.){vec3 m=normalize(uMoon),ax=normalize(cross(vec3(0.,1.,0.),m)),ay=cross(m,ax);
          float r=uMR,cd=dot(d,m);vec2 p=vec2(dot(d,ax),dot(d,ay))/r;float q=length(p);
          float k=cos(6.2831853*uMPh),x=uMPh<.5?-p.x:p.x;   /* lit side: right while waxing, left while waning (as seen from the north) */
          float w=sqrt(max(0.,1.-min(p.y*p.y,1.)));
          float sd=max(q-1.,(k*w-x)*.7);   /* rough distance to the lit shape (inside the disc and past the terminator); the dark part is never drawn (Ady, 13 Dec) */
          float frac=.5-.5*k,A=uMA*step(0.,cd)*smoothstep(0.,.04,frac),o=max(sd,0.),fill=0.,g=0.;
          if(uMS<.5){fill=smoothstep(.015,-.015,sd);g=exp(-o*5.)*.6+exp(-o*1.4)*.22*uMH;}   /* 0 glow: crisp lit shape, glow off its edge */
          else if(uMS<1.5){fill=smoothstep(.25,-.3,sd)*.8;g=exp(-o*3.)*.5+exp(-o*.8)*.25*uMH;}   /* 1 mist: soft, blurred, as through haze or glass */
          else if(uMS<2.5){fill=1.-smoothstep(.0,.045,abs(sd+.02));g=exp(-o*14.)*.3+exp(-o*2.)*.07*uMH;}   /* 2 line: only the outline of the lit shape, like a drawing */
          else{vec2 cl=fract(p*7.)-.5;float cv=smoothstep(.12,-.12,sd);fill=(1.-smoothstep(0.,.07,length(cl)-.45*sqrt(cv)))*step(.01,cv);g=exp(-o*6.)*.25+exp(-o*1.8)*.08*uMH;}   /* 3 stipple: dots, like the water letters */
          float tex=.93+.07*sin(p.x*4.3+sin(p.y*3.1)*1.7)*sin(p.y*3.7+p.x*1.3);
          c=mix(c,uMC*tex*1.25,clamp(fill,0.,1.)*A);if(uMS>1.5)g*=smoothstep(-.02,.03,sd);   /* line and stipple: glow only outside the shape, the inside stays sky */
          c+=uMC*uMG*A*(.3+.7*frac)*g*(1.-clamp(fill,0.,1.));}
        c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)+fract(sin(dot(gl_FragCoord.xy,vec2(39.346,11.135)))*24634.6345)-1.)*1.5/255.;   /* dither: no visible bands in the gradient (Ady, 13 Dec) */
        if(d.y<0.)c=uHor;gl_FragColor=vec4(c,1.);}`
  }));
  dome.name = 'sky-dome'; dome.renderOrder = -50; dome.frustumCulled = false; dome.visible = false; S.add(dome);
  // stars: a fixed field of points on the far sky, more faint than bright, slowly twinkling; hidden by day and while it rains (Ady, 13 Dec)
  const starU = { uA: { value: 0 }, uT: { value: 0 }, uSz: { value: 1.6 }, uTw: { value: 0.35 }, uCol: { value: new THREE.Color() }, uSL: { value: 0 } };
  const starGeo = new THREE.BufferGeometry();
  { const N = 6000, P = new Float32Array(N * 3), M = new Float32Array(N * 2); let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < N; i++) { const y = 0.02 + 0.98 * Math.pow(rnd(), 0.8), a = rnd() * 6.2831853, r = Math.sqrt(1 - y * y);
      P.set([Math.cos(a) * r * 26000, y * 26000, Math.sin(a) * r * 26000], i * 3); M.set([Math.pow(rnd(), 6) * 0.85 + 0.15, rnd() * 6.28], i * 2); }
    starGeo.setAttribute('position', new THREE.BufferAttribute(P, 3)); starGeo.setAttribute('aM', new THREE.BufferAttribute(M, 2)); }
  const stars = new THREE.Points(starGeo, new THREE.ShaderMaterial({ uniforms: starU, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
    vertexShader: 'uniform float uT,uSz,uTw,uSL;attribute vec2 aM;varying float vB;void main(){vB=aM.x*(1.-uTw*.5+uTw*.5*sin(uT*(1.3+aM.y)+aM.y*9.));gl_PointSize=uSz*(.6+aM.x*1.8)*(uSL<.5?1.:uSL<1.5?1.4+aM.x*3.:uSL<2.5?.7:2.2);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform float uA,uSL;uniform vec3 uCol;varying float vB;void main(){vec2 q=gl_PointCoord-.5;float f;' +   /* looks: 0 soft points, 1 sparkles with rays, 2 sharp pinpricks, 3 hazy glows */
      'if(uSL<.5)f=exp(-dot(q,q)*14.);else if(uSL<1.5){vec2 a=abs(q);f=exp(-dot(q,q)*60.)+(exp(-a.x*70.)*exp(-a.y*7.)+exp(-a.y*70.)*exp(-a.x*7.))*.8*vB;}else if(uSL<2.5)f=1.-smoothstep(.2,.3,length(q));else f=exp(-dot(q,q)*6.)*.55;' +
      'gl_FragColor=vec4(uCol*vB*f*uA,1.);}' }));
  stars.name = 'stars'; stars.renderOrder = -49; stars.frustumCulled = false; stars.visible = false; S.add(stars);
  function applyStars(night) {
    const rain = !!RAIN.on && RAIN.strength > 0;
    const a = STARS.on && !rain ? (night === undefined ? starU.uA.value : night) * STARS.bright : 0;
    starU.uA.value = a; stars.visible = a > 0.002 && dome.visible; starGeo.setDrawRange(0, Math.min(6000, STARS.count | 0));
    starU.uSz.value = +STARS.size * (window.devicePixelRatio || 1); starU.uTw.value = +STARS.twinkle; starU.uCol.value.set(STARS.colour); starU.uSL.value = Math.max(0, STAR_LOOKS.findIndex(l => l[0] === STARS.look));
  }
  const tmpCl = new THREE.Color();
  // cloud layer: one wide sheet high above the sea that follows the camera; shapes come from drifting noise, so it costs one pass
  const cloudU = { uT: { value: 0 }, uCov: { value: 0.4 }, uSz: { value: 1400 }, uSoft: { value: 0.2 }, uStr: { value: 0.3 }, uWd: { value: new THREE.Vector2(1, 0) }, uSp: { value: 6 },
    uCol: { value: new THREE.Color() }, uSh: { value: new THREE.Color() }, uShA: { value: 0.4 }, uA: { value: 0.6 }, uDot: { value: 0.3 }, uDotS: { value: 6 }, uCam: { value: new THREE.Vector3() } };
  const cloudSheet = new THREE.Mesh(new THREE.PlaneGeometry(60000, 60000).rotateX(Math.PI / 2), new THREE.ShaderMaterial({ uniforms: cloudU, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false,
    vertexShader: 'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `uniform float uT,uCov,uSz,uSoft,uStr,uSp,uShA,uA,uDot,uDotS;uniform vec2 uWd;uniform vec3 uCol,uSh,uCam;varying vec3 vW;
      float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
      float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return s;}
      void main(){vec2 wd=normalize(uWd),wp=vec2(-wd.y,wd.x);vec2 q=vW.xz-wd*uT*uSp;
        vec2 u=vec2(dot(q,wd)*(1.-.75*uStr),dot(q,wp))/uSz;   /* drawn out along the wind as streak rises */
        u+=vec2(fbm(u*1.3+3.1),fbm(u*1.3-7.4))*.6;            /* a little swirl so edges are not blobby */
        float n=fbm(u),d=smoothstep(1.-uCov,1.-uCov+uSoft,n);
        float core=smoothstep(1.-uCov+uSoft*.5,1.-uCov+uSoft*2.5,n);
        vec3 c=mix(uCol,uSh,core*uShA);
        vec2 g=vW.xz/uDotS;vec2 f=fract(g)-.5;float dot_=1.-smoothstep(.15,.5,length(f)/max(.05,sqrt(d)));   /* halftone stipple, bigger dots where thicker */
        float a=mix(d,d*dot_*1.6,uDot);
        float dist=distance(vW.xz,uCam.xz);a*=1.-smoothstep(9000.,26000.,dist);
        gl_FragColor=vec4(c,clamp(a,0.,1.)*uA);}` }));
  cloudSheet.name = 'cloud-sheet'; cloudSheet.renderOrder = -40; cloudSheet.frustumCulled = false; cloudSheet.visible = false; S.add(cloudSheet);
  let cloudMood = '#ffffff';
  function applyClouds() {
    const rn = RAIN.on ? Math.min(1, +RAIN.strength) : 0;
    cloudSheet.visible = !!CLOUD.on && dome.visible;
    cloudU.uCov.value = Math.min(0.98, +CLOUD.cover + CLOUD.rainCover * rn); cloudU.uSz.value = +CLOUD.size; cloudU.uSoft.value = Math.max(0.01, +CLOUD.soft); cloudU.uStr.value = +CLOUD.streak;
    const wd = CLOUD.windDir * Math.PI / 180; cloudU.uWd.value.set(Math.sin(wd), Math.cos(wd)); cloudU.uSp.value = +CLOUD.speed;
    cloudU.uCol.value.set(CLOUD.colour).lerp(tmpCl.set(cloudMood), +CLOUD.tint); cloudU.uSh.value.set(CLOUD.shade).lerp(tmpCl.set(cloudMood).multiplyScalar(0.5), +CLOUD.tint * 0.5);
    const dim = 1 - 0.75 * starNight; cloudU.uCol.value.multiplyScalar(dim); cloudU.uSh.value.multiplyScalar(dim);   /* clouds darken at night */
    cloudU.uShA.value = +CLOUD.shadeAmt; cloudU.uA.value = +CLOUD.opacity; cloudU.uDot.value = +CLOUD.dots; cloudU.uDotS.value = +CLOUD.dotSize; cloudSheet.position.y = +CLOUD.height;
  }
  const sunHome = sun.position.clone();
  let cloudMat = null;
  S.traverse(o => { if (!cloudMat && o.isSprite && o.parent && o.parent.name === 'sky-clouds') cloudMat = o.material; });

  // moon phase from the date: 0 new, 0.5 full (mean synodic month from the new moon of 6 Jan 2000, 18:14 UTC)
  const moonPhase = (t) => { const p = ((t - Date.UTC(2000, 0, 6, 18, 14)) / 86400000) / 29.530588853; return p - Math.floor(p); };
  MODES.moonPhase = moonPhase;

  // blend the five moods for an hour of the day (0 to 24)
  const tmpA = new THREE.Color(), tmpB = new THREE.Color();
  function moodAt(hour) {
    let h = hour; if (h < ANCHORS[0][0]) h += 24;
    let i = 0; while (i < ANCHORS.length - 2 && h > ANCHORS[i + 1][0]) i++;
    const [h0, a] = ANCHORS[i], [h1, b] = ANCHORS[i + 1], t = h1 > h0 ? Math.min(1, Math.max(0, (h - h0) / (h1 - h0))) : 0, e = t * t * (3 - 2 * t);
    const A = MODE[a], B = MODE[b], o = {};
    for (const k in A) {
      if (typeof A[k] === 'number') {
        if (k === 'sunAz') { let dz = ((B[k] - A[k] + 540) % 360) - 180; o[k] = A[k] + dz * e; }
        else o[k] = A[k] + (B[k] - A[k]) * e;
      } else o[k] = '#' + tmpA.set(A[k]).lerp(tmpB.set(B[k]), e).getHexString();
    }
    o.night = (a === 'night' ? 1 - e : 0) + (b === 'night' ? e : 0);
    return o;
  }
  const clockHour = () => { const d = new Date(); return d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600; };
  const current0 = () => {
    if (MODES.cur === 'time') { MODES.hour = clockHour(); return moodAt(MODES.hour); }
    if (MODES.cur === 'dial') return moodAt(MODES.hour);
    const o = Object.assign({}, MODE[MODES.cur]); o.night = MODES.cur === 'night' ? 1 : 0; return o;
  };
  // MODES.over = { hour, k }: another hour of the day laid over the visitor's own, by k (0 to 1). Island evenings (27) use it.
  MODES.over = null;
  const current = () => {
    const A = current0(), ov = MODES.over;
    if (!ov || !(ov.k > 0)) return A;
    const B = moodAt(ov.hour), e = Math.min(1, ov.k), o = {};
    for (const k in A) {
      if (typeof A[k] === 'number') {
        if (k === 'sunAz') { const dz = ((B[k] - A[k] + 540) % 360) - 180; o[k] = A[k] + dz * e; }
        else o[k] = A[k] + ((B[k] !== undefined ? B[k] : A[k]) - A[k]) * e;
      } else o[k] = '#' + tmpA.set(A[k]).lerp(tmpB.set(B[k] || A[k]), e).getHexString();
    }
    return o;
  };

  const dirOf = (elD, azD, v) => { const el = elD * Math.PI / 180, az = azD * Math.PI / 180; return v.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)); };
  const sunDir = new THREE.Vector3();
  function applyMode() {
    const on = MODES.cur !== 'off' && !LIGHT;
    dome.visible = on;
    if (cloudMat && !CLOUDS) cloudMat.opacity = 0;
    if (!on) return;
    const c = current();
    dirOf(c.sunEl, c.sunAz, sunDir);
    skyU.uZen.value.set(c.zenith); skyU.uHor.value.set(c.horizon); skyU.uGlow.value.set(c.glow); skyU.uGA.value = +c.glowAmt; skyU.uSun.value.copy(sunDir);
    S.background.set(c.horizon); surfU.uBG.value.set(c.horizon);
    sun.position.copy(sunDir).multiplyScalar(sunHome.length()); sun.color.set(c.sunCol); sun.intensity = +c.sunInt;
    hemi.color.set(c.ambSky); hemi.groundColor.set(c.ambGround); hemi.intensity = +c.ambInt;
    surfU.uBase.value.set(c.water); surfU.uLine.value.set(c.letters); surfU.uAl.value = +c.waterAlpha;
    bedU.uLine.value.set(c.bed); if (bedU.uLs) bedU.uLs.value = +c.bedAlpha;
    if (cloudMat) { cloudMat.color.set(c.clouds); cloudMat.opacity = CLOUDS ? +c.cloudAlpha : 0; }
    dirOf(MOON.el, MOON.az, skyU.uMoon.value);
    skyU.uMA.value = MOON.on && !(RAIN.on && RAIN.strength > 0) ? c.night : 0;   /* no moon or stars while it rains */ skyU.uMC.value.set(MOON.colour); skyU.uMR.value = MOON.size * Math.PI / 180; skyU.uMG.value = +MOON.glow; skyU.uMH.value = +MOON.halo; skyU.uMS.value = Math.max(0, MOON_LOOKS.findIndex(l => l[0] === MOON.look));
    skyU.uMPh.value = MODES.over && MODES.over.k > 0.5 && MODES.over.phase !== undefined ? MODES.over.phase : MOON.phase === 'today' ? moonPhase(Date.now()) : +MOON.manual;   /* an island's own moon (27) */
    cloudMood = c.clouds; starNight = c.night; applyClouds();
    starNight = c.night; MODES.night = c.night; applyStars(c.night);   /* MODES.night is read by the water mirror (21) */
    drawDial();
  }
  function leaveMode() {   // back to the plain Night/Day look
    dome.visible = false; MODES.night = undefined; cloudSheet.visible = false; stars.visible = false; sun.position.copy(sunHome); sun.color.set(0xffffff); applyTheme(LIGHT);
  }
  const _theme = applyTheme;
  applyTheme = function (l) { _theme(l); applyLand(); applyMode(); if (pan && !pan.hidden) draw(); };
  let lastMin = -1;
  (function loop() {
    dome.position.copy(cam.position); stars.position.copy(cam.position); cloudSheet.position.x = cam.position.x; cloudSheet.position.z = cam.position.z; cloudU.uCam.value.copy(cam.position); cloudU.uT.value = performance.now() / 1000; starU.uT.value = performance.now() / 1000;
    if (MODES.cur === 'time') { const m = Math.floor(Date.now() / 60000); if (m !== lastMin) { lastMin = m; applyMode(); } }   // follow the clock, once a minute
    requestAnimationFrame(loop);
  })();
  let fr = 0; scan(); (function scanLoop() { if (++fr % 10 === 0) scan();   /* new land materials get the land look within a few frames, so nothing switches look in view */ requestAnimationFrame(scanLoop); })();

  // ---- 3. rain: thin streaks leaning with the wind round the camera, and small rings opening on the water
  const RN = 4000, rainU = { uT: { value: 0 }, uCam: { value: new THREE.Vector3() }, uLen: { value: 7 }, uSp: { value: 120 }, uWind: { value: new THREE.Vector2() }, uCol: { value: new THREE.Color() }, uA: { value: 0.35 } };
  const rg = new THREE.BufferGeometry(), rp = new Float32Array(RN * 6), re = new Float32Array(RN * 2);
  for (let i = 0; i < RN; i++) { const x = Math.random(), y = Math.random(), z = Math.random(); rp.set([x, y, z, x, y, z], i * 6); re[i * 2] = 0; re[i * 2 + 1] = 1; }
  rg.setAttribute('position', new THREE.BufferAttribute(rp, 3)); rg.setAttribute('aEnd', new THREE.BufferAttribute(re, 1));
  const rainLines = new THREE.LineSegments(rg, new THREE.ShaderMaterial({ uniforms: rainU, transparent: true, depthWrite: false,
    vertexShader: `uniform float uT,uLen,uSp;uniform vec3 uCam;uniform vec2 uWind;attribute float aEnd;varying float vE;
      void main(){const vec3 B=vec3(360.,220.,360.);vec3 dir=normalize(vec3(uWind.x,-1.,uWind.y));
        vec3 p=position*B;p.y=mod(p.y-uT*uSp,B.y);p.xz+=uWind*(B.y-p.y);
        vec3 w=uCam+vec3(mod(p.x-uCam.x,B.x)-B.x*.5,p.y-40.,mod(p.z-uCam.z,B.z)-B.z*.5);w.y=max(w.y,0.);
        w-=dir*uLen*aEnd;vE=aEnd;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
    fragmentShader: 'uniform vec3 uCol;uniform float uA;varying float vE;void main(){gl_FragColor=vec4(uCol,uA*(1.-vE*.7));}' }));
  rainLines.frustumCulled = false; rainLines.name = 'rain'; rainLines.visible = false; S.add(rainLines);
  const ringU = { uT: { value: 0 }, uCol: { value: new THREE.Color() }, uDen: { value: 0.5 }, uSz: { value: 2.4 }, uCam: rainU.uCam };
  const rings = new THREE.Mesh(new THREE.PlaneGeometry(700, 700).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: ringU, transparent: true, depthWrite: false,
    vertexShader: 'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `uniform float uT,uDen,uSz;uniform vec3 uCol,uCam;varying vec3 vW;
      float hs(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}
      void main(){float C=uSz*3.;vec2 g=floor(vW.xz/C),f=vW.xz/C-g;float a=0.;
        for(int k=0;k<2;k++){vec2 o=vec2(float(k)*.5);vec2 gg=floor(vW.xz/C+o);float h=hs(gg+float(k)*7.);if(h>uDen)continue;
          vec2 cc=(vec2(hs(gg+3.1),hs(gg+5.7))*.6+.2);vec2 ff=vW.xz/C+o-gg;float ph=fract(uT*(.7+h)+h*13.);
          float r=ph*.45,d=length(ff-cc);a+=(1.-ph)*smoothstep(.035,0.,abs(d-r));}
        float fade=1.-smoothstep(120.,330.,distance(vW.xz,uCam.xz));gl_FragColor=vec4(uCol,a*fade*.8);}` }));
  rings.name = 'rain-rings'; rings.position.y = 0.8; rings.renderOrder = 2; rings.visible = false; S.add(rings);
  function applyRain() {
    const on = !!RAIN.on && RAIN.strength > 0;
    rainLines.visible = rings.visible = on;
    rg.setDrawRange(0, Math.round(RN * Math.min(1, RAIN.strength)) * 2);
    rainU.uLen.value = +RAIN.length * (0.6 + 0.8 * RAIN.strength); rainU.uSp.value = +RAIN.speed;
    const wd = RAIN.windDir * Math.PI / 180; rainU.uWind.value.set(Math.sin(wd) * RAIN.wind, Math.cos(wd) * RAIN.wind);
    rainU.uCol.value.set(RAIN.streak); rainU.uA.value = +RAIN.streakAlpha;
    ringU.uCol.value.set(RAIN.ring); ringU.uDen.value = RAIN.rings * Math.min(1, RAIN.strength * 1.3); ringU.uSz.value = +RAIN.ringSize;
    if (dome.visible) applyMode(); else applyStars(starNight);
  }
  MODES.apply = () => applyMode(); MODES.applyRain = () => applyRain();   // for island evenings (27)
  MODES.rainAmt = () => (RAIN.on ? Math.min(1, +RAIN.strength) : 0);   // read by the water mirror (21)
  // For real weather later (not wired: needs a decision on location). mmh = rain in mm per hour; wind in km/h and the degrees it blows from.
  // Streak length runs from 1 (drizzle, ~0.3 mm/h) through Ady's 9 (moderate, ~4 mm/h) to 30 (downpour, 16 mm/h and more); opacity stays as set.
  MODES.setWeather = (w) => {
    const mmh = Math.max(0, +w.mmh || 0); RAIN.on = mmh > 0.05;
    if (RAIN.on) {
      RAIN.strength = Math.min(1, Math.max(0.08, mmh / 8));
      const L = mmh <= 4 ? 1 + 8 * Math.max(0, Math.log(mmh / 0.3) / Math.log(4 / 0.3)) : 9 + 21 * Math.min(1, Math.log(mmh / 4) / Math.log(4));
      RAIN.length = L / (0.6 + 0.8 * RAIN.strength);
      if (w.windKmh !== undefined) RAIN.wind = Math.min(1.5, +w.windKmh / 40);
      if (w.windFrom !== undefined) RAIN.windDir = (+w.windFrom + 180) % 360;
    }
    applyRain();
  };
  // Opt-in local weather (Ady, 13 Dec 2026). Off until the visitor ticks it. Then the browser asks for their location, which is rounded
  // to one decimal (about 10 km) and sent only to Open-Meteo (free, no key, no account) for the current rain and wind. Nothing is kept:
  // only the yes/no choice is saved on this device. Checked again every 15 minutes while the page is open.
  const WX_KEY = 'navis-weather';
  const WX = { on: (() => { try { return localStorage.getItem(WX_KEY) === 'on'; } catch (_) { return false; } })(), status: 'off', timer: 0 };
  MODES.weather = WX;
  const wxRedraw = () => { if (pan && !pan.hidden && tab === 'rain') draw(); };
  function wxFetch() {
    if (!WX.on) return;
    if (!navigator.geolocation) { WX.status = 'not available on this device'; return; }
    WX.status = 'asking for location';
    navigator.geolocation.getCurrentPosition(pos => {
      const la = Math.round(pos.coords.latitude * 10) / 10, lo = Math.round(pos.coords.longitude * 10) / 10;
      WX.status = 'fetching';
      fetch('https://api.open-meteo.com/v1/forecast?latitude=' + la + '&longitude=' + lo + '&current=precipitation,wind_speed_10m,wind_direction_10m', { credentials: 'omit', referrerPolicy: 'no-referrer' })
        .then(r => r.json()).then(j => {
          const c = j && j.current; if (!c || !WX.on) return;
          MODES.setWeather({ mmh: c.precipitation, windKmh: c.wind_speed_10m, windFrom: c.wind_direction_10m });
          WX.status = (c.precipitation > 0.05 ? 'raining, ' + c.precipitation + ' mm in the last hour' : 'dry') + ' (checked ' + new Date().toTimeString().slice(0, 5) + ')';
          wxRedraw();
        }).catch(() => { WX.status = 'weather service not reachable'; wxRedraw(); });
    }, () => { WX.status = 'location not shared'; wxRedraw(); }, { enableHighAccuracy: false, maximumAge: 1800000, timeout: 20000 });
  }
  MODES.setLocalWeather = (on) => {
    WX.on = !!on; try { localStorage.setItem(WX_KEY, WX.on ? 'on' : 'off'); } catch (_) {}
    clearInterval(WX.timer);
    if (WX.on) { wxFetch(); WX.timer = setInterval(wxFetch, 900000); } else { WX.status = 'off'; Object.assign(RAIN, RAIN_DEF, st.rain || {}); applyRain(); }
  };
  if (WX.on) setTimeout(() => MODES.setLocalWeather(true), 0);
  const t0 = performance.now();
  (function rainLoop() {
    if (rainLines.visible) { const t = (performance.now() - t0) / 1000; rainU.uT.value = t; ringU.uT.value = t; rainU.uCam.value.copy(cam.position);
      if (typeof boat !== 'undefined' && boat) rings.position.set(boat.position.x, 0.8, boat.position.z); else rings.position.set(cam.position.x, 0.8, cam.position.z); }
    requestAnimationFrame(rainLoop);
  })();

  // ---- the day dial (bottom left): drag the sun round a circle to turn the day; "now" returns to the clock
  const dial = document.createElement('div'); dial.id = 'cm-dial';
  dial.innerHTML = `<svg viewBox="0 0 100 100" width="92" height="92" aria-hidden="true"><circle cx="50" cy="50" r="38" fill="none" stroke="rgba(255,255,255,.35)" stroke-width="2"/>
    <text x="50" y="9" text-anchor="middle" font-size="7" fill="rgba(255,255,255,.6)">noon</text><text x="50" y="98" text-anchor="middle" font-size="7" fill="rgba(255,255,255,.6)">midnight</text>
    <circle data-knob r="7" cx="50" cy="12" fill="#fff"/><text data-time x="50" y="53" text-anchor="middle" font-size="11" fill="#fff"></text></svg>
    <button type="button" data-now>now</button>`;
  dial.setAttribute('role', 'slider'); dial.setAttribute('tabindex', '0'); dial.setAttribute('aria-label', 'time of day'); dial.setAttribute('aria-valuemin', '0'); dial.setAttribute('aria-valuemax', '24');
  knob = dial.querySelector('[data-knob]'); tlab = dial.querySelector('[data-time]');
  const fmtH = h => { h = ((h % 24) + 24) % 24; const hh = Math.floor(h), mm = Math.floor((h - hh) * 60); return (hh < 10 ? '0' : '') + hh + ':' + (mm < 10 ? '0' : '') + mm; };
  function drawDial() {
    if (!knob) return;
    const h = MODES.cur === 'time' || MODES.cur === 'dial' ? MODES.hour : (ANCHORS.find(a => a[1] === MODES.cur) || [12])[0];
    const a = (h / 24) * Math.PI * 2;   // midnight at the bottom, noon at the top, the day turning clockwise
    knob.setAttribute('cx', 50 - Math.sin(a) * 38); knob.setAttribute('cy', 50 + Math.cos(a) * 38);
    knob.setAttribute('fill', MODES.cur === 'time' ? '#fff' : '#ffd27a');
    tlab.textContent = MODES.cur === 'off' ? 'off' : fmtH(h);
    dial.setAttribute('aria-valuenow', h.toFixed(2)); dial.setAttribute('aria-valuetext', (MODES.cur === 'time' ? 'following the clock, ' : '') + fmtH(h));
  }
  const setHour = h => { MODES.hour = ((h % 24) + 24) % 24; MODES.cur = 'dial'; applyMode(); if (pan && !pan.hidden && tab === 'sky') draw(); };
  const fromPointer = e => { const r = dial.querySelector('svg').getBoundingClientRect(), x = e.clientX - (r.left + r.width / 2), y = e.clientY - (r.top + r.height / 2);
    const a = Math.atan2(-x, y); setHour(((a / (Math.PI * 2)) * 24 + 24) % 24); };
  let dragging = false;
  dial.addEventListener('pointerdown', e => { if (e.target.dataset.now !== undefined) return; dragging = true; dial.setPointerCapture(e.pointerId); fromPointer(e); e.preventDefault(); e.stopPropagation(); });
  dial.addEventListener('pointermove', e => { if (dragging) { fromPointer(e); e.preventDefault(); } });
  dial.addEventListener('pointerup', () => { dragging = false; });
  dial.addEventListener('keydown', e => { if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { setHour(MODES.hour + 0.25); e.preventDefault(); e.stopPropagation(); } if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { setHour(MODES.hour - 0.25); e.preventDefault(); e.stopPropagation(); } });
  dial.querySelector('[data-now]').addEventListener('click', () => { MODES.cur = 'time'; applyMode(); save(); if (!pan.hidden) draw(); });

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
    ['bed', 'sea-bed grid', 'color'], ['bedAlpha', 'sea-bed grid strength', 'range', 0, 1, 0.01]];
  const MOON_F = [['look', 'moon look', 'select', MOON_LOOKS], ['on', 'moon at night', 'check'], ['colour', 'moon colour', 'color'], ['size', 'moon size (degrees)', 'range', 0.5, 8, 0.1], ['el', 'moon height (degrees)', 'range', 2, 80, 1],
    ['az', 'moon direction (degrees)', 'range', 0, 360, 1], ['glow', 'moon glow', 'range', 0, 3, 0.01], ['halo', 'wide soft halo', 'range', 0, 2, 0.01], ['manual', 'phase when not today (0 new, 0.5 full)', 'range', 0, 1, 0.01]];
  const STARS_F = [['look', 'star look', 'select', STAR_LOOKS], ['on', 'stars at night', 'check'], ['count', 'how many', 'range', 200, 6000, 100], ['bright', 'brightness', 'range', 0, 2, 0.01], ['size', 'size', 'range', 0.5, 5, 0.1],
    ['twinkle', 'twinkle', 'range', 0, 1, 0.01], ['colour', 'star colour', 'color']];
  const CLOUD_F = [['on', 'clouds', 'check'], ['cover', 'how much sky they cover', 'range', 0, 1, 0.01], ['size', 'size of each cloud', 'range', 200, 5000, 50], ['soft', 'soft edges', 'range', 0.01, 0.6, 0.01],
    ['streak', 'shape: puffy to drawn out', 'range', 0, 1, 0.01], ['height', 'height above the sea', 'range', 200, 3000, 10], ['speed', 'drift speed', 'range', 0, 60, 0.5], ['windDir', 'drift direction (degrees)', 'range', 0, 360, 1],
    ['colour', 'cloud colour', 'color'], ['shade', 'shade in the thick parts', 'color'], ['shadeAmt', 'how much shade', 'range', 0, 1, 0.01], ['opacity', 'opacity', 'range', 0, 1, 0.01],
    ['dots', 'stipple: smooth to dotted', 'range', 0, 1, 0.01], ['dotSize', 'dot spacing', 'range', 1, 40, 0.5], ['tint', 'take colour from the time of day', 'range', 0, 1, 0.01], ['rainCover', 'extra cover while it rains', 'range', 0, 1, 0.01]];
  const RAIN_F = [['on', 'rain', 'check'], ['strength', 'strength (drizzle to downpour)', 'range', 0, 1, 0.01], ['streak', 'streak colour', 'color'], ['streakAlpha', 'streak opacity', 'range', 0, 1, 0.01],
    ['length', 'streak length', 'range', 1, 30, 0.5], ['speed', 'falling speed', 'range', 20, 400, 5], ['wind', 'wind lean', 'range', 0, 1.5, 0.01], ['windDir', 'wind direction (degrees)', 'range', 0, 360, 1],
    ['rings', 'rings on the water', 'range', 0, 1, 0.01], ['ring', 'ring colour', 'color'], ['ringSize', 'ring size', 'range', 0.5, 8, 0.1]];

  const css = document.createElement('style');
  css.textContent = '#cm-btn{position:fixed;left:max(14px,env(safe-area-inset-left,0px));bottom:calc(56px + env(safe-area-inset-bottom,0px));z-index:8;font:12px system-ui,sans-serif;padding:6px 10px;border-radius:14px;border:1px solid rgba(255,255,255,.35);background:rgba(10,12,12,.7);color:#eee;cursor:pointer}' +
    '#cm-dial{position:fixed;left:max(8px,env(safe-area-inset-left,0px));bottom:calc(92px + env(safe-area-inset-bottom,0px));z-index:8;width:92px;text-align:center;touch-action:none;cursor:grab;user-select:none;font:11px system-ui,sans-serif}#cm-dial button{font:11px system-ui,sans-serif;padding:2px 8px;border-radius:10px;border:1px solid rgba(255,255,255,.35);background:rgba(10,12,12,.7);color:#eee;cursor:pointer}#cm-dial:focus-visible{outline:2px solid #fff;border-radius:50%}' +
    '#cm-pan{position:fixed;left:112px;bottom:calc(56px + env(safe-area-inset-bottom,0px));z-index:30;background:rgba(10,12,12,.9);color:#eee;font:12px/1.5 system-ui,sans-serif;padding:10px 12px;border-radius:8px;max-height:70vh;overflow:auto;width:290px}' +
    '#cm-pan label{display:flex;justify-content:space-between;align-items:center;gap:8px;margin:3px 0}#cm-pan input[type=range]{width:120px}#cm-pan textarea{width:100%;height:110px;font:11px monospace;background:#111;color:#ddd;border:1px solid #444;border-radius:4px;box-sizing:border-box}' +
    '#cm-pan button{font:12px system-ui,sans-serif;margin:2px 4px 2px 0}#cm-pan .tabs button[aria-pressed=true]{font-weight:700;text-decoration:underline}#cm-pan select{font:12px system-ui,sans-serif}#cm-pan h4{margin:10px 0 2px;font-size:12px}';
  document.head.appendChild(css);
  const btn = document.createElement('button'); btn.id = 'cm-btn'; btn.type = 'button'; btn.textContent = 'colours'; btn.setAttribute('aria-expanded', 'false'); btn.setAttribute('aria-controls', 'cm-pan');
  pan = document.createElement('div'); pan.id = 'cm-pan'; pan.hidden = true; pan.setAttribute('role', 'dialog'); pan.setAttribute('aria-label', 'colour panels');
  document.body.append(dial, btn, pan);
  let edit = MODES.names.includes(MODES.cur) ? MODES.cur : 'sunrise';
  const fmt = v => typeof v === 'number' ? Math.round(v * 1000) / 1000 : v;
  const values = () => tab === 'land' ? JSON.stringify({ land: LAND }) : tab === 'moon' ? JSON.stringify({ moon: MOON, stars: STARS }) : tab === 'clouds' ? JSON.stringify({ clouds: CLOUD }) : tab === 'rain' ? JSON.stringify({ rain: RAIN }) : JSON.stringify({ mode: edit, values: MODE[edit] });
  const fields = (F, o, grp) => F.map(([k, l, t, a, b, s]) => {
    const v = o[k], id = 'cm-' + grp + '-' + k, d = `data-g="${grp}" data-k="${k}"`;
    if (t === 'color') return `<label for="${id}">${l}<input id="${id}" type="color" ${d} value="${v}"></label>`;
    if (t === 'check') return `<label for="${id}">${l}<input id="${id}" type="checkbox" ${d} ${v ? 'checked' : ''}></label>`;
    if (t === 'select') return `<label for="${id}">${l}<select id="${id}" ${d}>${a.map(([ov, ol]) => `<option value="${ov}" ${v === ov ? 'selected' : ''}>${ol}</option>`).join('')}</select></label>`;
    return `<label for="${id}">${l} <span><input id="${id}" type="range" min="${a}" max="${b}" step="${s}" ${d} value="${v}"> <output>${fmt(v)}</output></span></label>`;
  }).join('');
  const GROUPS = { land: LAND, moon: MOON, rain: RAIN, stars: STARS, clouds: CLOUD };
  function draw() {
    const T = (id, l) => `<button type="button" data-tab="${id}" aria-pressed="${tab === id}">${l}</button>`;
    const head = `<div style="display:flex;justify-content:space-between;align-items:center"><span class="tabs">${T('land', 'land')}${T('sky', 'sky and sea')}${T('moon', 'moon')}${T('rain', 'rain')}${T('clouds', 'clouds')}</span><button type="button" data-x aria-label="close">×</button></div>`;
    let body;
    if (tab === 'land') {
      body = `<label for="cm-landon">use these land values<input id="cm-landon" type="checkbox" data-landon ${landOn ? 'checked' : ''}></label>` +
        (LIGHT ? '<p style="opacity:.7;margin:4px 0">Day mode keeps its greys; switch Display to Night to see land colours.</p>' : '') + fields(LAND_F, LAND, 'land');
    } else if (tab === 'clouds') {
      body = '<p style="opacity:.75;margin:4px 0">A first suggestion: a few large, soft, slightly drawn-out high clouds, pale and see-through, stippled with fine dots like the letters on the water. Tick "clouds" to see them. They show with the sky colours (not in plain Night / Day).</p>' + fields(CLOUD_F, CLOUD, 'clouds');
    } else if (tab === 'rain') {
      body = '<p style="opacity:.75;margin:4px 0">Your values are the defaults. Rain shows when this is ticked; it is not yet tied to real weather. With real weather the strength, streak length (1 for drizzle up to 30 for a downpour), lean and direction would follow it.</p>' + `<label for="cm-wx">use my local weather<input id="cm-wx" type="checkbox" data-wx ${WX.on ? 'checked' : ''}></label>` +
        `<p style="opacity:.7;margin:2px 0 6px">Off unless you tick it. Your browser then asks for your location; a rough version (about 10 km) goes only to Open-Meteo to read the current rain and wind. Nothing is stored except this choice. Now: ${WX.status}.</p>` + fields(RAIN_F, RAIN, 'rain');
    } else if (tab === 'moon') {
      body = '<p style="opacity:.75;margin:4px 0">Pick a look for the moon and for the stars. They show as night falls (drag the day dial to night to see them) and hide while it rains.</p>' +
        `<h4>moon</h4><label for="cm-phase">phase<select id="cm-phase" data-phase><option value="today" ${MOON.phase === 'today' ? 'selected' : ''}>today's real phase</option><option value="manual" ${MOON.phase === 'manual' ? 'selected' : ''}>set by hand</option></select></label>` + fields(MOON_F, MOON, 'moon') + '<h4>stars</h4>' + fields(STARS_F, STARS, 'stars');
    } else {
      body = `<label for="cm-show">showing <select id="cm-show" data-show><option value="time" ${MODES.cur === 'time' || MODES.cur === 'dial' ? 'selected' : ''}>through the day (clock or dial)</option>${MODES.names.map(n => `<option ${MODES.cur === n ? 'selected' : ''}>${n}</option>`).join('')}<option value="off" ${MODES.cur === 'off' ? 'selected' : ''}>off (plain Night / Day)</option></select></label>` +
        `<label for="cm-edit">editing <select id="cm-edit" data-edit>${MODES.names.map(n => `<option ${edit === n ? 'selected' : ''}>${n}</option>`).join('')}</select></label>` +
        (LIGHT ? '<p style="opacity:.7;margin:4px 0">Modes show in Night display; switch Display to Night.</p>' : '') + fields(MODE_F, MODE[edit], 'mode');
    }
    pan.innerHTML = head + body + `<p style="margin:8px 0 2px;opacity:.8">values (copy into the chat to lock them in, or paste here and apply)</p><textarea data-vals aria-label="values">${values()}</textarea>` +
      `<div><button type="button" data-copy>copy values</button><button type="button" data-apply>apply pasted</button><button type="button" data-reset>reset ${tab === 'land' ? 'land' : tab === 'moon' ? 'moon and stars' : tab === 'rain' ? 'rain' : tab === 'clouds' ? 'clouds' : edit}</button></div>`;
  }
  const refreshVals = () => { const t = pan.querySelector('[data-vals]'); if (t) t.value = values(); };
  const open = (t) => { if (t) tab = t; draw(); pan.hidden = false; btn.setAttribute('aria-expanded', 'true'); };
  btn.addEventListener('click', () => { if (pan.hidden) open(); else { pan.hidden = true; btn.setAttribute('aria-expanded', 'false'); } });
  pan.addEventListener('input', e => {
    const t = e.target, k = t.dataset.k, g = t.dataset.g;
    if (k) {
      const v = t.type === 'checkbox' ? t.checked : t.type === 'range' ? +t.value : t.value;   /* select: its value string */
      if (g === 'land') { LAND[k] = v; if (!landOn) { landOn = true; const c = pan.querySelector('[data-landon]'); if (c) c.checked = true; } applyLand(); }
      else if (g === 'rain') { RAIN[k] = v; applyRain(); }
      else if (g === 'moon') { MOON[k] = v; if (k === 'manual') MOON.phase = 'manual'; applyMode(); }
      else if (g === 'stars') { STARS[k] = v; applyStars(starNight); }
      else if (g === 'clouds') { CLOUD[k] = v; applyClouds(); }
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
    if (t.dataset.wx !== undefined) { MODES.setLocalWeather(t.checked); draw(); }
    if (t.dataset.phase !== undefined) { MOON.phase = t.value; applyMode(); save(); refreshVals(); }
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
        if (o.rain) { Object.assign(RAIN, o.rain); tab = 'rain'; applyRain(); }
        if (o.clouds) { Object.assign(CLOUD, o.clouds); tab = 'clouds'; }
        if (o.moon) { Object.assign(MOON, o.moon); tab = 'moon'; } if (o.stars) { Object.assign(STARS, o.stars); tab = 'moon'; }
        if (o.mode && MODE[o.mode] && o.values) { Object.assign(MODE[o.mode], o.values); edit = MODES.cur = o.mode; tab = 'sky'; }
        applyMode(); save(); draw();
      } catch (_) { t.textContent = 'could not read those values'; }
    }
    if (t.dataset.reset !== undefined) {
      if (tab === 'land') { Object.assign(LAND, LAND_DEF); restoreLand(); applyLand(); }
      else if (tab === 'rain') { Object.assign(RAIN, RAIN_DEF); applyRain(); }
      else if (tab === 'clouds') { Object.assign(CLOUD, CLOUD_DEF); applyClouds(); }
      else if (tab === 'moon') { Object.assign(MOON, MOON_DEF); Object.assign(STARS, STARS_DEF); applyMode(); }
      else { MODE[edit] = Object.assign({}, MODE_DEF[edit]); applyMode(); }
      save(); draw();
    }
  });
  // the menu gets two entries too
  const pm = document.getElementById('pm');
  if (pm) [['land', 'Land colours'], ['sky', 'Sky and sea colours'], ['moon', 'Moon and stars'], ['rain', 'Rain'], ['clouds', 'Clouds']].forEach(([t, l]) => {
    const b = document.createElement('button'); b.className = 'bx'; b.type = 'button'; b.setAttribute('role', 'menuitem');
    b.innerHTML = `<span>${l}</span><span class="v">→</span>`;
    b.addEventListener('click', () => { const pf = document.getElementById('pf'); if (pf && pf.getAttribute('aria-expanded') === 'true') pf.click(); open(t); });
    pm.appendChild(b);
  });
  if (cloudMat && !CLOUDS) cloudMat.opacity = 0;
  applyLand(); applyMode(); applyRain(); drawDial();
})();
