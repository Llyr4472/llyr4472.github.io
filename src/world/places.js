// The five landmark squares. Each is one painted geometry: origin at the middle of its square, ground at y 0, front to the south (+z).
import * as THREE from 'three';import {paint,merge,box,block,again,cyl,roof,gable} from './build.js';import {rnd,seed} from './textures.js';
// r: half width of the levelled square; a street runs south from it toward where you stand
export const STREET=74;
export const GROUND={durbar:{r:36,y:6},patan:{r:34,y:6},nyatapola:{r:32,y:6},boudha:{r:31,y:6},dharahara:{r:20,y:6}};
const GOLD='#e0a843',WHITE='#f1e8d6',STONE='#d8cdb6',PALE='#e2d8c3',BRICK='#b4573a',BRICK2='#c07a56',RED='#a63524',TIMBER='#4f2c24',TILE='#8d4a38',LIT='#ffcf6b',DARK='#3a2530';
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
const put=(g,x=0,y=0,z=0,ry=0,s=1)=>{if(s!==1)g.scale(s,s,s);if(ry)g.rotateY(ry);return g.translate(x,y,z)};
const ball=(r,x,y,z,w=8,h=6)=>again('s'+r+','+w+','+h,()=>new THREE.SphereGeometry(r,w,h)).translate(x,y,z);
const tip=(r,h,y,s=6,x=0,z=0)=>again('t'+r+','+h+','+s,()=>new THREE.ConeGeometry(r,h,s)).translate(x,y+h/2,z);
// a straight timber from p to q
const _o=new THREE.Object3D();const beam=(p,q,t,w=t)=>{_o.position.copy(p).add(q).multiplyScalar(.5);_o.up.set(0,1,0);_o.lookAt(q);_o.updateMatrix();return block(w,t,p.distanceTo(q)).applyMatrix4(_o.matrix)};
const four=f=>[0,1,2,3].map(i=>f(i*Math.PI/2));

function person(x,z,c,y=0,s=1){const r=rnd()*6.283,sit=rnd()<.16,P=[paint(cyl(.10,.23,sit?.3:.66,7,0),c),paint(cyl(.15,.14,.40,7,.62),c),paint(ball(.115,0,1.18,.01,7,6),'#9a6548'),paint(ball(.125,0,1.225,-.035,7,5),'#231b26'),paint(box(.07,.40,.09,.185,.56,.04),'#9a6548'),paint(box(.07,.40,.09,-.185,.56,.04),'#9a6548'),paint(box(.34,.13,.22,0,.88,0),rnd()<.5?'#f0e2c6':c)];return P.map((g,i)=>{if(sit&&i)g.translate(0,-.36,0);return put(g,x,y,z,r,s)})}
function crowd(n,r,skip){const C=['#b8352a','#e7b24a','#f0e6d2','#2f5f8f','#7c2f4a','#d9773c','#3f7a5e'],a=[];let k=0;while(a.length<n*4&&k++<900){const t=rnd()*6.283,q=Math.sqrt(rnd())*r,x=Math.cos(t)*q,z=Math.sin(t)*q;if(skip(x,z))continue;a.push(...person(x,z,C[(rnd()*C.length)|0]));if(rnd()<.4&&!skip(x+.7,z+.2))a.push(...person(x+.7,z+.2,C[(rnd()*C.length)|0]))}return a}
function flock(n,x,z,r){const a=[];for(let i=0;i<n;i++){const t=rnd()*6.283,q=Math.sqrt(rnd())*r,h=rnd()*6.283;a.push(paint(put(new THREE.OctahedronGeometry(.16,0).scale(.7,.8,1.6),x+Math.cos(t)*q,.14,z+Math.sin(t)*q,h),i%4?'#5b6276':'#e9e3d8'))}return a}
function paving(r,c,c2){const a=[paint(cyl(r,r+1.2,5,56,-4.94),c)];const R=8;for(let i=0;i<R;i++){const g=new THREE.RingGeometry(r*i/R,r*(i+1)/R,56,1).rotateX(-Math.PI/2).translate(0,.1,0);a.push(paint(g,i%2?c:c2,0,.12))}for(let z=r-1.5;z<STREET;z+=2.5)a.push(paint(box(11,3,2.5,0,-2.97,z+1.25),(z/2.5|0)%2?c:c2,0,.06));for(const s of [-1,1])a.push(paint(box(.5,3.3,STREET-r+1.2,s*5.7,-3,(STREET+r)/2),STONE));return a}

// A tiered temple: stepped base with a front stair, carved timber, struts under wide tiled eaves, hung cloth, gilded tip.
function temple({tiers=3,w=8,steps=3,sh=.6,sw=.95,gold=false,first=.52,next=.34,shrink=.77,eave=1.8,deep=1,guard=null,cloth=true}={}){
  const a=[],base=w*1.22;let y=0;
  for(let i=0;i<steps;i++){const q=base+(steps-1-i)*sw*2;a.push(paint(box(q,sh*.92,q*deep,0,y),BRICK2,.1,.06),paint(box(q+.2,sh*.16,q*deep+.2,0,y+sh*.84),STONE));y+=sh}
  const run=steps*sw+.5,front=base*deep/2,n=steps*2,st=w*.34;for(let i=0;i<n;i++)a.push(paint(box(st,y*(n-i)/n-.03,run/n,0,0,front+run*(i+.5)/n),i%2?STONE:'#c9bca2'));
  if(guard)for(let i=0;i<steps;i++)for(const s of [-1,1])a.push(...guard(steps-1-i,s*(st/2+.95),y-sh*i,front+sw*i-.25+(i?0:-.3)));
  let cw=w*.86;
  for(let i=0;i<tiers;i++){const h=w*(i?next:first),d=cw*deep,rw=cw*eave,rh=w*.35;
    a.push(paint(box(cw*.94,h,d*.94,0,y),BRICK,.1,.08));
    for(const x of [-1,1])for(const z of [-1,1])a.push(paint(box(w*.05,h,w*.05,x*cw*.47,y,z*d*.47),TIMBER));
    for(const t of [0,1,2,3]){const along=t%2?d:cw,out=(t%2?cw:d)*.47,k=i?3:5,g=[];for(let j=0;j<k;j++){const x=(j-(k-1)/2)*along*.9/k,m=j===(k-1)/2;g.push(paint(box(along*.6/k,h*(i?.5:.62),.14,x,y+h*(i?.2:.06),out),m&&i===0?'#7a4a22':TIMBER));g.push(paint(box(along*.34/k,h*(i?.34:.44),.2,x,y+h*(i?.28:.1),out),m||(j+i)%2?LIT:DARK))}
      const s=i?4:6;for(let j=0;j<s;j++){const x=(j-(s-1)/2)*along*.96/s;g.push(paint(beam(V(x,y+h*.62,out),V(x*1.22,y+h*.99,out+(rw-cw)*.36),w*.026),j%2?'#8f3b2a':'#b98238'))}
      g.forEach(q=>a.push(q.rotateY(t*Math.PI/2)))}
    a.push(paint(box(cw*1.06,h*.09,d*1.06,0,y+h*.91),RED));y+=h;
    if(cloth){const c=rw*.80;a.push(paint(box(c,.30,c*deep,0,y-.16),i%2?'#d8b26a':'#b23a2a'))}
    const top=i===tiers-1&&gold,r=roof(rw,rh,cw*.6,y);if(deep!==1)r.scale(1,1,deep);a.push(paint(r,top?GOLD:TILE,top?1:.25,.10));
    for(const x of [-1,1])for(const z of [-1,1]){let p=null;for(let q=0;q<=4;q++){const t=q/4,e=(rw+(cw*.6-rw)*Math.pow(t,.72))/2,c=V(x*e,y+rh*t+(1-t)*(1-t)*rh*.28+.05,z*e*deep);if(p)a.push(paint(beam(p,c,w*.028),top?GOLD:'#b06a4c',top?1:0));else a.push(paint(tip(w*.02,w*.10,c.y,4,c.x,c.z),GOLD,1));p=c}}
    y+=rh*.86;cw*=shrink}
  {const f=Math.min(w,6.5)*.8;a.push(paint(cyl(.06*f,.17*w,f*.18,8,y),GOLD,1),paint(ball(f*.095,0,y+f*.26,0),GOLD,1),paint(tip(f*.045,f*.42,y+f*.3),GOLD,1))}
  return {a,h:y}}
const shift=(list,x=0,y=0,z=0,ry=0)=>list.map(g=>{if(ry)g.rotateY(ry);return g.translate(x,y,z)});

const beast=(kind,x,y,z,c='#cbbd9f',foot=STONE)=>{const s=Math.sign(x),a=[paint(box(1.3,.35,1.3,x,y,z),foot)],Y=y+.35;
  if(kind===4)for(const t of [0])a.push(paint(cyl(.26,.42,1.25,7).translate(x,Y,z),c),paint(box(.95,.36,.36,x,Y+.85,z),c),paint(ball(.26,x,Y+1.5,z),c));                                        // wrestlers
  else if(kind===3)a.push(paint(ball(.62,x,Y+.85,z-.1).scale(1,1,1),c),paint(ball(.42,x,Y+1.15,z+.6),c),paint(beam(V(x,Y+1.05,z+.95),V(x,Y+.2,z+1.1),.17),c),paint(box(.9,.6,.9,x,Y,z-.1),c));        // elephants
  else if(kind>0)a.push(paint(cyl(.24,.5,1.1,7).translate(x,Y,z-.1),c),paint(ball(.40,x,Y+1.3,z+.12),c),paint(box(.6,.5,.34,x,Y,z+.38),c),...(kind===1?[paint(beam(V(x+s*.2,Y+.8,z-.2),V(x+s*.75,Y+1.5,z-.5),.16,.5),c)]:[])); // lions, griffins
  else a.push(paint(tip(.46,1.35,Y,7,x,z),c),paint(ball(.22,x,Y+1.42,z),c),paint(tip(.2,.5,Y+1.55,6,x,z),GOLD,1));                                                                             // the two goddesses
  return a};

const pillar=(x,z,h=8,c=STONE)=>[paint(box(1.7,.7,1.7,x,0,z),c),paint(cyl(.34,.46,h,10,.7).translate(x,0,z),c),paint(cyl(.95,.3,.6,10,h+.7).translate(x,0,z),c),paint(cyl(.30,.62,1.1,8,h+1.3).translate(x,0,z),GOLD,1),paint(ball(.3,x,h+2.65,z),GOLD,1),paint(beam(V(x,h+1.5,z-.5),V(x,h+3.5,z-.15),.1,.5),GOLD,1)];
const kiosk=(x,y,z,s=1,c=PALE,g=1)=>{const a=[paint(box(1.5*s,.16*s,1.5*s,x,y,z),c)];for(const i of [-1,1])for(const j of [-1,1])a.push(paint(box(.16*s,1.1*s,.16*s,x+i*.56*s,y+.16*s,z+j*.56*s),c));a.push(paint(box(1.6*s,.16*s,1.6*s,x,y+1.22*s,z),c),paint(new THREE.SphereGeometry(.66*s,8,4,0,6.3,0,1.57).scale(1,1.15,1).translate(x,y+1.36*s,z),c),paint(tip(.12*s*g,.6*s*g,y+2.05*s,5,x,z),GOLD,1));return a};
const lamp=(x,y,z)=>paint(ball(.16,x,y,z,5,4),LIT);

export function durbar(){seed(21);const a=paving(GROUND.durbar.r,'#b98566','#c79a78');
  a.push(...shift(temple({tiers:3,w:9,steps:6,sh:1.25,sw:1.15,gold:true}).a,2,0,-10));                                                   // Taleju
  a.push(...shift(temple({tiers:3,w:6.4,steps:6,sh:.75,sw:.95}).a,21,0,6,-.12));                                                          // Maju Dega
  a.push(...shift(temple({tiers:3,w:10.5,steps:1,sh:.7,first:.42,next:.24,shrink:.62,eave:1.85}).a,-21,0,9,.16));                         // Kasthamandap
  {const w=6.2,y=12;a.push(paint(box(w,y,w,-19,0,-14),BRICK,.1,.08));for(let f=0;f<4;f++)for(let t=0;t<4;t++)for(const x of [-1.6,0,1.6]){const q=[paint(box(1.1,1.7,.16,x,f*2.9+.7,w/2),TIMBER),paint(box(.62,1.15,.22,x,f*2.9+.95,w/2),(f+t+x)%2?LIT:DARK)];q.forEach(g=>a.push(g.rotateY(t*Math.PI/2).translate(-19,0,-14)))}a.push(...shift(temple({tiers:4,w:6.6,steps:1,sh:.3,sw:.1,first:.34,next:.30,shrink:.80,eave:1.62}).a,-19,y,-14))} // Basantapur tower
  {const z=-19,x=24,w=20;a.push(paint(box(w,9,6,x,0,z),WHITE,0,.04),paint(box(w+.8,.6,6.8,x,8.8,z),PALE),paint(box(w*.96,1,.3,x,9.4,z+3.1),WHITE),paint(box(w+.6,1.4,7,x,0,z),STONE));for(let i=0;i<9;i++){const X=x+(i-4)*2.3;a.push(paint(cyl(.30,.36,6.3,8,2.4).translate(X,0,z+3.5),WHITE));if(i<8)a.push(paint(box(1.05,3.2,.2,X+1.15,3.4,z+3.0),i%3?'#5d7285':LIT))}} // Gaddi Baithak
  a.push(...pillar(7,16,7.5),...shift(temple({tiers:2,w:3.6,steps:2,sh:.4}).a,-6,0,21),...kiosk(14,0,20,1.5),...kiosk(-3,0,8,1.2));
  a.push(...crowd(46,30,(x,z)=>z<2||Math.hypot(x-21,z-6)<12||Math.hypot(x+21,z-9)<12||Math.hypot(x+6,z-21)<5||Math.hypot(x-7,z-16)<2),...flock(90,2,14,7.5));
  return merge(a)}

export function patan(){seed(22);const a=paving(GROUND.patan.r,'#b5795c','#c48d6c');
  // Krishna Mandir: dark weathered stone from the ground to the top, three open storeys ringed with little pavilions, a ribbed spire, and 21 golden pinnacles: 8, 8, 4 and the one on top
  const ROCK='#a08d77',EDGE='#b9a68d',DEEP='#6e5f55',WORN='#8f7e6b';
  {const k=[];let y=0;for(let i=0;i<4;i++){const q=17-i*1.7;k.push(paint(box(q,.62,q,0,y),i%2?WORN:ROCK,0,.12),paint(box(q+.25,.18,q+.25,0,y+.62),EDGE,0,.08));y+=.8}
    for(let i=0;i<6;i++)k.push(paint(box(3.4,3.2*(6-i)/6-.03,.5,0,0,5.95+.5*i+.25),i%2?EDGE:ROCK,0,.06));
    for(const [w,h,n,s] of [[10.6,4.0,2,1.25],[8.0,3.3,2,1.1],[5.8,2.8,1,.95]]){k.push(paint(box(w*.62,h,w*.62,0,y),DEEP,0,.1));
      for(const t of four(r=>r)){const c=Math.round(w/1.7);for(let j=0;j<c;j++){const x=(j-(c-1)/2)*w*.94/(c-1||1);k.push(paint(cyl(.17,.2,h*.7,6,y+.16).translate(x,0,w*.47).rotateY(t),EDGE),paint(box(.5,.18,.5,x,y,w*.47).rotateY(t),ROCK),paint(box(.62,.2,.5,x,y+h*.76,w*.47).rotateY(t),ROCK))}
        k.push(paint(box(w*.2,h*.62,.16,0,y+.1,w*.315).rotateY(t),EDGE),paint(box(w*.12,h*.5,.22,0,y+.1,w*.315).rotateY(t),LIT));
        // the carved frieze under each ledge: the Mahabharata and the Ramayana, from here a row of small figures
        const m=Math.round(w*1.9);for(let j=0;j<m;j++)k.push(paint(box(w*.62/m,h*.09,.16,(j-(m-1)/2)*w*1.1/m,y+h*.885,w*.56).rotateY(t),j%3?EDGE:DEEP))}
      k.push(paint(box(w*1.12,h*.16,w*1.12,0,y+h*.86),WORN,0,.08),paint(box(w*1.2,.2,w*1.2,0,y+h*1.0),EDGE,0,.06));y+=h+.1;
      for(const t of four(r=>r))for(let j=0;j<n;j++){const q=kiosk((j/2-.5)*w*1.02,0,w*.51,s*.92,j?EDGE:ROCK,1.7);q.forEach(g=>k.push(g.rotateY(t).translate(0,y,0)))}}
    // the spire: a square tower bending inwards, a broad rib up the middle of each side, cut across by ledges
    const H=8.8,r=t=>1.9*Math.pow(1-Math.pow(t,2.1),.7)+.3,N=11;for(let i=0;i<N;i++){const t=i/N,u=(i+1)/N,h=H/N,A=r(t),B=r(u),tier=(p,q,c,ry=0)=>paint(new THREE.CylinderGeometry(q*Math.SQRT2,p*Math.SQRT2,h*.86,4).rotateY(Math.PI/4+ry).translate(0,y+h*(i+.43),0),c,0,.1);
      k.push(tier(A*.86,B*.86,i%2?ROCK:WORN));for(const v of [0,1])k.push(paint(new THREE.CylinderGeometry(B*Math.SQRT2,A*Math.SQRT2,h*.86,4).rotateY(Math.PI/4).scale(v?1.04:.5,1,v?.5:1.04).translate(0,y+h*(i+.43),0),EDGE,0,.1));
      k.push(paint(box(B*1.94,h*.16,B*1.94,0,y+h*(i+.85)),DEEP,0,.06))}
    // four half towers lean on its foot
    for(const t of four(r=>r)){k.push(paint(box(1.5,1.5,.9,0,y,1.9).rotateY(t),ROCK,0,.08),paint(ball(.72,0,0,0,8,6).scale(1,1.9,.75).translate(0,y+1.6,1.95).rotateY(t),EDGE,0,.08),paint(box(.6,.95,.2,0,y+.15,2.32).rotateY(t),DEEP))}
    k.push(paint(cyl(.86,.86,.34,12,y+H),EDGE),paint(cyl(.5,.62,.3,10,y+H+.34),GOLD,1),paint(ball(.42,0,y+H+.95,0),GOLD,1),paint(tip(.16,1.5,y+H+1.2),GOLD,1));for(const s of [-1,1])k.push(...beast(2,s*2.6,0,10.2,EDGE,ROCK));a.push(...shift(k,0,0,-4))}
  a.push(...shift(temple({tiers:3,w:6.8,steps:3,gold:true}).a,-20,0,-10,.1),...shift(temple({tiers:2,w:6.2,steps:3}).a,-21,0,11,.14),...shift(temple({tiers:2,w:4.2,steps:2,sh:.45}).a,-11,0,20));
  // the palace: long brick front with one golden window and a gilded gate
  {const L=44,X=25;a.push(paint(box(8,8.4,L,X,0,-3),BRICK,.1,.06),paint(box(8.5,1,L+.5,X,0,-3),STONE),paint(gable(L+2,11.4,3.6,8.4).rotateY(Math.PI/2).translate(X,0,-3),TILE,.25,.06));
    for(let i=0;i<13;i++){const z=-3+(i-6)*3.25,m=i===6,d=i===3||i===9;a.push(paint(box(.3,m?2.9:2.2,m?2.6:1.9,X-4.05,m?4.9:5.2,z),m?GOLD:TIMBER,m?1:0),paint(box(.4,m?1.9:1.4,m?1.5:1.0,X-4.08,m?5.4:5.6,z),m||i%3===1?LIT:DARK),paint(box(.3,d?3.2:1.7,d?2.2:1.5,X-4.05,d?.9:1.9,z),i===9?GOLD:TIMBER,i===9?1:0),paint(box(.4,d?2.6:1.0,d?1.3:.8,X-4.08,d?.9:2.2,z),i%4===2?LIT:DARK),paint(beam(V(X-4.1,7.2,z+1.6),V(X-5.5,8.4,z+1.6),.18),'#8f3b2a'))}
    a.push(...shift(temple({tiers:3,w:6.4,steps:1,sh:.3,sw:.1,first:.5}).a,X,9.8,-16))}
  a.push(...pillar(9,12,8,ROCK),...kiosk(-6,0,13,1.3,ROCK),...crowd(40,28,(x,z)=>x>18||Math.hypot(x,z+4)<13||Math.hypot(x+20,z+10)<10||Math.hypot(x+21,z-11)<9||Math.hypot(x+11,z-20)<6),...flock(50,4,19,6));
  return merge(a)}

export function nyatapola(){seed(23);const a=paving(GROUND.nyatapola.r,'#b06f52','#bf8464');
  const t=temple({tiers:5,w:9.8,steps:5,sh:1.7,sw:1.75,first:.40,next:.285,shrink:.80,eave:1.72,guard:(k,x,y,z)=>beast(4-k===0?0:4-k===1?1:4-k,x,y,z)});a.push(...shift(t.a,0,0,-4));
  a.push(...shift(temple({tiers:3,w:8.6,steps:2,sh:.8,first:.5,next:.34,eave:1.6,deep:.74,gold:true}).a,22,0,9,-1.25),...shift(temple({tiers:2,w:4.4,steps:2,sh:.5}).a,-19,0,14,.3));
  a.push(...pillar(-12,19,5),...crowd(44,28,(x,z)=>(Math.abs(x)<17&&z<13)||Math.hypot(x-22,z-9)<11||Math.hypot(x+19,z-14)<6||Math.hypot(x+12,z-19)<2),...flock(40,6,21,5));
  return merge(a)}

// The great white mandala. The dome and the painted eyes carry their own textures, so the world adds them at DOME.
export const DOME={y:4.6,s:1.12};
export function boudha(){seed(24);const a=paving(GROUND.boudha.r,'#b9795c','#c98f6f');let y=0;
  for(const [w,h] of [[39,1.9],[34,1.7],[29.5,1.6]]){for(const [p,q] of [[1,.66],[.66,1],[.86,.86]])a.push(paint(box(w*p,h,w*q,0,y),WHITE,0,.03),paint(box(w*p+.3,.2,w*q+.3,0,y+h-.42),'#d9a24b'));y+=h}
  a.push(paint(cyl(13.6,13.9,1.6,56,y),WHITE),paint(cyl(13.9,13.9,.25,56,y+1.5),RED));
  for(let i=0;i<60;i++){const t=i/60*6.283;a.push(paint(cyl(.22,.22,.72,6,y+.45).translate(Math.cos(t)*14.0,0,Math.sin(t)*14.0),GOLD,1))}
  for(const [x,z] of [[-1,-1],[1,-1],[-1,1],[1,1]]){a.push(paint(ball(1.5,x*13.2,3.6,z*13.2,12,8),WHITE),paint(box(1.1,.9,1.1,x*13.2,4.9,z*13.2),GOLD,1),paint(tip(.55,2.3,5.7,8,x*13.2,z*13.2),GOLD,1))}
  {const n=9;for(let i=0;i<n;i++)a.push(paint(box(5,(i+1)*3.6/n,.42,0,0,23.4-i*.42),i%2?STONE:'#c9bca2'));for(const s of [-1,1])a.push(...beast(2,s*3.6,0,22))}
  const b=DOME.y,k=DOME.s,Y=v=>b+v*k;a.push(paint(box(7.1,.5,7.1,0,Y(10.35)),GOLD,1),paint(box(7.3,.45,7.3,0,Y(15.1)),GOLD,1));
  for(let i=0;i<13;i++){const w=6.1-i*.40;a.push(paint(box(w,.62,w,0,Y(15.5)+i*.66),GOLD,1),paint(box(w*.9,.1,w*.9,0,Y(15.5)+i*.66+.6),'#8a3a22'))}
  const T=Y(15.5)+13*.66;a.push(paint(cyl(1.9,1.9,.2,20,T+.9),GOLD,1),paint(cyl(1.85,1.85,.82,20,T+.1),'#c7422b'),paint(tip(1.6,1.2,T+1.1,20),GOLD,1),paint(ball(.5,0,T+2.6,0),GOLD,1),paint(tip(.2,1.8,T+2.9,8),GOLD,1));
  for(let i=0;i<26;i++){const t=i/26*6.283;a.push(lamp(Math.cos(t)*24,.5,Math.sin(t)*24))}
  a.push(...crowd(54,28,(x,z)=>Math.hypot(x,z)<24.5),...flock(60,-9,25,4));
  return merge(a)}
export const boudhaTop=()=>DOME.y+15.5*DOME.s+13*.66+1;
// tall painted houses in a ring, open to the south where you stand: x, z, turn, width, height
export function boudhaRing(){const l=[];for(let i=0;i<34;i++){const t=i/34*6.283+.09,x=Math.cos(t)*35.5,z=Math.sin(t)*35.5;if(z>18&&Math.abs(x)<21)continue;l.push([x,z,Math.PI/2-t,5.2,4.4+((i*7)%5)*.55])}return l}

export function dharahara(){seed(25);const a=paving(GROUND.dharahara.r,'#c7b596','#d6c7aa');
  for(let i=0;i<3;i++)a.push(paint(cyl(7.2-i*1.1,7.5-i*1.1,.7,8,i*.7),i%2?PALE:STONE));
  const y=2.1,H=27,r=t=>3.35-1.15*t;a.push(paint(cyl(r(1),r(0),H,28,y),WHITE,0,.02));
  for(let f=0;f<9;f++){const t=(f+.45)/9;a.push(paint(cyl(r(t+.055)+.10,r(t+.055)+.10,.14,28,y+t*H+1.6),'#dfd2b8'));for(let i=0;i<8;i++){const q=i/8*6.283+(f%2)*.39;a.push(paint(box(.50,1.15,.2,0,y+t*H,r(t)-.02).rotateY(q),(i*3+f*5)%4?DARK:LIT))}}
  a.push(paint(box(1.9,3.1,.4,0,y,3.3),TIMBER),paint(box(1.2,2.5,.5,0,y,3.3),LIT));
  const B=y+H;a.push(paint(cyl(3.5,2.3,.8,28,B),WHITE),paint(cyl(3.6,3.6,.22,28,B+.8),GOLD,1));for(let i=0;i<20;i++){const q=i/20*6.283;a.push(paint(box(.1,.95,.1,Math.cos(q)*3.4,B+1,Math.sin(q)*3.4),GOLD,1))}a.push(paint(new THREE.TorusGeometry(3.4,.08,5,28).rotateX(Math.PI/2).translate(0,B+1.95,0),GOLD,1));
  a.push(paint(cyl(1.9,2.0,4.0,20,B+.9),WHITE));for(let i=0;i<8;i++)a.push(paint(box(.55,2.1,.2,0,B+1.5,1.92).rotateY(i/8*6.283),i%2?LIT:DARK));a.push(paint(cyl(2.35,2.1,.35,20,B+4.8),'#dfd2b8'));
  a.push(paint(new THREE.SphereGeometry(2.0,18,9,0,6.3,0,1.57).scale(1,1.2,1).translate(0,B+5.1,0),GOLD,1),paint(cyl(.35,.5,.9,10,B+7.4),GOLD,1),paint(ball(.42,0,B+8.6,0),GOLD,1),paint(tip(.16,3.0,B+8.8),GOLD,1));
  a.push(...crowd(34,18,(x,z)=>Math.hypot(x,z)<8.5),...flock(40,-8,11,4));
  return merge(a)}

// Rani Pokhari: the queen's pond with its white temple on the water
export function pokhari(){seed(31);const a=[paint(box(27,2.6,22,0,-2.2),'#c8b596',0,.04),paint(box(24.4,.1,19.4,0,.42),'#5f9aa0',.45)];for(const [w,d,x,z] of [[27,.5,0,10.8],[27,.5,0,-10.8],[.5,22,13.3,0],[.5,22,-13.3,0]])a.push(paint(box(w,.9,d,x,.4,z),WHITE));
  a.push(paint(box(11,.5,1.9,-7.6,.4,0),STONE),paint(box(6.4,.9,6.4,0,.3),WHITE),paint(box(4.2,2.9,4.2,0,1.2),WHITE));for(const r of [0,1,2,3])a.push(paint(box(1.1,1.9,.2,0,1.3,2.06).rotateY(r*Math.PI/2),TIMBER));for(const x of [-1,1])for(const z of [-1,1])a.push(...kiosk(x*2.5,1.2,z*2.5,.8,WHITE));
  a.push(paint(box(4.8,.3,4.8,0,4.1),PALE),paint(new THREE.SphereGeometry(2.0,16,8,0,6.3,0,1.57).scale(1,1.15,1).translate(0,4.4,0),WHITE),paint(ball(.3,0,6.9,0),GOLD,1),paint(tip(.16,1.5,7.1),GOLD,1));for(let i=0;i<10;i++)a.push(...person(-12+rnd()*24,(i%2?1:-1)*12.1,['#b8352a','#e7b24a','#2f5f8f','#3f7a5e'][i%4],.1));return merge(a)}
export function bridge(l,w){const a=[paint(box(w,.6,l,0,0),'#c9b596',0,.05)];for(const s of [-1,1]){a.push(paint(box(.3,.8,l,s*w/2,.5),WHITE));for(let i=0;i<5;i++)a.push(paint(box(.5,1.25,.5,s*w/2,.4,(i/4-.5)*(l-.6)),STONE))}for(const z of [-.24,.24])a.push(paint(box(w*.9,4,1.2,0,-3.9,z*l),STONE));return merge(a)}
// where people can stroll in each square: centre, two radii, turn
export const WALKS={durbar:[[-5,22,13,3],[8,27,15,2.5],[-9,28,16,3],[10,15,3,1.5]],patan:[[4,20,9,3],[12,4,3,17],[-5,27,13,3],[2,14,9,2]],nyatapola:[[0,21,15,3],[-2,26,14,2.5],[-25,-4,3,13],[5,18,9,2]],boudha:[[0,0,26.2,26.2],[0,0,27.3,27.3],[0,0,28.6,28.6],[0,0,25.3,25.3]],dharahara:[[0,0,11,11],[0,0,14,14],[0,13,9,3],[0,0,16.5,16.5]]};
