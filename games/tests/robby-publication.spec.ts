import {test,expect} from './fixtures';
async function setup(page:import('@playwright/test').Page,onSubmit:(n:number)=>number=()=>201){
 let submissions=0;
 await page.emulateMedia({reducedMotion:'reduce'});
 // Publication tests exercise the real engine/UI, not high-resolution rendering.
 await page.addInitScript(()=>Object.defineProperty(window,'devicePixelRatio',{get:()=>.1}));
 await page.route('**/*',r=>['127.0.0.1','localhost'].includes(new URL(r.request().url()).hostname)?r.continue():r.abort());
 await page.route('**/api/v1/games/robby/**',r=>{
  const path=new URL(r.request().url()).pathname,body=r.request().postDataJSON();
  if(path.includes('/tickets/'))return r.fulfill({json:{ticket:'a'.repeat(64)}});
  if(path.includes('/runs/')){const status=onSubmit(++submissions);return r.fulfill({status,json:status===201?{runId:'aaaaaaaa-0000-0000-0000-000000000001'}:{error:'unavailable'}});}
  if(path.includes('/preview/'))return r.fulfill({json:{rank:1,entries:[{rank:1,isOwn:true,points:body.points,steps:body.steps,elapsedMs:body.elapsedMs}]}});
  return r.fulfill({json:{entries:[],ownRun:null}});
 });
 await page.route('**/src/lib/robby-engine.ts*',async r=>{
  const response=await r.fetch(),source=await response.text();
  await r.fulfill({response,body:source.replace(/export function robbyLevelRows\(/,'function originalLevelRows(')+`\nexport function robbyLevelRows(){return ['############','#RhhhhhhhhE#','############'];}\n`});
 });
 await page.goto('/de/jacktools-robby-quest/',{waitUntil:'domcontentloaded'});
 await expect(page.locator('#robby-shell')).toHaveAttribute('data-state','ready',{timeout:45000});
 await expect(page.locator('#robby-entry')).toBeHidden();
 await page.locator('#robby-start').click();
 return ()=>submissions;
}
async function drive(page:import('@playwright/test').Page){
 await expect(page.locator('#robby-shell')).toHaveAttribute('data-state','playing',{timeout:30000});await page.locator('#robby-stage').focus();await page.keyboard.down('ArrowRight');
}
async function mode(page:import('@playwright/test').Page,value:string){
 await page.locator('#robby-pause').click();await page.locator('.robby-menu [data-robby-board-open]').click();if(!await page.locator('.robby-board-settings').evaluate(el=>(el as HTMLDetailsElement).open))await page.locator('.robby-board-settings summary').click();await page.locator(`#robby-board [data-publication-value="${value}"]`).click();await page.locator('#robby-board-back').click();await page.locator('#robby-start').click();
}
test('backend lost during a level: continue automatically without ever opening the publication question',async({page})=>{
 test.setTimeout(150000);const count=await setup(page);let previews=0;
 // The run obtained a ticket at startup, but the backend is offline by the
 // time it finishes. A stale successful ticket must not trigger the question.
 await page.route('**/api/v1/games/robby/preview/',r=>{previews++;return r.fulfill({status:503,json:{error:'unavailable'}});});
 await page.evaluate(()=>{
  const shell=document.querySelector<HTMLElement>('#robby-shell')!,dialog=document.querySelector<HTMLDialogElement>('#robby-publish-dialog')!;
  shell.dataset.offerOpens='0';const show=dialog.showModal.bind(dialog);
  dialog.showModal=()=>{shell.dataset.offerOpens=String(Number(shell.dataset.offerOpens)+1);show();};
 });
 await drive(page);await expect(page.locator('#robby-shell')).toHaveAttribute('data-level','2',{timeout:60000});await page.keyboard.up('ArrowRight');
 await expect(page.locator('#robby-publish-dialog')).toBeHidden();await expect(page.locator('#robby-shell')).toHaveAttribute('data-offer-opens','0');
 expect(previews).toBe(1);expect(count()).toBe(0);
 await page.locator('#robby-pause').click();await expect(page.locator('#robby-shell')).toHaveAttribute('data-state','paused');
 await expect(page.locator('[data-robby-pending]').first()).toHaveText('1');await expect(page.locator('[data-robby-publication]').first()).toHaveAttribute('data-value','ask');
});
test('publish prompt remembers yes/no only for the open session, remains editable and works on touch screens',async({page},info)=>{
 test.setTimeout(240000);const count=await setup(page);
 await drive(page);await expect(page.locator('#robby-publish-dialog')).toBeVisible({timeout:30000});await page.keyboard.up('ArrowRight');
 const tick=await page.locator('#robby-shell').getAttribute('data-tick');await page.waitForTimeout(300);await expect(page.locator('#robby-shell')).toHaveAttribute('data-tick',tick!);expect(count()).toBe(0);
 await expect(page.locator('#robby-publish-remember')).not.toBeChecked();await expect(page.locator('#robby-publish-rank')).toContainText('#1');
 expect(await page.locator('#robby-publish-dialog').evaluate(el=>el.scrollWidth>el.clientWidth+1)).toBe(false);
 await page.screenshot({path:info.outputPath('publish-completed-level.png'),animations:'disabled'});
 await page.locator('#robby-publish-remember').check();await page.locator('#robby-publish-yes').click();await expect(page.locator('#robby-shell')).toHaveAttribute('data-level','2');expect(count()).toBe(1);
 await drive(page);await expect(page.locator('#robby-shell')).toHaveAttribute('data-level','3',{timeout:30000});await page.keyboard.up('ArrowRight');await expect.poll(count).toBe(2);await expect(page.locator('#robby-publish-dialog')).toBeHidden();
 await expect(page.locator('#robby-shell')).toHaveAttribute('data-state','playing',{timeout:30000});await mode(page,'never');await drive(page);await expect(page.locator('#robby-shell')).toHaveAttribute('data-level','4',{timeout:30000});await page.keyboard.up('ArrowRight');expect(count()).toBe(2);
 await expect(page.locator('#robby-shell')).toHaveAttribute('data-state','playing',{timeout:30000});await mode(page,'ask');await drive(page);await expect(page.locator('#robby-publish-dialog')).toBeVisible({timeout:30000});await page.keyboard.up('ArrowRight');
 await page.locator('#robby-publish-remember').check();await page.locator('#robby-publish-skip').click();await expect(page.locator('#robby-shell')).toHaveAttribute('data-level','5');
 await drive(page);await expect(page.locator('#robby-shell')).toHaveAttribute('data-level','6',{timeout:30000});await page.keyboard.up('ArrowRight');expect(count()).toBe(2);await page.locator('#robby-pause').click();
 await expect(page.locator('[data-robby-publication]').first()).toHaveAttribute('data-value','never');
 await page.reload({waitUntil:'domcontentloaded'});await expect(page.locator('#robby-shell')).toHaveAttribute('data-state','ready',{timeout:45000});await expect(page.locator('[data-robby-publication]').first()).toHaveAttribute('data-value','ask');
});
test('failed publication offers retry, auto-publish failures restore asking and never block the next level',async({page},info)=>{
 test.skip(info.project.name!=='desktop','Network failure flow');test.setTimeout(180000);const count=await setup(page,n=>n===1||n===3?503:201);
 await drive(page);await expect(page.locator('#robby-publish-dialog')).toBeVisible({timeout:30000});await page.keyboard.up('ArrowRight');await page.locator('#robby-publish-remember').check();await page.locator('#robby-publish-yes').click();
 await expect(page.locator('#robby-publish-status')).toContainText('erneut');await expect(page.locator('#robby-shell')).toHaveAttribute('data-level','1');await expect(page.locator('#robby-publish-skip')).toBeEnabled();
 await page.locator('#robby-publish-yes').click();await expect(page.locator('#robby-shell')).toHaveAttribute('data-level','2');await drive(page);await expect(page.locator('#robby-shell')).toHaveAttribute('data-level','3',{timeout:30000});await page.keyboard.up('ArrowRight');await expect.poll(count).toBe(3);
 await expect(page.locator('[data-robby-publication]').first()).toHaveAttribute('data-value','ask');await expect(page.locator('#robby-auto-publish-status')).toContainText('fehlgeschlagen');
 await drive(page);await expect(page.locator('#robby-publish-dialog')).toBeVisible({timeout:30000});await page.keyboard.up('ArrowRight');await page.keyboard.press('Escape');await expect(page.locator('#robby-shell')).toHaveAttribute('data-level','4');expect(count()).toBe(3);
});
