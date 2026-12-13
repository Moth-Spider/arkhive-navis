// 21 · semi-glassy water (Ady, 13 Dec 2026: "a semi-glassy effect on the water, it actually reflects the boat a little bit")
// The boat alone is drawn from a camera mirrored under the sea (layer 5, half resolution, only what is above the water), and the
// water's shader (either look, 01 or 13) mixes that picture in faintly, stronger at low angles (Fresnel), rippled by the swell.
// WMIRROR.amount 0 turns it off. Islands are not mirrored (keeps it light and avoids the old "layer over everything" problem).
const WMIRROR = { on: true, amount: 0.45, low: 0.4, lift: 1.5, ripple: 0.012, res: 0.5 };
(function () {
  if (typeof surf === 'undefined' || typeof R === 'undefined') return;
  const L = 5, M = surf.material;
  const rt = new THREE.WebGLRenderTarget(256, 256, { depthBuffer: true }), rtM = new THREE.WebGLRenderTarget(256, 256, { depthBuffer: true });
  const maskM = new THREE.MeshBasicMaterial({ color: 0xffffff });   // second pass: where the boat is, so only the boat shows in the water
  const mc = new THREE.PerspectiveCamera(); mc.layers.set(L);
  const texM = new THREE.Matrix4(), bias = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
  const U = { tMir: { value: rt.texture }, tMirM: { value: rtM.texture }, uMirM: { value: texM }, uMirA: { value: 0 }, uMirLo: { value: WMIRROR.low }, uMirR: { value: WMIRROR.ripple }, uMirL: { value: WMIRROR.lift } };
  Object.assign(M.uniforms, U); WMIRROR.rt = rt; WMIRROR.cam = mc;
  const MARK = '/*wmirror*/';
  const patchShader = () => {
    const f = M.fragmentShader; if (f.indexOf(MARK) >= 0) return;
    const i = f.lastIndexOf('gl_FragColor=vec4(col,al);'); if (i < 0) return;
    M.fragmentShader = MARK + 'uniform sampler2D tMir,tMirM;uniform mat4 uMirM;uniform float uMirA,uMirLo,uMirR,uMirL;\n' + f.slice(0, i) +
      '{vec4 mp=uMirM*vec4(w,1.);vec2 muv=mp.xy/mp.w;muv+=vec2(sin(w.x*.21+w.z*.07),cos(w.z*.19-w.x*.05))*uMirR;' +
      'vec4 mr=texture2D(tMir,muv);mr.a=texture2D(tMirM,muv).r;float cv=abs(normalize(cam-w).y);float fr=mix(uMirLo,1.,pow(1.-cv,3.));' +
      'float k=mr.a*uMirA*fr*(1.-smoothstep(150.,600.,distance(w.xz,cam.xz)));col=mix(col,mr.rgb*uMirL+.03,k);al=max(al,k);}' + f.slice(i);
    M.needsUpdate = true;
  };
  const tagBoat = () => { if (typeof boat === 'undefined' || !boat) return false; boat.traverse(o => o.layers.enable(L)); return true; };
  [typeof sun !== 'undefined' && sun, typeof hemi !== 'undefined' && hemi].forEach(l => l && l.layers.enable(L));
  const clip = [new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.3)], tgt = new THREE.Vector3(), dir = new THREE.Vector3(), sz = new THREE.Vector2();
  let tagged = 0, busy = false;
  const render = R.render.bind(R);
  R.render = function (scene, camera) {
    if (!busy && scene === S && camera === cam && WMIRROR.on && WMIRROR.amount > 0) {
      busy = true;
      if (tagged++ % 10 === 0) tagBoat();   // the boat model loads late and its parts can change in the customiser
      patchShader();
      R.getSize(sz); const w = Math.max(64, Math.round(sz.x * WMIRROR.res)), h = Math.max(64, Math.round(sz.y * WMIRROR.res));
      if (rt.width !== w || rt.height !== h) { rt.setSize(w, h); rtM.setSize(w, h); }
      cam.updateMatrixWorld(); cam.getWorldDirection(dir);
      mc.fov = cam.fov; mc.aspect = cam.aspect; mc.near = cam.near; mc.far = cam.far; mc.updateProjectionMatrix();
      mc.position.set(cam.position.x, -cam.position.y, cam.position.z);
      tgt.copy(cam.position).add(dir); tgt.y = -tgt.y; mc.up.set(0, -1, 0); mc.lookAt(tgt); mc.updateMatrixWorld();
      texM.copy(bias).multiply(mc.projectionMatrix).multiply(mc.matrixWorldInverse);
      const bg = scene.background, oc = R.getClearColor(new THREE.Color()), oa = R.getClearAlpha(), cp = R.clippingPlanes, ort = R.getRenderTarget(), sv = surf.visible;
      surf.visible = false; R.clippingPlanes = clip;
      R.setRenderTarget(rt); R.clear(); render(scene, mc);   /* the boat as seen from under the sea, with the sky behind it so its glass has something to show */
      scene.background = null; R.setClearColor(0x000000, 1); const om = scene.overrideMaterial; scene.overrideMaterial = maskM;
      R.setRenderTarget(rtM); R.clear(); render(scene, mc); scene.overrideMaterial = om;
      R.setRenderTarget(ort); R.clippingPlanes = cp; R.setClearColor(oc, oa); scene.background = bg; surf.visible = sv;
      U.uMirA.value = WMIRROR.amount; U.uMirLo.value = WMIRROR.low; U.uMirR.value = WMIRROR.ripple; U.uMirL.value = WMIRROR.lift;
      busy = false;
    } else if (!busy && scene === S && camera === cam) U.uMirA.value = 0;
    return render(scene, camera);
  };
})();
