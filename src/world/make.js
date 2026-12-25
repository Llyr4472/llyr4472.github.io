// Everything in the valley that is worked out and not drawn: heights, city, shapes, painted pictures. Three independent jobs, each run by a helper (crew.js) away from the page.
// say(name, data, arrays) hands a finished part over. A job is a generator: where it yields, a page without helpers can take a breath.
// The order of the lines matters: the painted jitter comes from one row of dice per job, so moving a line changes colours.
import * as THREE from 'three';import {noiseTex,eyesTex,domeTex,cloudTex,rnd,seed,aside,cv} from './textures.js';import * as B from './build.js';import {lean,coarser,southFirst,outside,leaves,above} from './lean.js';import * as S from './places.js';import {PLACES} from './path.js';import {plan,RIVERS,ROADS,BRIDGES,POND} from './city.js';import {DOM,HILL,VN,HW,HH,HX,HZ,HZ0,VSTEP,HSTEP,unpack,valley,himalaya,facing} from './land.js';
THREE.ColorManagement.enabled=false;
const lerp=(a,b,t)=>a+(b-a)*t,clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ss=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
const O=new THREE.Object3D(),C=new THREE.Color();
// a shape, packed small: directions and colours in four bytes each. uv only where a picture is laid on it
// o: which faces to keep and how far back to look for a corner that is already there (see lean.js)
function shape(g,uv=false,o={}){if(!g.index&&g.attributes.normal&&g.attributes.aCol)g=lean(g,{uv,...o});const a={position:[g.attributes.position.array,3]},n=g.attributes.normal?.array,c=g.attributes.aCol?.array;
  if(n&&g.attributes.normal.itemSize===4){a.normal=[n,4,true];a.aCol=[c,4,true]}else{if(n){const o=new Int8Array(n.length/3*4);for(let i=0,k=0;i<n.length;i+=3,k+=4){o[k]=Math.round(n[i]*127);o[k+1]=Math.round(n[i+1]*127);o[k+2]=Math.round(n[i+2]*127)}a.normal=[o,4,true]}
  if(c){const o=new Uint8Array(c.length);for(let i=0;i<c.length;i++)o[i]=Math.min(255,Math.max(0,c[i]*255+.5));a.aCol=[o,4,true]}}
  if(uv)a.uv=[g.attributes.uv.array,2];for(const k of ['aP','aH'])if(g.attributes[k])a[k]=[g.attributes[k].array,g.attributes[k].itemSize];
  g.boundingSphere||g.computeBoundingSphere();const s=g.boundingSphere;return {a,i:g.index?.array,s:[s.center.x,s.center.y,s.center.z,s.radius]}}
// many copies of one shape: where each stands, its colour, and the ball that holds them all. An entry is [x,y,z,scale,height scale,turn]
function copies(g,list,col){const n=list.length,m=new Float32Array(n*16),c=col&&new Float32Array(n*3);list.forEach((e,i)=>{O.position.set(e[0],e[1],e[2]);O.scale.set(e[3],e[4]??e[3],e[3]);O.rotation.set(0,e[5]??0,0);O.updateMatrix();O.matrix.toArray(m,i*16);if(col)C.set(col[(rnd()*col.length)|0]).toArray(c,i*3)});return {n,m,c,s:ball(g,m,n)}}
// some of them, nearest first, with a ball of their own
const sorted=(g,k,ok)=>{const r=southFirst(k,ok);r.s=ball(g,r.m,r.n);return r},ALL={back:1e9},leafy=(d,lite,plain)=>shape(B.tree(d,lite,plain),false,{keep:leaves(B.balls(d,lite)),back:1e9});
function ball(g,m,n){const o=new THREE.InstancedMesh(g,undefined,0);o.instanceMatrix=new THREE.InstancedBufferAttribute(m,16);o.count=n;o.computeBoundingSphere();const s=o.boundingSphere;return [s.center.x,s.center.y,s.center.z,s.radius]}
// a picture as plain rows of colour, already the way round the card wants it
function picture(t){const c=t.image,w=c.width,h=c.height,d=new Uint8Array(c.getContext('2d').getImageData(0,0,w,h).data.buffer);if(t.flipY){const r=w*4,q=new Uint8Array(r);for(let j=0;j<h>>1;j++){const a=j*r,b=(h-1-j)*r;q.set(d.subarray(a,a+r));d.copyWithin(a,b,b+r);d.set(q,b)}}
  if(t.premultiplyAlpha)for(let i=0;i<d.length;i+=4){const a=d[i+3];if(a<255){d[i]=(d[i]*a+127)/255;d[i+1]=(d[i+1]*a+127)/255;d[i+2]=(d[i+2]*a+127)/255}}return {d,w,h}}
// a sheet of land is built row by row from the far side. The camera always looks north, so its triangles are turned round: what hides is painted before what is hidden
const nearFirst=g=>{const a=g.index.array,n=a.length;for(let i=0,j=n-3;i<j;i+=3,j-=3)for(let k=0;k<3;k++){const t=a[i+k];a[i+k]=a[j+k];a[j+k]=t}return g};
const TG=['#2f7a63','#3f8f6c','#62a377','#24616a','#8eb06a','#3b7f78'];

// the height of the ground at any spot
const over=H=>(x,z)=>{const u=clamp(x/DOM+.5)*(VN-1.001),v=clamp(z/DOM+.5)*(VN-1.001),i=u|0,j=v|0,f=u-i,g=v-j;return (H[j*VN+i]*(1-f)+H[j*VN+i+1]*f)*(1-g)+(H[(j+1)*VN+i]*(1-f)+H[(j+1)*VN+i+1]*f)*g};

// the grain of the paper. It needs no file, so it is made while the heights are still on their way
let noise;function* grain(_,say){noise=noiseTex().image.data;say('noise',{d:noise.slice()})}

function* land({raw,coarse},say){
  const H=valley(unpack(new Uint8Array(raw),512,VSTEP),S.GROUND,S.STREET);yield;
  say('height',{H:H.slice()},'ground');
  const hAt=over(H);
  const city=plan({hAt,ground:S.GROUND,street:S.STREET});yield;
  // what lies on the valley floor, painted from above: town red, water green, roads blue
  {const Z=coarse?1024:2048,[c,g]=cv(Z,Z),k=Z/DOM;g.fillStyle='#000';g.fillRect(0,0,Z,Z);g.globalCompositeOperation='lighten';g.setTransform(k,0,0,k,Z/2,Z/2);g.fillStyle='#f00';
   for(const h of city.houses){g.save();g.translate(h.x,h.z);g.rotate(-h.ry);g.fillRect(-h.w/2-2.6,-h.d/2-2.6,h.w+5.2,h.d+5.2);g.restore()}for(const p of PLACES)if(S.GROUND[p.id]){g.beginPath();g.arc(...p.at,S.GROUND[p.id].r+5,0,7);g.fill();for(let z=0;z<S.STREET+8;z+=4){g.beginPath();g.arc(p.at[0]-z*.06,p.at[1]+z,17,0,7);g.fill()}}
   g.lineJoin=g.lineCap='round';for(const [l,col,e] of [[ROADS,'#00f',0],[RIVERS,'#0f0',1]])for(const r of l){g.strokeStyle=col;g.lineWidth=r.w+e;g.beginPath();r.p.forEach((q,i)=>i?g.lineTo(...q):g.moveTo(...q));g.stroke()}
   say('mask',picture({image:c}))}yield;
  seed(5);
  {const l=[];for(let i=0;i<22;i++){const a=i/22*6.283+.07,r=20.5+(i%3)*1.3;const x=Math.cos(a)*r,z=Math.sin(a)*r;if((x>13&&Math.abs(z)<14)||(x<-12&&(z<-9||z>4)))continue;l.push([x,HILL,z,1.15+rnd()*.5,undefined,a])}const g=B.chaitya(),k=copies(g,l);k.c=new Float32Array(l.length*3).fill(1);say('chaityas',{g:shape(g),k})}
  {const l=[];let k=0;while(l.length<(coarse?540:860)&&k++<9000){const a=rnd()*6.283,r=27.5+Math.pow(rnd(),.8)*60,x=Math.cos(a)*r,z=Math.sin(a)*r;if(x>0&&Math.abs(z)<3.6)continue;const y=hAt(x,z);if(y<3)continue;if(z>0&&r<33&&Math.abs(x)<16)continue;l.push([x,y-.3,z,(1.5+rnd()*1.9)*(coarse?1.18:1),undefined,rnd()*6])}const g=B.tree(true,coarse),k2=copies(g,l,TG),all=[];for(const e of [1,-1])for(const n of [1,-1])all.push({x:40*e,z:40*n,k:sorted(g,k2,(x,z)=>x*e>0&&z*n>0)});aside(()=>say('hilltrees',{g:leafy(true,coarse),f:leafy(true,true,true),all}))}yield;
  {const patch=(y,x,z)=>y>13&&y<95&&noise[(((z*.6)&255)*256+((x*.6)&255))*4]>=122,far1=B.tree(false,true),near1=coarse?far1:B.tree(false,false),all=[],grove=(x0,z0,R,n,ok,s,reach,g=far1)=>{const l=[];let k=0;while(l.length<n&&k++<n*30){const a=rnd()*6.283,r=Math.sqrt(rnd())*R,x=x0+Math.cos(a)*r,z=z0+Math.sin(a)*r;if(Math.hypot(x,z)<88||(ok!==patch&&city.taken(x,z))||Math.max(Math.abs(x),Math.abs(z))>700)continue;const y=hAt(x,z);if(!ok(y,x,z))continue;l.push([x,y-.5,z,s+rnd()*s*1.4])}if(l.length)all.push({x:x0,z:z0,reach,near:g!==far1,k:sorted(g,copies(g,l,TG))})};
   for(const p of PLACES)grove(...p.at,165,coarse?95:240,y=>y>-1,1.5,480,near1);
   for(const x of [-420,-60,300,620])grove(x,-420,330,coarse?170:620,patch,2.1,1100);aside(()=>say('groves',{far:leafy(false,true),near:near1===far1?null:leafy(false,false),all}))}yield;
  {const g=[B.house(),B.flat()],P=[['#c06a48','#b25a3e','#cf8158','#b9694a','#a94f3a','#dcb48e'],['#ecdfc4','#e7c3a6','#dcb98f','#c9d3c2','#e9d08f','#d8b3ae','#bcd0d6','#f1e8d6']],cells=new Map(),all=[];
   for(const h of city.houses){const k=Math.floor(h.x/170)+'|'+Math.floor(h.z/170)+'|'+h.t;cells.has(k)||cells.set(k,[]);cells.get(k).push(h)}
   for(const l of cells.values()){const t=l[0].t,m=new Float32Array(l.length*16),c=new Float32Array(l.length*3);l.forEach((h,i)=>{O.position.set(h.x,hAt(h.x,h.z)-.4,h.z);O.rotation.set(0,h.ry,0);O.scale.set(h.w,h.h,h.d);O.updateMatrix();O.matrix.toArray(m,i*16);C.set(P[t][(rnd()*P[t].length)|0]).toArray(c,i*3)});const mid=k=>l.reduce((a,h)=>a+h[k],0)/l.length;all.push({t,x:mid('x'),z:mid('z'),k:sorted(g[t],{n:l.length,m,c})})}const o={keep:outside,...ALL};aside(()=>say('houses',{g:g.map(x=>shape(x,false,o)),f:[B.house(),B.flat(true)].map(x=>shape(x,false,o)),all}))}}

// what stands on the finished ground and needs nothing else
function* ground({H,coarse},say){const hAt=over(H);
  {const h=new Uint16Array(VN*VN);for(let i=0;i<h.length;i++)h[i]=THREE.DataUtils.toHalfFloat(H[i]);say('heights',{H:H.slice(),h})}yield;
  say('normals',{d:facing(H,VN,VN,DOM/VN,DOM/VN)});yield;
  // the ground: one wide sheet, and a finer one under each place
  {const s=coarse?130:220,c=DOM/s,PR=118,inset=(x,z)=>Math.max(...PLACES.map(p=>PR-Math.max(Math.abs(x-p.at[0]),Math.abs(z-p.at[1])))),flatAt=(x,z)=>{const u=(x+DOM/2)/c,v=(z+DOM/2)/c,i=Math.floor(u),j=Math.floor(v),f=u-i,g=v-j,q=(a,b)=>hAt(a*c-DOM/2,b*c-DOM/2);return (q(i,j)*(1-f)+q(i+1,j)*f)*(1-g)+(q(i,j+1)*(1-f)+q(i+1,j+1)*f)*g};
   {const g=new THREE.PlaneGeometry(DOM,DOM,s,s).rotateX(-Math.PI/2),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i);p.setY(i,hAt(x,z)-6*ss(c*1.5,c*1.5+14,inset(x,z)))}g.deleteAttribute('normal');say('land',shape(nearFirst(g)))}
   for(const [k,P] of PLACES.entries()){const n=coarse?74:130,g=new THREE.PlaneGeometry(2*PR,2*PR,n,n).rotateX(-Math.PI/2).translate(P.at[0],0,P.at[1]),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),e=PR-Math.max(Math.abs(x-P.at[0]),Math.abs(z-P.at[1]));p.setY(i,lerp(flatAt(x,z)-.15,hAt(x,z),ss(0,c,e)))}g.deleteAttribute('normal');say('ground'+k,shape(nearFirst(g)));yield}}
  {const pond=shape(S.pokhari()),l=BRIDGES.map(b=>({x:b.x,z:b.z,ry:b.ry,g:shape(S.bridge(b.l,b.w))}));say('water',{pond,x:POND.x,y:hAt(POND.x,POND.z),z:POND.z,bridges:l})}
  // market stalls along the street into each square
  {seed(63);const l=[];for(const p of PLACES){const q=S.GROUND[p.id];if(!q)continue;for(const s of [-1,1])for(let z=q.r+3;z<S.STREET-2;z+=3.1+rnd()*1.3){if(rnd()<.14)continue;l.push([p.at[0]+s*(7.7+rnd()*.5),q.y-.05,p.at[1]+z,.9+rnd()*.2,undefined,-s*Math.PI/2+(rnd()-.5)*.16]);if(rnd()<.6)l.push([p.at[0]+s*(11.4+rnd()),hAt(p.at[0]+s*11.4,p.at[1]+z)-.05,p.at[1]+z+1,.9+rnd()*.2,undefined,s*Math.PI/2+(rnd()-.5)*.2])}}const g=B.stall(),k=copies(g,l,['#c43b29','#e8b53c','#2f67a8','#2f8a62','#f1e8d6','#c2477a','#d9773c']),q=lean(g,{keep:above,...ALL}),whose=(x,z)=>PLACES.reduce((a,p)=>Math.hypot(x-p.at[0],z-p.at[1])<Math.hypot(x-a.at[0],z-a.at[1])?p:a);
   say('stalls',{g:shape(q),f:coarser(q,.55),all:PLACES.filter(p=>S.GROUND[p.id]).map(p=>({x:p.at[0],z:p.at[1],k:sorted(g,k,(x,z)=>whose(x,z)===p)}))})}   // a market to each square, so those out of sight are not drawn

  // people out walking, clockwise round the stupas
  {seed(61);const g=B.walker(),P=['#b8352a','#e7b24a','#f0e6d2','#2f5f8f','#7c2f4a','#d9773c','#3f7a5e','#8d2f3c'],all=[];for(const p of PLACES){const kora=p.id==='swayambhu'||p.id==='boudha',W=S.WALKS[p.id]||[[0,0,15.7,15.7],[0,0,16.6,16.6]],n=kora?(coarse?12:20):(coarse?6:10),l=[];for(const w of W)for(let i=0;i<n;i++)l.push([w,(i+rnd()*.8)/n*6.283,(kora||rnd()<.5?1:-1)*(.9+rnd()*.5)/Math.max(w[2],w[3])]);
   const m=new Float32Array(l.length*16),c=new Float32Array(l.length*3),a=new Float32Array(l.length*4);l.forEach(([w,t,v],i)=>{O.position.set(p.at[0]+w[0],(S.GROUND[p.id]?.y??HILL)+.12,p.at[1]+w[1]);O.rotation.set(0,0,0);O.scale.set(1,1,1);O.updateMatrix();O.matrix.toArray(m,i*16);C.set(P[(rnd()*P.length)|0]).toArray(c,i*3);a.set([w[2],w[3],t,v],i*4)});all.push({x:p.at[0],z:p.at[1],path:a,k:{n:l.length,m,c,s:ball(g,m,l.length)}})}say('walkers',{g:shape(g,false,{keep:above,...ALL}),all})}
  // paper kites over the roofs
  {seed(62);const d=(v,h)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(v.length/3*2),2));g.computeVertexNormals();return B.paint(g,h)},g=B.merge([d([0,1,0,-.8,0,0,0,-1,0],'#ffffff'),d([0,1,0,0,-1,0,.8,0,0],'#f4ecda')]),l=[];for(const [x,z] of [[196,176],[236,196],[150,168],[262,172],[296,352],[262,380],[322,372],[640,190],[690,206],[610,236],[440,-70],[505,-84],[420,-20],[238,262],[330,250]])l.push([x+rnd()*14,27+rnd()*15,z+rnd()*14,1.25,undefined,rnd()-.5]);say('kites',{g:shape(g),k:copies(g,l,['#c43b29','#e8b53c','#2f67a8','#2f8a62','#c2477a'])})}
  // 365 steps
  {const a=[];const n=coarse?46:74;for(let i=0;i<n;i++){const x=26.5+i*(62/n),y=hAt(x,0);a.push(B.paint(new THREE.BoxGeometry(62/n+.05,1.1,5).translate(x,y+.15,0),i%2?'#e2d3b4':'#cdb993'))}for(const z of [-2.9,2.9])for(let i=0;i<n;i+=2){const x=26.5+i*(62/n);a.push(B.paint(new THREE.BoxGeometry(124/n,1,.5).translate(x+62/n/2,hAt(x,0)+.9,z),'#f1e8d6'))}say('steps',shape(B.merge(a)))}
  // prayer flags and the strings they hang on
  {seed(44);const cols=['#2f67a8','#f4ecda','#c43b29','#2f8a62','#e8b53c'],g=new THREE.PlaneGeometry(1,1,6,3).translate(0,-.5,0);const M4=[],K=[],pts=[];const top=new THREE.Vector3(0,HILL+25,0);
   const N=11;const bp=PLACES[4].at;for(let k=0;k<2*N;k++){const b=k>=N;if(b)top.set(bp[0],S.GROUND.boudha.y+S.boudhaTop(),bp[1]);const a=2.55+(k%N+.5)/N*(6.283-1.85),r=b?27.5:25.5+rnd()*9,x=Math.cos(a)*r+(b?bp[0]:0),z=Math.sin(a)*r+(b?bp[1]:0),e=new THREE.Vector3(x,hAt(x,z)+4.6,z);
    pts.push(e.x,e.y+.3,e.z,e.x,hAt(x,z),e.z);const n=coarse?24:34,q=t=>top.clone().lerp(e,t).add(new THREE.Vector3(0,-Math.sin(t*Math.PI)*4.6,0));let prev=q(0);
    for(let i=1;i<=n;i++){const p=q(i/n);pts.push(prev.x,prev.y,prev.z,p.x,p.y,p.z);const d=p.clone().sub(prev),len=d.length(),m=prev.clone().add(p).multiplyScalar(.5),X=d.normalize(),Z=new THREE.Vector3(-X.z,0,X.x).normalize(),Y=new THREE.Vector3().crossVectors(Z,X);const w=Math.min(len*.82,1.05);M4.push(new THREE.Matrix4().makeBasis(X.multiplyScalar(w),Y.multiplyScalar(.98),Z).setPosition(m));K.push(cols[(i+k)%5]);prev=p}}
   const m=new Float32Array(M4.length*16),c=new Float32Array(M4.length*3);M4.forEach((q,i)=>{q.toArray(m,i*16);C.set(K[i]).toArray(c,i*3)});g.deleteAttribute('normal');say('flags',{g:shape(g,true),k:{n:M4.length,m,c,s:ball(g,m,M4.length)},lines:new Float32Array(pts)})}
  // butter lamps
  {const n=64,p=[],h=[];for(let i=0;i<n;i++){const a=i/n*6.283;p.push(Math.cos(a)*14.3,HILL+.75,Math.sin(a)*14.3);h.push(rnd())}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('aH',new THREE.Float32BufferAttribute(h,1));say('lamps',shape(g))}
  {const n=coarse?46:90;seed(8);const g=B.bird(),ph=new Float32Array(n),all=[];for(let i=0;i<n;i++){ph[i]=rnd()*6.28;all.push({a:rnd()*6.283,r:20+rnd()*34,y:HILL+8+rnd()*22,s:.16+rnd()*.12})}g.deleteAttribute('normal');say('birds',{g:shape(g),ph,all})}}

function* himal({raw,coarse},say){
  // Himalaya
  const M=himalaya(unpack(new Uint8Array(raw),HW,HSTEP));yield;
  {const mAt=(u,v)=>{const a=clamp(u)*(HW-1.001),b=clamp(v)*(HH-1.001),i=a|0,j=b|0,f=a-i,g=b-j;return (M[j*HW+i]*(1-f)+M[j*HW+i+1]*f)*(1-g)+(M[(j+1)*HW+i]*(1-f)+M[(j+1)*HW+i+1]*f)*g},mX=u=>(u-.42)*HX,mZ=v=>HZ0+v*HZ;
   const a=coarse?300:560,b=coarse?70:130,g=new THREE.PlaneGeometry(1,1,a,b),p=g.attributes.position,uv=g.attributes.uv;for(let i=0;i<p.count;i++){const u=uv.getX(i),v=1-uv.getY(i);uv.setY(i,v);p.setXYZ(i,mX(u),mAt(u,v),mZ(v))}g.deleteAttribute('normal');say('himal',shape(nearFirst(g),true))}yield;
  say('himalN',{d:facing(M,HW,HH,HX/HW,HZ/HH)})}

function* sky({coarse},say){
  // the sea of fog: finer in the middle, where you are
  const sheet=s=>{const g=new THREE.PlaneGeometry(2,2,s,s).rotateX(-Math.PI/2),p=g.attributes.position;for(let i=0;i<p.count;i++){const w=q=>250*q+1850*q*q*q;p.setX(i,w(p.getX(i)));p.setZ(i,w(p.getZ(i)))}g.deleteAttribute('normal');return shape(g)};
  say('fog',sheet(coarse?120:200));say('wisps',sheet(coarse?60:90));yield;
  for(const i of [0,1,2]){say('cloud'+i,picture(cloudTex(i)));yield}
  say('stupa',shape(B.stupa()));yield;
  const dm=B.dome();dm.setAttribute('aCol',new THREE.BufferAttribute(new Float32Array(dm.attributes.position.count*4),4));say('domeT',picture(domeTex()));say('dome',shape(dm,true));
  say('eyes',shape(B.paint(new THREE.BoxGeometry(5.5,4.4,5.5).translate(0,12.95,0),'#fff'),true));say('eyesT',picture(eyesTex()));yield;
  say('hill0',shape(B.shikhara()));say('hill1',shape(B.shikhara()));say('hill2',shape(B.pagoda(2,4.2,true)));say('hill3',shape(B.pagoda(1,4,false)))}

// the temples out in the valley, the nearest first. y is left out where the ground decides
function* town({coarse},say){for(const p of PLACES)if(S[p.id]){const g=lean(S[p.id]());say(p.id,{g:shape(g),f:coarser(g,coarse?.45:.4),x:p.at[0],y:S.GROUND[p.id].y,z:p.at[1],dome:p.id==='boudha'?S.DOME:null});yield}say('pashupati',{g:shape(B.pagoda(2,10,true)),x:370,z:40,s:1.15})}
export const JOBS={grain,land,himal,sky,town,ground};
