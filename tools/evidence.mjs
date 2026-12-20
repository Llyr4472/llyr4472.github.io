import {chromium} from 'playwright-core';
const url=process.argv[2];const b=await chromium.launch({channel:'msedge',args:['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist','--mute-audio']});
const REC=()=>{const D=window.__dbg,L=window.__rec=[];const f=t=>{const c=D.cam.position;L.push({t,x:c.x,y:c.y,z:c.z,p:D.prog,dpr:D.dpr,g:D.gustLen()});requestAnimationFrame(f)};requestAnimationFrame(f)};
const top=(L,n=4)=>L.slice(1).map((c,i)=>({step:+Math.hypot(c.x-L[i].x,c.y-L[i].y,c.z-L[i].z).toFixed(2),from:+L[i].p.toFixed(4),to:+c.p.toFixed(4),dt:+(c.t-L[i].t).toFixed(1)})).sort((a,b)=>b.step-a.step).slice(0,n);
const changes=L=>L.filter((l,i)=>!i||l.dpr!==L[i-1].dpr).map(l=>((l.t-L[0].t)/1000).toFixed(1)+'s:'+l.dpr.toFixed(2)).join(' ');
const ready=p=>p.waitForFunction(()=>window.__dbg,null,{timeout:90000});
const scrollTo_=(p,a,c,ms)=>p.evaluate(([a,c,ms])=>new Promise(r=>{const H=document.documentElement.scrollHeight-innerHeight,s=performance.now();const f=()=>{const k=Math.min(1,(performance.now()-s)/ms);scrollTo(0,H*(a+(c-a)*k));k<1?requestAnimationFrame(f):setTimeout(r,1800)};f()}),[a,c,ms]);
for(const [n,o] of [['PORTRAIT',{viewport:{width:393,height:780},deviceScaleFactor:2.75,isMobile:true,hasTouch:true}],['LANDSCAPE',{viewport:{width:1707,height:960},deviceScaleFactor:1.5}]]){
 const c=await b.newContext(o),p=await c.newPage();await p.goto(url);await ready(p);await p.evaluate(REC);await p.waitForFunction(()=>window.__dbg.reveal>=1,null,{timeout:90000});await p.waitForTimeout(6000);
 console.log(n,'sharpness over time after load',changes(await p.evaluate(()=>window.__rec)),'| device',o.deviceScaleFactor);
 await p.evaluate(()=>{window.__rec.length=0});await scrollTo_(p,0,1,5000);const L=await p.evaluate(()=>window.__rec.slice());console.log(n,'biggest camera steps on one steady scroll',JSON.stringify(top(L)));
 if(n==='LANDSCAPE'){await scrollTo_(p,1,0,300);await p.mouse.move(850,600);await p.waitForTimeout(2500);await p.evaluate(()=>{window.__rec.length=0});await scrollTo_(p,0,.35,1500);const G=await p.evaluate(()=>window.__rec.slice());console.log('MOUSE HELD STILL while scrolling: max wind',Math.max(...G.map(g=>g.g)).toFixed(1))}
 await c.close()}
await b.close()