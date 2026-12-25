// What the hand meets once the valley is alive: the string of flags that shows how far you have come, captions that open wherever you tap them, and a sheet you can pull down to put away.
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
export function feel({spots,links,fly,leave,sheet,scroller,live}){const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
  // seven flags on a string, one for each place. A flag gets its colour once you have been past it, and the kite is you. The Places list says the same in words, so a screen reader is not told twice
  const trail=document.createElement('div');trail.className='trail';trail.setAttribute('aria-hidden','true');
  links.forEach((a,i)=>{const b=document.createElement('a');b.href=a.getAttribute('href');b.tabIndex=-1;const s=document.createElement('span');s.textContent=a.firstChild.textContent;b.append(s);b.addEventListener('click',e=>{if(e.ctrlKey||e.metaKey||e.shiftKey)return;e.preventDefault();fly(i,false)});trail.append(b)});
  const flags=[...trail.children],kite=document.createElement('i');trail.append(kite);document.querySelector('#places').after(trail);
  let was=-1,hung=-1;const moved=t=>{const at=clamp(t)*(flags.length-1);if(Math.abs(at-was)<.002)return;was=at;kite.style.transform='translateY(calc(var(--step)*'+at.toFixed(3)+'))';const n=Math.floor(at+.06);if(n!==hung){hung=n;flags.forEach((f,i)=>f.classList.toggle('hung',i<=n))}};moved(0);
  spots.forEach((s,i)=>{const slip=s.querySelector('.slip');if(!slip)return;
    // on glass the whole slip of paper is the button
    slip.addEventListener('click',e=>{if(live()&&e.pointerType==='touch'&&!e.target.closest('a')&&getSelection().isCollapsed)slip.querySelector('.go a').click()})});
  // pull the paper down to put it away: only from its top, so the page still scrolls as pages do
  let y0=0,x0=0,pull=null,trace=[];const put=(y,ms=0)=>{sheet.classList.toggle('pulled',y>0);sheet.style.transition=ms?'transform '+ms+'ms cubic-bezier(.2,.75,.25,1)':'none';sheet.style.transform=y?'translateY('+y+'px)':''},tidy=()=>{sheet.classList.remove('pulled');sheet.style.transition=sheet.style.transform=''};
  sheet.addEventListener('touchstart',e=>{pull=e.touches.length===1&&!sheet.classList.contains('away')&&(scroller.scrollTop<=0||!scroller.contains(e.target))?0:null;y0=e.touches[0].clientY;x0=e.touches[0].clientX;trace=[[e.timeStamp,y0]]},{passive:true});
  sheet.addEventListener('touchmove',e=>{if(pull===null)return;const t=e.touches[0],dy=t.clientY-y0;
    if(!pull){if(Math.abs(t.clientX-x0)<4&&Math.abs(dy)<4)return;if(dy<=0||Math.abs(t.clientX-x0)>dy||!e.cancelable){pull=null;return}}
    e.preventDefault();pull=Math.max(1,dy);trace.push([e.timeStamp,t.clientY]);if(trace.length>5)trace.shift();put(pull)},{passive:false});
  const drop=async e=>{if(!pull){pull=null;return}const by=pull,[t,y]=trace[0],[u,v]=trace.at(-1),speed=(v-y)/Math.max(1,u-t),still=e.timeStamp-u>90;pull=null;
    if(e.type==='touchend'&&(by>sheet.offsetHeight*.28||!still&&speed>.3&&by>24)){put(sheet.offsetHeight+16,calm?1:240);await new Promise(r=>setTimeout(r,calm?1:230));leave();sheet.addEventListener('close',tidy,{once:true})}
    else{put(0,260);setTimeout(()=>{if(pull===null)tidy()},280)}};
  for(const n of ['touchend','touchcancel'])sheet.addEventListener(n,drop);
  return {moved}}
