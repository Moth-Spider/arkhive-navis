
const SPECKS=[[false,1,-6.6938,10.1165,-0.6045,0.1924,-0.0,-0.9813,-0.3554,-0.9321,-0.0697,-0.9147,0.3621,-0.1793,0.3163,0.1977],[false,1,-6.6938,10.1165,0.6045,0.1924,0.0,0.9813,-0.3554,-0.9321,0.0697,0.9147,-0.3621,-0.1793,0.3163,0.1977],[false,2,-7.8897,9.5154,-0.7195,-0.0256,0.0,-0.9997,-0.3679,-0.9298,0.0094,-0.9295,0.368,0.0238,0.3505,0.2191],[false,2,-7.8897,9.5154,0.7195,-0.0256,0.0,0.9997,-0.3679,-0.9298,-0.0094,0.9295,-0.368,0.0238,0.3505,0.2191],[false,3,-7.7716,8.4924,-1.1319,-0.4306,0.0,-0.9025,-0.3037,-0.9417,0.1449,-0.8499,0.3365,0.4055,0.3359,0.2099],[false,3,-7.7716,8.4924,1.1319,-0.4306,-0.0,0.9025,-0.3037,-0.9417,-0.1449,0.8499,-0.3365,0.4055,0.3359,0.2099],[false,4,-9.3371,8.8086,-0.3401,-0.4653,0.0,-0.8852,-0.2927,-0.9437,0.1539,-0.8354,0.3307,0.4391,0.3069,0.1918],[false,4,-9.3371,8.8086,0.3401,-0.4653,0.0,0.8852,-0.2927,-0.9437,-0.1539,0.8354,-0.3307,0.4391,0.3069,0.1918],[false,5,-9.3371,6.2242,-0.3401,-0.4653,0.0,-0.8852,-0.2927,-0.9437,0.1539,-0.8354,0.3307,0.4391,0.2829,0.1768],[false,5,-9.3371,6.2242,0.3401,-0.4653,0.0,0.8852,-0.2927,-0.9437,-0.1539,0.8354,-0.3307,0.4391,0.2829,0.1768],[false,6,-7.1989,7.7686,-1.3968,-0.408,0.0,-0.913,-0.3103,-0.9405,0.1387,-0.8586,0.3399,0.3837,0.3118,0.1949],[false,6,-7.1989,7.7686,1.3968,-0.408,0.0,0.913,-0.3103,-0.9405,-0.1387,0.8586,-0.3399,0.3837,0.3118,0.1949],[false,7,-5.6926,7.0013,-1.9939,-0.3221,0.0,-0.9467,-0.3322,-0.9364,0.1131,-0.8865,0.3509,0.3017,0.3167,0.1979],[false,7,-5.6926,7.0013,1.9939,-0.3221,0.0,0.9467,-0.3322,-0.9364,-0.1131,0.8865,-0.3509,0.3017,0.3167,0.1979],[false,8,-6.5268,5.7077,-1.6831,-0.3749,0.0,-0.927,-0.3194,-0.9388,0.1292,-0.8703,0.3445,0.352,0.3258,0.2036],[false,8,-6.5268,5.7077,1.6831,-0.3749,0.0,0.9271,-0.3194,-0.9388,-0.1292,0.8703,-0.3445,0.352,0.3258,0.2036],[false,9,-7.9381,5.4142,-1.0518,-0.4365,0.0,-0.8997,-0.3019,-0.942,0.1464,-0.8476,0.3355,0.4112,0.3261,0.2038],[false,9,-7.9381,5.4142,1.0518,-0.4365,0.0,0.8997,-0.3019,-0.942,-0.1464,0.8476,-0.3355,0.4112,0.3261,0.2038],[false,10,-7.8897,3.8471,-1.0752,-0.4343,0.0,-0.9008,-0.3025,-0.9419,0.1459,-0.8484,0.3359,0.4091,0.3442,0.2151],[false,10,-7.8897,3.8471,1.0752,-0.4343,0.0,0.9008,-0.3025,-0.9419,-0.1459,0.8484,-0.3359,0.4091,0.3442,0.2151],[false,11,-6.1147,4.2858,-1.8433,-0.3501,0.0,-0.9367,-0.3257,-0.9376,0.1217,-0.8783,0.3477,0.3282,0.2776,0.1735],[false,11,-6.1147,4.2858,1.8433,-0.3501,0.0,0.9367,-0.3257,-0.9376,-0.1217,0.8783,-0.3477,0.3282,0.2776,0.1735],[false,12,-4.4731,3.8471,-2.3422,-0.2226,0.0,-0.9749,-0.351,-0.9329,0.0801,-0.9095,0.3601,0.2077,0.2937,0.1835],[false,12,-4.4731,3.8471,2.3422,-0.2226,0.0,0.9749,-0.351,-0.9329,-0.0801,0.9095,-0.3601,0.2077,0.2937,0.1835],[false,13,-6.1147,1.9083,-1.8433,-0.3501,-0.0,-0.9367,-0.3257,-0.9376,0.1217,-0.8783,0.3477,0.3282,0.3167,0.1979],[false,13,-6.1147,1.9083,1.8433,-0.3501,0.0,0.9367,-0.3257,-0.9376,-0.1217,0.8783,-0.3477,0.3282,0.3167,0.1979],[false,14,-3.6628,0.6857,-2.4946,-0.1444,0.0,-0.9895,-0.3609,-0.9311,0.0527,-0.9213,0.3647,0.1345,0.2926,0.1829],[false,14,-3.6628,0.6857,2.4946,-0.1444,0.0,0.9895,-0.3609,-0.9311,-0.0527,0.9213,-0.3647,0.1345,0.2926,0.1829],[false,15,-1.1722,1.1182,-2.596,-0.0,0.0,-1.0,-0.3681,-0.9298,0.0,-0.9298,0.3681,0.0,0.3156,0.1973],[false,15,-1.1722,1.1182,2.596,0.0,0.0,1.0,-0.3681,-0.9298,0.0,0.9298,-0.3681,0.0,0.3156,0.1973],[false,16,-5.1285,4.6928,-2.1718,-0.279,0.0,-0.9603,-0.3412,-0.9347,0.0992,-0.8976,0.3553,0.2608,0.3118,0.1949],[false,16,-5.1285,4.6928,2.1718,-0.279,0.0,0.9603,-0.3412,-0.9347,-0.0992,0.8976,-0.3553,0.2608,0.3118,0.1949],[false,17,-3.9499,4.5359,-2.4482,-0.1728,-0.0,-0.985,-0.3578,-0.9317,0.0628,-0.9177,0.3633,0.161,0.3233,0.2021],[false,17,-3.9499,4.5359,2.4482,-0.1728,0.0,0.985,-0.3578,-0.9317,-0.0628,0.9177,-0.3633,0.161,0.3233,0.2021],[false,18,-3.9264,3.2492,-2.4524,-0.1707,0.0,-0.9853,-0.3581,-0.9316,0.062,-0.918,0.3634,0.159,0.2877,0.1798],[false,18,-3.9264,3.2492,2.4524,-0.1707,0.0,0.9853,-0.3581,-0.9316,-0.062,0.918,-0.3634,0.159,0.2877,0.1798],[false,19,-2.6592,3.2492,-2.5886,-0.0405,0.0,-0.9992,-0.3675,-0.9299,0.0149,-0.9291,0.3678,0.0377,0.3195,0.1997],[false,19,-2.6592,3.2492,2.5886,-0.0405,0.0,0.9992,-0.3675,-0.9299,-0.0149,0.9291,-0.3678,0.0377,0.3195,0.1997],[false,20,-3.1601,4.5115,-2.5551,-0.0922,0.0,-0.9957,-0.3652,-0.9303,0.0338,-0.9264,0.3667,0.0858,0.3557,0.2223],[false,20,-3.1601,4.5115,2.5551,-0.0922,0.0,0.9957,-0.3652,-0.9303,-0.0338,0.9264,-0.3667,0.0858,0.3557,0.2223],[false,21,-2.4781,5.1203,-2.5941,-0.0192,0.0,-0.9998,-0.368,-0.9298,0.0071,-0.9296,0.368,0.0178,0.3212,0.2008],[false,21,-2.4781,5.1203,2.5941,-0.0192,0.0,0.9998,-0.368,-0.9298,-0.0071,0.9296,-0.368,0.0178,0.3212,0.2008],[false,22,-1.8844,5.6802,-2.596,0.0,-0.0,-1.0,-0.3681,-0.9298,0.0,-0.9298,0.3681,-0.0,0.3538,0.2211],[false,22,-1.8844,5.6802,2.596,-0.0,0.0,1.0,-0.3681,-0.9298,0.0,0.9298,-0.3681,0.0,0.3538,0.2211],[false,23,-0.3433,9.6622,-2.541,0.0,-0.0,-1.0,-0.3681,-0.9298,0.0,-0.9298,0.3681,-0.0,0.3135,0.196],[false,23,-0.3433,9.6622,2.541,-0.0,0.0,1.0,-0.3681,-0.9298,0.0,0.9298,-0.3681,0.0,0.3135,0.196],[false,24,-0.0608,8.8086,-2.541,-0.0,0.0,-1.0,-0.3681,-0.9298,0.0,-0.9298,0.3681,0.0,0.279,0.1744],[false,24,-0.0608,8.8086,2.541,0.0,0.0,1.0,-0.3681,-0.9298,0.0,0.9298,-0.3681,0.0,0.279,0.1744],[false,25,1.6497,8.6576,-2.596,-0.0,0.0,-1.0,-0.3681,-0.9298,0.0,-0.9298,0.3681,0.0,0.4129,0.2581],[false,25,1.6497,8.6576,2.596,0.0,0.0,1.0,-0.3681,-0.9298,0.0,0.9298,-0.3681,0.0,0.4129,0.2581],[false,26,-3.72,13.8589,-0.44,-0.0,0.0,-1.0,-0.3681,-0.9298,0.0,-0.9298,0.3681,0.0,0.3352,0.2095],[false,26,-3.72,13.8589,0.44,0.0,0.0,1.0,-0.3681,-0.9298,0.0,0.9298,-0.3681,0.0,0.3352,0.2095],[false,27,-3.1997,14.2078,-0.44,-0.0,0.0,-1.0,-0.3681,-0.9298,0.0,-0.9298,0.3681,0.0,0.3024,0.189],[false,27,-3.1997,14.2078,0.44,0.0,0.0,1.0,-0.3681,-0.9298,0.0,0.9298,-0.3681,0.0,0.3024,0.189],[false,28,5.329,9.0917,-2.596,0.0,-0.0,-1.0,-0.3681,-0.9298,0.0,-0.9298,0.3681,-0.0,0.4642,0.2901],[false,28,5.329,9.0917,2.596,-0.0,0.0,1.0,-0.3681,-0.9298,0.0,0.9298,-0.3681,0.0,0.4642,0.2901],[false,29,3.7714,6.7511,-2.596,-0.0,-0.0,-1.0,-0.3681,-0.9298,0.0,-0.9298,0.3681,0.0,0.4576,0.286],[false,29,3.7714,6.7511,2.596,-0.0,0.0,1.0,-0.3681,-0.9298,0.0,0.9298,-0.3681,0.0,0.4576,0.286],[false,30,2.2952,5.8694,-2.541,-0.0,0.0,-1.0,-0.3681,-0.9298,0.0,-0.9298,0.3681,0.0,0.4095,0.2559],[false,30,2.2952,5.8694,2.541,0.0,0.0,1.0,-0.3681,-0.9298,0.0,0.9298,-0.3681,0.0,0.4095,0.2559],[false,31,2.7205,5.1216,-2.541,-0.0,0.0,-1.0,-0.3681,-0.9298,0.0,-0.9298,0.3681,0.0,0.3038,0.1899],[false,31,2.7205,5.1216,2.541,0.0,0.0,1.0,-0.3681,-0.9298,0.0,0.9298,-0.3681,0.0,0.3038,0.1899],[false,32,1.8061,1.8046,-2.596,-0.0,0.0,-1.0,-0.3681,-0.9298,0.0,-0.9298,0.3681,0.0,0.3146,0.1966],[false,32,1.8061,1.8046,2.596,0.0,0.0,1.0,-0.3681,-0.9298,0.0,0.9298,-0.3681,0.0,0.3146,0.1966],[false,33,-4.4731,7.1634,-2.3422,-0.2226,0.0,-0.9749,-0.351,-0.9329,0.0801,-0.9095,0.3601,0.2077,0.3069,0.1918],[false,33,-4.4731,7.1634,2.3422,-0.2226,0.0,0.9749,-0.351,-0.9329,-0.0801,0.9095,-0.3601,0.2077,0.3069,0.1918],[false,34,3.8662,1.4619,-2.596,-0.0,0.0,-1.0,-0.3681,-0.9298,0.0,-0.9298,0.3681,0.0,0.3812,0.2383],[false,34,3.8662,1.4619,2.596,0.0,0.0,1.0,-0.3681,-0.9298,0.0,0.9298,-0.3681,0.0,0.3812,0.2383],[false,35,2.0739,0.6307,-2.596,-0.0,0.0,-1.0,-0.3681,-0.9298,0.0,-0.9298,0.3681,0.0,0.2972,0.1857],[false,35,2.0739,0.6307,2.596,0.0,0.0,1.0,-0.3681,-0.9298,0.0,0.9298,-0.3681,0.0,0.2972,0.1857],[false,36,4.9898,1.7488,-2.596,0.0,-0.0,-1.0,-0.3681,-0.9298,0.0,-0.9298,0.3681,-0.0,0.3767,0.2354],[false,36,4.9898,1.7488,2.596,-0.0,0.0,1.0,-0.3681,-0.9298,0.0,0.9298,-0.3681,0.0,0.3767,0.2354],[false,37,5.6883,0.8943,-2.5928,0.028,-0.0,-0.9996,-0.3678,-0.9298,-0.0103,-0.9295,0.368,-0.026,0.3986,0.2492],[false,37,5.6883,0.8943,2.5928,0.028,0.0,0.9996,-0.3678,-0.9298,0.0103,0.9295,-0.368,-0.026,0.3986,0.2492],[false,38,7.5213,4.5115,-2.1891,0.4196,0.0,-0.9077,-0.307,-0.9411,-0.1419,-0.8542,0.3382,-0.3948,0.3735,0.2335],[false,38,7.5213,4.5115,2.1891,0.4196,0.0,0.9077,-0.307,-0.9411,0.1419,0.8542,-0.3382,-0.3948,0.3735,0.2335],[false,39,9.1887,6.0275,-0.951,0.7228,0.0076,-0.6911,-0.1775,-0.9644,-0.1962,-0.6679,0.2644,-0.6957,0.3718,0.2324],[false,39,9.1887,6.0275,0.951,0.7228,0.0076,0.6911,-0.1775,-0.9644,0.1962,0.6679,-0.2644,-0.6957,0.3718,0.2324],[true,40,-3.4171,-4.3477,-5.1158,0.0776,0.2004,-0.9766,-0.3598,-0.9079,-0.2149,-0.9298,0.3681,0.0017,0.3927,0.2454],[true,40,-3.4171,-4.3477,5.1158,0.0776,0.2004,0.9766,-0.3598,-0.9079,0.2149,0.9298,-0.3681,0.0017,0.3927,0.2454],[true,43,-4.3052,-7.0649,-5.7438,0.0776,0.2004,-0.9766,-0.3598,-0.9079,-0.2149,-0.9298,0.3681,0.0017,0.3805,0.2378],[true,43,-4.3052,-7.0649,5.7438,0.0776,0.2004,0.9766,-0.3598,-0.9079,0.2149,0.9298,-0.3681,0.0017,0.3805,0.2378]];

const cv=document.getElementById('c');
const R=new THREE.WebGLRenderer({canvas:cv,antialias:true});
R.setPixelRatio(Math.min(devicePixelRatio,2));R.outputEncoding=THREE.sRGBEncoding;
const S=new THREE.Scene();S.background=new THREE.Color(0x04110c);
const cam=new THREE.PerspectiveCamera(48,1,0.5,42000);
// the opening view: where the chase camera sits when you haven't touched it (the dev panel moves these)
const CAMD={el:.68,yaw:0,dist:80,look:14,fov:73,lead:20},DEPTH=.8;   // chosen in the dev panel: opening camera, and how deep she sits
cam.fov=CAMD.fov;
const ENV={};
{const cache={};
 const mk=(light)=>{const pm=new THREE.PMREMGenerator(R);const E=new THREE.Scene();E.background=new THREE.Color(light?0xffffff:0x04110c);
  const flGeo=new THREE.PlaneGeometry(400,400),flMat=new THREE.ShaderMaterial({extensions:{derivatives:true},side:THREE.DoubleSide,
    uniforms:{bg:{value:new THREE.Color(light?0xffffff:0x04110c)},ln:{value:new THREE.Color(light?0x9a97a6:0xbfb2ff)}},
    vertexShader:'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader:'varying vec3 w;uniform vec3 bg,ln;void main(){vec2 c=w.xz/3.;vec2 d=abs(fract(c-.5)-.5)/fwidth(c);float l=1.-min(min(d.x,d.y),1.);gl_FragColor=vec4(mix(bg,ln,l*.85),1.);}'});
  const fl=new THREE.Mesh(flGeo,flMat);fl.rotation.x=-Math.PI/2;fl.position.y=-5;E.add(fl);
  const pan=new THREE.MeshBasicMaterial({color:light?0xffffff:0xb7a2ee,side:THREE.DoubleSide}),pGeos=[];
  [[0,30,0,20,20],[-40,12,10,6,24],[40,10,-14,6,20],[0,8,-50,30,6]].forEach(([x,y,z,w,h])=>{const pg=new THREE.PlaneGeometry(w,h);pGeos.push(pg);const m=new THREE.Mesh(pg,pan);m.position.set(x,y,z);m.lookAt(0,0,0);E.add(m)});
  const tex=pm.fromScene(E,0.02).texture;
  flGeo.dispose();flMat.dispose();pan.dispose();pGeos.forEach(g=>g.dispose());pm.dispose();
  return tex};
 Object.defineProperty(ENV,'dark',{get(){return cache.dark||(cache.dark=mk(false))},enumerable:true});
 Object.defineProperty(ENV,'light',{get(){return cache.light||(cache.light=mk(true))},enumerable:true});}
const hemi=new THREE.HemisphereLight(0xffffff,0xffffff,0.15);S.add(hemi);
const sun=new THREE.DirectionalLight(0xffffff,0.95);sun.position.set(120,220,160);sun.intensity=.7;S.add(sun);

// endless sea: translucent gridded surface over a faint gridded seabed (both follow the camera in world space)
const GL=`varying vec3 w;uniform vec3 cam;
  float ln(vec2 c){vec2 d=abs(fract(c-.5)-.5)/fwidth(c);float l=1.-min(min(d.x,d.y),1.);float f=max(fwidth(c.x),fwidth(c.y));return l*(1.-smoothstep(.25,.6,f));}`;
const VS='varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}';
const RN=128,RLIFE=2.8;
const RIP=Array.from({length:RN},()=>new THREE.Vector4(0,0,-100,0));
const surfU={uT:{value:0},uRip:{value:RIP},cam:{value:new THREE.Vector3()},uBase:{value:new THREE.Color()},uLine:{value:new THREE.Color()},uBG:{value:new THREE.Color()},uAl:{value:.42}};
const bedU={cam:surfU.cam,uLine:{value:new THREE.Color()},uBG:surfU.uBG,uLs:{value:.85}};
// the swell: three long crossing waves, plus a single following wave that comes up from behind after she has rowed forward for a while. every number is for the sea panel
const SEA={height:2.5,wavelength:260,speed:12,direction:30,cross:.5,tilt:1,fHeight:10,fLength:300,fWidth:1500,boost:30,every:40,fSpeed:80};   // Ady's values (v80). direction is where it starts; it then wanders (swDir)
const PU={on:false,ox:0,oz:0,dx:0,dz:1,pos:0,c:0};
const SWC=[[0,1,.6],[.6,.63,.3],[-.8,1.37,.25]],swW=[0,1,2,3,4,5].map(()=>new THREE.Vector4()),swOm=[0,0,0,0,0,0];
const SWD={th0:SEA.direction+Math.random()*360,th1:0,f:0,wait:120+Math.random()*180,blend:90};
const swUpdate=()=>{const cr=Math.min(1,SEA.cross*2),e=SWD.f*SWD.f*(3-2*SWD.f);[[SWD.th0,1-e],[SWD.th1,e]].forEach(([deg,g],j)=>{const th=deg*Math.PI/180;SWC.forEach(([da,m,a],i)=>{const L=Math.max(10,SEA.wavelength*m),k=2*Math.PI/L;swW[j*3+i].set(Math.cos(th+da),Math.sin(th+da),k,SEA.height*a*(i?cr:1)*Math.sqrt(g));swOm[j*3+i]=k*SEA.speed*Math.sqrt(m)})})};swUpdate();
// every few minutes a new swell starts to come in from a direction 20 to 70 degrees round from the old one; over a minute and a half the old one dies away
const swDir=dt=>{if(SWD.f>0||SWD.wait<=0){if(SWD.f===0){SWD.th1=SWD.th0+(Math.random()<.5?-1:1)*(20+Math.random()*50)}SWD.f=Math.min(1,SWD.f+dt/SWD.blend);if(SWD.f>=1){SWD.th0=SWD.th1;SWD.f=0;SWD.wait=180+Math.random()*240}swUpdate()}else SWD.wait-=dt};
const puFade=()=>{const sm=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};return sm(PU.pos/250)*(1-sm((PU.pos-650)/250))};
const puAt=(x,z)=>{if(!PU.on)return 0;const rx=x-PU.ox,rz=z-PU.oz,a=rx*PU.dx+rz*PU.dz-PU.pos,l=-rx*PU.dz+rz*PU.dx;return SEA.fHeight*puFade()*Math.exp(-a*a/(SEA.fLength*SEA.fLength))*Math.exp(-l*l/(SEA.fWidth*SEA.fWidth))};
const swH=(x,z,t)=>{let h=0;for(let i=0;i<6;i++){const w=swW[i];if(w.w!==0)h+=w.w*Math.sin(w.z*(w.x*x+w.y*z)-swOm[i]*t+i*1.7)}return h+puAt(x,z)};
const swP0=new THREE.Vector4(),swP1=new THREE.Vector4(0,0,70,500);
// non-uniform sea grid: fine (12.5u) near the boat, geometrically widening toward the 4500u horizon (~12k tris vs 259k)
function mkSeaGeo(){
  const pos=[0];let p=0;while(p<4500-1e-3){const st=p<150?12.5:Math.max(12.5,(p-100)*.18);p=Math.min(4500,p+st);pos.push(p)}
  const ax=pos.slice(1).reverse().map(v=>-v).concat(pos),N=ax.length,V=new Float32Array(N*N*3),I=new Uint32Array((N-1)*(N-1)*6);
  let k=0;for(let j=0;j<N;j++)for(let i=0;i<N;i++){V[k++]=ax[i];V[k++]=ax[j];V[k++]=0}
  k=0;for(let j=0;j<N-1;j++)for(let i=0;i<N-1;i++){const a=j*N+i,b=a+1,c=a+N,d=c+1;I[k++]=a;I[k++]=b;I[k++]=c;I[k++]=b;I[k++]=d;I[k++]=c}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(V,3));g.setIndex(new THREE.BufferAttribute(I,1));return g}
// O(1) wake displacement RT: stamps active ripples once into a 512x512 HalfFloat RT (falls back to bbox-culled loop if float FBO unsupported)
const _wakeExt=R.capabilities.isWebGL2&&(R.extensions.get('EXT_color_buffer_float')||R.extensions.get('EXT_color_buffer_half_float'));
const _wakeRT=_wakeExt?new THREE.WebGLRenderTarget(512,512,{type:THREE.HalfFloatType,format:THREE.RGBAFormat,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,depthBuffer:false,stencilBuffer:false,wrapS:THREE.ClampToEdgeWrapping,wrapT:THREE.ClampToEdgeWrapping}):null;
let _wakeOK=!!_wakeRT,_wakeChecked=false;
const _wakeBox=new THREE.Vector4(0,0,1,0),_wakeRipArr=new Float32Array(RN*4);
const _wakeAttr=new THREE.InstancedBufferAttribute(_wakeRipArr,4);_wakeAttr.setUsage(THREE.DynamicDrawUsage);
const _wakeGeo=(()=>{const g=new THREE.InstancedBufferGeometry(),q=new THREE.PlaneGeometry(2,2);g.index=q.index;g.setAttribute('position',q.attributes.position);g.setAttribute('aRip',_wakeAttr);g.instanceCount=0;return g})();
const _wakeMat=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,transparent:true,blending:THREE.CustomBlending,blendEquation:THREE.AddEquation,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,
  uniforms:{uT:{value:0},uBox:{value:_wakeBox}},
  vertexShader:`attribute vec4 aRip;uniform float uT;uniform vec4 uBox;varying vec2 vWp;varying vec4 vRip;
    void main(){float age=uT-aRip.z;float rad=age*9.5+11.5;vec2 wp=aRip.xy+position.xy*rad;vWp=wp;vRip=aRip;
      gl_Position=vec4((wp-uBox.xy)/max(uBox.z,1.),0.,1.);}`,
  fragmentShader:`uniform float uT;varying vec2 vWp;varying vec4 vRip;
    void main(){float age=uT-vRip.z;vec2 dv=vWp-vRip.xy;float d=length(dv);float x=d-age*9.5-1.;
      if(abs(x)>10.5)discard;float env=exp(-x*x/9.)*(1.-age/${RLIFE.toFixed(1)})*vRip.w/(1.+d*.12);
      vec2 wv=dv/max(d,.3)*cos(x*1.3)*env*.85;gl_FragColor=vec4(wv,0.,1.);}`});
const _wakeScene=new THREE.Scene(),_wakeCam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
{const m=new THREE.Mesh(_wakeGeo,_wakeMat);m.frustumCulled=false;_wakeScene.add(m)}
const _wakeClr=new THREE.Color();
function wakeRTUpdate(t){
  let cnt=0,x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;
  for(let i=0;i<RN;i++){const r=RIP[i],age=t-r.z;if(age<0||age>RLIFE||r.w<=0)continue;
    const rad=age*9.5+11.5;if(r.x-rad<x0)x0=r.x-rad;if(r.x+rad>x1)x1=r.x+rad;if(r.y-rad<z0)z0=r.y-rad;if(r.y+rad>z1)z1=r.y+rad;
    const o=cnt*4;_wakeRipArr[o]=r.x;_wakeRipArr[o+1]=r.y;_wakeRipArr[o+2]=r.z;_wakeRipArr[o+3]=r.w;cnt++}
  if(!cnt){_wakeBox.set(0,0,1,0);return}
  const cx=(x0+x1)*.5,cz=(z0+z1)*.5,hf=Math.max(40,(x1-x0)*.5,(z1-z0)*.5)+6;
  _wakeBox.set(cx,cz,hf,_wakeOK?1:2);
  if(!_wakeOK)return;
  _wakeGeo.instanceCount=cnt;_wakeAttr.updateRange.offset=0;_wakeAttr.updateRange.count=cnt*4;_wakeAttr.needsUpdate=true;
  _wakeMat.uniforms.uT.value=t;
  const prevT=R.getRenderTarget(),prevAC=R.autoClear,prevA=R.getClearAlpha();R.getClearColor(_wakeClr);
  R.setRenderTarget(_wakeRT);
  if(!_wakeChecked){_wakeChecked=true;const gl=R.getContext();if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE){_wakeOK=false;_wakeBox.w=2;R.setRenderTarget(prevT);return}}
  R.autoClear=false;R.setClearColor(0,0);R.clear(true,false,false);
  R.render(_wakeScene,_wakeCam);
  R.setRenderTarget(prevT);R.autoClear=prevAC;R.setClearColor(_wakeClr,prevA);
}
// pooled dynamic point lights: 2 real PointLights in the scene serve all 5 virtual lights (cave, tunnel, crater, chimera orb) with zero shader recompiles
const _plReal=[0,1].map(()=>{const l=new THREE.PointLight(0xffffff,0,1,1);S.add(l);return l});
const _plVirt=[],_plV=new THREE.Vector3();
function vLight(color,intensity,distance,decay,parent){
  const o=new THREE.Object3D();o.color=new THREE.Color(color);o.intensity=intensity;o.distance=distance;o.decay=decay;
  if(parent)parent.add(o);_plVirt.push(o);return o}
function updateLights(rx,ry,rz,cx,cy,cz){
  let b0=null,s0=0,b1=null,s1=0;
  for(let i=0;i<_plVirt.length;i++){
    const l=_plVirt[i];if(!l.visible||l.intensity<=0)continue;
    let vis=true;for(let p=l.parent;p;p=p.parent)if(!p.visible){vis=false;break}if(!vis)continue;
    l.getWorldPosition(_plV);
    const d1=Math.hypot(_plV.x-rx,_plV.y-ry,_plV.z-rz),d2=Math.hypot(_plV.x-cx,_plV.y-cy,_plV.z-cz),d=d1<d2?d1:d2;
    if(l.distance>0&&d>l.distance*1.35)continue;
    const sc=l.intensity/(1+Math.pow(d/Math.max(1,(l.distance||100)*.35),l.decay||1));
    if(sc>s0){b1=b0;s1=s0;b0=l;s0=sc}else if(sc>s1){b1=l;s1=sc}
  }
  const picks=[b0,b1];
  for(let k=0;k<2;k++){const r=_plReal[k],v=picks[k];if(v){v.getWorldPosition(r.position);r.color.copy(v.color);r.intensity=v.intensity;r.distance=v.distance;r.decay=v.decay}else r.intensity=0}
}
const surf=new THREE.Mesh(mkSeaGeo(),new THREE.ShaderMaterial({
  extensions:{derivatives:true},transparent:true,depthWrite:false,side:THREE.DoubleSide,
  uniforms:Object.assign(surfU,{uW:{value:swW},uOm:{value:swOm},uP0:{value:swP0},uP1:{value:swP1},uWakeTex:{value:_wakeRT?_wakeRT.texture:null},uWakeBox:{value:_wakeBox}}),
  vertexShader:'varying vec3 w;varying float vH;uniform vec4 uW[6];uniform float uOm[6];uniform vec4 uP0,uP1;uniform float uT;'+
   'float swH(vec2 p){float h=0.;for(int i=0;i<6;i++){if(uW[i].w!=0.)h+=uW[i].w*sin(uW[i].z*dot(uW[i].xy,p)-uOm[i]*uT+float(i)*1.7);}if(uP1.y>0.0001){vec2 r=p-uP0.xy;float a=dot(r,uP0.zw)-uP1.x;float l=-r.x*uP0.w+r.y*uP0.z;h+=uP1.y*exp(-a*a/(uP1.z*uP1.z))*exp(-l*l/(uP1.w*uP1.w));}return h;}'+
   'void main(){vec4 p=modelMatrix*vec4(position,1.);float h=swH(p.xz);p.y+=h;vH=h;w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
  fragmentShader:GL+`varying float vH;uniform vec3 uBase,uLine,uBG;uniform float uAl,uT;uniform vec4 uRip[${RN}];uniform sampler2D uWakeTex;uniform vec4 uWakeBox;void main(){float dist=distance(w.xz,cam.xz);
   // wake: O(1) texture lookup from stamped ripple RT (bbox-culled analytic loop fallback if float FBO unavailable)
   vec2 wp=w.xz,wv=vec2(0.);
   if(uWakeBox.w>0.5&&dist<1620.){
     vec2 wuv=(wp-uWakeBox.xy)/(2.*uWakeBox.z)+.5;
     if(uWakeBox.w<1.5){
       float inW=step(.002,wuv.x)*step(wuv.x,.998)*step(.002,wuv.y)*step(wuv.y,.998);
       wv=texture2D(uWakeTex,clamp(wuv,0.,1.)).xy*inW;
     }else if(abs(wp.x-uWakeBox.x)<uWakeBox.z&&abs(wp.y-uWakeBox.y)<uWakeBox.z){
       for(int i=0;i<${RN};i++){vec4 r=uRip[i];float age=uT-r.z;if(age<0.||age>${RLIFE.toFixed(1)}||r.w<=0.)continue;
         vec2 dv=wp-r.xy;float maxR=age*9.5+11.5;if(dot(dv,dv)>maxR*maxR)continue;
         float d=length(dv);float x=d-age*9.5-1.;if(abs(x)>10.5)continue;
         float env=exp(-x*x/9.)*(1.-age/${RLIFE.toFixed(1)})*r.w/(1.+d*.12);
         wv+=dv/max(d,.3)*cos(x*1.3)*env*.85;}
     }
   }
   vec2 cw=wp+wv;
   float a=(ln(cw/10.)*.6+ln(cw/100.)*.4)*(1.-smoothstep(150.,1600.,dist));
   vec3 col=mix(uBase,uLine,a);col+=(uLine-uBase)*.1*clamp(vH/3.,-1.,1.);
   float far=smoothstep(250.,1500.,dist);
   float al=mix(uAl,1.,a);al=mix(al,1.,far);col=mix(col,uBG,far*(1.-a));
   gl_FragColor=vec4(col,al);}`}));
surf.rotation.x=-Math.PI/2;surf.renderOrder=1;S.add(surf);
const bed=new THREE.Mesh(new THREE.PlaneGeometry(9000,9000),new THREE.ShaderMaterial({
  extensions:{derivatives:true},uniforms:bedU,vertexShader:VS,
  fragmentShader:GL+`uniform vec3 uLine,uBG;uniform float uLs;void main(){float dist=distance(w.xz,cam.xz);
   float a=(ln(w.xz/10.)*.7+ln(w.xz/100.)*.3)*(1.-smoothstep(120.,1100.,dist));
   gl_FragColor=vec4(mix(uBG,uLine,a*uLs),1.);}`}));
bed.rotation.x=-Math.PI/2;bed.position.y=-60;S.add(bed);


