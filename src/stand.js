// Until the valley is ready, its paintings stand in for it: the same places, the same scroll, the same way of being flown to. Then the living valley takes over from the very same picture.
import {hand,STOPS} from './world/path.js';
const LEGS=STOPS.length-1,FADE=340,wait=ms=>new Promise(r=>setTimeout(r,ms));
export function stand({canvas,start,show}){
  const root=document.documentElement,G=hand(matchMedia('(pointer:coarse)').matches||innerWidth<800),still=window.__still;
  let at=start,down=0,last=-1e9,raf=0,prev=0,flying=0,held=false,done=false,cancel=null;
  const range=()=>Math.max(1,root.scrollHeight-canvas.clientHeight),page=()=>Math.min(1,Math.max(0,scrollY/range()))*LEGS,bring=i=>scrollTo({top:i/LEGS*range(),behavior:'instant'});
  // the new painting fades in over the old one
  const go=i=>{if(i===at)return;at=i;cancel?.();show(i);still(i)};
  const frame=now=>{raf=0;if(done||held)return;const dt=prev?Math.min(.05,Math.max(.004,(now-prev)/1000)):.016;prev=now;
    if(G.step(page(),dt,down>0,at)){bring(G.at);G.landed(page());G.easing=false}go(Math.round(G.at));
    if(down||performance.now()-last<600)raf=requestAnimationFrame(frame);else prev=0};
  const wake=()=>{last=performance.now();cancel?.();if(!raf&&!held&&!done)raf=requestAnimationFrame(frame)},push=finger=>{if(!flying&&!held)G.push(at,finger);wake()};
  const ears=[['wheel',e=>{if(!e.ctrlKey)push(false)}],['touchstart',e=>{down=e.touches.length;push(true)}],['touchend',e=>{down=e.touches.length;wake()}],['touchcancel',e=>{down=e.touches.length;wake()}],['keydown',e=>{if(/^(Arrow(Up|Down)|Page(Up|Down)|Home|End| )$/.test(e.key))push(false)}],['scroll',()=>{if(Math.abs(page()-G.at)>.0016||down)wake()}],['resize',()=>{still.fit();cancel?.()}]];
  for(const [n,f] of ears)addEventListener(n,f,{passive:true});
  G.jump(start);show(start);if(Math.abs(page()-start)>.01)wake();
  // how much nearer the arrival has come. The valley's canvas moves along with the painting while it fades in, and then the camera itself takes the movement over
  let along=null;const glide=still.glide,near=()=>glide?1+.07*(glide.effect.getComputedTiming().progress??1):1,join=()=>{const g=still.glide;if(!g||at)return;along=canvas.animate(g.effect.getKeyframes().map(k=>({transform:k.transform})),{duration:9000,easing:'cubic-bezier(.2,.4,.4,1)',fill:'forwards'});along.startTime=g.startTime},part=()=>{along?.cancel();along=null};
  const calm=()=>!flying&&!down&&performance.now()-last>260;
  return {
    async flyTo(i){flying++;G.jump(i);bring(i);go(i);await wait(480);flying--},
    near,part,hold(on){held=on;if(!on)wake()},progress:()=>at/LEGS,get held(){return held},
    // the valley asks where to begin, once nobody is moving
    async where(){while(!calm())await wait(50);return {at,far:!at&&!still.rest}},
    // the living valley fades in over its own picture and draws nothing new meanwhile. Says false when you moved on in between
    async cover(s){await still.glide?.ready;if(s.at!==at||!calm())return false;let off=false;join();const end=new Promise(r=>{cancel=()=>{off=true;r()}});root.classList.add('live');await Promise.race([wait(FADE),end]);cancel=null;if(off){root.classList.remove('live');part();return false}
      done=true;cancelAnimationFrame(raf);for(const [n,f] of ears)removeEventListener(n,f);return true}}}
