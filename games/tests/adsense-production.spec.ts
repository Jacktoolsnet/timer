import {test,expect} from '@playwright/test';
import {createServer,type Server} from 'node:http';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {extname,resolve,sep} from 'node:path';
let server:Server,base='';
// Exercise the real compiled production pages, never the deliberately offline dev variant.
test.beforeAll(async()=>{
 const root=fileURLToPath(new URL('../dist/',import.meta.url));
 server=createServer(async(req,res)=>{
  const path=new URL(req.url||'/', 'http://local').pathname;
  const file=resolve(root,'.'+decodeURIComponent(path)+(path.endsWith('/')?'index.html':''));
  if(!file.startsWith(root.endsWith(sep)?root:root+sep)){res.writeHead(403).end();return;}
  try{const data=await readFile(file);const type=({'.html':'text/html','.js':'application/javascript','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2'} as Record<string,string>)[extname(file)]||'application/octet-stream';res.writeHead(200,{'Content-Type':type});res.end(data);}catch{res.writeHead(404).end();}
 });
 await new Promise<void>(r=>server.listen(0,'127.0.0.1',r));const address=server.address();base='http://127.0.0.1:'+((address&&typeof address!=='string')?address.port:0);
});
test.afterAll(async()=>{server.closeAllConnections();await new Promise<void>(r=>server.close(()=>r()));});
async function mockGoogle(page:import('@playwright/test').Page,cmp=true){
 await page.route('**/api/v1/games/racer/**',r=>r.fulfill({headers:{'Access-Control-Allow-Origin':'*'},json:{entries:[],ownRun:null}}));
 await page.route('https://pagead2.googlesyndication.com/**',r=>r.fulfill({contentType:'application/javascript',body:`
 window.googleLoads=(window.googleLoads||0)+1;window.adPushes=0;
 window.adsbygoogle={push(){window.adPushes++;}};
 ${cmp?"window.__tcfapi=(command,version,callback)=>{if(command==='addEventListener')window.cmpCallback=callback;};":''}
 `}));
}
async function consent(page:import('@playwright/test').Page,grant:boolean){
 await expect.poll(()=>page.evaluate(()=>typeof (window as any).cmpCallback)).toBe('function');
 await page.evaluate(grant=>(window as any).cmpCallback({cmpStatus:'loaded',eventStatus:'useractioncomplete',tcString:'test-only',listenerId:1,vendor:{consents:{755:grant}},purpose:{consents:{1:grant,3:grant,4:grant}}},true),grant);
}
test('production catalogue bootstraps Google CMP but only requests with consent and preserves delivery layout',async({page})=>{
 await mockGoogle(page);await page.goto(base+'/de/');const ad=page.locator('[data-catalog-ad]');
 await expect(page.locator('script[src*="pagead2.googlesyndication.com"]')).toHaveCount(1);
 await expect(ad).toHaveAttribute('data-slot','4560273012');await expect(ad).toBeHidden();await expect(ad.locator('ins')).toHaveCount(0);
 await consent(page,false);expect(await page.evaluate(()=>(window as any).adPushes)).toBe(0);
 await consent(page,true);await expect(ad.locator('ins')).toHaveCount(1);expect(await page.evaluate(()=>(window as any).adPushes)).toBe(1);
 await expect(ad).toHaveAttribute('data-ad-state','pending');expect((await ad.boundingBox())!.height).toBeGreaterThanOrEqual(100);
 await ad.locator('ins').evaluate(el=>el.setAttribute('data-ad-status','filled'));await expect(ad).toHaveAttribute('data-ad-state','filled');await expect(ad.getByText('Werbung',{exact:true})).toBeVisible();
 await consent(page,false);await expect(ad).toBeHidden();await consent(page,true);await expect(ad).toBeVisible();
 expect(await page.evaluate(()=>(window as any).adPushes)).toBe(1);
 await ad.locator('ins').evaluate(el=>el.setAttribute('data-ad-status','unfill-optimized'));await expect(ad).toHaveAttribute('data-ad-state','optimized');await expect(ad).toBeVisible();await consent(page,true);await expect(ad).toBeVisible();
 await ad.locator('ins').evaluate(el=>el.setAttribute('data-ad-status','unfilled'));await expect(ad).toBeHidden();
});
test('production remains empty without CMP, Google delivery or an approval signal',async({page})=>{
 await mockGoogle(page,false);await page.goto(base+'/de/');await expect(page.locator('[data-catalog-ad]')).toBeHidden();
 await expect.poll(()=>page.evaluate(()=>(window as any).googleLoads)).toBe(1);
 await page.waitForTimeout(1200);expect(await page.evaluate(()=>(window as any).adPushes)).toBe(0);await expect(page.locator('ins.adsbygoogle')).toHaveCount(0);
});
test('production result ad additionally requires an open result dialog and never refreshes on reopen',async({page})=>{
 test.setTimeout(90000);await page.emulateMedia({reducedMotion:'reduce'});await mockGoogle(page);await page.goto(base+'/de/jacktools-racer/');
 const ad=page.locator('[data-rank-ad]');await expect(ad).toHaveCount(1);await consent(page,true);
 expect(await page.evaluate(()=>(window as any).adPushes)).toBe(0);await expect(ad).toBeHidden();
 // Test-only dialog control, no production hooks or actual race submissions.
 await page.evaluate(()=>{document.querySelector<HTMLDialogElement>('#race-entry-dialog')?.close();document.querySelector<HTMLDialogElement>('#race-rank-dialog')!.showModal();});
 await expect(ad.locator('ins')).toHaveCount(1);await expect(ad).toHaveAttribute('data-ad-state','pending');expect((await ad.boundingBox())!.height).toBeGreaterThanOrEqual(100);
 await ad.locator('ins').evaluate(el=>el.setAttribute('data-ad-status','unfilled'));await expect(ad).toBeHidden();
 await ad.locator('ins').evaluate(el=>el.setAttribute('data-ad-status','filled'));await expect(ad).toBeVisible();
 await consent(page,false);await expect(ad).toBeHidden();await consent(page,true);await expect(ad).toBeVisible();
 await page.evaluate(()=>{const d=document.querySelector<HTMLDialogElement>('#race-rank-dialog')!;d.close();d.showModal();});
 expect(await page.evaluate(()=>(window as any).googleLoads)).toBe(1);expect(await page.evaluate(()=>(window as any).adPushes)).toBe(1);
});
test('production legal notices reflect active integration without themselves loading Google',async({page})=>{
 await mockGoogle(page);
 for(const route of ['privacy','jacktools-racer-privacy']){
  await page.goto(base+'/de/'+route+'/');await expect(page.locator('.legal-page')).toContainText('Wir verwenden Google AdSense von Google Ireland Limited');
  await expect(page.locator('script[src*="googlesyndication"]')).toHaveCount(0);
 }
});

test('pending production ads remain measurable without timeout and accept late fill',async({page})=>{
 await page.clock.install();await mockGoogle(page);await page.goto(base+'/de/');await consent(page,true);
 const ad=page.locator('[data-catalog-ad]');await expect(ad).toHaveAttribute('data-ad-state','pending');
 await ad.locator('ins').evaluate(el=>{el.style.height='600px';});
 await page.clock.fastForward(60000);await expect(ad).toBeVisible();await expect(ad).toHaveAttribute('data-ad-state','pending');
 expect((await ad.boundingBox())!.height).toBeGreaterThanOrEqual(600);
 expect(await ad.evaluate(el=>getComputedStyle(el).overflow)).not.toBe('hidden');
 await ad.locator('ins').evaluate(el=>el.setAttribute('data-ad-status','filled'));await expect(ad).toBeVisible();await expect(ad).toHaveAttribute('data-ad-state','filled');
 expect(await page.evaluate(()=>(window as any).adPushes)).toBe(1);
});
