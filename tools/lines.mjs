// Draws the ink drawings that open the site (public/line), traced from the valley itself, so that every stroke lies where the living valley has it a moment later. Also the crest of the Himalaya, which travels inside the page (tools/crest.json).
// Build, serve dist, then: node tools/lines.mjs http://127.0.0.1:4472/   and build again. Only some of them: node tools/lines.mjs http://127.0.0.1:4472/ arrive boudha
import {chromium} from 'playwright-core';import {writeFile,readFile,mkdir} from 'node:fs/promises';import {gzipSync} from 'node:zlib';import {STOPS,stopAt} from '../src/world/path.js';import {frame} from '../src/frame.js';
const url=process.argv[2],some=process.argv.slice(3),FAR=6000;await mkdir('public/line',{recursive:true});
const b=await chromium.launch({channel:'msedge',args:['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist']});

// the picture and how far away each point of it is
async function look(i,tall,arrive){const [u,up,dn]=frame(tall?1:2,tall?2:1,i).span,W=tall?650:1500,H=Math.round(W*(up+dn)/2/u),c=await b.newContext({viewport:{width:W,height:H},deviceScaleFactor:tall?2:1,isMobile:tall,hasTouch:tall}),p=await c.newPage();
  await p.goto(url+'?sharp=2&view='+(tall?'tall':'wide')+'&p='+stopAt(i)+(arrive?'&arrive':''));await p.waitForFunction(()=>document.documentElement.dataset.ready,null,{timeout:60000});await p.addStyleTag({content:'body>*:not(#c){display:none!important}#c{opacity:1!important;transition:none!important}'});await p.waitForTimeout(250);const shot=(await p.screenshot({scale:'css'})).toString('base64');
  const r=await p.evaluate(async([shot,FAR])=>{const pack=a=>{let s='';for(let i=0;i<a.length;i+=32768)s+=String.fromCharCode(...a.subarray(i,i+32768));return btoa(s)},im=new Image;im.src='data:image/png;base64,'+shot;await im.decode();const k=document.createElement('canvas');k.width=im.width;k.height=im.height;const x=k.getContext('2d');x.drawImage(im,0,0);const col=pack(x.getImageData(0,0,k.width,k.height).data);
    const {R,fin,cam}=__dbg,q=fin.s.children[0],was=q.material,t=fin.u.tD.value,w=t.image.width,h=t.image.height,g=R.getContext();
    q.material=new was.constructor({uniforms:{t:{value:t},n:{value:cam.near},f:{value:cam.far}},depthTest:false,depthWrite:false,vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'uniform sampler2D t;uniform float n,f;void main(){float d=texelFetch(t,ivec2(gl_FragCoord.xy),0).r,v=clamp(n*f/(f-d*(f-n))/'+FAR+'.,0.,.99999);vec3 e=fract(v*vec3(1.,255.,65025.));e-=e.yzz*vec3(1./255.,1./255.,0.);gl_FragColor=vec4(e,1.);}'});
    R.setRenderTarget(null);R.render(fin.s,cam);const px=new Uint8Array(w*h*4);g.readPixels(0,0,w,h,g.RGBA,g.UNSIGNED_BYTE,px);q.material=was;return {W:k.width,H:k.height,col,w,h,dep:pack(px)}},[shot,FAR]);await c.close();
  const C=Buffer.from(r.col,'base64'),D=Buffer.from(r.dep,'base64'),N=r.W*r.H,z=new Float32Array(N);for(let y=0;y<r.H;y++)for(let x=0;x<r.W;x++){const j=((r.h-1-Math.min(r.h-1,(y+.5)*r.h/r.H|0))*r.w+Math.min(r.w-1,(x+.5)*r.w/r.W|0))*4;z[y*r.W+x]=(D[j]/255+D[j+1]/65025+D[j+2]/16581375)*FAR}
  return {W:r.W,H:r.H,z,rgb:[0,1,2].map(j=>Float32Array.from({length:N},(_,i)=>C[i*4+j]))}}

// where the colour changes sharply, one point wide
function edges({W,H,rgb},lo,hi){const n=W*H,s=1.3,r=4,w=Array.from({length:2*r+1},(_,i)=>Math.exp(-((i-r)**2)/2/s/s)),sum=w.reduce((a,x)=>a+x),cl=(x,m)=>Math.min(m-1,Math.max(0,x));
  const soft=rgb.map(a=>{const o=new Float32Array(n),q=new Float32Array(n);for(let y=0;y<H;y++)for(let x=0;x<W;x++){let v=0;for(let i=-r;i<=r;i++)v+=w[i+r]*a[y*W+cl(x+i,W)];o[y*W+x]=v/sum}for(let y=0;y<H;y++)for(let x=0;x<W;x++){let v=0;for(let i=-r;i<=r;i++)v+=w[i+r]*o[cl(y+i,H)*W+x];q[y*W+x]=v/sum}return q});
  const G=new Float32Array(n),A=new Uint8Array(n);for(let y=1;y<H-1;y++)for(let x=1;x<W-1;x++){const i=y*W+x;let bx=0,by=0;for(const a of soft){const gx=a[i+1]-a[i-1],gy=a[i+W]-a[i-W],g=Math.hypot(gx,gy);if(g>G[i]){G[i]=g;bx=gx;by=gy}}A[i]=Math.round((Math.atan2(by,bx)+Math.PI)/(Math.PI/4))%4}
  const o=new Uint8Array(n),todo=[],off=[1,W+1,W,W-1],E=new Uint8Array(n);for(let y=2;y<H-2;y++)for(let x=2;x<W-2;x++){const i=y*W+x,d=off[A[i]];if(G[i]>lo&&G[i]>=G[i+d]&&G[i]>G[i-d]){o[i]=1;if(G[i]>hi)todo.push(i)}}
  while(todo.length){const i=todo.pop();if(E[i])continue;E[i]=1;for(const d of [1,-1,W,-W,W+1,W-1,1-W,-1-W])if(o[i+d]&&!E[i+d])todo.push(i+d)}return E}

// follow the points from one end to the other, as a pen would
function strokes(E,W,n){const S=[[1,0],[0,1],[-1,0],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]],L=E.slice(),out=[],walk=i=>{const p=[i];let c=i,px=0,py=0;L[i]=0;for(;;){let to=-1,best=-9,bx=0,by=0;for(const [x,y] of S){const j=c+x+y*W,s=x*px+y*py;if(L[j]&&s>best){best=s;to=j;bx=x;by=y}}if(to<0)return p;px=px*.7+bx*.3;py=py*.7+by*.3;L[to]=0;p.push(to);c=to}};
  for(const ends of [true,false])for(let i=W+1;i<n-W-1;i++)if(L[i]&&(!ends||S.reduce((s,[x,y])=>s+L[i+x+y*W],0)===1)){const a=walk(i),z=ends?[]:walk(i);out.push(z.length>1?[...z.reverse(),...a]:a)}return out}

// leave out every point that a straight line would hit anyway
function plain(p,e){const keep=new Set([0,p.length-1]),todo=[[0,p.length-1]];while(todo.length){const [a,b]=todo.pop(),[x,y]=p[a],[X,Y]=p[b],l=Math.hypot(X-x,Y-y);let m=e,k=-1;for(let i=a+1;i<b;i++){const d=l<1e-6?Math.hypot(p[i][0]-x,p[i][1]-y):Math.abs((X-x)*(y-p[i][1])-(x-p[i][0])*(Y-y))/l;if(d>m){m=d;k=i}}if(k>0){keep.add(k);todo.push([a,k],[k,b])}}return p.filter((_,i)=>keep.has(i))}
const path=L=>{let d='';for(const p of L){let x=0,y=0,n=0;for(const v of p){const X=Math.round(v[0]),Y=Math.round(v[1]);if(!n++)d+='M'+X+' '+Y;else if(X!==x||Y!==y)d+=(n===2?'l':X<x?'':' ')+(X-x)+(Y<y?'':' ')+(Y-y);x=X;y=Y}}return d};
const calm=p=>p.map((v,i)=>{const a=p[Math.max(0,i-1)],c=p[Math.min(p.length-1,i+1)];return [(a[0]+2*v[0]+c[0])/4,(a[1]+2*v[1]+c[1])/4]});

function draw(P,most){const {W,H,z}=P,all=strokes(edges(P,3.2,8),W,W*H).map(p=>{const near=p.map(i=>Math.min(z[i],z[i+W+1],z[i-W-1])).sort((a,b)=>a-b)[p.length>>1],k=near>1500?0:near>520?1:2;return {k,n:p.length,p:plain(calm(p.map(i=>[i%W,i/W|0])),k===2?.6:.8)}});
  // short strokes go first until the drawing is light enough to come at once
  for(let short=11;;short+=2){const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" fill="none" stroke="#20243a" stroke-linejoin="round" stroke-linecap="round">${[[1.1,.72,2.2],[1,.55,2.2],[1.15,.95,1]].map(([w,o,far],k)=>`<path stroke-width="${w}" opacity="${o}" d="${path(all.filter(s=>s.k===k&&s.n>=short*far).map(s=>s.p))}"/>`).join('')}</svg>`,size=gzipSync(svg,{level:9}).length;if(size<=most)return {svg,size,short}}}

// the line between the snow and the sky. Where a cloud hides it, it runs straight on
function crest({W,H,z}){const top=[];for(let x=0;x<W;x++)for(let y=1;y<H;y++){const d=z[y*W+x];if(d>1500&&d<5990){if(z[(y-1)*W+x]>=5990)top.push([x,y]);break}}top[0][0]=0;top.at(-1)[0]=W;return {w:W,h:H,d:path([plain(calm(top),.7)])}}

const jobs=[];for(const tall of [false,true])for(const [n,i] of [['arrive',0],['rest',0],...STOPS.slice(1).map((s,k)=>[s.id,k+1])])if(!some.length||some.includes(n))jobs.push([n,i,tall]);
const K=await readFile('tools/crest.json','utf8').then(JSON.parse,()=>({}));
// two at a time: each holds a whole valley in memory
await Promise.all([0,1].map(async()=>{for(let j;j=jobs.shift();){const [n,i,tall]=j,P=await look(i,tall,n==='arrive'),{svg,size,short}=draw(P,tall?9e3:15e3);await writeFile('public/line/'+n+(tall?'-tall':'')+'.svg',svg);if(n==='arrive')K[tall?'tall':'wide']=crest(P);console.log(n,tall?'tall':'wide',P.W+'x'+P.H,size+' bytes on the way, strokes from '+short)}}));
await writeFile('tools/crest.json',JSON.stringify({wide:K.wide,tall:K.tall})+'\n');await b.close();
