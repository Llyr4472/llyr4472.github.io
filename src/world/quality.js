// How sharp the valley is drawn. Plain sums, so it can be tested without a screen.
// A level is a pixel ratio. The first is the sharpest this device may ever get.
export function levels(coarse,ratio){const top=Math.min(ratio||1,2);
  return coarse?[...new Set([2,1.75,1.5,1.3,1.1,.95].map(x=>Math.min(x,Math.max(top,.95))))]:[1,.86,.74,.62,.52].map(x=>x*top)}
// where to begin before anything has been timed
export const first=(coarse,L)=>coarse?Math.max(0,L.findIndex(x=>x<=1.5)):0;
// part of a frame costs the same at any size, the rest grows with the number of points
export const guess=(ms,from,to)=>ms*(.3+.7*(to/from)**2);
// ms: what one finished frame took at level i. Says which level to show, and whether to draw only every second time the screen asks (an even 30 looks better than an uneven 40)
export function choose(ms,i,L,coarse){const fits=b=>L.findIndex(x=>guess(ms,L[i],x)<=b),fast=fits(coarse?9.5:12.5);
  if(fast>=0)return {level:fast,every:1};
  if(guess(ms,L[i],L.at(-1))<=13.5)return {level:L.length-1,every:1};
  const calm=fits(25);return {level:calm<0?L.length-1:Math.max(coarse?1:0,calm),every:2}}
// Sharpness is only ever given up to reach 60 pictures a second, never to chase a faster screen.
// Watches the real frames and steps in within a second, by as many levels as it takes. `top` is the sharpest level there is room for.
export function pace({L,level=0,every=1,coarse=false}){
  const p={level,every,top:level,period:16.7,room:false};let win=[],span=0,skip=3,was=null,good=0,lock=0,tries=0,wait=20000,rose=-1e9;
  const reset=()=>{win=[];span=0;skip=3},mid=a=>a[a.length>>1];
  p.reset=reset;
  // one level sharper, asked for by `room` and done by the caller at a moment when nothing moves
  p.rise=now=>{p.room=false;p.level--;p.top=Math.min(p.top,p.level);rose=now;wait=12000;reset()};
  // ms: since the frame drawn before; tick: the shortest wait between two calls of the screen lately; now: the clock. True when level or every changed
  p.feed=(ms,tick,now)=>{if(skip){skip--;return false}win.push(ms);span+=ms;if(span<520||win.length<8)return false;
    const m=mid(win.sort((a,b)=>a-b));win=[];span=0;p.last=m;if(tick>3&&tick<p.period*.85)p.period=tick;
    if(coarse&&p.period<9.5&&p.every===1&&m>p.period*1.25){p.every=2;reset();return true}   // a phone with a fast screen gets every picture of it, unless it cannot keep up: then an even 60 is smoother than an uneven 90
    const goal=Math.max(p.period*p.every,16.7),over=m/goal;
    if(was){   // the last step down: did it help?
      if(m>was.m*.93){if(over>1.25&&++tries<2&&p.level<L.length-1){p.level=L.length-1;reset();return true}
        p.level=was.level;p.every=was.every;if(p.period<m/p.every)p.period=m/p.every;lock=now+60000;was=null;tries=0;reset();return true}   // no: the screen itself is held back (a phone saving power), so sharpness comes back
      was=null;tries=0}
    if(over>1.28&&now>lock){good=0;p.room=false;if(now-rose<15000){rose=-1e9;p.level++;wait=120000;reset();return true}   // that was one level too many: back at once, and no more tries for a long while
      if(p.level<L.length-1){was={m,level:p.level,every:p.every};const want=L[p.level]*Math.sqrt(1.05/over);let n=p.level+1;while(n<L.length-1&&L[n]>want)n++;p.level=n}
      else if(p.every===1&&p.period>12){p.every=2;p.level=Math.min(L.length-1,Math.max(p.top,L.length-3))}else return false;
      reset();return true}
    good=over<1.12?good+Math.max(m*8,520):0;
    if(good>wait&&now>lock&&p.level>0){good=0;p.room=true}   // there is power to spare
    return false};
  return p}
