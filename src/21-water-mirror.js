// 21 · glassy water that mirrors the boat (Ady, 13 Dec 2026: first "reflects the boat a little bit", then "a clear, perfect
// reflection of the boat" on still water, moved by the waves, broken up when it rains).
// The boat alone is drawn from a camera mirrored under the sea (layer 5, full resolution, only what is above the water), and the
// water's shader (either look, 01 or 13) shows that picture, a little stronger at low angles (Fresnel), held still at sea level (no wave wobble, Ady 13 Dec; ripple > 0 brings back a slow sway).
// No made-up brightening: by day the bright sky washes over a dark glass reflection, by night the lit boat stands out on dark water.
// Rain (MODES.rainAmt from 20) dims it and breaks it into finer, faster ripples.
// WMIRROR.amount 0 turns it off. Islands are not mirrored (keeps it light and avoids the old "layer over everything" problem).
const WMIRROR = { on: true, amount: 0.92, low: 0.45, lift: 1, ripple: 0, res: 1, rainDim: 0.6, rainRipple: 0.018, nightLift: 0 };   /* light follows the world (Ady, 13 Dec: "based on physics"): the mirrored boat is lit by the same sun, moon and sky as the boat, and Fresnel decides how strong it is */
(function () {
  if (typeof surf === 'undefined' || typeof R === 'undefined') return;
  const L = 5, M = surf.material;
  const ms = R.capabilities.isWebGL2 ? 4 : 0;   // smooth edges on the mirrored boat
  const rt = new THREE.WebGLRenderTarget(256, 256, { depthBuffer: true, samples: ms }), rtM = new THREE.WebGLRenderTarget(256, 256, { depthBuffer: true, samples: ms });
  const maskM = new THREE.MeshBasicMaterial({ color: 0xffffff });   // second pass: where the boat is, so only the boat shows in the water
  const mc = new THREE.PerspectiveCamera(); mc.layers.set(L);
  const texM = new THREE.Matrix4(), bias = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
  const U = { tMir: { value: rt.texture }, tMirM: { value: rtM.texture }, uMirM: { value: texM }, uMirA: { value: 0 }, uMirLo: { value: WMIRROR.low }, uMirR: { value: WMIRROR.ripple }, uMirL: { value: WMIRROR.lift }, uMirT: { value: 0 }, uMirRn: { value: 0 } };
  Object.assign(M.uniforms, U); WMIRROR.rt = rt; WMIRROR.cam = mc;
  const MARK = '/*wmirror*/';
  const patchShader = () => {
    const f = M.fragmentShader; if (f.indexOf(MARK) >= 0) return;
    const i = f.lastIndexOf('gl_FragColor=vec4(col,al);'); if (i < 0) return;
    M.fragmentShader = MARK + 'uniform sampler2D tMir,tMirM;uniform mat4 uMirM;uniform float uMirA,uMirLo,uMirR,uMirL,uMirT,uMirRn;\n' + f.slice(0, i) +
      '{vec3 wf=cam+(w-cam)*(cam.y/max(1e-3,cam.y-w.y));wf.y=0.;vec4 mp=uMirM*vec4(wf,1.);'   /* the point where this pixel\'s sight line meets the still sea level: the reflection stays put, untouched by the waves (Ady, 13 Dec) */ + 'vec2 muv=mp.xy/mp.w;float tt=uMirT;' +
      'vec2 rp=vec2(sin(w.x*.23+w.z*.09+tt*1.1)+.5*sin(w.x*.61-w.z*.37+tt*1.9),cos(w.z*.21-w.x*.06+tt*.9)+.5*cos(w.z*.57+w.x*.41-tt*1.6));' +
      'muv+=rp*uMirR+uMirRn*vec2(sin(w.x*2.3+tt*7.)*sin(w.z*1.9-tt*5.),cos(w.z*2.1+tt*6.)*cos(w.x*1.7+tt*8.));' +
      'vec4 mr=texture2D(tMir,muv);mr.a=texture2D(tMirM,muv).r;float cv=abs(normalize(cam-w).y);float fr=mix(uMirLo,1.,.02+.98*pow(1.-cv,5.));   /* Schlick Fresnel for water (2% straight down, all at a grazing look), with a floor so it still reads from above */' +
      'float k=mr.a*uMirA*fr*(1.-smoothstep(150.,600.,distance(w.xz,cam.xz)));col=mix(col,mr.rgb*uMirL,k);al=max(al,k);}' + f.slice(i);
    M.needsUpdate = true;
  };
  const tagBoat = () => { S.traverse(o => { if (o.isLight) o.layers.enable(L); });   /* every light, so the mirrored boat is lit as the boat is */
    if (typeof boat === 'undefined' || !boat) return false; glassM.length = 0;
    boat.traverse(o => { o.layers.enable(L); (Array.isArray(o.material) ? o.material : o.material ? [o.material] : []).forEach(m => { if (m.transmission > 0 && glassM.indexOf(m) < 0) glassM.push(m); }); }); return true; };
  // The boat's glass is see-through (transmission). A see-through material shows a picture of what is behind it, which three.js
  // renders once per draw and shares; in the mirror pass that picture was sometimes stale (after the boat-glass reflection cube in 14
  // updates, every 4th frame), so the reflection flashed between the boat's colour and the sky (Ady, 13 Dec). In the mirror the glass
  // is drawn solid, so every frame gives the same picture.
  const glassM = [], glassT = [];
  // The real cause of the flashing (Ady, 13 Dec): the boat's glass reflects a cube picture (14) that is redrawn every few frames.
  // three.js then has to re-prepare that picture (PMREM) the first time a material uses it, and it did that in the middle of the
  // mirror pass, which spoiled the mirror picture on exactly those frames. A one-pixel warm-up draw with the same pictures, before
  // anything else, does that preparation where it harms nothing.
  const warmS = new THREE.Scene(), warmM = new THREE.MeshStandardMaterial(), warmRT = new THREE.WebGLRenderTarget(1, 1), warmC = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 2);
  warmS.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), warmM)); warmC.position.z = 1;
  const warmUp = () => { const seen = []; if (typeof boat === 'undefined' || !boat) return;
    boat.traverse(o => (Array.isArray(o.material) ? o.material : o.material ? [o.material] : []).forEach(m => { const e = m.envMap; if (e && e.needsPMREMUpdate && seen.indexOf(e) < 0) seen.push(e); }));
    seen.forEach(e => { if (warmM.envMap !== e) { warmM.envMap = e; warmM.needsUpdate = true; } render(warmS, warmC); }); };
  [typeof sun !== 'undefined' && sun, typeof hemi !== 'undefined' && hemi].forEach(l => l && l.layers.enable(L));
  const clip = [new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.3)], tgt = new THREE.Vector3(), dir = new THREE.Vector3(), sz = new THREE.Vector2();
  let tagged = 0, busy = false;
  const render = R.render.bind(R);
  R.render = function (scene, camera) {
    if (!busy && scene === S && camera === cam && WMIRROR.on && WMIRROR.amount > 0) {
      busy = true;
      { const o = R.getRenderTarget(); R.setRenderTarget(warmRT); warmUp(); R.setRenderTarget(o); }
      if (tagged++ % 10 === 0) tagBoat();   // the boat model loads late and its parts can change in the customiser
      patchShader();
      R.getDrawingBufferSize(sz); const w = Math.max(64, Math.round(sz.x * WMIRROR.res)), h = Math.max(64, Math.round(sz.y * WMIRROR.res));
      if (rt.width !== w || rt.height !== h) { rt.setSize(w, h); rtM.setSize(w, h); }
      cam.updateMatrixWorld(); cam.getWorldDirection(dir);
      mc.fov = cam.fov; mc.aspect = cam.aspect; mc.near = cam.near; mc.far = cam.far; mc.updateProjectionMatrix();
      mc.position.set(cam.position.x, -cam.position.y, cam.position.z);
      tgt.copy(cam.position).add(dir); tgt.y = -tgt.y; mc.up.set(0, -1, 0); mc.lookAt(tgt); mc.updateMatrixWorld();
      texM.copy(bias).multiply(mc.projectionMatrix).multiply(mc.matrixWorldInverse);
      const bg = scene.background, oc = R.getClearColor(new THREE.Color()), oa = R.getClearAlpha(), cp = R.clippingPlanes, ort = R.getRenderTarget(), sv = surf.visible;
      surf.visible = false; R.clippingPlanes = clip;
      glassM.forEach((m, i) => { glassT[i] = m.transmission; m.transmission = 0; });
      R.setRenderTarget(rt); R.clear(); render(scene, mc); glassM.forEach((m, i) => { m.transmission = glassT[i]; });   /* the boat as seen from under the sea, with the sky behind it so its glass has something to show */
      scene.background = null; R.setClearColor(0x000000, 1); const om = scene.overrideMaterial; scene.overrideMaterial = maskM;
      R.setRenderTarget(rtM); R.clear(); render(scene, mc); scene.overrideMaterial = om;
      R.setRenderTarget(ort); R.clippingPlanes = cp; R.setClearColor(oc, oa); scene.background = bg; surf.visible = sv;
      const rn = typeof MODES !== 'undefined' && MODES.rainAmt ? MODES.rainAmt() : 0;
      U.uMirA.value = WMIRROR.amount * (1 - WMIRROR.rainDim * rn); U.uMirLo.value = WMIRROR.low; U.uMirR.value = WMIRROR.ripple; U.uMirRn.value = rn * WMIRROR.rainRipple;   /* rain adds finer, faster ripples */ const nt = typeof MODES !== 'undefined' && MODES.night !== undefined ? MODES.night : (typeof LIGHT !== 'undefined' && !LIGHT ? 1 : 0);
      U.uMirL.value = WMIRROR.lift * (1 + WMIRROR.nightLift * nt);   /* from under the sea the night glass reflects only dark water; lift it so the reflection reads as the boat */ U.uMirT.value = performance.now() / 1000;
      busy = false;
    } else if (!busy && scene === S && camera === cam) U.uMirA.value = 0;
    return render(scene, camera);
  };
})();
