// What each stop costs to draw, on laptop and phone size. Usage: node tools/weigh.mjs http://127.0.0.1:4475/
import {chromium} from 'playwright-core';const url=process.argv[2];const b=await chromium.launch({channel:'msedge',args:['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist']});let bad=0;
for(const [w,h,m] of [[390,844,true],[1536,864,false]]){const c=await b.newContext({viewport:{width:w,height:h},isMobile:m,hasTouch:m,deviceScaleFactor:m?2:1.25}),p=await c.newPage();p.on('pageerror',e=>{bad=1;console.log('ERROR',e.message)});
 await p.goto(url+'?nointro&p=0');await p.waitForFunction(()=>document.documentElement.dataset.ready,null,{timeout:60000});
 const r=await p.evaluate(async()=>{const o=[];for(let i=0;i<=20;i++){__dbg.setProg(i/20);__dbg.step(.016);__dbg.draw();o.push([__dbg.stat.calls,__dbg.stat.tris])}return o});
 const calls=Math.max(...r.map(x=>x[0])),tris=Math.max(...r.map(x=>x[1]));console.log(m?'phone':'laptop','most calls',calls,'most triangles',tris,'| by stop',r.filter((_,i)=>i%4===0).map(x=>x[0]+'/'+Math.round(x[1]/1000)+'k').join(' '));if(m&&(calls>=80||tris>=700000)){bad=1;console.log('OVER THE PHONE LIMIT')}await c.close()}
await b.close();process.exit(bad);
