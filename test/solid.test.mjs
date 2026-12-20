// Two painted faces lying in exactly the same plane flicker as the camera moves: the depth test picks a different one each frame.
import test from 'node:test';import assert from 'node:assert/strict';
import * as S from '../src/world/places.js';import * as B from '../src/world/build.js';
const clip=(P,Q)=>{let o=P;for(let i=0;i<Q.length&&o.length;i++){const a=Q[i],b=Q[(i+1)%Q.length],s=p=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]),n=[];for(let j=0;j<o.length;j++){const c=o[j],d=o[(j+1)%o.length],u=s(c),v=s(d);if(u>=0)n.push(c);if((u>0&&v<0)||(u<0&&v>0)){const t=u/(u-v);n.push([c[0]+(d[0]-c[0])*t,c[1]+(d[1]-c[1])*t])}}o=n}return o};
const area=P=>{let a=0;for(let i=0;i<P.length;i++){const p=P[i],q=P[(i+1)%P.length];a+=p[0]*q[1]-q[0]*p[1]}return a/2};
const ccw=P=>area(P)<0?P.slice().reverse():P;
function fights(g,least=.02){
  const p=g.attributes.position.array,c=g.attributes.aCol.array,T=[];
  for(let i=0;i<p.length;i+=9){const A=[p[i],p[i+1],p[i+2]],u=[p[i+3]-A[0],p[i+4]-A[1],p[i+5]-A[2]],v=[p[i+6]-A[0],p[i+7]-A[1],p[i+8]-A[2]];let n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];const l=Math.hypot(...n);if(l<1e-5)continue;n=n.map(x=>x/l);const k=i/3*4;T.push({i,A,u,v,n,col:[c[k],c[k+1],c[k+2]],l})}
  const K=T.length,G=new Float64Array(K*13);T.forEach((t,k)=>{const m=[0,1,2].map(q=>t.A[q]+(t.u[q]+t.v[q])/3);G.set([...t.A,...t.u,...t.v,...m,Math.max(...[[0,0,0],t.u,t.v].map(w=>(t.A[0]+w[0]-m[0])**2+(t.A[1]+w[1]-m[1])**2+(t.A[2]+w[2]-m[2])**2))*1.0001+1e-9],k*13)});
  const open=(o,n)=>{   // can this spot be seen from anywhere outside?
    for(let k=0;k<26;k++){const a=k*2.399,y=.04+.92*k/26,r=Math.sqrt(1-y*y),dx=Math.cos(a)*r,dy=y,dz=Math.sin(a)*r;if(dx*n[0]+dy*n[1]+dz*n[2]<.05)continue;
      let hit=false;for(let i=0;i<K*13;i+=13){const mx=G[i+9]-o[0],my=G[i+10]-o[1],mz=G[i+11]-o[2],al=mx*dx+my*dy+mz*dz;if(mx*mx+my*my+mz*mz-al*al>G[i+12])continue;
        const ux=G[i+3],uy=G[i+4],uz=G[i+5],vx=G[i+6],vy=G[i+7],vz=G[i+8],hx=dy*vz-dz*vy,hy=dz*vx-dx*vz,hz=dx*vy-dy*vx,det=ux*hx+uy*hy+uz*hz;if(Math.abs(det)<1e-9)continue;const sx=o[0]-G[i],sy=o[1]-G[i+1],sz=o[2]-G[i+2],b=(sx*hx+sy*hy+sz*hz)/det;if(b<0||b>1)continue;
        const qx=sy*uz-sz*uy,qy=sz*ux-sx*uz,qz=sx*uy-sy*ux,w=(dx*qx+dy*qy+dz*qz)/det;if(w<0||b+w>1)continue;if((vx*qx+vy*qy+vz*qz)/det>1e-4){hit=true;break}}
      if(!hit)return true}return false};
  const key=(n,d)=>n.map(x=>Math.round(x*200)).join()+'|'+d,M=new Map();
  for(const t of T){const s=t.n[0]>1e-3||(Math.abs(t.n[0])<=1e-3&&(t.n[1]>1e-3||(Math.abs(t.n[1])<=1e-3&&t.n[2]>0)))?1:-1;t.m=t.n.map(x=>x*s||0);t.d=t.m[0]*t.A[0]+t.m[1]*t.A[1]+t.m[2]*t.A[2];const k=key(t.m,Math.round(t.d*50));(M.get(k)??M.set(k,[]).get(k)).push(t)}
  const out=[];
  for(const L of M.values())for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++){const a=L[i],b=L[j];if(Math.abs(a.d-b.d)>.0015||Math.abs(a.n[0]*b.n[0]+a.n[1]*b.n[1]+a.n[2]*b.n[2])<.99999)continue;
    if(Math.max(...a.col.map((x,q)=>Math.abs(x-b.col[q])))<.06)continue;
    const n=a.m,ax=Math.abs(n[0])>.8?[0,1,0]:[1,0,0],e=[n[1]*ax[2]-n[2]*ax[1],n[2]*ax[0]-n[0]*ax[2],n[0]*ax[1]-n[1]*ax[0]],le=Math.hypot(...e);for(let q=0;q<3;q++)e[q]/=le;const f=[n[1]*e[2]-n[2]*e[1],n[2]*e[0]-n[0]*e[2],n[0]*e[1]-n[1]*e[0]];
    const flat=t=>ccw([[0,0,0],t.u,t.v].map(w=>{const P=[0,1,2].map(q=>t.A[q]+w[q]);return [P[0]*e[0]+P[1]*e[1]+P[2]*e[2],P[0]*f[0]+P[1]*f[1]+P[2]*f[2]]}));
    const I=clip(flat(a),flat(b));if(I.length<3)continue;const s=area(I);if(s<least)continue;
    for(const P of [...I.map((c,k)=>{const z=I[(k+1)%I.length],m=I.reduce((r,x)=>[r[0]+x[0]/I.length,r[1]+x[1]/I.length],[0,0]);return [((c[0]+z[0])/2)*.94+m[0]*.06,((c[1]+z[1])/2)*.94+m[1]*.06]})]){const o=[0,1,2].map(q=>e[q]*P[0]+f[q]*P[1]+n[q]*(a.d));let seen=false;for(const w of [a.n,b.n])if(open(o.map((x,q)=>x+w[q]*.004),w)){seen=true;break}if(seen){out.push({at:o.map(x=>+x.toFixed(2)),n:a.n.map(x=>+x.toFixed(2)),area:+s.toFixed(3),cols:[a.col,b.col].map(q=>q.map(x=>+x.toFixed(2)).join('/'))});break}}}
  return out}
test('the check itself sees a shared face and ignores a buried one',()=>{const red=(...a)=>B.paint(B.box(...a),'#a63524'),pale=(...a)=>B.paint(B.box(...a),'#f1e8d6');
  assert.ok(fights(B.merge([red(4,1,4),pale(4.2,.2,4.2,0,.8)])).length>0);assert.equal(fights(B.merge([red(4,.9,4),pale(4.2,.2,4.2,0,.8)])).length,0);
  assert.equal(fights(B.merge([red(4,1,4),pale(4,1,4,0,1)])).length,0);assert.equal(fights(B.merge([red(2,1,2),pale(2.2,.2,2.2,0,.8),red(6,6,6,0,-2)])).length,0)});
const all={...Object.fromEntries(Object.keys(S.GROUND).map(k=>[k,()=>S[k]()])),stupa:B.stupa,shikhara:B.shikhara,pagoda:()=>B.pagoda(3,6,true),pagodaWide:()=>B.pagoda(2,10,true),house:B.house,flat:B.flat,stall:B.stall,chaitya:B.chaitya};
for(const [k,f] of Object.entries(all))test(k+': no two painted faces share a plane, so nothing flickers',()=>{const r=fights(f());if(process.env.SHOW)console.log(k,r.length,JSON.stringify(r.sort((a,b)=>b.area-a.area).slice(0,+process.env.SHOW)));assert.equal(r.length,0,k+': '+r.length+' at '+JSON.stringify(r.sort((a,b)=>b.area-a.area).slice(0,3)))});
