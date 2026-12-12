// ---- Yanartas, with Mount Chimera. the island is about 3.5x its first size, the volcano at its centre, a wide crater, a cave in the north cliff with the white tomb deep inside
// it lies south of where she starts. FOR NOW it is 10 s from the cave mouth at top speed (z:2430); the real distance is z:27420 (about 5 min). every number here is for the dev panel
const ISL={x:0,z:2430,R:1600,cliff:55,coneR:1160,coneH:470,craterR:420,craterD:40,glow:.25};
const islG=new THREE.Group();islG.position.set(ISL.x,0,ISL.z);S.add(islG);
const vh=(i,j)=>{let h=Math.imul(i,374761393)+Math.imul(j,668265263);h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967295};
const vn=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),fx=x-i,fy=y-j,u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy);return vh(i,j)*(1-u)*(1-v)+vh(i+1,j)*u*(1-v)+vh(i,j+1)*(1-u)*v+vh(i+1,j+1)*u*v};
const fbm=(x,y)=>{let a=.5,s=0,f=1;for(let o=0;o<4;o++){s+=a*vn(x*f,y*f);f*=2;a*=.5}return s};
const sm01=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
const coastR=th=>{const c=Math.cos(th),s=Math.sin(th);return ISL.R*(1+.22*(vn(c*1.7+5,s*1.7+5)-.5)+.1*(vn(c*4.3+9,s*4.3+9)-.5)+.05*(vn(c*11+3,s*11+3)-.5)+.02*(vn(c*24+1,s*24+7)-.5))};
// the cave, after the painting: a gorge from the sea, a cave mouth in the cliff, a long roofed tunnel, a chamber with a lake, and the white tomb at the far end
const CAVE={mouthLen:40,tunL:760,w0:76,w1:46,chR:300,wallY:8,Ht:80,Hd:84};
let cr0,zCoast,zMouth,zT,zC,zW;const islDerive=()=>{cr0=coastR(-Math.PI/2);zCoast=-cr0;zMouth=zCoast+CAVE.mouthLen;zT=zMouth+CAVE.tunL;zC=zT+CAVE.chR*.9;zW=zC+14};islDerive();   // zW: where the water ends and the rock platform begins
const INL=-95;   // the channel floor: well below the sea bed
const cxz=z=>55*(fbm(z*.0035+9,3.3)-.45)*2*sm01((z-zCoast)/200)*(1-sm01((z-(zT-250))/230));   // the tunnel wanders
const hwE=(xx,z)=>CAVE.w0+(CAVE.w1-CAVE.w0)*sm01((z-zCoast)/(zT-zCoast))+11*(fbm(z*.015+31,7.3)-.45)*2+9*(fbm(xx*.05+z*.03+5,z*.06+xx*.02+9)-.45)*2;
const chanTun=(x,z)=>{if(z<zCoast-80||z>zT+60)return 0;const xx=x-cxz(z),hw=hwE(xx,z);return sm01((hw-Math.abs(xx))/3.5)*sm01((z-(zCoast-80))/60)};
const chRad=th=>{const c=Math.cos(th),s=Math.sin(th);return CAVE.chR*(1+.2*(vn(c*1.6+11,s*1.6+4)-.5)+.07*(vn(c*5+2,s*5+8)-.5))};
const chanCh=(x,z)=>{const d=Math.hypot(x,z-zC);if(d>CAVE.chR*1.4)return 0;return sm01((chRad(Math.atan2(z-zC,x))-d)/4)};
const chanAll=(x,z)=>Math.max(chanTun(x,z),chanCh(x,z));
// the rock platform at the back of the chamber: rough, rising out of the water along a ragged shore
const shoreZ=x=>zW+22*(fbm(x*.03+4,3.3)-.45)*2;
const platH=(x,z,b)=>{const t=z-shoreZ(x),mound=20*sm01((70-Math.abs(x))/45)*sm01((z-zW)/25)*(1-sm01((z-(zW+85))/35)),g=9+mound+(fbm(x*.06+8,z*.06+2)-.45)*14;return b+(g-b)*sm01((t+30)/50)}   // rises out of the cave floor b: no level of its own anywhere else;
const chanFloor=(x,z)=>{   // the floor of gorge, tunnel and chamber: a trough curved like the roof arch, rising steadily from the shelf outside the coast to the platform
  const z0=zCoast-100,u=Math.max(0,Math.min(1,(z-z0)/(zW-z0))),Lc=-42+38*u;   // the line of the trough: gentle, even slope
  let n=1;if(z<zT+60){const xx=x-cxz(z);n=Math.min(1,Math.abs(xx)/hwE(xx,z))}
  const dc=Math.hypot(x,z-zC);if(dc<CAVE.chR*1.4)n=Math.min(n,Math.min(1,dc/chRad(Math.atan2(z-zC,x))));
  const E=Math.max(0,Math.min(34,-5-Lc));   // how far the edges climb: the same sqrt arch as the roof, flattening out as the floor nears the water line
  return Lc+E*(1-Math.sqrt(Math.max(0,1-n*n)))+(fbm(x*.04+11,z*.04+3)-.45)*9*(.4+.6*(1-u))};
const floorH=(x,z)=>{const c=chanFloor(x,z);return Math.max(c,platH(x,z,c))};

