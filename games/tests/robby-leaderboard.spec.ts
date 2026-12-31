import {test,expect} from './fixtures';
import {robbyBoardCopy} from '../src/lib/robby-board-copy';
const route='/de/jacktools-robby-quest/';
test.beforeEach(async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.route('**/*',r=>['127.0.0.1','localhost'].includes(new URL(r.request().url()).hostname)?r.continue():r.abort());
});
async function confirm(page:import('@playwright/test').Page){
 await expect(page.locator('#robby-shell')).toHaveAttribute('data-state','ready',{timeout:45000});
 if(await page.locator('#robby-entry').isVisible()){await expect(page.locator('#robby-entry')).toBeHidden();}
}
test('Robby completed levels remain publishable after automatic transition; publication is explicit and retryable',async({page},info)=>{
 test.setTimeout(180000);const errors:string[]=[],calls:{path:string;body:any}[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.setViewportSize({width:info.project.name==='mobile'?390:1024,height:info.project.name==='mobile'?844:700});
 let published=false,submits=0;
 await page.route('**/api/v1/games/robby/**',async r=>{
  const path=new URL(r.request().url()).pathname,body=r.request().postDataJSON();calls.push({path,body});
  if(path.includes('/overview/'))return r.fulfill({json:{levels:Array.from({length:100},(_,level)=>({level,entries:published&&level===0?[{points:800,steps:8,elapsedMs:1620,rank:1,isOwn:false}]:[]}))}});
  if(path.includes('/tickets/'))return r.fulfill({json:{ticket:'a'.repeat(64)}});
  if(path.includes('/preview/'))return r.fulfill({json:{rank:2,entries:[{points:800,steps:8,elapsedMs:1620,rank:1,isOwn:false},{points:body.points,steps:body.steps,elapsedMs:body.elapsedMs,rank:2,isOwn:true}]}});
  if(path.includes('/runs/')){submits++;if(submits===1)return r.fulfill({status:503,json:{error:'unavailable'}});published=true;return r.fulfill({json:{runId:'aaaaaaaa-0000-0000-0000-000000000001'}});}
  const entry={points:800,steps:9,elapsedMs:3600,rank:2,isOwn:true};return r.fulfill({json:{entries:published?[{points:800,steps:8,elapsedMs:1620,rank:1,isOwn:false},entry]:[],ownRun:published?entry:null}});
 });
 await page.route('**/src/lib/robby-engine.ts*',async r=>{
  const response=await r.fetch(),source=await response.text();
  await r.fulfill({response,body:source.replace(/export function robbyLevelRows\(/,'function originalLevelRows(')+`\nexport function robbyLevelRows(level=0){return level===0?['############','#RhhhhhhhhE#','############']:originalLevelRows(level);}\n`});
 });
 await page.goto(route);await confirm(page);expect(calls).toHaveLength(0);
 await page.locator('#robby-start').click();await expect(page.locator('#robby-shell')).toHaveAttribute('data-state','playing',{timeout:30000});
 await expect.poll(()=>calls.filter(c=>c.path.includes('/tickets/')).length).toBe(1);
 // Freeze the first frame of the new-level countdown, as a real pause does.
 await page.evaluate(()=>{const shell=document.querySelector('#robby-shell')!,observer=new MutationObserver(()=>{if(shell.getAttribute('data-level')==='2'&&shell.getAttribute('data-state')==='countdown'){observer.disconnect();document.querySelector<HTMLButtonElement>('#robby-pause')!.click();}});observer.observe(shell,{attributes:true});});
 await page.locator('#robby-stage').focus();await page.keyboard.down('ArrowRight');await expect(page.locator('#robby-publish-dialog')).toBeVisible({timeout:45000});await page.keyboard.up('ArrowRight');expect(calls.some(c=>c.path.includes('/runs/'))).toBe(false);await page.locator('#robby-publish-skip').click();await expect(page.locator('#robby-shell')).toHaveAttribute('data-level','2',{timeout:45000});
 await expect(page.locator('#robby-shell')).toHaveAttribute('data-state','paused');expect(calls.some(c=>c.path.includes('/runs/'))).toBe(false);
 await expect(page.locator('[data-robby-pending]').first()).toHaveText('1');await page.locator('.robby-menu [data-robby-board-open]').click();
 await expect(page.locator('#robby-board-trail')).toBeVisible();await page.locator('[data-robby-board-level="0"]').click();await expect(page.locator('#robby-board-detail-title')).toContainText('Die erwachende Werkstatt');await expect(page.locator('#robby-board-metrics')).toContainText('800');await expect(page.locator('#robby-board-metrics')).toContainText('9 Schritte');await expect(page.locator('#robby-board-preview')).toContainText('#2');
 await expect(page.locator('#robby-board-empty')).toBeVisible();await expect(page.locator('#robby-board-publish')).toBeEnabled();await page.locator('#robby-board-publish').click();await expect(page.locator('#robby-board-publish-status')).toContainText('erneut');await page.locator('#robby-board-publish').click();
 await expect(page.locator('#robby-board-publish')).toContainText('Veröffentlicht');await expect(page.locator('#robby-board-publish')).toBeDisabled();await expect(page.locator('#robby-board-rows tr')).toHaveCount(2);await expect(page.locator('#robby-board-rows tr').first()).toContainText('🥇');await expect(page.locator('[data-robby-pending]').first()).toBeHidden();
 expect(calls.filter(c=>c.path.includes('/runs/'))).toHaveLength(2);expect(calls.find(c=>c.path.includes('/runs/'))!.body.result).toMatchObject({points:800,steps:9});
 await page.screenshot({path:info.outputPath('robby-level-leaderboard.png')});
 await page.keyboard.press('Escape');await expect(page.locator('#robby-board-trail')).toBeVisible();await page.keyboard.press('Escape');await expect(page.locator('.robby-menu')).toBeVisible();await expect(page.locator('#robby-shell')).toHaveAttribute('data-level','2');await expect(page.locator('#robby-shell')).toHaveAttribute('data-tick','0');
 expect(errors).toEqual([]);
});

test('Robby leaderboard supports four localized periods, narrow layouts, fullscreen and backend failure',async({page},info)=>{
 test.skip(info.project.name!=='desktop','One responsive language matrix');test.setTimeout(180000);
 let offline=false,longList=false;const periods:string[]=[];
 await page.route('**/api/v1/games/robby/**',r=>{
  const url=new URL(r.request().url());periods.push(url.searchParams.get('period')!);
  if(url.pathname.includes('/overview/'))return offline?r.fulfill({status:503,json:{error:'unavailable'}}):r.fulfill({json:{levels:Array.from({length:100},(_,level)=>({level,entries:longList?[{rank:1,points:800,steps:80,elapsedMs:36000,isOwn:false}]:[]}))}});
  return offline?r.fulfill({status:503,json:{error:'unavailable'}}):r.fulfill({json:{entries:longList?Array.from({length:100},(_,i)=>({rank:i+1,points:800,steps:80+i,elapsedMs:36000,isOwn:false})):[],ownRun:null}});
 });
 for(const lang of ['de','en','es','fr'] as const){
  await page.setViewportSize({width:390,height:844});await page.goto(`/${lang}/jacktools-robby-quest/`);await confirm(page);
  await page.locator('#robby-level-open').click();await page.locator('.robby-journey-board').click();await expect(page.locator('#robby-board-title')).toHaveText(robbyBoardCopy(lang).title);await expect(page.locator('#robby-board-trail')).toBeVisible();
  for(const period of ['week','month','all']){await page.locator(`[data-robby-period="${period}"]`).click();await expect.poll(()=>periods.at(-1)).toBe(period);await expect(page.locator('#robby-board-overview')).not.toHaveAttribute('aria-busy','true');await expect(page.locator('#robby-board-trail')).toBeVisible();}
  for(const width of [320,390,1100]){await page.setViewportSize({width,height:844});expect(await page.locator('#robby-board').evaluate(el=>el.scrollWidth>el.clientWidth+1)).toBe(false);}
  await page.locator('[data-robby-board-level="23"]').click();await expect(page.locator('#robby-board-empty')).toBeVisible();await page.locator('#robby-board-back').click();await expect(page.locator('#robby-board-trail')).toBeVisible();await page.locator('#robby-board-back').click();await expect(page.locator('#robby-journey')).toBeVisible();await page.locator('#robby-level-back').click();
 }
 offline=true;await page.goto('/fr/jacktools-robby-quest/');await confirm(page);await page.locator('.robby-menu [data-robby-board-open]').click();await expect(page.locator('#robby-board-overview-status')).toHaveText(robbyBoardCopy('fr').leaderboardError);await expect(page.locator('#robby-board-overview-retry,#robby-board-refresh')).toHaveCount(0);offline=false;await page.locator('[data-robby-period=week]').click();await expect(page.locator('#robby-board-trail')).toBeVisible();await page.locator('#robby-board-back').click();
 if(await page.evaluate(()=>document.fullscreenEnabled)){
  longList=true;await page.locator('.robby-hud .robby-fullscreen').click();await expect.poll(()=>page.evaluate(()=>document.fullscreenElement?.id)).toBe('robby-shell');await page.locator('.robby-menu [data-robby-board-open]').click();await expect(page.locator('#robby-board-trail')).toBeVisible();await page.locator('[data-robby-board-level="0"]').click();await expect(page.locator('#robby-board-rows tr')).toHaveCount(100);await page.locator('#robby-shell').evaluate(el=>{el.scrollTop=300;});
  await expect.poll(()=>page.locator('#robby-board .robby-journey-heading').evaluate(el=>Math.abs(el.getBoundingClientRect().top))).toBeLessThanOrEqual(1);await page.locator('#robby-board-back').click();await page.evaluate(()=>document.exitFullscreen());
 }
});

test('ranked workshop journey shows three runs per level and opens Top100 without changing the game',async({page},info)=>{
 test.setTimeout(150000);let overviewRequests=0,listRequests=0;
 await page.route('**/api/v1/games/robby/**',r=>{
  const url=new URL(r.request().url()),entries=Array.from({length:100},(_,i)=>({rank:i+1,points:800,steps:40+i,elapsedMs:18000+i*180,isOwn:false}));
  if(url.pathname.includes('/overview/')){overviewRequests++;return r.fulfill({json:{levels:Array.from({length:100},(_,level)=>({level,entries:level===4?[]:entries.slice(0,3)}))}});}
  listRequests++;return r.fulfill({json:{entries,ownRun:null}});
 });
 await page.goto(route);await confirm(page);await page.locator('.robby-menu [data-robby-board-open]').click();await expect(page.locator('#robby-board-trail')).toBeVisible();
 await expect(page.locator('[data-robby-board-level]')).toHaveCount(100);await expect(page.locator('#robby-board select')).toHaveCount(0);
 await expect(page.locator('[data-robby-podium="0"] .robby-podium-run')).toHaveCount(3);await expect(page.locator('[data-robby-podium="4"]')).toContainText('Noch keine');
 expect(overviewRequests).toBe(1);expect(listRequests).toBe(0);
 await page.locator('[data-robby-board-level="23"]').click();await expect(page.locator('#robby-board-detail-title')).toContainText('goldene');await expect(page.locator('#robby-board-rows tr')).toHaveCount(100);
 await expect(page.locator('#robby-shell')).toHaveAttribute('data-level','1');await expect(page.locator('#robby-shell')).toHaveAttribute('data-tick','0');
 await page.keyboard.press('Escape');await expect(page.locator('#robby-board-trail')).toBeVisible();expect(overviewRequests).toBe(1);
 for(const width of (info.project.name==='desktop'?[320,700,1100]:[390])){await page.setViewportSize({width,height:844});expect(await page.locator('#robby-board').evaluate(el=>el.scrollWidth>el.clientWidth+1)).toBe(false);}
 await page.locator('#robby-board').screenshot({path:info.outputPath('ranked-workshop-journey.png')});
 await page.locator('#robby-board-back').click();await expect(page.locator('.robby-menu')).toBeVisible();
});

test('journey and leaderboard back buttons share the centered icon style',async({page},info)=>{
 test.setTimeout(120000);
 await page.route('**/api/v1/games/robby/**',r=>r.fulfill({json:{levels:Array.from({length:100},(_,level)=>({level,entries:[]}))}}));
 await page.goto(route,{waitUntil:'domcontentloaded'});await confirm(page);
 const measure=async(selector:string)=>page.locator(selector).evaluate(button=>{
  const r=button.getBoundingClientRect(),svg=button.querySelector('svg')!.getBoundingClientRect(),style=getComputedStyle(button);
  return {width:r.width,height:r.height,top:r.top,background:style.backgroundColor,border:style.border,radius:style.borderRadius,text:button.textContent?.trim(),label:button.getAttribute('aria-label'),centered:Math.abs(svg.left+svg.width/2-r.left-r.width/2)<1&&Math.abs(svg.top+svg.height/2-r.top-r.height/2)<1};
 });
 for(const width of info.project.name==='desktop'?[320,700,1100]:[390]){
  await page.setViewportSize({width,height:844});await page.locator('#robby-level-open').click();await page.mouse.move(0,0);
  const journey=await measure('#robby-level-back'),trophy=await measure('.robby-journey-board');
  expect(journey.width).toBe(46);expect(journey.height).toBe(46);expect(journey.text).toBe('');expect(journey.label).toBeTruthy();expect(journey.centered).toBe(true);expect(journey.top).toBe(trophy.top);
  await page.locator('.robby-journey-board').click();await expect(page.locator('#robby-board')).toBeVisible();await page.mouse.move(0,0);
  const back=await measure('#robby-board-back');
  await expect(page.locator('#robby-board-refresh')).toHaveCount(0);expect(back.label).toBeTruthy();expect(back.text).toBe('');
  for(const key of ['width','height','background','border','radius','centered'] as const)expect(back[key]).toBe(journey[key]);
  await page.locator('#robby-board-back').click();await expect(page.locator('#robby-journey')).toBeVisible();await page.locator('#robby-level-back').click();await expect(page.locator('.robby-menu')).toBeVisible();
 }
});

test('expanded campaign offers ten-level chapters and starts the new workshops in four languages',async({page},info)=>{
 test.setTimeout(180000);
 const {robbyCampaignCopy}=await import('../src/lib/robby-campaign-copy');
 for(const lang of info.project.name==='desktop'?['de','en','es','fr'] as const:['de'] as const){
  const copy=robbyCampaignCopy(lang);await page.goto('/'+lang+'/jacktools-robby-quest/',{waitUntil:'domcontentloaded'});await confirm(page);
  await page.locator('#robby-level-open').click();
  const chapters=page.locator('#robby-journey .robby-journey-chapter');
  await expect(chapters).toHaveCount(10);
  for(const [chapter,count] of [[0,10],[1,10],[2,10],[3,10],[4,10],[5,10],[6,10],[7,10],[8,10],[9,10]])await expect(chapters.nth(chapter).locator('[data-robby-level]')).toHaveCount(count);
  await expect(page.locator('[data-robby-level]')).toHaveCount(100);
  await expect(page.locator('[data-robby-level="90"]')).toContainText(copy.titles[90]);
  await expect(page.locator('[data-robby-level="99"]')).toContainText(copy.titles[99]);
  expect(await page.locator('#robby-journey img').evaluateAll(imgs=>imgs.every(img=>(img as HTMLImageElement).complete&&(img as HTMLImageElement).naturalWidth>0))).toBe(true);
  await page.locator('[data-robby-level="99"]').click();await expect(page.locator('#robby-shell')).toHaveAttribute('data-level','100');await expect(page.locator('#robby-shell')).toHaveAttribute('data-state','countdown');
  await expect(page.locator('#robby-level-title')).toContainText(copy.titles[99]);
  await page.locator('#robby-pause').click();await page.locator('#robby-level-open').click();await expect(page.locator('[data-robby-level="99"]')).toHaveAttribute('aria-current','true');
  await page.locator('[data-robby-level="90"]').click();await expect(page.locator('#robby-shell')).toHaveAttribute('data-level','91');await expect(page.locator('#robby-level-title')).toContainText(copy.titles[90]);
 }
});

test('all six final factory workshops start with eight hearts and return cleanly to pause',async({page})=>{
 test.setTimeout(150000);const errors:string[]=[];page.on('pageerror',error=>errors.push(error.message));
 const {robbyCampaignCopy}=await import('../src/lib/robby-campaign-copy'),copy=robbyCampaignCopy('de');
 await page.goto(route,{waitUntil:'domcontentloaded'});await confirm(page);
 for(let level=34;level<40;level++){
  await page.locator('#robby-level-open').click();await page.locator('[data-robby-level="'+level+'"]').click();
  await expect(page.locator('#robby-shell')).toHaveAttribute('data-level',String(level+1));
  await expect(page.locator('#robby-level-title')).toContainText(copy.titles[level]);
  await expect(page.locator('#robby-hearts')).toHaveText('0 / 8');
  await page.locator('#robby-pause').click();await expect(page.locator('.robby-menu')).toBeVisible();
 }
 expect(errors).toEqual([]);
});

test('balance workshops start correctly and preserve the chapter selection on desktop and touch',async({page},info)=>{
 test.setTimeout(240000);const errors:string[]=[];page.on('pageerror',error=>errors.push(error.message));
 const {robbyCampaignCopy}=await import('../src/lib/robby-campaign-copy'),copy=robbyCampaignCopy('de');
 await page.goto(route,{waitUntil:'domcontentloaded'});await confirm(page);
 const levels=info.project.name==='desktop'?Array.from({length:10},(_,i)=>40+i):[40,42,46,48,49];
 for(const level of levels){
  await page.locator('#robby-level-open').click();
  if(level===40&&info.project.name==='desktop')await page.locator('#robby-journey .robby-journey-chapter').nth(4).screenshot({path:info.outputPath('chapter-five.png')});
  await page.locator('[data-robby-level="'+level+'"]').click();
  await expect(page.locator('#robby-shell')).toHaveAttribute('data-level',String(level+1));
  await expect(page.locator('#robby-level-title')).toContainText(copy.titles[level]);
  await expect(page.locator('#robby-hearts')).toHaveText('0 / 8');
  await page.locator('#robby-pause').click();await expect(page.locator('.robby-menu')).toBeVisible();
 }
 expect(errors).toEqual([]);
});

test('portal workshops start correctly on desktop and touch with complete chapter six previews',async({page},info)=>{
 test.setTimeout(240000);const errors:string[]=[];page.on('pageerror',error=>errors.push(error.message));
 const {robbyCampaignCopy}=await import('../src/lib/robby-campaign-copy'),copy=robbyCampaignCopy('de');
 await page.goto(route,{waitUntil:'domcontentloaded'});await confirm(page);
 const levels=info.project.name==='desktop'?Array.from({length:10},(_,i)=>50+i):[50,51,53,57,59];
 for(const level of levels){
  await page.locator('#robby-level-open').click();
  if(level===50&&info.project.name==='desktop')await page.locator('#robby-journey .robby-journey-chapter').nth(5).screenshot({path:info.outputPath('chapter-six.png')});
  await page.locator('[data-robby-level="'+level+'"]').click();
  await expect(page.locator('#robby-shell')).toHaveAttribute('data-level',String(level+1));
  await expect(page.locator('#robby-level-title')).toContainText(copy.titles[level]);
  await expect(page.locator('#robby-hearts')).toHaveText('0 / 8');
  await page.locator('#robby-pause').click();await expect(page.locator('.robby-menu')).toBeVisible();
 }
 expect(errors).toEqual([]);
});

test('timed workshops start correctly on desktop and touch with complete chapter seven previews',async({page},info)=>{
 test.setTimeout(240000);const errors:string[]=[];page.on('pageerror',error=>errors.push(error.message));
 const {robbyCampaignCopy}=await import('../src/lib/robby-campaign-copy'),copy=robbyCampaignCopy('de');
 await page.goto(route,{waitUntil:'domcontentloaded'});await confirm(page);
 const levels=info.project.name==='desktop'?Array.from({length:10},(_,i)=>60+i):[60,63,65,66,69];
 for(const level of levels){
  await page.locator('#robby-level-open').click();
  if(level===60&&info.project.name==='desktop')await page.locator('#robby-journey .robby-journey-chapter').nth(6).screenshot({path:info.outputPath('chapter-seven.png')});
  await page.locator('[data-robby-level="'+level+'"]').click();
  await expect(page.locator('#robby-shell')).toHaveAttribute('data-level',String(level+1));
  await expect(page.locator('#robby-level-title')).toContainText(copy.titles[level]);
  await expect(page.locator('#robby-hearts')).toHaveText('0 / 8');
  await page.locator('#robby-pause').click();await expect(page.locator('.robby-menu')).toBeVisible();
 }
 expect(errors).toEqual([]);
});

test('garden workshops start correctly on desktop and touch with complete chapter eight previews',async({page},info)=>{
 test.setTimeout(240000);const errors:string[]=[];page.on('pageerror',error=>errors.push(error.message));
 const {robbyCampaignCopy}=await import('../src/lib/robby-campaign-copy'),copy=robbyCampaignCopy('de');
 await page.goto(route,{waitUntil:'domcontentloaded'});await confirm(page);
 const levels=info.project.name==='desktop'?Array.from({length:10},(_,i)=>70+i):[70,71,72,78,79];
 for(const level of levels){
  await page.locator('#robby-level-open').click();
  if(level===70&&info.project.name==='desktop')await page.locator('#robby-journey .robby-journey-chapter').nth(7).screenshot({path:info.outputPath('chapter-eight.png')});
  await page.locator('[data-robby-level="'+level+'"]').click();
  await expect(page.locator('#robby-shell')).toHaveAttribute('data-level',String(level+1));
  await expect(page.locator('#robby-level-title')).toContainText(copy.titles[level]);
  await expect(page.locator('#robby-hearts')).toHaveText('0 / 8');
  await page.locator('#robby-pause').click();await expect(page.locator('.robby-menu')).toBeVisible();
 }
 expect(errors).toEqual([]);
});

test('chain workshops start correctly on desktop and touch with complete chapter nine previews',async({page},info)=>{
 test.setTimeout(240000);const errors:string[]=[];page.on('pageerror',error=>errors.push(error.message));
 const {robbyCampaignCopy}=await import('../src/lib/robby-campaign-copy'),copy=robbyCampaignCopy('de');
 await page.goto(route,{waitUntil:'domcontentloaded'});await confirm(page);
 const levels=info.project.name==='desktop'?Array.from({length:10},(_,i)=>80+i):[80,81,83,88,89];
 for(const level of levels){
  await page.locator('#robby-level-open').click();
  if(level===80&&info.project.name==='desktop')await page.locator('#robby-journey .robby-journey-chapter').nth(8).screenshot({path:info.outputPath('chapter-nine.png')});
  await page.locator('[data-robby-level="'+level+'"]').click();
  await expect(page.locator('#robby-shell')).toHaveAttribute('data-level',String(level+1));
  await expect(page.locator('#robby-level-title')).toContainText(copy.titles[level]);
  await expect(page.locator('#robby-hearts')).toHaveText('0 / 8');
  await page.locator('#robby-pause').click();await expect(page.locator('.robby-menu')).toBeVisible();
 }
 expect(errors).toEqual([]);
});

test('final workshops start correctly on desktop and touch with complete chapter ten previews',async({page},info)=>{
 test.setTimeout(240000);const errors:string[]=[];page.on('pageerror',error=>errors.push(error.message));
 const {robbyCampaignCopy}=await import('../src/lib/robby-campaign-copy'),copy=robbyCampaignCopy('de');
 await page.goto(route,{waitUntil:'domcontentloaded'});await confirm(page);
 const levels=info.project.name==='desktop'?Array.from({length:10},(_,i)=>90+i):[90,91,92,96,99];
 for(const level of levels){
  await page.locator('#robby-level-open').click();
  if(level===90&&info.project.name==='desktop')await page.locator('#robby-journey .robby-journey-chapter').last().screenshot({path:info.outputPath('chapter-ten.png')});
  await page.locator('[data-robby-level="'+level+'"]').click();
  await expect(page.locator('#robby-shell')).toHaveAttribute('data-level',String(level+1));
  await expect(page.locator('#robby-level-title')).toContainText(copy.titles[level]);
  await expect(page.locator('#robby-hearts')).toHaveText('0 / 8');
  await page.locator('#robby-pause').click();await expect(page.locator('.robby-menu')).toBeVisible();
 }
 expect(errors).toEqual([]);
});

test('campaign completion stays on level 100 and keeps its result publishable without starting level 101',async({page})=>{
 test.setTimeout(150000);const errors:string[]=[],boards:string[]=[],submissions:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/api/v1/games/robby/**',async r=>{
  const path=new URL(r.request().url()).pathname,body=r.request().postDataJSON();
  if(path.includes('/overview/'))return r.fulfill({json:{levels:Array.from({length:100},(_,level)=>({level,entries:[]}))}});
  if(path.includes('/tickets/')){boards.push(body.board.track);return r.fulfill({json:{ticket:'a'.repeat(64)}});}
  if(path.includes('/preview/'))return r.fulfill({json:{rank:1,entries:[{points:body.points,steps:body.steps,elapsedMs:body.elapsedMs,rank:1,isOwn:true}]}});
  if(path.includes('/runs/')){submissions.push(path);return r.fulfill({status:500,json:{error:'unexpected'}});}
  return r.fulfill({json:{entries:[],ownRun:null}});
 });
 // This is a UI boundary test, not a solution of the real final workshop (covered by engine replays).
 await page.route('**/src/lib/robby-engine.ts*',async r=>{
  const response=await r.fetch(),source=await response.text();
  await r.fulfill({response,body:source.replace(/export function robbyLevelRows\(/,'function originalLevelRows(')+`\nexport function robbyLevelRows(level=0){return level===99?['############','#RhhhhhhhhE#','############']:originalLevelRows(level); }\n`});
 });
 await page.goto(route);await confirm(page);await page.locator('#robby-level-open').click();await page.locator('[data-robby-level="99"]').click();
 await expect(page.locator('#robby-shell')).toHaveAttribute('data-state','playing',{timeout:30000});
 await page.locator('#robby-stage').focus();await page.keyboard.down('ArrowRight');await expect(page.locator('#robby-publish-dialog')).toBeVisible({timeout:45000});await page.keyboard.up('ArrowRight');
 await page.locator('#robby-publish-skip').click();await expect(page.locator('#robby-shell')).toHaveAttribute('data-state','won');
 await expect(page.locator('#robby-shell')).toHaveAttribute('data-level','100');await expect(page.locator('#robby-body')).toContainText('Alle 100');
 await expect(page.locator('#robby-start')).toContainText('Level neu starten');expect(boards).toEqual(['level-100']);expect(submissions).toEqual([]);
 await page.locator('.robby-menu [data-robby-board-open]').click();await page.locator('[data-robby-board-level="99"]').click();
 await expect(page.locator('#robby-board-metrics')).toContainText('800');await expect(page.locator('#robby-board-publish')).toBeEnabled();
 await expect(page.locator('#robby-shell')).toHaveAttribute('data-level','100');expect(errors).toEqual([]);
});
