// Until the valley is ready, a night sky stands in for it: the same words, the same scroll, the same way of being flown to. Then the night lifts off the living valley.
import {hand,STOPS} from './world/path.js';
const LEGS=STOPS.length-1,wait=ms=>new Promise(r=>setTimeout(r,ms));
export function stand({canvas,start,rest,show}){
  const root=document.documentElement,G=hand(matchMedia('(pointer:coarse)').matches||innerWidth<800);
  let at=start,down=0,last=-1e9,raf=0,prev=0,flying=0,held=false,done=false;
  const range=()=>Math.max(1,root.scrollHeight-canvas.clientHeight),page=()=>Math.min(1,Math.max(0,scrollY/range()))*LEGS,bring=i=>scrollTo({top:i/LEGS*range(),behavior:'instant'});
  const go=i=>{if(i===at)return;at=i;show(i);window.__night(i)};
  const frame=now=>{raf=0;if(done||held)return;const dt=prev?Math.min(.05,Math.max(.004,(now-prev)/1000)):.016;prev=now;
    if(G.step(page(),dt,down>0,at)){bring(G.at);G.landed(page());G.easing=false}go(Math.round(G.at));
    if(down||performance.now()-last<600)raf=requestAnimationFrame(frame);else prev=0};
  const wake=()=>{last=performance.now();if(!raf&&!held&&!done)raf=requestAnimationFrame(frame)},push=finger=>{if(!flying&&!held)G.push(at,finger);wake()};
  const ears=[['wheel',e=>{if(!e.ctrlKey)push(false)}],['touchstart',e=>{down=e.touches.length;push(true)}],['touchend',e=>{down=e.touches.length;wake()}],['touchcancel',e=>{down=e.touches.length;wake()}],['keydown',e=>{if(/^(Arrow(Up|Down)|Page(Up|Down)|Home|End| )$/.test(e.key))push(false)}],['scroll',()=>{if(Math.abs(page()-G.at)>.0016||down)wake()}],['resize',()=>window.__night.fit()]];
  for(const [n,f] of ears)addEventListener(n,f,{passive:true});
  G.jump(start);show(start);if(Math.abs(page()-start)>.01)wake();
  const calm=()=>!flying&&!down&&performance.now()-last>260;
  return {
    async flyTo(i){flying++;G.jump(i);bring(i);go(i);await wait(480);flying--},
    hold(on){held=on;if(!on)wake()},progress:()=>at/LEGS,get held(){return held},
    // the valley asks where to begin, once nobody is moving
    async where(){while(!calm())await wait(20);return {at,far:!at&&!rest}},
    // from here on the living valley answers. Says false when you moved on in between
    async cover(s){if(s.at!==at||!calm())return false;done=true;cancelAnimationFrame(raf);for(const [n,f] of ears)removeEventListener(n,f);return true}}}
