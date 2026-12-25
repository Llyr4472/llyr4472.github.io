// Makes built shapes light for the card without changing how they look: corners that are alike are kept once, packed small, and faces nobody can see are left out.
import * as THREE from 'three';
// keep(a,b,c) is asked for every triangle, by the place of its corners in the position list; back: how many earlier corners to look through for a like one
export function lean(g,{keep=null,back=8,uv=false}={}){if(g.index)return g;
  const P=g.attributes.position.array,N=g.attributes.normal.array,C=g.attributes.aCol.array,T=uv?g.attributes.uv.array:null,n=P.length/3,ix=new (n>65535?Uint32Array:Uint16Array)(n),from=new Uint32Array(n);let m=0,q=0;
  for(let t=0;t<n;t+=3){if(keep&&!keep(t,t+1,t+2,P,N))continue;for(let v=t;v<t+3;v++){const a=v*3,c=v*4;let hit=-1;for(let k=m-1,end=Math.max(0,m-back);k>=end;k--){const o=from[k],b=o*3,d=o*4;
      if(P[a]===P[b]&&P[a+1]===P[b+1]&&P[a+2]===P[b+2]&&Math.abs(N[a]-N[b])+Math.abs(N[a+1]-N[b+1])+Math.abs(N[a+2]-N[b+2])<.004&&C[c]===C[d]&&C[c+1]===C[d+1]&&C[c+2]===C[d+2]&&C[c+3]===C[d+3]&&(!T||T[v*2]===T[o*2]&&T[v*2+1]===T[o*2+1])){hit=k;break}}
    if(hit<0){from[m]=v;hit=m++}ix[q++]=hit}}
  const p=new Float32Array(m*3),r=new Int8Array(m*4),c=new Uint8Array(m*4),u=T&&new Float32Array(m*2);
  for(let k=0;k<m;k++){const a=from[k]*3,d=from[k]*4;for(let i=0;i<3;i++){p[k*3+i]=P[a+i];r[k*4+i]=Math.round(Math.max(-1,Math.min(1,N[a+i]))*127)}for(let i=0;i<4;i++)c[k*4+i]=Math.round(Math.max(0,Math.min(1,C[d+i]))*255);if(u){u[k*2]=T[from[k]*2];u[k*2+1]=T[from[k]*2+1]}}
  const o=new THREE.BufferGeometry();o.setAttribute('position',new THREE.BufferAttribute(p,3));o.setAttribute('normal',new THREE.BufferAttribute(r,4,true));o.setAttribute('aCol',new THREE.BufferAttribute(c,4,true));if(u)o.setAttribute('uv',new THREE.BufferAttribute(u,2));o.setIndex(new THREE.BufferAttribute(ix.slice(0,q),1));return o}
const down=(a,N)=>N[a*3+1]<-.9;
// a house: nothing under it is ever seen, nor what is buried in its walls
export const outside=(a,b,c,P,N)=>{if(down(a,N)&&down(b,N))return false;for(const v of [a,b,c])if(Math.abs(P[v*3])>.4995||Math.abs(P[v*3+2])>.4995||P[v*3+1]>.999)return true;return false};
// a tree: its leaves are balls that sink into each other. What lies inside another ball is hidden, and so are the undersides
export const leaves=balls=>(a,b,c,P,N)=>{if(N[a*3+1]<-.62&&N[b*3+1]<-.62&&N[c*3+1]<-.62)return false;
  return !balls.some(([x,y,z,r])=>[a,b,c].every(v=>{const X=(P[v*3]-x)/r,Y=(P[v*3+1]-y)/(r*.8),Z=(P[v*3+2]-z)/r;return X*X+Y*Y+Z*Z<.86}))};
// nothing facing straight down
export const above=(a,b,c,P,N)=>!(down(a,N)&&down(b,N)&&down(c,N));
// the same shape without its smallest triangles, for when it is so far off that they are smaller than a point on the screen. Only the list of triangles is new: the corners are shared
export function coarser(g,min){const P=g.attributes.position.array,ix=g.index.array,out=[],L=(a,b)=>(P[a*3]-P[b*3])**2+(P[a*3+1]-P[b*3+1])**2+(P[a*3+2]-P[b*3+2])**2,m=min*min;
  for(let i=0;i<ix.length;i+=3){const a=ix[i],b=ix[i+1],c=ix[i+2];if(Math.max(L(a,b),L(b,c),L(c,a))>=m)out.push(a,b,c)}
  return new ix.constructor(out)}
// Copies of a thing, as {n: how many, m: where each stands, c: their colours}. The camera always looks north, so what stands further south is in front: painting that first saves painting what it hides.
export function southFirst(k,ok=()=>true){const own=[];for(let i=0;i<k.n;i++)if(ok(k.m[i*16+12],k.m[i*16+14]))own.push(i);own.sort((i,j)=>k.m[j*16+14]-k.m[i*16+14]);const n=own.length,m=new Float32Array(n*16),c=new Float32Array(n*3);
  own.forEach((i,q)=>{m.set(k.m.subarray(i*16,i*16+16),q*16);c.set(k.c.subarray(i*3,i*3+3),q*3)});return {n,m,c}}
