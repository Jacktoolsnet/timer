import {test,expect,type Page} from '@playwright/test';

const result={points:800,steps:80,elapsedMs:18000};
const preview={rank:1,entries:[{...result,rank:1,isOwn:true}]};
async function menu(page:Page){
 // Exercise the real menu and its real markup without creating a WebGL scene.
 // Full level-transition coverage lives in robby-publication.spec.ts.
 await page.route('**/src/scripts/robby.ts*',r=>r.abort());
 await page.goto('/de/jacktools-robby-quest/',{waitUntil:'domcontentloaded'});
 await page.evaluate(async()=>{
  const module='/src/scripts/robby-leaderboard-menu.ts',copy='/src/lib/robby-board-copy.ts';
  const {createRobbyLeaderboardMenu}=await import(module),{robbyBoardCopy}=await import(copy);
  const shell=document.querySelector<HTMLElement>('#robby-shell')!,dialog=document.querySelector<HTMLDialogElement>('#robby-publish-dialog')!;
  shell.dataset.offerOpens='0';shell.dataset.offerState='waiting';
  const show=dialog.showModal.bind(dialog);dialog.showModal=()=>{shell.dataset.offerOpens=String(Number(shell.dataset.offerOpens)+1);show();};
  const state={allowed:true,menu:createRobbyLeaderboardMenu(shell,robbyBoardCopy('de'),()=>state.allowed)};
  (window as any).publicationTest=state;
  state.menu.start(0);state.menu.finish({points:800,steps:80,elapsedMs:18000});
 });
}
async function offer(page:Page){
 await page.evaluate(()=>{document.querySelector<HTMLElement>('#robby-shell')!.dataset.offerState='waiting';void (window as any).publicationTest.menu.offer(0,'01 / Werkstatt').then(()=>{document.querySelector<HTMLElement>('#robby-shell')!.dataset.offerState='continued';});});
}
test.beforeEach(async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.route('**/*',r=>['127.0.0.1','localhost'].includes(new URL(r.request().url()).hostname)?r.continue():r.abort());
});

for(const failure of ['ticket-http','ticket-network','ticket-invalid','preview-http','preview-network','preview-invalid'] as const){
 test(`publication availability: ${failure} skips the question and preserves the local result`,async({page})=>{
  const calls:string[]=[];
  await page.route('**/api/v1/games/robby/**',r=>{
   const path=new URL(r.request().url()).pathname;calls.push(path);
   const stage=path.includes('/tickets/')?'ticket':'preview';
   if(failure===stage+'-http')return r.fulfill({status:503,json:{error:'unavailable'}});
   if(failure===stage+'-network')return r.abort('connectionrefused');
   if(failure===stage+'-invalid')return r.fulfill({json:{}});
   return r.fulfill({json:stage==='ticket'?{ticket:'a'.repeat(64)}:preview});
  });
  await menu(page);await offer(page);const shell=page.locator('#robby-shell');
  await expect(shell).toHaveAttribute('data-offer-state','continued');
  await expect(shell).toHaveAttribute('data-offer-opens','0');await expect(page.locator('#robby-publish-dialog')).toBeHidden();
  await expect(page.locator('[data-robby-pending]').first()).toHaveText('1');
  await expect(page.locator('[data-robby-publication]').first()).toHaveAttribute('data-value','ask');
  expect(calls.some(p=>p.includes('/runs/'))).toBe(false);
  expect(calls.filter(p=>p.includes('/preview/')).length).toBe(failure.startsWith('ticket')?0:1);
 });
}

test('publication availability: a successful fresh preview opens the prompt, but never saves without approval',async({page})=>{
 let submits=0;
 await page.route('**/api/v1/games/robby/**',r=>{
  const path=new URL(r.request().url()).pathname;if(path.includes('/runs/')){submits++;return r.fulfill({json:{runId:'aaaaaaaa-0000-0000-0000-000000000001'}});}
  return r.fulfill({json:path.includes('/tickets/')?{ticket:'a'.repeat(64)}:preview});
 });
 await menu(page);await offer(page);await expect(page.locator('#robby-publish-dialog')).toBeVisible();
 await expect(page.locator('#robby-publish-yes')).toBeEnabled();await expect(page.locator('#robby-publish-rank')).toContainText('#1');
 expect(submits).toBe(0);await page.locator('#robby-publish-skip').click();
 await expect(page.locator('#robby-shell')).toHaveAttribute('data-offer-state','continued');expect(submits).toBe(0);
 // The retained result can still be approved later when the backend works.
 await offer(page);await expect(page.locator('#robby-publish-dialog')).toBeVisible();await page.locator('#robby-publish-yes').click();
 await expect(page.locator('#robby-shell')).toHaveAttribute('data-offer-state','continued');expect(submits).toBe(1);
 await expect(page.locator('[data-robby-pending]').first()).toBeHidden();
});

test('publication availability: a non-responding backend times out without ever opening the question',async({page})=>{
 let release!:()=>void;const pending=new Promise<void>(resolve=>{release=resolve;});let requested=false;
 await page.route('**/api/v1/games/robby/**',async r=>{
  if(r.request().url().includes('/tickets/'))return r.fulfill({json:{ticket:'a'.repeat(64)}});
  requested=true;await pending;await r.fulfill({json:preview}).catch(()=>{});
 });
 await menu(page);await offer(page);await expect.poll(()=>requested).toBe(true);
 await expect(page.locator('#robby-shell')).toHaveAttribute('data-offer-state','continued',{timeout:12000});
 await expect(page.locator('#robby-shell')).toHaveAttribute('data-offer-opens','0');release();
});

test('publication availability: cancelling a pending check cannot reopen a stale prompt',async({page})=>{
 let release!:()=>void;const pending=new Promise<void>(resolve=>{release=resolve;});let requested=false;
 await page.route('**/api/v1/games/robby/**',async r=>{
  if(r.request().url().includes('/tickets/'))return r.fulfill({json:{ticket:'a'.repeat(64)}});
  requested=true;await pending;await r.fulfill({json:preview});
 });
 await menu(page);await offer(page);await expect.poll(()=>requested).toBe(true);
 await expect(page.locator('#robby-shell')).toHaveAttribute('data-offer-opens','0');
 await page.evaluate(()=>{(window as any).publicationTest.menu.cancelOffer();});release();
 await expect(page.locator('#robby-shell')).toHaveAttribute('data-offer-state','continued');
 await page.waitForTimeout(100);await expect(page.locator('#robby-shell')).toHaveAttribute('data-offer-opens','0');
});

test('publication availability: withdrawal during the check skips publication without changing the preference',async({page})=>{
 let release!:()=>void;const pending=new Promise<void>(resolve=>{release=resolve;});let requested=false;
 await page.route('**/api/v1/games/robby/**',async r=>{
  if(r.request().url().includes('/tickets/'))return r.fulfill({json:{ticket:'a'.repeat(64)}});
  requested=true;await pending;await r.fulfill({json:preview});
 });
 await menu(page);await offer(page);await expect.poll(()=>requested).toBe(true);
 await page.evaluate(()=>{(window as any).publicationTest.allowed=false;});release();
 await expect(page.locator('#robby-shell')).toHaveAttribute('data-offer-state','continued');
 await expect(page.locator('#robby-shell')).toHaveAttribute('data-offer-opens','0');
 await expect(page.locator('[data-robby-publication]').first()).toHaveAttribute('data-value','ask');
});
