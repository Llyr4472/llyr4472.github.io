import {gzipSync} from 'node:zlib';
// The painting must lie where the camera sees it: the same view angle and the same lift as the valley uses.
import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {frame} from '../src/frame.js';import {raise} from '../src/world/path.js';
const rad=Math.PI/180;
test('a painting covers every ordinary screen without being stretched',()=>{for(const [w,h] of [[360,640],[390,844],[412,915],[768,1024],[1280,720],[1440,810],[1920,1080],[1536,730]])for(const i of [0,3]){const f=frame(w,h,i);assert.ok(f.exact,w+'x'+h);assert.ok(f.x<=0&&f.y<=0&&f.x+f.w>=w&&f.y+f.h>=h,JSON.stringify(f))}
  for(const [w,h] of [[2560,900],[900,1000],[320,900]])for(const i of [0,3]){const f=frame(w,h,i);assert.ok(f.x<=.01&&f.y<=.01&&f.x+f.w>=w-.01&&f.y+f.h>=h-.01,'odd screens are still covered')}});
test('it is framed with the view angle and the lift of the valley',()=>{for(const [w,h] of [[360,640],[390,844],[768,1024]])for(const i of [0,1,6]){const f=frame(w,h,i),a=w/h,P=h/2/Math.tan((58-18*a)*rad/2);assert.ok(Math.abs(f.w/2/f.span[0]-P)<1e-6);const middle=f.y+f.span[1]*P;assert.ok(Math.abs(h/2-middle-raise(h,a,i/6)*h)<.2,'lift '+(h/2-middle))}
  const f=frame(1440,810,2);assert.ok(Math.abs(f.w/2/f.span[0]-405/Math.tan(19*rad))<1e-6);
  assert.match(readFileSync('src/world/index.js','utf8'),/cam\.fov=cam\.aspect<1\?lerp\(58,40,clamp\(cam\.aspect\)\):38/,'the view angle in the valley changed: change src/frame.js too')});
test('every place has its ink drawing, light enough to come at once, and the crest is in the page',()=>{for(const n of ['arrive','rest','swayambhu','durbar','patan','nyatapola','boudha','dharahara'])for(const k of ['','-tall']){const d=readFileSync('public/line/'+n+k+'.svg'),s=gzipSync(d).length;assert.ok(s>4e3&&s<16e3,n+k+' '+s);assert.match(d.toString(),/^<svg [^>]*viewBox="0 0 \d+ \d+"/)}
  const K=JSON.parse(readFileSync('tools/crest.json','utf8'));for(const k of ['wide','tall'])assert.ok(K[k].d.startsWith('M0 ')&&K[k].d.length>200&&K[k].d.length<1500,k)});
