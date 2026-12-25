// Paints every picture of the valley from the valley itself: the ones that open the site (public/view), the ones on the pages (public/still) and the link previews (public/og).
// Build, serve dist, then: node tools/stills.mjs http://127.0.0.1:4475/   and build again, since the pages carry tiny thumbnails of the paintings (tools/tints.json)
import {chromium} from 'playwright-core';import {writeFile,readFile,mkdir} from 'node:fs/promises';import {STOPS,stopAt} from '../src/world/path.js';import {PAGES} from './pages.mjs';import {frame} from '../src/frame.js';
const url=process.argv[2],b=await chromium.launch({channel:'msedge',args:['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist']});await mkdir('public/still',{recursive:true});await mkdir('public/view',{recursive:true});await mkdir('public/og',{recursive:true});
// two pages at a time: each holds a whole valley in memory
const all=async(list,f,n=2)=>{const q=[...list.entries()];await Promise.all([...Array(n)].map(async()=>{for(let e;e=q.shift();)await f(e[1],e[0])}))};
const enc=await b.newPage();const conv=async(png,w,h,type,q)=>Buffer.from((await enc.evaluate(async([s,w,h,t,q])=>{const i=new Image();i.src='data:image/png;base64,'+s;await i.decode();const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(i,0,0,w,h);return c.toDataURL(t,q)},[png.toString('base64'),w,h,type,q])).split(',')[1],'base64');
// as sharp as fits: the pages must stay light
const fit=async(png,w,h,type,max,best=.7)=>{let q=best,d;do{d=await conv(png,w,h,type,q);q-=.05}while(d.length>max&&q>.3);return d};
const paint=async(w,h,i,m,label,more='')=>{const c=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:1.5,isMobile:m,hasTouch:m}),p=await c.newPage();await p.goto(url+'?nointro&p='+stopAt(i)+more);await p.waitForFunction(()=>document.documentElement.dataset.ready,null,{timeout:60000});await p.evaluate(()=>document.fonts.load('600 60px Eczar'));
  await p.addStyleTag({content:'#c{opacity:1!important;transition:none!important}body>*:not(canvas):not(.og){display:none!important}.og{position:fixed;left:56px;bottom:48px;z-index:9;background:#f4ead2;color:#20243a;padding:20px 32px 12px;font:600 62px/1 Eczar}.og small{display:block;font:400 27px/1.5 Mukta}'});
  if(label)await p.evaluate(l=>{const d=document.createElement('div');d.className='og';if(scrollY<9&&__dbg.prog<.1)d.style.cssText='bottom:auto;top:48px';d.innerHTML='Prashant Giri<small></small>';d.lastChild.textContent=l;document.body.append(d)},label);await p.waitForTimeout(900);const s=await p.screenshot();await c.close();return s};
// after changing only a page's label: node tools/stills.mjs http://127.0.0.1:4475/ og work credentials
// after changing the view at one place: node tools/stills.mjs http://127.0.0.1:4475/ place swayambhu
// only the paintings that open the site: node tools/stills.mjs http://127.0.0.1:4475/ view
// only the pictures on the pages and the link previews: node tools/stills.mjs http://127.0.0.1:4475/ pages
// after changing only the upright view: node tools/stills.mjs http://127.0.0.1:4475/ tall
const tall=process.argv[3]==='tall',one=process.argv[3]==='place'?process.argv[4]:null,only=process.argv[3]==='og'?process.argv.slice(4):one?PAGES.filter(p=>p.place===one).map(p=>p.id):null;
// what the camera sees at each place in the very first frame, a little wider than any screen (src/frame.js). 'arrive' is the start of the flight in, 'rest' the end of it, for people who prefer no motion
// the thumbnail of the arrival is a small painting of its own: it comes with the page itself, so the valley is there in the very first picture
// a thumbnail without its colour profile, which weighs four times the picture
const bare=w=>{for(let i=12;i<w.length;){const n=w.readUInt32LE(i+4);if(w.toString('latin1',i,i+4)==='VP8 '){const h=Buffer.from('RIFF0000WEBP');h.writeUInt32LE(n+(n&1)+12,4);return Buffer.concat([h,w.subarray(i,i+8+n+(n&1))])}i+=8+n+(n&1)}return w};
const views=async()=>{const T={},jobs=[];for(const tall of [false,true])for(const [n,i,more] of [['arrive',0,'&arrive'],['rest',0,''],...STOPS.slice(1).map((s,k)=>[s.id,k+1,''])])if(!one||n===one)jobs.push([n+(tall?'-tall':''),i,tall,more]);
  await all(jobs,async([n,i,tall,more])=>{const [u,up,dn]=frame(tall?1:2,tall?2:1,i).span,w=tall?650:1760,h=Math.round(w*(up+dn)/2/u),c=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:tall?2:1.5,isMobile:tall,hasTouch:tall}),p=await c.newPage();await p.goto(url+'?view='+(tall?'tall':'wide')+'&p='+stopAt(i)+more);await p.waitForFunction(()=>document.documentElement.dataset.ready,null,{timeout:60000});
    await p.addStyleTag({content:'body>*:not(#c){display:none!important}#c{opacity:1!important;transition:none!important}'});await p.waitForTimeout(250);const s=await p.screenshot(),W=tall?1000:2300,H=Math.round(W*(up+dn)/2/u);await c.close();const d=await fit(s,W,H,'image/webp',tall?125e3:160e3,.86),few=n==='arrive'?(tall?220:420):tall?9:20,t=await conv(s,few,Math.round(few*H/W),'image/webp',few>20?.45:.4);
    await writeFile('public/view/'+n+'.webp',d);T[n]=bare(t).toString('base64');console.log('view',n,W+'x'+H,d.length,'thumbnail',T[n].length)});
  const f=new URL('./tints.json',import.meta.url),had=one?JSON.parse(await readFile(f,'utf8')):{},m={...had,...T};await writeFile(f,JSON.stringify(Object.fromEntries(Object.keys(m).sort().map(k=>[k,m[k]])),null,1)+'\n')};
if(!only&&!tall&&process.argv[3]!=='pages'||one)await views();
if(process.argv[3]==='view'){await b.close();process.exit()}
if(one||!only)await all(STOPS,async(pl,i)=>{if(one&&pl.id!==one)return;const a=tall?null:await fit(await paint(1600,900,i,false),1600,900,'image/webp',98e3),t=await fit(await paint(600,800,i,true),900,1200,'image/webp',80e3);if(a)await writeFile('public/still/'+pl.id+'.webp',a);await writeFile('public/still/'+pl.id+'-tall.webp',t);console.log(pl.id,a?.length,t.length)});
if(tall){await b.close();process.exit()}
const LAB={home:'Security researcher and penetration tester, Kathmandu',work:'Security work',credentials:'Credentials',projects:'Security projects',writing:'Writeups and notes',contact:'Get in touch',about:'Also known as Llyr',credits:'How the valley was painted'};
await all(PAGES.filter(p=>!only||only.includes(p.id)),async p=>{const j=await conv(await paint(1200,630,STOPS.findIndex(x=>x.id===p.place),false,LAB[p.id]),1200,630,'image/jpeg',.82);await writeFile('public/og/'+p.id+'.jpg',j);console.log('og',p.id,j.length)});
await b.close();
