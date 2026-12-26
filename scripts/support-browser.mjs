/** Exercise production footers locally; never allow a remote request. */
import {createServer} from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {createRequire} from 'node:module';
const require=createRequire(new URL('../company/package.json',import.meta.url));
const {chromium}=require('@playwright/test');
const root=resolve(import.meta.dirname,'..');
let dist='';
const types={'.html':'text/html','.js':'application/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2'};
const server=createServer(async(req,res)=>{
 try{
  let path=resolve(dist,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));
  if(!path.startsWith(dist+sep)&&path!==dist)throw Error('outside dist');
  if((await stat(path)).isDirectory())path=resolve(path,'index.html');
  res.writeHead(200,{'Content-Type':types[extname(path)]||'application/octet-stream','Cache-Control':'no-store'});res.end(await readFile(path));
 }catch{res.writeHead(404);res.end('Not found');}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin=`http://127.0.0.1:${server.address().port}`;
const browser=await chromium.launch({headless:true});
const labels={de:'JackTools unterstützen',en:'Support JackTools',es:'Apoyar a JackTools',fr:'Soutenir JackTools'};
let count=0;
try{
 for(const project of (process.env.SUPPORT_PROJECTS||'company timer clock metronome stopwatch breathe relax calculator scenescript lava games barcode sound nulltopic/frontend').split(' ')){
  dist=resolve(root,project,'dist');
  for(const width of [1440,320]){
   const context=await browser.newContext({viewport:{width,height:1000},reducedMotion:'reduce',colorScheme:process.env.SUPPORT_COLOR_SCHEME||'light'});
   const remote=[];
   await context.route('**/*',route=>{
    const url=new URL(route.request().url());
    if(url.origin===origin)return route.continue();
    remote.push(url.href);return route.abort();
   });
   const page=await context.newPage();
   for(const [lang,label] of Object.entries(labels)){
    // Use NullTopic's ungated legal page: never auto-confirm a visitor's age or terms.
    await page.goto(project==='nulltopic/frontend'?`${origin}/impressum/?lang=${lang}`:`${origin}/${lang}/`,{waitUntil:'networkidle'});
    const link=page.locator('.site-footer .jacktools-support');
    if(await link.count()!==1)throw Error(`${project}: missing/duplicate footer button`);
    await link.scrollIntoViewIfNeeded();
    await link.waitFor({state:'visible'});
    if((await link.innerText()).replace('↗','').trim()!==label)throw Error(`${project}/${lang}: wrong label: ${await link.innerText()}`);
    await link.hover();await link.focus();
    if(remote.some(url=>url.includes('buymeacoffee')))throw Error(`${project}: pre-click provider request`);
    const spacing=await link.evaluate(el=>{
     const previous=el.previousElementSibling;
     return previous?.tagName==='P'?el.getBoundingClientRect().top-previous.getBoundingClientRect().bottom:100;
    });
    if(spacing<4)throw Error(`${project}/${lang}: support button crowds the footer description`);
    const box=await link.boundingBox();
    if(!box||box.x<0||box.x+box.width>width+1||box.height<44)throw Error(`${project}/${lang}/${width}: clipped or undersized button ${JSON.stringify(box)}`);
    if(project==='company'&&lang==='de'){
     await page.screenshot({path:`/tmp/support-company-${width}.png`,fullPage:true});
     await page.locator('#ueber-jacktools').screenshot({path:`/tmp/support-about-${width}.png`});
     await page.locator('.site-footer').screenshot({path:`/tmp/support-footer-${width}.png`});
    }
    if(project==='nulltopic/frontend'&&lang==='de')await page.screenshot({path:`/tmp/support-nulltopic-${width}.png`,fullPage:true});
    count++;
   }
   await context.close();
  }
  console.log(`${project}: desktop/mobile, all four languages, no pre-click provider requests`);
 }
 console.log(`${count} production-page checks passed; no external requests allowed.`);
}finally{await browser.close();await new Promise(r=>server.close(r));}
