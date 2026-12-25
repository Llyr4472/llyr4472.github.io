// Captions, the Places list and the paper sheets. The pages themselves are ordinary HTML; this only makes moving between them feel like one place.
import {stand} from './stand.js';
import './style.css';import './touch.css';import {feel} from './touch.js';
const root=document.documentElement,$=s=>document.querySelector(s),calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const spots=[...document.querySelectorAll('[data-place]')],places=$('#places'),links=[...places.querySelectorAll('[data-fly]')],sheet=$('#sheet'),page=sheet.querySelector('.page'),scroller=sheet.querySelector('.scroll'),HOME=document.title;
const PAGES=new Set(['/work/','/projects/','/credentials/','/writing/','/contact/','/about/','/credits/']);
let world=null,here=-1,ticket=0,flights=0,kept=0,air=0,moved=-1,quiet=false,gone=false,leaving=false,press=null,homeward=false;const wait=ms=>new Promise(r=>setTimeout(r,ms));window.__app=1;
// your name: big over the arrival. As you leave it shrinks into the corner, where it is the way home. The scroll moves it, so it stops, turns and hurries with you.
const big=$('.name h1'),tab=$('#homeward');let span=null,eased=0;const words=e=>{const r=document.createRange();r.selectNodeContents(e);return r.getBoundingClientRect()},forget=()=>{span=null},atRest=()=>{tab.style.cssText='';big.style.opacity=''};
function follow(t){if(calm)return;const x=Math.min(1,Math.max(0,(t-.0008)/.11)),e=x*x*(3-2*x);if(e===eased&&span)return;eased=e;if(!e||e===1){atRest();return}
  if(!span){const was=tab.style.transform;tab.style.transform='none';const a=tab.getBoundingClientRect(),s=words(tab),h=words(big),k=h.width/s.width;span={k,x:h.left-a.left-k*(s.left-a.left),y:h.top+h.height/2-a.top-k*(s.top+s.height/2-a.top)};tab.style.transform=was}
  // size falls evenly to the eye, and the path is the straight line that size change draws
  const s=span.k**(1-e),m=(s-1)/(span.k-1);big.style.opacity='0';tab.style.cssText='opacity:1;visibility:visible;--e:'+(e*e).toFixed(3)+';transform:translate('+(span.x*m).toFixed(2)+'px,'+(span.y*m).toFixed(2)+'px) scale('+s.toFixed(4)+')'}
addEventListener('resize',forget);document.fonts?.ready.then(forget);addEventListener('pagehide',()=>{try{sessionStorage.y=scrollY}catch{}});
const show=i=>{if(i===here)return;here=i;root.classList.toggle('begin',!i);spots.forEach((s,k)=>s.classList.toggle('on',k===i));spots[i]?.classList.add('up');links.forEach((a,k)=>k===i?a.setAttribute('aria-current','true'):a.removeAttribute('aria-current'))};
// without the valley the same sections read as a normal page
function plain(){if(gone)return;gone=true;$('#still')?.remove();const at=Math.max(0,here);world=null;atRest();root.classList.remove('world','lit','live','begin','sketch','wash','fade');for(const e of document.querySelectorAll('.dusk'))e.remove();if(sheet.open){location.reload();return}if(at)spots[at].scrollIntoView()}
async function fly(i,focus){places.open=false;if(!world){spots[i].scrollIntoView();return}history.replaceState(history.state,'',i?'#'+spots[i].id:location.pathname);const me=++flights;await world.flyTo(i);if(focus&&me===flights)spots[i].querySelector('h1,h2').focus({preventScroll:true})}
links.forEach((a,i)=>a.addEventListener('click',e=>{if(e.ctrlKey||e.metaKey||e.shiftKey)return;e.preventDefault();fly(i,true)}));
spots.forEach((s,i)=>s.addEventListener('focusin',e=>{if(world&&!quiet&&i!==here&&e.target.matches(':focus-visible'))fly(i,false)}));
addEventListener('pointerdown',e=>{if(places.open&&!places.contains(e.target))places.open=false});
addEventListener('keydown',e=>{if(e.key==='Escape'&&places.open){places.open=false;places.firstElementChild.focus()}});

// sheets: fetch the real page, lay its text over the painting, keep the address honest
const store=new Map,grab=p=>{if(!store.has(p))store.set(p,fetch(p,{signal:AbortSignal.timeout?.(3000)}).then(r=>{if(!r.ok)throw Error(r.status);return r.text()}).then(h=>{const d=new DOMParser().parseFromString(h,'text/html'),main=d.querySelector('main[data-page]');if(!main)throw Error('not our page');return {title:d.title,main}}).catch(e=>{store.delete(p);throw e}));return store.get(p)};
const inside=a=>a&&a.origin===location.origin&&PAGES.has(a.pathname)&&!a.target&&!a.hasAttribute('download');
// which place a page belongs to: the caption that links to exactly this address, or else the page's own place
const home=(u,main)=>{const i=spots.findIndex(s=>s.querySelector('.go a')?.getAttribute('href')===u.pathname+u.hash);return i<0?spots.findIndex(s=>s.id===main.dataset.at):i};
async function open(url,push){const my=++ticket,u=new URL(url,location.href);let d;try{d=await grab(u.pathname)}catch{location.assign(u.href);return}if(my!==ticket)return;
  const first=!sheet.open,to=home(u,d.main),trip=world&&to>=0&&to!==Math.round(world.progress()*(spots.length-1));let land;if(push){if(first){history.scrollRestoration='manual';history.replaceState({...history.state,y:trip?Math.round(to/(spots.length-1)*(root.scrollHeight-innerHeight)):scrollY},'')}history.pushState({deep:(history.state?.deep||0)+1},'',u.pathname+u.hash);history.scrollRestoration='manual'}document.title=d.title;
  const raise=()=>{kept=scrollY;root.classList.add('open');sheet.showModal()};
  // a page opens at its own place: any paper in the way drops, you fly there, and the page comes up as you land
  if(trip){sheet.classList.add('away');if(first){page.replaceChildren();raise()}world.hold(false);air=my;moved=to;land=world.flyTo(to).then(()=>{if(air===my){air=0;kept=scrollY}});await Promise.race([land,wait(1250)]);if(my!==ticket)return}
  page.replaceChildren(...document.importNode(d.main,true).childNodes);
  if(!sheet.open)raise();sheet.classList.remove('away');scroller.scrollTop=0;const h=page.querySelector('h1'),mark=u.hash&&page.querySelector('#'+CSS.escape(u.hash.slice(1)))||h;sheet.setAttribute('aria-label',h.textContent);if(mark!==h)mark.scrollIntoView();mark.focus({preventScroll:true});
  if(first&&!trip&&!calm)await sheet.animate([{transform:'translateY(60px)',opacity:0},{transform:'none',opacity:1}],{duration:320,easing:'cubic-bezier(.2,.7,.2,1)'}).finished.catch(()=>{});if(trip)await Promise.all([land,calm||wait(620)]);if(my===ticket&&sheet.open)world?.hold(true)}
// also runs when the browser closed the sheet by itself
function shut(){ticket++;if(!root.classList.contains('open'))return;root.classList.remove('open');quiet=true;if(sheet.open)sheet.close();sheet.classList.remove('away');if(!air&&scrollY!==kept)scrollTo({top:kept,behavior:'instant'});air=0;world?.hold(false);document.title=HOME;history.scrollRestoration='auto';
  // after a flight between pages you are somewhere new: say so in the address and put the keyboard there
  if(moved>=0&&!PAGES.has(location.pathname)){history.replaceState(history.state,'',moved?'#'+spots[moved].id:location.pathname);spots[moved].querySelector('h1,h2').focus({preventScroll:true});moved=-1}quiet=false;if(homeward){homeward=false;fly(0,true)}}
const leave=()=>{if(leaving)return;leaving=true;history.state?.deep?history.go(-history.state.deep):location.assign('/')};addEventListener('pageshow',()=>{leaving=false});
const hand=feel({spots,links,fly,leave,sheet,scroller,live:()=>!!world});
// the home tab: put the paper away if there is one, then fly back to the arrival
for(const a of document.querySelectorAll('[data-home]'))a.addEventListener('click',e=>{if(!world||e.button||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;e.preventDefault();if(sheet.open){homeward=true;leave()}else fly(0,true)});
document.addEventListener('click',e=>{const a=e.target.closest?.('a[href]');if(!world||e.defaultPrevented||e.button||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||!inside(a))return;e.preventDefault();places.open=false;open(a.href,true)});
for(const n of ['pointerover','focusin'])document.addEventListener(n,e=>{const a=e.target.closest?.('a[href]');if(world&&inside(a))grab(a.pathname).catch(()=>{})});
$('#close').addEventListener('click',leave);sheet.addEventListener('cancel',e=>{e.preventDefault();leave()});sheet.addEventListener('close',()=>{if(PAGES.has(location.pathname))leave()});sheet.addEventListener('pointerdown',e=>{press=e.target});sheet.addEventListener('click',e=>{if(e.target===sheet&&press===sheet)leave()});
addEventListener('popstate',()=>{leaving=false;if(PAGES.has(location.pathname)){if(world)open(location.href,false);else location.reload()}else shut()});

if(root.classList.contains('world')){
  // coming back from a refreshed sheet: return to where the reader was
  if(history.scrollRestoration==='manual'){if(history.state?.y!=null)scrollTo(0,history.state.y);addEventListener('load',()=>setTimeout(()=>{history.scrollRestoration='auto'},300))}
  const idle=window.requestIdleCallback||(f=>setTimeout(f,60)),up=k=>{if(spots[k]){spots[k].classList.add('up');idle(()=>up(k+1))}};   // begins once the valley is there: their letters are more to download
  // the drawings answer at once, and the valley takes over when it is ready
  const y=scrollY,hash=spots.findIndex(s=>'#'+s.id===location.hash),from=hash>0&&y<40?hash:Math.round(Math.min(1,y/Math.max(1,root.scrollHeight-innerHeight))*(spots.length-1));
  if(from!==window.__still.at)window.__still(from);const paint=world=stand({canvas:$('#c'),start:from,show:i=>{show(i);hand.moved(i/(spots.length-1))}});
  // the drawing first: waking the graphics card holds everything still, for more than half a second on some laptops, so that waits until the drawing really is on the screen. The browser says when it has shown its first picture; asking for the next frame is not enough, those come even while nothing can be shown yet
  const drawn=()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))),painted=new Promise(r=>{try{new PerformanceObserver(l=>{if(l.getEntriesByName('first-contentful-paint').length)r()}).observe({type:'paint',buffered:true})}catch{r()}}),seen=Promise.race([painted.then(drawn),new Promise(r=>setTimeout(r,1200))]);
  // the words themselves take the place of their light copies, in one step
  const bare=()=>{if(!root.classList.contains('sketch'))return;root.classList.add('swap');for(const e of document.querySelectorAll('.dusk'))e.remove();root.classList.remove('sketch','wash');getComputedStyle(big.parentNode).opacity;root.classList.remove('swap')};
  if(!paint.rest)seen.then(()=>{if(gone||!root.classList.contains('sketch'))return;for(const e of here?[tab]:document.querySelectorAll('.arrive :is(.name,.hint)')){const c=e.cloneNode(true);c.removeAttribute('id');for(const x of c.querySelectorAll('[id]'))x.removeAttribute('id');c.classList.add('dusk');c.inert=true;c.setAttribute('aria-hidden','true');e.after(c)}});
  import('./world/index.js').then(async m=>{await seen;return m.createWorld({canvas:$('#c'),shown:paint.progress,where:paint.where,cover:paint.cover,glide:paint.near,onPlace:(i,d,t)=>{if(gone||world===paint)return;if(i!==from)bare();show(d<.24?i:-1);follow(t);hand.moved(t)},soak:!paint.rest,onLit:()=>{if(gone)return;root.classList.toggle('fade',paint.rest);root.classList.add('live','lit')},onWash:()=>{if(root.classList.contains('sketch'))root.classList.add('wash')},onDry:()=>{idle(()=>up(0));const e=$('#still');bare();if(paint.rest)setTimeout(()=>e?.remove(),400);else e?.remove()},onLost:plain})}).then(w=>{if(gone){w.hold(true);return}world=w;if(paint.held)w.hold(true)}).catch(e=>{console.warn('The valley could not be drawn here:',e.message);plain()})}
