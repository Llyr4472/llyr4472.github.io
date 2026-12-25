import * as THREE from 'three';
let s=7; export const rnd=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296}; export const seed=v=>{s=v}; /* does something without the dice noticing */ export const aside=f=>{const k=s;const r=f();s=k;return r};
export function noiseTex(){ // tileable: r fbm, g ridged, b fine grain, a streaks
  const N=256,d=new Uint8Array(N*N*4); const lat=(n)=>{const a=new Float32Array(n*n);for(let i=0;i<a.length;i++)a[i]=rnd();return (u,v)=>{const x=u*n,y=v*n,i=Math.floor(x),j=Math.floor(y);let f=x-i,g=y-j;f=f*f*(3-2*f);g=g*g*(3-2*g);const A=(p,q)=>a[((q%n+n)%n)*n+((p%n+n)%n)];return (A(i,j)*(1-f)+A(i+1,j)*f)*(1-g)+(A(i,j+1)*(1-f)+A(i+1,j+1)*f)*g}};
  const L=[4,8,16,32,64].map(lat),F=lat(128),S1=lat(96),S2=lat(8);
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){const u=i/N,v=j/N;let f=0,a=.5,r=0;for(const l of L){const q=l(u,v);f+=a*q;r+=a*(1-Math.abs(q*2-1));a*=.5}const k=(j*N+i)*4;d[k]=f/.97*255;d[k+1]=r/.97*255;d[k+2]=(F(u,v)*.6+rnd()*.4)*255;d[k+3]=(S1(u,S2(u,v)*.06)*.8+F(u,v)*.2)*255}
  const t=new THREE.DataTexture(d,N,N);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t}
export const cv=(w,h)=>{const c=typeof document==='undefined'?new OffscreenCanvas(w,h):document.createElement('canvas');c.width=w;c.height=h;return [c,c.getContext('2d',{willReadFrequently:true})]};
const tex=c=>{const t=new THREE.CanvasTexture(c);t.anisotropy=8;return t};
export function eyesTex(){const [c,g]=cv(1024,800);const G=g.createLinearGradient(0,0,0,800);G.addColorStop(0,'#e9bb57');G.addColorStop(.6,'#dca545');G.addColorStop(1,'#c48a31');g.fillStyle=G;g.fillRect(0,0,1024,800);
  g.globalAlpha=.12;for(let i=0;i<220;i++){g.fillStyle=rnd()>.5?'#fff0b8':'#8a5518';g.fillRect(rnd()*1024,rnd()*800,30+rnd()*150,1+rnd()*2)}g.globalAlpha=1;
  g.lineCap='round';g.lineJoin='round';
  for(const m of [1,-1]){g.save();g.translate(512,0);g.scale(m,1);
    // brow: tapering stroke
    g.fillStyle='#1d2c5e';g.beginPath();g.moveTo(58,292);g.bezierCurveTo(130,176,310,150,462,262);g.bezierCurveTo(320,196,150,214,66,306);g.closePath();g.fill();
    // sclera
    const eye=()=>{g.beginPath();g.moveTo(74,432);g.bezierCurveTo(128,398,168,352,262,350);g.bezierCurveTo(346,350,394,402,466,392);g.bezierCurveTo(420,470,330,492,246,480);g.bezierCurveTo(176,472,126,446,74,432);g.closePath()};
    eye();g.fillStyle='#f7eedb';g.fill();g.save();eye();g.clip();
    g.fillStyle='#2b5d9c';g.beginPath();g.arc(276,404,70,0,7);g.fill();g.fillStyle='#10152b';g.beginPath();g.arc(276,398,44,0,7);g.fill();
    g.strokeStyle='#b53a28';g.lineWidth=7;g.beginPath();g.moveTo(74,432);g.bezierCurveTo(126,446,176,472,246,480);g.bezierCurveTo(330,492,420,470,466,392);g.stroke();g.restore();
    // heavy lid
    g.fillStyle='#2a4b8d';g.beginPath();g.moveTo(52,440);g.bezierCurveTo(110,372,168,306,266,306);g.bezierCurveTo(360,306,404,382,484,386);g.bezierCurveTo(400,424,350,408,266,410);g.bezierCurveTo(176,412,124,424,52,440);g.closePath();g.fill();
    g.strokeStyle='#141a33';g.lineWidth=8;g.beginPath();g.moveTo(52,440);g.bezierCurveTo(124,424,176,412,266,410);g.bezierCurveTo(350,408,400,424,484,386);g.stroke();
    g.restore()}
  // the nose: Nepali numeral one, unity
  g.strokeStyle='#1d2c5e';g.lineWidth=22;g.beginPath();g.moveTo(500,562);g.bezierCurveTo(462,526,468,478,510,478);g.bezierCurveTo(555,482,560,526,526,564);g.lineTo(482,612);g.bezierCurveTo(526,648,562,674,538,712);g.stroke();
  // urna
  g.fillStyle='#b5341f';g.beginPath();g.arc(512,238,30,0,7);g.fill();g.fillStyle='#f3d27a';g.beginPath();g.arc(512,238,15,0,7);g.fill();
  g.strokeStyle='#9b3a22';g.lineWidth=16;g.strokeRect(8,8,1008,784);return tex(c)}
export function domeTex(){const [c,g]=cv(1024,256);g.fillStyle='#f3ebda';g.fillRect(0,0,1024,256);
  for(let i=0;i<500;i++){g.globalAlpha=.06;g.fillStyle=rnd()>.5?'#b9a88a':'#ffffff';g.fillRect(rnd()*1024,rnd()*256,2+rnd()*5,20+rnd()*80)}g.globalAlpha=1;
  // saffron water thrown in lotus arcs
  g.strokeStyle='#dfa23c';g.lineCap='round';for(let k=0;k<16;k++){const x=k*64+32;g.globalAlpha=.78;g.lineWidth=6;g.beginPath();g.moveTo(x-32,206);g.bezierCurveTo(x-30,120,x+30,120,x+32,206);g.stroke();g.globalAlpha=.34;g.lineWidth=4;for(const o of [-32,0,32]){g.beginPath();g.moveTo(x+o,200);g.lineTo(x+o+(rnd()-.5)*5,222+rnd()*26);g.stroke()}}g.globalAlpha=1;
  const t=tex(c);t.wrapS=THREE.RepeatWrapping;return t}
export function cloudTex(v){ // thangka cloud: uneven drifting heaps of washed scallops, long streamers beneath
  seed(523+v*131);const W=1024,[c,g]=cv(W,512);g.lineCap='round';
  const [deep,mid,ink]=[['#8fb4c1','#d6e4de','#4b6a86'],['#9cbfac','#dce8d5','#4f7a72'],['#e4b08c','#f7dfc1','#a2664e']][v%3],pale='#fdf7e9';
  const lens=(x0,x1,y,h,f,al=1)=>{g.globalAlpha=al;g.beginPath();g.moveTo(x0,y);g.bezierCurveTo(x0+(x1-x0)*.3,y-h,x0+(x1-x0)*.62,y-h*.9,x1,y+h*.15);g.bezierCurveTo(x0+(x1-x0)*.66,y+h*.8,x0+(x1-x0)*.3,y+h*.75,x0,y);g.fillStyle=f;g.fill();g.globalAlpha=1};
  const hx=[390,480,430][v%3],heaps=[[hx,330,200,150],[hx+190,352,170,96],[hx-190,366,130,66],[hx+370,384,120,44],[hx+70,300,120,130]],base=398,L=[];
  lens(10,820,400,24,mid,.75);lens(260,1014,418,18,pale,.8);
  const roof=x=>{let h=0;for(const [a,,w,t] of heaps){const u=(x-a)/w;if(Math.abs(u)<1)h=Math.max(h,t*1.35*Math.pow(1-u*u,.62))}return h};
  g.fillStyle=mid;g.beginPath();g.moveTo(30,base);for(let x=30;x<1000;x+=6)g.lineTo(x,base-roof(x)*.86);g.lineTo(1000,base);g.fill();
  for(let x=40;x<985;x+=15){const h=roof(x);if(h<12)continue;for(let q=0;q<1;q+=44/Math.max(h,44)){const t=q+rnd()*.10;L.push([x+(rnd()-.5)*24,base-6-h*.84*(1-t),(17+h*.19)*(.62+rnd()*.72)])}}
  L.sort((a,b)=>a[1]-b[1]);const keep=[];for(const s of L)if(!keep.some(k=>Math.hypot(k[0]-s[0],k[1]-s[1])<(k[2]+s[2])*.40))keep.push(s);
  for(const [x,y,r] of keep){const G=g.createRadialGradient(x+r*.12,y+r*.46,r*.1,x,y+r*.10,r*1.08);G.addColorStop(0,pale);G.addColorStop(.55,pale);G.addColorStop(.82,mid);G.addColorStop(1,deep);g.fillStyle=G;g.beginPath();g.arc(x,Math.min(y,base-r*.35),r,0,7);g.fill();
    const Y=Math.min(y,base-r*.35);g.strokeStyle=ink;g.globalAlpha=.5;g.lineWidth=1.9;g.beginPath();g.arc(x,Y,r,Math.PI*(1.04+rnd()*.1),Math.PI*(1.9+rnd()*.1));g.stroke();
    if(r>44&&rnd()>.5){const d=x<hx?1:-1;g.globalAlpha=.32;g.beginPath();for(let a=0;a<=30;a++){const th=-1.57-d*(1.1-a*.15),q=r*(.58-.016*a),X=x+Math.cos(th)*q,Z=Y+r*.1+Math.sin(th)*q;a?g.lineTo(X,Z):g.moveTo(X,Z)}g.stroke()}g.globalAlpha=1}
  lens(90,880,base+2,24,pale);lens(hx-60,1000,base+16,12,mid,.7);
  const t=tex(c);t.premultiplyAlpha=true;return t}
