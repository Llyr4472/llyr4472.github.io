// The places and the one flight path through them. Plain maths, so it can be tested without a screen.
export const PLACES=[
  {id:'swayambhu',name:'Swayambhunath',ne:'स्वयम्भूनाथ',page:'/about/',at:[0,0],clear:0},
  {id:'durbar',name:'Kathmandu Durbar Square',ne:'हनुमानढोका',page:'/work/',at:[175,122],clear:50},
  {id:'patan',name:'Patan',ne:'पाटन',page:'/projects/',at:[290,400],clear:50},
  {id:'nyatapola',name:'Nyatapola, Bhaktapur',ne:'न्यातपोल',page:'/credentials/',at:[660,232],clear:48},
  {id:'boudha',name:'Boudha',ne:'बौद्ध',page:'/writing/',at:[470,-48],clear:56},
  {id:'dharahara',name:'Dharahara',ne:'धरहरा',page:'/contact/',at:[270,215],clear:46}];
// where the scroll rests: first the whole valley, then each place in turn
export const STOPS=[{id:'arrival',name:'Kathmandu valley',ne:'काठमाडौं उपत्यका',page:'/',at:[0,0],clear:0},...PLACES];
const LEGS=STOPS.length-1;
// the hour of the morning, 0 to 1: the first two legs share the first fifth of it
export const dayAt=s=>{const x=clamp(s)*LEGS;return x<2?x*.1:(x-1)/5};
// [camera], [what it looks at]; the first key of a leg is the stop it leaves
const from=(i,cam,look)=>{const [x,z]=PLACES[i].at;return [[x+cam[0],cam[1],z+cam[2]],[x+look[0],look[1],z+look[2]]]};
const KEYS=[
  [[[42,60,236],[4,82,-60]],[[28,52,140],[0,56,-18]]],
  [[[60,47,86],[-3,41,0]],[[116,46,134],[76,29,34]]],
  [from(1,[-7,24,74],[0,18,0]),[[222,60,352],[238,27,170]]],
  [from(2,[-8,22,70],[0,17,0]),[[455,62,440],[520,28,230]]],
  [from(3,[-12,27,88],[0,25.5,0]),[[566,66,182],[540,26,0]]],
  [from(4,[-6,32,76],[0,22,0]),[[376,62,196],[362,27,20]]]];
const END=from(5,[-12,35,80],[-1,27,0]);
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
// knots sit at the distance flown, so speed inside a leg stays even
const knots=[],vals=[];KEYS.forEach((leg,i)=>{const pts=[...leg,KEYS[i+1]?.[0]??END],d=[0];for(let k=1;k<pts.length;k++)d.push(d[k-1]+Math.hypot(...pts[k][0].map((v,a)=>v-pts[k-1][0][a])));leg.forEach((k,j)=>{knots.push(i+d[j]/d.at(-1));vals.push(k.flat())})});knots.push(LEGS);vals.push(END.flat());
// monotone cubic: speed never jumps at a key and the path never overshoots
const N=knots.length,slope=vals.map(()=>Array(6).fill(0));
for(let a=0;a<6;a++){const s=[];for(let i=0;i<N-1;i++)s.push((vals[i+1][a]-vals[i][a])/(knots[i+1]-knots[i]));
  for(let i=0;i<N;i++){if(i===0)slope[i][a]=s[0];else if(i===N-1)slope[i][a]=s[N-2];else if(s[i-1]*s[i]>0){const h0=knots[i]-knots[i-1],h1=knots[i+1]-knots[i],w1=2*h1+h0,w2=h1+2*h0;slope[i][a]=(w1+w2)/(w1/s[i-1]+w2/s[i])}}}
// you are the one flying: the same scroll moves you about the same way everywhere, only a little slower beside a place
const ease=f=>f*.66+f*f*(3-2*f)*.34;
// how the camera follows the hand: three equal softenings in a row. It starts from nothing, slows to nothing and cannot swing past.
export const HAND=11,FINGER=14;
export function follow(c,to,w,dt){const e=Math.exp(-w*dt);c.z=to+(c.z-to)*e;const d=c.x-c.z,q=(c.v+w*d)*dt;c.v=(c.v-w*q)*e;c.x=c.z+(d+q)*e;return c.x}
function curve(u,pos,look){let i=0;while(i<N-2&&u>=knots[i+1])i++;
  const h=knots[i+1]-knots[i],f=(u-knots[i])/h,f2=f*f,f3=f2*f,v=a=>(2*f3-3*f2+1)*vals[i][a]+(f3-2*f2+f)*h*slope[i][a]+(3*f2-2*f3)*vals[i+1][a]+(f3-f2)*h*slope[i+1][a];
  pos.x=v(0);pos.y=v(1);pos.z=v(2);look.x=v(3);look.y=v(4);look.z=v(5)}
// how far along each leg the camera has really flown, so an even scroll gives an even flight
const STEPS=400,flown=KEYS.map((_,leg)=>{const d=[0],a={},b={},l={};curve(leg,a,l);for(let k=1;k<=STEPS;k++){curve(leg+k/STEPS,b,l);d.push(d[k-1]+Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z));Object.assign(a,b)}return d.map(x=>x/d[STEPS])});
export function pathAt(s,pos,look){const x=clamp(s)*LEGS,leg=Math.min(LEGS-1,Math.floor(x)),e=ease(x-leg),d=flown[leg];let a=0,b=STEPS;while(b-a>1){const m=(a+b)>>1;if(d[m]<=e)a=m;else b=m}
  curve(leg+(a+(d[b]>d[a]?clamp((e-d[a])/(d[b]-d[a])):0))/STEPS,pos,look)}
export const stopAt=i=>i/LEGS;
export function nearest(s){const x=clamp(s)*LEGS,i=Math.round(x);return {i,d:Math.abs(x-i)}}
// on an upright screen the box covers the foot of the view, so the picture is lifted by this share of the screen. The landing has no box and stays as it is.
export const raise=(vh,aspect,s)=>{if(aspect>=1)return 0;const f=clamp(s*LEGS);return clamp(120/vh-.08,0,.15)*f*f*(3-2*f)};
