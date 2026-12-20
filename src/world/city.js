// The city between the places: rivers, roads and rows of joined houses. Plain maths, so it can be tested without a screen.
import {PLACES} from './path.js';
const bend=p=>{const o=[];for(let i=0;i<p.length-1;i++){const a=p[Math.max(0,i-1)],b=p[i],c=p[i+1],d=p[Math.min(p.length-1,i+2)];for(let k=0;k<6;k++){const t=k/6,q=j=>.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t*t+(3*b[j]-a[j]-3*c[j]+d[j])*t*t*t);o.push([q(0),q(1)])}}o.push(p.at(-1));return o};
export const RIVERS=[
  {w:15,p:bend([[380,-260],[372,-130],[386,-40],[391,50],[408,140],[392,226],[322,290],[270,306],[200,318],[128,345],[52,410],[10,560],[-40,720]])},   // Bagmati
  {w:9,p:bend([[40,-260],[96,-130],[118,0],[110,118],[106,240],[128,345]])}];                                                                          // Bishnumati
export const ROADS=[
  {w:5,p:bend([[139,122],[110,120],[98,62],[92,4]])},                                     // the pilgrims' way to Swayambhu
  {w:6,p:bend([[175,196],[222,252],[270,289]])},{w:6,p:bend([[270,286],[272,306],[283,334],[290,362]])},
  {w:6,p:bend([[292,222],[340,226],[392,226],[470,256],[560,272],[628,262]])},              // the Bhaktapur road
  {w:5,p:bend([[285,196],[322,120],[356,62],[391,49],[430,26],[470,12]])}];                 // past Pashupati to Boudha
export const BRIDGES=[{x:271,z:305,ry:0,l:22,w:6},{x:392,z:226,ry:1.571,l:24,w:6},{x:391,z:49,ry:1.9,l:22,w:5},{x:110,z:120,ry:1.571,l:16,w:5}];
export const POND={x:232,z:150,r:17};
// is (x,z) closer than l to this line? Asked a few hundred thousand times while loading, so far pieces are dismissed first
const edges=L=>{const l=[];for(const r of L){const s=[];for(let i=1;i<r.p.length;i++){const [p,q]=r.p[i-1],[u,v]=r.p[i];s.push(p,q,u,v,Math.min(p,u),Math.max(p,u),Math.min(q,v),Math.max(q,v))}const S=new Float64Array(s);l.push({S,w:r.w/2,x0:Math.min(...r.p.map(q=>q[0])),x1:Math.max(...r.p.map(q=>q[0])),z0:Math.min(...r.p.map(q=>q[1])),z1:Math.max(...r.p.map(q=>q[1]))})}return l};
const near=(L,x,z,m)=>{for(let k=0;k<L.length;k++){const o=L[k],l=o.w+m;if(x<o.x0-l||x>o.x1+l||z<o.z0-l||z>o.z1+l)continue;const S=o.S;for(let i=0;i<S.length;i+=8){if(x<S[i+4]-l||x>S[i+5]+l||z<S[i+6]-l||z>S[i+7]+l)continue;const p=S[i],q=S[i+1],u=S[i+2]-p,v=S[i+3]-q,t=Math.max(0,Math.min(1,((x-p)*u+(z-q)*v)/(u*u+v*v||1))),c=x-p-u*t,d=z-q-v*t;if(c*c+d*d<l*l)return true}}return false};
const WATER=edges(RIVERS),WAYS=edges(ROADS);
export const onWater=(x,z,m=0)=>near(WATER,x,z,m);
export const onRoad=(x,z,m=0)=>near(WAYS,x,z,m);
const TOWNS=[[222,165,170],[290,400,128],[655,232,118],[470,-40,125],[352,75,95],[430,190,70],[545,262,62],[330,330,60]];
export function plan({hAt,ground,street}){
  let s=91;const rnd=()=>(s=(s*1664525+1013904223)>>>0)/4294967296;
  const N=2560,houses=[],used=new Uint8Array(N*N),key=(x,z)=>{const i=Math.round(x/.8)+1024,j=Math.round(z/.8)+1024;return i<0||j<0||i>=N||j>=N?-1:i*N+j};   // which .8 m squares are built on
  const squares=PLACES.filter(p=>ground[p.id]).map(p=>({x:p.at[0],z:p.at[1],r:ground[p.id].r,ring:p.id==='boudha'}));
  const inSquare=(x,z,m)=>{for(let i=0;i<squares.length;i++){const p=squares[i],u=x-p.x,v=z-p.z,r=p.r+m;if(u*u+v*v<r*r||(v>0&&v<street+12&&Math.abs(u+v*.11)<13+m)||(p.ring&&v>18&&v<44&&Math.abs(u)<21))return true}return false};
  const within=(x,z,r)=>x*x+z*z<r*r,bad=(x,z)=>within(x,z,102)||within(x-POND.x,z-POND.z,POND.r+2)||within(x-370,z-40,13)||hAt(x,z)>15||inSquare(x,z,1)||onWater(x,z,2.5)||onRoad(x,z,1);
  const FA=[-.36,-.18,0,.18,.36],FB=[-.36,-.12,.12,.36],PX=new Float64Array(20),PZ=new Float64Array(20),PK=new Int32Array(20);   // twenty spots under each house
  const put=(x,z,w,d,f,ry,t)=>{const c=Math.cos(ry),n=Math.sin(ry);let k=0;for(let i=0;i<5;i++)for(let j=0;j<4;j++){const a=FA[i],b=FB[j],X=x+a*w*c+b*d*n,Z=z-a*w*n+b*d*c,q=key(X,Z);if(used[q])return false;PX[k]=X;PZ[k]=Z;PK[k++]=q}for(k=0;k<20;k++)if(bad(PX[k],PZ[k]))return false;for(k=0;k<20;k++)used[PK[k]]=1;houses.push({x,z,w,d,h:f*1.5+.25,ry,t});return true};
  // old towns: rings of joined houses facing each square, cut by lanes
  for(const p of PLACES){const g=ground[p.id];if(!g)continue;const lanes=Array.from({length:8},(_,i)=>(i+rnd()*.5)/8*6.283);let r=g.r+(p.id==='boudha'?4.6:3.4);
    for(let k=0;k<6;k++){for(let a=0;a<6.283;){const w=2.5+rnd()*1.7,m=a+w/2/r;if(!lanes.some(l=>Math.abs(m-l)*r<2.6)){const c=Math.cos(m),n=Math.sin(m);put(p.at[0]+c*r,p.at[1]+n*r,w,3.6,(p.id==='boudha'&&!k?4:3)+(rnd()<.35?1:0),Math.atan2(-c,-n)+(k%2?Math.PI:0),rnd()<(p.id==='boudha'?.5:.8)?0:1)}a+=(w+.04)/r}r+=k%2?7.2:3.7}}
  // everything else: small districts, each with its own grain, rows back to back
  const S=84,X0=70,Z0=-210,NX=10,NZ=10,site=[];for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++)site.push([X0+(i+.2+rnd()*.6)*S,Z0+(j+.2+rnd()*.6)*S,rnd()*1.571]);
  const own=(x,z,id)=>{const a=site[id][0]-x,b=site[id][1]-z,m=a*a+b*b;for(let i=0;i<site.length;i++){const q=site[i],u=q[0]-x,v=q[1]-z,d=u*u+v*v;if(d<m||(d===m&&i<id))return false}return true};   // is this district the nearest one?
  const town=(x,z)=>{let m=-Infinity;for(let i=0;i<TOWNS.length;i++){const t=TOWNS[i],a=x-t[0],b=z-t[1],v=1-(a*a+b*b)/(t[2]*t[2]);if(v>m)m=v}return m};
  const fill=(x,z)=>town(x,z)+.22*Math.sin(x*.047+z*.021)*Math.cos(z*.053-x*.017)+.12*Math.sin(x*.13)*Math.sin(z*.11);
  site.forEach(([x0,z0,a],id)=>{const c=Math.cos(a),n=Math.sin(a);for(let v=-78,k=0;v<78;v+=k++%2?7.4:3.7)for(let u=-78;u<78;){const w=2.5+rnd()*2.1,m=u+w/2,x=x0+m*c+v*n,z=z0-m*n+v*c;u+=w+.05;const f=fill(x,z),q=rnd();if(((m+200)%31)<3.2||f<.16+q*.3||!own(x,z,id))continue;put(x,z,w,3.6,2+(rnd()*2.4|0)+(rnd()<.10?2:0),a+(k%2?0:Math.PI),rnd()<.42?0:1)}});
  return {houses,taken:(x,z,m=1.6)=>{for(let a=-m;a<=m;a+=.8)for(let b=-m;b<=m;b+=.8)if(used[key(x+a,z+b)])return true;return bad(x,z)}};
}
