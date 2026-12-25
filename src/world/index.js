import * as THREE from 'three'; import {COMMON} from './glsl.js'; import {noiseTex,eyesTex,domeTex,cloudTex,rnd,seed} from './textures.js'; import * as B from './build.js'; import * as S from './places.js'; import {PLACES,STOPS,pathAt,nearest,dayAt,follow,HAND,FINGER,hand,settle,raise} from './path.js'; import {plan,RIVERS,ROADS,BRIDGES,POND} from './city.js'; import {DOM,HILL,VN,HW,HH,HX,HZ,HZ0,unpack,valley,himalaya,facing} from './land.js'; import V_ from './valley.bin?url'; import H_ from './himal.bin?url'; import {mistMap} from './mist.js'; import * as QU from './quality.js'; import {lean,coarser,outside,leaves,above} from './lean.js'; import {FXAAShader} from 'three/addons/shaders/FXAAShader.js';
THREE.ColorManagement.enabled=false;
// Draws the valley into a canvas and follows the page scroll. Rejects when the device cannot draw it.
export async function createWorld({canvas,intro=true,onPlace=()=>{},onLit=()=>{},onLost=()=>{},onFirst=()=>{},built=async()=>{},go=null,pause=()=>{}}){
const Q=new URLSearchParams(location.search),INTRO=intro&&!Q.has('nointro');
let FIX=Q.has('p')?+Q.get('p'):null;
const coarse=matchMedia('(pointer:coarse)').matches||innerWidth<800, calm=matchMedia('(prefers-reduced-motion:reduce)').matches;

// waits, without asking in a way that would hold up the page, until every shader sent off is ready
const mixed=async()=>{const g=R.getContext(),x=g.getExtension('KHR_parallel_shader_compile');if(!x)return drawn();for(const p of R.info.programs)while(!g.getProgramParameter(p.program,x.COMPLETION_STATUS_KHR))await new Promise(r=>setTimeout(r,12))};
// waits until the card has finished everything it was given
const drawn=async()=>{const g=R.getContext(),f=g.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE,0);g.flush();if(f){while(!g.isContextLost()&&g.getSyncParameter(f,g.SYNC_STATUS)!==g.SIGNALED)await new Promise(r=>setTimeout(r,25));g.deleteSync(f)}};
let R;const open=()=>{R=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',stencil:false});canvas.addEventListener('webglcontextlost',()=>{held=true;R.setAnimationLoop(null);onLost()},{once:true});R.outputColorSpace=THREE.LinearSRGBColorSpace;R.autoClear=false};
// the valley is built in short pieces, so a slow phone can still answer a touch in between
let rest=performance.now(),sent=0;const send=()=>{while(sent<scene.children.length)R.compile(scene.children[sent++],cam,scene)},breathe=async()=>{send();if(performance.now()-rest<8)return;await new Promise(r=>{const c=new MessageChannel();c.port1.onmessage=r;c.port2.postMessage(0)});await pause();rest=performance.now()};
let held=false;const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(38,1,1.5,7000);
const LEVEL=9;
const lerp=(a,b,t)=>a+(b-a)*t,clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ss=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
const U={uTime:{value:0},uDay:{value:.1},uLight:{value:new THREE.Vector3(.82,.46,.36).normalize()},uNoise:{value:noiseTex()},uWind:{value:null},uGust:{value:new THREE.Vector3()},uSunDir:{value:new THREE.Vector3(1,0,0)},uClear:{value:new THREE.Vector4(0,0,1,0)},uWC:{value:new THREE.Vector2()},uSh:{value:null},uFog:{value:null},uSM:{value:new THREE.Matrix4()},uSS:{value:new THREE.Vector2(1,1)},uG:{value:null},uO:{value:new THREE.Vector2()}};
const mat=(vs,fs,o={})=>new THREE.ShaderMaterial({uniforms:{...U,...(o.uniforms||{})},vertexShader:COMMON+vs,fragmentShader:'#define PAINT\n'+COMMON+fs,side:o.side??THREE.FrontSide,defines:o.defines||{},depthWrite:o.depthWrite??true,depthTest:o.depthTest??true,transparent:o.transparent??false,alphaToCoverage:o.a2c??false,blending:o.blending??THREE.NormalBlending});
const add=(g,m,x=0,y=0,z=0)=>{if(g.attributes.aCol&&!g.index)g=lean(g,{uv:!!m.defines.MAP});const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.frustumCulled=false;scene.add(o);return o};

// the card is opened first, so it can mix the paints of what is finished while the rest is still being built
open();R.debug.checkShaderErrors=location.search.includes("check");
// ───────── land
const grab=async(u,w)=>unpack(new Uint8Array(await fetch(u).then(r=>{if(!r.ok)throw Error('land '+r.status);return r.arrayBuffer()})),w);
const [vRaw,hRaw]=await Promise.all([grab(V_,512),grab(H_,HW)]);
await breathe();
const H=valley(vRaw,S.GROUND,S.STREET);
const hAt=(x,z)=>{const u=clamp(x/DOM+.5)*(VN-1.001),v=clamp(z/DOM+.5)*(VN-1.001),i=u|0,j=v|0,f=u-i,g=v-j;return (H[j*VN+i]*(1-f)+H[j*VN+i+1]*f)*(1-g)+(H[(j+1)*VN+i]*(1-f)+H[(j+1)*VN+i+1]*f)*g};
await breathe();
const city=plan({hAt,ground:S.GROUND,street:S.STREET});
// what lies on the valley floor, painted from above: town red, water green, roads blue
await breathe();
{const Z=coarse?1024:2048,c=document.createElement('canvas');c.width=c.height=Z;const g=c.getContext('2d',{willReadFrequently:true}),k=Z/DOM;g.fillStyle='#000';g.fillRect(0,0,Z,Z);g.globalCompositeOperation='lighten';g.setTransform(k,0,0,k,Z/2,Z/2);g.fillStyle='#f00';
 for(const h of city.houses){g.save();g.translate(h.x,h.z);g.rotate(-h.ry);g.fillRect(-h.w/2-2.6,-h.d/2-2.6,h.w+5.2,h.d+5.2);g.restore()}for(const p of PLACES)if(S.GROUND[p.id]){g.beginPath();g.arc(...p.at,S.GROUND[p.id].r+5,0,7);g.fill();for(let z=0;z<S.STREET+8;z+=4){g.beginPath();g.arc(p.at[0]-z*.06,p.at[1]+z,17,0,7);g.fill()}}
 g.lineJoin=g.lineCap='round';for(const [l,col,e] of [[ROADS,'#00f',0],[RIVERS,'#0f0',1]])for(const r of l){g.strokeStyle=col;g.lineWidth=r.w+e;g.beginPath();r.p.forEach((q,i)=>i?g.lineTo(...q):g.moveTo(...q));g.stroke()}
 const x=new THREE.CanvasTexture(c);x.flipY=false;x.anisotropy=8;U.uG.value=x}
const normals=(...a)=>{const t=new THREE.DataTexture(facing(...a),a[1],a[2]);t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t};
// a sheet of land is built row by row from the far side. The camera always looks north, so its triangles are turned round: what hides is painted before what is hidden
const nearFirst=g=>{const a=g.index.array,n=a.length;for(let i=0,j=n-3;i<j;i+=3,j-=3)for(let k=0;k<3;k++){const t=a[i+k];a[i+k]=a[j+k];a[j+k]=t}return g};
const far=[];const near=(o,x,z,reach,from=0)=>{o.frustumCulled=true;far.push({o,x,z,reach,from});return o};
const TREES=coarse?150:190,HOUSES=coarse?190:330;   // beyond this a lighter shape stands in
// the same trees or houses with a lighter shape, seen from further off
// The camera always looks north, so what stands further south is in front. Painting that first saves painting what it hides.
const southFirst=(o,z)=>{if(z!==undefined)o.renderOrder=3-z/400;const n=o.count,A=o.instanceMatrix.array,C=o.instanceColor?.array,a=A.slice(),c=C?.slice();[...Array(n).keys()].sort((i,j)=>a[j*16+14]-a[i*16+14]).forEach((i,k)=>{A.set(a.subarray(i*16,i*16+16),k*16);if(C)C.set(c.subarray(i*3,i*3+3),k*3)});return o};
// some of a group of things as a group of their own, so that it can be left out or drawn lighter by itself
const part=(all,ok)=>{const M=new THREE.Matrix4(),c=new THREE.Color(),own=[];for(let i=0;i<all.count;i++){all.getMatrixAt(i,M);if(ok(M.elements[12],M.elements[14]))own.push(i)}const o=new THREE.InstancedMesh(all.geometry,all.material,own.length);own.forEach((i,k)=>{all.getMatrixAt(i,M);o.setMatrixAt(k,M);all.getColorAt(i,c);o.setColorAt(k,c)});scene.add(o);return southFirst(o)};
const lighter=[],swap=(o,g,x,z,reach,at)=>{near(o,x,z,at);lighter.push(()=>{const l=o.isInstancedMesh?new THREE.InstancedMesh(g(),o.material,o.count):new THREE.Mesh(g(),o.material);l.position.copy(o.position);if(o.isInstancedMesh){l.instanceMatrix=o.instanceMatrix;l.instanceColor=o.instanceColor}l.renderOrder=o.renderOrder;scene.add(l);near(l,x,z,reach,at)})};
   // drawn only when in view and within reach
await breathe();
{const s=coarse?130:220,c=DOM/s,PR=118,landMat=mat(`varying vec3 vW;void main(){vW=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,`varying vec3 vW;uniform sampler2D uN,uG;
void main(){vec2 uv=vW.xz/1600.+.5;vec4 t=texture2D(uN,uv);vec3 n=normalize(t.xyz*2.-1.);float g=texture2D(uNoise,vW.xz*.021).r;float g2=texture2D(uNoise,vW.xz*.11).r;
 float h=vW.y*.6+(g-.5)*12.;float hero=1.-smoothstep(60.,110.,length(vW.xz));
 vec3 low=mix(vec3(.76,.68,.42),vec3(.56,.64,.38),smoothstep(.4,.6,g));
 vec3 pale=vec3(.60,.76,.62),mid=vec3(.22,.52,.46),deep=vec3(.14,.32,.50);
 vec3 c=mix(low,pale,smoothstep(3.,13.,h));c=mix(c,mid,smoothstep(12.,27.,h));c=mix(c,deep,smoothstep(32.,62.,h));
 c=mix(c,mix(vec3(.34,.52,.36),vec3(.50,.62,.38),smoothstep(.45,.6,g2)),hero*.75);
 c=mix(c,vec3(.86,.78,.63),(1.-smoothstep(26.2,26.9,length(vW.xz)+(g2-.5)*3.))*step(27.5,vW.y));
 float crest=smoothstep(.56,.74,t.a+(g2-.5)*.1);c=mix(c,vec3(.80,.85,.62),crest*.55);
 vec3 G=texture2D(uG,uv).rgb;float low2=(1.-smoothstep(8.,15.,vW.y+(g-.5)*5.))*(1.-hero);
 vec2 fq=mat2(.92,-.39,.39,.92)*(vW.xz+(texture2D(uNoise,vW.xz*.0031).rg-.5)*70.)/vec2(15.,8.);fq.x+=floor(fq.y)*.37;vec2 ff=fract(fq);float fh=fract(sin(dot(floor(fq),vec2(12.98,78.23)))*43758.5);
 vec3 fc=fh<.30?vec3(.47,.62,.33):fh<.55?vec3(.60,.70,.36):fh<.74?vec3(.84,.72,.34):fh<.9?vec3(.36,.54,.34):vec3(.70,.54,.38);float fe=min(min(ff.x,1.-ff.x)*15.,min(ff.y,1.-ff.y)*8.);
 c=mix(c,mix(fc*.70,fc,smoothstep(.3,1.,fe))*(.93+.14*g2),low2);
 c=mix(c,mix(vec3(.82,.66,.52),vec3(.68,.57,.47),smoothstep(.42,.6,g2)),smoothstep(.30,.62,G.r+(g2-.5)*.35));c=mix(c,vec3(.88,.79,.67),smoothstep(.35,.6,G.b));
 c=pigment(c,n,g2,sunAt(vW,n));
 vec2 fall=normalize(n.xz+1e-4);float st=texture2D(uNoise,vec2(dot(vW.xz,vec2(-fall.y,fall.x))*.055,vW.y*.011)).a;st=mix(st,.4,hero*.8);
 float steep=smoothstep(.05,.22,1.-n.y);c=mix(c,INK,smoothstep(.62,.72,st)*steep*.26);
 c=mix(c,c*vec3(.62,.70,.86),smoothstep(.45,.26,t.a)*.6);
 if(G.g>.02){float s=texture2D(uNoise,vW.xz*vec2(.03,.075)+vec2(uTime*.008,uTime*.003)).r;vec3 wc=mix(mix(vec3(.20,.36,.50),vec3(.27,.52,.58),uDay),hazeCol(vW-cameraPosition),.22+.5*smoothstep(.50,.60,s));c=mix(c,c*vec3(.50,.50,.52),smoothstep(.08,.4,G.g));c=mix(c,wc,smoothstep(.44,.60,G.g));}
 gl_FragColor=vec4(atmos(mist(c,vW),vW),1.);}`,{uniforms:{uN:{value:normals(H,VN,VN,DOM/VN,DOM/VN)}}});
const inset=(x,z)=>Math.max(...PLACES.map(p=>PR-Math.max(Math.abs(x-p.at[0]),Math.abs(z-p.at[1]))));
const flatAt=(x,z)=>{const u=(x+DOM/2)/c,v=(z+DOM/2)/c,i=Math.floor(u),j=Math.floor(v),f=u-i,g=v-j,q=(a,b)=>hAt(a*c-DOM/2,b*c-DOM/2);return (q(i,j)*(1-f)+q(i+1,j)*f)*(1-g)+(q(i,j+1)*(1-f)+q(i+1,j+1)*f)*g};
await breathe();
const g=new THREE.PlaneGeometry(DOM,DOM,s,s).rotateX(-Math.PI/2),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i);p.setY(i,hAt(x,z)-6*ss(c*1.5,c*1.5+14,inset(x,z)))}g.deleteAttribute('normal');add(nearFirst(g),landMat);
for(const P of PLACES){await breathe();const n=coarse?74:130,k=2*PR/n,g=new THREE.PlaneGeometry(2*PR,2*PR,n,n).rotateX(-Math.PI/2).translate(P.at[0],0,P.at[1]),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),e=PR-Math.max(Math.abs(x-P.at[0]),Math.abs(z-P.at[1]));p.setY(i,lerp(flatAt(x,z)-.15,hAt(x,z),ss(0,c,e)))}g.deleteAttribute('normal');g.computeBoundingSphere();near(add(nearFirst(g),landMat),...P.at,620).renderOrder=10}}
// Himalaya
await breathe();
const M=himalaya(hRaw);
const mAt=(u,v)=>{const a=clamp(u)*(HW-1.001),b=clamp(v)*(HH-1.001),i=a|0,j=b|0,f=a-i,g=b-j;return (M[j*HW+i]*(1-f)+M[j*HW+i+1]*f)*(1-g)+(M[(j+1)*HW+i]*(1-f)+M[(j+1)*HW+i+1]*f)*g};
let himal;const mX=u=>(u-.42)*HX,mZ=v=>HZ0+v*HZ;
await breathe();
{const a=coarse?256:560,b=coarse?60:130,g=new THREE.PlaneGeometry(1,1,a,b),p=g.attributes.position,uv=g.attributes.uv;for(let i=0;i<p.count;i++){const u=uv.getX(i),v=1-uv.getY(i);uv.setY(i,v);p.setXYZ(i,mX(u),mAt(u,v),mZ(v))}g.deleteAttribute('normal');
himal=add(nearFirst(g),mat(`varying vec3 vP;varying vec2 vU;void main(){vP=position;vU=uv;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,`varying vec3 vP;varying vec2 vU;uniform sampler2D uN;
void main(){vec3 vW=mix(cameraPosition*vec3(1.,0.,1.),vP,.48);vec4 t=texture2D(uN,vU);vec3 n=normalize(t.xyz*2.-1.);float g=texture2D(uNoise,vP.xz*.0029).r,g2=texture2D(uNoise,vec2(vP.x*.0062,vW.y*.03)).r;
 float l=dot(n,normalize(vec3(.80,.30,.52)))*.5+.5+(g2-.5)*.16;float lit=smoothstep(.56,.63,l);
 float snow=smoothstep(78.,118.,vW.y+(g-.5)*70.+(n.y-.6)*50.);
 vec3 rock=mix(vec3(.16,.31,.46),vec3(.36,.56,.60),lit);
 vec3 ss_=mix(vec3(.40,.50,.69),vec3(.49,.64,.78),uDay);
 vec3 sl=mix(vec3(.78,.76,.82),vec3(1.,.95,.83),uDay);sl=mix(sl,mix(vec3(1.,.60,.38),vec3(1.,.76,.48),smoothstep(0.,.4,uDay)),smoothstep(mix(190.,120.,smoothstep(0.,.4,uDay)),mix(275.,250.,uDay),vW.y)*(1.-smoothstep(.6,1.,uDay)*.72));
 vec3 c=mix(rock,mix(ss_,sl,lit),snow);
 float st=texture2D(uNoise,vec2(vP.x*.0019+g*.05,vW.y*.016+vP.x*.001)).g;c=mix(c,mix(vec3(.15,.27,.46),c,.35),smoothstep(.62,.80,st)*(1.-lit)*.2);
 c=mix(c,vec3(.16,.26,.45),smoothstep(.44,.30,t.a)*.5);c=mix(c,vec3(1.,.97,.88),smoothstep(.62,.8,t.a)*snow*.6);
 vec3 a=atmos(c,vW);gl_FragColor=vec4(mix(a,c,smoothstep(40.,210.,vW.y)*.42),1.);}`,{uniforms:{uN:{value:normals(M,HW,HH,HX/HW,HZ/HH)}}}))}

// ───────── sky
await breathe();
add(new THREE.SphereGeometry(6000,48,32),mat(`varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);gl_Position=p;}`,`varying vec3 vD;uniform vec3 uSunDir;
void main(){vec3 d=normalize(vD);float g=texture2D(uNoise,vec2(atan(d.z,d.x)*.35,d.y*1.1)).r-.5;float y=d.y+g*.045;
 vec3 top=mix(vec3(.07,.135,.33),vec3(.15,.39,.60),uDay),mid=mix(vec3(.20,.40,.58),vec3(.47,.70,.72),uDay);
 vec3 c=mix(hazeCol(d),mid,smoothstep(.02,.24,y));c=mix(c,top,smoothstep(.20,.62,y));
 float a=acos(clamp(dot(d,uSunDir),-1.,1.));float w=g*.004;
 c=mix(c,vec3(1.,.88,.60),exp(-a*7.)*.75*smoothstep(.05,.4,uDay));
 c=mix(c,vec3(.95,.70,.30),smoothstep(.052,.050,a+w)*smoothstep(.0455,.0475,a+w));
 c=mix(c,mix(vec3(.86,.30,.17),vec3(.95,.52,.22),smoothstep(-.03,.03,d.y-uSunDir.y)),smoothstep(.0425,.0410,a+w));
 vec2 sp=vec2(atan(d.z,d.x)*60.,d.y*70.);vec2 id=floor(sp);float r=fract(sin(dot(id,vec2(12.98,78.23)))*43758.5);
 float s=smoothstep(.13,.05,length(fract(sp)-.5))*step(.955,r)*smoothstep(.16,.4,d.y)*(1.-smoothstep(.1,.45,uDay));c+=s*vec3(.95,.85,.6)*(.6+.4*sin(uTime*1.3+r*90.));
 gl_FragColor=vec4(c,1.);}`,{side:THREE.BackSide,depthWrite:false})).renderOrder=30;

// ───────── sea of fog: a soft rolling sheet, thin where it meets the land, with loose wisps above it
await breathe();
const uHt={value:(()=>{const h=new Uint16Array(VN*VN);for(let i=0;i<h.length;i++)h[i]=THREE.DataUtils.toHalfFloat(H[i]);const t=new THREE.DataTexture(h,VN,VN,THREE.RedFormat,THREE.HalfFloatType);t.minFilter=t.magFilter=THREE.LinearFilter;t.needsUpdate=true;return t})()};
const clouds=[];{const sheet=s=>{const g=new THREE.PlaneGeometry(2,2,s,s).rotateX(-Math.PI/2),p=g.attributes.position;for(let i=0;i<p.count;i++){const w=q=>250*q+1850*q*q*q;p.setX(i,w(p.getX(i)));p.setZ(i,w(p.getZ(i)))}g.deleteAttribute('normal');return g};
const F=`varying vec3 vW,vN,vS;uniform sampler2D uHt;float above(vec3 w){vec2 hu=w.xz/1600.+.5;float o=step(0.,hu.x)*step(hu.x,1.)*step(0.,hu.y)*step(hu.y,1.);return mix(30.,w.y-texture2D(uHt,clamp(hu,0.,1.)).r,o);}`;
const V=lift=>`varying vec3 vW,vN,vS;uniform vec2 uO;void main(){vec3 p=position;float far=length(p.xz);p.xz+=uO;float h=fogTop(p.xz);vec2 e=vec2(7.,0.);vN=normalize(vec3(h-fogTop(p.xz+e),7.,h-fogTop(p.xz+e.yx)));vec4 w=windAt(p.xz);vS=w.xyz;
 p.y=h+fogN(p.xz*.7)*16.*smoothstep(300.,900.,far)-smoothstep(1600.,2100.,far)*34.+${lift};vW=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`;
const soft=(vs,fs,dw,u={uHt},side)=>{const m=mat(vs,fs,{transparent:true,depthWrite:dw,uniforms:u,side});m.blending=THREE.CustomBlending;m.blendSrc=THREE.SrcAlphaFactor;m.blendDst=THREE.OneMinusSrcAlphaFactor;m.blendSrcAlpha=THREE.ZeroFactor;m.blendDstAlpha=THREE.OneMinusSrcAlphaFactor;return m};   // the picture's alpha remembers what is not mist, so ink stays off it
await breathe();
add(sheet(coarse?120:200),soft(V('0.'),F+`void main(){vec3 w=vS;vec2 q=vW.xz-w.xy*.14;float s1=streak(q,1.),s2=streak(q.yx+90.,2.6);
 float l=dot(normalize(vN),normalize(vec3(.74,.52,.30)))*.5+.5;float t=smoothstep(.52,.96,l)*.80+(s1-.5)*.95+(s2-.5)*.30+(vW.y-13.)*.022;
 vec3 c=fogCol(t);float a=smoothstep(-.5,7.,above(vW)+(s1-.5)*9.);a*=1.-smoothstep(.12,.66,w.b+(s1-.5)*.4);float dd=length(vW-cameraPosition);a*=mix(smoothstep(.02,.34,dot(normalize(vN),(cameraPosition-vW)/dd)),1.,smoothstep(260.,620.,dd));gl_FragColor=vec4(atmos(c,vW),a);}`,false));   // rows run north to south and the camera always looks north, so the sheet layers itself back to front
const wi=add(sheet(coarse?60:90),soft(V('3.5+fogN(p.xz*1.7+40.)*7.'),F+`void main(){vec3 w=vS;float d=length(vW-cameraPosition);vec2 q=vW.xz*1.2-w.xy*.22+300.;float lod=max(0.,.5*log2(max(dot(dFdx(q),dFdx(q)),dot(dFdy(q),dFdy(q)))+1e-9)+1.2);
 float a=.62*(1.-smoothstep(.05,.45,w.b))*smoothstep(40.,120.,d)*(1.-smoothstep(420.,800.,d))*smoothstep(.03,.2,dot(normalize(vN),(cameraPosition-vW)/d));if(a<.01)discard;a*=smoothstep(.50,.80,streakAt(q,lod));if(a<.01)discard;a*=smoothstep(0.,9.,above(vW));if(a<.01)discard;gl_FragColor=vec4(atmos(fogCol(.95),vW),a);}`,false));wi.renderOrder=6;
// drifting painted clouds: blended, so their edges stay soft and they sink into the mist
await breathe();
const CT=[0,1,2].map(cloudTex),cg=new THREE.PlaneGeometry(1,.5);
[[-420,100,-640,330],[330,120,-760,380],[760,150,-820,380],[-700,190,-900,360],[120,270,-1000,220],[1150,170,-900,400],[620,250,-980,260],[-130,30,-130,56],[-190,33,40,62]].forEach((c,i)=>{const o=add(cg,soft(`varying vec2 vU;varying vec3 vW;void main(){vU=uv;vec4 p=modelMatrix*vec4(position,1.);vW=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,`varying vec2 vU;varying vec3 vW;uniform sampler2D uMap;void main(){vec4 t=texture2D(uMap,vU);float a=t.a*smoothstep(-2.,9.,vW.y-fogTop(vW.xz));if(a<.01)discard;vec3 c=t.rgb/max(t.a,.001);c*=mix(mix(vec3(1.02,.76,.73),vec3(.74,.73,.88),smoothstep(.22,.62,vU.y)),vec3(1.04,1.,.94),uDay);gl_FragColor=vec4(mix(c,atmos(c,vW),.8),a);}`,false,{uMap:{value:CT[i%3]}},THREE.DoubleSide),c[0],c[1],c[2]);o.renderOrder=5.5;o.scale.set(c[3]*(i%2?1:-1),c[3],1);clouds.push({o,x:c[0],y:c[1],z:c[2],vx:0,ox:0,s:c[3],k:i*1.7})})}

// ───────── painted things
await breathe();
const VS=`attribute vec4 aCol;varying vec4 vC,vFc;varying vec3 vW,vN;varying vec2 vU,vId;varying float vL;
uniform float uKind;
#ifdef USE_INSTANCING
attribute vec4 aPath;
#endif
void main(){vC=aCol;vU=uv;vL=position.y;vFc=vec4(0.);vId=vec2(0.);vec4 p=vec4(position,1.);vec3 n=normal;
#if defined(USE_INSTANCING)&&!defined(HOUSE)
 if(uKind==3.){float wt=aPath.z+uTime*aPath.w,st=uTime*6.5+aPath.z*9.;vec2 hd=normalize(vec2(-sin(wt)*aPath.x,cos(wt)*aPath.y)*sign(aPath.w));
 if(p.y<.5)p.z+=sin(st)*.11*sign(p.x)*(1.-p.y*1.6);p.y+=abs(cos(st))*.04;p.xyz*=1.12;mat2 rt=mat2(hd.y,-hd.x,hd.x,hd.y);p.xz=rt*p.xz+vec2(cos(wt)*aPath.x,sin(wt)*aPath.y);n.xz=rt*n.xz;}
#endif
#ifdef HOUSE
 vec3 sc=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));bool side=abs(normal.x)>.5;vId=floor(instanceMatrix[3].xz*3.);
 vFc=vec4(side?position.z*sc.z:position.x*sc.x,position.y*sc.y,side?sc.z:sc.x,step(.99,aCol.r)*step(.99,aCol.b)*(side?.5:1.));
 if(position.y>.96&&vFc.w<.1)p.y=1.+(position.y-1.)*sc.z/sc.y;n=normal/(sc*sc);
#endif
#ifdef USE_INSTANCING
 p=instanceMatrix*p;n=mat3(instanceMatrix)*n;
 #ifndef HOUSE
 if(uKind==2.){vec4 w=windAt(instanceMatrix[3].xz);float k=position.y*position.y*instanceMatrix[1][1]*.5;vec2 bd=w.xy*.012+uGust.xz*.006;bd*=min(1.,.40/max(length(bd),.001));p.xz+=bd*k+vec2(sin(uTime*1.4+instanceMatrix[3].x),cos(uTime*1.1+instanceMatrix[3].z))*.05*k;}
 if(uKind==4.){vec3 o=instanceMatrix[3].xyz;p.xyz=mix(o,p.xyz,smoothstep(45.,85.,length(o-cameraPosition)));p.xyz+=vec3(sin(uTime*.5+o.x)*3.+uGust.x*.05,sin(uTime*.8+o.z)*1.3,cos(uTime*.42+o.z)*2.5)+vec3(sin(uTime*4.+position.y*3.)*.12*max(0.,-position.y-.6),0.,0.);}
 #endif
#endif
#ifdef USE_INSTANCING_COLOR
 if(aCol.r>.99&&aCol.b>.99)vC.rgb*=instanceColor;
#endif
 p=modelMatrix*p;n=mat3(modelMatrix)*n;vW=p.xyz;vN=n;gl_Position=projectionMatrix*viewMatrix*p;}`;
const FS=`varying vec4 vC,vFc;varying vec3 vW,vN;varying vec2 vU,vId;varying float vL;uniform float uKind;
#ifdef MAP
uniform sampler2D uMap;uniform float uTurns;
#endif
float bx(vec2 q,vec2 h,vec2 w){vec2 d=1.-smoothstep(h-w,h+w,abs(q));return d.x*d.y;}
void main(){vec3 n=normalize(vN);float g=texture2D(uNoise,vec2(vW.x+vW.z,vW.y*1.3)*.09).r;vec4 b=vC;float lamp=0.,sun=sunAt(vW,n);
#ifdef MAP
 b.rgb=texture2D(uMap,vU*vec2(uTurns,1.)).rgb;
#endif
#ifdef HOUSE
 float hs=fract(sin(dot(vId,vec2(12.98,78.23)))*43758.5);b.rgb*=.88+.22*hs;
 if(vFc.w>.25){float front=step(.75,vFc.w),nc=max(1.,floor(vFc.z/1.05));vec2 uv=vec2((vFc.x/vFc.z+.5)*nc,vFc.y/1.5),id=floor(uv),q=fract(uv)-.5,w=min(fwidth(uv)*.75,vec2(.5));float far=1.-smoothstep(.35,1.1,max(w.x,w.y)*2.),h1=fract(sin(dot(id+vId,vec2(39.35,11.14)))*24634.6);
  if(uKind==5.&&front<.5)b.rgb=mix(b.rgb,vec3(.70,.40,.29),.75*step(.35,hs));
  float brick=1.;if(uKind==5.)brick=(1.-front)*step(.35,hs);
  float co=fract(vFc.y*6.),cw=fwidth(vFc.y*6.);b.rgb*=1.-.11*brick*smoothstep(.62,.8,co)*(1.-smoothstep(.2,.7,cw));
  float on=front>.5?1.:step(.62,h1),gr=step(id.y,.5)*front;vec2 c0=gr>.5?vec2(0.,-.08):vec2(0.,-.02),hf=gr>.5?vec2(.40,.36):vec2(.29,.31);
  vec3 tim=mix(vec3(.31,.17,.13),vec3(.45,.24,.16),hs);float fr=max(bx(q-c0,hf,w),bx(q-c0-vec2(0.,hf.y),vec2(hf.x+.10,.045),w)),pa=bx(q-c0,hf-vec2(.075,.06),w);
  pa*=1.-.8*bx(vec2(q.x,0.),vec2(.022,1.),w)*(1.-gr);lamp=step(mix(.42,.93,smoothstep(.1,.6,uDay)),h1);
  vec3 gl=gr>.5?(h1<.35?vec3(.28,.42,.52):h1<.6?vec3(.50,.23,.18):vec3(.24,.17,.20)):vec3(.21,.18,.27);b.rgb=mix(b.rgb,mix(tim,gl,pa),fr*on*mix(.55,1.,far));lamp*=pa*on*far;
  b.rgb*=1.-.22*bx(vec2(0.,fract(uv.y+.5)-.5),vec2(1.,.03),w)*far;}
#endif
 if(b.a>.15&&b.a<.35){vec3 tg=normalize(vec3(-n.z,0.,n.x)+1e-4);vec2 uv=vec2(dot(vW,tg)*2.1,vW.y*3.6),w=fwidth(uv);float k=1.-smoothstep(.25,.8,max(w.x,w.y));b.rgb*=mix(.94,.80+.26*smoothstep(.0,.35,abs(fract(uv.x)-.5))-.14*smoothstep(.75,.95,fract(uv.y)),k);}
 else if(b.a>.05&&b.a<.15){float u=abs(n.x)>abs(n.z)?vW.z:vW.x,v=vW.y*3.2,r=floor(v);vec2 uv=vec2(u*1.5+mod(r,2.)*.5,v),w=fwidth(vec2(u*1.5,v));float k=1.-smoothstep(.2,.6,max(w.x,w.y));b.rgb*=mix(1.,(1.04-.16*max(smoothstep(.82,.95,fract(uv.y)),smoothstep(.90,.97,fract(uv.x))))*(.95+.1*fract(sin(dot(floor(uv),vec2(12.98,78.23)))*43758.5)),k);}
 vec3 c=pigment(b.rgb,n,g,sun);
 if(b.a>.35&&b.a<.5){float s=texture2D(uNoise,vW.xz*vec2(.05,.12)+uTime*.008).r;c=mix(c,hazeCol(vW-cameraPosition),.18+.45*smoothstep(.50,.58,s));}
 if(b.a>.5){vec3 v=normalize(cameraPosition-vW);vec3 r=reflect(-v,n);float s=dot(r,normalize(vec3(.80,.30,.50)))*.5+.5+(g-.5)*.16;
  vec3 go=mix(vec3(.44,.25,.20),vec3(.80,.53,.19),smoothstep(.28,.5,s));go=mix(go,vec3(.96,.74,.32),smoothstep(.54,.66,s));go=mix(go,vec3(1.,.95,.72),smoothstep(.84,.91,s));c=go*mix(vec3(.62,.66,.86),vec3(1.06,1.,.95),uDay)*mix(.74,1.,sun);}
#ifndef HOUSE
 if(uKind==2.)c=mix(c*.72,c,smoothstep(.7,1.7,vL));
 if(uKind==1.&&vC.r>.99&&vC.b<.6&&vC.g<.9)c=mix(vec3(1.,.80,.42),vec3(.27,.20,.26),smoothstep(.45,.9,uDay)*.8);
#endif
#ifdef HOUSE
 c=mix(c,vec3(1.,.80,.42),lamp);c*=mix(.74,1.,smoothstep(0.,1.3,vFc.w>.25?vFc.y:2.));
#endif
 c=mist(c,vW);gl_FragColor=vec4(atmos(c,vW),1.-mistK);}`;
// one shader serves nearly everything that is built, and uKind says what it is painting: 0 plain, 1 with lit lamps, 2 trees, 3 people, 4 kites, 5 plastered houses. Every extra shader costs a visitor a moment of waiting
const oneSided=[],kind=(k,o={})=>{const m=mat(VS,FS,{side:THREE.DoubleSide,defines:o.defines,uniforms:{uKind:{value:k},...o.uniforms}});if(o.front)oneSided.push(m);return m};
const P0=kind(0);
const S0=1.0;
await breathe();
add(B.stupa(),P0,0,HILL,0);
const dm=B.dome();{const n=dm.attributes.position.count,a=new Float32Array(n*4).fill(0);dm.setAttribute('aCol',new THREE.BufferAttribute(a,4))}
await breathe();
add(dm,kind(0,{defines:{MAP:1},uniforms:{uTurns:{value:3},uMap:{value:domeTex()}}}),0,HILL,0);
await breathe();
const hk=B.paint(new THREE.BoxGeometry(5.5,4.4,5.5).translate(0,12.95,0),'#fff');add(hk,kind(0,{front:1,defines:{MAP:1},uniforms:{uTurns:{value:1},uMap:{value:eyesTex()}}}),0,HILL,0);
const at=(g,x,z,s=1,ry=0,dy=0)=>{const o=add(g,P0,x,hAt(x,z)+dy,z);o.scale.setScalar(s);o.rotation.y=ry;return o};
await breathe();
at(B.shikhara(),19.5,-10,.86);at(B.shikhara(),19.5,10,.86);at(B.pagoda(2,4.2,true),-16,-15.5,1);at(B.pagoda(1,4,false),-20,9,1,.2);
// the valley's real neighbours, at their real bearings
await breathe();
const P1=kind(1);for(const p of PLACES)if(S[p.id]){const o=add(S[p.id](),P1,p.at[0],S.GROUND[p.id].y,p.at[1]);o.renderOrder=2.9-p.at[1]/400;swap(o,()=>coarser(o.geometry,coarse?.45:.4),...p.at,900,coarse?210:330)}
await breathe();
at(B.pagoda(2,10,true),370,40,1.15);                                                                // Pashupatinath
{const [x,z]=PLACES[4].at,y=S.GROUND.boudha.y+S.DOME.y,o=add(dm,kind(0,{defines:{MAP:1},uniforms:{uTurns:{value:3},uMap:{value:domeTex()}}}),x,y,z);o.scale.setScalar(S.DOME.s);const q=add(hk,kind(0,{front:1,defines:{MAP:1},uniforms:{uTurns:{value:1},uMap:{value:eyesTex()}}}),x,y,z);q.scale.setScalar(S.DOME.s)} // Boudha's dome and eyes
await breathe();
const O1=new THREE.Object3D();const inst=(g,m,list,col)=>{const o=new THREE.InstancedMesh(g,m,list.length),T=new THREE.Object3D(),c=new THREE.Color();list.forEach((e,i)=>{T.position.set(e[0],e[1],e[2]);T.scale.set(e[3],e[4]??e[3],e[3]);T.rotation.set(0,e[5]??0,0);T.updateMatrix();o.setMatrixAt(i,T.matrix);if(col)o.setColorAt(i,c.set(col[(rnd()*col.length)|0]))});o.frustumCulled=false;scene.add(o);return o};
seed(5);
{const l=[];for(let i=0;i<22;i++){const a=i/22*6.283+.07,r=20.5+(i%3)*1.3;const x=Math.cos(a)*r,z=Math.sin(a)*r;if((x>13&&Math.abs(z)<14)||(x<-12&&(z<-9||z>4)))continue;l.push([x,HILL,z,1.15+rnd()*.5,undefined,a])}const o=inst(B.chaitya(),P0,l);o.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(l.length*3).fill(1),3)}
const leafy=(d,lite,plain)=>lean(B.tree(d,lite,plain),{keep:leaves(B.balls(d,lite)),back:1e9});
const TG=['#2f7a63','#3f8f6c','#62a377','#24616a','#8eb06a','#3b7f78'];
await breathe();
{const l=[];let k=0;while(l.length<(coarse?540:860)&&k++<9000){const a=rnd()*6.283,r=27.5+Math.pow(rnd(),.8)*60,x=Math.cos(a)*r,z=Math.sin(a)*r;if(x>0&&Math.abs(z)<3.6)continue;const y=hAt(x,z);if(y<3)continue;if(z>0&&r<33&&Math.abs(x)<16)continue;l.push([x,y-.3,z,(1.5+rnd()*1.9)*(coarse?1.18:1),undefined,rnd()*6])}const all=inst(leafy(true,coarse),kind(2,{front:1}),l,TG);scene.remove(all);let far;for(const n of [1,-1])for(const e of [1,-1])swap(part(all,(x,z)=>z*n>0&&x*e>0),()=>far??=leafy(true,true,true),40*e,40*n,1e9,TREES);all.dispose()}
await breathe();
{const patch=(y,x,z)=>y>13&&y<95&&U.uNoise.value.image.data[(((z*.6)&255)*256+((x*.6)&255))*4]>=122,far1=leafy(false,true),near1=coarse?far1:leafy(false,false),m=kind(2,{front:1}),grove=(x0,z0,R,n,ok,s,reach,g=far1)=>{const l=[];let k=0;while(l.length<n&&k++<n*30){const a=rnd()*6.283,r=Math.sqrt(rnd())*R,x=x0+Math.cos(a)*r,z=z0+Math.sin(a)*r;if(Math.hypot(x,z)<88||(ok!==patch&&city.taken(x,z))||Math.max(Math.abs(x),Math.abs(z))>700)continue;const y=hAt(x,z);if(!ok(y,x,z))continue;l.push([x,y-.5,z,s+rnd()*s*1.4])}if(l.length)near(southFirst(inst(g,m,l,TG),z0),x0,z0,reach)};
 for(const p of PLACES)grove(...p.at,165,coarse?95:240,y=>y>-1,1.5,480,near1);
 for(const x of [-420,-60,300,620])grove(x,-420,330,coarse?170:620,patch,2.1,1100)}
await breathe();
const far2=[];
{const M=[kind(0,{defines:{HOUSE:1}}),kind(5,{defines:{HOUSE:1}})],g=[B.house(),B.flat()].map(g=>lean(g,{keep:outside,back:1e9})),C=[['#c06a48','#b25a3e','#cf8158','#b9694a','#a94f3a','#dcb48e'],['#ecdfc4','#e7c3a6','#dcb98f','#c9d3c2','#e9d08f','#d8b3ae','#bcd0d6','#f1e8d6']],cells=new Map(),c=new THREE.Color();
 for(const h of city.houses){const k=Math.floor(h.x/170)+'|'+Math.floor(h.z/170)+'|'+h.t;cells.has(k)||cells.set(k,[]);cells.get(k).push(h)}
 for(const l of cells.values()){const t=l[0].t,o=new THREE.InstancedMesh(g[t],M[t],l.length);l.forEach((h,i)=>{O1.position.set(h.x,hAt(h.x,h.z)-.4,h.z);O1.rotation.set(0,h.ry,0);O1.scale.set(h.w,h.h,h.d);O1.updateMatrix();o.setMatrixAt(i,O1.matrix);o.setColorAt(i,c.set(C[t][(rnd()*C[t].length)|0]))});scene.add(o);const mid=k=>l.reduce((a,h)=>a+h[k],0)/l.length;southFirst(o,mid('z'));swap(o,()=>far2[t]??=lean(t?B.flat(true):B.house(),{keep:outside,back:1e9}),mid('x'),mid('z'),1e9,HOUSES)}}
await breathe();
at(S.pokhari(),POND.x,POND.z,1);for(const b of BRIDGES){const o=add(S.bridge(b.l,b.w),P1,b.x,1.3,b.z);o.rotation.y=b.ry;o.frustumCulled=true}
// market stalls along the street into each square
await breathe();
{seed(63);const l=[];for(const p of PLACES){const q=S.GROUND[p.id];if(!q)continue;for(const s of [-1,1])for(let z=q.r+3;z<S.STREET-2;z+=3.1+rnd()*1.3){if(rnd()<.14)continue;l.push([p.at[0]+s*(7.7+rnd()*.5),q.y-.05,p.at[1]+z,.9+rnd()*.2,undefined,-s*Math.PI/2+(rnd()-.5)*.16]);if(rnd()<.6)l.push([p.at[0]+s*(11.4+rnd()),hAt(p.at[0]+s*11.4,p.at[1]+z)-.05,p.at[1]+z+1,.9+rnd()*.2,undefined,s*Math.PI/2+(rnd()-.5)*.2])}}const g=lean(B.stall(),{keep:above,back:1e9}),all=inst(g,P1,l,['#c43b29','#e8b53c','#2f67a8','#2f8a62','#f1e8d6','#c2477a','#d9773c']);scene.remove(all);
 let plain;const whose=(x,z)=>PLACES.reduce((a,p)=>Math.hypot(x-p.at[0],z-p.at[1])<Math.hypot(x-a.at[0],z-a.at[1])?p:a);for(const p of PLACES)if(S.GROUND[p.id])swap(part(all,(x,z)=>whose(x,z)===p),()=>plain??=coarser(g,.55),...p.at,620,coarse?210:330);all.dispose()}
// people out walking, clockwise round the stupas
await breathe();
{seed(61);const g0=lean(B.walker(),{keep:above,back:1e9}),m=kind(3,{front:1}),C=['#b8352a','#e7b24a','#f0e6d2','#2f5f8f','#7c2f4a','#d9773c','#3f7a5e','#8d2f3c'];for(const p of PLACES){const kora=p.id==='swayambhu'||p.id==='boudha',W=S.WALKS[p.id]||[[0,0,15.7,15.7],[0,0,16.6,16.6]],n=kora?(coarse?12:20):(coarse?6:10),l=[];for(const w of W)for(let i=0;i<n;i++)l.push([w,(i+rnd()*.8)/n*6.283,(kora||rnd()<.5?1:-1)*(.9+rnd()*.5)/Math.max(w[2],w[3])]);
 const g=g0.clone(),o=new THREE.InstancedMesh(g,m,l.length),c=new THREE.Color(),a=new Float32Array(l.length*4);l.forEach(([w,t,v],i)=>{O1.position.set(p.at[0]+w[0],(S.GROUND[p.id]?.y??HILL)+.12,p.at[1]+w[1]);O1.rotation.set(0,0,0);O1.scale.set(1,1,1);O1.updateMatrix();o.setMatrixAt(i,O1.matrix);o.setColorAt(i,c.set(C[(rnd()*C.length)|0]));a.set([w[2],w[3],t,v],i*4)});g.setAttribute('aPath',new THREE.InstancedBufferAttribute(a,4));scene.add(o);near(o,...p.at,230);o.frustumCulled=false}}
// paper kites over the roofs
await breathe();
{seed(62);const d=(v,h)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(v.length/3*2),2));g.computeVertexNormals();return B.paint(g,h)},g=B.merge([d([0,1,0,-.8,0,0,0,-1,0],'#ffffff'),d([0,1,0,0,-1,0,.8,0,0],'#f4ecda')]),l=[];for(const [x,z] of [[196,176],[236,196],[150,168],[262,172],[296,352],[262,380],[322,372],[640,190],[690,206],[610,236],[440,-70],[505,-84],[420,-20],[238,262],[330,250]])l.push([x+rnd()*14,27+rnd()*15,z+rnd()*14,1.25,undefined,rnd()-.5]);inst(g,kind(4),l,['#c43b29','#e8b53c','#2f67a8','#2f8a62','#c2477a'])}
// 365 steps
await breathe();
{const a=[];const n=coarse?46:74;for(let i=0;i<n;i++){const x=26.5+i*(62/n),y=hAt(x,0);a.push(B.paint(new THREE.BoxGeometry(62/n+.05,1.1,5).translate(x,y+.15,0),i%2?'#e2d3b4':'#cdb993'))}for(const z of [-2.9,2.9])for(let i=0;i<n;i+=2){const x=26.5+i*(62/n);a.push(B.paint(new THREE.BoxGeometry(124/n,1,.5).translate(x+62/n/2,hAt(x,0)+.9,z),'#f1e8d6'))}add(B.merge(a),P0)}

// ───────── prayer flags
await breathe();
{seed(44);const cols=['#2f67a8','#f4ecda','#c43b29','#2f8a62','#e8b53c'],g=new THREE.PlaneGeometry(1,1,6,3).translate(0,-.5,0);const M4=[],C=[],pts=[];const top=new THREE.Vector3(0,HILL+25,0);
 const N=11;const bp=PLACES[4].at;for(let k=0;k<2*N;k++){const b=k>=N;if(b)top.set(bp[0],S.GROUND.boudha.y+S.boudhaTop(),bp[1]);const a=2.55+(k%N+.5)/N*(6.283-1.85),r=b?27.5:25.5+rnd()*9,x=Math.cos(a)*r+(b?bp[0]:0),z=Math.sin(a)*r+(b?bp[1]:0),e=new THREE.Vector3(x,hAt(x,z)+4.6,z);
  pts.push([e.x,e.y+.3,e.z,e.x,hAt(x,z),e.z]);const n=coarse?24:34,pr=new THREE.Vector3(),q=t=>top.clone().lerp(e,t).add(new THREE.Vector3(0,-Math.sin(t*Math.PI)*4.6,0));let prev=q(0);
  for(let i=1;i<=n;i++){const p=q(i/n);pts.push([prev.x,prev.y,prev.z,p.x,p.y,p.z]);const d=p.clone().sub(prev),len=d.length(),m=prev.clone().add(p).multiplyScalar(.5),X=d.normalize(),Z=new THREE.Vector3(-X.z,0,X.x).normalize(),Y=new THREE.Vector3().crossVectors(Z,X);const w=Math.min(len*.82,1.05);M4.push(new THREE.Matrix4().makeBasis(X.multiplyScalar(w),Y.multiplyScalar(.98),Z).setPosition(m));C.push(cols[(i+k)%5]);prev=p}}
 const o=new THREE.InstancedMesh(g,mat(`varying vec3 vC,vW,vN;varying vec2 vU;void main(){vU=uv;vC=instanceColor;vec3 o=instanceMatrix[3].xyz;vec4 w=windAt(o.xz);vec3 g=vec3(w.x,0.,w.y)*.030+uGust*.020+vec3(-.16,0.,.10)*(1.+.6*sin(uTime*.7+o.x*.1));
  float k=-position.y;float f=length(g);vec3 p=(instanceMatrix*vec4(position,1.)).xyz;float ph=uTime*(3.+f*5.)+o.x*1.7+o.y*2.3+position.x*3.;
  float wv=sin(ph+k*3.2)*(.10+min(f,1.2)*.20)*k;vec3 zz=normalize(instanceMatrix[2].xyz);p+=min(f,1.5)/max(f,.001)*g*k*1.1;p.y+=k*k*min(f,1.1)*.46;p+=zz*wv;
  vN=normalize(zz+normalize(instanceMatrix[0].xyz)*cos(ph+k*3.2)*.7*k);vW=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
  `varying vec3 vC,vW,vN;varying vec2 vU;void main(){vec3 n=normalize(vN)*(gl_FrontFacing?1.:-1.);float g=texture2D(uNoise,vU*.3+vW.xz*.1).b;vec3 c=vC;vec2 q=abs(vU-.5);float pr=step(.5,fract(vU.y*7.))*step(q.x,.32)*step(q.y,.32)*step(.35,texture2D(uNoise,vU*vec2(.9,.2)+vC.xy).b);c=mix(c,c*.55,pr*.55);
  c*=mix(vec3(.62,.68,.88),vec3(1.06,1.,.92),uDay)*(.80+.28*smoothstep(-.2,.5,dot(n,uLight)+(g-.5)*.3));gl_FragColor=vec4(atmos(c,vW),1.);}`,{side:THREE.DoubleSide}),M4.length);
 const c=new THREE.Color();M4.forEach((m,i)=>{o.setMatrixAt(i,m);o.setColorAt(i,c.set(C[i]))});o.frustumCulled=false;scene.add(o);
 const lg=new THREE.BufferGeometry();lg.setAttribute('position',new THREE.Float32BufferAttribute(pts.flat(),3));const L=new THREE.LineSegments(lg,mat('void main(){gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}','void main(){gl_FragColor=vec4(INK*1.3,1.);}'));L.frustumCulled=false;scene.add(L)}

// ───────── butter lamps
await breathe();
{const n=64,p=[],h=[];for(let i=0;i<n;i++){const a=i/n*6.283;p.push(Math.cos(a)*14.3,HILL+.75,Math.sin(a)*14.3);h.push(rnd())}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('aH',new THREE.Float32BufferAttribute(h,1));
const o=new THREE.Points(g,mat(`attribute float aH;varying float vF;uniform float uPx;void main(){float w=length(windAt(position.xz).xy);vF=(.8+.2*sin(uTime*(7.+aH*5.)+aH*40.))*(1.-.6*smoothstep(8.,60.,w));vec4 v=viewMatrix*vec4(position,1.);gl_PointSize=clamp(uPx*2.6/-v.z,2.,90.);gl_Position=projectionMatrix*v;}`,`varying float vF;void main(){vec2 q=gl_PointCoord-.5;q.y=-q.y;float gl=exp(-dot(q,q)*26.)*.42;float f=smoothstep(.10*(1.-smoothstep(-.12,.26,q.y)),.0,abs(q.x))*step(-.14,q.y)*step(q.y,.26);vec3 c=vec3(1.,.62,.22)*gl+vec3(1.,.86,.5)*f;gl_FragColor=vec4(c*vF*mix(1.2,.10,smoothstep(.25,.85,uDay)),0.);}`,{transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uPx:{value:900}}}));o.material.blending=THREE.CustomBlending;o.material.blendSrc=THREE.OneFactor;o.material.blendDst=THREE.OneFactor;o.frustumCulled=false;scene.add(o);U.lampPx=o.material.uniforms.uPx}

// ───────── lighter shapes for what is far away (the birds after this start their own dice)
await breathe();for(const f of lighter)f();
// ───────── birds
const NB=coarse?46:90,birds=[];{seed(8);const g=B.bird();const ph=new Float32Array(NB);for(let i=0;i<NB;i++){ph[i]=rnd()*6.28;birds.push({a:rnd()*6.283,r:20+rnd()*34,y:HILL+8+rnd()*22,s:.16+rnd()*.12,p:new THREE.Vector3(),v:new THREE.Vector3(),f:new THREE.Vector3()})}g.setAttribute('aP',new THREE.InstancedBufferAttribute(ph,1));
 birds.mesh=new THREE.InstancedMesh(g,mat(`attribute float aP;varying vec3 vW;varying float vB;void main(){vec3 p=position;float x=abs(p.x),gl=smoothstep(-.3,.4,sin(uTime*.6+aP*3.)),t=uTime*10.+aP;float s=sin(t)*gl,s2=sin(t-.9)*gl;p.y+=min(x,.55)*(s*.75+.16)+max(x-.55,0.)*(s2*1.05+.02);p.x*=1.-.16*abs(s);vB=x;vec4 w=instanceMatrix*vec4(p,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,`varying vec3 vW;varying float vB;void main(){vec3 c=mix(mix(vec3(.40,.43,.55),vec3(.60,.62,.68),uDay),vec3(.17,.19,.30),smoothstep(.45,1.1,vB));gl_FragColor=vec4(atmos(c,vW),1.);}`,{side:THREE.DoubleSide}),NB);birds.mesh.frustumCulled=false;scene.add(birds.mesh);birds.forEach(b=>{b.p.set(Math.cos(b.a)*b.r,b.y,Math.sin(b.a)*b.r)})}

// ───────── wind you push with your hand
await breathe();
const tri=new THREE.BufferGeometry();tri.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));const ortho=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
const pass=(fs,uniforms)=>{const m=new THREE.ShaderMaterial({uniforms,vertexShader:'varying vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'precision highp float;varying vec2 v;'+fs,depthTest:false,depthWrite:false}),q=new THREE.Mesh(tri,m);q.frustumCulled=false;const s=new THREE.Scene();s.add(q);return {s,u:uniforms}};
const WN=coarse?128:192,rt=()=>new THREE.WebGLRenderTarget(WN,WN,{type:THREE.HalfFloatType,depthBuffer:false,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter});let wa=rt(),wb=rt();
const sim=pass(`uniform sampler2D t;uniform vec2 uWC,uShift;uniform vec4 uSeg;uniform vec2 uV;uniform float dt,uR,uOn;void main(){vec2 xz=(v-.5)*640.+uWC,v0=v;vec2 v=v0+uShift;vec4 c=texture2D(t,v);vec4 a=texture2D(t,v-c.xy*dt/640.*.55);vec2 e=vec2(1./${WN}.,0.);vec4 av=(texture2D(t,v+e)+texture2D(t,v-e)+texture2D(t,v+e.yx)+texture2D(t,v-e.yx))*.25;a=mix(a,av,.05);
 a.xy*=exp(-dt*1.15);a.z*=exp(-dt*.30);vec2 ab=uSeg.zw-uSeg.xy;float h=clamp(dot(xz-uSeg.xy,ab)/max(dot(ab,ab),1e-4),0.,1.);float d=length(xz-uSeg.xy-ab*h);float k=exp(-d*d/(uR*uR))*uOn;
 a.xy=mix(a.xy,uV,k*.35);a.z=min(1.,a.z+k*dt*17.);gl_FragColor=vec4(a.xyz,1.);}`,{t:{value:null},uWC:U.uWC,uShift:{value:new THREE.Vector2()},uSeg:{value:new THREE.Vector4()},uV:{value:new THREE.Vector2()},dt:{value:.016},uR:{value:20},uOn:{value:0}});

const haze=mistMap(coarse,COMMON,{uTime:U.uTime,uDay:U.uDay,uNoise:U.uNoise,uWind:U.uWind,uWC:U.uWC,uClear:U.uClear},cam);U.uFog.value=haze.texture;
// ───────── ink and paper
const ONE=coarse&&Q.has('one');
let main;const fin=pass(`${ONE?'\n#define ONE':''}
uniform sampler2D tC,tD,uNoise;uniform vec2 uRes,uView,uFit;uniform float uW,uDay,uTime;
float z(vec2 u){return textureLod(tD,min(u,uFit-.5/uRes),0.).r;}
void main(){vec4 n=texture2D(uNoise,v*uView/uW/620.);vec4 n2=texture2D(uNoise,v*uView/uW/190.);vec2 at=v*uFit;
 vec2 wob=(n2.rg-.5)*1.1*uW/uRes;vec2 u=at+wob;vec2 p=uW*(.62+.55*n.r)/uRes;float c=z(u),i=max(1.-c,1.2e-4);
 vec2 ex=vec2(p.x,0.),ey=vec2(0.,p.y);float z1=z(u+ex),z2=z(u-ex),z3=z(u+ey),z4=z(u-ey);float e=(abs(z1+z2-2.*c)+abs(z3+z4-2.*c))/i;
 vec2 nu=u;float nz=c;if(z1<nz){nz=z1;nu=u+ex;}if(z2<nz){nz=z2;nu=u-ex;}if(z3<nz){nz=z3;nu=u+ey;}if(z4<nz){nz=z4;nu=u-ey;}float solid=textureLod(tC,nu,0.).a;
 float dist=1.5/i;float ink=smoothstep(.028,.11,e)*(mix(1.,.26,smoothstep(80.,400.,dist))+.16*smoothstep(900.,1500.,dist))*step(c,.99999)*smoothstep(.5,.97,solid);ink*=.62+.5*n2.r;
 vec3 col=textureLod(tC,at,0.).rgb;
#ifdef ONE
 if(e>.012){vec2 h=.62/uRes;vec2 m=uFit-.5/uRes;col=col*.36+(textureLod(tC,min(at+h,m),0.).rgb+textureLod(tC,at-h,0.).rgb+textureLod(tC,min(at+vec2(h.x,-h.y),m),0.).rgb+textureLod(tC,min(at+vec2(-h.x,h.y),m),0.).rgb)*.16;}
#endif
 col=mix(col,mix(vec3(.10,.115,.21),vec3(.24,.33,.50),smoothstep(100.,900.,dist)),clamp(ink,0.,1.)*.86);
 float fibre=(n2.b-.5)*.05+(n.r-.5)*.035;col*=1.+fibre;
 vec2 q=v-.5;col*=1.-dot(q,q)*.20;col=mix(col,col*col*(3.-2.*col),.16);
 gl_FragColor=vec4(col,1.);}`,{tC:{value:null},tD:{value:null},uNoise:U.uNoise,uRes:{value:new THREE.Vector2()},uView:{value:new THREE.Vector2()},uFit:{value:new THREE.Vector2(1,1)},uW:{value:1},uDay:U.uDay,uTime:U.uTime});
const fx=pass('uniform vec2 uFit;'+FXAAShader.fragmentShader.replace('texture( tex2D, uv )','textureLod( tex2D, uv, 0.0 )').replace('varying vec2 vUv;','').replaceAll('vUv','(v*uFit)'),{tDiffuse:{value:null},resolution:{value:new THREE.Vector2()},uFit:fin.u.uFit});let post;
// Sharpness (see quality.js). The sheets are cut once, at the sharpest level in use; a softer level just draws on a smaller part of them, so changing it never makes the picture stop.
const LV=QU.levels(coarse,devicePixelRatio);let top=Q.has('sharp')?LV.reduce((a,x,i)=>Math.abs(x-Q.get('sharp'))<Math.abs(LV[a]-Q.get('sharp'))?i:a,0):QU.first(coarse,LV),P=QU.pace({L:LV,level:top,coarse}),dpr=LV[top],vw=innerWidth,vh=innerHeight,range=1,dirty=false;
function fit(){dpr=LV[P.level];const w=main.width,h=main.height,k=dpr/LV[top],a=Math.round(w*k),b=Math.round(h*k);for(const t of [main,post]){t.viewport.set(0,0,a,b);t.scissor.set(0,0,a,b);t.scissorTest=k<1}fin.u.uView.value.set(a,b);fin.u.uFit.value.set(a/w,b/h);fin.u.uW.value=Math.max(1,dpr*(coarse?.9:1));U.lampPx.value=b/2/Math.tan(cam.fov*Math.PI/360)}
function size(){vw=canvas.clientWidth;vh=canvas.clientHeight;range=Math.max(1,document.documentElement.scrollHeight-vh);R.setPixelRatio(LV[top]);R.setSize(vw,vh,false);const w=Math.round(vw*LV[top]),h=Math.round(vh*LV[top]);main?.dispose();main?.depthTexture?.dispose();main=new THREE.WebGLRenderTarget(w,h,{samples:Q.has('ms')?+Q.get('ms'):coarse||LV[0]>=1.4?0:2,depthTexture:new THREE.DepthTexture(w,h,THREE.UnsignedIntType),stencilBuffer:false});fin.u.tC.value=main.texture;fin.u.tD.value=main.depthTexture;fin.u.uRes.value.set(w,h);post?.dispose();post=new THREE.WebGLRenderTarget(ONE?1:w,ONE?1:h,{depthBuffer:false});fx.u.tDiffuse.value=post.texture;fx.u.resolution.value.set(1/w,1/h);cam.view=null;cam.aspect=vw/vh;cam.fov=cam.aspect<1?lerp(58,40,clamp(cam.aspect)):38;cam.updateProjectionMatrix();fit()}
// Before anyone sees the valley: time a few whole frames and settle on what this device can really do
async function tune(){if(FIX!==null||Q.has('sharp'))return;const g=R.getContext(),turn=()=>new Promise(r=>{const c=new MessageChannel();c.port1.onmessage=r;c.port2.postMessage(0)}),t0=performance.now();let best=1e9;
 for(let i=0;i<4&&(i<2||performance.now()-t0<260);i++){const t=performance.now();draw();const f=g.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE,0);g.flush();if(!f)return;while(!g.isContextLost()&&g.getSyncParameter(f,g.SYNC_STATUS)!==g.SIGNALED&&performance.now()-t<500)await turn();g.deleteSync(f);best=Math.min(best,performance.now()-t)}
 const c=QU.choose(best,top,LV,coarse);stat.tune={ms:best,...c};P=QU.pace({L:LV,...c,coarse});if(c.level!==top){top=c.level;size();draw();await drawn()}}
addEventListener('resize',()=>{if(canvas.clientWidth!==vw||canvas.clientHeight!==vh)dirty=true});

// ───────── moving through it
const ptr=new THREE.Vector2(0,0),sm=new THREE.Vector2(),ray=new THREE.Raycaster(),pl=new THREE.Plane(new THREE.Vector3(0,1,0),-LEVEL),hit=new THREE.Vector3(),last=new THREE.Vector3(1e9,0,0),gust=new THREE.Vector3(),T=new THREE.Vector3(),PV=new THREE.Vector3(),O=new THREE.Object3D();const wp=new THREE.Vector2(),wq=new THREE.Vector2(),tilt=new THREE.Vector2();let fresh=true,wasIdle=true,downX=0;let lastMove=-99,prog=FIX??0,chase={x:prog,v:0,z:prog},time=0,born=null;
const aim=e=>{ptr.set(e.clientX/vw*2-1,1-e.clientY/vh*2);lastMove=time};
addEventListener('pointerdown',e=>{if(e.pointerType==='mouse')return;aim(e);downX=e.clientX;fresh=true},{passive:true});
addEventListener('pointermove',e=>{aim(e);if(e.pointerType==='mouse')tilt.copy(ptr);else tilt.set(clamp((e.clientX-downX)/vw*1.6,-1,1),0)},{passive:true});
for(const n of ['pointerup','pointercancel'])addEventListener(n,e=>{if(e.pointerType!=='mouse'){tilt.set(0,0);ptr.copy(wp)}},{passive:true});
// the scroll is the hand on the valley (see hand in path.js): one scroll glides you to the next place. Moved by the page itself, it is simply followed
const LEGS=STOPS.length-1,G=hand(coarse);let down=0;const page=()=>clamp(scrollY/range)*LEGS,push=finger=>{if(FIX===null&&!fly&&!held)G.push(prog*LEGS,finger)};
addEventListener('wheel',e=>{if(!e.ctrlKey)push(false)},{passive:true});
for(const n of ['touchstart','touchend','touchcancel'])addEventListener(n,e=>{down=e.touches.length;if(n==='touchstart')push(true)},{passive:true});
addEventListener('keydown',e=>{if(/^(Arrow(Up|Down)|Page(Up|Down)|Home|End| )$/.test(e.key))push(false)});
function steer(dt){if(G.step(page(),dt,down>0,prog*LEGS)){scrollTo({top:G.at/LEGS*range,behavior:'instant'});G.landed(page())}}
// fly: a straight flight from where you are to a stop, with a lift in the middle
let fly=null;const RC=new THREE.Vector3(),RT=new THREE.Vector3();
// the arrival: from further out and earlier in the morning, gliding in to the first place. It waits 1.9 s first: the fade ends, and the browser's own clean-up after it (a 70 ms pause) falls on a still camera
const HOLD=Q.has('arrive');let arr=HOLD||(INTRO&&!calm)?1:0,arrT=-.45,lit=false,smooth=0;const light=()=>{if(!lit){lit=true;onLit()}};
function place(){let t=clamp(prog),e=1;pathAt(t,cam.position,T);if(fly){const f=clamp(fly.t);e=f*f*f*(f*(f*6-15)+10);cam.position.lerpVectors(fly.c,cam.position,e);cam.position.y+=Math.sin(Math.PI*e)*fly.lift;T.lerpVectors(fly.l,T,e);t=lerp(fly.p0,t,e)}else if(arr){PV.subVectors(cam.position,T).normalize();cam.position.addScaledVector(PV,130*arr);cam.position.y+=24*arr}RC.copy(cam.position);RT.copy(T);{const n=nearest(fly?(e<.5?fly.p0:prog):prog),p=STOPS[n.i];if(fly)n.d=e<.5?n.d+e*.8:(1-e)*.8;onPlace(n.i,n.d,t);U.uClear.value.set(p.at[0],p.at[1],p.clear||1,p.clear?1-ss(.16,.46,n.d):0)}if(cam.aspect<1)cam.position.lerp(T,-(.12+.10*ss(.20,.42,dayAt(t))*ss(.86,.64,dayAt(t))))
 const d=cam.position.distanceTo(T)*.085;cam.position.y=Math.max(cam.position.y,hAt(cam.position.x,cam.position.z)+3);const right=new THREE.Vector3().subVectors(T,cam.position).cross(cam.up).normalize();cam.position.addScaledVector(right,sm.x*d+Math.sin(time*.13)*d*.18);cam.position.y+=sm.y*d*.45+Math.sin(time*.19)*d*.1;cam.lookAt(T);cam.rotateZ(-sm.x*.012);cam.updateMatrixWorld();const up=Math.round(raise(vh,cam.aspect,t)*vh*4)/4;if(up!==(cam.view?.offsetY||0))cam.setViewOffset(vw,vh,0,up,vw,vh)}
function step(dt){time+=dt;U.uTime.value=time;if(FIX!==null)prog=FIX;if(fly){fly.t+=dt/1.6}if(FIX===null&&!fly)steer(dt);const tp=FIX??G.at/LEGS;if(arr&&lit&&!HOLD){if(tp>.004)arrT=Math.max(0,arrT);arrT+=dt*(tp>.004?2.4:1)/4.2;const f=clamp(arrT),h=1-f*f*(3-2*f);arr=f<1?h*h*h:0}if(FIX===null){chase.x=prog;const w=coarse?FINGER:HAND;prog=follow(chase,tp,G.easing?settle(chase,tp,w):w,dt);if(Math.abs(prog-tp)<1e-5)G.easing=false;if(Math.abs(prog-tp)>.002)lastMove=Math.max(lastMove,time-1)}
 const idle=time-lastMove>5;const tx=idle?Math.sin(time*.31)*.5:tilt.x,ty=idle?-.25+Math.sin(time*.47)*.16:tilt.y;const k=1-Math.exp(-dt*(idle?.35:3.2));sm.x=lerp(sm.x,tx,k);sm.y=lerp(sm.y,ty,k);
 const day=(fly?lerp(dayAt(fly.p0),dayAt(prog),ss(0,1,fly.t)):dayAt(prog))-.13*arr;U.uDay.value=ss(-.14,.9,day);const el=lerp(.02,.27,ss(0,1,day)),az=-.60;U.uSunDir.value.set(Math.cos(az)*Math.cos(el),Math.sin(el),Math.sin(az)*Math.cos(el));
 place();sim.u.uShift.value.set(T.x,T.z).sub(U.uWC.value).divideScalar(640);U.uWC.value.set(T.x,T.z);U.uO.value.set(cam.position.x,cam.position.z);for(const f of far){const d=Math.hypot(f.x-cam.position.x,f.z-cam.position.z);f.o.visible=d<f.reach&&d>=f.from}
 // wind = how far the hand moved, both ends seen from the same camera, so flying never counts as wind
  if(idle!==wasIdle){wasIdle=idle;fresh=true}wq.copy(wp);if(idle)wp.set(sm.x*1.1,sm.y);else if(fresh)wp.copy(ptr);else wp.lerp(ptr,1-Math.exp(-dt*16));if(fresh){wq.copy(wp);fresh=false}
  const cast=(n,o)=>{ray.setFromCamera(n,cam);if(ray.ray.intersectPlane(pl,o)&&o.distanceTo(cam.position)<=420)return true;ray.ray.at(300,o);return false};const ok0=cast(wq,last),ok=cast(wp,hit)&&ok0;
 const vx=clamp((hit.x-last.x)/dt,-150,150),vz=clamp((hit.z-last.z)/dt,-150,150),sp=Math.hypot(vx,vz);
 gust.x=lerp(gust.x,clamp(vx,-70,70),1-Math.exp(-dt*3));gust.z=lerp(gust.z,clamp(vz,-70,70),1-Math.exp(-dt*3));U.uGust.value.copy(gust).multiplyScalar(.6);
 const near=clamp(hit.distanceTo(cam.position)/170,.35,1.25);sim.u.t.value=wa.texture;sim.u.uSeg.value.set(last.x,last.z,hit.x,hit.z);sim.u.uV.value.set(vx,vz);sim.u.dt.value=dt;sim.u.uR.value=23*near;sim.u.uOn.value=ok?clamp(sp/26):0;R.setRenderTarget(wb);R.render(sim.s,ortho);[wa,wb]=[wb,wa];U.uWind.value=wa.texture;
 // birds
 const dir=ray.ray.direction,ro=ray.ray.origin,hb=STOPS[nearest(prog).i],hy=hb.clear?-9:0;birds.forEach((b,i)=>{b.a+=dt*b.s*(1.3+.3*Math.sin(time*.2+i));const R0=b.r+Math.sin(time*.37+i*1.7)*5;PV.set(hb.at[0]+Math.cos(b.a)*R0,b.y+hy+Math.sin(time*.5+i)*2.4,hb.at[1]+Math.sin(b.a)*R0);b.f.copy(PV).sub(b.p).multiplyScalar(.9).clampLength(0,95);const v=b.v;v.lerp(b.f,1-Math.exp(-dt*1.6));
  if(!idle){const t=PV.copy(b.p).sub(ro).dot(dir);PV.copy(ro).addScaledVector(dir,t).sub(b.p).negate();const l=PV.length();const g=clamp(Math.hypot(gust.x,gust.z)/50);if(l<13)v.addScaledVector(PV.divideScalar(l+.01),(1-l/13)*g*dt*120)}
  b.p.addScaledVector(v,dt);O.position.copy(b.p);PV.copy(b.p).add(v);O.lookAt(PV);O.rotateZ(clamp(-b.s*2.2,-.6,.6));O.scale.setScalar(.82*ss(14,46,b.p.distanceTo(cam.position)));O.updateMatrix();birds.mesh.setMatrixAt(i,O.matrix)});birds.mesh.instanceMatrix.needsUpdate=true;
 for(const c of clouds){c.vx=lerp(c.vx,gust.x*.05,1-Math.exp(-dt*.8));c.ox=(c.ox+c.vx*dt*2)*Math.exp(-dt*.06);c.o.position.set(c.x+c.ox+Math.sin(time*.04+c.k)*c.s*.10,c.y+Math.sin(time*.11+c.k)*1.2,c.z);c.o.rotation.y=Math.atan2(cam.position.x-c.x,cam.position.z-c.z)}}
const stat={};function draw(){haze.draw(R);R.setRenderTarget(main);R.setClearColor(0xeee2c8,1);R.clear();R.render(scene,cam);stat.calls=R.info.render.calls;stat.tris=R.info.render.triangles;if(ONE){R.setRenderTarget(null);R.render(fin.s,ortho)}else{R.setRenderTarget(post);R.render(fin.s,ortho);R.setRenderTarget(null);R.render(fx.s,ortho)}stat.n=(stat.n||0)+1}

let prev=0;
// how often the screen asks for a picture: the shorter waits of late, so one slow frame says nothing
const asks=[];let asked=0,tick=16.7,beat=0;const listen=now=>{if(asked&&now-asked<200)asks.push(now-asked);asked=now;if(asks.length>=24){asks.sort((a,b)=>a-b);tick=asks[6];asks.length=0}};
// paint front to back, so nothing hidden gets painted first: near things, fog, land, Himalaya, sky
scene.children[0].renderOrder=10;himal.renderOrder=20;
// only the clouds ever change place: the rest need not be worked out again for every picture
for(const o of scene.children)if(!clouds.some(c=>c.o===o)){o.updateMatrix();o.updateMatrixWorld(true);o.matrixAutoUpdate=o.matrixWorldAutoUpdate=false}
for(const t of [wa,wb]){R.setRenderTarget(t);R.setClearColor(0,0);R.clear()}size();
if(FIX===null&&!INTRO){prog=clamp(scrollY/range);chase={x:prog,v:0,z:prog};G.jump(prog*LEGS)}   // a refresh keeps your place
// one shadow map for the whole city, drawn once: the painted sun stands still
// The paints (shaders) of everything are sent to be mixed here, all at once, and nobody looks at them until they are ready: a look too early freezes the page, for seconds in Firefox.
{const W=Math.min(coarse?2048:4096,R.capabilities.maxTextureSize),sc=new THREE.OrthographicCamera(),v=new THREE.Vector3(),a=[1e9,1e9,1e9],b=[-1e9,-1e9,-1e9],kept=[],cache={};sc.position.set(340,0,165).addScaledVector(U.uLight.value,1100);sc.lookAt(340,0,165);sc.updateMatrixWorld();
 for(const x of [-110,790])for(const y of [-4,62])for(const z of [-190,520])v.set(x,y,z).applyMatrix4(sc.matrixWorldInverse).toArray().forEach((q,i)=>{a[i]=Math.min(a[i],q);b[i]=Math.max(b[i],q)});Object.assign(sc,{left:a[0],right:b[0],bottom:a[1],top:b[1],near:-b[2],far:-a[2]});sc.updateProjectionMatrix();
 const t=new THREE.WebGLRenderTarget(W,W/2,{format:THREE.RedFormat,depthTexture:Object.assign(new THREE.DepthTexture(W,W/2,THREE.UnsignedIntType),{compareFunction:THREE.LessEqualCompare,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter})});
 const bare=()=>{for(const o of scene.children){kept.push([o,o.material,o.visible]);const k=o.material.uniforms?.uKind?.value;if(o.material.vertexShader!==COMMON+VS||k===3||k===4){o.visible=false;continue}const d=o.material.defines.HOUSE?{HOUSE:1}:{};o.visible=true;o.material=cache[k+'|'+!!d.HOUSE]??=mat(VS,'void main(){gl_FragColor=vec4(1.);}',{side:THREE.DoubleSide,defines:d,uniforms:{uKind:{value:k}}})}},dress=()=>{for(const [o,m,s] of kept.splice(0)){o.material=m;o.visible=s}};
 R.setRenderTarget(t);send();bare();R.compile(scene,sc);dress();R.setRenderTarget(main);for(const a of [fin.s,...(ONE?[]:[fx.s]),sim.s,haze.scene]){await breathe();R.compile(a,ortho)}
 await mixed();await built();
 R.setRenderTarget(t);bare();R.clear();R.render(scene,sc);dress();U.uSM.value.multiplyMatrices(sc.projectionMatrix,sc.matrixWorldInverse);U.uSS.value.set(W,W/2);U.uSh.value=t.depthTexture}
// first what you see first. Places further off are drawn once, unseen and a little at a time, when the valley is already alive, so the first visit to each does not stall
step(.016);draw();const unseen=scene.children.filter(o=>!o.visible||o.frustumCulled),tiny=new THREE.WebGLRenderTarget(1,1);
const ahead=()=>{const t0=performance.now();while(unseen.length&&performance.now()-t0<3){const o=unseen.pop(),v=o.visible,c=o.frustumCulled;o.visible=true;o.frustumCulled=false;R.setRenderTarget(tiny);R.render(o,cam);o.visible=v;o.frustumCulled=c}};
for(const m of oneSided)m.side=THREE.FrontSide;   // which sides are drawn is only a switch on the card, but three.js would make a second shader for it if it knew before the first drawing
await drawn();await tune();
// the colour of the opening soaks straight into this first picture, which holds still until it is in. Firefox tidies its memory once at about that moment, and on a still picture nobody sees it
let may=!go;go?.then(()=>{may=true});if(onFirst())arrT=-.1;if(!INTRO)light();
let half=false,odd=0;
function loop(now){if(!may)return;listen(now);half=coarse&&P.every===1&&!arr&&!fly&&time-lastMove>6&&Math.abs(clamp(scrollY/range)-prog)<.002;if(half&&(odd^=1))return;if(!half&&P.every>1&&++beat%P.every)return;if(born===null){born=now;prev=now}const raw=(now-prev)/1000;prev=now;const dt=Math.min(.05,Math.max(.004,raw));const age=(now-born)/1000;
 if(!lit&&may){smooth=raw<.045?smooth+1:0;if(smooth>5||age>1.2)light()}   // come alive only once frames arrive evenly
 if(P.room&&!fly&&time-lastMove>4){P.rise(now);if(P.level<top){top=P.level;dirty=true}else fit()}if(dirty){dirty=false;size()}step(calm?dt*.35:dt);draw();if(lit)ahead();if(fly&&fly.t>=1){const d=fly.done;fly=null;d()}
 if(half||raw>.2)P.reset();else if(age>.6&&!Q.has('p')){window.__ms=raw*1000;if(P.feed(raw*1000,tick,now))fit()}}
const run=()=>{const on=!held&&!document.hidden;if(on)prev=performance.now();asked=0;P.reset();R.setAnimationLoop(on?loop:null)};run();document.addEventListener('visibilitychange',run);
addEventListener('resize',()=>{if(held){size();dirty=false;draw()}});
async function flyTo(i){const s=i/(STOPS.length-1);light();fly?.done();
  if(calm){await canvas.animate([{opacity:1},{opacity:0}],{duration:125,fill:'forwards'}).finished;scrollTo({top:s*range,behavior:'instant'});prog=s;chase={x:s,v:0,z:s};G.jump(i);step(.016);draw();canvas.getAnimations().forEach(a=>a.cancel());canvas.animate([{opacity:0},{opacity:1}],{duration:125});return}
  return new Promise(done=>{const to={},look={};pathAt(s,to,look);fly={t:0,p0:clamp(prog),c:RC.clone(),l:RT.clone(),lift:Math.min(90,Math.hypot(to.x-RC.x,to.z-RC.z)*.16),done};scrollTo({top:s*range,behavior:'instant'});prog=s;chase={x:s,v:0,z:s};G.jump(i);arr=0})}
window.__dbg={get frames(){return stat.n},setProg:s=>{FIX=s;prog=s},scene,fin,gustLen:()=>Math.hypot(gust.x,gust.z),stat,get arrival(){return arr},get reveal(){return lit?1:0},R,cam,step,draw,get dpr(){return dpr},get pace(){return P},get prog(){return prog},get unseen(){return unseen.length}};document.documentElement.dataset.ready='1';
return {flyTo,hold(on){if(held!==on){held=on;run()}},progress:()=>prog};
}
