// Draws the valley by night, which stands there until the living valley is ready: dark shapes of the mountains, hills and temples and the lights in the windows, traced from the valley itself, so that everything lies where the morning shows it. The arrival travels inside the page (tools/night.json), the other places are files (public/night).
// Build, serve dist, then: node tools/night.mjs http://127.0.0.1:4472/   and build again. Only some of them: node tools/night.mjs http://127.0.0.1:4472/ arrive boudha
import {chromium} from 'playwright-core';import {writeFile,readFile,mkdir} from 'node:fs/promises';import {gzipSync} from 'node:zlib';import {STOPS,stopAt} from '../src/world/path.js';import {frame} from '../src/frame.js';
const url=process.argv[2],some=process.argv.slice(3),FAR=6000;await mkdir('public/night',{recursive:true});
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

// leave out every point that a straight line would hit anyway
function plain(p,e){const keep=new Set([0,p.length-1]),todo=[[0,p.length-1]];while(todo.length){const [a,b]=todo.pop(),[x,y]=p[a],[X,Y]=p[b],l=Math.hypot(X-x,Y-y);let m=e,k=-1;for(let i=a+1;i<b;i++){const d=l<1e-6?Math.hypot(p[i][0]-x,p[i][1]-y):Math.abs((X-x)*(y-p[i][1])-(x-p[i][0])*(Y-y))/l;if(d>m){m=d;k=i}}if(k>0){keep.add(k);todo.push([a,k],[k,b])}}return p.filter((_,i)=>keep.has(i))}
const line=p=>{let d='',x=0,y=0,n=0;for(const v of p){const X=Math.round(v[0]),Y=Math.round(v[1]);if(!n++)d+='M'+X+' '+Y;else if(X!==x||Y!==y)d+=(n===2?'l':X<x?'':' ')+(X-x)+(Y<y?'':' ')+(Y-y);x=X;y=Y}return d};
// the pieces of a mask that hang together, with the outline of each
function pieces(on,W,H,least,want=()=>true){const seen=new Uint8Array(W*H),out=[];for(let i=0;i<W*H;i++)if(on[i]&&!seen[i]){const q=[i];seen[i]=1;for(let k=0;k<q.length;k++){const v=q[k],x=v%W;for(const j of [x<W-1?v+1:-1,x?v-1:-1,v+W,v-W])if(j>=0&&j<W*H&&on[j]&&!seen[j]){seen[j]=1;q.push(j)}}if(q.length>=least&&want(q))out.push(q)}return out}
// round the edge of one piece, keeping it on the right hand
function round(q,W){const on=new Set(q),is=(x,y)=>x>=0&&x<W&&on.has(y*W+x),x0=q[0]%W,y0=q[0]/W|0,p=[];let x=x0,y=y0,d=0;const D=[[1,0],[0,1],[-1,0],[0,-1]],cell=(x,y,d)=>[[x,y],[x-1,y],[x-1,y-1],[x,y-1]][d],left=(x,y,d)=>[[x,y-1],[x,y],[x-1,y],[x-1,y-1]][d];
  do{p.push([x,y]);x+=D[d][0];y+=D[d][1];if(is(...left(x,y,d)))d=(d+3)%4;else if(!is(...cell(x,y,d)))d=(d+1)%4}while((x!==x0||y!==y0||d!==0)&&p.length<4e4);return p}
const outline=(q,W,e)=>{const p=round(q,W),h=p.length>>1;return line([...plain(p.slice(0,h+1),e),...plain(p.slice(h),e).slice(1)])+'Z'};
// everything nearer than t that stands on the ground, as one dark shape. Birds and kites hang in the air and do not count
function near({W,H,z},t,e){const on=new Uint8Array(W*H);for(let i=0;i<W*H;i++)on[i]=z[i]<t?1:0;return pieces(on,W,H,W*3,q=>q.at(-1)>=W*(H-1)||q.some(v=>v>=W*(H-1))).map(q=>outline(q,W,e)).join('')}
const lum=([r,g,l],i)=>r[i]*.3+g[i]*.59+l[i]*.11;
// the sides of the snow mountains that lie in the shade
function shade(P,least,e){const {W,H,z,rgb}=P,on=new Uint8Array(W*H);for(let y=2;y<H-2;y++)for(let x=2;x<W-2;x++){const i=y*W+x;if(z[i]<1500||z[i]>5990)continue;let v=0,n=0;for(let b=-2;b<=2;b++)for(let a=-2;a<=2;a++){const j=i+b*W+a;v+=lum(rgb,j);n++}on[i]=v/n<P.dim?1:0}return pieces(on,W,H,least).map(q=>outline(q,W,e)).join('')}
// the island of the arrival rises out of the mist: only what is not mist counts. On it the stupa, white even by night
const mid=(q,W)=>q.some(v=>Math.abs(v%W-W/2)<W*.08),grow=(on,W,H,r,v)=>{const o=on.slice();for(let y=r;y<H-r;y++)for(let x=r;x<W-r;x++)if(on[y*W+x]===v)for(let b=-r;b<=r;b++)for(let a=-r;a<=r;a++)o[(y+b)*W+x+a]=v;return o};
function island(P,t,e){const {W,H,z,rgb:[r,g,l]}=P,on=new Uint8Array(W*H);for(let i=0;i<W*H;i++)on[i]=z[i]<t&&z[i]>150&&!(r[i]>118&&l[i]>118&&Math.abs(r[i]-l[i])<48)?1:0;const q=pieces(grow(grow(on,W,H,3,1),W,H,3,0),W,H,W,q=>mid(q,W)).sort((a,b)=>b.length-a.length)[0];return {q,d:outline(q,W,e)}}
function stupa(P,q,e){const {W,H,rgb:[r,g,l]}=P,in_=new Set(q);let y0=H,y1=0,x0=W,x1=0;for(const i of q){const x=i%W,y=i/W|0;if(y<y0)y0=y;if(y>y1)y1=y;if(x<x0)x0=x;if(x>x1)x1=x}const on=new Uint8Array(W*H),c=q.filter(i=>(i/W|0)===y0)[0]%W,w=(x1-x0)*.15;for(let y=y0;y<y0+(y1-y0)*.68;y++)for(let x=Math.round(c-w);x<c+w;x++){const i=y*W+x;if(!in_.has(i))continue;const m=.3*r[i]+.59*g[i]+.11*l[i];on[i]=m>140||r[i]>g[i]+14&&r[i]>l[i]+30?1:0}const all=pieces(grow(grow(on,W,H,1,1),W,H,1,0),W,H,40).sort((a,b)=>b.length-a.length);return {d:all.map(q=>outline(q,W,e)).join(''),big:all[0]}}
// butter lamps in a row at the foot of the stupa
function lamps(q,W,n){const lo=new Map;for(const i of q){const x=i%W,y=i/W|0;if(!(lo.get(x)>=y))lo.set(x,y)}const X=[...lo.keys()].sort((a,b)=>a-b);return Array.from({length:n},(_,k)=>{const x=X[Math.round((k+.5)/n*(X.length-1))];return [x,lo.get(x)+2,9]})}
// lit windows and lamps: the middle of every warm bright spot in the town
function lights({W,H,z,rgb:[r,g,l]},most){const on=new Uint8Array(W*H);for(let i=0;i<W*H;i++)on[i]=z[i]<420&&r[i]>222&&g[i]>165&&l[i]<150&&r[i]-l[i]>85?1:0;return pieces(on,W,H,4).map(q=>[q.reduce((s,v)=>s+v%W,0)/q.length,q.reduce((s,v)=>s+(v/W|0),0)/q.length,q.length]).sort((a,b)=>b[2]-a[2]).slice(0,most)}
const dots=L=>L.sort((a,b)=>a[0]-b[0]).map(v=>'M'+Math.round(v[0])+' '+Math.round(v[1])+'h0').join('');

const jobs=[];for(const tall of [false,true])for(const [n,i] of [['arrive',0],['rest',0],...STOPS.slice(1).map((s,k)=>[s.id,k+1])])if(!some.length||some.includes(n))jobs.push([n,i,tall]);
const K=await readFile('tools/night.json','utf8').then(JSON.parse,()=>({}));
for(const [n,i,tall] of jobs){const P=await look(i,tall,n==='arrive'),{W,H}=P,home=!i,e=tall?.9:1.1;{const L=[];for(let k=0;k<W*H;k+=7)if(P.z[k]>1500&&P.z[k]<5990)L.push(lum(P.rgb,k));L.sort((a,b)=>a-b);P.dim=L[L.length*.42|0]}
  let D,L;if(home){const I=island(P,tall?520:420,e),T=stupa(P,I.q,.8);D=[near(P,5990,.9),shade(P,tall?160:520,2.4),near(P,1500,1.6),near(P,800,1.8),I.d,...(n==='arrive'?[]:[T.d])];L=[...lights(P,20),...(T.big&&n!=='arrive'?lamps(T.big,W,tall?7:8):[])]}else{D=[near(P,5990,1.1),shade(P,tall?220:500,2.2),near(P,1500,2),near(P,420,e*1.3),near(P,120,e),near(P,60,e)];L=lights(P,70)}
  const big=L.filter(v=>v[2]>60),small=L.filter(v=>v[2]<=60);
  const v={w:W,h:H,d:D,s:dots(small),b:dots(big)};if(n==='arrive')K[tall?'tall':'wide']=v;else await writeFile('public/night/'+n+(tall?'-tall':'')+'.svg',(await import('./nightsvg.mjs')).svg(v,n,home));console.log(n,tall?'tall':'wide',W+'x'+H,'zipped',gzipSync(JSON.stringify(v)).length,'lights',small.length,big.length)}
await writeFile('tools/night.json',JSON.stringify({wide:K.wide,tall:K.tall})+'\n');await b.close();
