// Paints the still pictures and the link preview pictures from the world itself. Usage: node tools/stills.mjs http://127.0.0.1:4475/
import {chromium} from 'playwright-core';import {writeFile,mkdir} from 'node:fs/promises';import {STOPS,stopAt} from '../src/world/path.js';import {PAGES} from './pages.mjs';
const url=process.argv[2],b=await chromium.launch({channel:'msedge',args:['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist']});await mkdir('public/still',{recursive:true});await mkdir('public/og',{recursive:true});
const enc=await b.newPage();const conv=async(png,w,h,type,q)=>Buffer.from((await enc.evaluate(async([s,w,h,t,q])=>{const i=new Image();i.src='data:image/png;base64,'+s;await i.decode();const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(i,0,0,w,h);return c.toDataURL(t,q)},[png.toString('base64'),w,h,type,q])).split(',')[1],'base64');
// as sharp as fits: the pages must stay light
const fit=async(png,w,h,type,max,best=.7)=>{let q=best,d;do{d=await conv(png,w,h,type,q);q-=.05}while(d.length>max&&q>.3);return d};
const paint=async(w,h,i,m,label,more='')=>{const c=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:1.5,isMobile:m,hasTouch:m}),p=await c.newPage();await p.goto(url+'?nointro&p='+stopAt(i)+more);await p.waitForFunction(()=>document.documentElement.dataset.ready,null,{timeout:60000});await p.evaluate(()=>document.fonts.load('600 60px Eczar'));
  await p.addStyleTag({content:'body>*:not(canvas):not(.og){display:none!important}.og{position:fixed;left:56px;bottom:48px;z-index:9;background:#f4ead2;color:#20243a;padding:20px 32px 12px;font:600 62px/1 Eczar}.og small{display:block;font:400 27px/1.5 Mukta}'});
  if(label)await p.evaluate(l=>{const d=document.createElement('div');d.className='og';if(scrollY<9&&__dbg.prog<.1)d.style.cssText='bottom:auto;top:48px';d.innerHTML='Prashant Giri<small></small>';d.lastChild.textContent=l;document.body.append(d)},label);await p.waitForTimeout(900);const s=await p.screenshot();await c.close();return s};
// after changing only a page's label: node tools/stills.mjs http://127.0.0.1:4475/ og work credentials
// after changing the view at one place: node tools/stills.mjs http://127.0.0.1:4475/ place swayambhu
// after changing only the upright view: node tools/stills.mjs http://127.0.0.1:4475/ tall
const tall=process.argv[3]==='tall',one=process.argv[3]==='place'?process.argv[4]:null,only=process.argv[3]==='og'?process.argv.slice(4):one?PAGES.filter(p=>p.place===one).map(p=>p.id):null;
// the opening: what the valley looks like the moment before it comes alive
if(!only&&!tall)for(const [n,w,h,m,max] of [['arrive',1680,720,false,270e3],['arrive-tall',390,812,true,200e3]]){const k=m?2:1.5,d=await fit(await paint(w,h,0,m,'','&arrive'),Math.round(w*k),Math.round(h*k),'image/webp',max,.88);await writeFile('public/still/'+n+'.webp',d);console.log(n,d.length)}
if(process.argv[3]==='arrive'){await b.close();process.exit()}
if(one||!only)for(const [i,pl] of STOPS.entries()){if(one&&pl.id!==one)continue;const a=tall?null:await fit(await paint(1600,900,i,false),1600,900,'image/webp',98e3),t=await fit(await paint(600,800,i,true),900,1200,'image/webp',80e3);if(a)await writeFile('public/still/'+pl.id+'.webp',a);await writeFile('public/still/'+pl.id+'-tall.webp',t);console.log(pl.id,a?.length,t.length)}
if(tall){await b.close();process.exit()}
const LAB={home:'Security researcher and penetration tester, Kathmandu',work:'Security work',credentials:'Credentials',projects:'Security projects',writing:'Writeups and notes',contact:'Get in touch',about:'Also known as Llyr',credits:'How the valley was painted'};
for(const p of PAGES.filter(p=>!only||only.includes(p.id))){const j=await conv(await paint(1200,630,STOPS.findIndex(x=>x.id===p.place),false,LAB[p.id]),1200,630,'image/jpeg',.82);await writeFile('public/og/'+p.id+'.jpg',j);console.log('og',p.id,j.length)}
await b.close();
