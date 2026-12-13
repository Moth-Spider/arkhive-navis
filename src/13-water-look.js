// 13 · water look (test, Ady 12 Dec 2026): the sea surface drawn as a field of N / A glyphs that rise and fall with the waves,
// after the ASCII-wave ocean of the updated old site (isles.noahsarkhive.net; its shader is in Gabriel's NA-ISLES-MANGO, packages/world/shaders.ts).
// Only the surface's look changes: the swell, the wake rings and the sea-bed grid stay as they are. Key N switches between this and the old grid.
const WATER={on:true,cell:2.75,rate:1.5,perSpeed:2.5};   // cell: world units per glyph (the old site's boat is 4.5 long, ours about 12.4, so 1 there is 2.75 here)
(function(){
  if(typeof surf==='undefined')return;
  const chars=['N','/','A'],c=64,cv=document.createElement('canvas');cv.width=c*chars.length;cv.height=c;
  const x=cv.getContext('2d');x.fillStyle='#000';x.fillRect(0,0,cv.width,cv.height);x.fillStyle='#fff';x.font=`bold ${c*.8}px monospace`;x.textAlign='center';x.textBaseline='middle';
  chars.forEach((ch,i)=>x.fillText(ch,i*c+c/2,c/2+5));
  const tex=new THREE.CanvasTexture(cv);tex.minFilter=THREE.LinearFilter;tex.magFilter=THREE.LinearFilter;
  const M=surf.material,U=M.uniforms,old=M.fragmentShader;
  U.tAscii={value:tex};U.uCell={value:WATER.cell};U.uPh={value:0};
  const frag=GL+`varying float vH;uniform vec3 uBase,uLine,uBG;uniform float uAl,uT,uCell,uPh;uniform sampler2D tAscii;uniform vec4 uRip[${RN}];
   float hs(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
   float wv(vec2 p){float w=sin(p.x*.05+uPh)*cos(p.y*.05+uPh*.8);w+=sin((p.x-p.y)*.03-uPh*1.2)*.5;w+=cos((p.x+p.y)*.07+uPh*.5)*.25;return clamp(w*.6,-1.,1.);}
   void main(){float dist=distance(w.xz,cam.xz);
   vec2 wp=w.xz,dw=vec2(0.);
   for(int i=0;i<${RN};i++){vec4 r=uRip[i];float age=uT-r.z;if(age<0.||age>${RLIFE.toFixed(1)}||r.w<=0.)continue;
     vec2 dv=wp-r.xy;float d=length(dv);float q=d-age*9.5-1.;float env=exp(-q*q/9.)*(1.-age/${RLIFE.toFixed(1)})*r.w/(1.+d*.12);
     dw+=dv/max(d,.3)*cos(q*1.3)*env*.85;}
   vec2 cw=(wp+dw)/uCell,g=floor(cw);
   float n=clamp((wv(g)+1.)*.5+hs(g)*.1-.05,0.,.99);
   vec2 lu=fract(cw);float t=texture2D(tAscii,vec2((floor(n*3.)+lu.x)/3.,1.-lu.y)).r;
   float cpp=max(fwidth(cw.x),fwidth(cw.y));t=mix(.22,t,1.-smoothstep(.12,.28,cpp));   // glyphs too small to read melt into their average ink
   float a=t*(.15+n*.65);
   vec3 col=mix(uBase,uLine,a);col+=(uLine-uBase)*.1*clamp(vH/3.,-1.,1.);
   float far=smoothstep(250.,1500.,dist);
   float al=mix(uAl,1.,a);al=mix(al,1.,far);col=mix(col,uBG,far*(1.-a));
   gl_FragColor=vec4(col,al);}`;
  const set=on=>{WATER.on=on;M.fragmentShader=on?frag:old;M.needsUpdate=true};set(WATER.on);
  addEventListener('keydown',e=>{if(e.code==='KeyN'&&!e.metaKey&&!e.ctrlKey&&!/INPUT|TEXTAREA|SELECT/.test((e.target||{}).tagName||''))set(!WATER.on)});
  // the waves run faster as the boat does; the phase is advanced, never rescaled, so a change of speed does not jump them
  let last=performance.now();
  (function step(now){const dt=Math.min(.1,(now-last)/1000);last=now;U.uCell.value=WATER.cell;
    U.uPh.value+=dt*(WATER.rate+WATER.perSpeed*Math.abs(state.v)/MAXV);requestAnimationFrame(step)})(last);
})();
