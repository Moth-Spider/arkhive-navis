// 17 · moon look (alternative test, Ady 13 Dec 2026): a second look for the whole world, to compare with the current one. Key M switches between them; key J opens its panel.
// Starts on by itself with ?look=moon in the address. Nothing in the current look changes: every value here is the alternative's own, and switching back restores what was there.
// 1. glassy water: translucent, mirror-like (a reflection of the scene, the boat included), with the N / A glyphs of 13 laid over it as a faint layer (key N switches the glyphs off and on)
// 2. land as dark, grainy, matte rock (Yanartas and the session islands swap material; their shapes, collisions and the oars are untouched)
// 3. white lines on every silhouette and ridge (drawn after the scene, from its depth)
// 4. a giant pale sun low on the horizon, with its glow
// Second round (Ady, 13 Dec): lines on the islands only (not the boat); the water near land goes calm and dark instead of showing the rock under it
// (that also ends the flashing where the swell crossed the rock); waterfalls as tiny dots; no sky clouds and no cloud over unvisited islands while it is on.
// Only the aesthetic cues of Ady's reference picture are taken, none of its figures or objects.
const MOON={on:false,
  sky:'#1d2030',sunCol:'#eef0e6',sunAz:180,sunEl:8,sunSize:52,sunSides:28,sunGlow:.55,skyClouds:false,islandMist:false,
  water:'#3c404e',waterAlpha:.35,mirror:.8,ripple:.008,glyphs:true,glyphAlpha:.16,glyphCol:'#ffffff',bed:.12,shore:'#15171f',shoreFade:40,shoreLine:.2,dots:'#e8ecef',dotSize:2,
  rock:'#22242e',rockTop:'#3b3e4b',speck:'#8e9099',speckAmt:.4,speckSize:.22,grain:.18,rim:.35,deep:'#1a1c26',
  line:'#f4f5f0',lineW:1.4,lineSil:.035,lineRidge:.012,lineAmt:0,dust:'#eef0ee',dustEdge:1.1,dustTop:.45,dustGrain:1.2,dustSoft:1.6,film:.06,vignette:.35,res:1};
(function(){
  if(typeof surf==='undefined'||typeof R==='undefined')return;
  const DEF=Object.assign({},MOON);try{const o=JSON.parse(localStorage.getItem('navis-moon')||'{}');if((o.v||0)<2){delete o.res;delete o.ripple}if((o.v||0)<3)delete o.lineAmtObject.assign(MOON,o,{on:false})}catch(_){}   // v2 (13 Dec): sharper reflection and less ripple by default, so older saved values for those two are dropped
  const save=()=>{try{const o=Object.assign({},MOON,{v:3});delete o.on;localStorage.setItem('navis-moon',JSON.stringify(o))}catch(_){}};
  const C=h=>new THREE.Color(h);
  // render targets keep display colours, as the screen does (three r147 writes linear into a target unless it is marked like this)
  const mkRT=(depth)=>{const t=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType});t.texture.encoding=THREE.sRGBEncoding;t.isXRRenderTarget=true;
    if(depth){t.depthTexture=new THREE.DepthTexture(4,4);t.depthTexture.type=THREE.UnsignedIntType}return t};
  const rtMain=mkRT(true),rtRefl=mkRT(false);
  const rtLand=new THREE.WebGLRenderTarget(4,4);rtLand.depthTexture=new THREE.DepthTexture(4,4);rtLand.depthTexture.type=THREE.UnsignedIntType;   // the land alone, for its depth: where the lines go, and how far below the water the land is
  const LAND=7;   // the layer the land is drawn on in that pass

  // ---- 4. the sun: a many-sided disc with a soft glow, drawn first so everything stands in front of it; it follows the camera like the sky
  const sunMat=new THREE.ShaderMaterial({transparent:false,depthWrite:false,blending:THREE.AdditiveBlending,fog:false,
    uniforms:{uCol:{value:C(MOON.sunCol)},uGlow:{value:MOON.sunGlow}},
    vertexShader:'varying vec2 vU;void main(){vU=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 vU;uniform vec3 uCol;uniform float uGlow;void main(){float r=length(vU);float g=uGlow*exp(-(r-1.)*3.2)*step(1.,r);gl_FragColor=vec4(uCol*g,1.);}'});
  const discMat=new THREE.MeshBasicMaterial({color:C(MOON.sunCol),fog:false,depthWrite:false});
  const SUN=new THREE.Group();SUN.name='moon-sun';SUN.visible=false;S.add(SUN);
  const glow=new THREE.Mesh(new THREE.PlaneGeometry(6,6),sunMat);glow.renderOrder=-20;glow.frustumCulled=false;SUN.add(glow);
  let disc=null;const mkDisc=()=>{if(disc){SUN.remove(disc);disc.geometry.dispose()}disc=new THREE.Mesh(new THREE.CircleGeometry(1,Math.max(6,MOON.sunSides|0)),discMat);disc.renderOrder=-19;disc.frustumCulled=false;disc.position.z=.01;SUN.add(disc)};mkDisc();
  const sunDir=new THREE.Vector3();
  const sunStep=()=>{const az=MOON.sunAz*Math.PI/180,el=MOON.sunEl*Math.PI/180;sunDir.set(Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el));
    const D=30000,rad=D*Math.tan(MOON.sunSize*Math.PI/360);SUN.position.copy(cam.position).addScaledVector(sunDir,D);SUN.position.y=sunDir.y*D;   // its height is fixed, so it sits on the horizon whatever the camera does
    SUN.scale.setScalar(rad);SUN.lookAt(cam.position.x,0,cam.position.z)};

  // ---- 2. rock: dark and matte, lighter on its tops, speckled with pale grain, a thin rim of light at the edges
  const rockU={uBase:{value:C(MOON.rock)},uTop:{value:C(MOON.rockTop)},uSpeck:{value:C(MOON.speck)},uDeep:{value:C(MOON.deep)},uSpA:{value:MOON.speckAmt},uSpS:{value:MOON.speckSize},uGrain:{value:MOON.grain},uRim:{value:MOON.rim},uSun:{value:sunDir},uCamP:{value:cam.position},uClip:{value:0},uDust:{value:C(MOON.dust)},uDE:{value:MOON.dustEdge},uDT:{value:MOON.dustTop},uDG:{value:MOON.dustGrain},uDS:{value:MOON.dustSoft}};   // uClip: on while the reflection is drawn, so it never shows the land under the water
  const rockM=new THREE.ShaderMaterial({extensions:{derivatives:true},uniforms:rockU,side:THREE.DoubleSide,
    vertexShader:'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader:`varying vec3 w;uniform vec3 uBase,uTop,uSpeck,uDeep,uSun,uCamP;uniform float uSpA,uSpS,uGrain,uRim,uClip,uDE,uDT,uDG,uDS;uniform vec3 uDust;
     float h3(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
     float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
      return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
     float fb(vec3 p){return vn(p)*.55+vn(p*2.03)*.3+vn(p*4.1)*.15;}
     void main(){if(uClip>.5&&w.y<-.3)discard;vec3 n=normalize(cross(dFdx(w),dFdy(w)));vec3 V=normalize(uCamP-w);if(dot(n,V)<0.)n=-n;
      float up=clamp(n.y,0.,1.);
      vec3 col=mix(uBase,uTop,smoothstep(.55,.98,up)*.8);
      float px=length(fwidth(w));   // how much ground one pixel covers: grain finer than a pixel fades to its average, so it does not shimmer
      float sp=fb(w*uSpS);float s=smoothstep(.56,.64,sp)*uSpA*(.35+.65*up)*(1.-smoothstep(.6,2.4,px*uSpS*4.));col=mix(col,uSpeck,s);   // pale blotches, mostly on the flatter tops
      col*=1.+uGrain*(h3(floor(w*2.7))-.5)*(1.-smoothstep(.15,.5,px*2.7));   // fine grain
      col*=.85+.3*max(dot(n,uSun),0.);
      float rim=pow(1.-max(dot(n,V),0.),4.)*uRim;col+=rim*vec3(.9);
      // white dust (Ady, 13 Dec, in place of the hard white lines): a soft powdery layer, thickest towards the rock's edges as seen and on its tops, broken up by grain
      float edge=pow(1.-max(dot(n,V),0.),uDS);float cover=clamp(edge*uDE+smoothstep(.6,1.,up)*uDT,0.,1.);
      float dg=vn(w*uDG)*.6+vn(w*uDG*3.7)*.4;float fine=h3(floor(w*uDG*9.));float fz=1.-smoothstep(.2,.7,px*uDG*9.);   // fine powder fades where it would be finer than a pixel
      float d=smoothstep(1.-cover,1.-cover+.35,dg)*mix(.75,.55+.45*fine,fz);col=mix(col,uDust,clamp(d,0.,1.)*cover*1.2);
      col=mix(col,uDeep,smoothstep(0.,-40.,w.y));   // darker under the water
      gl_FragColor=vec4(col,1.);}`});
  const SWAP=new Map();   // mesh -> its own material, to give back
  const isLand=(m,inSess)=>m===islM||m===islU||(inSess&&m&&m.isMeshPhysicalMaterial&&m.attenuationDistance===150);
  const swapLand=()=>{S.traverse(o=>{if(!o.isMesh||SWAP.has(o))return;let p=o,inS=false;while(p){if(p.name==='session-islands'){inS=true;break}p=p.parent}
    const m=o.material;
    if(Array.isArray(m)){if(m.some(x=>isLand(x,inS))){SWAP.set(o,m);o.material=m.map(x=>isLand(x,inS)?rockM:x);o.layers.enable(LAND)}}   // the session islands carry a list of materials
    else if(isLand(m,inS)){SWAP.set(o,m);o.material=rockM;o.layers.enable(LAND)}})};
  const giveBack=()=>{SWAP.forEach((m,o)=>{const c=o.material;if(c===rockM||(Array.isArray(c)&&c.includes(rockM)))o.material=m;o.layers.disable(LAND)});SWAP.clear()};

  // ---- 1. the water: its own fragment shader for surf (the swell and the wake rings are the same as before)
  const chars=['N','/','A'],gc=64,gcv=document.createElement('canvas');gcv.width=gc*3;gcv.height=gc;
  {const x=gcv.getContext('2d');x.fillStyle='#000';x.fillRect(0,0,gcv.width,gc);x.fillStyle='#fff';x.font=`bold ${gc*.8}px monospace`;x.textAlign='center';x.textBaseline='middle';chars.forEach((ch,i)=>x.fillText(ch,i*gc+gc/2,gc/2+5))}
  const gTex=new THREE.CanvasTexture(gcv);gTex.minFilter=gTex.magFilter=THREE.LinearFilter;
  const M=surf.material,U=M.uniforms;
  Object.assign(U,{tRefl:{value:rtRefl.texture},uTexM:{value:new THREE.Matrix4()},uUseRefl:{value:1},uMirror:{value:MOON.mirror},uRipple:{value:MOON.ripple},
    uWater:{value:C(MOON.water)},uWAl:{value:MOON.waterAlpha},uGlyA:{value:MOON.glyphAlpha},uGlyC:{value:C(MOON.glyphCol)},tMoonG:{value:gTex},uMoonPh:{value:0},
    tLandD:{value:rtLand.depthTexture},uShoreOn:{value:0},uRes:{value:new THREE.Vector2(1,1)},uNF2:{value:new THREE.Vector2(cam.near,cam.far)},uShore:{value:C(MOON.shore)},uShoreF:{value:MOON.shoreFade},uShoreL:{value:MOON.shoreLine}});
  if(!U.uCell)U.uCell={value:2.75};
  const moonFrag=GL+`varying float vH;uniform vec3 uBG,uWater,uGlyC;uniform float uT,uCell,uMoonPh,uUseRefl,uMirror,uRipple,uWAl,uGlyA;uniform vec4 uW[6];uniform float uOm[6];uniform sampler2D tRefl,tMoonG,tLandD;uniform mat4 uTexM;uniform float uShoreOn,uShoreF,uShoreL;uniform vec2 uRes,uNF2;uniform vec3 uShore;
   float lin(float d){return uNF2.x*uNF2.y/(uNF2.y-d*(uNF2.y-uNF2.x));}uniform vec4 uRip[${RN}];
   float hs(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
   float wv(vec2 p){float w=sin(p.x*.05+uMoonPh)*cos(p.y*.05+uMoonPh*.8);w+=sin((p.x-p.y)*.03-uMoonPh*1.2)*.5;w+=cos((p.x+p.y)*.07+uMoonPh*.5)*.25;return clamp(w*.6,-1.,1.);}
   void main(){float dist=distance(w.xz,cam.xz);
    vec2 wp=w.xz,dw=vec2(0.);
    for(int i=0;i<${RN};i++){vec4 r=uRip[i];float age=uT-r.z;if(age<0.||age>${RLIFE.toFixed(1)}||r.w<=0.)continue;
      vec2 dv=wp-r.xy;float d=length(dv);float q=d-age*9.5-1.;float env=exp(-q*q/9.)*(1.-age/${RLIFE.toFixed(1)})*r.w/(1.+d*.12);
      dw+=dv/max(d,.3)*cos(q*1.3)*env*.85;}
    // the swell's own smooth slope (the same waves as the vertex shader), not the faceted one of its triangles, which made the reflection jump and flash
    vec2 sg=vec2(0.);for(int i=0;i<6;i++){float ph=uW[i].z*dot(uW[i].xy,w.xz)-uOm[i]*uT+float(i)*1.7;sg+=uW[i].w*uW[i].z*cos(ph)*uW[i].xy;}
    vec3 n=normalize(vec3(-sg.x,1.,-sg.y));
    vec3 V=normalize(cam-w);float fr=pow(1.-clamp(dot(n,V),0.,1.),5.);
    vec4 pr=uTexM*vec4(w.x,0.,w.z,1.);vec2 uv=pr.xy/pr.w+(n.xz*.6+dw*.05)*uRipple;
    vec3 refl=texture2D(tRefl,clamp(uv,.001,.999)).rgb;
    float m=mix(uMirror,1.,fr)*uUseRefl;
    vec3 col=mix(uWater,refl,m);
    // the N / A glyphs, faint, as a layer on the glass
    vec2 cw=(wp+dw)/uCell,g=floor(cw);float k=clamp((wv(g)+1.)*.5+hs(g)*.1-.05,0.,.99);vec2 lu=fract(cw);
    float t=texture2D(tMoonG,vec2((floor(k*3.)+lu.x)/3.,1.-lu.y)).r;float cpp=max(fwidth(cw.x),fwidth(cw.y));t=mix(.0,t,1.-smoothstep(.12,.35,cpp));
    float a=t*(.25+k*.75)*uGlyA*(1.-smoothstep(200.,900.,dist));
    col=mix(col,uGlyC,a);
    float al=clamp(mix(uWAl,1.,m)+a,0.,1.);
    // near land: the water goes calm and dark (no rock seen through it, no swell flickering over it), with a thin pale line where it meets the rock
    if(uShoreOn>.5){float dl=texture2D(tLandD,gl_FragCoord.xy/uRes).r;
      if(dl<.99999){float gap=lin(dl)-lin(gl_FragCoord.z);
        float k=1.-smoothstep(0.,uShoreF,gap);col=mix(col,mix(uShore,refl,m*.35),k);al=mix(al,1.,k);
        col=mix(col,vec3(.92),uShoreL*(1.-smoothstep(.0,.8,gap))*step(-.5,gap));}}
    gl_FragColor=vec4(col,al);}`;
  let otherFrag=null;   // whatever 13 left there (glyphs or grid), restored on switching back
  const useMoonWater=on=>{if(on){if(M.fragmentShader!==moonFrag){otherFrag=M.fragmentShader;M.fragmentShader=moonFrag;M.needsUpdate=true}M.depthWrite=true}
    else{if(M.fragmentShader===moonFrag&&otherFrag){M.fragmentShader=otherFrag;M.needsUpdate=true}M.depthWrite=false}};
  addEventListener('keydown',e=>{if(e.code==='KeyN'&&MOON.on&&!/INPUT|TEXTAREA|SELECT/.test((e.target||{}).tagName||'')){if(typeof WATER!=='undefined')WATER.on=!WATER.on;   /* 13 has just switched its own glyphs too: undo that, so the current look comes back as it was */
    MOON.glyphs=!MOON.glyphs;M.fragmentShader=moonFrag;M.needsUpdate=true;save();if(!pan.hidden)draw()}});

  // the mirror camera (as three's Reflector does it), for the plane y = 0; underwater things are clipped from the reflection
  const mir=new THREE.PerspectiveCamera(),clip=[new THREE.Plane(new THREE.Vector3(0,1,0),.5)],TM=U.uTexM.value;
  const vA=new THREE.Vector3(),vB=new THREE.Vector3(),vC=new THREE.Vector3(),rot=new THREE.Matrix4(),N0=new THREE.Vector3(0,1,0);
  const mirStep=()=>{vA.set(cam.position.x,0,cam.position.z);vB.setFromMatrixPosition(cam.matrixWorld);
    if(vB.y<=0)return false;
    rot.extractRotation(cam.matrixWorld);
    mir.position.set(vB.x,-vB.y,vB.z);
    vC.set(0,0,-1).applyMatrix4(rot).add(vB);vC.y=-vC.y;
    mir.up.set(0,1,0).applyMatrix4(rot).reflect(N0);mir.lookAt(vC);
    mir.near=cam.near;mir.far=cam.far;mir.updateMatrixWorld();mir.projectionMatrix.copy(cam.projectionMatrix);
    TM.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1);TM.multiply(mir.projectionMatrix).multiply(mir.matrixWorldInverse);return true};

  // ---- 3. lines and the finish: the scene is drawn into rtMain, then onto the screen with white lines where the depth breaks (silhouettes) or bends sharply (ridges)
  const postU={tCol:{value:rtMain.texture},tDep:{value:rtMain.depthTexture},tLand:{value:rtLand.depthTexture},uPx:{value:new THREE.Vector2()},uNF:{value:new THREE.Vector2(cam.near,cam.far)},
    uLine:{value:C(MOON.line)},uLW:{value:MOON.lineW},uSil:{value:MOON.lineSil},uRid:{value:MOON.lineRidge},uLA:{value:MOON.lineAmt},uFilm:{value:MOON.film},uVig:{value:MOON.vignette},uT:{value:0}};
  const post=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({uniforms:postU,depthTest:false,depthWrite:false,
    vertexShader:'varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`varying vec2 vU;uniform sampler2D tCol,tDep,tLand;uniform vec2 uPx,uNF;uniform vec3 uLine;uniform float uLW,uSil,uRid,uLA,uFilm,uVig,uT;
     float lg(float d){return log(uNF.x*uNF.y/(uNF.y-d*(uNF.y-uNF.x)));}
     float lz(vec2 u){return lg(texture2D(tLand,u).r);}
     float seen(vec2 u){float l=texture2D(tLand,u).r;return step(l,.99999)*step(lg(l)-.002,lg(texture2D(tDep,u).r));}   // land here, and nothing (the boat, an item) in front of it
     float hs(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
     void main(){vec3 col=texture2D(tCol,vU).rgb;
      vec2 o=uPx*uLW;float c=lz(vU),l=lz(vU-vec2(o.x,0.)),r=lz(vU+vec2(o.x,0.)),d=lz(vU-vec2(0.,o.y)),u=lz(vU+vec2(0.,o.y));
      // the nearest of the five samples decides: a line shows only if that land is in view
      vec2 nu=vU;float nz=c;if(l<nz){nz=l;nu=vU-vec2(o.x,0.);}if(r<nz){nz=r;nu=vU+vec2(o.x,0.);}if(d<nz){nz=d;nu=vU-vec2(0.,o.y);}if(u<nz){nz=u;nu=vU+vec2(0.,o.y);}
      float sil=max(max(abs(c-l),abs(c-r)),max(abs(c-d),abs(c-u)));
      float rid=max(abs(l+r-2.*c),abs(d+u-2.*c))*step(sil,uSil);
      float e=max(smoothstep(uSil,uSil*1.6,sil)*seen(nu),smoothstep(uRid,uRid*1.8,rid)*seen(vU));
      e*=1.-smoothstep(8.5,10.3,nz);   // no lines on the far horizon
      col=mix(col,uLine,clamp(e*uLA,0.,1.));
      col+=(hs(vU*913.+fract(uT)*37.)-.5)*uFilm;
      vec2 q=vU-.5;col*=1.-uVig*dot(q,q)*1.6;
      gl_FragColor=vec4(col,1.);}`}));
  post.frustumCulled=false;const postS=new THREE.Scene();postS.add(post);const postC=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
  const sz=new THREE.Vector2();
  const sizeRTs=()=>{R.getDrawingBufferSize(sz);if(rtMain.width!==sz.x||rtMain.height!==sz.y){rtMain.setSize(sz.x,sz.y);rtLand.setSize(sz.x,sz.y);postU.uPx.value.set(1/sz.x,1/sz.y);U.uRes.value.set(sz.x,sz.y)}
    const rw=Math.max(64,Math.round(sz.x*MOON.res)),rh=Math.max(64,Math.round(sz.y*MOON.res));if(rtRefl.width!==rw||rtRefl.height!==rh)rtRefl.setSize(rw,rh)};

  // the one place the scene is drawn (10, frame) goes through here: only the main camera, and only when the moon look is on, takes the longer way
  // the boat's glass reflects a cube camera (14) refreshed every few frames; three then remakes that map's blurred levels the next time a material uses it,
  // with renders of its own in the middle of whatever is being drawn. Inside the reflection pass that dropped the boat from the reflection one frame in four,
  // which was the flicker (Ady, 13 Dec). So the remake is done first, in a tiny render of its own, before our passes begin.
  const warmM=new THREE.MeshStandardMaterial({color:0}),warmS=new THREE.Scene(),warmRT=new THREE.WebGLRenderTarget(1,1);
  {const q=new THREE.Mesh(new THREE.PlaneGeometry(1,1),warmM);q.position.z=-.5;q.frustumCulled=false;warmS.add(q)}
  const envWarm=()=>{const m=(typeof hullM!=='undefined'&&hullM[0])||null,e=m&&m.envMap;if(!e||!e.isRenderTargetTexture||!e.needsPMREMUpdate)return;
    if(warmM.envMap!==e){warmM.envMap=e;warmM.needsUpdate=true}R.setRenderTarget(warmRT);_render(warmS,postC)};
  const _render=R.render.bind(R);let busy=false;
  R.render=function(scene,camera){
    if(!MOON.on||busy||scene!==S)return _render(scene,camera);
    if(camera!==cam){U.uUseRefl.value=0;const r=_render(scene,camera);U.uUseRefl.value=1;return r}   // the boat's cube camera: her glass sees the glyph water, not a second reflection
    busy=true;const prevRT=R.getRenderTarget();sizeRTs();sunStep();envWarm();
    if(mirStep()){const sv=surf.visible,bv=bed.visible;surf.visible=false;bed.visible=false;R.clippingPlanes=clip;rockU.uClip.value=1;R.setRenderTarget(rtRefl);R.clear();_render(scene,mir);R.clippingPlanes=[];rockU.uClip.value=0;surf.visible=sv;bed.visible=bv;U.uUseRefl.value=1}else U.uUseRefl.value=0;
    const lm=camera.layers.mask;camera.layers.set(LAND);R.setRenderTarget(rtLand);R.clear();_render(scene,camera);camera.layers.mask=lm;U.uNF2.value.set(camera.near,camera.far);
    U.uShoreOn.value=1;R.setRenderTarget(rtMain);R.clear();_render(scene,camera);U.uShoreOn.value=0;
    postU.uT.value+=.016;postU.uNF.value.set(camera.near,camera.far);R.setRenderTarget(prevRT);_render(postS,postC);busy=false};

  // ---- switching between the two looks
  let saved=null,tick=0;
  const apply=()=>{if(!MOON.on)return;
    S.background.set(MOON.sky);surfU.uBG.value.set(MOON.sky);U.uWater.value.set(MOON.water);U.uWAl.value=MOON.waterAlpha;U.uMirror.value=MOON.mirror;U.uRipple.value=MOON.ripple;
    U.uGlyA.value=MOON.glyphs?MOON.glyphAlpha:0;U.uGlyC.value.set(MOON.glyphCol);bedU.uLs.value=MOON.bed;
    sunMat.uniforms.uCol.value.set(MOON.sunCol);discMat.color.set(MOON.sunCol);sunMat.uniforms.uGlow.value=MOON.sunGlow;
    rockU.uBase.value.set(MOON.rock);rockU.uTop.value.set(MOON.rockTop);rockU.uSpeck.value.set(MOON.speck);rockU.uDeep.value.set(MOON.deep);rockU.uSpA.value=MOON.speckAmt;rockU.uSpS.value=MOON.speckSize;rockU.uGrain.value=MOON.grain;rockU.uRim.value=MOON.rim;rockU.uDust.value.set(MOON.dust);rockU.uDE.value=MOON.dustEdge;rockU.uDT.value=MOON.dustTop;rockU.uDG.value=MOON.dustGrain;rockU.uDS.value=MOON.dustSoft;
    postU.uLine.value.set(MOON.line);postU.uLW.value=MOON.lineW;postU.uSil.value=MOON.lineSil;postU.uRid.value=MOON.lineRidge;postU.uLA.value=MOON.lineAmt;postU.uFilm.value=MOON.film;postU.uVig.value=MOON.vignette;
    const cl=S.getObjectByName('sky-clouds');if(cl)cl.visible=!!MOON.skyClouds;   // Ady (13 Dec): no clouds in the sky for now, in this look
    if(typeof SESS!=='undefined'&&saved)SESS.hide=MOON.islandMist?saved.hide:false;   // the cloud over unvisited islands (11): off in this look unless asked for
    dotMat.color.set(MOON.dots);dotMat.size=MOON.dotSize;
    mistStep();U.uShore.value.set(MOON.shore);U.uShoreF.value=MOON.shoreFade;U.uShoreL.value=MOON.shoreLine};
  // waterfalls as tiny dots: each falls' crystals (11, an instanced mesh) are hidden and a dot drawn where each crystal is
  const dotMat=new THREE.PointsMaterial({color:C(MOON.dots),size:MOON.dotSize,sizeAttenuation:false,fog:false,depthWrite:false,transparent:true});
  const DOTS=new Map();const _m=new THREE.Matrix4(),_p=new THREE.Vector3();
  const isFalls=o=>o.isInstancedMesh&&o.geometry&&o.geometry.type==='OctahedronGeometry';
  const dotsFind=()=>S.traverse(o=>{if(isFalls(o)&&!DOTS.has(o)){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(o.count*3),3));
      const pt=new THREE.Points(g,dotMat);pt.frustumCulled=false;S.add(pt);DOTS.set(o,{pt})}});
  const dotsStep=()=>{DOTS.forEach((d,o)=>{if(!o.parent){S.remove(d.pt);d.pt.geometry.dispose();DOTS.delete(o);return}
      o.visible=false;
      const a=d.pt.geometry.attributes.position;for(let i=0;i<o.count;i++){o.getMatrixAt(i,_m);_p.setFromMatrixPosition(_m).applyMatrix4(o.matrixWorld);a.setXYZ(i,_p.x,_p.y,_p.z)}a.needsUpdate=true})};
  // the cloud over unvisited islands (11, soft sprites) fades slowly; in this look it is hidden at once, sprite by sprite, and shown again on switching back
  const MIST=new Set();
  const mistStep=()=>{const g=S.getObjectByName('session-islands');if(!g)return;g.traverse(o=>{if(o.isSprite&&o.material.blending!==THREE.AdditiveBlending){if(!MOON.islandMist){if(o.visible){o.visible=false;MIST.add(o)}}else if(MIST.has(o)){o.visible=true;MIST.delete(o)}}})};
  const mistOff=()=>{MIST.forEach(o=>o.visible=true);MIST.clear()};
  const dotsOff=()=>{DOTS.forEach((d,o)=>{o.visible=true;S.remove(d.pt);d.pt.geometry.dispose()});DOTS.clear()};
  const setLook=on=>{if(on===MOON.on)return;
    if(on){saved={bg:S.background.clone(),uBG:surfU.uBG.value.clone(),ls:bedU.uLs.value,filter:cv.style.filter,hide:typeof SESS!=='undefined'?SESS.hide:true};
      MOON.on=true;SUN.visible=true;swapLand();useMoonWater(true);cv.style.filter='';apply()}
    else{MOON.on=false;SUN.visible=false;giveBack();useMoonWater(false);dotsOff();mistOff();U.uUseRefl.value=1;{const cl=S.getObjectByName('sky-clouds');if(cl)cl.visible=true}if(typeof SESS!=='undefined'&&saved)SESS.hide=saved.hide;
      if(typeof applyTheme==='function')applyTheme(LIGHT);else if(saved){S.background.copy(saved.bg);surfU.uBG.value.copy(saved.uBG);bedU.uLs.value=saved.ls;cv.style.filter=saved.filter}}
    document.documentElement.dataset.look=on?'moon':'';if(!pan.hidden)draw()};
  // the theme switch (day/night) and the colour panel set their own colours; while the moon look is on, ours win
  if(typeof applyTheme==='function'){const _t=applyTheme;applyTheme=function(l){_t(l);if(MOON.on){cv.style.filter='';apply()}}}
  (function step(){requestAnimationFrame(step);if(!MOON.on)return;U.uMoonPh.value=U.uPh?U.uPh.value:U.uMoonPh.value+.016;
    if(M.fragmentShader!==moonFrag)useMoonWater(true);if(tick++%60===0){swapLand();dotsFind();mistStep()}dotsStep();   // islands rebuilt from a dev panel get the rock too
    rockU.uCamP.value=cam.position})();

  // ---- the panel (key J): every value, "copy values" to lock them later, as with the other panels
  const F=[['look',null,'h','sky and sun'],['sky','sky','color'],['sunCol','sun','color'],['sunAz','sun direction (degrees)','range',0,360,1],['sunEl','sun height (degrees)','range',-5,40,.5],['sunSize','sun size (degrees across)','range',4,70,.5],['sunSides','sun sides','range',6,96,1],['sunGlow','sun glow','range',0,2,.01],['skyClouds','clouds in the sky','check'],['islandMist','cloud over unvisited islands','check'],
    ['water',null,'h','water'],['water','water colour','color'],['waterAlpha','see-through (low is clearer)','range',0,1,.01],['mirror','mirror','range',0,1,.01],['ripple','ripple in the reflection','range',0,.06,.001],['glyphs','N / A letters (key N)','check'],['glyphAlpha','letters strength','range',0,1,.01],['glyphCol','letters colour','color'],['bed','sea-bed grid','range',0,1,.01],['shore','water near land','color'],['shoreFade','calm water reaches (depth)','range',0,150,1],['shoreLine','line where water meets rock','range',0,1,.01],['dots','waterfall dots','color'],['dotSize','waterfall dot size (pixels)','range',1,6,.5],['res','reflection sharpness','range',.25,1,.05],
    ['rock',null,'h','rock'],['rock','rock','color'],['rockTop','rock tops','color'],['speck','pale grain','color'],['speckAmt','pale grain amount','range',0,1,.01],['speckSize','pale grain size','range',.01,.4,.005],['grain','fine grain','range',0,1,.01],['rim','edge light','range',0,1.5,.01],['dust','white dust','color'],['dustEdge','dust towards the edges','range',0,1.5,.01],['dustTop','dust on the tops','range',0,1,.01],['dustGrain','dust grain size (low is bigger)','range',.2,6,.05],['dustSoft','dust edge softness (high is narrower)','range',.5,8,.1],['deep','rock under water','color'],
    ['line',null,'h','lines and finish'],['line','line colour','color'],['lineW','line width','range',.5,4,.1],['lineSil','silhouette lines (low is more)','range',.005,.2,.001],['lineRidge','ridge lines (low is more)','range',.002,.08,.001],['lineAmt','hard white lines (off: dust instead)','range',0,1,.01],['film','film grain','range',0,.2,.005],['vignette','dark corners','range',0,1,.01]];
  const pan=document.createElement('div');pan.id='moon-panel';pan.hidden=true;pan.setAttribute('role','dialog');pan.setAttribute('aria-label','moon look panel');
  pan.style.cssText='position:fixed;left:12px;top:60px;z-index:30;background:rgba(14,16,24,.9);color:#eee;font:12px/1.5 system-ui,sans-serif;padding:10px 12px;border-radius:8px;max-height:80vh;overflow:auto;width:260px';
  function draw(){pan.innerHTML=`<div style="display:flex;justify-content:space-between;align-items:center"><strong>moon look (test)</strong><button data-x aria-label="close">×</button></div>
    <label style="display:block;margin:6px 0"><input type="checkbox" data-on ${MOON.on?'checked':''}> on (key M)</label>`+
    F.map(([k,l,t,a,b,s])=>{const v=MOON[k];if(t==='h')return `<h3 style="font-size:11px;margin:10px 0 2px;opacity:.7;font-weight:600">${a}</h3>`;
      if(t==='color')return `<label style="display:flex;justify-content:space-between;margin:3px 0">${l}<input type="color" data-k="${k}" value="${v}"></label>`;
      if(t==='range')return `<label style="display:block;margin:3px 0">${l} <output>${v}</output><input type="range" min="${a}" max="${b}" step="${s}" data-k="${k}" value="${v}" style="width:100%"></label>`;
      return `<label style="display:block;margin:3px 0"><input type="checkbox" data-k="${k}" ${v?'checked':''}> ${l}</label>`}).join('')+
    `<div style="margin-top:8px;display:flex;gap:6px"><button data-copy>copy values</button><button data-reset>reset</button></div>`}
  pan.addEventListener('input',e=>{const t=e.target;if(t.dataset.on!==undefined){setLook(t.checked);return}const k=t.dataset.k;if(!k)return;
    MOON[k]=t.type==='checkbox'?t.checked:t.type==='range'?+t.value:t.value;if(t.type==='range'&&t.previousElementSibling)t.previousElementSibling.textContent=t.value;
    if(k==='sunSides')mkDisc();save();apply()});
  pan.addEventListener('click',e=>{const t=e.target;if(t.dataset.x!==undefined)pan.hidden=true;
    if(t.dataset.copy!==undefined){const o=Object.assign({},MOON);delete o.on;const s=JSON.stringify(o,null,1);(navigator.clipboard?navigator.clipboard.writeText(s):Promise.reject()).then(()=>{t.textContent='copied'},()=>{console.log(s);t.textContent='in console'})}
    if(t.dataset.reset!==undefined){Object.assign(MOON,DEF,{on:MOON.on});mkDisc();save();apply();draw()}});
  document.body.appendChild(pan);
  const typing=e=>/INPUT|TEXTAREA|SELECT/.test((e.target||{}).tagName||'')||e.metaKey||e.ctrlKey;
  addEventListener('keydown',e=>{if(typing(e))return;if(e.code==='KeyM')setLook(!MOON.on);
    if(e.code==='KeyJ'){pan.hidden=!pan.hidden;if(!pan.hidden){draw();pan.querySelector('input').focus()}}});
  if(/[?&]look=moon\b/.test(location.search)||window.MOON_START)setLook(true);   // MOON_START: set by a preview copy that should open in this look
})();
