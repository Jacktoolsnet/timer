import {test,expect} from '@playwright/test';
test('rank ad needs consent AND open dialog, collapses no-fill, revocation and avoids refresh',async({page})=>{
 let requests=0;
 await page.route('**/api/v1/games/racer/**',r=>r.fulfill({json:{entries:[],ownRun:null}}));
 await page.route('https://pagead2.googlesyndication.com/**',async route=>{
  requests++;
  await route.fulfill({contentType:'application/javascript',body:'window.adsbygoogle={push(){window.adPushes=(window.adPushes||0)+1;}};'});
 });
 await page.goto('/de/jacktools-racer/');
 // Local development never contacts Google; production is tested separately.
 await expect(page.locator('[data-rank-ad]')).toHaveCount(0);expect(requests).toBe(0);
 await page.evaluate(async()=>{
  document.body.innerHTML='<dialog id="fixture" style="width:340px"><button>Close</button><aside id="ad" data-slot="1234567890" hidden style="width:310px;min-height:100px"></aside></dialog>';
  const host=window as any;
  host.__tcfapi=(command:string,_version:number,callback:unknown)=>{if(command==='addEventListener')host.adConsent=callback;};
  const path='/src/lib/rank-ad.ts';const {setupRankAd}=await import(path);
  setupRankAd(document.querySelector('#ad'),document.querySelector('#fixture'));
 });
 const consent=async(grant:boolean)=>page.evaluate(grant=>{
  (window as any).adConsent({cmpStatus:'loaded',eventStatus:'useractioncomplete',tcString:'fixture',listenerId:1,vendor:{consents:{755:grant}},purpose:{consents:{1:grant,3:grant,4:grant}}},true);
 },grant);
 const open=async()=>page.evaluate(()=>document.querySelector<HTMLDialogElement>('#fixture')!.showModal());
 await open();await consent(false);await expect(page.locator('#ad')).toBeHidden();expect(requests).toBe(0);
 await page.evaluate(()=>document.querySelector<HTMLDialogElement>('#fixture')!.close());
 await consent(true);expect(requests).toBe(0); // consent alone cannot request an ad.
 await open();await expect.poll(()=>requests).toBe(1);
 await expect.poll(()=>page.evaluate(()=>(window as any).adPushes)).toBe(1);
 await page.locator('#ad ins').evaluate(el=>{el.style.height='300px';});
 await page.clock.install();await page.clock.fastForward(60000);
 await expect(page.locator('#ad')).toHaveAttribute('data-ad-state','pending');
 await expect(page.locator('#ad')).toBeVisible();
 expect(await page.locator('#ad').evaluate(el=>el.getBoundingClientRect().height)).toBeGreaterThanOrEqual(300);
 await page.locator('#ad ins').evaluate(el=>el.setAttribute('data-ad-status','unfill-optimized'));
 await expect(page.locator('#ad')).toHaveAttribute('data-ad-state','optimized');
 await expect(page.locator('#ad')).toBeVisible();
 await page.locator('#ad ins').evaluate(el=>el.setAttribute('data-ad-status','unfilled'));
 await expect(page.locator('#ad')).toBeHidden();
 await page.locator('#ad ins').evaluate(el=>el.setAttribute('data-ad-status','filled'));
 await expect(page.locator('#ad')).toBeVisible();
 await consent(false);await expect(page.locator('#ad')).toBeHidden();
 await consent(true);await expect(page.locator('#ad')).toBeVisible();
 await page.evaluate(()=>{const dialog=document.querySelector<HTMLDialogElement>('#fixture')!;dialog.close();dialog.showModal();});
 expect(requests).toBe(1);expect(await page.evaluate(()=>(window as any).adPushes)).toBe(1);
});
