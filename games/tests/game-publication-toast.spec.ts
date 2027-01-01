import {test,expect,type Page} from './fixtures';
import {copy} from '../src/lib/copy';
import {invadersBoardCopy} from '../src/lib/invaders-board-copy';
import {robbyBoardCopy} from '../src/lib/robby-board-copy';
const id='aaaaaaaa-0000-0000-0000-000000000001';
const result={points:800,distanceMm:1200000,checkpoints:1,elapsedMs:18000,overtakes:0,nearMisses:0,missions:0,collisions:0,maxSpeedKmh:120};

test.beforeEach(async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.route('**/*',r=>['127.0.0.1','localhost'].includes(new URL(r.request().url()).hostname)?r.continue():r.abort());
});

test('all publication views omit the redundant notice in every language while retaining publish actions and privacy access',async({page})=>{
 for(const script of ['racer','circuit','classic-invaders','robby','jackdoku'])await page.route('**/src/scripts/'+script+'.ts*',r=>r.abort());
 const routes=[
  ['jacktools-racer','#race-rank-publish'],['jacktools-racer-circuit','#circuit-publish'],['jacktools-racer-speedway','#circuit-publish'],
  ['jackinvaders','#invaders-rank-publish'],['jacktools-robby-quest','#robby-publish-yes'],['jackdoku','#doku-publish-yes'],
 ];
 for(const lang of ['de','en','es','fr'])for(const [route,action] of routes){
  await page.goto('/'+lang+'/'+route+'/',{waitUntil:'domcontentloaded'});
  await expect(page.locator('[data-game-publication-notice],.game-publication-notice')).toHaveCount(0);
  await expect(page.locator(action)).toHaveCount(1);
  await expect(page.locator('[data-confirmation-game] a[href$="-privacy/"]')).toHaveCount(1);
 }
});

for(const game of ['racer','invaders'] as const)test(game+': success is a dismissing toast, retries stay inline and the same result cannot be published twice',async({page},info)=>{
 let writes=0,fail=true;
 await page.route(`**/api/v1/games/${game}/**`,r=>{
  const path=new URL(r.request().url()).pathname;
  if(path.endsWith('/tickets/'))return r.fulfill({json:{ticket:'a'.repeat(64)}});
  if(path.endsWith('/runs/')){writes++;return r.fulfill(fail?{status:503,json:{error:'database_busy'}}:{json:{runId:id}});}
  if(path.endsWith('/preview/'))return r.fulfill({json:{rank:1,entries:[{rank:1,points:800,distanceMm:1200000,wave:1,kills:4,isOwn:true}]}});
  return r.fulfill({json:{entries:[],ownRun:null}});
 });
 await page.route(`**/src/scripts/${game==='racer'?'racer':'classic-invaders'}.ts*`,r=>r.abort());
 for(const lang of ['de','en','es','fr'] as const){
  fail=true;await page.goto('/'+lang+'/'+(game==='racer'?'jacktools-racer':'jackinvaders')+'/',{waitUntil:'domcontentloaded'});
  await page.evaluate(async({game,result})=>{
   const path='/src/scripts/'+(game==='racer'?'racer':'invaders')+'-leaderboard-menu.ts',labels='/src/lib/'+(game==='racer'?'copy':'invaders-board-copy')+'.ts';
   const module=await import(path),translations=await import(labels),lang=document.documentElement.lang;
   const shell=document.querySelector<HTMLElement>(game==='racer'?'#race-shell':'#classic-shell')!;
   const ui=game==='racer'?module.createLeaderboardMenu(shell,translations.copy(lang)):module.createInvadersLeaderboardMenu(shell,translations.invadersBoardCopy(lang));
   (window as any).publicationMenu=ui;ui.start(42);ui.finish(game==='racer'?result:{points:800,wave:1,kills:4,elapsedMs:18000,shots:20,hits:4,ufoKills:0,reason:'lives'});
  },{game,result});
  const prefix=game==='racer'?'race':'invaders',dialog=page.locator('#'+prefix+'-rank-dialog'),toast=page.locator('[data-game-toast]');
  await expect(dialog).toBeVisible();await page.locator('#'+prefix+'-rank-publish').click();await expect(page.locator('#'+prefix+'-rank-submit-status')).not.toHaveText('');await expect(toast).toBeHidden();
  await expect(page.locator('#'+prefix+'-rank-publish')).toBeEnabled();fail=false;await page.locator('#'+prefix+'-rank-publish').click();await expect(dialog).toBeHidden();await expect(toast).toBeVisible();
  await expect(toast).toHaveText(game==='racer'?copy(lang).leaderboardSubmitted:invadersBoardCopy(lang).leaderboardSubmitted);await expect(toast).toHaveAttribute('role','status');await expect(page.locator('#'+prefix+'-submit-section')).toBeHidden();await expect(page.locator('#'+prefix+'-submit-status')).toHaveText('');
  const box=(await toast.boundingBox())!;expect(box.x).toBeGreaterThanOrEqual(0);expect(box.x+box.width).toBeLessThanOrEqual(page.viewportSize()!.width+1);expect(box.y+box.height).toBeLessThanOrEqual(page.viewportSize()!.height+1);
  if(lang==='de'){
   await page.screenshot({path:info.outputPath(game+'-publication-toast.png')});
   // A passive notification never captures the next keyboard action.
   expect(await toast.evaluate(el=>el.contains(document.activeElement))).toBe(false);await expect(toast).toBeHidden({timeout:5000});await expect(toast).toHaveText('');
  }
  const before=writes;await page.locator('#'+prefix+'-rank-publish').evaluate((b:HTMLButtonElement)=>b.click());expect(writes).toBe(before);
 }
 expect(writes).toBe(8);
});

async function robbyMenu(page:Page){
 await page.route('**/src/scripts/robby.ts*',r=>r.abort());await page.goto('/de/jacktools-robby-quest/',{waitUntil:'domcontentloaded'});
 await page.evaluate(async()=>{
  const path='/src/scripts/robby-leaderboard-menu.ts',labels='/src/lib/robby-board-copy.ts';const {createRobbyLeaderboardMenu}=await import(path),{robbyBoardCopy}=await import(labels);
  const ui=createRobbyLeaderboardMenu(document.querySelector<HTMLElement>('#robby-shell')!,robbyBoardCopy('de'),()=>true);(window as any).publicationMenu=ui;
  ui.start(0);ui.finish({points:800,steps:80,elapsedMs:18000});
 });
}
test('Robby shows confirmation toasts for manual, remembered and automatic publishing',async({page},info)=>{
 let writes=0;
 await page.route('**/api/v1/games/robby/**',r=>{
  const path=new URL(r.request().url()).pathname;
  if(path.endsWith('/tickets/'))return r.fulfill({json:{ticket:'a'.repeat(64)}});
  if(path.endsWith('/runs/')){writes++;return r.fulfill({json:{runId:id}});}
  if(path.endsWith('/overview/'))return r.fulfill({json:{levels:Array.from({length:100},(_,level)=>({level,entries:[]}))}});
  if(path.endsWith('/preview/'))return r.fulfill({json:{rank:1,entries:[{rank:1,points:800,steps:80,elapsedMs:18000,isOwn:true}]}});
  return r.fulfill({json:{entries:[],ownRun:null}});
 });
 await robbyMenu(page);await page.evaluate(()=>void (window as any).publicationMenu.offer(0,'01 / Werkstatt'));
 await expect(page.locator('#robby-publish-dialog')).toBeVisible();await page.locator('#robby-publish-remember').check();await page.locator('#robby-publish-yes').click();
 const toast=page.locator('[data-game-toast]');await expect(page.locator('#robby-publish-dialog')).toBeHidden();await expect(toast).toBeVisible();await expect(toast).toHaveText(robbyBoardCopy('de').saved);expect(writes).toBe(1);
 await page.evaluate(()=>{const ui=(window as any).publicationMenu;ui.reset();ui.start(1);ui.finish({points:800,steps:80,elapsedMs:18000});void ui.offer(1,'02 / Werkstatt');});
 await expect.poll(()=>writes).toBe(2);await expect(toast).toBeVisible();await expect(page.locator('#robby-publish-dialog')).toBeHidden();
 await robbyMenu(page);await page.evaluate(()=>{const ui=(window as any).publicationMenu;ui.show(0);});await expect(page.locator('#robby-board-trail')).toBeVisible();await page.locator('[data-robby-board-level="0"]').click();await expect(page.locator('#robby-board-publish')).toBeEnabled();await page.locator('#robby-board-publish').click();
 await expect(toast).toBeVisible();await expect(page.locator('#robby-board-publish')).toBeHidden();expect(writes).toBe(3);
 await page.screenshot({path:info.outputPath('robby-publication-toast.png')});
});

test('shared toast stays visible in fullscreen and native dialogs without taking focus; fallback works without Popover API',async({page},info)=>{
 await page.route('**/src/scripts/jackdoku.ts*',r=>r.abort());await page.goto('/de/jackdoku/');
 await page.evaluate(async()=>{
  const path='/src/lib/game-toast.ts',module=await import(path),shell=document.querySelector<HTMLElement>('#jackdoku-shell')!;
  (window as any).testToast=module.createGameToast(shell);const button=document.createElement('button');button.id='toast-fullscreen-test';button.textContent='Fullscreen';button.onclick=()=>void shell.requestFullscreen();shell.append(button);
 });
 if(await page.evaluate(()=>document.fullscreenEnabled)){await page.locator('#toast-fullscreen-test').click({force:true});await expect.poll(()=>page.evaluate(()=>document.fullscreenElement?.id)).toBe('jackdoku-shell');}
 await page.evaluate(()=>{const modal=document.querySelector<HTMLDialogElement>('#doku-leaderboard')!;modal.showModal();document.querySelector<HTMLElement>('#doku-board-close')!.focus();(window as any).testToast.show('Ergebnis veröffentlicht');});
 const toast=page.locator('[data-game-toast]');await expect(toast).toBeVisible();expect(await toast.evaluate(el=>el.matches(':popover-open'))).toBe(true);await expect(page.locator('#doku-board-close')).toBeFocused();
 const box=(await toast.boundingBox())!;expect(box.x).toBeGreaterThanOrEqual(0);expect(box.y+box.height).toBeLessThanOrEqual(page.viewportSize()!.height+1);await page.screenshot({path:info.outputPath('toast-above-native-dialog.png')});
 await page.evaluate(()=>{(window as any).testToast.dispose();Object.defineProperty(HTMLElement.prototype,'showPopover',{configurable:true,value:undefined});Object.defineProperty(HTMLElement.prototype,'hidePopover',{configurable:true,value:undefined});});
 await page.evaluate(async()=>{const path='/src/lib/game-toast.ts',module=await import(path);(window as any).testToast=module.createGameToast(document.querySelector<HTMLElement>('#jackdoku-shell')!);(window as any).testToast.show('Fallback veröffentlicht');});
 await expect(toast).toBeVisible();await expect(toast).toHaveText('Fallback veröffentlicht');expect(await toast.evaluate(el=>el.closest('dialog')?.id)).toBe('doku-leaderboard');await expect(toast).not.toHaveAttribute('popover','manual');
 await page.evaluate(()=>document.querySelector<HTMLDialogElement>('#doku-leaderboard')!.close());await expect(toast).toBeHidden();
});

for(const route of ['jacktools-racer-circuit','jacktools-racer-speedway'])test(route+': published results use a toast instead of text below the button',async({page})=>{
 let writes=0;
 await page.route('**/src/lib/circuit-scene.ts*',r=>r.fulfill({contentType:'text/javascript',body:'export function createCircuitScene(){return {draw(){},dispose(){},dirty:false,renderer:{setAnimationLoop(){}}};}'}));
 await page.route('**/src/scripts/circuit.ts*',async r=>{const response=await r.fetch(),source=await response.text();await r.fulfill({response,body:source+`\nticket=Promise.resolve('${'a'.repeat(64)}');run.phase='finished';run.player.finishTime=180;menu();\n`});});
 await page.route('**/api/v1/games/racer/**',r=>{if(new URL(r.request().url()).pathname.endsWith('/runs/')){writes++;return r.fulfill({json:{runId:id}});}return r.fulfill({json:{entries:[],ownRun:null}});});
 await page.goto('/de/'+route+'/');await expect(page.locator('#circuit-publish')).toBeVisible();await expect(page.locator('#circuit-title')).toBeVisible();await page.locator('#circuit-publish').click();
 await expect(page.locator('[data-game-toast]')).toHaveText('Ergebnis veröffentlicht');await expect(page.locator('[data-game-toast]')).toBeVisible();await expect(page.locator('#circuit-publish-status')).toHaveText('');await expect(page.locator('#circuit-publish')).toBeHidden();expect(writes).toBe(1);
 await page.locator('#circuit-start').click();await page.keyboard.press('Space');await expect(page.locator('#circuit-title')).toBeHidden();await expect(page.locator('[data-game-toast]')).toBeHidden();await expect(page.locator('#circuit-publish')).toBeHidden();
});
