// Bakes real elevation (Terrain Tiles on AWS, terrarium encoding) into two small height grids.
import {PNG} from 'pngjs'; import fs from 'node:fs'; import {pack} from './pack.mjs'; import {VSTEP,HSTEP} from '../src/world/dims.js';
const cache=new Map();
async function tile(z,x,y){const k=z+'/'+x+'/'+y;if(!cache.has(k))cache.set(k,(async()=>{const r=await fetch('https://s3.amazonaws.com/elevation-tiles-prod/terrarium/'+k+'.png');if(!r.ok)throw new Error(k+' '+r.status);return PNG.sync.read(Buffer.from(await r.arrayBuffer()))})());return cache.get(k)}
async function px(z,gx,gy){const t=await tile(z,gx>>8,gy>>8);const i=((gy&255)*256+(gx&255))*4;return t.data[i]*256+t.data[i+1]+t.data[i+2]/256-32768}
async function elev(z,lat,lon){const n=256*2**z;const X=(lon+180)/360*n-.5;const s=Math.sin(lat*Math.PI/180);const Y=(.5-Math.log((1+s)/(1-s))/(4*Math.PI))*n-.5;const x=Math.floor(X),y=Math.floor(Y),fx=X-x,fy=Y-y;const [a,b,c,d]=await Promise.all([px(z,x,y),px(z,x+1,y),px(z,x,y+1),px(z,x+1,y+1)]);return (a*(1-fx)+b*fx)*(1-fy)+(c*(1-fx)+d*fx)*fy}
async function grid(name,z,w,h,step,f){const o=new Uint16Array(w*h);let mn=1e9,mx=0;for(let j=0;j<h;j++){for(let i=0;i<w;i++){const [lat,lon]=f(i/(w-1),j/(h-1));const e=await elev(z,lat,lon);o[j*w+i]=Math.max(0,Math.round(e*4/step));mn=Math.min(mn,e);mx=Math.max(mx,e)}}fs.writeFileSync('src/world/'+name+'.bin',pack(o,w));console.log(name,w,h,'min',mn|0,'max',mx|0)}
const LAT=27.7149,LON=85.2904,M=12800,mLat=110800,mLon=111320*Math.cos(LAT*Math.PI/180);
await grid('valley',12,512,512,VSTEP,(u,v)=>[LAT+(1-2*v)*M/mLat,LON+(2*u-1)*M/mLon]);
await grid('himal',10,768,256,HSTEP,(u,v)=>[28.50-.55*v,84.85+1.2*u]);
