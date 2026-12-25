import * as THREE from 'three'; import {COMMON} from './glsl.js'; import {PLACES,STOPS,pathAt,nearest,dayAt,follow,HAND,FINGER,hand,settle,raise,LAND,pulse} from './path.js'; import {frame} from '../frame.js'; import {DOM,HILL,VN,HW,HH,HX,HZ,HZ0} from './dims.js'; import {crew,geometry,fewer,copies,plane,picture} from './parts.js'; import {mistMap} from './mist.js'; import * as QU from './quality.js'; import {FXAAShader} from 'three/addons/shaders/FXAAShader.js';
THREE.ColorManagement.enabled=false;
// Draws the valley into a canvas and follows the page scroll. Rejects when the device cannot draw it.
export async function createWorld({canvas,shown=()=>0,where=async()=>({at:0}),cover=async()=>true,glide=()=>1,soak=false,onWash=()=>{},onDry=()=>{},onPlace=()=>{},onLit=()=>{},onLost=()=>{}}){
const Q=new URLSearchParams(location.search);
let FIX=Q.has('p')?+Q.get('p'):null;
const coarse=matchMedia('(pointer:coarse)').matches||innerWidth<800, calm=matchMedia('(prefers-reduced-motion:reduce)').matches;

// waits, without asking in a way that would hold up the page, until every shader sent off is ready
const mixed=async()=>{const g=R.getContext(),x=g.getExtension('KHR_parallel_shader_compile');if(!x)return drawn();for(const p of R.info.programs)while(!g.getProgramParameter(p.program,x.COMPLETION_STATUS_KHR))await new Promise(r=>setTimeout(r,12))};
// waits until the card has finished everything it was given
const drawn=async()=>{const g=R.getContext(),f=g.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE,0);g.flush();if(f){while(!g.isContextLost()&&g.getSyncParameter(f,g.SYNC_STATUS)!==g.SIGNALED)await new Promise(r=>setTimeout(r,25));g.deleteSync(f)}};
let R;const open=()=>{R=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',stencil:false});canvas.addEventListener('webglcontextlost',()=>{held=true;R.setAnimationLoop(null);onLost()},{once:true});R.outputColorSpace=THREE.LinearSRGBColorSpace;R.autoClear=false};
// the valley is built in short pieces, so a slow phone can still answer a touch in between
let rest=performance.now(),sent=0;const send=()=>{while(sent<scene.children.length)R.compile(scene.children[sent++],cam,scene)},breathe=async()=>{send();if(performance.now()-rest<8)return;await new Promise(r=>{const c=new MessageChannel();c.port1.onmessage=r;c.port2.postMessage(0)});rest=performance.now()};
let held=false;const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(38,1,1.5,7000);
const LEVEL=9;
const lerp=(a,b,t)=>a+(b-a)*t,clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ss=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
const U={uTime:{value:0},uDay:{value:.1},uLight:{value:new THREE.Vector3(.82,.46,.36).normalize()},uNoise:{value:null},uWind:{value:null},uGust:{value:new THREE.Vector3()},uSunDir:{value:new THREE.Vector3(1,0,0)},uClear:{value:new THREE.Vector4(0,0,1,0)},uWC:{value:new THREE.Vector2()},uSh:{value:null},uFog:{value:null},uSM:{value:new THREE.Matrix4()},uSS:{value:new THREE.Vector2(1,1)},uG:{value:null},uO:{value:new THREE.Vector2()}};
const mat=(vs,fs,o={})=>new THREE.ShaderMaterial({uniforms:{...U,...(o.uniforms||{})},vertexShader:COMMON+vs,fragmentShader:'#define PAINT\n'+COMMON+fs,side:o.side??THREE.FrontSide,defines:o.defines||{},depthWrite:o.depthWrite??true,depthTest:o.depthTest??true,transparent:o.transparent??false,alphaToCoverage:o.a2c??false,blending:o.blending??THREE.NormalBlending});
const add=(g,m,x=0,y=0,z=0)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.frustumCulled=false;scene.add(o);return o};

// the card is opened first, so it can mix the paints of what is finished while the rest is still being built
open();R.debug.checkShaderErrors=Q.has('check');
// The shapes, heights and painted pictures are worked out by helpers away from the page (make.js). Here every part of the valley first gets an empty place, so its paint can be mixed at once, and is filled in when its part comes.
const part=crew(coarse),todo=[],blank=(...names)=>{const g=new THREE.BufferGeometry();for(const n of names)g.setAttribute(n,new THREE.BufferAttribute(new Float32Array(0),3));g.boundingSphere=new THREE.Sphere();return g},EMPTY=[blank('position'),blank('position','normal')],empty=m=>EMPTY[m.uniforms.uKind?1:0];   // three.js mixes another paint for a shape without directions, so the empty ones say whether they will have them
// when(name,f): f gets the part. now() fills in everything asked for so far, in short steps
const when=(name,f)=>{todo.push([name,f])},now=()=>{let line=Promise.resolve();return Promise.all(todo.splice(0).map(([name,f])=>part(name).then(d=>line=line.then(async()=>{f(d);await breathe();if(mayInk&&H)await ink()}))))};   // whichever comes first is put in first
// a picture goes to the card at once, and the page lets go of its own copy
const lay=t=>{R.initTexture(t);t.image.data=null};
let mayInk=false,ink;
const solid=(name,m,x=0,y=0,z=0)=>{const o=add(empty(m),m,x,y,z);when(name,d=>{o.geometry=geometry(d)});return o};
const many=(m,tint=true)=>{const o=new THREE.InstancedMesh(empty(m),m,0);if(tint)o.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(0),3);return o};
// ───────── land
let H=null;when('heights',d=>{H=d.H;const t=new THREE.DataTexture(d.h,VN,VN,THREE.RedFormat,THREE.HalfFloatType);t.minFilter=t.magFilter=THREE.LinearFilter;t.needsUpdate=true;uHt.value=t;lay(t)});when('noise',d=>{const t=plane(d.d,256,256);t.wrapS=t.wrapT=THREE.RepeatWrapping;U.uNoise.value=t;lay(t)});
const hAt=(x,z)=>{const u=clamp(x/DOM+.5)*(VN-1.001),v=clamp(z/DOM+.5)*(VN-1.001),i=u|0,j=v|0,f=u-i,g=v-j;return (H[j*VN+i]*(1-f)+H[j*VN+i+1]*f)*(1-g)+(H[(j+1)*VN+i]*(1-f)+H[(j+1)*VN+i+1]*f)*g};
when('mask',d=>{const t=picture(d);U.uG.value=t;lay(t)});
const facing=(name,w,h)=>{const u={value:null};when(name,d=>{const t=plane(d.d,w,h);t.anisotropy=4;u.value=t;lay(t)});return u};
const far=[];const near=(o,x,z,reach,from=0)=>{o.frustumCulled=true;far.push({o,x,z,reach,from});return o};   // drawn only when in view and within reach
const TREES=coarse?150:190,HOUSES=coarse?190:330,TEMPLES=coarse?210:330;   // beyond this a lighter shape stands in
// g: the lighter shape. It stands in the same places and wears the same paint, and only the full one casts a shadow
const swap=(o,g,x,z,reach,at)=>{const l=o.isInstancedMesh?new THREE.InstancedMesh(g,o.material,0):new THREE.Mesh(g,o.material);l.position.copy(o.position);if(o.isInstancedMesh){l.instanceMatrix=o.instanceMatrix;l.instanceColor=o.instanceColor;l.count=o.count;l.boundingSphere=o.boundingSphere}l.renderOrder=o.renderOrder;l.standIn=true;scene.add(l);near(o,x,z,at);near(l,x,z,reach,at);return o},order=z=>3-z/400;
await breathe();
let ground;{const landMat=mat(`varying vec3 vW;void main(){vW=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,`varying vec3 vW;uniform sampler2D uN,uG;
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
 gl_FragColor=vec4(atmos(mist(c,vW),vW),1.);}`,{uniforms:{uN:facing('normals',VN,VN)}});
ground=solid('land',landMat);PLACES.forEach((P,i)=>{near(solid('ground'+i,landMat),...P.at,620).renderOrder=10})}
// Himalaya
await breathe();
let himal;
{himal=solid('himal',mat(`varying vec3 vP;varying vec2 vU;void main(){vP=position;vU=uv;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,`varying vec3 vP;varying vec2 vU;uniform sampler2D uN;
void main(){vec3 vW=mix(cameraPosition*vec3(1.,0.,1.),vP,.48);vec4 t=texture2D(uN,vU);vec3 n=normalize(t.xyz*2.-1.);float g=texture2D(uNoise,vP.xz*.0029).r,g2=texture2D(uNoise,vec2(vP.x*.0062,vW.y*.03)).r;
 float l=dot(n,normalize(vec3(.80,.30,.52)))*.5+.5+(g2-.5)*.16;float lit=smoothstep(.56,.63,l);
 float snow=smoothstep(78.,118.,vW.y+(g-.5)*70.+(n.y-.6)*50.);
 vec3 rock=mix(vec3(.16,.31,.46),vec3(.36,.56,.60),lit);
 vec3 ss_=mix(vec3(.40,.50,.69),vec3(.49,.64,.78),uDay);
 vec3 sl=mix(vec3(.78,.76,.82),vec3(1.,.95,.83),uDay);sl=mix(sl,mix(vec3(1.,.60,.38),vec3(1.,.76,.48),smoothstep(0.,.4,uDay)),smoothstep(mix(190.,120.,smoothstep(0.,.4,uDay)),mix(275.,250.,uDay),vW.y)*(1.-smoothstep(.6,1.,uDay)*.72));
 vec3 c=mix(rock,mix(ss_,sl,lit),snow);
 float st=texture2D(uNoise,vec2(vP.x*.0019+g*.05,vW.y*.016+vP.x*.001)).g;c=mix(c,mix(vec3(.15,.27,.46),c,.35),smoothstep(.62,.80,st)*(1.-lit)*.2);
 c=mix(c,vec3(.16,.26,.45),smoothstep(.44,.30,t.a)*.5);c=mix(c,vec3(1.,.97,.88),smoothstep(.62,.8,t.a)*snow*.6);
 vec3 a=atmos(c,vW);gl_FragColor=vec4(mix(a,c,smoothstep(40.,210.,vW.y)*.42),1.);}`,{uniforms:{uN:facing('himalN',HW,HH)}}))}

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
const uHt={value:null};
const clouds=[];{const F=`varying vec3 vW,vN,vS;uniform sampler2D uHt;float above(vec3 w){vec2 hu=w.xz/1600.+.5;float o=step(0.,hu.x)*step(hu.x,1.)*step(0.,hu.y)*step(hu.y,1.);return mix(30.,w.y-texture2D(uHt,clamp(hu,0.,1.)).r,o);}`;
const V=lift=>`varying vec3 vW,vN,vS;uniform vec2 uO;void main(){vec3 p=position;float far=length(p.xz);p.xz+=uO;float h=fogTop(p.xz);vec2 e=vec2(7.,0.);vN=normalize(vec3(h-fogTop(p.xz+e),7.,h-fogTop(p.xz+e.yx)));vec4 w=windAt(p.xz);vS=w.xyz;
 p.y=h+fogN(p.xz*.7)*16.*smoothstep(300.,900.,far)-smoothstep(1600.,2100.,far)*34.+${lift};vW=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`;
const soft=(vs,fs,dw,u={uHt},side)=>{const m=mat(vs,fs,{transparent:true,depthWrite:dw,uniforms:u,side});m.blending=THREE.CustomBlending;m.blendSrc=THREE.SrcAlphaFactor;m.blendDst=THREE.OneMinusSrcAlphaFactor;m.blendSrcAlpha=THREE.ZeroFactor;m.blendDstAlpha=THREE.OneMinusSrcAlphaFactor;return m};   // the picture's alpha remembers what is not mist, so ink stays off it
await breathe();
solid('fog',soft(V('0.'),F+`void main(){vec3 w=vS;vec2 q=vW.xz-w.xy*.14;float s1=streak(q,1.),s2=streak(q.yx+90.,2.6);
 float l=dot(normalize(vN),normalize(vec3(.74,.52,.30)))*.5+.5;float t=smoothstep(.52,.96,l)*.80+(s1-.5)*.95+(s2-.5)*.30+(vW.y-13.)*.022;
 vec3 c=fogCol(t);float a=smoothstep(-.5,7.,above(vW)+(s1-.5)*9.);a*=1.-smoothstep(.12,.66,w.b+(s1-.5)*.4);float dd=length(vW-cameraPosition);a*=mix(smoothstep(.02,.34,dot(normalize(vN),(cameraPosition-vW)/dd)),1.,smoothstep(260.,620.,dd));gl_FragColor=vec4(atmos(c,vW),a);}`,false));   // rows run north to south and the camera always looks north, so the sheet layers itself back to front
const wi=solid('wisps',soft(V('3.5+fogN(p.xz*1.7+40.)*7.'),F+`void main(){vec3 w=vS;float d=length(vW-cameraPosition);vec2 q=vW.xz*1.2-w.xy*.22+300.;float lod=max(0.,.5*log2(max(dot(dFdx(q),dFdx(q)),dot(dFdy(q),dFdy(q)))+1e-9)+1.2);
 float a=.62*(1.-smoothstep(.05,.45,w.b))*smoothstep(40.,120.,d)*(1.-smoothstep(420.,800.,d))*smoothstep(.03,.2,dot(normalize(vN),(cameraPosition-vW)/d));if(a<.01)discard;a*=smoothstep(.50,.80,streakAt(q,lod));if(a<.01)discard;a*=smoothstep(0.,9.,above(vW));if(a<.01)discard;gl_FragColor=vec4(atmos(fogCol(.95),vW),a);}`,false));wi.renderOrder=6;
// drifting painted clouds: blended, so their edges stay soft and they sink into the mist
await breathe();
const CT=[0,1,2].map(i=>{const u={value:null};when('cloud'+i,d=>{const t=picture(d);t.premultiplyAlpha=false;u.value=t;lay(t)});return u}),cg=new THREE.PlaneGeometry(1,.5);
[[-420,100,-640,330],[330,120,-760,380],[760,150,-820,380],[-700,190,-900,360],[120,270,-1000,220],[1150,170,-900,400],[620,250,-980,260],[-130,30,-130,56],[-190,33,40,62]].forEach((c,i)=>{const o=add(cg,soft(`varying vec2 vU;varying vec3 vW;void main(){vU=uv;vec4 p=modelMatrix*vec4(position,1.);vW=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,`varying vec2 vU;varying vec3 vW;uniform sampler2D uMap;void main(){vec4 t=texture2D(uMap,vU);float a=t.a*smoothstep(-2.,9.,vW.y-fogTop(vW.xz));if(a<.01)discard;vec3 c=t.rgb/max(t.a,.001);c*=mix(mix(vec3(1.02,.76,.73),vec3(.74,.73,.88),smoothstep(.22,.62,vU.y)),vec3(1.04,1.,.94),uDay);gl_FragColor=vec4(mix(c,atmos(c,vW),.8),a);}`,false,{uMap:CT[i%3]},THREE.DoubleSide),c[0],c[1],c[2]);o.renderOrder=5.5;o.scale.set(c[3]*(i%2?1:-1),c[3],1);clouds.push({o,x:c[0],y:c[1],z:c[2],vx:0,ox:0,s:c[3],k:i*1.7})})}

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
const look=name=>{const u={value:null};when(name,d=>{const t=picture(d);t.wrapS=THREE.RepeatWrapping;u.value=t;lay(t)});return u};
await breathe();
solid('stupa',P0,0,HILL,0);
const domeM=kind(0,{defines:{MAP:1},uniforms:{uTurns:{value:3},uMap:look('domeT')}}),eyesM=kind(0,{front:1,defines:{MAP:1},uniforms:{uTurns:{value:1},uMap:look('eyesT')}}),dome=solid('dome',domeM,0,HILL,0),eyes=solid('eyes',eyesM,0,HILL,0);
[[19.5,-10,.86,0],[19.5,10,.86,0],[-16,-15.5,1,0],[-20,9,1,.2]].forEach(([x,z,s,ry],i)=>{const o=solid('hill'+i,P0,x,0,z);o.scale.setScalar(s);o.rotation.y=ry;when('heights',()=>{o.position.y=hAt(x,z)})});
await breathe();
const P1=kind(1);
// the temples out in the valley. raise(name) sets one up and gives back what stands there
const TOWN=[...PLACES.slice(1).map(p=>p.id),'pashupati'],raiseUp=async name=>{const d=await part(name),y=d.y??hAt(d.x,d.z),l=[add(geometry(d.g),d.y==null?P0:P1,d.x,y,d.z)];if(d.s)l[0].scale.setScalar(d.s);else{l[0].renderOrder=order(d.z);swap(l[0],fewer(l[0].geometry,d.f),d.x,d.z,900,TEMPLES);l.push(scene.children.at(-1))}
 if(d.dome)for(const e of [dome,eyes]){const o=add(e.geometry,e.material,d.x,y+d.dome.y,d.z);o.scale.setScalar(d.dome.s);l.push(o)}return l};   // Boudha wears the same dome and eyes
// a crowd of the same thing. late: how many there are and where is only known when the part comes, so for now one empty one has its paint mixed
const crowd=(name,m,cull=false)=>{const o=many(m);o.frustumCulled=cull;scene.add(o);when(name,d=>{o.geometry=geometry(d.g);copies(o,d.k)});return o},late=m=>{R.compile(many(m),cam,scene)},each=(g,m,d)=>{const o=many(m);o.geometry=g;copies(o,d.k);scene.add(o);return o};
crowd('chaityas',P0);{const m=kind(2,{front:1});late(m);when('hilltrees',d=>{const g=geometry(d.g),f=geometry(d.f);for(const a of d.all)swap(each(g,m,a),f,a.x,a.z,1e9,TREES)})}
await breathe();
{const m=kind(2,{front:1});late(m);when('groves',d=>{const f=geometry(d.far),n=d.near?geometry(d.near):f;for(const g of d.all)near(each(g.near?n:f,m,g),g.x,g.z,g.reach).renderOrder=order(g.z)})}
await breathe();
{const M=[kind(0,{defines:{HOUSE:1}}),kind(5,{defines:{HOUSE:1}})];M.forEach(late);when('houses',d=>{const g=d.g.map(geometry),f=d.f.map(geometry);for(const c of d.all){const o=each(g[c.t],M[c.t],c);o.renderOrder=order(c.z);swap(o,f[c.t],c.x,c.z,1e9,HOUSES)}})}
await breathe();
R.compile(new THREE.Mesh(empty(P1),P1),cam,scene);when('water',d=>{add(geometry(d.pond),P0,d.x,d.y,d.z);for(const b of d.bridges){const o=add(geometry(b.g),P1,b.x,1.3,b.z);o.rotation.y=b.ry;o.frustumCulled=true}});
late(P1);when('stalls',d=>{const g=geometry(d.g),f=fewer(g,d.f);for(const a of d.all)swap(each(g,P1,a),f,a.x,a.z,620,TEMPLES)});
{const m=kind(3,{front:1});late(m);when('walkers',d=>{for(const w of d.all){const o=each(geometry(d.g),m,w);o.geometry.setAttribute('aPath',new THREE.InstancedBufferAttribute(w.path,4));near(o,w.x,w.z,230);o.frustumCulled=false}})}
await breathe();
crowd('kites',kind(4));
solid('steps',P0);

// ───────── prayer flags
await breathe();
crowd('flags',mat(`varying vec3 vC,vW,vN;varying vec2 vU;void main(){vU=uv;vC=instanceColor;vec3 o=instanceMatrix[3].xyz;vec4 w=windAt(o.xz);vec3 g=vec3(w.x,0.,w.y)*.030+uGust*.020+vec3(-.16,0.,.10)*(1.+.6*sin(uTime*.7+o.x*.1));
  float k=-position.y;float f=length(g);vec3 p=(instanceMatrix*vec4(position,1.)).xyz;float ph=uTime*(3.+f*5.)+o.x*1.7+o.y*2.3+position.x*3.;
  float wv=sin(ph+k*3.2)*(.10+min(f,1.2)*.20)*k;vec3 zz=normalize(instanceMatrix[2].xyz);p+=min(f,1.5)/max(f,.001)*g*k*1.1;p.y+=k*k*min(f,1.1)*.46;p+=zz*wv;
  vN=normalize(zz+normalize(instanceMatrix[0].xyz)*cos(ph+k*3.2)*.7*k);vW=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
  `varying vec3 vC,vW,vN;varying vec2 vU;void main(){vec3 n=normalize(vN)*(gl_FrontFacing?1.:-1.);float g=texture2D(uNoise,vU*.3+vW.xz*.1).b;vec3 c=vC;vec2 q=abs(vU-.5);float pr=step(.5,fract(vU.y*7.))*step(q.x,.32)*step(q.y,.32)*step(.35,texture2D(uNoise,vU*vec2(.9,.2)+vC.xy).b);c=mix(c,c*.55,pr*.55);
  c*=mix(vec3(.62,.68,.88),vec3(1.06,1.,.92),uDay)*(.80+.28*smoothstep(-.2,.5,dot(n,uLight)+(g-.5)*.3));gl_FragColor=vec4(atmos(c,vW),1.);}`,{side:THREE.DoubleSide}));
{const L=new THREE.LineSegments(EMPTY[0],mat('void main(){gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}','void main(){gl_FragColor=vec4(INK*1.3,1.);}'));L.frustumCulled=false;scene.add(L);when('flags',d=>{L.geometry=new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(d.lines,3))})}

// ───────── butter lamps
await breathe();
{const o=new THREE.Points(EMPTY[0],mat(`attribute float aH;varying float vF;uniform float uPx;void main(){float w=length(windAt(position.xz).xy);vF=(.8+.2*sin(uTime*(7.+aH*5.)+aH*40.))*(1.-.6*smoothstep(8.,60.,w));vec4 v=viewMatrix*vec4(position,1.);gl_PointSize=clamp(uPx*2.6/-v.z,2.,90.);gl_Position=projectionMatrix*v;}`,`varying float vF;void main(){vec2 q=gl_PointCoord-.5;q.y=-q.y;float gl=exp(-dot(q,q)*26.)*.42;float f=smoothstep(.10*(1.-smoothstep(-.12,.26,q.y)),.0,abs(q.x))*step(-.14,q.y)*step(q.y,.26);vec3 c=vec3(1.,.62,.22)*gl+vec3(1.,.86,.5)*f;gl_FragColor=vec4(c*vF*mix(1.2,.10,smoothstep(.25,.85,uDay)),0.);}`,{transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{uPx:{value:900}}}));o.material.blending=THREE.CustomBlending;o.material.blendSrc=THREE.OneFactor;o.material.blendDst=THREE.OneFactor;o.frustumCulled=false;scene.add(o);U.lampPx=o.material.uniforms.uPx;when('lamps',d=>{o.geometry=geometry(d)})}

// ───────── birds
const NB=coarse?46:90,birds=[];birds.mesh=many(mat(`attribute float aP;varying vec3 vW;varying float vB;void main(){vec3 p=position;float x=abs(p.x),gl=smoothstep(-.3,.4,sin(uTime*.6+aP*3.)),t=uTime*10.+aP;float s=sin(t)*gl,s2=sin(t-.9)*gl;p.y+=min(x,.55)*(s*.75+.16)+max(x-.55,0.)*(s2*1.05+.02);p.x*=1.-.16*abs(s);vB=x;vec4 w=instanceMatrix*vec4(p,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,`varying vec3 vW;varying float vB;void main(){vec3 c=mix(mix(vec3(.40,.43,.55),vec3(.60,.62,.68),uDay),vec3(.17,.19,.30),smoothstep(.45,1.1,vB));gl_FragColor=vec4(atmos(c,vW),1.);}`,{side:THREE.DoubleSide}),false);birds.mesh.frustumCulled=false;scene.add(birds.mesh);
when('birds',d=>{const g=geometry(d.g);g.setAttribute('aP',new THREE.InstancedBufferAttribute(d.ph,1));birds.mesh.geometry=g;birds.mesh.instanceMatrix=new THREE.InstancedBufferAttribute(new Float32Array(NB*16),16);birds.mesh.count=NB;for(const b of d.all)birds.push({...b,p:new THREE.Vector3(Math.cos(b.a)*b.r,b.y,Math.sin(b.a)*b.r),v:new THREE.Vector3(),f:new THREE.Vector3()})});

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
let main;const fin=pass(`uniform sampler2D tC,tD,uNoise;uniform vec2 uRes,uView,uFit;uniform float uW,uDay,uTime;   // the picture may fill only part of its sheet: uFit
float z(vec2 u){return textureLod(tD,min(u,uFit-.5/uRes),0.).r;}
void main(){vec4 n=texture2D(uNoise,v*uView/uW/620.);vec4 n2=texture2D(uNoise,v*uView/uW/190.);vec2 at=v*uFit;
 vec2 wob=(n2.rg-.5)*1.1*uW/uRes;vec2 u=at+wob;vec2 p=uW*(.62+.55*n.r)/uRes;float c=z(u),i=max(1.-c,1.2e-4);
 vec2 ex=vec2(p.x,0.),ey=vec2(0.,p.y);float z1=z(u+ex),z2=z(u-ex),z3=z(u+ey),z4=z(u-ey);float e=(abs(z1+z2-2.*c)+abs(z3+z4-2.*c))/i;
 vec2 nu=u;float nz=c;if(z1<nz){nz=z1;nu=u+ex;}if(z2<nz){nz=z2;nu=u-ex;}if(z3<nz){nz=z3;nu=u+ey;}if(z4<nz){nz=z4;nu=u-ey;}float solid=textureLod(tC,nu,0.).a;
 float dist=1.5/i;float ink=smoothstep(.028,.11,e)*(mix(1.,.26,smoothstep(80.,400.,dist))+.16*smoothstep(900.,1500.,dist))*step(c,.99999)*smoothstep(.5,.97,solid);ink*=.62+.5*n2.r;
 vec3 col=textureLod(tC,at,0.).rgb;col=mix(col,mix(vec3(.10,.115,.21),vec3(.24,.33,.50),smoothstep(100.,900.,dist)),clamp(ink,0.,1.)*.86);
 float fibre=(n2.b-.5)*.05+(n.r-.5)*.035;col*=1.+fibre;
 vec2 q=v-.5;col*=1.-dot(q,q)*.20;col=mix(col,col*col*(3.-2.*col),.16);
 gl_FragColor=vec4(col,1.);}`,{tC:{value:null},tD:{value:null},uNoise:U.uNoise,uRes:{value:new THREE.Vector2()},uView:{value:new THREE.Vector2()},uFit:{value:new THREE.Vector2(1,1)},uW:{value:1},uDay:U.uDay,uTime:U.uTime});
// The opening: the picture soaks into the paper from the middle outwards. Where the water has not been, the canvas stays clear and the drawing on the page shows through; ahead of it the paper is damp, at its edge the pigment gathers, and behind it the wash slowly takes its full colour
const SOAK=`uniform float uSoak;uniform sampler2D uNoise;uniform vec2 uSee;void main(){fxaa();if(uSoak>8.)return;vec3 c=gl_FragColor.rgb;vec2 px=v*uSee,k=vec2(max(uSee.x/uSee.y*.62,.4),1.),q=(v-vec2(.5,.42))*k;vec4 n=texture2D(uNoise,px/560.),m=texture2D(uNoise,px/150.);
 float t=uSoak-length(q)/length(k*vec2(.5,.58))*.74-(n.r-.5)*.42-(m.g-.5)*.10,a=smoothstep(0.,.03,t+(m.b-.5)*.03),damp=smoothstep(-.11,0.,t)*.20*(1.-a),rim=exp(-t*t/.0011)*a,full=smoothstep(.02,.44,t+(m.r-.5)*.16);
 vec3 p=vec3(.937,.886,.784);c=mix(p*(.34+.74*c),c,full)*(1.-.34*rim);gl_FragColor=vec4(c*a+vec3(.14,.24,.42)*damp,a+damp);}`;
const fx=pass('uniform vec2 uFit;'+FXAAShader.fragmentShader.replace('void main()','void fxaa()').replace('texture( tex2D, uv )','textureLod( tex2D, uv, 0.0 )').replace('varying vec2 vUv;','').replaceAll('vUv','(v*uFit)')+SOAK,{uSoak:{value:-1},uNoise:U.uNoise,uSee:{value:new THREE.Vector2(1,1)},tDiffuse:{value:null},resolution:{value:new THREE.Vector2()},uFit:fin.u.uFit});let post;
// Sharpness (see quality.js). The sheets are cut once, at the sharpest level in use; a softer level just draws on a smaller part of them, so changing it never makes the picture stop.
const LV=QU.levels(coarse,devicePixelRatio);let top=Q.has('sharp')?LV.reduce((a,x,i)=>Math.abs(x-Q.get('sharp'))<Math.abs(LV[a]-Q.get('sharp'))?i:a,0):QU.first(coarse,LV),P=QU.pace({L:LV,level:top,coarse}),dpr=LV[top],vw=innerWidth,vh=innerHeight,range=1,dirty=false;
function fit(){dpr=LV[P.level];const w=main.width,h=main.height,k=dpr/LV[top],a=Math.round(w*k),b=Math.round(h*k);for(const t of [main,post]){t.viewport.set(0,0,a,b);t.scissor.set(0,0,a,b);t.scissorTest=k<1}fin.u.uView.value.set(a,b);fin.u.uFit.value.set(a/w,b/h);fin.u.uW.value=Math.max(1,dpr*(coarse?.9:1));U.lampPx.value=b/2/Math.tan(cam.fov*Math.PI/360)}
function size(){vw=canvas.clientWidth;vh=canvas.clientHeight;fx.u.uSee.value.set(vw,vh);range=Math.max(1,document.documentElement.scrollHeight-vh);R.setPixelRatio(LV[top]);R.setSize(vw,vh,false);const w=Math.round(vw*LV[top]),h=Math.round(vh*LV[top]);main?.dispose();main?.depthTexture?.dispose();main=new THREE.WebGLRenderTarget(w,h,{samples:coarse||LV[0]>=1.4?0:2,depthTexture:new THREE.DepthTexture(w,h,THREE.UnsignedIntType),stencilBuffer:false});fin.u.tC.value=main.texture;fin.u.tD.value=main.depthTexture;fin.u.uRes.value.set(w,h);post?.dispose();post=new THREE.WebGLRenderTarget(w,h,{depthBuffer:false});fx.u.tDiffuse.value=post.texture;fx.u.resolution.value.set(1/w,1/h);cam.view=null;cam.aspect=vw/vh;cam.fov=cam.aspect<1?lerp(58,40,clamp(cam.aspect)):38;cam.updateProjectionMatrix();fit()}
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
for(const n of ['touchstart','touchend','touchcancel'])addEventListener(n,e=>{down=e.touches.length;if(n==='touchstart'){if(G.at>.01&&G.at<LEGS-.01&&FIX===null&&!fly&&!held&&(page()<.004||page()>LEGS-.004))toPicture();push(true)}},{passive:true});
addEventListener('keydown',e=>{if(/^(Arrow(Up|Down)|Page(Up|Down)|Home|End| )$/.test(e.key))push(false)});
// brings the page to where the picture is. Done when the page is at rest, or when its coasting has run it against an end, where the next swipe would find nothing left to scroll
function toPicture(){scrollTo({top:G.at/LEGS*range,behavior:'instant'});G.landed(page())}
function steer(dt){if(G.step(page(),dt,down>0,prog*LEGS))toPicture()}
// fly: a straight flight from where you are to a stop, with a lift in the middle
let fly=null;const RC=new THREE.Vector3(),RT=new THREE.Vector3();
// the arrival: from further out and earlier in the morning, gliding in to the first place
let arr=0,arrT=0,left=1,lit=false,smooth=0,wake=0;
// for tools/stills.mjs: one frame of a place, framed wider than any screen (see src/frame.js)
const SHOT=Q.has('view')?frame(Q.get('view')==='tall'?.5:2,1,Math.round((FIX??0)*(STOPS.length-1))).span:null,lens=()=>{const [w,u,d]=SHOT,m=Math.max(u,d),full=vh*2*m/(u+d);cam.fov=Math.atan(m)*360/Math.PI;cam.aspect=w/m;U.lampPx.value=vh*dpr/(u+d);cam.setViewOffset(vw,full,0,(m-u)/(2*m)*full,vw,vh)};
// wet: how far the colour has soaked in, 0 to 1. It hurries when you move on, and is simply done when nobody is looking
let wet=0,washed=false;const light=()=>{if(!lit){lit=true;onLit();if(!soak||FIX!==null)dry()}},dry=()=>{if(wet<1||fx.u.uSoak.value<8){wet=1;fx.u.uSoak.value=9;onDry()}},spread=dt=>{if(wet>=1)return;wet+=dt/(fly||G.at>.02&&arr?.5:1.5);if(wet>=1)return dry();fx.u.uSoak.value=-.03+1.5*wet*(.6+.4*wet);if(!washed&&wet>(cam.aspect<1?.54:.42)){washed=true;onWash()}};
// the painting had already come a little nearer when the valley took over: the camera begins with that and gives it back during the flight in
const closer=()=>arr&&lit?1+(glide()-1)*left:1;
function place(){let t=clamp(prog),e=1;pathAt(t,cam.position,T);if(fly){const f=clamp(fly.t);e=f*f*f*(f*(f*6-15)+10);cam.position.lerpVectors(fly.c,cam.position,e);cam.position.y+=Math.sin(Math.PI*e)*fly.lift;T.lerpVectors(fly.l,T,e);t=lerp(fly.p0,t,e)}else if(arr){PV.subVectors(cam.position,T).normalize();cam.position.addScaledVector(PV,130*arr);cam.position.y+=24*arr}RC.copy(cam.position);RT.copy(T);{const n=nearest(fly?(e<.5?fly.p0:prog):prog),p=STOPS[n.i];if(fly)n.d=e<.5?n.d+e*.8:(1-e)*.8;onPlace(n.i,n.d,t);U.uClear.value.set(p.at[0],p.at[1],p.clear||1,p.clear?1-ss(.16,.46,n.d):0)}if(cam.aspect<1)cam.position.lerp(T,-(.12+.10*ss(.20,.42,dayAt(t))*ss(.86,.64,dayAt(t))))
 const d=cam.position.distanceTo(T)*.085;cam.position.y=Math.max(cam.position.y,hAt(cam.position.x,cam.position.z)+3);const right=new THREE.Vector3().subVectors(T,cam.position).cross(cam.up).normalize();cam.position.addScaledVector(right,sm.x*d+Math.sin(time*.13)*d*.18);cam.position.y+=sm.y*d*.45+Math.sin(time*.19)*d*.1;cam.lookAt(T);cam.rotateZ(-sm.x*.012);cam.updateMatrixWorld();if(SHOT)return lens();const z=fly?lerp(fly.z,1,e):closer();if(z!==cam.zoom){cam.zoom=z;cam.updateProjectionMatrix()}const up=Math.round(raise(vh,cam.aspect,t)*vh*4)/4;if(up!==(cam.view?.offsetY||0))cam.setViewOffset(vw,vh,0,up,vw,vh)}
function step(dt){time+=dt*wake;U.uTime.value=time;if(FIX!==null)prog=FIX;if(fly){fly.t+=dt/fly.s}if(FIX===null&&!fly)steer(dt);const tp=FIX??G.at/LEGS;if(arr&&lit&&!SHOT){if(tp>.004)arrT=Math.max(0,arrT);arrT+=dt*(tp>.004?2.4:1)/3.4;const f=clamp(arrT),h=left=1-f*f*(3-2*f);arr=f<1?h*h*h:0}if(FIX===null){chase.x=prog;const w=coarse&&(down||G.easing)?FINGER:HAND;prog=follow(chase,tp,G.easing?settle(chase,tp,w,coarse?LAND:6):w,dt);if(Math.abs(prog-tp)<1e-5)G.easing=false;if(Math.abs(prog-tp)>.002)lastMove=Math.max(lastMove,time-1)}
 // the flight keeps real time however slow the phone is; wind and birds need short steps
 dt=Math.min(dt,.05);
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
const stat={};function draw(){haze.draw(R);R.setRenderTarget(main);R.setClearColor(0xeee2c8,1);R.clear();R.render(scene,cam);stat.calls=R.info.render.calls;stat.tris=R.info.render.triangles;R.setRenderTarget(post);R.render(fin.s,ortho);R.setRenderTarget(null);R.render(fx.s,ortho);stat.n=(stat.n||0)+1}

let prev=0;
// how often the screen asks for a picture: the shorter waits of late, so one slow frame says nothing
const asks=[];let asked=0,tick=16.7,nth=0;const listen=now=>{if(asked&&now-asked<200)asks.push(now-asked);asked=now;if(asks.length>=24){asks.sort((a,b)=>a-b);tick=asks[6];asks.length=0}};
// paint front to back, so nothing hidden gets painted first: near things, fog, land, Himalaya, sky
scene.children[0].renderOrder=10;himal.renderOrder=20;
for(const t of [wa,wb]){R.setRenderTarget(t);R.setClearColor(0,0);R.clear()}size();
// one shadow map for the whole city: the painted sun stands still, so each thing is drawn into it once, when it is there, and stays
const W=Math.min(coarse?2048:4096,R.capabilities.maxTextureSize),sc=new THREE.OrthographicCamera(),shadeT=new THREE.WebGLRenderTarget(W,W/2,{format:THREE.RedFormat,depthTexture:Object.assign(new THREE.DepthTexture(W,W/2,THREE.UnsignedIntType),{compareFunction:THREE.LessEqualCompare,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter})}),shadeM={};
{const v=new THREE.Vector3(),a=[1e9,1e9,1e9],b=[-1e9,-1e9,-1e9];sc.position.set(340,0,165).addScaledVector(U.uLight.value,1100);sc.lookAt(340,0,165);sc.updateMatrixWorld();
 for(const x of [-110,790])for(const y of [-4,62])for(const z of [-190,520])v.set(x,y,z).applyMatrix4(sc.matrixWorldInverse).toArray().forEach((q,i)=>{a[i]=Math.min(a[i],q);b[i]=Math.max(b[i],q)});Object.assign(sc,{left:a[0],right:b[0],bottom:a[1],top:b[1],near:-b[2],far:-a[2]});sc.updateProjectionMatrix();U.uSM.value.multiplyMatrices(sc.projectionMatrix,sc.matrixWorldInverse);U.uSS.value.set(W,W/2)}
const shadePaint=(k,h)=>shadeM[k+'|'+!!h]??=mat(VS,'void main(){gl_FragColor=vec4(1.);}',{side:THREE.DoubleSide,defines:h?{HOUSE:1}:{},uniforms:{uKind:{value:k}}});
// draws one thing into it, in the plain paint of the shadow map. Things that move, and land and sky, cast none
const shade=o=>{const m=o.material,k=m.uniforms?.uKind?.value,s=o.visible;if(o.standIn||m.vertexShader!==COMMON+VS||k===3||k===4)return;o.material=shadePaint(k,m.defines.HOUSE);o.visible=true;R.setRenderTarget(shadeT);R.render(o,sc);o.material=m;o.visible=s};
// The paints (shaders) of everything are sent to be mixed all at once, and nobody looks at them until they are ready: a look too early freezes the page, for seconds in Firefox.
R.setRenderTarget(shadeT);R.clear();for(const [k,h,n] of [[0,0,0],[0,0,1],[1,0,0],[1,0,1],[2,0,1],[0,1,1],[5,1,1]]){await breathe();R.compile(n?many(shadePaint(k,h)):new THREE.Mesh(EMPTY[1],shadePaint(k,h)),sc)}
R.setRenderTarget(main);for(const a of [fin.s,fx.s,sim.s,haze.scene]){await breathe();R.compile(a,ortho)}
// the parts come in and take their places. From the landing the far temples are out of sight: they follow when the valley is alive
// each thing that has come is drawn into the shadow map, and once where nobody looks, so the first real picture has little left to prepare
const tiny=new THREE.WebGLRenderTarget(1,1),inked=new Set(),unseenDraw=o=>{const v=o.visible,c=o.frustumCulled;o.visible=true;o.frustumCulled=false;R.setRenderTarget(tiny);R.render(o,cam);o.visible=v;o.frustumCulled=c};
ink=async()=>{for(const o of [...scene.children])if(!inked.has(o)&&!EMPTY.includes(o.geometry)){inked.add(o);shade(o);if(!o.frustumCulled)unseenDraw(o);await breathe()}};
const paints=mixed().then(()=>{mayInk=true});
await now();const start=prog=FIX??shown(),soon=start>.02?TOWN:cam.aspect>1.2?TOWN.slice(0,1):[];for(const n of soon){await raiseUp(n);await breathe()}
await paints;await mixed();await ink();U.uSh.value=shadeT.depthTexture;
// first what you see first. Places further off are drawn once, unseen and a little at a time, when the valley is already alive, so the first visit to each does not stall
step(.016);draw();const unseen=scene.children.filter(o=>!o.visible||o.frustumCulled);let coming=TOWN.length-soon.length;
const ahead=()=>{const t0=performance.now();while(unseen.length&&performance.now()-t0<3){const o=unseen.pop();if(o.fresh){o.fresh=false;shade(o)}unseenDraw(o)}
 if(!still&&!unseen.length&&!coming){still=true;for(const o of scene.children)if(!clouds.some(c=>c.o===o)){o.updateMatrix();o.updateMatrixWorld(true);o.matrixAutoUpdate=o.matrixWorldAutoUpdate=false}}};   // only the clouds ever change place: the rest need not be worked out again for every picture
let still=false;
(async()=>{for(const n of TOWN.slice(soon.length)){for(const o of await raiseUp(n)){o.fresh=true;unseen.unshift(o)}coming--}part.close()})().catch(onLost);
for(const m of oneSided)m.side=THREE.FrontSide;   // which sides are drawn is only a switch on the card, but three.js would make a second shader for it if it knew before the first drawing
await drawn();await tune();
// The painting on the page is this very frame: the valley begins at that place, at that moment, and stands still until it has faded in over it
const pose=({at,far})=>{prog=FIX??at/LEGS;chase={x:prog,v:0,z:prog};G.jump(prog*LEGS);arr=far&&!calm?1:0;arrT=0;left=1;time=wake=0;lastMove=-99;fresh=true;sm.set(0,0);tilt.set(0,0);gust.set(0,0,0);const h=STOPS[nearest(prog).i];for(const b of birds){b.p.set(h.at[0]+Math.cos(b.a)*b.r,b.y-(h.clear?9:0),h.at[1]+Math.sin(b.a)*b.r);b.v.set(0,0,0)}step(.016);draw()};
// anywhere but on the landing the far temples are in sight, so they must have come first
const whole=async()=>{while(coming||unseen.length){ahead();await new Promise(r=>setTimeout(r,unseen.length?0:12))}};
window.__dbg={get frames(){return stat.n},setProg:s=>{FIX=s;prog=s},scene,fin,gustLen:()=>Math.hypot(gust.x,gust.z),stat,get arrival(){return arr},get reveal(){return lit?1:0},R,cam,step,draw,get dpr(){return dpr},get pace(){return P},get prog(){return prog},get unseen(){return unseen.length+coming}};
if(SHOT||FIX!==null){if(SHOT)await whole();pose({at:0,far:Q.has('arrive')});await drawn();light();if(SHOT){document.documentElement.dataset.ready='1';return {flyTo:async()=>{},hold(){},progress:()=>prog}}}
else for(;;){const s=await where();if(s.at)await whole();if(dirty){dirty=false;size()}pose(s);await drawn();if(!dirty&&await cover(s)&&!dirty)break}
if(!arr)light();
let half=false,odd=0;const beat=pulse();
function loop(now){listen(now);half=coarse&&P.every===1&&!arr&&!fly&&time-lastMove>(P.period<9.5?1.5:6)&&Math.abs(clamp(scrollY/range)-prog)<.002;if(half&&(odd^=1))return;if(!half&&P.every>1&&++nth%P.every)return;if(born===null){born=now;prev=now}const raw=(now-prev)/1000;prev=now;const dt=beat(raw);const age=(now-born)/1000;
 wake=ss(0,1.6,age);
 if(!lit){smooth=raw<.045?smooth+1:0;if(smooth>2||age>1.2)light()}   // come alive only once frames arrive evenly
 if(P.room&&!fly&&time-lastMove>4){P.rise(now);if(P.level<top){top=P.level;dirty=true}else fit()}if(dirty){dirty=false;size()}step(calm?dt*.35:dt);if(lit)spread(dt);draw();if(lit)ahead();if(fly&&fly.t>=1){const d=fly.done;fly=null;d()}
 if(half||raw>.2)P.reset();else if(age>.6&&wet>=1&&!Q.has('p')){window.__ms=raw*1000;if(P.feed(raw*1000,tick,now))fit()}}
const run=()=>{const on=!held&&!document.hidden;if(!on&&lit&&wet<1){dry();draw()}if(on)prev=performance.now();asked=0;P.reset();R.setAnimationLoop(on?loop:null)};run();document.addEventListener('visibilitychange',run);
addEventListener('resize',()=>{if(held){size();dirty=false;draw()}});
async function flyTo(i){const s=i/(STOPS.length-1);light();fly?.done();
  if(calm){await canvas.animate([{opacity:1},{opacity:0}],{duration:125,fill:'forwards'}).finished;scrollTo({top:s*range,behavior:'instant'});prog=s;chase={x:s,v:0,z:s};G.jump(i);step(.016);draw();canvas.getAnimations().forEach(a=>a.cancel());canvas.animate([{opacity:0},{opacity:1}],{duration:125});return}
  return new Promise(done=>{const to={},look={};pathAt(s,to,look);const far=Math.hypot(to.x-RC.x,to.z-RC.z);fly={t:0,z:closer(),s:clamp(.95+far/600,1.1,1.6),p0:clamp(prog),c:RC.clone(),l:RT.clone(),lift:Math.min(90,far*.16),done};scrollTo({top:s*range,behavior:'instant'});prog=s;chase={x:s,v:0,z:s};G.jump(i);arr=0})}
document.documentElement.dataset.ready='1';
return {flyTo,hold(on){if(held!==on){held=on;run()}},progress:()=>prog};
}
