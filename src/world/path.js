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
// A wheel comes in steps, so it is smoothed; a finger is already smooth, and anything slower than this feels like pulling on elastic.
export const HAND=12,FINGER=28;
export function follow(c,to,w,dt){const e=Math.exp(-w*dt);c.z=to+(c.z-to)*e;const d=c.x-c.z,q=(c.v+w*d)*dt;c.v=(c.v-w*q)*e;c.x=c.z+(d+q)*e;return c.x}
// how softly it comes to rest on a place by itself: slow, yet never so slow that the speed it already has would carry it past
export const settle=(c,to,w,soft=6)=>{const d=Math.abs(to-c.x),s=Math.sign(to-c.x);return Math.min(w,Math.max(soft,d>1e-6?1.3*c.v*s/d:w))};
export const LAND=8.5;   // softness of that rest on a phone: there in about a second
// The hand on the page, in legs. One scroll, of any kind, takes you to the next place: let go and the camera glides on to the place you were heading for. A place you cross brakes you softly, and far more firmly once the scroll is fading out by itself, so it never carries you past. A tiny nudge stays where you left it, and pushing on simply flies on.
export function hand(touch){const NUDGE=touch?.08:.06,PAST=.45,FLICK=.35,h={at:0,easing:false};let p=0,off=0,from=0,start=0,goal=null,dir=0,v=0,peak=0,low=0,quiet=0,tired=0,busy=false,ended=false;
  const back=()=>dir>0?Math.floor(h.at+1e-6):Math.ceil(h.at-1e-6);
  // a new push: only places crossed from here on count. If the last one was still running, the place it was heading for is already yours
  const begin=running=>{from=running&&dir?dir>0?Math.ceil(h.at-1e-6):Math.floor(h.at+1e-6):h.at;start=h.at;goal=null;dir=0;v=peak=quiet=tired=0;busy=true};
  // pushed again while it was still gliding: go on from what is on the screen
  const again=cam=>{if(touch)v=peak=0;const x=h.easing?cam:h.at;if(h.easing&&(touch||Math.abs(h.at-x)<.3))from=h.at;ended=h.easing=false;busy=true;off+=p-x;h.at=p=start=x;quiet=tired=0};
  const move=(r,fading)=>{const LOW=fading?.015:.2,ZONE=fading?.6:.3,D=r-p,to=Math.sign(D),n=Math.ceil(Math.abs(D)/.02);if(to!==dir){if(dir)from=start=h.at;dir=to}
    for(let i=0;i<n;i++){p+=D/n;const k=back(),x=clamp(Math.abs(h.at-k)/ZONE),brake=(k-from)*dir>1e-3?LOW+(1-LOW)*x*x*(3-2*x):1,lag=(p-h.at)*dir,q=h.at+D/n*brake*(1+clamp(lag*1.5,-.5,.3));h.at=clamp(lag<0?q:dir>0?Math.min(q,p):Math.max(q,p),0,LEGS)}p=r};
  const rest=flick=>{const x=h.at;if(goal!==null&&!flick&&Math.abs(x-start)<.03)h.at=goal;else if(dir){const k=back(),d=Math.abs(x-k),next=dir>0?Math.floor(from+1e-6)+1:Math.ceil(from-1e-6)-1;   // counted from a place, also when you turned round in mid-flight
   
    // a scroll made before the last one had finished takes you one place further than that one did
    if((from-start)*dir>1e-3&&(x-start)*dir>=(flick?0:.25)&&(next-x)*dir>0)h.at=clamp(next,0,LEGS);else if((k-from)*dir>1e-3&&d<=PAST)h.at=k;else if(d>=(flick?1e-3:NUDGE))h.at=clamp(k+dir,0,LEGS)}
    goal=h.at;h.easing=Math.abs(h.at-x)>1e-4};
  // put somewhere by the page itself: no feeling, no rest
  h.jump=y=>{h.at=p=from=start=y;off=dir=v=peak=0;goal=null;busy=ended=h.easing=false};
  // the page was brought to where the picture is
  h.landed=y=>{p=y;off=0};
  // a person pushes: cam is where the camera is now, finger says it is a touch on the glass
  h.push=(cam,finger)=>{if(ended){if(finger)again(cam)}else if(h.easing)again(cam);else if(!busy)begin();else if(finger){off+=p-h.at;p=h.at;begin(true)}else quiet=0};
  // once a frame: y is where the page is. Says true when the page should be brought to h.at
  h.step=(y,dt,down,cam)=>{const r=y-off,D=r-p,moved=Math.abs(D)>(touch&&ended?1e-4:.0016);   // a phone's page must have truly stopped before it is put in its place
    v+=((moved?Math.abs(D)/dt:0)-v)*(1-Math.exp(-dt/.08));peak=Math.max(v,peak*Math.exp(-dt/1.5));
    const lull=Math.min(dt,.034);   // one late frame is not a hand gone quiet
    if(!busy){if(moved)h.jump(y);return false}
    // it is already gliding to its place. What is left of the old push means nothing; a scroll that picks up speed again is a new one
    if(ended){if(moved){p=r;quiet=0}else quiet+=lull;low=Math.min(low,v);if(!touch&&v>low*1.6+.5){again(cam);return false}if(quiet>.15){busy=ended=false;return true}return false}
    const fading=!down&&(touch||v<.78*peak||v>2);if(moved){move(r,fading);quiet=0}else if(!down)quiet+=lull;
    // the finger has left the glass: where you are going is clear at once, so fly there now. The page's own coasting, long on some phones, means nothing any more
    if(touch&&!down&&dir){const gone=Math.abs(h.at-start),flick=v>FLICK&&gone>.004;if(flick||gone>=NUDGE){rest(flick);p=r;ended=true;quiet=0;low=v;return false}}
    tired=fading&&v<.6?tired+lull:0;if(tired>.04){rest();p=r;ended=true;quiet=0;low=v}else if(!down&&quiet>.15){busy=false;rest();return true}return false};
  return h}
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

// How much time a frame stands for. A phone that is always slow keeps real time, so nothing runs in slow motion; a single late frame counts as a short one, so nothing leaps
export const pulse=()=>{let usual=1/60;return raw=>{const dt=Math.min(.15,Math.max(.004,Math.min(raw,Math.max(.05,usual*1.4))));usual+=(Math.min(.15,raw)-usual)*.2;return dt}};
