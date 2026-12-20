// Proves the live preview: a saved file reloads the page, at the same place, without the intro.
import {chromium} from 'playwright-core';import fs from 'node:fs';
const b=await chromium.launch({channel:'msedge',args:['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist','--mute-audio']});const p=await b.newPage({viewport:{width:1280,height:720}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto(process.argv[2]);await p.waitForFunction(()=>window.__dbg?.reveal>=1,null,{timeout:90000});
await p.evaluate(()=>{window.__old=1;scrollTo(0,.5*(document.documentElement.scrollHeight-innerHeight))});await p.waitForFunction(()=>Math.abs(window.__dbg.prog-.5)<.02,null,{timeout:20000});
const f='src/main.js',t=fs.readFileSync(f,'utf8');fs.writeFileSync(f,t);const s=Date.now();
await p.waitForFunction(()=>!window.__old&&window.__dbg,null,{timeout:30000});console.log('reloaded after save in',Date.now()-s,'ms',JSON.stringify(await p.evaluate(()=>({place:+window.__dbg.prog.toFixed(2),introSkipped:window.__dbg.reveal===1}))),'errors',errs.length,errs[0]||'');await b.close()