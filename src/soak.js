// The colour of the opening: paper that soaks away from the middle outwards, with a torn, wet edge. It is a small plain canvas over the painting and never touches the graphics card, which is busy with the valley at that moment.
// soft cloudy noise that repeats at its edges
function clouds(N=256){const f=new Float32Array(N*N);let s=7,a=.5/.97;const rnd=()=>(s=(s*1664525+1013904223)>>>0)/4294967296;for(const n of [4,8,16,32,64]){const g=Float32Array.from({length:n*n},rnd),q=N/n;for(let j=0;j<N;j++){const J=j/q|0,y0=J*n,y1=(J+1)%n*n;let w=j/q-J;w=w*w*(3-2*w);for(let i=0;i<N;i++){const I=i/q|0,I1=(I+1)%n;let u=i/q-I;u=u*u*(3-2*u);f[j*N+i]+=a*((g[y0+I]*(1-u)+g[y0+I1]*u)*(1-w)+(g[y1+I]*(1-u)+g[y1+I1]*u)*w)}}a*=.5}return [f,rnd]}
const ss=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
// play(ms,at) lets it soak: at(x) hears how far it is (0 to 1), and the promise ends with the last of the paper
export function soak(box){const W=box.clientWidth,H=box.clientHeight,k=Math.min(.6,Math.sqrt(190000/(W*H))),w=Math.max(1,Math.round(W*k)),h=Math.max(1,Math.round(H*k)),c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d',{willReadFrequently:true});if(!g)return null;
  // for every point: when the water reaches it, and the colour of its paper
  const [n,rnd]=clouds(),when=new Uint16Array(w*h),paper=new Uint32Array(w*h),pic=g.createImageData(w,h),out=new Uint32Array(pic.data.buffer),Q=1024;
  for(let y=0,i=0;y<h;y++){const v=1-(y+.5)/h,Y=v*H/620*256,j=Math.floor(Y),fy=Y-j,r0=(j&255)*256,r1=(j+1&255)*256,b=((v*H/190*256)&255)*256;for(let x=0;x<w;x++,i++){const u=(x+.5)/w,X=u*W/620*256,l=Math.floor(X),fx=X-l,p=l&255,q=l+1&255,a=(n[r0+p]*(1-fx)+n[r0+q]*fx)*(1-fy)+(n[r1+p]*(1-fx)+n[r1+q]*fx)*fy;
    when[i]=(a*.55+n[b+((u*W/190*256)&255)]*.12+Math.abs(v-.56)*.85+Math.abs(u-.5)*.18)*Q;const f=1+(rnd()-.5)*.05+(a-.5)*.05;paper[i]=255<<24|Math.min(255,200*f)<<16|226*f<<8|239*f}}
  // the wet edge: how solid it is and how much blue it holds, by how long ago the water came
  const lo=Math.round(-.06*Q),hi=Math.round(.16*Q),solid=new Uint8Array(hi-lo),blue=new Float32Array(hi-lo);for(let d=lo;d<hi;d++){const t=d/Q,m=ss(-.015,.05,t),e=ss(-.06,0,t)*(1-ss(0,.16,t))*.26*m,a=1-m+e;solid[d-lo]=a*255;blue[d-lo]=a?e/a:0}
  const draw=r=>{const R=Math.round(r*Q);for(let i=0;i<out.length;i++){const d=R-when[i];if(d<lo)out[i]=paper[i];else if(d>=hi)out[i]=0;else{const P=paper[i],t=blue[d-lo],s=1-t;out[i]=solid[d-lo]<<24|((P>>16&255)*s+92*t)<<16|((P>>8&255)*s+43*t)<<8|((P&255)*s+26*t)}}g.putImageData(pic,0,0)};draw(-1);box.prepend(c);
  let late=0,all=0;   // frames that came too late to look smooth, out of all of them
  const struggling=()=>late>3&&late>all/2;
  return {canvas:c,struggling,play:(ms,at)=>new Promise(end=>{let t=0,prev=0;const step=now=>{if(!c.isConnected)return end();if(prev){t+=Math.min(struggling()?200:50,now-prev);all++;if(now-prev>45)late++}prev=now;const x=Math.min(1,t/ms),y=x*x*(3-2*x);draw(.24+y*1.1);at(x);x<1?requestAnimationFrame(step):end()};requestAnimationFrame(step)})}}
