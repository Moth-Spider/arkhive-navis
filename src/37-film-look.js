// 37 · film look (test, Gabe 17 Dec 2026): a third look for the whole world, to compare with the current one and the moon look (17).
// Key F switches it on and off, Shift+F opens its panel, "Film look" is in the menu, and ?look=film in the address (or film.html) starts in it.
// The world, the islands, the boat, the controls and every screen are the same; only how they are drawn changes, and switching back gives
// everything back as it was. Nothing in the other looks is edited: land materials, lights and the other skies are lent for the length of one
// drawing and returned straight after it.
// What it draws, after a reference film of a misty green lake (only its mood is taken, none of its objects):
// 1. a hazy sky with a low sun, soft cloud and far hills in the mist
// 2. deep green water: small ripples, the sun's glitter, a mirror of the land and the boat, clear shallows by the shore, foam on the rock and in the wake
// 3. land as rock, moss and grass (the same shapes and collisions; nothing is moved), with caustics under the water
// 4. trees, bushes, reeds and shore stones on the session islands (not on Yanartas, where Ady took the grove away). They are drawn only: the boat
//    and the oars meet the same rock as before, so the three foundations are untouched
// 5. haze with distance, a soft bloom, a film grade, grain and dark corners
const FILM={on:false,light:'morning',water:'green',grade:'storm',
  sunAz:205,grain:.35,bloom:.35,vignette:.5,haze:1,hills:true,trees:true,reeds:true,clouds:.5,exposure:1,res:.5,boatShine:2.2,boatGlow:.38};
(function(){
  if(typeof surf==='undefined'||typeof R==='undefined'||typeof THREE==='undefined')return;
  const DEF=Object.assign({},FILM);try{Object.assign(FILM,JSON.parse(localStorage.getItem('navis-film')||'{}'),{on:false})}catch(_){}
  const save=()=>{try{const o=Object.assign({},FILM);delete o.on;localStorage.setItem('navis-film',JSON.stringify(o))}catch(_){}};
  const C=h=>new THREE.Color(h).convertSRGBToLinear();   // every colour here is worked in linear light and turned into screen colours at the very end

  // ---- the moods. light: the sky, the sun and the haze. water: the basin's colours. grade: the film finish
  const LIGHTS={
    morning:{zen:'#4f7696',hor:'#c5d2d2',haze:'#b4c3bf',sun:'#fff0d4',sunI:3.4,el:27,amb:.62,gnd:'#3d4a38',fog:.00042,cloud:1},
    overcast:{zen:'#7f8b92',hor:'#bcc4c5',haze:'#aab4b4',sun:'#eef2f2',sunI:1.2,el:42,amb:.95,gnd:'#454b44',fog:.00075,cloud:1.9},
    dusk:{zen:'#33456a',hor:'#e2ae86',haze:'#c29f8a',sun:'#ffac6a',sunI:3.2,el:8,amb:.5,gnd:'#3a3440',fog:.0005,cloud:1.1}};
  const WATERS={
    green:{deep:'#04160f',scat:'#1d5a34',shal:'#58c08e'},
    blue:{deep:'#041421',scat:'#1b4c66',shal:'#5cc0c6'},
    slate:{deep:'#0a0f12',scat:'#34474a',shal:'#8fb0a8'}};
  const GRADES={storm:{sat:.8,con:1.14,tint:[.96,1.02,.99],lift:[.012,.02,.018]},natural:{sat:1,con:1.04,tint:[1,1,1],lift:[0,0,0]},warm:{sat:.92,con:1.1,tint:[1.05,1,.93],lift:[.02,.012,.006]}};

  // ---- shared pieces of shader
  const NOISE=`
   float h3(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
   float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
   float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
   float vn2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
   float fb(vec3 p){return vn(p)*.55+vn(p*2.03)*.3+vn(p*4.1)*.15;}
   float fb2(vec2 p){return vn2(p)*.5+vn2(p*2.02+7.1)*.27+vn2(p*4.07+3.3)*.15+vn2(p*8.1+1.7)*.08;}`;
  // the light's uniforms, one set shared by every film material
  const LU={uSunD:{value:new THREE.Vector3(0,1,0)},uSunC:{value:new THREE.Color()},uSunI:{value:1},uZen:{value:new THREE.Color()},uHor:{value:new THREE.Color()},uHaze:{value:new THREE.Color()},
    uGnd:{value:new THREE.Color()},uAmb:{value:.6},uFT:{value:0},uClip:{value:0},uCamP:{value:new THREE.Vector3()},uDeep:{value:new THREE.Color()},uScat:{value:new THREE.Color()},uShal:{value:new THREE.Color()}};
  const LGL='uniform vec3 uSunD,uSunC,uZen,uHor,uHaze,uGnd,uCamP,uDeep,uScat,uShal;uniform float uSunI,uAmb,uFT,uClip;'+
   // the colour of the haze in a direction: paler and warmer towards the sun
   'vec3 fFog(vec3 d){vec2 a=normalize(d.xz+vec2(1e-5));float s=max(dot(a,normalize(uSunD.xz)),0.);return uHaze+uSunC*uSunI*(pow(s,5.)*.05+pow(s,30.)*.07);}';

  // ---- 1. the sky: a dome that follows the camera
  const skyU=Object.assign({uCloud:{value:.5},uHills:{value:1}},LU);
  const dome=new THREE.Mesh(new THREE.SphereGeometry(30000,48,24),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:skyU,
    vertexShader:'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:NOISE+LGL+`varying vec3 vD;uniform float uCloud,uHills;
     void main(){vec3 d=normalize(vD);float y=d.y;vec3 fog=fFog(d);
      vec3 sky=mix(uHor,uZen,pow(clamp(y,0.,1.),.5));float s=max(dot(d,uSunD),0.);
      sky+=uSunC*uSunI*(pow(s,10.)*.05+pow(s,90.)*.22);
      vec2 cp=d.xz/(max(y,0.)+.16)*1.5+uFT*vec2(.0035,.0018);float c=fb2(cp)*.62+fb2(cp*2.6+3.)*.38;
      float th=1.-clamp(uCloud,0.,2.)*.42;float cov=smoothstep(th,th+.3,c)*smoothstep(.0,.14,y);
      vec3 cc=mix(uHor*.8,vec3(.92)+uSunC*uSunI*.16*(.4+pow(s,3.)),smoothstep(th,th+.5,c));
      sky=mix(sky,cc,cov*.9);
      sky+=uSunC*uSunI*10.*smoothstep(.99945,.9998,s)*(1.-cov*.85);
      vec3 col=mix(fog,sky,smoothstep(-.02,.26,y));
      // far hills in the mist, two ridges, the nearer one darker
      if(uHills>.5){vec2 q=normalize(d.xz+vec2(1e-5));
       float h1=.03+.085*fb2(q*2.6+7.3)+.02*fb2(q*11.+1.);float h2b=.012+.07*pow(fb2(q*3.7+21.7),1.4)+.012*fb2(q*17.+5.);
       vec3 m1=mix(vec3(.10,.15,.14),fog,.86),m2=mix(vec3(.06,.10,.08),fog,.7);
       col=mix(col,m1,smoothstep(h1+.004,h1-.004,y));col=mix(col,m2,smoothstep(h2b+.003,h2b-.003,y));
       col=mix(col,fog,smoothstep(.03,-.004,y)*.9);}
      if(y<0.)col=fog;
      gl_FragColor=vec4(col,1.);}`}));
  dome.name='film-sky';dome.renderOrder=-45;dome.frustumCulled=false;dome.visible=false;S.add(dome);

  // ---- 3. land: rock on the steep, moss and grass on the flat, pale sand and wet rock at the water, caustics below it
  const LAND=8;   // the layer the land is drawn on for its depth (how far below the water it lies)
  const landFrag=NOISE+LGL+`varying vec3 w;varying vec3 vN;
     void main(){if(uClip>.5&&w.y<-.3)discard;
      vec3 g=normalize(cross(dFdx(w),dFdy(w)));if(dot(g,uCamP-w)<0.)g=-g;vec3 n=normalize(vN);if(dot(n,g)<0.)n=-n;n=normalize(mix(g,n,.75));
      float up=n.y;float n1=fb(w*.03),n2=fb(w*.19+11.),n3=vn(w*1.25);
      float px=length(fwidth(w));float near=1.-smoothstep(.4,2.5,px);
      vec3 bn=normalize(n+vec3(0.,.4,0.)+(vec3(fb(w*.45+3.1),fb(w*.45+9.7),fb(w*.45+17.3))-.5)*.8*near);   // leaning a little to the sky softens the flat faces of the coarser rock
      float strata=sin(w.y*.5+n1*9.)*.5+.5;
      vec3 rock=mix(vec3(.10,.10,.095),vec3(.26,.25,.225),n2*.5+.5*vn(w*vec3(.5,2.2,.5)));rock*=.72+.4*strata;rock*=.8+.4*mix(.5,vn(w*vec3(1.7,5.,1.7)),near);rock=mix(rock,vec3(.045,.045,.04),smoothstep(.5,.72,fb(w*vec3(.09,.02,.09)+40.))*.65);
      float moss=smoothstep(.2,.6,up+(n1-.5)*.6)*smoothstep(.4,.66,n2)*.8*smoothstep(.3,1.5,w.y);rock=mix(rock,vec3(.035,.075,.02),moss);
      vec3 grass=mix(vec3(.016,.042,.010),vec3(.055,.095,.022),n2);grass=mix(grass,vec3(.10,.10,.035),smoothstep(.5,.8,n1)*.5);grass*=.65+.7*mix(.5,n3*.6+.4*vn(w*4.3),near);
      float gm=smoothstep(.5,.82,up+(n2-.5)*.45+(n1-.5)*.25)*smoothstep(.6,4.5,w.y+(n1-.5)*4.);
      vec3 alb=mix(rock,grass,gm);
      vec3 sand=vec3(.30,.26,.17)*(.75+.5*n2);float flat_=smoothstep(.62,.88,up);
      float sh=1.-smoothstep(.1,2.4,w.y+(n3-.5)*1.4);alb=mix(alb,mix(rock*.5,sand*.8,flat_),sh);
      float nl=max(dot(bn,uSunD)+.18,0.)/1.18;float back=max(dot(bn,-uSunD),0.);
      vec3 amb=mix(uGnd*1.2,uZen*.9+uHor*.5,.5+.5*bn.y)*uAmb*1.5;
      vec3 col=alb*(uSunC*uSunI*nl+amb+uHor*.25*back);
      if(w.y<0.){float d=-w.y;vec3 ua=mix(rock*.7,sand,flat_);
       float a=vn(vec3(w.xz*.6,uFT*.55)),b=vn(vec3(w.xz*.6+7.3,uFT*.47+3.));float ca=smoothstep(.2,.0,abs(a-b))*near*.16*exp(-d*.12);
       col=ua*(uSunC*uSunI*(nl*.55+ca*1.1*max(up,0.))+amb*.7);
       vec3 tr=exp(-d*vec3(.11,.04,.07));col=col*tr+uScat*.5*(1.-tr.g)*exp(-d*.03)+uDeep*(1.-exp(-d*.03));}
      gl_FragColor=vec4(col,1.);}`;
  const landVert='varying vec3 w;varying vec3 vN;void main(){vec4 p=vec4(position,1.);\n#ifdef USE_INSTANCING\np=instanceMatrix*p;\n#endif\np=modelMatrix*p;w=p.xyz;vec3 n=normal;\n#ifdef USE_INSTANCING\nn=mat3(instanceMatrix)*n;\n#endif\nvN=normalize(mat3(modelMatrix)*n);gl_Position=projectionMatrix*viewMatrix*p;}';
  const mkLand=far=>{const m=new THREE.ShaderMaterial({extensions:{derivatives:true},uniforms:LU,side:THREE.DoubleSide,vertexShader:landVert,fragmentShader:landFrag});
    if(far){m.polygonOffset=true;m.polygonOffsetFactor=2;m.polygonOffsetUnits=4}return m};   // a far stand-in sits behind the full island where they overlap, as in 11
  const landM=mkLand(false),landF=mkLand(true);
  const depthM=new THREE.MeshBasicMaterial({side:THREE.DoubleSide});   // for the depth-only picture of the land

  // which meshes are land: Yanartas (05), each session island's terrain, roof and arch stones, and the far stand-ins (11)
  let LANDS=[],OVER=[],TERR=[];
  const shown=o=>{while(o){if(!o.visible)return false;o=o.parent}return true};   // an island kept ready but not on show has no growth drawn
  const scan=()=>{LANDS=[];OVER=[];TERR=[];
    if(typeof islMeshes!=='undefined')islMeshes.forEach(o=>LANDS.push({o,far:false}));
    const G=S.getObjectByName('session-islands');if(!G)return;
    G.traverse(o=>{if(!o.isMesh||o.isInstancedMesh)return;if(o.userData.lookOverlay){OVER.push(o);return}
      const ge=o.geometry;if(!ge||!ge.attributes.position)return;const ico=ge.type==='IcosahedronGeometry';if(ge.attributes.uv&&!ico)return;
      let p=o.parent,far=false,ok=false;while(p&&p!==G){if(p.name==='session-proxies'){far=true;ok=true}if(p.name==='session-hot')ok=true;p=p.parent}if(!ok)return;
      if(!ico&&ge.attributes.position.count<200)return;
      LANDS.push({o,far});o.layers.enable(LAND);if(!far&&Array.isArray(o.material)&&shown(o))TERR.push(o)})};
  const lend=()=>{for(const e of LANDS){const o=e.o;e.m=o.material;e.v=o.visible;
      if(e.far){const mm=Array.isArray(e.m)?e.m[0]:e.m,u=mm&&mm.userData&&mm.userData.uCut;if(u&&u.value>.5)o.visible=false}   // a stand-in that is dissolving away as the full island arrives
      o.material=e.far?landF:landM;o.layers.enable(LAND)}
    for(const o of OVER){o.userData.fv=o.visible;o.visible=false}};
  const giveBack=()=>{for(const e of LANDS){if(e.m!==undefined){e.o.material=e.m;e.o.visible=e.v;e.m=undefined}}for(const o of OVER){if(o.userData.fv!==undefined){o.visible=o.userData.fv;o.userData.fv=undefined}}};

  // ---- 4. growth: trees, bushes, reeds and shore stones, set on the land's own triangles so nothing floats
  const VEG=new THREE.Group();VEG.name='film-growth';VEG.visible=false;S.add(VEG);
  const leafU=Object.assign({},LU);
  const leafM=new THREE.ShaderMaterial({extensions:{derivatives:true},uniforms:leafU,side:THREE.DoubleSide,
    vertexShader:'varying vec3 w;varying vec3 vN;varying vec3 vC;varying float vY;uniform float uFT;void main(){vY=position.y;vec4 p=instanceMatrix*vec4(position,1.);p=modelMatrix*p;'+
      'p.x+=sin(uFT*.9+p.z*.07+p.y*.11)*.25*(.5+vY);p.z+=cos(uFT*.7+p.x*.06)*.2*(.5+vY);w=p.xyz;vN=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*normal);\n#ifdef USE_INSTANCING_COLOR\nvC=instanceColor;\n#else\nvC=vec3(1.);\n#endif\ngl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader:NOISE+LGL+`varying vec3 w;varying vec3 vN;varying vec3 vC;varying float vY;
     void main(){if(uClip>.5&&w.y<.2)discard;vec3 V=uCamP-w;float cd=length(V);V/=cd;vec3 n=normalize(vN);float face=gl_FrontFacing?1.:-1.;
      float px=length(fwidth(w));float near=1.-smoothstep(.25,1.6,px);
      // leaves: the crown is a shell with holes in it (finer than a pixel they close up, so far trees are solid and do not shimmer), ragged at its outline
      float nz=vn(w*.55)*.6+vn(w*1.3)*.4;float lf=vn(w*1.25)*.6+vn(w*3.1+3.)*.4;float edge=1.-abs(dot(n,V));
      if(lf<(.4+(edge-.55)*.45)*near)discard;if(edge+(nz-.5)*1.2*near>.95)discard;
      if(cd<26.&&h2(gl_FragCoord.xy)>cd/26.)discard;   // a crown right in front of the camera thins away instead of filling the view
      vec3 bn=normalize(n*face+(vec3(vn(w*2.9+2.),vn(w*2.9+8.),vn(w*2.9+15.))-.5)*1.5*near);
      vec3 alb=vC*(.5+.8*nz)*(.7+.6*lf);alb=mix(alb,alb*vec3(1.25,1.1,.5),smoothstep(.62,.9,vn(w*.21+5.))*.5);
      float nl=max(dot(bn,uSunD)+.3,0.)/1.3;float thru=pow(max(dot(-V,uSunD),0.),2.)*.5;
      float under=(.35+.65*smoothstep(-.7,.8,vY))*(face>0.?1.:.7);
      vec3 amb=mix(uGnd*1.2,uZen*.9+uHor*.5,.5+.5*bn.y)*uAmb*1.5*under;
      vec3 col=alb*(uSunC*uSunI*(nl*under+thru*under)+amb);
      gl_FragColor=vec4(col,1.);}`});
  const barkM=new THREE.ShaderMaterial({uniforms:LU,
    vertexShader:'varying vec3 w;varying vec3 vN;void main(){vec4 p=modelMatrix*instanceMatrix*vec4(position,1.);w=p.xyz;vN=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader:NOISE+LGL+'varying vec3 w;varying vec3 vN;void main(){if(uClip>.5&&w.y<.2)discard;vec3 n=normalize(vN);float k=vn(w*vec3(2.,.35,2.));vec3 alb=mix(vec3(.018,.016,.013),vec3(.07,.06,.05),k);'+
      'vec3 col=alb*(uSunC*uSunI*max(dot(n,uSunD),0.)+mix(uGnd,uZen,.5+.5*n.y)*uAmb*.8);gl_FragColor=vec4(col,1.);}'});
  const reedM=new THREE.ShaderMaterial({uniforms:LU,side:THREE.DoubleSide,
    vertexShader:'varying vec3 w;varying float vY;varying vec3 vC;uniform float uFT;void main(){vY=position.y;vec4 p=modelMatrix*instanceMatrix*vec4(position,1.);float s=vY*vY;'+
      'p.x+=(sin(uFT*1.3+p.x*.21+p.z*.17)+.5*sin(uFT*2.1+p.z*.4))*.55*s;p.z+=cos(uFT*1.1+p.z*.19)*.4*s;w=p.xyz;\n#ifdef USE_INSTANCING_COLOR\nvC=instanceColor;\n#else\nvC=vec3(1.);\n#endif\ngl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader:LGL+'varying vec3 w;varying float vY;varying vec3 vC;void main(){if(uClip>.5&&w.y<.2)discard;vec3 alb=vC*mix(vec3(.03,.07,.015),vec3(.2,.27,.07),vY);'+
      'vec3 col=alb*(uSunC*uSunI*(.35+.4*vY)+(uZen*.8+uHor*.3)*uAmb*(.4+.6*vY));gl_FragColor=vec4(col,1.);}'});
  const hsh=(a,b)=>{let x=Math.sin(a*127.1+b*311.7)*43758.5453;return x-Math.floor(x)};
  // shapes, each made once: a lumpy crown, a trunk, a tuft of blades, a stone
  const lumpy=(r,det,amt,seed)=>{const ge=new THREE.IcosahedronGeometry(r,det),p=ge.attributes.position;
    for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=1+amt*(hsh(Math.round(x*50)+seed,Math.round(y*50)+Math.round(z*50)*3.1)-.5)*2;p.setXYZ(i,x*k,y*k,z*k)}
    // an icosahedron's corners are stored once per face, so the same corner is moved the same way each time (the rounding above); its normal is the direction from the middle
    ge.computeVertexNormals();const n=ge.attributes.normal;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),l=Math.hypot(x,y,z)||1;n.setXYZ(i,x/l,y/l,z/l)}return ge};
  const crownG=lumpy(1,1,.22,1),stoneG=lumpy(1,1,.28,5);
  const trunkG=new THREE.CylinderGeometry(.55,1,1,6,1,true);trunkG.translate(0,.5,0);
  const tuftG=(()=>{const N=9,pos=[];for(let i=0;i<N;i++){const a=i/N*6.283+hsh(i,3)*.8,r=.12+.5*hsh(i,7),lean=.25+.5*hsh(i,11),h=.55+.45*hsh(i,13),wd=.05+.03*hsh(i,17);
      const bx=Math.cos(a)*r*.4,bz=Math.sin(a)*r*.4,tx=bx+Math.cos(a)*lean,tz=bz+Math.sin(a)*lean,px=-Math.sin(a)*wd,pz=Math.cos(a)*wd;
      pos.push(bx-px,0,bz-pz,bx+px,0,bz+pz,tx,h,tz)}
    const ge=new THREE.BufferGeometry();ge.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));return ge})();
  // one island's growth: placed from its terrain mesh (its own corners and their slopes), remade if the island is rebuilt at a finer grain
  const GROW=new Map();   // terrain mesh -> {id, group}
  const _m=new THREE.Matrix4(),_q=new THREE.Quaternion(),_s=new THREE.Vector3(),_p=new THREE.Vector3(),_e=new THREE.Euler(),_c=new THREE.Color(),_v=new THREE.Vector3(),_n=new THREE.Vector3(),_nm=new THREE.Matrix3();
  const grow=mesh=>{const ge=mesh.geometry,P=ge.attributes.position,Nn=ge.attributes.normal;if(!Nn)return null;mesh.updateMatrixWorld();const mw=mesh.matrixWorld;_nm.getNormalMatrix(mw);
    const seed=Math.round(mesh.position.x*.37+mesh.position.z*.11);
    const tree=[],bush=[],reed=[],stone=[];
    const gnd=typeof sessGround==='function'?sessGround:null,wet=(x,z,r)=>{if(!gnd)return false;for(let k=0;k<6;k++){const a=k*1.047;if(gnd(x+Math.cos(a)*r,z+Math.sin(a)*r)<1.2)return true}return false};   // is there water within r: trees stand back from the channel, so no crown hangs in the way of the boat or the camera
    for(let i=0;i<P.count;i++){_v.fromBufferAttribute(P,i).applyMatrix4(mw);_n.fromBufferAttribute(Nn,i).applyMatrix3(_nm).normalize();const y=_v.y,up=_n.y,r=hsh(i+seed,seed*.7+3);
      if(y>5&&up>.8&&r<.5)tree.push(_v.x,y,_v.z);else if(y>2.2&&up>.66&&r<.8)bush.push(_v.x,y,_v.z);
      if(y>-.9&&y<2.6&&up>.72)reed.push(_v.x,y,_v.z);if(y>-2.5&&y<3&&up>.35&&up<.93&&r>.86)stone.push(_v.x,y,_v.z)}
    const pick=(a,max,f)=>{const n=a.length/3;if(!n)return;let st=7919;while(n%st===0)st+=2;let got=0;for(let i=0,j=Math.floor(hsh(seed,n)*n);i<n&&got<max;i++,j=(j+st)%n)if(f(a[j*3],a[j*3+1],a[j*3+2],j)!==false)got++};   // candidates are taken in a scattered order (a long stride through the list), so a few hundred spread over the whole island, not along one edge
    const g=new THREE.Group();const sph=new THREE.Sphere();{ge.computeBoundingSphere();sph.copy(ge.boundingSphere).applyMatrix4(mw);sph.radius+=80}
    const inst=(geo,mat,n)=>{const im=new THREE.InstancedMesh(geo,mat,Math.max(1,n));im.count=0;im.geometry=geo.clone();im.geometry.boundingSphere=sph.clone();im.userData.own=true;g.add(im);return im};   // each has the island's own bounds, so it is skipped when the island is out of view
    const put=(im,x,y,z,sx,sy,sz,ry,rx,rz,col)=>{_e.set(rx||0,ry,rz||0);_q.setFromEuler(_e);_m.compose(_p.set(x,y,z),_q,_s.set(sx,sy,sz));im.setMatrixAt(im.count,_m);if(col)im.setColorAt(im.count,col);im.count++};
    if(FILM.trees){const T=190,crown=inst(crownG,leafM,T*8+700),trunk=inst(trunkG,barkM,T);
      pick(tree,T,(x,y,z,j)=>{const a=hsh(j,seed+1),b=hsh(j,seed+2),c=hsh(j,seed+3);const H=24+30*a*a+8*b,rad=H*(.3+.12*b);if(wet(x,z,rad*.8+9))return false;
        const lx=(b-.5)*H*.14,lz=(c-.5)*H*.14;put(trunk,x,y-1.5,z,H*.03+.45,H*.6,H*.03+.45,a*6.28,lz*.012,-lx*.012);
        const hue=.21+.1*c,L=.075+.05*a,sat=.5-.22*b,cy=y+H*.68,flat=.62+.2*c;
        for(let k=0;k<8;k++){const u=hsh(j,k+9),v=hsh(j,k+20),an=k*2.4+a*6.28,el=k?(.15+.75*u)*(k%3===0?-.35:1):1.2,rr=rad*(k?.38+.26*v:.55);
          const ox=k?Math.cos(an)*Math.cos(el)*rad*.72:0,oz=k?Math.sin(an)*Math.cos(el)*rad*.72:0,oy=k?Math.sin(el)*rad*.5*flat:rad*.3;
          _c.setHSL(hue+.03*(v-.5),sat,L*(.75+.5*u)).convertSRGBToLinear().multiplyScalar(2.4);
          put(crown,x+lx+ox,cy+oy,z+lz+oz,rr,rr*(.7+.2*u),rr,an,u*.5,v*.5,_c)}});
      pick(bush,340,(x,y,z,j)=>{const a=hsh(j,seed+5),b=hsh(j,seed+6);const r=2.6+5.5*a*a;if(wet(x,z,r+5))return false;_c.setHSL(.2+.09*b,.42-.15*a,.085+.05*b).convertSRGBToLinear().multiplyScalar(2.4);
        put(crown,x,y+r*.2,z,r*(1+.5*b),r*.6,r*(1+.5*(1-b)),a*6.28,0,0,_c);if(b>.45)put(crown,x+(a-.5)*r*1.6,y+r*.1,z+(b-.7)*r*2.2,r*.7,r*.45,r*.75,b*6.28,0,0,_c)});
      crown.instanceMatrix.needsUpdate=true;trunk.instanceMatrix.needsUpdate=true;if(crown.instanceColor)crown.instanceColor.needsUpdate=true}
    if(FILM.reeds){const tuft=inst(tuftG,reedM,2600),st=inst(stoneG,landM,170);
      pick(reed,2600,(x,y,z,j)=>{const a=hsh(j,seed+7),b=hsh(j,seed+8);const s=y<.6?4.5+5*a:2.2+3*a;_c.setHSL(.2+.08*b,.5,.5).convertSRGBToLinear();
        put(tuft,x+(a-.5)*2.4,y-.3,z+(b-.5)*2.4,s*.8,s,s*.8,a*6.28,0,0,_c)});
      pick(stone,170,(x,y,z,j)=>{const a=hsh(j,seed+11),b=hsh(j,seed+12);const s=1.2+4.2*a*a;put(st,x,y-s*.25,z,s*(1+.6*b),s*(.55+.3*a),s*(1+.6*(1-b)),a*6.28,b*.5,a*.4)});
      tuft.instanceMatrix.needsUpdate=true;st.instanceMatrix.needsUpdate=true;if(tuft.instanceColor)tuft.instanceColor.needsUpdate=true}
    return g};
  const dropGrow=e=>{VEG.remove(e.group);e.group.traverse(o=>{if(o.isInstancedMesh){o.geometry.dispose();o.dispose()}})};
  const growStep=()=>{const want=FILM.trees||FILM.reeds;
    GROW.forEach((e,mesh)=>{if(!want||TERR.indexOf(mesh)<0||!mesh.parent){dropGrow(e);GROW.delete(mesh)}});if(!want)return;
    for(const mesh of TERR){const id=mesh.geometry.uuid+'|'+mesh.geometry.attributes.position.count+'|'+FILM.trees+FILM.reeds,e=GROW.get(mesh);
      if(e&&e.id===id)continue;if(e)dropGrow(e);const g=grow(mesh);if(!g)continue;VEG.add(g);GROW.set(mesh,{id,group:g});break}};   // one island a turn, so a frame is never held up by two

  // ---- 2. the water: surf's own swell and wake rings, with a new surface
  const M=surf.material,U=M.uniforms,FMARK='/*film-water*/';
  const mkRT=(depth)=>{const t=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,depthBuffer:true});if(depth){t.depthTexture=new THREE.DepthTexture(4,4);t.depthTexture.type=THREE.UnsignedIntType}return t};
  const rtMain=mkRT(true),rtRefl=mkRT(false);
  const rtLand=new THREE.WebGLRenderTarget(4,4);rtLand.depthTexture=new THREE.DepthTexture(4,4);rtLand.depthTexture.type=THREE.UnsignedIntType;
  Object.assign(U,{tFR:{value:rtRefl.texture},tFD:{value:rtLand.depthTexture},uFM:{value:new THREE.Matrix4()},uFUse:{value:0},uFShore:{value:0},uFRes:{value:new THREE.Vector2(1,1)},uFNF:{value:new THREE.Vector2(cam.near,cam.far)}},
    {uSunD:LU.uSunD,uSunC:LU.uSunC,uSunI:LU.uSunI,uZen:LU.uZen,uHor:LU.uHor,uHaze:LU.uHaze,uGnd:LU.uGnd,uAmb:LU.uAmb,uFT:LU.uFT,uClip:LU.uClip,uCamP:LU.uCamP,uDeep:LU.uDeep,uScat:LU.uScat,uShal:LU.uShal});
  const filmFrag=FMARK+GL+NOISE+LGL+`varying float vH;uniform float uT;uniform vec4 uW[6];uniform float uOm[6];uniform vec4 uRip[${RN}];uniform sampler2D tFR,tFD;uniform mat4 uFM;uniform float uFUse,uFShore;uniform vec2 uFRes,uFNF;
   float lin(float d){return uFNF.x*uFNF.y/(uFNF.y-d*(uFNF.y-uFNF.x));}
   // value noise with its slope, for the small ripples
   vec3 nd(vec2 p){vec2 i=floor(p),f=fract(p);vec2 u=f*f*(3.-2.*f),du=6.*f*(1.-f);float a=h2(i),b=h2(i+vec2(1,0)),c=h2(i+vec2(0,1)),d=h2(i+vec2(1,1));
    return vec3(a+(b-a)*u.x+(c-a)*u.y+(a-b-c+d)*u.x*u.y,du*(vec2(b-a,c-a)+(a-b-c+d)*u.yx));}
   vec2 rip(vec2 p,float t,float px){vec2 g=vec2(0.);float a=1.,f=1.;mat2 r=mat2(.8,.6,-.6,.8);
    for(int i=0;i<5;i++){float k=1.-smoothstep(.35,1.4,px*f);if(k>0.){vec3 n=nd(p*f+t*vec2(.31,.17)*sqrt(f)+float(i)*13.7);g+=n.yz*a*k;}p=r*p;f*=1.9;a*=.62;}return g;}
   void main(){float dist=distance(w.xz,cam.xz);vec2 wp=w.xz;float px=length(fwidth(w.xz));
    // the wake: each ring bends the surface and leaves a little foam
    vec2 wv=vec2(0.);float gl=0.;
    for(int i=0;i<${RN};i++){vec4 r=uRip[i];float age=uT-r.z;if(age<0.||age>${RLIFE.toFixed(1)}||r.w<=0.)continue;
      vec2 dv=wp-r.xy;float d=length(dv);float q=d-age*9.5-1.;float env=exp(-q*q/9.)*(1.-age/${RLIFE.toFixed(1)})*r.w/(1.+d*.12);
      float ph=cos(q*1.3);wv+=dv/max(d,.3)*ph*env*.85;gl+=env*(.5+.5*ph);}
    // the swell's own slope, then two layers of small ripples crossing it
    vec2 sg=vec2(0.);for(int i=0;i<6;i++){float ph=uW[i].z*dot(uW[i].xy,wp)-uOm[i]*uT+float(i)*1.7;sg+=uW[i].w*uW[i].z*cos(ph)*uW[i].xy;}
    vec2 dg=rip(wp*.2,uT*.9,px*.2)*.55+rip(wp*.05+31.,-uT*.35,px*.05)*.2;
    vec3 n=normalize(vec3(-sg.x-dg.x*.34-wv.x*.5,1.,-sg.y-dg.y*.34-wv.y*.5));
    vec3 V=normalize(cam-w);float nv=clamp(dot(n,V),0.,1.);float fr=.02+.98*pow(1.-nv,5.);fr=min(fr,.9);
    // what the water mirrors: the land and the boat from the mirrored camera, bent by the ripples; the plain sky where there is no picture
    vec3 rd=reflect(-V,n);rd.y=abs(rd.y);vec3 sky=mix(mix(uHor,uZen,pow(rd.y,.5)),fFog(rd),smoothstep(.25,0.,rd.y));
    vec3 refl=sky;if(uFUse>.5){vec4 pr=uFM*vec4(w.x,0.,w.z,1.);vec2 uv=pr.xy/pr.w+n.xz*.045/(1.+dist*.004);refl=texture2D(tFR,clamp(uv,.002,.998)).rgb;}
    // the sun on the water: a tight glint close by, widening to a glitter path far off
    vec3 H=normalize(V+uSunD);float rough=mix(.035,.16,smoothstep(.2,3.,px));float nh=max(dot(n,H),0.);
    float sp=exp((nh*nh-1.)/(rough*rough*nh*nh+1e-5))/(3.1416*rough*rough*4.)*.5;
    float patch_=.55+.45*smoothstep(.3,.7,fb2(wp*.006+uT*.004));   // slow drifting patches of calmer, darker water
    vec3 body=uDeep+uScat*(.24+.42*max(dot(n,uSunD),0.)*patch_)*(uSunI*.3+uAmb*.4);
    vec3 col=mix(body,refl,fr)+uSunC*uSunI*min(sp,7.)*patch_*step(0.,uSunD.y);
    float al=1.;
    // near land: clear shallows that show the bed, then a line of foam against the rock
    float foam=0.;
    if(uFShore>.5){float dl=texture2D(tFD,gl_FragCoord.xy/uFRes).r;
      if(dl<.99999){float gap=max(lin(dl)-lin(gl_FragCoord.z),0.);float tr=exp(-gap*.05);
        col=mix(col,mix(body,uShal*(uSunI*.25+uAmb*.5),.5)*(1.-fr)+refl*fr+uSunC*uSunI*min(sp,7.)*patch_,tr*.6);al=1.-tr*.86*(1.-fr);
        float fn=fb2(wp*.35+vec2(uT*.12,-uT*.07));float band=sin(gap*1.1-uT*1.4+fn*5.)*.5+.5;
        foam=smoothstep(2.6,.0,gap+fn*2.2-band*.7)*smoothstep(.3,.75,fn+.25*band)*step(.02,gap);}}
    float wf=fb2(wp*.55-uT*.1);foam=max(foam,smoothstep(.45,1.2,gl*(.2+1.3*wf))*.6);
    foam*=1.-smoothstep(600.,1500.,dist);
    vec3 fc=vec3(.86,.9,.88)*(uSunC*uSunI*.32+(uZen*.6+uHor*.5)*uAmb);col=mix(col,fc,foam);al=max(al,foam);
    gl_FragColor=vec4(col,al);}`;
  let otherFrag=null;
  const mine=()=>M.fragmentShader.indexOf(FMARK)>=0;
  const useFilmWater=on=>{if(on){if(!mine()){otherFrag=M.fragmentShader;M.fragmentShader=filmFrag;M.needsUpdate=true}M.depthWrite=true}
    else{if(mine()&&otherFrag){M.fragmentShader=otherFrag;M.needsUpdate=true}M.depthWrite=false}};

  // the mirror camera for the still sea level (as three's Reflector does it)
  const mir=new THREE.PerspectiveCamera(),TM=U.uFM.value,vA=new THREE.Vector3(),vB=new THREE.Vector3(),vC=new THREE.Vector3(),rot=new THREE.Matrix4(),N0=new THREE.Vector3(0,1,0);
  const mirStep=()=>{vB.setFromMatrixPosition(cam.matrixWorld);if(vB.y<=0)return false;rot.extractRotation(cam.matrixWorld);mir.position.set(vB.x,-vB.y,vB.z);
    vC.set(0,0,-1).applyMatrix4(rot).add(vB);vC.y=-vC.y;mir.up.set(0,1,0).applyMatrix4(rot).reflect(N0);mir.lookAt(vC);mir.near=cam.near;mir.far=cam.far;mir.updateMatrixWorld();mir.projectionMatrix.copy(cam.projectionMatrix);
    TM.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1);TM.multiply(mir.projectionMatrix).multiply(mir.matrixWorldInverse);return true};

  // ---- 5. the finish: haze from the depth of each point, bloom, grade, grain
  const quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2));quad.frustumCulled=false;const postS=new THREE.Scene();postS.add(quad);const postC=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
  const rtB1=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,depthBuffer:false}),rtB2=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,depthBuffer:false});
  const PV='varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}';
  const brightM=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{tCol:{value:rtMain.texture},uPx:{value:new THREE.Vector2()}},vertexShader:PV,
    fragmentShader:'varying vec2 vU;uniform sampler2D tCol;uniform vec2 uPx;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(mod(float(i),2.)-.5,floor(float(i)/2.)-.5)*2.;c+=min(texture2D(tCol,vU+o*uPx).rgb,vec3(8.));}c*=.25;'+
      'float l=dot(c,vec3(.3,.6,.1));gl_FragColor=vec4(c*smoothstep(1.1,3.5,l),1.);}'});
  const blurM=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{tCol:{value:null},uDir:{value:new THREE.Vector2()}},vertexShader:PV,
    fragmentShader:'varying vec2 vU;uniform sampler2D tCol;uniform vec2 uDir;void main(){vec3 c=texture2D(tCol,vU).rgb;float n=1.;for(int i=1;i<9;i++){float f=float(i);float k=exp(-f*f/22.);c+=(texture2D(tCol,vU+uDir*(f*1.4-.2)).rgb+texture2D(tCol,vU-uDir*(f*1.4-.2)).rgb)*k;n+=2.*k;}gl_FragColor=vec4(c/n,1.);}'});
  const postU=Object.assign({tCol:{value:rtMain.texture},tDep:{value:rtMain.depthTexture},tBloom:{value:rtB1.texture},uPI:{value:new THREE.Matrix4()},uCW:{value:new THREE.Matrix4()},
    uFog:{value:.0004},uBloom:{value:.7},uGrain:{value:.5},uVig:{value:.5},uExp:{value:1},uSat:{value:.8},uCon:{value:1.1},uTint:{value:new THREE.Vector3(1,1,1)},uLift:{value:new THREE.Vector3()},uSeed:{value:0}},LU);
  const postM=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:postU,vertexShader:PV,
    fragmentShader:LGL+`varying vec2 vU;uniform sampler2D tCol,tDep,tBloom;uniform mat4 uPI,uCW;uniform float uFog,uBloom,uGrain,uVig,uExp,uSat,uCon,uSeed;uniform vec3 uTint,uLift;
     float hs(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
     vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
     void main(){vec2 q=vU-.5;vec3 col=texture2D(tCol,vU).rgb;float d=texture2D(tDep,vU).r;
      if(d<.999999){vec4 v=uPI*vec4(vU*2.-1.,d*2.-1.,1.);v/=v.w;vec3 wp=(uCW*v).xyz;vec3 ray=wp-uCamP;float dist=length(ray);
       // haze: thicker low over the water, thinner up the hillsides, and never quite hiding the far shore
       float f=1.-exp(-pow(dist*uFog,1.15));f*=mix(1.,.55,smoothstep(0.,350.,wp.y));f=min(f,.985);
       float mist=(1.-exp(-dist*uFog*2.2))*exp(-max(wp.y,0.)*.03)*.35;
       col=mix(col,fFog(ray),clamp(f+mist*(1.-f),0.,1.));}
      col+=texture2D(tBloom,vU).rgb*uBloom;
      col=aces(col*uExp*.9);
      float l=dot(col,vec3(.299,.587,.114));col=mix(vec3(l),col,uSat);col=(col-.5)*uCon+.5;col=col*uTint+uLift*(1.-l);
      col*=1.-uVig*dot(q,q)*1.5;
      col=pow(clamp(col,0.,1.),vec3(1./2.2));
      col+=(hs(vU*913.+uSeed)-.5)*.07*uGrain;
      gl_FragColor=vec4(col,1.);}`});
  const sz=new THREE.Vector2();
  const sizeRTs=()=>{R.getDrawingBufferSize(sz);if(rtMain.width!==sz.x||rtMain.height!==sz.y){rtMain.setSize(sz.x,sz.y);rtLand.setSize(sz.x,sz.y);U.uFRes.value.set(sz.x,sz.y);
      const bw=Math.max(32,sz.x>>2),bh=Math.max(32,sz.y>>2);rtB1.setSize(bw,bh);rtB2.setSize(bw,bh);brightM.uniforms.uPx.value.set(1/sz.x,1/sz.y)}
    const rw=Math.max(64,Math.round(sz.x*FILM.res)),rh=Math.max(64,Math.round(sz.y*FILM.res));if(rtRefl.width!==rw||rtRefl.height!==rh)rtRefl.setSize(rw,rh)};

  // ---- the lights and skies of the other looks are put aside for one drawing and given back after it
  const HIDE=['sky-dome','stars','cloud-sheet','sky-clouds','moon-sun'];let hid=[],hidAt=-1,L0=null,B0=null;const GL0=[];const bgK=new THREE.Color();const sunV=new THREE.Vector3();
  const borrow=()=>{if(hidAt<0||tick-hidAt>90){hid=HIDE.map(n=>S.getObjectByName(n)).filter(Boolean);hidAt=tick}
    hid.forEach(o=>{o.userData.fv=o.visible;o.visible=false});
    B0={bg:bgK.copy(surfU.uBG.value),ls:bedU.uLs.value};surfU.uBG.value.copy(LU.uScat.value).multiplyScalar(.55*(LU.uSunI.value*.3+LU.uAmb.value*.4)).add(LU.uDeep.value);bedU.uLs.value=0;   /* the sea bed (01) becomes plain deep water: three shows only solid things through the boat's glass, and the sea itself is not one, so this is what her hull lets through */
    L0={sp:sunV.copy(sun.position),sc:sun.color.getHex(),si:sun.intensity,hc:hemi.color.getHex(),hg:hemi.groundColor.getHex(),hi:hemi.intensity,bg:S.background};
    sun.position.copy(LU.uSunD.value).multiplyScalar(300);sun.color.copy(LU.uSunC.value);sun.intensity=LU.uSunI.value*.85;hemi.color.copy(LU.uZen.value).lerp(LU.uHor.value,.4);hemi.groundColor.copy(LU.uGnd.value);hemi.intensity=LU.uAmb.value*1.6;S.background=null;
    // the boat's glass: on a pale sea it shows by what it lets through; on this dark water it would be a black shape, so for this drawing its glass
    // mirrors the sky more and holds a little of its own colour as light (her shape, parts and chosen colours are untouched)
    GL0.length=0;const gm=[].concat(typeof hullM!=='undefined'?hullM:[],typeof ropeM!=='undefined'?ropeM:[],typeof boxMs!=='undefined'?boxMs:[]);
    for(const m of gm){GL0.push(m,m.envMapIntensity,m.emissive.getHex(),m.emissiveIntensity);m.envMapIntensity*=FILM.boatShine;m.emissive.copy(m.color);m.emissiveIntensity=FILM.boatGlow}
    lend()};
  const restore=()=>{giveBack();for(let i=0;i<GL0.length;i+=4){const m=GL0[i];m.envMapIntensity=GL0[i+1];m.emissive.setHex(GL0[i+2]);m.emissiveIntensity=GL0[i+3]}GL0.length=0;hid.forEach(o=>{o.visible=o.userData.fv});if(B0){surfU.uBG.value.copy(B0.bg);bedU.uLs.value=B0.ls;B0=null}
    if(L0){sun.position.copy(L0.sp);sun.color.setHex(L0.sc);sun.intensity=L0.si;hemi.color.setHex(L0.hc);hemi.groundColor.setHex(L0.hg);hemi.intensity=L0.hi;S.background=L0.bg;L0=null}};
  const away=()=>(window.ISLAND_LAB&&ISLAND_LAB.godMode)||(typeof SAT!=='undefined'&&SAT.on);   // the maps from above keep their own drawing

  const _render=R.render.bind(R);let busy=false,tick=0;const cc=new THREE.Color();
  R.render=function(scene,camera){
    if(!FILM.on||busy||scene!==S||away())return _render(scene,camera);
    busy=true;const prevRT=R.getRenderTarget(),ca=R.getClearAlpha();R.getClearColor(cc);R.setClearColor(0x000000,1);
    try{borrow();camera.getWorldPosition(dome.position);dome.scale.setScalar(Math.min(1,camera.far*.9/30000));   /* the boat's little mirror camera (14) sees only 6000 far, so the dome comes in to meet it */
      if(camera!==cam){U.uFUse.value=0;_render(scene,camera)}   // the boat's own little mirror (14) sees the film sky and water too
      else{sizeRTs();LU.uCamP.value.copy(cam.position);
        if(mirStep()){const sv=surf.visible,vv=VEG.visible;surf.visible=false;LU.uClip.value=1;R.setRenderTarget(rtRefl);R.clear();_render(scene,mir);LU.uClip.value=0;surf.visible=sv;U.uFUse.value=1}else U.uFUse.value=0;
        {const lm=camera.layers.mask,om=scene.overrideMaterial;camera.layers.set(LAND);scene.overrideMaterial=depthM;R.setRenderTarget(rtLand);R.clear();_render(scene,camera);scene.overrideMaterial=om;camera.layers.mask=lm}
        U.uFNF.value.set(camera.near,camera.far);U.uFShore.value=1;R.setRenderTarget(rtMain);R.clear();_render(scene,camera);U.uFShore.value=0;
        quad.material=brightM;R.setRenderTarget(rtB1);_render(postS,postC);
        blurM.uniforms.tCol.value=rtB1.texture;blurM.uniforms.uDir.value.set(1/rtB1.width,0);quad.material=blurM;R.setRenderTarget(rtB2);_render(postS,postC);
        blurM.uniforms.tCol.value=rtB2.texture;blurM.uniforms.uDir.value.set(0,1/rtB1.height);R.setRenderTarget(rtB1);_render(postS,postC);
        postU.uPI.value.copy(camera.projectionMatrixInverse);postU.uCW.value.copy(camera.matrixWorld);postU.uSeed.value=(tick*.618)%1;
        quad.material=postM;R.setRenderTarget(prevRT);_render(postS,postC)}
    }finally{restore();R.setRenderTarget(prevRT);R.setClearColor(cc,ca);busy=false}};

  // ---- values into uniforms
  const apply=()=>{const Lt=LIGHTS[FILM.light]||LIGHTS.morning,W=WATERS[FILM.water]||WATERS.green,Gd=GRADES[FILM.grade]||GRADES.storm;
    const az=FILM.sunAz*Math.PI/180,el=Lt.el*Math.PI/180;LU.uSunD.value.set(Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el));
    LU.uSunC.value.copy(C(Lt.sun));LU.uSunI.value=Lt.sunI;LU.uZen.value.copy(C(Lt.zen));LU.uHor.value.copy(C(Lt.hor));LU.uHaze.value.copy(C(Lt.haze));LU.uGnd.value.copy(C(Lt.gnd));LU.uAmb.value=Lt.amb;
    LU.uDeep.value.copy(C(W.deep));LU.uScat.value.copy(C(W.scat));LU.uShal.value.copy(C(W.shal));
    skyU.uCloud.value=FILM.clouds*Lt.cloud;skyU.uHills.value=FILM.hills?1:0;
    postU.uFog.value=Lt.fog*FILM.haze;postU.uBloom.value=FILM.bloom;postU.uGrain.value=FILM.grain;postU.uVig.value=FILM.vignette;postU.uExp.value=FILM.exposure;
    postU.uSat.value=Gd.sat;postU.uCon.value=Gd.con;postU.uTint.value.fromArray(Gd.tint);postU.uLift.value.fromArray(Gd.lift)};

  // ---- switching
  let saved=null;
  const setLook=on=>{on=!!on;if(on===FILM.on)return;
    if(on){if(typeof MOON!=='undefined'&&MOON.on)dispatchEvent(new KeyboardEvent('keydown',{code:'KeyM'}));   // one alternative look at a time
      saved={filter:cv.style.filter,mirror:typeof WMIRROR!=='undefined'?WMIRROR.on:null};if(typeof WMIRROR!=='undefined')WMIRROR.on=false;   // this water mirrors the boat itself
      FILM.on=true;dome.visible=true;VEG.visible=true;cv.style.filter='';useFilmWater(true);apply();scan()}
    else{FILM.on=false;dome.visible=false;VEG.visible=false;useFilmWater(false);U.uFUse.value=0;if(saved){cv.style.filter=saved.filter;if(saved.mirror!==null)WMIRROR.on=saved.mirror}
      GROW.forEach(dropGrow);GROW.clear()}
    document.documentElement.dataset.look=on?'film':'';if(mb){mb.setAttribute('aria-pressed',on?'true':'false');mb.querySelector('.v').textContent=on?'On':'Off'}if(!pan.hidden)draw()};
  FILM.set=setLook;FILM.apply=apply;
  let t0=performance.now();
  (function step(now){requestAnimationFrame(step);if(!FILM.on)return;LU.uFT.value+=Math.min(.1,((now||0)-t0)/1000);t0=now||0;
    const aw=away();if(aw){if(mine())useFilmWater(false)}else if(!mine())useFilmWater(true);dome.visible=VEG.visible=!aw;if(cv.style.filter)cv.style.filter='';   // the maps from above get the sea they were drawn for
    if(tick++%6===0){scan();growStep()}})(t0);

  // ---- the panel (Shift+F), in the manner of the other looks' panels
  const F=[['light','light','pick',Object.keys(LIGHTS)],['water','water','pick',Object.keys(WATERS)],['grade','grade','pick',Object.keys(GRADES)],
    ['sunAz','sun direction (degrees)','range',0,360,1],['clouds','cloud','range',0,1,.01],['haze','haze','range',0,3,.05],['hills','far hills in the mist','check'],['trees','trees and bushes','check'],['reeds','reeds and shore stones','check'],
    ['boatShine','sky in the boat\'s glass','range',.5,4,.05],['boatGlow','light held in the boat\'s glass','range',0,2,.01],['exposure','exposure','range',.4,2,.01],['bloom','bloom','range',0,2,.01],['grain','film grain','range',0,1,.01],['vignette','dark corners','range',0,1,.01],['res','mirror sharpness','range',.25,1,.05]];
  const pan=document.createElement('div');pan.id='film-panel';pan.hidden=true;pan.setAttribute('role','dialog');pan.setAttribute('aria-label','film look panel');
  pan.style.cssText='position:fixed;left:12px;top:60px;z-index:30;background:rgba(10,14,12,.9);color:#eee;font:12px/1.5 system-ui,sans-serif;padding:10px 12px;border-radius:8px;max-height:80vh;overflow:auto;width:250px';
  function draw(){pan.innerHTML=`<div style="display:flex;justify-content:space-between;align-items:center"><strong>film look (test)</strong><button data-x aria-label="close">×</button></div>
    <label style="display:block;margin:6px 0"><input type="checkbox" data-on ${FILM.on?'checked':''}> on (key F)</label>`+
    F.map(([k,l,t,a,b,s])=>{const v=FILM[k];
      if(t==='pick')return `<label style="display:flex;justify-content:space-between;margin:3px 0">${l}<select data-k="${k}">${a.map(o=>`<option ${o===v?'selected':''}>${o}</option>`).join('')}</select></label>`;
      if(t==='range')return `<label style="display:block;margin:3px 0">${l} <output>${v}</output><input type="range" min="${a}" max="${b}" step="${s}" data-k="${k}" value="${v}" style="width:100%"></label>`;
      return `<label style="display:block;margin:3px 0"><input type="checkbox" data-k="${k}" ${v?'checked':''}> ${l}</label>`}).join('')+
    `<div style="margin-top:8px;display:flex;gap:6px"><button data-copy>copy values</button><button data-reset>reset</button></div>`}
  const onIn=e=>{const t=e.target;if(t.dataset.on!==undefined){setLook(t.checked);return}const k=t.dataset.k;if(!k)return;
    FILM[k]=t.type==='checkbox'?t.checked:t.type==='range'?+t.value:t.value;if(t.type==='range'&&t.previousElementSibling)t.previousElementSibling.textContent=t.value;save();apply()};
  pan.addEventListener('input',onIn);pan.addEventListener('change',onIn);
  pan.addEventListener('click',e=>{const t=e.target;if(t.dataset.x!==undefined)pan.hidden=true;
    if(t.dataset.copy!==undefined){const o=Object.assign({},FILM);delete o.on;delete o.set;delete o.apply;const s=JSON.stringify(o,null,1);(navigator.clipboard?navigator.clipboard.writeText(s):Promise.reject()).then(()=>{t.textContent='copied'},()=>{console.log(s);t.textContent='in console'})}
    if(t.dataset.reset!==undefined){Object.assign(FILM,DEF,{on:FILM.on,set:setLook,apply});save();apply();draw()}});
  document.body.appendChild(pan);
  const typing=e=>/INPUT|TEXTAREA|SELECT/.test((e.target||{}).tagName||'')||e.metaKey||e.ctrlKey||e.altKey;
  addEventListener('keydown',e=>{if(typing(e)||e.code!=='KeyF')return;if(e.shiftKey){pan.hidden=!pan.hidden;if(!pan.hidden)draw()}else setLook(!FILM.on)});
  // in the menu too, for phones and tablets
  const pm=document.getElementById('pm');let mb=null;
  if(pm){mb=document.createElement('button');mb.className='bx';mb.type='button';mb.setAttribute('role','menuitemcheckbox');mb.setAttribute('aria-pressed','false');mb.setAttribute('aria-label','film look (f)');
    mb.innerHTML='<span>Film look</span><span class="v">Off</span>';pm.appendChild(mb);
    mb.addEventListener('click',()=>{setLook(!FILM.on);const pf=document.getElementById('pf');if(pf&&pf.getAttribute('aria-expanded')==='true')pf.click()})}
  if(/[?&]look=film\b/.test(location.search)||window.FILM_START)setLook(true);   // FILM_START: set by film.html, the copy that opens in this look
})();
