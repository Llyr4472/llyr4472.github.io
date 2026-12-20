import {PAGES,render,sitemap,llms} from './tools/pages.mjs';
const at=u=>{const p=u.split(/[?#]/)[0];return PAGES.find(x=>x.path===p)?.id};
export default {appType:'mpa',build:{target:'es2022',chunkSizeWarningLimit:900},plugins:[{name:'pages',
  configureServer(s){s.watcher.add('content');s.watcher.on('change',f=>{if(/[\\/]content[\\/]/.test(f))s.ws.send({type:'full-reload'})});s.middlewares.use(async(q,r,next)=>{const id=at(q.url);if(!id||id==='home')return next();r.setHeader('Content-Type','text/html');r.end(await s.transformIndexHtml(q.url,render(id)))});
    // a wrong address gets the lost page here too, as it will on the live site
    return ()=>s.middlewares.use(async(q,r,next)=>{const p=q.url.split(/[?#]/)[0];if(p==='/'||p==='/index.html'||!(q.headers.accept||'').includes('text/html'))return next();r.statusCode=404;r.setHeader('Content-Type','text/html');r.end(await s.transformIndexHtml('/404.html',render('lost')))})},
  transformIndexHtml:{order:'pre',handler:(h,c)=>c.path==='/index.html'?render('home'):h},
  generateBundle:{order:'post',handler(_,b){const css=Object.keys(b).find(f=>f.endsWith('.css'));if(!css)this.error('no stylesheet in the build');
    for(const p of [...PAGES.slice(1),{id:'lost',path:'/404.html'}])this.emitFile({type:'asset',fileName:p.path.slice(1)+(p.path.endsWith('/')?'index.html':''),source:render(p.id,{css:'/'+css})});
    this.emitFile({type:'asset',fileName:'sitemap.xml',source:sitemap()});this.emitFile({type:'asset',fileName:'llms.txt',source:llms()})}}},
  // the home page names the valley's files itself, so they start downloading at once and not one after another
  {name:'ahead',apply:'build',transformIndexHtml:{order:'post',handler:(h,c)=>h.replace('/*world*/',()=>Object.keys(c.bundle||{}).filter(f=>/world-[^/]*\.js$|\.bin$/.test(f)).map(f=>"'/"+f+"'").join())}}]};
