import {readFileSync} from 'node:fs';
import test from 'node:test';import assert from 'node:assert/strict';
import {PLACES,STOPS,pathAt,stopAt,nearest,dayAt,follow,HAND,raise} from '../src/world/path.js';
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
// a person scrolls by wheel until the box of a place shows, needs a moment to react, then stops; px is one leg on a laptop screen
const person=(rate,react,vh=768)=>{const px=vh*Number(readFileSync('src/style.css','utf8').match(/top:calc\((\d+)vh\*var\(--i\)\)/)[1])/100,c={x:0,v:0,z:0},N=[],dt=1/120;let next=0,stop=null,top=0;const cam=s=>at(s/6).p;for(let t=0;t<40;t+=dt){if((stop===null||t<stop)&&t>=next){N.push(t);next+=1/rate}let y=0;for(const a of N){const q=Math.min(1,Math.max(0,(t-a)/.15));y+=100*q*q*(3-2*q)}follow(c,y/px,HAND,dt);top=Math.max(top,c.x-y/px);if(stop===null&&c.x>1-Number(readFileSync('src/app.js','utf8').match(/show\(d<(\.\d+)/)[1]))stop=t+react;if(stop!==null&&t>stop+3)break}
  let len=0;for(let k=0;k<200;k++)len+=dist(cam(1+k/200),cam(1+(k+1)/200));return {off:dist(cam(c.x),cam(1))/len,ahead:top}};
test('stop scrolling when a place appears and you are at that place',()=>{for(const [rate,react,max] of [[4,.35,.1],[8,.2,.1],[8,.35,.1],[8,.5,.15]]){const r=person(rate,react);assert.ok(r.off<max,rate+' a second, '+react+' s: '+(r.off*100).toFixed(1)+'% away');assert.ok(r.ahead<1e-9,'ahead of the hand')}});
test('when the hand stops the camera stops with it: softly, but within half a second',()=>{const c={x:0,v:0,z:0};let y=0;for(let i=0;i<240;i++){y+=1/240;follow(c,y,HAND,1/120)}const left=y-c.x;for(let i=0;i<60;i++)follow(c,y,HAND,1/120);assert.ok(y-c.x<.12*left,(100*(y-c.x)/left).toFixed(0)+'% still to go');assert.ok(left/.5<.3,'it trails the hand by '+(left/.5).toFixed(2)+' s')});
test('the camera starts gently, settles in under a second and never swings past the hand',()=>{const c={x:0,v:0,z:0},L=[0];for(let i=0;i<240;i++){follow(c,1,HAND,1/120);L.push(c.x)}assert.ok(L[6]<.03,'first twentieth of a second '+L[6]);assert.ok(L[120]>.98,'after one second '+L[120]);for(let i=1;i<L.length;i++)assert.ok(L[i]>=L[i-1]&&L[i]<=1+1e-12)});
test('on a phone the view lifts each place clear of the box under it, more on shorter screens, and never on the landing or a laptop',()=>{for(const h of [600,760,844])assert.equal(raise(h,.5,0),0);for(let i=1;i<7;i++){assert.ok(raise(600,.6,stopAt(i))>.1);assert.ok(raise(600,.6,stopAt(i))>raise(760,.5,stopAt(i)));assert.ok(raise(760,.5,stopAt(i))>.05);assert.equal(raise(720,1.7,stopAt(i)),0)}assert.ok(raise(300,.9,1)<=.15);for(let s=0;s<1;s+=.002)assert.ok(Math.abs(raise(600,.6,s+.002)-raise(600,.6,s))<.005,'no jump at '+s)});
