import {test,expect} from './fixtures';
test('both production HUD adapters show wake gain, passing gain, fade and cancellation consistently',async({page})=>{
 await page.route('**/draft-hud-fixture/',r=>r.fulfill({contentType:'text/html',body:`<!doctype html><html><body>
 <section id="race"><div id="race-draft-status" hidden><span>Windschatten</span><b id="race-draft-value"></b></div></section>
 <section id="circuit"><div id="circuit-draft-status" hidden><span>Windschatten</span><b id="circuit-draft-value"></b></div></section>
 <script type="module">
 import {createDraft,prepareDraft} from '/src/lib/race-draft.ts';import {updateDraftIndicator} from '/src/lib/draft-indicator.ts';
 const car={id:0,distance:0,offset:0,speed:350/3.6},leader={id:1,distance:40,offset:0,speed:350/3.6},draft=createDraft();
 const paint=()=>{for(const prefix of ['race','circuit'])updateDraftIndicator(document.getElementById(prefix),prefix,draft);};
 window.advance=n=>{for(let i=0;i<n;i++)prepareDraft(car,draft,[leader],1/60,1,0);paint();};
 window.pullOut=()=>{car.offset=3;window.advance(1);};window.brake=()=>{prepareDraft(car,draft,[leader],1/60,1,1);paint();};paint();document.body.dataset.ready='true';
 </script></body></html>`}));
 await page.goto('/draft-hud-fixture/');await expect(page.locator('body')).toHaveAttribute('data-ready','true');
 for(const prefix of ['race','circuit'])await expect(page.locator('#'+prefix+'-draft-status')).toBeHidden();
 await page.evaluate(()=>((window as any).advance)(150));
 for(const prefix of ['race','circuit']){await expect(page.locator('#'+prefix+'-draft-status')).toBeVisible();await expect(page.locator('#'+prefix+'-draft-value')).toHaveText('+4.0 %');}
 await page.evaluate(()=>((window as any).pullOut)());for(const prefix of ['race','circuit'])await expect(page.locator('#'+prefix+'-draft-value')).toHaveText('+8.0 %');
 await page.evaluate(()=>((window as any).advance)(120));
 for(const prefix of ['race','circuit']){const gain=Number((await page.locator('#'+prefix+'-draft-value').textContent())!.replace('+','').replace('%','').trim());expect(gain).toBeGreaterThan(0);expect(gain).toBeLessThan(8);}
 await page.evaluate(()=>((window as any).brake)());for(const prefix of ['race','circuit'])await expect(page.locator('#'+prefix+'-draft-status')).toBeHidden();
});
