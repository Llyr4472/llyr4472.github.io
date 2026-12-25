// Tiny static server for the already-built scene in dist/. No dependencies, no build step.
import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import os from 'node:os';import zlib from 'node:zlib';import {fileURLToPath} from 'node:url';import {exec} from 'node:child_process';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../dist'),port=+(process.argv.find(a=>a.startsWith('--port='))||'=4472').split('=')[1];
const type={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.bin':'application/octet-stream','.css':'text/css','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2','.jpg':'image/jpeg','.png':'image/png','.pdf':'application/pdf','.ico':'image/x-icon','.xml':'application/xml','.txt':'text/plain; charset=utf-8'};
const s=http.createServer((q,r)=>{let f;try{f=path.resolve(root,'.'+decodeURIComponent(q.url.split('?')[0]))}catch{r.writeHead(400);return r.end()}
 if(/\/(\?|$)/.test(q.url))f=path.join(f,'index.html');if(!f.startsWith(root+path.sep)){r.writeHead(403);return r.end()}
 fs.readFile(f,(e,b)=>{if(e){r.writeHead(404,{'content-type':type['.html']});return fs.readFile(path.join(root,'404.html'),(_,p)=>r.end(p||'not found'))}const h={'content-type':type[path.extname(f)]||'application/octet-stream','cache-control':/[\\/]assets[\\/].+-[\w-]{8}\.\w+$/.test(f)?'max-age=14400':'no-cache'}   // files whose name changes with their content may be kept, as on the live site: the helpers ask for the same ones several times
  ;
  if(/gzip/.test(q.headers['accept-encoding']||'')){h['content-encoding']='gzip';b=zlib.gzipSync(b)}r.writeHead(200,h);r.end(b)})});
s.on('error',e=>{console.log(e.code==='EADDRINUSE'?'It is already running in another window. Open http://localhost:'+port:e.message);process.exitCode=1});
s.listen(port,'0.0.0.0',()=>{const ip=Object.entries(os.networkInterfaces()).filter(([n])=>/wi-?fi|wlan/i.test(n)).flatMap(([,a])=>a).find(a=>a.family==='IPv4')?.address;
 console.log('\n  Kathmandu is running. Keep this window open.\n\n  This laptop:        http://localhost:'+port+(ip?'\n  Phone, same Wi-Fi:  http://'+ip+':'+port:'')+'\n\n  Close this window to stop.\n');
 if(process.argv.includes('--open'))exec('start "" http://localhost:'+port)});
