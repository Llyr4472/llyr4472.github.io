// One helper: does the jobs it is given and hands every part over without copying it. Two helpers are joined by a port: the one that finishes the heights passes them on.
import {JOBS} from './make.js';
const arrays=(v,o)=>{if(ArrayBuffer.isView(v))o.add(v.buffer);else if(v&&typeof v==='object')for(const x of Object.values(v))arrays(x,o);return o};
const breath=new MessageChannel(),rest=()=>new Promise(r=>{breath.port1.onmessage=r;breath.port2.postMessage(0)});
const work=async(data,port)=>{try{const say=(name,part,to)=>(to?port:self).postMessage(to?{job:to,coarse:data.coarse,...part}:{name,part},[...arrays(part,new Set)]);
  for(const _ of JOBS[data.job](data,say))if(data.job==='town')await rest();   // the far temples can wait whenever the ground is ready to be made
  }catch(e){postMessage({error:String(e?.message||e)})}};
onmessage=({data})=>{if(data.job==='town'&&data.port)data.port.onmessage=e=>work(e.data);work(data,data.port)};
