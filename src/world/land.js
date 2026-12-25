// The shape of the land, from the two height files. Plain sums, so it can be tested without a screen.
import {PLACES} from './path.js';import {RIVERS,POND} from './city.js';
import {DOM,HILL,VN,RN,HW,HH,HX,HZ,HZ0} from './dims.js';export * from './dims.js';
const lerp=(a,b,t)=>a+(b-a)*t,clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ss=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
// undoes tools/pack.mjs
export function unpack(b,w,step=1){const n=b.length/2,a=new Uint16Array(n);for(let i=0;i<n;i++){const z=b[i]|b[n+i]<<8,x=i%w,y=i>=w;a[i]=(x&&y?a[i-1]+a[i-w]-a[i-w-1]:x?a[i-1]:y?a[i-w]:0)+((z>>>1)^-(z&1))}if(step>1)for(let i=0;i<n;i++)a[i]*=step;return a}
// height of the valley floor and its hills on a VN x VN grid, levelled under each square and cut by the rivers
export function valley(vRaw,ground,street){const H=new Float32Array(VN*VN),bank=new Float32Array(VN*VN).fill(99),k=(VN-1)/DOM;   // bank: how far each spot is from a river
  for(const r of RIVERS)for(let q=1;q<r.p.length;q++){const [a,b]=r.p[q-1],[c,d]=r.p[q],n=Math.ceil(Math.hypot(c-a,d-b)/2),w=r.w/2;for(let s=0;s<n;s++){const x=lerp(a,c,s/n),z=lerp(b,d,s/n),ci=Math.round((x+DOM/2)*k),cj=Math.round((z+DOM/2)*k),i0=Math.max(0,ci-16),i1=Math.min(VN-1,ci+16);
    for(let j=Math.max(0,cj-16);j<=Math.min(VN-1,cj+16);j++){const v=j/k-DOM/2-z,vv=v*v;for(let i=i0,o=j*VN+i0;i<=i1;i++,o++){const u=i/k-DOM/2-x,m=bank[o]+w,t=u*u+vv;if(t<m*m){const e=Math.sqrt(t)-w;if(e<bank[o])bank[o]=e}}}}}
  const X=new Float64Array(VN),I=new Int32Array(VN),F=new Float64Array(VN);for(let i=0;i<VN;i++){X[i]=(i/(VN-1)-.5)*DOM;const x=i/(VN-1)*(RN-1.001);I[i]=x|0;F[i]=x-I[i]}
  const squares=PLACES.filter(p=>ground[p.id]).map(p=>({x:p.at[0],z:p.at[1],...ground[p.id]}));
  // one row at a time in its own small function: a browser makes a short function that is called often fast far sooner than one long loop
  const plain=new Float64Array(VN);
  const base=(r0,r1,g,az)=>{for(let i=0;i<VN;i++){const x=X[i],c=I[i],f=F[i],t=((vRaw[r0+c]*(1-f)+vRaw[r0+c+1]*f)*(1-g)+(vRaw[r1+c]*(1-f)+vRaw[r1+c+1]*f)*g)/4;let h=Math.max(-3,(t-1318)*.085);const e=Math.max(Math.abs(x),az);if(e>715)h=lerp(h,-16,ss(715,795,e));plain[i]=h}};
  const hill=(z)=>{for(let i=0;i<VN;i++){const x=X[i];if(Math.abs(x)>=150)continue;let h=plain[i];const r=Math.hypot(x,z),a=Math.atan2(z,x),w=1+.1*Math.sin(a*3+1)+.06*Math.sin(a*7)+.035*Math.sin(a*13+2);h=lerp(Math.min(h,r<95?2+(r/95)*6:1e9),h,ss(60,100,r));h=Math.max(h,(HILL+4)*(1-ss(24,92*w,r))-4);if(r<27)h=lerp(HILL,h,ss(24,27,r));plain[i]=h}};
  const level=(p,z)=>{const dz=z-p.z,m=p.r+45;for(let i=0;i<VN;i++){const dx=X[i]-p.x;if(Math.abs(dx)>m)continue;const d=Math.min(Math.hypot(dx,dz)-p.r,Math.hypot(dx,dz-clamp(dz,0,street))-7);if(d<40)plain[i]=lerp(p.y,plain[i],ss(1.5,40,d))}};
  const cut=o=>{for(let i=0;i<VN;i++){const b=bank[o+i];if(b<10)plain[i]=lerp(-2.4,plain[i],ss(-1,10,b))}};
  const pond=z=>{for(let i=0;i<VN;i++){const x=X[i];if(Math.abs(x-POND.x)>=POND.r+14)continue;const pd=Math.hypot(x-POND.x,z-POND.z)-POND.r;if(pd<14)plain[i]=lerp(3.2,plain[i],ss(0,14,pd))}};
  for(let j=0;j<VN;j++){const z=X[j],r0=I[j]*RN;base(r0,r0+RN,F[j],Math.abs(z));if(Math.abs(z)<150)hill(z);for(const p of squares)if(!(z-p.z<-p.r-45||z-p.z>street+55))level(p,z);cut(j*VN);if(Math.abs(z-POND.z)<POND.r+14)pond(z);H.set(plain,j*VN)}
  return H}
// the Himalaya, fading into the plain at its edges
export function himalaya(hRaw){const M=new Float32Array(HW*HH),A=new Float64Array(HW);for(let i=0;i<HW;i++){const u=i/(HW-1);A[i]=ss(0,.06,u)*ss(1,.94,u)}
  for(let j=0;j<HH;j++){const b=ss(1,.82,j/(HH-1));for(let i=0,o=j*HW;i<HW;i++,o++){const k=A[i]*b;M[o]=k?lerp(-20,Math.pow(Math.max(0,hRaw[o]/4-1600)/6200,1.22)*660,k):-20}}return M}
// which way each spot faces (rgb) and whether it stands proud of its neighbours or lies in a fold (a)
export function facing(A,w,h,sx,sz){const d=new Uint8Array(w*h*4),o=3;for(let j=0;j<h;j++){const m=j*w,up=Math.max(0,j-1)*w,dn=Math.min(h-1,j+1)*w,u3=Math.max(0,j-o)*w,d3=Math.min(h-1,j+o)*w;
    for(let i=0,k=m*4;i<w;i++,k+=4){const x=(A[m+(i?i-1:0)]-A[m+(i<w-1?i+1:i)])/(2*sx),z=(A[up+i]-A[dn+i])/(2*sz),l=1/Math.sqrt(x*x+1+z*z);d[k]=x*l*127+128;d[k+1]=l*127+128;d[k+2]=z*l*127+128;
      const L=A[m+(i<o?0:i-o)]+A[m+(i+o>w-1?w-1:i+o)]+A[u3+i]+A[d3+i];d[k+3]=clamp(.5+(A[m+i]-L/4)/(sx*5))*255}}return d}
