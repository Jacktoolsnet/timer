/** Production-page regressions; no external connections or real payments. */
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {createRequire} from 'node:module';
import {createRun,serialize,RUN_KEY} from '../games/src/lib/jackdoku-engine.ts';
const require=createRequire(new URL('../company/package.json',import.meta.url)),{chromium}=require('@playwright/test');
const root=resolve(import.meta.dirname,'..');let dist='';
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2'};
const server=createServer(async(req,res)=>{
 try{
  const url=new URL(req.url,'http://localhost');if(url.pathname.startsWith('/api/')){res.writeHead(503,{'Content-Type':'application/json'});res.end('{"error":"offline"}');return;}
  let path=resolve(dist,'.'+decodeURIComponent(url.pathname));if(!path.startsWith(dist+sep)&&path!==dist)throw Error('outside dist');
  if((await stat(path)).isDirectory())path=resolve(path,'index.html');
  res.writeHead(200,{'Content-Type':types[extname(path)]||'application/octet-stream','Cache-Control':'no-store'});res.end(await readFile(path));
 }catch{res.writeHead(404);res.end('Not found');}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin=`http://127.0.0.1:${server.address().port}`;
const browser=await chromium.launch({headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});let checks=0;
const key=project=>`jacktools.${project}.support-reminder.v1`;
const seed=(visits=99,shown=0)=>({version:1,disabled:false,year:new Date().getFullYear(),visits,shown,lastActivity:Date.now()-1800001});
async function setup(project,{width=1280,theme='light',initial=seed(),permission=true,broken=false,fallback=false,extra={}}={}){
 dist=resolve(root,project,'dist');
 const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'}),remote=[];
 await context.route('**/*',route=>{if(new URL(route.request().url()).origin===origin)return route.continue();remote.push(route.request().url());return route.abort();});
 await context.addInitScript(({project,initial,permission,broken,fallback,extra,theme})=>{
  if(!localStorage.getItem('reminder-browser-fixture')){
   localStorage.setItem('reminder-browser-fixture','ready');
   if(permission)localStorage.setItem(`jacktools.${project}.storage-consent.v1`,'yes');
   localStorage.setItem(`jacktools.${project}.support-reminder.v1`,JSON.stringify(initial));
   localStorage.setItem(`jacktools.${project}.appearance.v1`,JSON.stringify({themeMode:theme}));
   for(const [key,value] of Object.entries(extra))localStorage.setItem(key,value);
  }
  if(broken)Storage.prototype.setItem=function(){throw new DOMException('Unavailable','QuotaExceededError');};
  if(fallback)Object.defineProperty(navigator,'locks',{value:undefined});
  Object.defineProperty(window,'devicePixelRatio',{get:()=>.1});
  const now=performance.now.bind(performance);let offset=0;
  performance.now=()=>now()+offset;window.advanceSupportQuietTime=()=>offset+=10000;
 },{project,initial,permission,broken,fallback,extra,theme});
 return {context,remote,page:await context.newPage()};
}
async function state(page,project){return page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key(project));}
async function advance(page){await page.evaluate(()=>window.advanceSupportQuietTime());}
async function waitFor(fn,message){const end=Date.now()+12000;while(Date.now()<end){if(await fn())return;await new Promise(r=>setTimeout(r,80));}throw Error(message);}
async function hint(page){try{await page.locator('#support-reminder').waitFor({state:'visible',timeout:12000});}catch(error){console.error(await page.evaluate(()=>({url:location.href,focus:document.activeElement?.tagName+':'+document.activeElement?.id,details:[...document.querySelectorAll('details[open]')].map(e=>e.id),dialogs:[...document.querySelectorAll('dialog[open],[aria-modal=true]:not([hidden])')].map(e=>e.id),busy:document.documentElement.hasAttribute('data-support-busy'),body:document.body.className,host:document.querySelector('[data-support-reminder]')?.outerHTML.slice(0,180)})));throw error;}}
async function normalPage(page,path='/en/'){
 await page.goto(origin+path,{waitUntil:'networkidle'});
 await page.evaluate(()=>{if(document.activeElement instanceof HTMLElement)document.activeElement.blur();});
}
try{
 // Every actual production bundle initializes the same origin-local logic.
 for(const project of (process.env.SUPPORT_REMINDER_PROJECTS||'company timer clock metronome stopwatch breathe relax calculator lava barcode sound games').split(' ')){
  const {context,page,remote}=await setup(project,{width:320});
  try{
   await normalPage(page);await waitFor(async()=>(await state(page,project)).visits===100,project+': visit missing');
   if(project==='lava'&&await page.locator('#lava-toggle').getAttribute('aria-pressed')==='true')await page.locator('#lava-toggle').click();
   await advance(page);
   if(project==='games'){
    await page.waitForTimeout(2300);assert.equal(await page.locator('#support-reminder').isVisible(),false);assert.equal((await state(page,project)).shown,0);
   }else{
    await hint(page);await waitFor(async()=>(await state(page,project)).shown===100,project+': visibility not persisted');
    assert.ok(await page.locator('#support-reminder-title').evaluate(title=>{const range=document.createRange();range.selectNodeContents(title);const a=range.getBoundingClientRect(),b=document.querySelector('#support-reminder .support-reminder-close').getBoundingClientRect();return a.bottom<=b.top||a.top>=b.bottom||a.right<=b.left||a.left>=b.right;}),project+': heading overlaps close button');
    const countText=await page.locator('#support-reminder-body').innerText();assert.doesNotMatch(countText,/100|visitCount/);
    const box=await page.locator('#support-reminder').boundingBox();assert.ok(box.x>=0&&box.x+box.width<=321,project+': horizontal overflow');
    assert.ok(await page.locator('#support-reminder [data-support-close][autofocus]').evaluate(el=>el===document.activeElement));
    await page.keyboard.press('Escape');assert.equal(await page.locator('#support-reminder').isVisible(),false);
    await page.reload({waitUntil:'networkidle'});await advance(page);await page.waitForTimeout(2200);
    assert.equal((await state(page,project)).visits,100);assert.equal(await page.locator('#support-reminder').isVisible(),false);
   }
   assert.ok(!remote.some(url=>url.includes('buymeacoffee')));checks++;console.log(project+': production integration, mobile, session reuse, no provider connection');
  }finally{await context.close();}
 }
 for(const lang of ['de','en','es','fr']){
  const {context,page}=await setup('company',{width:lang==='de'?1440:320,theme:lang==='fr'?'dark':'light'});
  try{
   await normalPage(page,'/'+lang+'/');await advance(page);await hint(page);
   assert.match(await page.locator('#support-reminder .jacktools-support').getAttribute('href'),/^https:\/\/buymeacoffee.com\/jacktoolsnet$/);
   await page.screenshot({path:`/tmp/support-reminder-${lang}.png`});
   // Keyboard opt-out does not trigger a tool shortcut, is durable and minimal.
   const checkbox=page.locator('#support-reminder input');await checkbox.focus();await page.keyboard.press('Space');
   await waitFor(async()=>(await state(page,'company')).disabled===true,'opt-out not stored');
   assert.deepEqual(await state(page,'company'),{version:1,disabled:true});
   await page.keyboard.press('Escape');await page.reload({waitUntil:'networkidle'});await advance(page);await page.waitForTimeout(2200);
   assert.equal(await page.locator('#support-reminder').isVisible(),false);assert.deepEqual(await state(page,'company'),{version:1,disabled:true});checks++;
  }finally{await context.close();}
 }
 for(const options of [{permission:false},{broken:true},{initial:{version:1,disabled:true}},{initial:{invalid:true}},{initial:seed(99,0),fallback:true}]){
  const {context,page}=await setup('company',options);
  try{
   await normalPage(page);await advance(page);
   if(options.fallback){await hint(page);await page.keyboard.press('Escape');}
   else{await page.waitForTimeout(2300);assert.equal(await page.locator('#support-reminder').isVisible(),false);}
   if(options.permission===false||options.broken)assert.equal((await state(page,'company')).visits,99);
   if(options.initial?.invalid)assert.equal((await state(page,'company')).visits,1);
   checks++;
  }finally{await context.close();}
 }
 // A second threshold appears in a later visit, never again after a reload.
 {
  const {context,page}=await setup('company',{initial:seed(199,100)});
  try{await normalPage(page);await advance(page);await hint(page);await waitFor(async()=>(await state(page,'company')).shown===200,'200 not consumed');assert.equal((await state(page,'company')).visits,200);checks++;}finally{await context.close();}
 }
 // Shared consent events enable counting; withdrawing clears only this feature.
 {
  const {context,page}=await setup('company',{permission:false});
  try{
   await normalPage(page);await advance(page);await page.waitForTimeout(2200);assert.equal((await state(page,'company')).visits,99);
   await page.evaluate(()=>{localStorage.setItem('jacktools.company.storage-consent.v1','yes');document.dispatchEvent(new Event('storage-enabled'));});await advance(page);await hint(page);
   await page.evaluate(()=>{localStorage.removeItem('jacktools.company.storage-consent.v1');document.dispatchEvent(new Event('preferences-cleared'));});
   await page.locator('#support-reminder').waitFor({state:'hidden'});assert.equal(await page.evaluate(()=>localStorage.getItem('jacktools.company.support-reminder.v1')),null);checks++;
  }finally{await context.close();}
 }
 // Actual running controllers, not a fake timer in the reminder itself.
 for(const project of ['timer','stopwatch']){
  const {context,page}=await setup(project);
  try{
   await normalPage(page);const start=page.locator(project==='timer'?'#start':'#toggle-timing');await start.click();
   assert.ok(await page.locator('html').getAttribute('data-support-busy')!==null);await advance(page);await page.waitForTimeout(2300);
   assert.equal(await page.locator('#support-reminder').isVisible(),false);assert.equal((await state(page,project)).shown,0);
   await start.click();assert.equal(await page.locator('html').getAttribute('data-support-busy'),null);await advance(page);await hint(page);await page.keyboard.press('Escape');
   assert.equal(await page.locator('html').getAttribute('data-support-busy'),null);checks++;
  }finally{await context.close();}
 }
 // No reminder while editing or while another modal is open; legal pages defer.
 {
  const {context,page}=await setup('company');
  try{
   await normalPage(page,'/de/privacy/');await advance(page);await page.waitForTimeout(2200);assert.equal(await page.locator('#support-reminder').isVisible(),false);
   await normalPage(page);await page.evaluate(()=>{const input=document.createElement('input');input.id='support-edit-test';document.body.append(input);input.focus();});
   await advance(page);await page.waitForTimeout(2200);assert.equal(await page.locator('#support-reminder').isVisible(),false);
   await page.evaluate(()=>document.querySelector('#support-edit-test').remove());await page.locator('#privacy-open').click();await advance(page);await page.waitForTimeout(2200);assert.equal(await page.locator('#support-reminder').isVisible(),false);
   await page.keyboard.press('Escape');await advance(page);await hint(page);checks++;
  }finally{await context.close();}
 }
 {
  const {context,page}=await setup('company');
  try{
   await normalPage(page);const second=await context.newPage();await normalPage(second);assert.equal((await state(second,'company')).visits,100);
   await Promise.all([advance(page),advance(second)]);await waitFor(async()=>await page.locator('#support-reminder').isVisible()||await second.locator('#support-reminder').isVisible(),'cross-tab presentation missing');await waitFor(async()=>(await state(second,'company')).shown===100,'cross-tab mark');
   assert.equal(Number(await page.locator('#support-reminder').isVisible())+Number(await second.locator('#support-reminder').isVisible()),1);checks++;
  }finally{await context.close();}
 }
 // Hidden pages do not count visits; a real visibility transition can start one.
 {
  const {context,page}=await setup('company');
  try{
   await context.addInitScript(()=>{window.supportHidden=true;Object.defineProperty(document,'hidden',{get:()=>window.supportHidden});});
   await normalPage(page);await advance(page);await page.waitForTimeout(2200);assert.equal((await state(page,'company')).visits,99);assert.equal(await page.locator('#support-reminder').isVisible(),false);
   await page.evaluate(()=>{window.supportHidden=false;document.dispatchEvent(new Event('visibilitychange'));});await advance(page);await hint(page);assert.equal((await state(page,'company')).visits,100);
   await page.setViewportSize({width:568,height:320});await page.locator('#support-reminder [data-support-close][autofocus]').scrollIntoViewIfNeeded();
   assert.ok(await page.locator('#support-reminder').evaluate(el=>el.clientHeight<=292));assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await page.keyboard.press('Escape');checks++;
  }finally{await context.close();}
 }
 // A regular game-over block must not consume a pending milestone by itself.
 {
  const run=createRun('easy',4371),last=run.givens.findIndex(v=>!v);run.values=[...run.solution];run.values[last]=0;
  const {context,page}=await setup('games',{width:390,extra:{[RUN_KEY]:serialize(run),'jacktools.jackdoku.settings.v1':JSON.stringify({sound:false,music:false})}});
  try{
   await normalPage(page,'/de/jackdoku/');for(const input of await page.locator('#doku-entry input[type=checkbox]').all())await input.check();await page.locator('#doku-confirm').click();
   await page.locator('#doku-start').click();await advance(page);await page.waitForTimeout(2200);assert.equal(await page.locator('#support-reminder').isVisible(),false);assert.equal((await state(page,'games')).shown,0);
   await page.locator(`[data-cell="${last}"]`).click();await page.keyboard.press(String(run.solution[last]));await page.locator('#doku-result').waitFor({state:'visible'});
   const block=page.locator('#doku-result [data-game-result-support]');assert.equal(await block.getAttribute('data-support-milestone'),null);assert.equal((await state(page,'games')).shown,0);
   await advance(page);await waitFor(async()=>await block.getAttribute('data-support-milestone')==='100','game milestone missing');
   await waitFor(async()=>(await state(page,'games')).shown===100,'game milestone not marked');assert.equal(await page.locator('#support-reminder').isVisible(),false);
   assert.equal(await page.locator('#doku-result button').count(),2);await page.screenshot({path:'/tmp/support-reminder-games.png'});
   await block.locator('input').check();await waitFor(async()=>(await state(page,'games')).disabled===true,'game opt-out missing');
   await page.locator('#doku-again').click();assert.equal(await block.isVisible(),false);checks++;
  }finally{await context.close();}
 }
 console.log(`${checks} production-browser scenarios passed.`);
}finally{await browser.close();await new Promise(r=>server.close(r));}
