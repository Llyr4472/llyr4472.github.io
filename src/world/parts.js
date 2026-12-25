// Takes the finished parts from the helpers (crew.js) and turns them into what three.js draws. Without helpers the page does the same work itself, in short steps.
import * as THREE from 'three';import V_ from './valley.bin?url';import H_ from './himal.bin?url';
// once it is on the card the page needs no copy of its own
const once=a=>a.onUpload(function(){this.array=null});
export const geometry=d=>{const g=new THREE.BufferGeometry();for(const [k,[a,n,whole]] of Object.entries(d.a))g.setAttribute(k,once(new THREE.BufferAttribute(a,n,!!whole)));if(d.i)g.setIndex(once(new THREE.BufferAttribute(d.i,1)));g.boundingSphere=ball(d.s);return g};
// the same shape with a shorter list of triangles
export const fewer=(g,i)=>{const o=new THREE.BufferGeometry();for(const k in g.attributes)o.setAttribute(k,g.attributes[k]);o.setIndex(once(new THREE.BufferAttribute(i,1)));o.boundingSphere=g.boundingSphere;return o};
const ball=s=>new THREE.Sphere(new THREE.Vector3(s[0],s[1],s[2]),s[3]);
export const copies=(o,k)=>{o.instanceMatrix=once(new THREE.InstancedBufferAttribute(k.m,16));o.instanceColor=k.c?once(new THREE.InstancedBufferAttribute(k.c,3)):null;o.count=k.n;o.boundingSphere=ball(k.s)};
export const plane=(d,w,h)=>{const t=new THREE.DataTexture(d,w,h);t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t};
export const picture=p=>{const t=plane(p.d,p.w,p.h);t.anisotropy=8;return t};
// part(name) promises that part. The built page has already set the helpers to work from its first lines (see vite.config.js); in the live preview they start here
export function crew(coarse){const box=new Map(),slot=n=>{let s=box.get(n);if(!s){s={};s.p=new Promise((ok,no)=>{s.ok=ok;s.no=no});s.p.catch(()=>{});box.set(n,s)}return s};let bad=null;
  const fail=e=>{if(bad)return;bad=e;for(const s of box.values())s.no(e)},take=d=>slot(d.name).ok(d.part);
  const alone=async()=>{const raw=u=>fetch(u).then(r=>{if(!r.ok)throw Error('land '+r.status);return r.arrayBuffer()}),{JOBS}=await import('./make.js');let t=performance.now(),H;
    for(const [job,u] of [['grain',null],['land',V_],['ground',null],['himal',H_],['sky',null],['town',null]])for(const _ of JOBS[job]({coarse,H,raw:u&&await raw(u)},(name,part,to)=>{if(to)H=part.H;else take({name,part})}))if(performance.now()-t>8){await new Promise(r=>setTimeout(r));t=performance.now()}};
  // a helper that cannot run here (an old browser) says so before its first part; then the page does the work itself
  let any=false,single=false;const solo=()=>{if(!single){single=true;alone().catch(fail)}},hear=e=>{const d=e.data;if(single)return;if(d?.error||e.type==='error'){if(any&&d?.error)fail(Error(d.error));else solo();return}any=true;take(d)};
  let early=window.__crew;if(!early&&import.meta.env.DEV&&window.OffscreenCanvas)early=(()=>{const q=[],{port1,port2}=new MessageChannel(),w=[0,1,2].map(()=>new Worker('/src/world/crew.js',{type:'module'}));w[0].postMessage({job:'grain'});w[1].postMessage({job:'sky',coarse});[['land',V_,port1],['himal',H_]].forEach(([job,u,port],i)=>fetch(u).then(r=>r.arrayBuffer()).then(raw=>w[i].postMessage({job,coarse,raw,port},port?[raw,port]:[raw])));w[2].postMessage({job:'town',coarse,port:port2},[port2]);return {w,q}})();
  if(!early?.w.length)solo();else{for(const w of early.w)w.onmessage=w.onerror=hear;early.q.splice(0).forEach(hear);early.bad?.then(hear)}
  // close: everything has come, the helpers can go home
  return Object.assign(n=>{const s=slot(n);if(bad)s.no(bad);return s.p},{close(){early?.w.forEach(w=>w.terminate())}})}
