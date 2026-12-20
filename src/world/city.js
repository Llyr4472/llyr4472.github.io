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
const near=(pts,x,z,l)=>{for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],p=a[0],q=a[1],r=b[0],s=b[1];if(x<(p<r?p:r)-l||x>(p>r?p:r)+l||z<(q<s?q:s)-l||z>(q>s?q:s)+l)continue;const u=r-p,v=s-q,t=Math.max(0,Math.min(1,((x-p)*u+(z-q)*v)/(u*u+v*v||1))),c=x-p-u*t,d=z-q-v*t;if(c*c+d*d<l*l)return true}return false};
export const onWater=(x,z,m=0)=>RIVERS.some(r=>near(r.p,x,z,r.w/2+m));
export const onRoad=(x,z,m=0)=>ROADS.some(r=>near(r.p,x,z,r.w/2+m));
const TOWNS=[[222,165,170],[290,400,128],[655,232,118],[470,-40,125],[352,75,95],[430,190,70],[545,262,62],[330,330,60]];
export function plan({hAt,ground,street}){
  let s=91;const rnd=()=>(s=(s*1664525+1013904223)>>>0)/4294967296;
  const houses=[],used=new Set(),key=(x,z)=>Math.round(x/.8)*8192+Math.round(z/.8);
  const inSquare=(x,z,m)=>PLACES.some(p=>{const g=ground[p.id];if(!g)return false;const u=x-p.at[0],v=z-p.at[1];return Math.hypot(u,v)<g.r+m||(v>0&&v<street+12&&Math.abs(u+v*.11)<13+m)||(p.id==='boudha'&&v>18&&v<44&&Math.abs(u)<21)});
  const bad=(x,z)=>Math.hypot(x,z)<102||hAt(x,z)>15||Math.hypot(x-POND.x,z-POND.z)<POND.r+2||Math.hypot(x-370,z-40)<13||inSquare(x,z,1)||onWater(x,z,2.5)||onRoad(x,z,1);
  const put=(x,z,w,d,f,ry,t)=>{const c=Math.cos(ry),n=Math.sin(ry),P=[];for(const a of [-.36,-.18,0,.18,.36])for(const b of [-.36,-.12,.12,.36])P.push([x+a*w*c+b*d*n,z-a*w*n+b*d*c]);if(P.some(q=>used.has(key(...q)))||P.some(q=>bad(...q)))return false;P.forEach(q=>used.add(key(...q)));houses.push({x,z,w,d,h:f*1.5+.25,ry,t});return true};
  // old towns: rings of joined houses facing each square, cut by lanes
  for(const p of PLACES){const g=ground[p.id];if(!g)continue;const lanes=Array.from({length:8},(_,i)=>(i+rnd()*.5)/8*6.283);let r=g.r+(p.id==='boudha'?4.6:3.4);
    for(let k=0;k<6;k++){for(let a=0;a<6.283;){const w=2.5+rnd()*1.7,m=a+w/2/r;if(!lanes.some(l=>Math.abs(m-l)*r<2.6)){const c=Math.cos(m),n=Math.sin(m);put(p.at[0]+c*r,p.at[1]+n*r,w,3.6,(p.id==='boudha'&&!k?4:3)+(rnd()<.35?1:0),Math.atan2(-c,-n)+(k%2?Math.PI:0),rnd()<(p.id==='boudha'?.5:.8)?0:1)}a+=(w+.04)/r}r+=k%2?7.2:3.7}}
  // everything else: small districts, each with its own grain, rows back to back
  const S=84,X0=70,Z0=-210,NX=10,NZ=10,site=[];for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++)site.push([X0+(i+.2+rnd()*.6)*S,Z0+(j+.2+rnd()*.6)*S,rnd()*1.571]);
  const own=(x,z)=>{let b=0,m=1e9;site.forEach((q,i)=>{const d=(q[0]-x)**2+(q[1]-z)**2;if(d<m){m=d;b=i}});return b};
  const fill=(x,z)=>Math.max(...TOWNS.map(([a,b,r])=>1-((x-a)**2+(z-b)**2)/(r*r)))+.22*Math.sin(x*.047+z*.021)*Math.cos(z*.053-x*.017)+.12*Math.sin(x*.13)*Math.sin(z*.11);
  site.forEach(([x0,z0,a],id)=>{const c=Math.cos(a),n=Math.sin(a);for(let v=-78,k=0;v<78;v+=k++%2?7.4:3.7)for(let u=-78;u<78;){const w=2.5+rnd()*2.1,m=u+w/2,x=x0+m*c+v*n,z=z0-m*n+v*c;u+=w+.05;const f=fill(x,z),q=rnd();if(((m+200)%31)<3.2||f<.16+q*.3||own(x,z)!==id)continue;put(x,z,w,3.6,2+(rnd()*2.4|0)+(rnd()<.10?2:0),a+(k%2?0:Math.PI),rnd()<.42?0:1)}});
  return {houses,taken:(x,z,m=1.6)=>{for(let a=-m;a<=m;a+=.8)for(let b=-m;b<=m;b+=.8)if(used.has(key(x+a,z+b)))return true;return bad(x,z)}};
}
