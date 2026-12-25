import {readFileSync} from 'node:fs';
import test from 'node:test';import assert from 'node:assert/strict';
import {PLACES,STOPS,pathAt,stopAt,nearest,dayAt,follow,HAND,FINGER,hand,settle,raise,LAND,pulse} from '../src/world/path.js';
const at=s=>{const p={},l={};pathAt(s,p,l);return {p,l}};
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
test('six places in flight order with their pages',()=>{
  assert.deepEqual(PLACES.map(p=>p.id),['swayambhu','durbar','patan','nyatapola','boudha','dharahara']);
  assert.deepEqual(PLACES.map(p=>p.page),['/about/','/work/','/projects/','/credentials/','/writing/','/contact/']);
});
test('stops are evenly spread over the scroll',()=>{
  [0,1,2,3,4,5,6].map(i=>i/6).forEach((s,i)=>assert.ok(Math.abs(stopAt(i)-s)<1e-9));
});
test('nearest place and how far it is',()=>{
  const n=nearest(1/6+.01);assert.equal(n.i,1);assert.ok(Math.abs(n.d-.06)<1e-9);
});
test('the camera never lurches',()=>{
  for(let s=0;s<1;s+=.001)assert.ok(dist(at(s).p,at(s+.001).p)<=5.3,'lurch at '+s.toFixed(3)+': '+dist(at(s).p,at(s+.001).p).toFixed(2));
});
test('the camera eases a little at every stop',()=>{
  for(let i=0;i<7;i++)for(const side of [-1,1]){const leg=side<0?i-1:i;if(leg<0||leg>5)continue;
    let len=0;for(let k=0;k<200;k++)len+=dist(at((leg+k/200)/6).p,at((leg+(k+1)/200)/6).p);
    const here=dist(at(i/6).p,at(i/6+side*.001).p)/.006;assert.ok(here<.85*len,`${STOPS[i].id} side ${side}: ${here.toFixed(0)} of ${len.toFixed(0)}`)}
});
test('the camera always looks roughly north',()=>{
  for(let s=0;s<=1;s+=.002){const {p,l}=at(s),x=l.x-p.x,z=l.z-p.z;assert.ok(z<0&&Math.abs(x)<=1.75*Math.abs(z),'turned away at '+s.toFixed(3))}
});
test('every stop frames its own place',()=>{
  for(let i=1;i<7;i++){const {p,l}=at(stopAt(i)),[x,z]=STOPS[i].at;const a=Math.atan2(l.x-p.x,p.z-l.z),b=Math.atan2(x-p.x,p.z-z);assert.ok(Math.abs(a-b)<.14,STOPS[i].id);const d=Math.hypot(x-p.x,z-p.z);assert.ok(d>45&&d<110,STOPS[i].id+' '+d)}
});
test('at an even scroll the flight speeds up once and slows down once on every leg, and every bit of scroll moves you about as far as the last',()=>{const P=s=>{const a={},b={};pathAt(s,a,b);return [a.x,a.y,a.z]},D=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);for(let l=0;l<6;l++){const v=[];for(let i=0;i<40;i++)v.push(D(P((l+i/40)/6),P((l+(i+1)/40)/6)));const top=v.indexOf(Math.max(...v));for(let i=1;i<40;i++)assert.ok(i<=top?v[i]>=v[i-1]*.97:v[i]<=v[i-1]*1.03,'leg '+(l+1)+' at '+i+': '+v.map(x=>x.toFixed(1)).join(' '));assert.ok(Math.max(...v)*40/v.reduce((a,b)=>a+b)<1.35,'leg '+(l+1)+' rushes');assert.ok(Math.max(...v)/Math.min(...v)<1.8,'leg '+(l+1)+' feels uneven: '+(Math.max(...v)/Math.min(...v)).toFixed(2))}});
test('the flight opens on the whole valley, then comes in close to Swayambhunath, then visits the rest',()=>{assert.deepEqual(STOPS.map(s=>s.id),['arrival',...PLACES.map(p=>p.id)]);const far=at(0).p,near=at(stopAt(1)).p,d=p=>Math.hypot(p.x,p.z);assert.ok(d(near)<.5*d(far),d(near)+' of '+d(far))});
test('the light at every place is the light its painting was made in',()=>{[0,.1,.2,.4,.6,.8,1].forEach((v,i)=>assert.ok(Math.abs(dayAt(stopAt(i))-v)<1e-9,i));for(let s=0;s<1;s+=.01)assert.ok(dayAt(s+.01)>dayAt(s))});
test('the flight never turns sharply',()=>{let was=null;for(let s=0;s<1;s+=.001){const a=at(s).p,b=at(Math.min(1,s+.001)).p,m=dist(a,b)||1,u=[(b.x-a.x)/m,(b.y-a.y)/m,(b.z-a.z)/m];if(was){const c=Math.acos(Math.min(1,u[0]*was[0]+u[1]*was[1]+u[2]*was[2]))*180/Math.PI;assert.ok(c<7,s.toFixed(3)+': '+c.toFixed(1)+' degrees')}was=u}});
test('when the hand stops the camera stops with it: softly, but within half a second',()=>{const c={x:0,v:0,z:0};let y=0;for(let i=0;i<240;i++){y+=1/240;follow(c,y,HAND,1/120)}const left=y-c.x;for(let i=0;i<60;i++)follow(c,y,HAND,1/120);assert.ok(y-c.x<.12*left,(100*(y-c.x)/left).toFixed(0)+'% still to go');assert.ok(left/.5<.3,'it trails the hand by '+(left/.5).toFixed(2)+' s')});
test('the camera starts gently, settles in under a second and never swings past the hand',()=>{const c={x:0,v:0,z:0},L=[0];for(let i=0;i<240;i++){follow(c,1,HAND,1/120);L.push(c.x)}assert.ok(L[6]<.03,'first twentieth of a second '+L[6]);assert.ok(L[120]>.98,'after one second '+L[120]);for(let i=1;i<L.length;i++)assert.ok(L[i]>=L[i-1]&&L[i]<=1+1e-12)});
test('on a phone the view lifts each place clear of the box under it, more on shorter screens, and never on the landing or a laptop',()=>{for(const h of [600,760,844])assert.equal(raise(h,.5,0),0);for(let i=1;i<7;i++){assert.ok(raise(600,.6,stopAt(i))>.1);assert.ok(raise(600,.6,stopAt(i))>raise(760,.5,stopAt(i)));assert.ok(raise(760,.5,stopAt(i))>.05);assert.equal(raise(720,1.7,stopAt(i)),0)}assert.ok(raise(300,.9,1)<=.15);for(let s=0;s<1;s+=.002)assert.ok(Math.abs(raise(600,.6,s+.002)-raise(600,.6,s))<.005,'no jump at '+s)});
test('settling on a place is slow and soft and never swings past it',()=>{for(const v of [0,.5,2]){const c={x:.6,v,z:.65},L=[];for(let i=0;i<180;i++){follow(c,1,settle(c,1,HAND),1/60);L.push(c.x)}assert.ok(Math.max(...L)<1.0005,v+': '+Math.max(...L));assert.ok(L[29]<.99,'not a snap');assert.ok(L[120]>.985,'and not forever: '+L[120])}});
// The hand, the page and the camera together, run exactly as the valley runs them. acts: what a person does, each {t: when, go(t): how far the page has been moved, long: for how long, down: a finger is on the glass until then}
const ride=(acts,{touch=false,from=0,until=0,tap,frame=()=>1/60}={})=>{const h=hand(touch),c={x:from,v:0,z:from},L=[],at=[],w=touch?FINGER:HAND;let y=from;h.jump(from);until||=acts.at(-1).t+acts.at(-1).long+3;let tapped=false;
  for(let t=0,dt;t<until;t+=dt){dt=frame();let down=false;for(const a of acts){const u=t-a.t;if(u<0||u>a.long)continue;if(a.down&&u<a.down)down=true;if(touch?!a.begun:Math.abs(a.go(u+dt)-a.go(u))>1e-4)h.push(c.x,touch);a.begun=true;y=Math.min(6,Math.max(0,y+a.go(u+dt)-a.go(u)))}
    if(tap&&t>=tap&&!tapped){tapped=true;h.push(c.x,true)}
    if(h.step(y,dt,down,c.x)){y=h.at;h.landed(y)}follow(c,h.at,h.easing?settle(c,h.at,w,touch?LAND:6):w,dt);L.push(c.x);at.push(t+dt)}return {L,at,y,end:L.at(-1),top:Math.max(...L),low:Math.min(...L)}};
const S=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)},NOTCH=100/845;
const pad=(t,len,T=.3)=>({t,long:T*7,go:u=>len*(1-Math.exp(-u/T))*S(u/.06)}),wheel=(t,n,gap=.05,d=NOTCH)=>({t,long:n*gap+.2,go:u=>{let s=0;for(let i=0;i<n;i++)s+=d*S((u-i*gap)/.15);return s}}),swipe=(t,len,T=.3)=>({t,long:.2+T*7,down:.2,go:u=>u<.2?len*.45*u/.2:len*(.45+.55*(1-Math.exp(-(u-.2)/T)))});
const lands=(r,at,what)=>{assert.ok(Math.abs(r.end-at)<.003,what+' rests at '+r.end.toFixed(3));assert.ok(Math.abs(r.y-r.end)<.003,what+': the page is at '+r.y)};
test('one scroll takes you to the next place, on a touchpad, with a wheel and with a finger, and never past it',()=>{for(const from of [0,1,3]){
  for(const len of [.25,.4,.6,.9,1.2,1.5,1.9])for(const T of [.15,.3,.45]){const r=ride([pad(.1,len,T)],{from});lands(r,from+1,'touchpad '+len+' over '+T);assert.ok(r.top-from<1.05,'touchpad '+len+' over '+T+' swings to '+(r.top-from).toFixed(3))}
  for(const n of [2,3,5,8,10,12])for(const gap of [.025,.05,.08]){const r=ride([wheel(.1,n,gap)],{from});lands(r,from+1,n+' notches every '+gap);assert.ok(r.top-from<1.12,n+' notches every '+gap+' swing to '+(r.top-from).toFixed(3))}
  for(const len of [.25,.4,.7,1,1.4,1.8]){const r=ride([swipe(.1,len)],{from,touch:true});lands(r,from+1,'swipe '+len);assert.ok(r.top-from<1.05,'swipe '+len+' swings to '+(r.top-from).toFixed(3))}}});
test('and one scroll back takes you one place back',()=>{lands(ride([pad(.1,-.8)],{from:3}),2,'touchpad');lands(ride([wheel(.1,4,.05,-NOTCH)],{from:3}),2,'wheel');lands(ride([swipe(.1,-.8)],{from:3,touch:true}),2,'swipe')});
test('two scrolls take you two places, also when the second comes while the first is still landing',()=>{for(const gap of [1,1.6,2.5]){lands(ride([pad(.1,.7,.2),pad(.1+gap,.7,.2)]),2,'touchpad after '+gap);lands(ride([wheel(.1,5),wheel(.1+gap,5)]),2,'wheel after '+gap)}for(const gap of [.45,.7,1,1.6])lands(ride([swipe(.1,.6),swipe(.1+gap,.7)],{touch:true}),2,'swipe after '+gap)});
test('someone who turns the wheel in short bursts until the place appears does not fly past it',()=>{for(const gap of [.3,.4])lands(ride([wheel(.1,3),wheel(.1+gap,3)]),1,'two quick bursts '+gap+' apart')});
test('a single notch of the wheel is a scroll too, whatever the height of the window',()=>{for(const px of [600,720,845,1080,1300])for(const d of [1,-1])lands(ride([wheel(.1,1,.05,d*100/(1.1*px))],{from:2}),2+d,'a notch at '+px)});
test('a tiny nudge is yours: nothing pulls you back or on',()=>{for(const d of [.03,.05]){const r=ride([pad(.1,d,.1)],{from:2});assert.ok(Math.abs(r.end-2-d)<.02,d+' became '+(r.end-2).toFixed(3))}});
test('a tap while it glides does not stop it, and turning round is obeyed',()=>{lands(ride([swipe(.1,.6)],{touch:true,tap:1}),1,'tap');lands(ride([pad(.1,.8,.15),pad(.8,-.6,.15)],{from:2}),2,'turned round')});
test('one long steady scroll flies through, slowing softly at every place, never stopping and never going backwards',()=>{const v=.9,r=ride([{t:0,long:8,go:u=>v*u}]);for(let i=1;i<r.L.length;i++)assert.ok(r.L[i]>=r.L[i-1]-2e-3,'back at '+r.L[i]);const s=r.L.slice(1).map((x,i)=>[(x-r.L[i])*60/v,x]).filter(q=>q[1]>.5&&q[1]<5.4).map(q=>q[0]);assert.ok(Math.min(...s)>.33,'slowest '+Math.min(...s));assert.ok(Math.min(...s)<.8);assert.ok(Math.max(...s)<1.45,'fastest '+Math.max(...s));lands(r,6,'the end')});
test('whatever anyone does, it comes to rest on a place or on a tiny nudge from one, with the page where the picture is',()=>{let s=7;const rnd=()=>(s=(s*16807)%2147483647)/2147483647;for(let k=0;k<400;k++){const touch=rnd()<.4,acts=[];let t=.1;for(let i=0,n=1+rnd()*4|0;i<n;i++){const d=rnd()<.7?1:-1;acts.push(touch?swipe(t,d*(.1+rnd()*1.5),.1+rnd()*.4):rnd()<.5?pad(t,d*(.05+rnd()*1.8),.1+rnd()*.4):wheel(t,1+rnd()*9|0,.02+rnd()*.12,d*NOTCH));t+=.25+rnd()*1.5}const r=ride(acts,{touch,from:rnd()*7|0}),near=Math.abs(r.end-Math.round(r.end));assert.ok(near<.1,k+' '+(touch?'touch':'wheel')+' rests at '+r.end);assert.ok(Math.abs(r.y-r.end)<.003,k+': page '+r.y+', picture '+r.end);assert.ok(r.low>=-1e-9&&r.top<=6+1e-9)}});

// how a finger feels, at any speed the phone can draw: 60, 30, 20 and 12 pictures a second, and an uneven mix
const PACES={60:()=>()=>1/60,30:()=>()=>1/30,20:()=>()=>1/20,12:()=>()=>1/12,uneven:()=>{let i=0;return ()=>[1/60,1/60,1/15,1/60,1/30,1/9][i++%6]}};
test('on a phone the glide starts when the finger lifts, however long the page coasts, and lands within a second at any frame rate',()=>{for(const [name,pace] of Object.entries(PACES))for(const len of [.3,.6,1.2])for(const T of [.15,.3,.7])for(const d of [1,-1]){const r=ride([swipe(.1,d*len,T)],{from:3,touch:true,frame:pace()}),what=name+' a second, swipe '+d*len+' coasting '+T;lands(r,3+d,what);const there=r.at[r.L.findIndex(x=>Math.abs(x-3-d)<.03)]-.3;assert.ok(there<1.05,what+' takes '+there.toFixed(2)+' s');assert.ok((d>0?r.top-3:3-r.low)<1.02,what+' swings past')}});
test('on a phone the picture stays under the finger',()=>{for(const [name,pace] of Object.entries(PACES)){const v=.8,r=ride([{t:0,long:1,down:1,go:u=>v*u}],{touch:true,until:.8,frame:pace()}),lag=v*r.at.at(-1)-r.end;assert.ok(lag/v<.13,name+': '+(lag/v).toFixed(3)+' s behind')}});
test('a quick flick is enough, a second flick on the way takes you one further, and one back turns you round',()=>{const flick=(t,d)=>({t,long:1.5,down:.08,go:u=>u<.08?d*.06*u/.08:d*(.06+.3*(1-Math.exp(-(u-.08)/.25)))});for(const [name,pace] of Object.entries(PACES)){lands(ride([flick(.1,1)],{touch:true,frame:pace()}),1,name+' flick');lands(ride([flick(.1,1),flick(.55,1)],{touch:true,frame:pace()}),2,name+' two flicks');lands(ride([flick(.1,-1),flick(.45,1)],{from:3,touch:true,frame:pace()}),3,name+' there and back')}});
test('coming to rest under a finger is soft and never swings past',()=>{for(const v of [0,1,3]){const c={x:.4,v,z:.45},L=[];for(let i=0;i<90;i++){follow(c,1,settle(c,1,FINGER,LAND),1/60);L.push(c.x)}assert.ok(Math.max(...L)<1.0005,v+': '+Math.max(...L));assert.ok(L[8]<.9,'not a snap: '+L[8]);assert.ok(L[59]>.985,'there in a second: '+L[59])}});

// Late frames, as on a busy laptop: the notches arrive as events, the browser glides the page for a moment after each, and the valley only sees both when it next draws
const hitchy=(ev,from,frame)=>{const h=hand(false),c={x:from,v:0,z:from};h.jump(from);let t=0,k=0,put=0;const page=t=>from+put+ev.reduce((s,e)=>s+e.d*S((t-e.t-.02)/.15),0);
  while(t<ev.at(-1).t+4){const real=frame(),dt=Math.min(.15,real);t+=real;while(k<ev.length&&ev[k].t<=t){h.push(c.x,false);k++}const y=page(t);if(h.step(y,dt,false,c.x)){put+=h.at-y;h.landed(page(t))}follow(c,h.at,h.easing?settle(c,h.at,HAND):HAND,dt)}return {end:c.x,y:page(t)}};
test('turning round in mid-flight takes you to a place, not to somewhere between',()=>{for(let g=.45;g<1.3;g+=.02){const r=ride([wheel(.1,4),wheel(g,4,.05,-NOTCH)],{from:2});assert.ok(Math.abs(r.end-Math.round(r.end))<.1,'after '+g.toFixed(2)+' s rests at '+r.end)}});
test('a late frame never leaves you stranded between two places',()=>{let s=7;const rnd=()=>(s=(s*16807)%2147483647)/2147483647;for(let i=0;i<1500;i++){const ev=[],late=rnd()*.12,again=.6+rnd()*.05;for(let j=0;j<4;j++)ev.push({t:.1+j*.05,d:NOTCH});for(let j=0;j<4;j++)ev.push({t:again+j*.05,d:-NOTCH});
  const r=hitchy(ev,2,()=>rnd()<late?.06+rnd()*.25:1/60);assert.ok(Math.abs(r.end-Math.round(r.end))<.1,i+' rests at '+r.end);assert.ok(Math.abs(r.y-r.end)<.003,i+': page '+r.y+', picture '+r.end);assert.ok(r.end>.9&&r.end<3.1,i+' flew off to '+r.end)}});

test('a slow phone keeps real time, and a single late frame is not a leap',()=>{for(const fps of [60,30,20,12,8]){const b=pulse();for(let i=0;i<20;i++)b(1/fps);assert.ok(Math.abs(b(1/fps)-1/fps)<1e-9,fps+' a second')}const b=pulse();for(let i=0;i<30;i++)b(1/60);assert.ok(b(.25)<=.06);assert.ok(Math.abs(b(1/60)-1/60)<1e-9)});
