import {useRobbyPrototype} from './robby-prototype-browser';
import {robbyCampaignCopy} from '../src/lib/robby-campaign-copy';
import {test,expect} from '@playwright/test';
import {robbyCellBox} from '../src/lib/robby-tap';
import {ROBBY_LEVEL_COUNT} from '../src/lib/robby-engine';
import {robbyCopy} from '../src/lib/robby-copy';
import {ROBBY_ACK_REVISION} from '../src/lib/robby-storage';
const route='/de/jacktools-robby-quest/';
test.beforeEach(async({page},info)=>{
 if(info.title.startsWith('prototype regression:'))await useRobbyPrototype(page);
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.route('**/*',r=>['127.0.0.1','localhost'].includes(new URL(r.request().url()).hostname)?r.continue():r.abort());
});
async function confirm(page:import('@playwright/test').Page){
 await expect(page.locator('#robby-shell')).toHaveAttribute('data-state','ready',{timeout:45000});
 await expect(page.locator('#robby-entry')).toBeVisible();
 for(const input of await page.locator('#robby-entry input').all())await input.check();
 await page.locator('#robby-entry-confirm').click();
}
async function start(page:import('@playwright/test').Page){
 await (await page.locator('#robby-quick').isVisible()?page.locator('#robby-quick-restart'):page.locator('#robby-start')).click();await expect(page.locator('#robby-shell')).toHaveAttribute('data-state','countdown');
 await expect(page.locator('#robby-shell')).toHaveAttribute('data-state','playing',{timeout:30000});
}
async function restartLevel(page:import('@playwright/test').Page){
 await (await page.locator('#robby-quick').isVisible()?page.locator('#robby-quick-restart'):page.locator('#robby-restart')).click();
 await expect(page.locator('#robby-shell')).toHaveAttribute('data-state','countdown');
 await expect(page.locator('#robby-shell')).toHaveAttribute('data-state','playing',{timeout:30000});
}
// Existing board/menu regressions need a frozen selected workshop. Selection now
// starts immediately, so pause its first countdown frame through the real HUD.
async function chooseLevel(page:import('@playwright/test').Page,index:string){
 if(await page.locator('#robby-quick').isVisible())await page.locator('#robby-quick-menu').click();
 await page.locator('#robby-level-open').click();
 await page.evaluate(()=>{
  const shell=document.querySelector<HTMLElement>('#robby-shell')!,observer=new MutationObserver(()=>{
   if(shell.dataset.state==='countdown'){observer.disconnect();document.querySelector<HTMLButtonElement>('#robby-pause')!.click();}
  });observer.observe(shell,{attributes:true});
 });
 await page.locator(`[data-robby-level="${index}"]`).click();
 await expect(page.locator('#robby-shell')).toHaveAttribute('data-state','paused');
}
async function tapRobbyCell(page:import('@playwright/test').Page,x:number,y:number){
 const canvas=page.locator('#robby-canvas');await canvas.scrollIntoViewIfNeeded();
 const data=await page.locator('#robby-shell').evaluate(el=>({width:Number((el as HTMLElement).dataset.boardWidth),height:Number((el as HTMLElement).dataset.boardHeight)}));
 const rect=(await canvas.boundingBox())!,box=robbyCellBox(rect.width,rect.height,data,{x,y});
 const px=box.left+box.width/2,py=box.top+box.height/2;
 if(await page.evaluate(()=>navigator.maxTouchPoints>0))await page.touchscreen.tap(rect.x+px,rect.y+py);
 else await canvas.click({position:{x:px,y:py}});
}
async function tapRobbyDirection(page:import('@playwright/test').Page,direction:'up'|'down'|'left'|'right'){
 const p=await page.locator('#robby-shell').evaluate(el=>({x:Number((el as HTMLElement).dataset.x),y:Number((el as HTMLElement).dataset.y)}));
 const [dx,dy]=direction==='up'?[0,-1]:direction==='down'?[0,1]:direction==='left'?[-1,0]:[1,0];await tapRobbyCell(page,p.x+dx,p.y+dy);
}
test('robot puzzle: entry, movement, final moves, pause, countdown, restart and touch controls',async({page},info)=>{
 test.setTimeout(150000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(route);await confirm(page);
 const background=await page.locator('#robby-view').evaluate(el=>getComputedStyle(el).backgroundImage);expect(background).toContain('/images/robby-workshop-background.webp');
 expect((await page.request.get('/images/robby-workshop-background.webp')).ok()).toBe(true);
 await page.locator('#robby-sound').uncheck();
 const shell=page.locator('#robby-shell'),overlay=page.locator('#robby-overlay');
 await page.locator('.robby-menu summary').click();
 for(const selector of ['#robby-stage','#robby-overlay','.robby-menu']){
  const size=await page.locator(selector).evaluate(el=>({scroll:el.scrollHeight,client:el.clientHeight,overflow:getComputedStyle(el).overflowY}));
  expect(size.scroll).toBeLessThanOrEqual(size.client+2);expect(['auto','scroll']).not.toContain(size.overflow);
 }
 await page.locator('.robby-menu summary').click();await start(page);
 expect(Number(await shell.getAttribute('data-robot-width'))).toBeLessThanOrEqual(1);expect(Number(await shell.getAttribute('data-robot-height'))).toBeLessThanOrEqual(1);
 await expect(shell).toHaveAttribute('data-x','2');await expect(shell).toHaveAttribute('data-y','8');
 await page.keyboard.press('ArrowUp');await expect(shell).toHaveAttribute('data-moves','1');await expect(shell).toHaveAttribute('data-y','7');
 await expect(page.locator('#robby-undo, #robby-menu-undo')).toHaveCount(0);
 await page.keyboard.press('KeyZ');await expect(shell).toHaveAttribute('data-moves','1');await expect(shell).toHaveAttribute('data-y','7');
 await expect(page.locator('#robby-view')).toHaveAttribute('data-moss-texture','loaded');
 // The screenshot captures the real rendered prototype, not the concept image.
 await page.locator('#robby-stage').screenshot({path:info.outputPath('robby-workshop.png')});
 await page.locator('#robby-stage').focus();
 await page.keyboard.press('Space');await expect(shell).toHaveAttribute('data-state','paused');await expect(overlay).toBeVisible();
 const moves=await shell.getAttribute('data-moves');await page.keyboard.press('ArrowUp');await expect(shell).toHaveAttribute('data-moves',moves!);
 await start(page);await page.locator('#robby-pause').click();
 await restartLevel(page);await expect(shell).toHaveAttribute('data-moves','0');
 await expect(page.locator('#robby-cancel')).toBeHidden();
 await page.keyboard.press('KeyR');await expect(shell).toHaveAttribute('data-state','restart');await page.locator('#robby-cancel').click();await start(page);
 // A real tap/click moves once, and releasing capture stops repeated moves.
 await tapRobbyDirection(page,'down');await expect(shell).toHaveAttribute('data-y','9');
 await page.waitForTimeout(500);await expect(shell).toHaveAttribute('data-y','9');
 await page.locator('#robby-pause').click();
 if(info.project.name==='desktop'&&await page.evaluate(()=>document.fullscreenEnabled)){
  await page.locator('.robby-settings .robby-fullscreen').click();await expect.poll(()=>page.evaluate(()=>document.fullscreenElement?.id)).toBe('robby-shell');
  await expect(page.locator('.robby-hud .robby-fullscreen')).toHaveAttribute('aria-pressed','true');await page.evaluate(()=>document.exitFullscreen());
 }
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 expect(errors).toEqual([]);
});
test('pause menu keeps document links only in the privacy overlay',async({page})=>{
 test.setTimeout(180000);
 for(const lang of ['de','en','es','fr'] as const){
  await page.goto(`/${lang}/jacktools-robby-quest/`);
  if(lang==='de')await confirm(page);
  else await expect(page.locator('#robby-shell')).toHaveAttribute('data-state','ready',{timeout:45000});
  await page.locator('#robby-sound').uncheck();await page.locator('#robby-music').uncheck();
  await start(page);await page.locator('#robby-pause').click();
  await expect(page.locator('#robby-shell')).toHaveAttribute('data-state','paused');
  for(const kind of ['privacy','terms','usage'] as const){
   await expect(page.locator(`.robby-menu a[href="/${lang}/jacktools-robby-quest-${kind}/"]`)).toHaveCount(0);
  }
  await page.locator('#robby-review').click();await expect(page.locator('#robby-entry')).toBeVisible();
  for(const kind of ['privacy','terms','usage'] as const){
   const link=page.locator(`#robby-entry a[href="/${lang}/jacktools-robby-quest-${kind}/"]`);
   await expect(link).toBeVisible();await expect(link).toContainText(robbyCopy[lang][kind]);
  }
  await page.locator('#robby-entry-confirm').click();
 }
});
test('confirmations persist, are separate from other games, and cannot be bypassed after withdrawal',async({page})=>{
 test.setTimeout(120000);await page.goto(route);await confirm(page);await page.reload();
 await expect(page.locator('#robby-shell')).toHaveAttribute('data-state','ready',{timeout:45000});await expect(page.locator('#robby-entry')).not.toBeVisible();
 expect(await page.evaluate(()=>localStorage.getItem('jacktools.robby-quest.entry.v1'))).toBe(ROBBY_ACK_REVISION);
 expect(await page.evaluate(()=>localStorage.getItem('jacktools-invaders-entry-v1'))).toBeNull();
 await page.locator('#robby-review').click();await page.locator('#robby-entry-revoke').click();
 await page.keyboard.press('Escape');await expect(page.locator('#robby-entry')).toBeVisible();await expect(page.locator('#robby-entry-confirm')).toBeDisabled();
 expect(await page.evaluate(()=>localStorage.getItem('jacktools.robby-quest.entry.v1'))).toBeNull();
 await expect(page.locator('#robby-entry a').last()).toHaveAttribute('href','/de/jacktools-robby-quest-info/');
});
test('catalogue and four localized information pages include SEO and game documents',async({page})=>{
 for(const lang of ['de','en','es','fr'] as const){
  const c=robbyCopy[lang];await page.goto(`/${lang}/`);
  await expect(page.locator('.game-tile')).toHaveCount(3);await expect(page.locator('.robby-tile .game-launch')).toHaveAttribute('href',`/${lang}/jacktools-robby-quest/`);
  await page.locator('.robby-tile .game-more-info').click();await expect(page.locator('h1')).toHaveText('JackTools Robby Quest');
  await expect(page.locator('meta[name=description]')).toHaveAttribute('content',c.description);
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content','https://games.jacktools.net/images/robby-quest-chapter8-level76.png');
  await expect(page.locator('link[hreflang]')).toHaveCount(5);
  for(const kind of ['privacy','terms','usage'] as const){
   await page.goto(`/${lang}/jacktools-robby-quest-${kind}/`);await expect(page.locator('h1')).toHaveText(c[kind]);
   await expect(page.locator('html')).toHaveAttribute('lang',lang);
   if(kind==='privacy')await expect(page.locator('article')).toContainText('jacktools.robby-quest.entry.v1');
   await page.emulateMedia({media:'print'});await expect(page.locator('.site-header')).toBeHidden();await expect(page.locator('article')).toBeVisible();await page.emulateMedia({media:'screen'});
  }
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 }
 const xml=await(await page.request.get('/sitemap.xml')).text();expect(xml).toContain('jacktools-robby-quest-info/');expect(xml).not.toContain('jacktools-robby-quest-privacy/');
});
test('blocked storage keeps page-local acknowledgement and renderer failure has a useful fallback',async({page})=>{
 test.setTimeout(120000);
 await page.addInitScript(()=>{Storage.prototype.setItem=function(){throw new DOMException('blocked','SecurityError');};});
 await page.goto(route);await confirm(page);await expect(page.locator('#robby-entry')).not.toBeVisible();
 await page.locator('#robby-review').click();await expect(page.locator('#robby-entry-status')).toContainText('blockiert');
 await expect(page.locator('#robby-entry input:checked')).toHaveCount(3);
 await page.locator('#robby-entry-confirm').click();
 await page.addInitScript(()=>{const original=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(this:HTMLCanvasElement,type:string,...args:unknown[]){if(type.includes('webgl'))return null;return (original as Function).call(this,type,...args);} as typeof original;});
 await page.reload();await expect(page.locator('#robby-shell')).toHaveAttribute('data-state','error');
 await expect(page.locator('#robby-title')).toContainText('WebGL');await expect(page.locator('#robby-start')).toBeDisabled();
});
test('information and documents remain readable without JavaScript and in large themed text',async({browser},info)=>{
 const context=await browser.newContext({javaScriptEnabled:false,viewport:info.project.use.viewport}),page=await context.newPage();
 await page.route('**/*',r=>['127.0.0.1','localhost'].includes(new URL(r.request().url()).hostname)?r.continue():r.abort());
 for(const lang of ['de','en','es','fr'] as const){
  await page.goto(`/${lang}/jacktools-robby-quest-info/`);await expect(page.locator('h1')).toHaveText('JackTools Robby Quest');
  for(const style of ['technical','minimal','soft','warm'])for(const theme of ['light','dark']){
   await page.locator('html').evaluate((el,{style,theme})=>Object.assign(el.dataset,{style,theme,fontSize:'3'}),{style,theme});
   expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  }
 }
 await page.goto(route);await expect(page.locator('noscript p')).toContainText(robbyCopy.de.noJs);await expect(page.locator('noscript a')).toHaveAttribute('href','/de/jacktools-robby-quest-usage/');await context.close();
});
test('workshop artwork frames the board without a second outer block wall',async({page},info)=>{
 test.setTimeout(90000);await page.goto(route);await confirm(page);await page.locator('#robby-sound').uncheck();await start(page);
 await expect(page.locator('#robby-view')).toHaveAttribute('data-moss-texture','loaded');
 await expect(page.locator('#robby-view')).toHaveAttribute('data-portal-texture','loaded');
 await expect(page.locator('#robby-view')).toHaveAttribute('data-portal-state','locked');
 for(const selector of ['.robby-hud']){
  await expect(page.locator(selector)).toBeVisible();
  expect(await page.locator(selector).evaluate(el=>getComputedStyle(el).backgroundImage)).toContain(selector==='.robby-hud'?'robby-workshop-background.webp':'robby-workshop-panels.svg');
 }
 const fit=await page.locator('#robby-view').evaluate(el=>({height:el.getBoundingClientRect().height,artHeight:parseFloat(getComputedStyle(el).backgroundSize.split(',')[0].split(' ')[1])}));
 expect(fit.artHeight).toBeLessThanOrEqual(fit.height+1);
 await page.locator('#robby-view').screenshot({path:info.outputPath('workshop-frame.png')});
 await page.locator('.robby-hud').screenshot({path:info.outputPath('workshop-hud.png')});
 await expect(page.locator('.robby-bottom,.robby-touch,[data-direction]')).toHaveCount(0);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.locator('#robby-pause').click();
});

test('prototype regression: a falling stone visibly crushes Robby before showing the restart menu',async({page},info)=>{
 test.setTimeout(120000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(route);await confirm(page);await page.locator('#robby-sound').uncheck();await start(page);
 const shell=page.locator('#robby-shell'),view=page.locator('#robby-view');
 for(const x of [3,4,5]){await page.keyboard.press('ArrowRight');await expect(shell).toHaveAttribute('data-x',String(x));}
 await expect(shell).toHaveAttribute('data-state','impact');
 await expect(page.locator('#robby-overlay')).toBeHidden();await expect(view).toHaveAttribute('data-impact-pose','crushed');
 await expect(shell).toHaveAttribute('data-state','lost',{timeout:30000});
 await view.screenshot({path:info.outputPath('robby-crushed.png')});
 await expect(view).toHaveAttribute('data-impact-pose','crushed');await expect(page.locator('#robby-overlay')).toBeVisible();
 await page.locator('#robby-quick-restart').click();await expect(view).toHaveAttribute('data-impact-pose','normal');
 await expect(shell).toHaveAttribute('data-x','2');await expect(shell).toHaveAttribute('data-moves','0');
 expect(errors).toEqual([]);
});

test('fullscreen workshop fills wide margins without cropping the puzzle',async({page},info)=>{
 test.skip(info.project.name!=='desktop','Desktop fullscreen regression');test.setTimeout(120000);
 await page.goto(route);await confirm(page);await page.locator('#robby-sound').uncheck();await start(page);
 const view=page.locator('#robby-view');
 for(const width of [1920,2560]){
  await page.setViewportSize({width,height:1080});
  await page.locator('.robby-hud .robby-fullscreen').click();
  await expect.poll(()=>page.evaluate(()=>document.fullscreenElement?.id)).toBe('robby-shell');
  await expect.poll(()=>view.evaluate(el=>Math.round(el.getBoundingClientRect().width))).toBe(width);
  expect(await view.evaluate(el=>getComputedStyle(el).backgroundSize)).toMatch(/, 240px 300px$/);
  expect(await view.evaluate(el=>getComputedStyle(el).backgroundImage)).toContain('robby-workshop-panels.svg');
  expect(await view.evaluate(el=>getComputedStyle(el).backgroundRepeat)).toBe('no-repeat, repeat');
  await expect(page.locator('#robby-shell')).toHaveAttribute('data-state','playing');
  await expect(page.locator('#robby-shell')).toHaveAttribute('data-x','2');
  const bounds=await view.evaluate(el=>({view:el.getBoundingClientRect().height,art:parseFloat(getComputedStyle(el).backgroundSize.split(',')[0].split(' ')[1]),bottom:el.getBoundingClientRect().bottom,shell:document.querySelector('#robby-shell')!.getBoundingClientRect().bottom}));
  expect(bounds.art).toBeLessThanOrEqual(bounds.view+1);expect(bounds.bottom).toBeLessThanOrEqual(bounds.shell+1);
  if(width===2560)await page.locator('#robby-stage').screenshot({path:info.outputPath('fullscreen-workshop.png')});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.evaluate(()=>document.exitFullscreen());
 }
 await page.locator('#robby-pause').click();
});

test('workshop music has its own switch and stays silent while paused or disabled',async({page})=>{
 test.setTimeout(180000);
 await page.addInitScript(()=>{
  const stats={created:0};Object.assign(window,{__robbyMusicAudio:stats});
  const original=AudioContext.prototype.createOscillator;
  AudioContext.prototype.createOscillator=function(){stats.created++;return original.call(this);};
 });
 const count=()=>page.evaluate(()=>(window as typeof window&{__robbyMusicAudio:{created:number}}).__robbyMusicAudio.created);
 await page.goto(route);await confirm(page);await page.locator('#robby-sound').uncheck();
 await expect(page.locator('#robby-music')).toBeChecked();expect(await count()).toBe(0);
 await start(page);await expect.poll(count).toBeGreaterThan(0);
 await page.locator('#robby-pause').click();await page.waitForTimeout(300);
 const paused=await count();await page.waitForTimeout(500);expect(await count()).toBe(paused);
 await page.locator('#robby-music').uncheck();await start(page);await page.waitForTimeout(500);expect(await count()).toBe(paused);
 await page.locator('#robby-pause').click();await page.locator('#robby-music').check();
 await expect(page.locator('#robby-sound')).not.toBeChecked();await start(page);
 await expect.poll(count).toBeGreaterThan(paused);await page.locator('#robby-pause').click();
});

test('prototype regression: second workshop: a falling bomb explodes on Robby and resets cleanly',async({page},info)=>{
 test.setTimeout(240000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(route);await confirm(page);await page.locator('#robby-sound').uncheck();await page.locator('#robby-music').uncheck();
 const shell=page.locator('#robby-shell'),select=page.locator('#robby-journey');
 await chooseLevel(page,'1');await expect(shell).toHaveAttribute('data-level','2');await expect(shell).toHaveAttribute('data-bricks','1');
 await start(page);await page.locator('#robby-view').screenshot({path:info.outputPath('energy-chamber.png')});
 const move=async(key:string,axis:'x'|'y',value:number)=>{await page.keyboard.press(key);await expect(shell).toHaveAttribute('data-'+axis,String(value));};
 for(const y of [7,6,5])await move('ArrowUp','y',y);
 for(const x of [4,5])await move('ArrowRight','x',x);
 await move('ArrowUp','y',4);await move('ArrowRight','x',6);
 // Deliberately stay under the released bomb: no ground-impact countdown may save Robby.
 await expect(shell).toHaveAttribute('data-phase','lost',{timeout:30000});
 await expect(shell).toHaveAttribute('data-bombs','0');await expect(shell).toHaveAttribute('data-armed','0');
 await expect(shell).toHaveAttribute('data-bricks','0');
 await expect(shell).toHaveAttribute('data-state','lost',{timeout:30000});
 await expect(page.locator('#robby-body')).toContainText('Energieexplosion');
 await page.locator('#robby-view').screenshot({path:info.outputPath('energy-bomb-impact.png')});
 await start(page);
 await expect(shell).toHaveAttribute('data-bricks','1');await expect(shell).toHaveAttribute('data-bombs','1');await expect(shell).toHaveAttribute('data-moves','0');
 await page.locator('#robby-pause').click();await chooseLevel(page,'0');await expect(shell).toHaveAttribute('data-level','1');await expect(shell).toHaveAttribute('data-bombs','0');
 await chooseLevel(page,'1');await expect(shell).toHaveAttribute('data-level','2');await expect(page.locator('#robby-level-title')).toContainText('Energiekammer');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);expect(errors).toEqual([]);
});

test('mobile level chooser remains readable and does not create an inner menu scrollbar',async({page},info)=>{
 test.skip(info.project.name!=='mobile','Mobile menu regression');test.setTimeout(90000);
 await page.goto(route);await confirm(page);await chooseLevel(page,'1');
 await expect(page.locator('#robby-shell')).toHaveAttribute('data-level','2');
 const size=await page.locator('.robby-menu').evaluate(el=>({scroll:el.scrollHeight,client:el.clientHeight}));expect(size.scroll).toBeLessThanOrEqual(size.client+2);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await expect(page.locator('#robby-body')).toHaveText(robbyCampaignCopy('de').bodies[1]);
});

test('an irreversibly blocked portal opens the menu without a death animation and allows restarting',async({page},info)=>{
 test.skip(info.project.name!=='desktop','Controller regression');test.setTimeout(150000);
 const errors:string[]=[];page.on('pageerror',error=>errors.push(error.message));
 // Replace only level data, not physics, route analysis or controller.
 // Restart repeats the fixture; the selector loads the real second workshop.
 const fixture=['#######','#R#O..#','#.#.E.#','#...#.#','#######'];
 let installed=false;
 await page.route('**/src/lib/robby-engine.ts*',async route=>{
  const response=await route.fetch(),source=await response.text();
  const renamed=source.replace(/export function robbyLevelRows\(/,'function fixtureOriginalLevelRows(');
  expect(renamed).not.toBe(source);installed=true;
  await route.fulfill({response,body:renamed+`\nexport function robbyLevelRows(level=0){return level===0?${JSON.stringify(fixture)}:fixtureOriginalLevelRows(level);}\n`});
 });
 await page.goto(route);await confirm(page);expect(installed).toBe(true);
 await page.locator('#robby-sound').uncheck();await page.locator('#robby-music').uncheck();
 const shell=page.locator('#robby-shell');
 await page.locator('#robby-start').click();
 await expect(shell).toHaveAttribute('data-state','blocked',{timeout:45000});
 await expect(shell).toHaveAttribute('data-phase','playing');await expect(page.locator('#robby-overlay')).toBeVisible();
 await expect(page.locator('#robby-title')).toHaveText(robbyCopy.de.blockedTitle);
 await expect(page.locator('#robby-body')).toHaveText(robbyCopy.de.blockedBody);
 await expect(page.locator('#robby-quick')).toBeVisible();await page.locator('#robby-quick-menu').click();
 await expect(page.locator('#robby-start')).toContainText(robbyCopy.de.restart);
 const tick=await shell.getAttribute('data-tick');await page.waitForTimeout(600);await expect(shell).toHaveAttribute('data-tick',tick!);
 await page.locator('#robby-start').click();await expect(shell).toHaveAttribute('data-state','countdown');
 await expect(shell).toHaveAttribute('data-moves','0');
 await expect(shell).toHaveAttribute('data-state','blocked',{timeout:45000});
 await chooseLevel(page,'1');
 await expect(shell).toHaveAttribute('data-level','2');await expect(shell).toHaveAttribute('data-state','paused');
 await expect(page.locator('#robby-hearts')).toHaveText('0 / 8');expect(errors).toEqual([]);
});

test('energy bomb discharge remains audible when an explosion immediately opens the blocked menu, and respects mute',async({page},info)=>{
 test.skip(info.project.name!=='desktop','Audio/controller regression');test.setTimeout(120000);
 const errors:string[]=[];page.on('pageerror',error=>errors.push(error.message));
 await page.addInitScript(()=>{
  const stats={starts:0,end:0,suspensions:[] as number[]};Object.assign(window,{__robbyBlastAudio:stats});
  const start=AudioBufferSourceNode.prototype.start,stop=AudioBufferSourceNode.prototype.stop,suspend=AudioContext.prototype.suspend;
  AudioBufferSourceNode.prototype.start=function(...args:Parameters<typeof start>){stats.starts++;return start.apply(this,args);};
  AudioBufferSourceNode.prototype.stop=function(at=0){stats.end=Math.max(stats.end,at);return stop.call(this,at);};
  AudioContext.prototype.suspend=function(){stats.suspensions.push(this.currentTime);return suspend.call(this);};
 });
 const fixture=['#########','#R..X..E#','#########','#D......#','#########'];
 await page.route('**/src/lib/robby-engine.ts*',async route=>{
  const response=await route.fetch(),source=await response.text();
  const renamed=source.replace(/export function newRobby\(/,'function fixtureOriginalNewRobby(');expect(renamed).not.toBe(source);
  await route.fulfill({response,body:renamed+`\nexport function newRobby(){const s=fixtureOriginalNewRobby(${JSON.stringify(fixture)});s.objects[0].fuse=1;return s;}\n`});
 });
 const stats=()=>page.evaluate(()=>(window as typeof window&{__robbyBlastAudio:{starts:number;end:number;suspensions:number[]}}).__robbyBlastAudio);
 await page.goto(route);await confirm(page);await page.locator('#robby-music').uncheck();
 await expect(page.locator('#robby-sound')).toBeChecked();
 await page.locator('#robby-start').click();
 await expect(page.locator('#robby-shell')).toHaveAttribute('data-state','blocked',{timeout:45000});
 await expect.poll(async()=>(await stats()).starts).toBe(1);
 await expect.poll(async()=>{const s=await stats();return (s.suspensions.at(-1)??0)>=s.end-.025;}).toBe(true);
 expect((await stats()).end).toBeGreaterThan(.7);
 if(await page.locator('#robby-quick').isVisible())await page.locator('#robby-quick-menu').click();
 await page.locator('#robby-sound').uncheck();await page.locator('#robby-start').click();
 await expect(page.locator('#robby-shell')).toHaveAttribute('data-state','countdown');
 await expect(page.locator('#robby-shell')).toHaveAttribute('data-state','blocked',{timeout:45000});
 expect((await stats()).starts).toBe(1);expect(errors).toEqual([]);
});

test('portal dissolves the old workshop, reveals the next during a frozen countdown, and clears held input',async({page},info)=>{
 test.skip(info.project.name!=='desktop','Automatic level progression');test.setTimeout(240000);
 const errors:string[]=[];page.on('pageerror',error=>errors.push(error.message));
 // Tiny real-grid fixtures exercise the complete portal/controller/scene path.
 // Different dimensions and object counts also verify recreation of the scene.
 const fixtures=Array.from({length:ROBBY_LEVEL_COUNT},(_,i)=>i===0?['#####','#RhE#','#####']:['#######','#Rh.E.#','#..O..#','#######']);
 await page.route('**/src/lib/robby-engine.ts*',async route=>{
  const response=await route.fetch(),source=await response.text();
  const renamed=source.replace(/export function robbyLevelRows\(/,'function fixtureOriginalLevelRows(');expect(renamed).not.toBe(source);
  await route.fulfill({response,body:renamed+`\nexport function robbyLevelRows(level=0){return ${JSON.stringify(fixtures)}[level] ?? fixtureOriginalLevelRows(level);}\n`});
 });
 await page.goto(route);await confirm(page);await page.locator('.robby-menu-extras summary').click();await page.locator('.robby-menu [data-publication-value="never"]').click();await page.locator('.robby-menu-extras summary').click();await page.locator('#robby-sound').uncheck();await page.locator('#robby-music').uncheck();await start(page);
 const shell=page.locator('#robby-shell'),overlay=page.locator('#robby-overlay');
 await page.keyboard.press('ArrowRight');await expect(shell).toHaveAttribute('data-hearts','1');
 await page.evaluate(()=>{
  const overlay=document.querySelector<HTMLElement>('#robby-overlay')!,shell=document.querySelector('#robby-shell')!;
  const stats={menuVisible:false,states:[] as (string|null)[],fades:[] as (string|null)[]};Object.assign(window,{__robbyPortalTransition:stats});
  new MutationObserver(records=>{for(const r of records){
   if(r.target===overlay&&(r.oldValue===null||!overlay.hidden))stats.menuVisible=true;
   if(r.target===shell)stats.states.push(r.oldValue,shell.getAttribute('data-state'));
  }}).observe(overlay,{attributes:true,attributeFilter:['hidden'],attributeOldValue:true});
  new MutationObserver(records=>{for(const r of records)stats.states.push(r.oldValue,shell.getAttribute('data-state'));}).observe(shell,{attributes:true,attributeFilter:['data-state'],attributeOldValue:true});
  const canvas=document.querySelector('#robby-canvas')!;
  new MutationObserver(records=>{for(const r of records)stats.fades.push(r.oldValue,canvas.getAttribute('data-level-fade'));}).observe(canvas,{attributes:true,attributeFilter:['data-level-fade'],attributeOldValue:true});
 });
 await page.keyboard.down('ArrowRight');await expect(shell).toHaveAttribute('data-level','2',{timeout:30000});
 await expect(shell).toHaveAttribute('data-state','countdown');await expect(shell).toHaveAttribute('data-phase','playing');await expect(overlay).toBeHidden();
 await expect(shell).toHaveAttribute('data-tick','0');await expect(page.locator('#robby-countdown')).toBeVisible();
 await expect(shell).toHaveAttribute('data-moves','0');await expect(shell).toHaveAttribute('data-hearts','0');
 // Simulate the OS repeating a still-held key after the portal transition.
 await page.keyboard.down('ArrowRight');await page.waitForTimeout(450);await expect(shell).toHaveAttribute('data-moves','0');await expect(shell).toHaveAttribute('data-tick','0');await page.keyboard.up('ArrowRight');
 await expect(shell).toHaveAttribute('data-state','playing',{timeout:30000});
 await expect(page.locator('#robby-canvas')).toHaveCSS('opacity','1');
 const transition=await page.evaluate(()=>(window as typeof window&{__robbyPortalTransition:{menuVisible:boolean;states:(string|null)[];fades:(string|null)[]}}).__robbyPortalTransition);
 expect(transition.menuVisible).toBe(false);expect(transition.states.every(state=>['playing','exit-beam','level-complete','transition','countdown'].includes(state??''))).toBe(true);expect(transition.fades).toContain('out');expect(transition.fades).toContain('in');
 for(let level=2;level<=ROBBY_LEVEL_COUNT;level++){
  for(const x of [2,3]){await page.keyboard.press('ArrowRight');await expect(shell).toHaveAttribute('data-x',String(x));}
  await page.keyboard.press('ArrowRight');
  if(level<ROBBY_LEVEL_COUNT){await expect(shell).toHaveAttribute('data-level',String(level+1));await expect(overlay).toBeHidden();await expect(shell).toHaveAttribute('data-state','countdown');await expect(shell).toHaveAttribute('data-state','playing',{timeout:30000});}
 }
 await expect(shell).toHaveAttribute('data-state','won');await expect(overlay).toBeVisible();await expect(page.locator('#robby-body')).toHaveText(robbyCopy.de.completeBody);
 expect(errors).toEqual([]);
});

test('prototype regression: new pressure workshop: crate powers its gate, restart resets the circuit, and all new workshops load',async({page},info)=>{
 test.skip(info.project.name!=='desktop','Real workshop rendering regression');test.setTimeout(240000);
 const errors:string[]=[];page.on('pageerror',error=>errors.push(error.message));
 await page.goto(route);await confirm(page);await page.locator('#robby-sound').uncheck();await page.locator('#robby-music').uncheck();
 const shell=page.locator('#robby-shell'),select=page.locator('#robby-journey');
 await expect(select.locator('[data-robby-level]')).toHaveCount(ROBBY_LEVEL_COUNT);await chooseLevel(page,'2');
 await expect(page.locator('#robby-level-title')).toContainText(robbyCopy.de.level3);await expect(page.locator('#robby-body')).toHaveText(robbyCopy.de.level3Body);
 await expect(shell).toHaveAttribute('data-crates','1');await expect(shell).toHaveAttribute('data-open-gates','0');await start(page);
 const move=async(key:string,x:number,y:number)=>{await page.keyboard.press(key);await expect(shell).toHaveAttribute('data-x',String(x));await expect(shell).toHaveAttribute('data-y',String(y));};
 for(const [key,x,y] of [
  ['ArrowUp',2,6],['ArrowRight',3,6],['ArrowUp',3,5],['ArrowUp',3,4],['ArrowRight',4,4],['ArrowRight',5,4],
  ['ArrowDown',5,5],['ArrowUp',5,4],['ArrowLeft',4,4],['ArrowLeft',3,4],['ArrowDown',3,5],['ArrowRight',4,5],['ArrowRight',5,5]
 ] as const)await move(key,x,y);
 await expect(shell).toHaveAttribute('data-open-gates','1');await expect(shell).toHaveAttribute('data-state','playing');
 await page.locator('#robby-view').screenshot({path:info.outputPath('pressure-workshop-powered.png')});
 await page.locator('#robby-pause').click();await restartLevel(page);
 await expect(shell).toHaveAttribute('data-open-gates','0');await expect(shell).toHaveAttribute('data-crates','1');await expect(shell).toHaveAttribute('data-moves','0');
 await page.locator('#robby-pause').click();await chooseLevel(page,'3');await expect(shell).toHaveAttribute('data-crates','2');await expect(page.locator('#robby-level-title')).toContainText(robbyCopy.de.level4);
 await chooseLevel(page,'4');await expect(shell).toHaveAttribute('data-level','5');await expect(page.locator('#robby-level-title')).toContainText(robbyCopy.de.level5);await expect(page.locator('#robby-body')).toHaveText(robbyCopy.de.level5Body);
 await start(page);await page.locator('#robby-view').screenshot({path:info.outputPath('weight-transfer.png')});
 await expect(shell).toHaveAttribute('data-state','playing');expect(errors).toEqual([]);
});

test('mobile chooser offers five translated workshops without an inner menu scrollbar',async({page},info)=>{
 test.skip(info.project.name!=='mobile','Mobile circuit menu');test.setTimeout(90000);
 await page.goto(route);await confirm(page);const select=page.locator('#robby-journey');await expect(select.locator('[data-robby-level]')).toHaveCount(ROBBY_LEVEL_COUNT);
 await chooseLevel(page,'4');await expect(page.locator('#robby-body')).toHaveText(robbyCampaignCopy('de').bodies[4]);
 const size=await page.locator('.robby-menu').evaluate(el=>({scroll:el.scrollHeight,client:el.clientHeight}));expect(size.scroll).toBeLessThanOrEqual(size.client+2);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});

test('removing moss below a weighted plate drops its crate and closes the gate; falling cargo can crush Robby',async({page},info)=>{
 test.skip(info.project.name!=='desktop','Crate gravity and circuit controller');test.setTimeout(150000);
 const errors:string[]=[];page.on('pageerror',error=>errors.push(error.message));
 const fixture=['#########','#RC1.I.E#','#mmmm#mm#','#....#..#','#########'];
 await page.route('**/src/lib/robby-engine.ts*',async route=>{
  const response=await route.fetch(),source=await response.text();
  const renamed=source.replace(/export function newRobby\(/,'function fixtureOriginalNewRobby(');expect(renamed).not.toBe(source);
  await route.fulfill({response,body:renamed+`\nexport function newRobby(){return fixtureOriginalNewRobby(${JSON.stringify(fixture)});}\n`});
 });
 await page.goto(route);await confirm(page);await page.locator('#robby-sound').uncheck();await page.locator('#robby-music').uncheck();await start(page);
 const shell=page.locator('#robby-shell');
 await page.keyboard.press('ArrowRight');await expect(shell).toHaveAttribute('data-open-gates','1');
 await page.keyboard.press('ArrowDown');await expect(shell).toHaveAttribute('data-y','2');
 // Keep walking through the shaft so the escape does not depend on test-driver latency.
 await page.keyboard.down('ArrowRight');await expect(shell).toHaveAttribute('data-x','4');await page.keyboard.up('ArrowRight');
 await expect(shell).toHaveAttribute('data-open-gates','0');await expect(shell).toHaveAttribute('data-state','blocked',{timeout:45000});
 await expect(page.locator('#robby-title')).toHaveText(robbyCopy.de.blockedTitle);
 await expect(page.locator('#robby-view')).toHaveAttribute('data-impact-pose','normal');
 await start(page); // The dead-end menu restarts the same puzzle directly.
 await page.keyboard.press('ArrowRight');await expect(shell).toHaveAttribute('data-open-gates','1');
 await page.keyboard.press('ArrowDown');await expect(shell).toHaveAttribute('data-y','2');
 await page.keyboard.press('ArrowRight'); // Stay underneath this time.
 await expect(shell).toHaveAttribute('data-state','lost',{timeout:45000});
 await expect(page.locator('#robby-view')).toHaveAttribute('data-impact-pose','crushed');
 await expect(page.locator('#robby-body')).toHaveText(robbyCopy.de.lostBody);expect(errors).toEqual([]);
});

test('pausing a portal fade or new-level countdown never leaves an invisible board or a won intermediate menu',async({page},info)=>{
 test.skip(info.project.name!=='desktop','Interrupted portal animation');test.setTimeout(180000);
 await page.emulateMedia({reducedMotion:'no-preference'});const errors:string[]=[];page.on('pageerror',error=>errors.push(error.message));
 await page.route('**/src/lib/robby-engine.ts*',async route=>{
  const response=await route.fetch(),source=await response.text();
  const renamed=source.replace(/export function robbyLevelRows\(/,'function fixtureOriginalLevelRows(');expect(renamed).not.toBe(source);
  await route.fulfill({response,body:renamed+'\nexport function robbyLevelRows(){return ["#####","#RhE#","#####"];}\n'});
 });
 await page.goto(route);await confirm(page);await page.locator('.robby-menu-extras summary').click();await page.locator('.robby-menu [data-publication-value="never"]').click();await page.locator('.robby-menu-extras summary').click();await page.locator('#robby-sound').uncheck();await page.locator('#robby-music').uncheck();await start(page);
 const shell=page.locator('#robby-shell'),canvas=page.locator('#robby-canvas');
 await page.keyboard.press('ArrowRight');await expect(shell).toHaveAttribute('data-hearts','1');await page.keyboard.press('ArrowRight');
 await expect(shell).toHaveAttribute('data-state','transition');await expect(canvas).toHaveAttribute('data-level-fade','out');
 await page.locator('#robby-pause').click();await expect(shell).toHaveAttribute('data-state','paused');await expect(shell).toHaveAttribute('data-level','2');
 await expect(canvas).toHaveCSS('opacity','1');await expect(canvas).toHaveAttribute('data-level-fade','none');await start(page);
 await expect(shell).toHaveAttribute('data-moves','0');
 await page.keyboard.press('ArrowRight');await expect(shell).toHaveAttribute('data-hearts','1');await page.keyboard.press('ArrowRight');
 await expect(shell).toHaveAttribute('data-level','3');await expect(shell).toHaveAttribute('data-state','countdown');
 await page.locator('#robby-pause').click();await expect(shell).toHaveAttribute('data-state','paused');await expect(canvas).toHaveCSS('opacity','1');
 const tick=await shell.getAttribute('data-tick');await page.waitForTimeout(500);await expect(shell).toHaveAttribute('data-tick',tick!);
 await start(page);await expect(shell).toHaveAttribute('data-moves','0');await expect(canvas).toHaveCSS('opacity','1');expect(errors).toEqual([]);
});

test('prototype regression: seven-workshop chooser renders both new conveyor halls with localized guidance',async({page},info)=>{
 test.setTimeout(150000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(route);await confirm(page);const select=page.locator('#robby-journey');
 await expect(select.locator('[data-robby-level]')).toHaveCount(ROBBY_LEVEL_COUNT);
 await chooseLevel(page,'5');await expect(page.locator('#robby-level-title')).toContainText(robbyCopy.de.level6);
 await expect(page.locator('#robby-body')).toHaveText(robbyCopy.de.level6Body);
 await expect(page.locator('#robby-view')).toHaveAttribute('data-conveyors','7');
 await page.locator('#robby-stage').screenshot({path:info.outputPath('conveyor-hall.png')});
 await chooseLevel(page,'6');await expect(page.locator('#robby-level-title')).toContainText(robbyCopy.de.level7);
 await expect(page.locator('#robby-body')).toHaveText(robbyCopy.de.level7Body);
 await expect(page.locator('#robby-view')).toHaveAttribute('data-conveyors','4');
 await page.locator('#robby-stage').screenshot({path:info.outputPath('opposing-currents.png')});
 const size=await page.locator('.robby-menu').evaluate(el=>({scroll:el.scrollHeight,client:el.clientHeight}));expect(size.scroll).toBeLessThanOrEqual(size.client+2);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.locator('#robby-sound').uncheck();await page.locator('#robby-music').uncheck();await start(page);
 await page.locator('#robby-stage').screenshot({path:info.outputPath('opposing-currents-playing.png')});
 await page.locator('#robby-pause').click();expect(errors).toEqual([]);
});

test('prototype regression: belts carry cargo onto a plate, carry Robby, freeze in pause and reset on restart',async({page},info)=>{
 test.skip(info.project.name!=='desktop','Conveyor controller integration');test.setTimeout(180000);
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 const fixture=['###########','#R>C>>1I.E#','#mmmmmmmmm#','###########'];
 await page.route('**/src/lib/robby-engine.ts*',async request=>{
  const response=await request.fetch(),source=await response.text();
  const renamed=source.replace(/export function newRobby\(/,'function fixtureOriginalNewRobby(');expect(renamed).not.toBe(source);
  await request.fulfill({response,body:renamed+`\nexport function newRobby(){const s=fixtureOriginalNewRobby(${JSON.stringify(fixture)});s.tiles[s.width+3]='belt-right';return s;}\n`});
 });
 await page.goto(route);await confirm(page);await page.locator('#robby-sound').uncheck();await page.locator('#robby-music').uncheck();await start(page);
 const shell=page.locator('#robby-shell');await page.keyboard.press('ArrowRight');
 await expect(shell).toHaveAttribute('data-open-gates','1',{timeout:45000});
 await expect(shell).toHaveAttribute('data-x','5',{timeout:45000}); // Cargo on plate 6 stops Robby safely.
 await expect(shell).toHaveAttribute('data-state','playing');
 await page.locator('#robby-stage').screenshot({path:info.outputPath('conveyor-cargo-playing.png')});
 await page.locator('#robby-pause').click();await expect(shell).toHaveAttribute('data-state','paused');
 const tick=await shell.getAttribute('data-tick');await page.waitForTimeout(1200);await expect(shell).toHaveAttribute('data-tick',tick!);
 await page.locator('#robby-stage').screenshot({path:info.outputPath('conveyor-cargo-on-plate.png')});
 await restartLevel(page);await expect(shell).toHaveAttribute('data-x','1');
 await expect(shell).toHaveAttribute('data-open-gates','1',{timeout:45000});expect(errors).toEqual([]);
});

test('conveyors deliver Robby into moss at both ends without continuing to auto-dig',async({page},info)=>{
 test.skip(info.project.name!=='desktop','Conveyor end controller regression');test.setTimeout(150000);
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 const fixture=['#########','#m<R>m.E#','#########'];
 await page.route('**/src/lib/robby-engine.ts*',async request=>{
  const response=await request.fetch(),source=await response.text();
  const renamed=source.replace(/export function newRobby\(/,'function fixtureOriginalNewRobby(');expect(renamed).not.toBe(source);
  await request.fulfill({response,body:renamed+`\nexport function newRobby(){return fixtureOriginalNewRobby(${JSON.stringify(fixture)});}\n`});
 });
 await page.goto(route);await confirm(page);await page.locator('#robby-sound').uncheck();await page.locator('#robby-music').uncheck();await start(page);
 const shell=page.locator('#robby-shell');await page.keyboard.press('ArrowRight');
 await expect(shell).toHaveAttribute('data-x','5',{timeout:45000});await expect(shell).toHaveAttribute('data-moves','2');await expect(page.locator('#robby-moves')).toHaveText('1');
 await page.waitForTimeout(1000);await expect(shell).toHaveAttribute('data-x','5');
 await page.locator('#robby-pause').click();await restartLevel(page);
 await page.keyboard.press('ArrowLeft');await expect(shell).toHaveAttribute('data-x','1',{timeout:45000});
 await expect(shell).toHaveAttribute('data-moves','2');await expect(page.locator('#robby-moves')).toHaveText('1');await page.waitForTimeout(1000);await expect(shell).toHaveAttribute('data-x','1');
 expect(errors).toEqual([]);
});

test('prototype regression: last workshop offers restart after a crate misses plate II instead of requiring a crushing death',async({page},info)=>{
 test.skip(info.project.name!=='desktop','Reported final-workshop dead end');test.setTimeout(150000);
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 // Actual final level geometry, just after both gates were powered. Robby has
 // is about to remove the support under II, dropping the crate just one row.
 await page.route('**/src/lib/robby-engine.ts*',async request=>{
  const response=await request.fetch(),source=await response.text();
  const renamed=source.replace(/export function newRobby\(/,'function fixtureOriginalNewRobby(');expect(renamed).not.toBe(source);
  await request.fulfill({response,body:renamed+`\nexport function newRobby(rows){const s=fixtureOriginalNewRobby(rows);if(rows?.[7]?.[10]==='J'){
   s.objects[0].x=4;s.objects[0].y=5;s.objects[1].x=7;s.objects[1].y=6;
   s.player={x:6,y:7};s.tiles[7*s.width+6]='empty';
  }return s;}\n`});
 });
 await page.goto(route);await confirm(page);await chooseLevel(page,'6');
 await page.locator('#robby-sound').uncheck();await page.locator('#robby-music').uncheck();await start(page);
 const shell=page.locator('#robby-shell');await expect(shell).toHaveAttribute('data-open-gates','2');
 await page.keyboard.down('ArrowRight');await expect(shell).toHaveAttribute('data-state','blocked',{timeout:45000});await page.keyboard.up('ArrowRight');
 await expect(shell).toHaveAttribute('data-phase','playing');await expect(page.locator('#robby-title')).toHaveText(robbyCopy.de.blockedTitle);
 await expect(page.locator('#robby-view')).toHaveAttribute('data-impact-pose','normal');await expect(shell).toHaveAttribute('data-open-gates','1');
 await page.locator('#robby-stage').screenshot({path:info.outputPath('missed-plate-restart-not-death.png')});
 await start(page);await expect(shell).toHaveAttribute('data-open-gates','2');await expect(shell).toHaveAttribute('data-x','6');
 await page.locator('#robby-pause').click();expect(errors).toEqual([]);
});

test('prototype regression: a dead end gets a gentle cue and frozen fade, mute works and manual pause remains immediate',async({page},info)=>{
 test.skip(info.project.name!=='desktop','Result presentation and audio integration');test.setTimeout(180000);
 await page.emulateMedia({reducedMotion:'no-preference'});const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{
  const stats={notes:0,end:0,suspensions:[] as number[]};Object.assign(window,{__robbyResultAudio:stats});
  const start=OscillatorNode.prototype.start,stop=OscillatorNode.prototype.stop,suspend=AudioContext.prototype.suspend;
  OscillatorNode.prototype.start=function(...args:Parameters<typeof start>){if(this.type==='triangle')stats.notes++;return start.apply(this,args);};
  OscillatorNode.prototype.stop=function(at=0){if(this.type==='triangle')stats.end=Math.max(stats.end,at);return stop.call(this,at);};
  AudioContext.prototype.suspend=function(){stats.suspensions.push(this.currentTime);return suspend.call(this);};
 });
 const fixture=['#######','#R#O..#','#.#.E.#','#...#.#','#######'];
 await page.route('**/src/lib/robby-engine.ts*',async request=>{
  const response=await request.fetch(),source=await response.text();
  const renamed=source.replace(/export function newRobby\(/,'function fixtureOriginalNewRobby(');expect(renamed).not.toBe(source);
  await request.fulfill({response,body:renamed+`\nexport function newRobby(){return fixtureOriginalNewRobby(${JSON.stringify(fixture)});}\n`});
 });
 const stats=()=>page.evaluate(()=>(window as typeof window&{__robbyResultAudio:{notes:number;end:number;suspensions:number[]}}).__robbyResultAudio);
 await page.goto(route);await confirm(page);await page.locator('#robby-music').uncheck();await start(page);
 const shell=page.locator('#robby-shell'),overlay=page.locator('#robby-overlay');
 await expect(shell).toHaveAttribute('data-state','result-transition',{timeout:45000});
 const tick=await shell.getAttribute('data-tick');await expect(overlay).toBeHidden();await page.keyboard.press('ArrowDown');
 await expect(shell).toHaveAttribute('data-state','blocked',{timeout:45000});await expect(shell).toHaveAttribute('data-tick',tick!);
 await expect(overlay).toHaveAttribute('data-reveal','result');
 const style=await overlay.evaluate(el=>({name:getComputedStyle(el).animationName,duration:getComputedStyle(el).animationDuration}));
 expect(style).toEqual({name:'robby-result-fade',duration:'0.55s'});
 await expect.poll(async()=>(await stats()).notes).toBe(3);
 await expect.poll(async()=>{const s=await stats();return (s.suspensions.at(-1)??0)>=s.end-.025;}).toBe(true);
 await page.locator('#robby-quick-restart').click();await expect(shell).toHaveAttribute('data-state','countdown');await page.keyboard.press('Space');
 await expect(shell).toHaveAttribute('data-state','paused');await expect(overlay).toHaveAttribute('data-reveal','instant');expect((await stats()).notes).toBe(3);
 await page.locator('#robby-sound').uncheck();await page.emulateMedia({reducedMotion:'reduce'});await start(page);
 await expect(shell).toHaveAttribute('data-state','blocked',{timeout:45000});expect((await stats()).notes).toBe(3);
 expect(await overlay.evaluate(el=>getComputedStyle(el).animationDuration)).toBe('0.12s');
 expect(await page.locator('.robby-menu').evaluate(el=>getComputedStyle(el).animationName)).toBe('none');expect(errors).toEqual([]);
});

test('prototype regression: fragile workshops render, cracking freezes in pause and countdown, then the floor clears safely',async({page},info)=>{
 test.setTimeout(180000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(route);await confirm(page);const select=page.locator('#robby-journey'),shell=page.locator('#robby-shell');
 await expect(select.locator('[data-robby-level]')).toHaveCount(ROBBY_LEVEL_COUNT);await chooseLevel(page,'7');
 await expect(page.locator('#robby-body')).toHaveText(robbyCopy.de.level8Body);await expect(page.locator('#robby-view')).toHaveAttribute('data-fragile-floors','3');
 await page.locator('#robby-sound').uncheck();await page.locator('#robby-music').uncheck();await start(page);
 if(info.project.name==='mobile')await tapRobbyDirection(page,'right');else await page.keyboard.press('ArrowRight');
 await expect(shell).toHaveAttribute('data-x','3');await expect(shell).toHaveAttribute('data-cracking','1');
 await page.locator('#robby-pause').click();await expect(shell).toHaveAttribute('data-state','paused');
 const tick=await shell.getAttribute('data-tick');await page.waitForTimeout(800);
 await expect(shell).toHaveAttribute('data-tick',tick!);await expect(shell).toHaveAttribute('data-fragile','3');
 await page.locator('#robby-start').click();await expect(shell).toHaveAttribute('data-state','countdown');
 await expect(shell).toHaveAttribute('data-tick',tick!);await expect(shell).toHaveAttribute('data-fragile','3');
 await expect(shell).toHaveAttribute('data-state','playing',{timeout:30000});
 await expect(shell).toHaveAttribute('data-fragile','2',{timeout:45000});await expect(shell).toHaveAttribute('data-cracking','0');
 await expect(shell).toHaveAttribute('data-x','3');await expect(shell).toHaveAttribute('data-phase','playing');
 await page.locator('#robby-stage').screenshot({path:info.outputPath('fracture-chamber-playing.png')});
 await page.locator('#robby-pause').click();await chooseLevel(page,'8');
 await expect(page.locator('#robby-body')).toHaveText(robbyCopy.de.level9Body);await expect(page.locator('#robby-view')).toHaveAttribute('data-fragile-floors','3');
 await expect(page.locator('#robby-view')).toHaveAttribute('data-conveyors','4');
 await start(page);await page.locator('#robby-stage').screenshot({path:info.outputPath('fragile-transfer-playing.png')});await page.locator('#robby-pause').click();
 const size=await page.locator('.robby-menu').evaluate(el=>({scroll:el.scrollHeight,client:el.clientHeight}));expect(size.scroll).toBeLessThanOrEqual(size.client+2);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);expect(errors).toEqual([]);
});

test('stepping onto a fragile support releases cargo to a pressure plate after the warning',async({page},info)=>{
 test.skip(info.project.name!=='desktop','Delayed support/circuit integration');test.setTimeout(150000);
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.emulateMedia({reducedMotion:'no-preference'});
 const fixture=['#########','#..C....#','#RmFmm.E#','#mm.mmmm#','#mm1I...#','#########'];
 await page.route('**/src/lib/robby-engine.ts*',async request=>{
  const response=await request.fetch(),source=await response.text();
  const renamed=source.replace(/export function newRobby\(/,'function fixtureOriginalNewRobby(');expect(renamed).not.toBe(source);
  await request.fulfill({response,body:renamed+`\nexport function newRobby(){return fixtureOriginalNewRobby(${JSON.stringify(fixture)});}\n`});
 });
 await page.goto(route);await confirm(page);await page.locator('#robby-sound').uncheck();await page.locator('#robby-music').uncheck();await start(page);
 const shell=page.locator('#robby-shell');await page.keyboard.press('ArrowRight');await expect(shell).toHaveAttribute('data-x','2');
 await page.keyboard.press('ArrowRight');await expect(shell).toHaveAttribute('data-cracking','1');await page.keyboard.press('ArrowLeft');
 await expect(shell).toHaveAttribute('data-x','2');
 await page.locator('#robby-stage').screenshot({path:info.outputPath('fragile-warning-before-collapse.png')});
 await expect(shell).toHaveAttribute('data-open-gates','1',{timeout:45000});
 await expect(shell).toHaveAttribute('data-fragile','0');await expect(shell).toHaveAttribute('data-phase','playing');
 await page.locator('#robby-stage').screenshot({path:info.outputPath('fractured-support-cargo-delivered.png')});
 await page.locator('#robby-pause').click();await restartLevel(page);
 await expect(shell).toHaveAttribute('data-fragile','1');await expect(shell).toHaveAttribute('data-cracking','0');await expect(shell).toHaveAttribute('data-open-gates','0');
 expect(errors).toEqual([]);
});

test('laptop pause menus use two columns and fit short viewports in all four languages',async({page},info)=>{
 test.skip(info.project.name!=='desktop','Laptop layout regression');test.setTimeout(300000);
 for(const lang of ['de','en','es','fr'] as const){
  await page.setViewportSize({width:1280,height:720});await page.goto('/'+lang+'/jacktools-robby-quest/');
  await expect(page.locator('#robby-shell')).toHaveAttribute('data-state','ready',{timeout:45000});
  if(await page.locator('#robby-entry').isVisible()){
   for(const input of await page.locator('#robby-entry input').all())await input.check();await page.locator('#robby-entry-confirm').click();
  }
  await chooseLevel(page,'14');
  await page.locator('#robby-sound').uncheck();await page.locator('#robby-music').uncheck();await start(page);await page.locator('#robby-pause').click();
  for(const viewport of [{width:1366,height:768},{width:1280,height:720},{width:1024,height:600}]){
   await page.setViewportSize(viewport);await page.locator('#robby-shell').scrollIntoViewIfNeeded();
   const layout=await page.locator('#robby-shell').evaluate(shell=>{
    const menu=shell.querySelector('.robby-menu')!,intro=shell.querySelector('.robby-menu-intro')!,controls=shell.querySelector('.robby-menu-controls')!;
    const a=intro.getBoundingClientRect(),b=controls.getBoundingClientRect();
    const header=document.querySelector('.site-header')!.getBoundingClientRect().height;
    return {height:shell.getBoundingClientRect().height,header,display:getComputedStyle(menu).display,sideBySide:a.right<=b.left+1,sameTop:Math.abs(a.top-b.top)<2,
     overflow:[shell,menu,shell.querySelector('#robby-overlay')!].some(el=>el.scrollHeight>el.clientHeight+2||['auto','scroll'].includes(getComputedStyle(el).overflowY)),
     horizontal:document.documentElement.scrollWidth>innerWidth};
   });
   expect(layout.display).toBe('grid');expect(layout.sideBySide).toBe(true);expect(layout.sameTop).toBe(true);
   expect(layout.height,`${lang} ${viewport.width}×${viewport.height}`).toBeLessThanOrEqual(viewport.height-layout.header-16);
   expect(layout.overflow).toBe(false);expect(layout.horizontal).toBe(false);
   for(const selector of ['#robby-start','#robby-restart','#robby-review'])expect((await page.locator(selector).boundingBox())!.height).toBeGreaterThanOrEqual(44);
  }
  if(lang==='de'){
   await page.setViewportSize({width:1366,height:768});await page.locator('#robby-shell').screenshot({path:info.outputPath('laptop-pause-two-columns.png')});
   await page.locator('.robby-menu .robby-fullscreen').click();
   await expect.poll(()=>page.evaluate(()=>document.fullscreenElement?.id)).toBe('robby-shell');
   const fullscreen=await page.locator('#robby-shell').evaluate(el=>({scroll:el.scrollHeight,client:el.clientHeight}));expect(fullscreen.scroll).toBeLessThanOrEqual(fullscreen.client+2);
   await page.locator('.robby-menu .robby-fullscreen').click();
  }
 }
});

test('phone menus retain the comfortable stacked layout without a nested scroll area',async({page},info)=>{
 test.skip(info.project.name!=='mobile','Phone layout regression');test.setTimeout(90000);
 await page.goto(route);await confirm(page);await chooseLevel(page,'8');
 const size=await page.locator('.robby-menu').evaluate(el=>({display:getComputedStyle(el).display,scroll:el.scrollHeight,client:el.clientHeight}));
 expect(size.display).toBe('block');expect(size.scroll).toBeLessThanOrEqual(size.client+2);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 for(const selector of ['#robby-start','#robby-restart','#robby-review'])expect((await page.locator(selector).boundingBox())!.height).toBeGreaterThanOrEqual(44);
});

test('prototype regression: switch workshops latch gates, reverse marked belts, pause safely and reset on restart',async({page},info)=>{
 test.setTimeout(240000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(route);await confirm(page);await page.locator('#robby-sound').uncheck();await page.locator('#robby-music').uncheck();
 const shell=page.locator('#robby-shell'),view=page.locator('#robby-view');
 await expect(page.locator('[data-robby-level]')).toHaveCount(ROBBY_LEVEL_COUNT);
 await chooseLevel(page,'9');await expect(shell).toHaveAttribute('data-level','10');
 await expect(view).toHaveAttribute('data-switches','1');await start(page);
 // The same switch is reachable with ordinary board taps, no new action binding.
 const move=async(direction:'up'|'down'|'left'|'right',x:number,y:number)=>{
  await tapRobbyDirection(page,direction);await expect(shell).toHaveAttribute('data-x',String(x));await expect(shell).toHaveAttribute('data-y',String(y));
 };
 await move('up',2,6);await move('up',2,5);await move('right',3,5);await move('right',4,5);
 await expect(shell).toHaveAttribute('data-latched','1');await expect(shell).toHaveAttribute('data-open-gates','1');
 await page.locator('#robby-pause').click();const tick=await shell.getAttribute('data-tick');await page.waitForTimeout(500);
 await expect(shell).toHaveAttribute('data-tick',tick!);await expect(shell).toHaveAttribute('data-latched','1');
 await start(page);await page.waitForTimeout(500);await expect(shell).toHaveAttribute('data-latched','1');
 await move('left',3,5);await move('right',4,5);await expect(shell).toHaveAttribute('data-latched','0');await expect(shell).toHaveAttribute('data-open-gates','0');
 await move('left',3,5);await move('right',4,5);await page.locator('#robby-pause').click();
 await restartLevel(page);await expect(shell).toHaveAttribute('data-latched','0');await expect(shell).toHaveAttribute('data-open-gates','0');
 await page.locator('#robby-pause').click();await chooseLevel(page,'10');
 await expect(shell).toHaveAttribute('data-level','11');await expect(view).toHaveAttribute('data-conveyors','5');
 await expect(shell).toHaveAttribute('data-belt-directions','-1,-1,-1,-1,-1');await start(page);
 for(let x=3;x<=6;x++)await move('right',x,7);
 await expect(shell).toHaveAttribute('data-belt-directions','1,1,1,1,1');await expect(shell).toHaveAttribute('data-latched','1');
 await page.locator('#robby-stage').screenshot({path:info.outputPath('switch-delivery-workshop.png')});
 await page.locator('#robby-pause').click();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);expect(errors).toEqual([]);
});

test('prototype regression: transport portals work by board taps, never bounce after arrival, and deliver real workshop cargo',async({page},info)=>{
 test.setTimeout(300000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(route);await confirm(page);await page.locator('#robby-sound').uncheck();await page.locator('#robby-music').uncheck();
 const shell=page.locator('#robby-shell'),view=page.locator('#robby-view');
 await expect(page.locator('[data-robby-level]')).toHaveCount(ROBBY_LEVEL_COUNT);
 await chooseLevel(page,'11');await expect(shell).toHaveAttribute('data-level','12');await expect(view).toHaveAttribute('data-transport-pads','2');await start(page);
 const move=async(direction:'up'|'down'|'left'|'right',x:number,y:number)=>{
  await tapRobbyDirection(page,direction);await expect(shell).toHaveAttribute('data-x',String(x));await expect(shell).toHaveAttribute('data-y',String(y));
 };
 await move('up',2,6);await move('up',2,5);await move('right',3,5);await move('right',11,5);
 await expect(shell).toHaveAttribute('data-transport-locked','true');await page.waitForTimeout(600);await expect(shell).toHaveAttribute('data-x','11');
 await page.locator('#robby-pause').click();const tick=await shell.getAttribute('data-tick');await page.waitForTimeout(400);await expect(shell).toHaveAttribute('data-tick',tick!);
 await start(page);await expect(shell).toHaveAttribute('data-x','11');await move('left',10,5);await move('right',4,5);await move('left',3,5);
 await page.locator('#robby-stage').screenshot({path:info.outputPath('paired-transport-chambers.png')});
 await page.locator('#robby-pause').click();await restartLevel(page);
 await expect(shell).toHaveAttribute('data-x','2');await expect(shell).toHaveAttribute('data-transport-locked','false');await expect(shell).toHaveAttribute('data-warps','0');
 await page.locator('#robby-pause').click();await chooseLevel(page,'12');await expect(shell).toHaveAttribute('data-level','13');await expect(view).toHaveAttribute('data-transport-pads','4');await start(page);
 await move('right',3,7);await move('right',4,7);await move('down',10,8);
 for(let y=7;y>=4;y--)await move('up',10,y);await move('left',9,4);await move('right',10,4);
 for(let y=5;y<=7;y++)await move('down',10,y);await move('down',4,8);
 for(let y=7;y>=3;y--)await move('up',4,y);await move('left',3,3);
 // Queue the escape in the same browser turn as the release, rather than
 // spending Robby's warning tick on a slow test-driver round trip.
 await page.evaluate(()=>{
  const shell=document.querySelector('#robby-shell')!;
  const observer=new MutationObserver(()=>{
   if(shell.getAttribute('data-x')==='2'&&shell.getAttribute('data-y')==='3'){
    observer.disconnect();window.dispatchEvent(new KeyboardEvent('keydown',{code:'ArrowRight'}));window.dispatchEvent(new KeyboardEvent('keyup',{code:'ArrowRight'}));
   }
  });observer.observe(shell,{attributes:true,attributeFilter:['data-x','data-y']});
 });
 await tapRobbyDirection(page,'left');await expect(shell).toHaveAttribute('data-x','3');await expect(shell).toHaveAttribute('data-y','3');
 await expect(shell).toHaveAttribute('data-open-gates','1',{timeout:60000});await expect(shell).toHaveAttribute('data-state','playing');
 await page.locator('#robby-pause').click();expect(errors).toEqual([]);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});

test('narrow pause menus keep every control within the frame in all languages',async({page},info)=>{
 test.skip(info.project.name!=='desktop','Responsive width matrix uses one browser');test.setTimeout(360000);
 for(const lang of ['de','en','es','fr'] as const){
  await page.setViewportSize({width:390,height:844});await page.goto(`/${lang}/jacktools-robby-quest/`);
  await expect(page.locator('#robby-shell')).toHaveAttribute('data-state','ready',{timeout:45000});
  if(await page.locator('#robby-entry').isVisible())await confirm(page);
  await page.locator('#robby-sound').uncheck();await page.locator('#robby-music').uncheck();
  await chooseLevel(page,'12');await start(page);await page.locator('#robby-pause').click();
  for(const width of [320,360,390,480,600,768,899]){
   await page.setViewportSize({width,height:844});
   const geometry=await page.locator('.robby-menu').evaluate(menu=>{
    const rect=menu.getBoundingClientRect(),shell=document.querySelector('#robby-shell')!.getBoundingClientRect();
    const protruding=[...menu.querySelectorAll<HTMLElement>('button,label,select,a,summary,.robby-menu-brand')].filter(el=>{
     if(!el.getClientRects().length)return false;const r=el.getBoundingClientRect();return r.left<rect.left-1||r.right>rect.right+1||el.scrollWidth>el.clientWidth+2;
    }).map(el=>el.id||el.className||el.tagName);
    return {menu:rect.width,shell:shell.width,left:rect.left-shell.left,right:rect.right-shell.right,overflow:document.documentElement.scrollWidth>innerWidth,protruding};
   });
   expect(geometry,`${lang}, ${width}px`).toMatchObject({overflow:false,protruding:[]});
   expect(geometry.left).toBeGreaterThanOrEqual(0);expect(geometry.right).toBeLessThanOrEqual(0);
   for(const selector of ['#robby-start','#robby-restart','#robby-review','.robby-settings label']){
    const sizes=await page.locator(selector).evaluateAll(els=>els.map(el=>el.getBoundingClientRect().height));for(const height of sizes)expect(height).toBeGreaterThanOrEqual(44);
   }
  }
  await page.setViewportSize({width:320,height:844});await page.locator('.robby-menu-extras summary').click();
  const help=await page.locator('.robby-menu').evaluate(el=>({scroll:el.scrollWidth,client:el.clientWidth}));expect(help.scroll).toBeLessThanOrEqual(help.client+2);
  await page.locator('.robby-menu-extras summary').click();
  if(lang==='de')await page.locator('#robby-shell').screenshot({path:info.outputPath('narrow-pause-menu-320.png')});
 }
});

test('direct board taps replace the D-pad: straight runs, one-step diagonals, obstacles and keyboard takeover',async({page},info)=>{
 test.setTimeout(300000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(route);await confirm(page);await page.locator('#robby-sound').uncheck();await page.locator('#robby-music').uncheck();
 await chooseLevel(page,'11');await start(page);
 const shell=page.locator('#robby-shell'),marker=page.locator('#robby-tap-target');
 await expect(page.locator('.robby-touch,.robby-bottom,[data-direction]')).toHaveCount(0);
 await page.keyboard.press('ArrowRight');await expect(shell).toHaveAttribute('data-x','3');
 await tapRobbyCell(page,6,7);await expect(shell).toHaveAttribute('data-x','6');await expect(shell).toHaveAttribute('data-walking','false');
 await page.waitForTimeout(500);await expect(shell).toHaveAttribute('data-x','6');await expect(shell).toHaveAttribute('data-y','7');
 // More vertical than horizontal: just one cell up, no diagonal or automatic bend.
 await tapRobbyCell(page,2,2);await expect(shell).toHaveAttribute('data-y','6');await page.waitForTimeout(500);
 await expect(shell).toHaveAttribute('data-x','6');await expect(shell).toHaveAttribute('data-y','6');
 await tapRobbyCell(page,6,2);await expect(shell).toHaveAttribute('data-y','2');
 // The wall at x=8 stops the command; there is no pathfinding around it.
 await tapRobbyCell(page,11,2);await expect(shell).toHaveAttribute('data-x','7');await expect(shell).toHaveAttribute('data-walking','false');await expect(marker).toBeHidden();
 // A new aligned target replaces an in-progress run, rather than queueing it.
 await tapRobbyCell(page,7,8);await expect.poll(async()=>Number(await shell.getAttribute('data-y'))).toBeGreaterThanOrEqual(3);
 await tapRobbyCell(page,7,2);await expect(shell).toHaveAttribute('data-y','2');await expect(shell).toHaveAttribute('data-walking','false');
 // Keyboard input cancels a tap command immediately and never resumes it later.
 await tapRobbyCell(page,7,8);await page.keyboard.press('ArrowLeft');await expect(shell).toHaveAttribute('data-x','6');await expect(shell).toHaveAttribute('data-walking','false');
 const y=await shell.getAttribute('data-y');await page.waitForTimeout(500);await expect(shell).toHaveAttribute('data-y',y!);
 // Pause/countdown discard the old destination, and taps during countdown do nothing.
 await tapRobbyCell(page,6,9);await page.locator('#robby-pause').click();await expect(marker).toBeHidden();
 const paused={x:await shell.getAttribute('data-x'),y:await shell.getAttribute('data-y')};
 await page.locator('#robby-start').click();await expect(shell).toHaveAttribute('data-state','countdown');await tapRobbyCell(page,1,1);
 await expect(shell).toHaveAttribute('data-state','playing',{timeout:30000});await page.waitForTimeout(500);
 await expect(shell).toHaveAttribute('data-x',paused.x!);await expect(shell).toHaveAttribute('data-y',paused.y!);
 if(info.project.name==='desktop'){
  const canvas=page.locator('#robby-canvas');await canvas.scrollIntoViewIfNeeded();const rect=(await canvas.boundingBox())!,moves=await shell.getAttribute('data-moves');
  await page.mouse.move(rect.x+rect.width*.3,rect.y+rect.height*.5);await page.mouse.down();await page.mouse.move(rect.x+rect.width*.6,rect.y+rect.height*.5);await page.mouse.up();
  await page.waitForTimeout(500);await expect(shell).toHaveAttribute('data-moves',moves!);
 }
 await page.locator('#robby-view').screenshot({path:info.outputPath('board-without-dpad.png')});
 await page.locator('#robby-pause').click();expect(errors).toEqual([]);
});

test('board hit testing stays registered in fullscreen and resize without a lower control panel',async({page},info)=>{
 test.skip(info.project.name!=='desktop','Fullscreen uses desktop browser support');test.setTimeout(150000);
 await page.goto(route);await confirm(page);await page.locator('#robby-sound').uncheck();await page.locator('#robby-music').uncheck();await chooseLevel(page,'11');await start(page);
 await page.setViewportSize({width:844,height:600});await page.locator('.robby-hud .robby-fullscreen').click();await expect.poll(()=>page.evaluate(()=>document.fullscreenElement?.id)).toBe('robby-shell');
 await tapRobbyCell(page,6,7);await expect(page.locator('#robby-shell')).toHaveAttribute('data-x','6');
 await page.evaluate(()=>document.exitFullscreen());await page.setViewportSize({width:390,height:844});
 await page.locator('.robby-hud .robby-fullscreen').click();await expect.poll(()=>page.evaluate(()=>document.fullscreenElement?.id)).toBe('robby-shell');await tapRobbyCell(page,6,3);await expect(page.locator('#robby-shell')).toHaveAttribute('data-y','3');
 const bounds=await page.locator('#robby-view').evaluate(el=>({view:el.getBoundingClientRect().bottom,shell:document.querySelector('#robby-shell')!.getBoundingClientRect().bottom}));
 expect(Math.abs(bounds.view-bounds.shell)).toBeLessThanOrEqual(1);await expect(page.locator('.robby-touch,.robby-bottom')).toHaveCount(0);
 await page.evaluate(()=>document.exitFullscreen());await page.locator('#robby-pause').click();
});

test('prototype regression: straight board walking stops after a portal instead of chasing its old target',async({page})=>{
 test.setTimeout(120000);await page.goto(route);await confirm(page);await page.locator('#robby-sound').uncheck();await page.locator('#robby-music').uncheck();await chooseLevel(page,'11');await start(page);
 const shell=page.locator('#robby-shell');await tapRobbyCell(page,2,5);await expect(shell).toHaveAttribute('data-y','5');
 await tapRobbyCell(page,6,5);await expect(shell).toHaveAttribute('data-x','11');await expect(shell).toHaveAttribute('data-walking','false');
 await page.waitForTimeout(500);await expect(shell).toHaveAttribute('data-x','11');await expect(shell).toHaveAttribute('data-y','5');await expect(page.locator('#robby-tap-target')).toBeHidden();
 await tapRobbyCell(page,14,5);await expect(shell).toHaveAttribute('data-x','14');await expect(shell).toHaveAttribute('data-walking','false');await page.locator('#robby-pause').click();
});

test('pause and both fullscreen icons stay centered in narrow HUD buttons',async({page},info)=>{
 test.setTimeout(150000);await page.setViewportSize({width:390,height:844});await page.goto(route);await confirm(page);
 const centered=async()=>{
  const icons=await page.locator('.robby-hud-actions button').evaluateAll(buttons=>buttons.map(button=>{
   const b=button.getBoundingClientRect(),s=button.querySelector('svg')!.getBoundingClientRect();
   return {dx:Math.abs((b.left+b.right-s.left-s.right)/2),dy:Math.abs((b.top+b.bottom-s.top-s.bottom)/2),inside:s.left>=b.left&&s.right<=b.right&&s.top>=b.top&&s.bottom<=b.bottom};
  }));
  expect(icons).toHaveLength(2);for(const icon of icons){expect(icon.dx).toBeLessThanOrEqual(.5);expect(icon.dy).toBeLessThanOrEqual(.5);expect(icon.inside).toBe(true);}
 };
 for(const width of [320,360,380,390,480,600,768]){
  await page.setViewportSize({width,height:844});await centered();
  await expect(page.locator('.robby-hud .icon-enter')).toBeVisible();await expect(page.locator('.robby-hud .icon-exit')).toBeHidden();
 }
 if(info.project.name==='desktop'&&await page.evaluate(()=>document.fullscreenEnabled)){
  await page.setViewportSize({width:320,height:844});await page.locator('.robby-hud .robby-fullscreen').click();await expect.poll(()=>page.evaluate(()=>document.fullscreenElement?.id)).toBe('robby-shell');
  await centered();await expect(page.locator('.robby-hud .icon-exit')).toBeVisible();await expect(page.locator('.robby-hud .icon-enter')).toBeHidden();
  await page.evaluate(()=>document.exitFullscreen());
 }
});

test('prototype regression: rhythmic barriers freeze in pause/countdown, warn fairly and deliver cargo in the new workshops',async({page},info)=>{
 test.setTimeout(360000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(route);await confirm(page);await page.locator('#robby-sound').uncheck();await page.locator('#robby-music').uncheck();
 const shell=page.locator('#robby-shell'),view=page.locator('#robby-view');
 await expect(page.locator('[data-robby-level]')).toHaveCount(ROBBY_LEVEL_COUNT);await chooseLevel(page,'13');
 await expect(shell).toHaveAttribute('data-barriers','1');await expect(view).toHaveAttribute('data-timed-barriers','1');await expect(shell).toHaveAttribute('data-barrier-phase','closed');await expect(shell).toHaveAttribute('data-barrier-remaining','18');
 await page.locator('#robby-start').click();await expect(shell).toHaveAttribute('data-state','countdown');await page.waitForTimeout(300);await expect(shell).toHaveAttribute('data-tick','0');
 await expect(shell).toHaveAttribute('data-state','playing',{timeout:30000});await page.locator('#robby-pause').click();
 const frozen={tick:await shell.getAttribute('data-tick'),remaining:await shell.getAttribute('data-barrier-remaining')};await page.waitForTimeout(400);
 await expect(shell).toHaveAttribute('data-tick',frozen.tick!);await expect(shell).toHaveAttribute('data-barrier-remaining',frozen.remaining!);
 await page.locator('#robby-start').click();await expect(shell).toHaveAttribute('data-state','countdown');await page.waitForTimeout(300);await expect(shell).toHaveAttribute('data-barrier-remaining',frozen.remaining!);
 await expect(shell).toHaveAttribute('data-state','playing',{timeout:30000});
 const go=async(x:number,y:number)=>{await tapRobbyCell(page,x,y);await expect(shell).toHaveAttribute('data-x',String(x),{timeout:60000});await expect(shell).toHaveAttribute('data-y',String(y),{timeout:60000});};
 await go(7,7);await go(7,5);await go(10,5);await expect(shell).toHaveAttribute('data-walking','false');await expect(shell).toHaveAttribute('data-state','playing');
 // Freeze the exact warning tick inside the browser, avoiding test-driver latency.
 await page.evaluate(()=>{
  const shell=document.querySelector<HTMLElement>('#robby-shell')!;
  const observer=new MutationObserver(check);
  function check(){if(shell.dataset.state==='playing'&&shell.dataset.barrierPhase==='warning'){observer.disconnect();document.querySelector<HTMLButtonElement>('#robby-pause')!.click();}}
  observer.observe(shell,{attributes:true,attributeFilter:['data-barrier-phase','data-state']});check();
 });
 await expect(shell).toHaveAttribute('data-state','paused',{timeout:90000});await expect(shell).toHaveAttribute('data-barrier-phase','warning');
 const warning=await shell.getAttribute('data-barrier-remaining');expect(Number(warning)).toBeLessThanOrEqual(8);await page.waitForTimeout(400);await expect(shell).toHaveAttribute('data-barrier-remaining',warning!);
 // Capture the genuine frozen warning geometry without menu/dimming obscuring it.
 await page.locator('#robby-overlay').evaluate(el=>{el.style.visibility='hidden';});await view.evaluate(el=>{el.style.opacity='1';});
 await view.screenshot({path:info.outputPath('clock-barrier-warning.png')});
 await page.locator('#robby-overlay').evaluate(el=>{el.style.visibility='';});await view.evaluate(el=>{el.style.opacity='';});
 await chooseLevel(page,'14');await expect(shell).toHaveAttribute('data-barriers','2');await expect(view).toHaveAttribute('data-timed-barriers','2');await start(page);
 await go(6,7);await go(6,6);await go(7,6);await go(7,4);await go(6,4);await go(7,4);await go(7,3);await go(4,3);
 await page.evaluate(()=>{
  const shell=document.querySelector<HTMLElement>('#robby-shell')!,observer=new MutationObserver(()=>{
   if(shell.dataset.x==='3'&&shell.dataset.y==='3'){observer.disconnect();window.dispatchEvent(new KeyboardEvent('keydown',{code:'ArrowRight'}));window.dispatchEvent(new KeyboardEvent('keyup',{code:'ArrowRight'}));}
  });observer.observe(shell,{attributes:true,attributeFilter:['data-x','data-y']});
 });
 await tapRobbyCell(page,3,3);await expect(shell).toHaveAttribute('data-open-gates','1',{timeout:90000});await expect(shell).toHaveAttribute('data-x','4');await expect(shell).toHaveAttribute('data-y','3');await expect(shell).toHaveAttribute('data-state','playing');
 await view.screenshot({path:info.outputPath('rhythmic-cargo-workshop.png')});await page.locator('#robby-pause').click();expect(errors).toEqual([]);
});

test('prototype regression: laser barrier pillars render without countdown panels on desktop and touch screens',async({page},info)=>{
 test.setTimeout(180000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(route);await confirm(page);await page.locator('#robby-sound').uncheck();await page.locator('#robby-music').uncheck();
 await chooseLevel(page,'13');const shell=page.locator('#robby-shell'),view=page.locator('#robby-view');
 await expect(view).toHaveAttribute('data-timed-barriers','1');await expect(shell).toHaveAttribute('data-barrier-phase','closed');
 const capture=async(name:string)=>{
  await page.locator('#robby-overlay').evaluate(el=>{el.style.visibility='hidden';});await view.evaluate(el=>{el.style.opacity='1';});
  await view.screenshot({path:info.outputPath(name)});
  await page.locator('#robby-overlay').evaluate(el=>{el.style.visibility='';});await view.evaluate(el=>{el.style.opacity='';});
 };
 await capture('red-laser-barrier.png');await start(page);
 await page.evaluate(()=>{
  const shell=document.querySelector<HTMLElement>('#robby-shell')!,observer=new MutationObserver(check);
  function check(){if(shell.dataset.state==='playing'&&shell.dataset.barrierPhase==='warning'){observer.disconnect();document.querySelector<HTMLButtonElement>('#robby-pause')!.click();}}
  observer.observe(shell,{attributes:true,attributeFilter:['data-barrier-phase','data-state']});check();
 });
 await expect(shell).toHaveAttribute('data-state','paused',{timeout:90000});await expect(shell).toHaveAttribute('data-barrier-phase','warning');
 await capture('orange-open-laser-barrier.png');expect(errors).toEqual([]);
});

test('prototype regression: magnetic workshops toggle their emitters, freeze on pause and deliver the sphere to plate II',async({page},info)=>{
 test.setTimeout(300000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(route);await confirm(page);await page.locator('#robby-sound').uncheck();await page.locator('#robby-music').uncheck();
 const shell=page.locator('#robby-shell'),view=page.locator('#robby-view');await expect(page.locator('[data-robby-level]')).toHaveCount(ROBBY_LEVEL_COUNT);
 await chooseLevel(page,'15');await expect(view).toHaveAttribute('data-magnets','1');await expect(view).toHaveAttribute('data-active-magnets','1');await start(page);
 const go=async(x:number,y:number)=>{await tapRobbyCell(page,x,y);await expect(shell).toHaveAttribute('data-x',String(x),{timeout:45000});await expect(shell).toHaveAttribute('data-y',String(y),{timeout:45000});};
 await go(4,7);await go(4,6);await expect(view).toHaveAttribute('data-active-magnets','0');
 await go(4,7);await go(4,6);await expect(view).toHaveAttribute('data-active-magnets','1');
 await page.locator('#robby-pause').click();const tick=await shell.getAttribute('data-tick');await page.waitForTimeout(350);await expect(shell).toHaveAttribute('data-tick',tick!);
 await chooseLevel(page,'16');await start(page);
 await go(2,3);await go(9,3);await go(9,5);await go(9,4);await go(7,4);await go(7,3);
 await expect(shell).toHaveAttribute('data-open-gates','1',{timeout:60000});await expect(shell).toHaveAttribute('data-state','playing');
 await page.locator('#robby-pause').click();
 await page.locator('#robby-overlay').evaluate(el=>{el.style.visibility='hidden';});await view.evaluate(el=>{el.style.opacity='1';});
 await view.screenshot({path:info.outputPath('magnetic-delivery.png')});
 await page.locator('#robby-overlay').evaluate(el=>{el.style.visibility='';});await view.evaluate(el=>{el.style.opacity='';});
 expect(errors).toEqual([]);
});

test('wide fullscreen pause menus use two columns even above 900px height without scrolling',async({page},info)=>{
 test.skip(info.project.name!=='desktop','Fullscreen desktop width matrix');test.setTimeout(300000);
 for(const [lang,width,height] of [['de',1920,1080],['en',1440,1000],['es',1280,720],['fr',1024,600]] as const){
  await page.setViewportSize({width,height});await page.goto(`/${lang}/jacktools-robby-quest/`);
  await expect(page.locator('#robby-shell')).toHaveAttribute('data-state','ready',{timeout:45000});
  if(await page.locator('#robby-entry').isVisible())await confirm(page);
  await chooseLevel(page,'16');
  await page.locator('#robby-sound').uncheck();await page.locator('#robby-music').uncheck();
  await page.locator('.robby-menu .robby-fullscreen').click();await expect.poll(()=>page.evaluate(()=>document.fullscreenElement?.id)).toBe('robby-shell');
  await start(page);await page.locator('#robby-pause').click();
  const layout=await page.locator('#robby-shell').evaluate(shell=>{
   const menu=shell.querySelector('.robby-menu')!,intro=shell.querySelector('.robby-menu-intro')!.getBoundingClientRect(),controls=shell.querySelector('.robby-menu-controls')!.getBoundingClientRect();
   return {display:getComputedStyle(menu).display,sideBySide:intro.right<=controls.left+1,sameTop:Math.abs(intro.top-controls.top)<2,
    overflow:[shell,menu,shell.querySelector('#robby-overlay')!].some(el=>el.scrollHeight>el.clientHeight+2||el.scrollWidth>el.clientWidth+2)};
  });
  expect(layout,`${lang} ${width}×${height}`).toEqual({display:'grid',sideBySide:true,sameTop:true,overflow:false});
  if(lang==='de')await page.locator('#robby-shell').screenshot({path:info.outputPath('fullscreen-two-column-pause.png')});
  await page.evaluate(()=>document.exitFullscreen());
 }
});

test('prototype regression: autonomous mowers mow, freeze in pause, operate switches and can be crushed in the delivery workshop',async({page},info)=>{
 test.setTimeout(480000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(route);await confirm(page);await page.locator('#robby-sound').uncheck();await page.locator('#robby-music').uncheck();
 const shell=page.locator('#robby-shell'),view=page.locator('#robby-view');await expect(page.locator('[data-robby-level]')).toHaveCount(ROBBY_LEVEL_COUNT);
 await chooseLevel(page,'17');await expect(view).toHaveAttribute('data-mowers','1');
 await page.evaluate(()=>{
  const shell=document.querySelector<HTMLElement>('#robby-shell')!,observer=new MutationObserver(()=>{
   if(shell.dataset.state==='playing'&&shell.dataset.mowerX==='6'){observer.disconnect();document.querySelector<HTMLButtonElement>('#robby-pause')!.click();}
  });observer.observe(shell,{attributes:true});
 });
 await page.locator('#robby-start').click();await expect(shell).toHaveAttribute('data-state','paused',{timeout:90000});await expect(shell).toHaveAttribute('data-mower-x','6');
 const tick=await shell.getAttribute('data-tick');await page.waitForTimeout(400);await expect(shell).toHaveAttribute('data-tick',tick!);
 const capture=async(name:string)=>{
  await page.locator('#robby-overlay').evaluate(el=>{el.style.visibility='hidden';});await view.evaluate(el=>{el.style.opacity='1';});
  await view.screenshot({path:info.outputPath(name)});
  await page.locator('#robby-overlay').evaluate(el=>{el.style.visibility='';});await view.evaluate(el=>{el.style.opacity='';});
 };
 await capture('autonomous-garden-helper.png');await start(page);await expect(shell).toHaveAttribute('data-open-gates','1',{timeout:240000});await page.locator('#robby-pause').click();
 await chooseLevel(page,'18');
 // Queue a deterministic test route in the browser so driver latency never
 // consumes the stone's warning tick. It uses the real keyboard input handlers.
 await page.evaluate(()=>{
  const shell=document.querySelector<HTMLElement>('#robby-shell')!;let phase=0;
  const key=(type:'keydown'|'keyup',code:string)=>window.dispatchEvent(new KeyboardEvent(type,{code}));
  const observer=new MutationObserver(()=>{
   if(shell.dataset.state!=='playing')return;
   const x=Number(shell.dataset.x),y=Number(shell.dataset.y);
   if(phase===0){phase=1;key('keydown','ArrowRight');}
   else if(phase===1&&x===5&&y===8){phase=2;key('keyup','ArrowRight');key('keydown','ArrowUp');}
   else if(phase===2&&x===5&&y===5){phase=3;key('keyup','ArrowUp');}
   else if(phase===3&&shell.dataset.mowerX==='6'&&shell.dataset.mowerY==='6'){phase=4;key('keydown','ArrowRight');key('keyup','ArrowRight');}
   else if(phase===4&&x===6&&y===5){phase=5;key('keydown','ArrowLeft');key('keyup','ArrowLeft');}
   else if(phase===5&&shell.dataset.mowers==='0'){observer.disconnect();document.querySelector<HTMLButtonElement>('#robby-pause')!.click();}
  });observer.observe(shell,{attributes:true});
 });
 await page.locator('#robby-start').click();await expect(shell).toHaveAttribute('data-mowers','0',{timeout:120000});await expect(shell).toHaveAttribute('data-state','paused');await expect(shell).toHaveAttribute('data-open-gates','1');
 await capture('mower-stopped-by-sphere.png');expect(errors).toEqual([]);
});

test('prototype regression: mower wandering changes visible headings on the first workshop and freezes on pause',async({page},info)=>{
 test.setTimeout(360000);await page.setViewportSize({width:640,height:480});const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(route);await confirm(page);await page.locator('#robby-sound').uncheck();await page.locator('#robby-music').uncheck();await chooseLevel(page,'17');
 await page.evaluate(()=>{
  const shell=document.querySelector<HTMLElement>('#robby-shell')!,visits=new Set<string>(),headings=new Set<string>();
  const observer=new MutationObserver(()=>{
   if(shell.dataset.state!=='playing')return;
   visits.add(`${shell.dataset.mowerX},${shell.dataset.mowerY}`);headings.add(shell.dataset.mowerDirection!);
   if(Number(shell.dataset.tick)>=42){observer.disconnect();shell.dataset.observedVisits=String(visits.size);shell.dataset.observedHeadings=String(headings.size);document.querySelector<HTMLButtonElement>('#robby-pause')!.click();}
  });observer.observe(shell,{attributes:true});
 });
 await page.locator('#robby-start').click();await page.locator('#robby-stage').scrollIntoViewIfNeeded();const shell=page.locator('#robby-shell');await expect(shell).toHaveAttribute('data-state','paused',{timeout:240000});
 expect(Number(await shell.getAttribute('data-observed-visits'))).toBeGreaterThanOrEqual(5);expect(Number(await shell.getAttribute('data-observed-headings'))).toBeGreaterThanOrEqual(3);
 const frozen=await shell.getAttribute('data-mower-direction'),tick=await shell.getAttribute('data-tick');await page.waitForTimeout(500);await expect(shell).toHaveAttribute('data-mower-direction',frozen!);await expect(shell).toHaveAttribute('data-tick',tick!);
 expect(errors).toEqual([]);
});

test('prototype regression: angular mower chassis renders in the garden workshop on desktop and phone',async({page},info)=>{
 test.setTimeout(120000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(route);await confirm(page);await chooseLevel(page,'17');
 const view=page.locator('#robby-view');await expect(view).toHaveAttribute('data-mowers','1');
 await page.locator('#robby-overlay').evaluate(el=>{el.style.visibility='hidden';});await view.evaluate(el=>{el.style.opacity='1';});
 await view.screenshot({path:info.outputPath('angular-garden-helper.png')});
 await page.locator('#robby-overlay').evaluate(el=>{el.style.visibility='';});await view.evaluate(el=>{el.style.opacity='';});
 await expect(page.locator('#robby-shell')).toHaveAttribute('data-state','ready');expect(errors).toEqual([]);
});

test('prototype regression: bonus flowers update points, carry a level summary into countdown, and reset without score farming',async({page},info)=>{
 test.setTimeout(180000);page.setDefaultTimeout(20000);await page.setViewportSize({width:640,height:560});const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/src/lib/robby-engine.ts*',async request=>{
  const response=await request.fetch(),source=await response.text(),renamed=source.replace(/export function robbyLevelRows\(/,'function fixtureOriginalLevelRows(');
  await request.fulfill({response,body:renamed+'\nexport function robbyLevelRows(level=0){return level<2?["########","#Rg.h.E#","#mmmmmm#","#mmmmmm#","#mmmmmm#","########"]:fixtureOriginalLevelRows(level);}\n'});
 });
 await page.goto(route);await confirm(page);
 await test.step('Mute using the full touch-friendly switch labels',async()=>{
  await page.locator('label').filter({has:page.locator('#robby-sound')}).click();await expect(page.locator('#robby-sound')).not.toBeChecked();
  await page.locator('label').filter({has:page.locator('#robby-music')}).click();await expect(page.locator('#robby-music')).not.toBeChecked();
 });await start(page);
 const shell=page.locator('#robby-shell'),view=page.locator('#robby-view');
 await tapRobbyCell(page,2,1);await expect(shell).toHaveAttribute('data-points','25');await expect(shell).toHaveAttribute('data-collected-flowers','1');
 await tapRobbyCell(page,4,1);await expect(shell).toHaveAttribute('data-points','125');
 // Freeze the first frame of the real automatic countdown to inspect the brief
 // summary reliably, rather than losing it to software-GPU driver latency.
 await page.evaluate(()=>{
  const shell=document.querySelector<HTMLElement>('#robby-shell')!,observer=new MutationObserver(()=>{
   if(shell.dataset.level==='2'&&shell.dataset.state==='countdown'){observer.disconnect();document.querySelector<HTMLButtonElement>('#robby-pause')!.click();}
  });observer.observe(shell,{attributes:true});
 });
 await tapRobbyCell(page,6,1);await expect(shell).toHaveAttribute('data-level','2');await expect(shell).toHaveAttribute('data-total-points','125');await expect(shell).toHaveAttribute('data-points','0');
 await expect(page.locator('#robby-level-summary')).toHaveText('Level 1 · Boni: 1 · +125 Punkte');await expect(page.locator('#robby-overlay')).toBeVisible();
 await start(page);await tapRobbyCell(page,2,1);await expect(shell).toHaveAttribute('data-total-points','150');await page.locator('#robby-pause').click();
 await restartLevel(page);await expect(shell).toHaveAttribute('data-points','0');await expect(shell).toHaveAttribute('data-total-points','125');await tapRobbyCell(page,2,1);await expect(shell).toHaveAttribute('data-total-points','150');
 await page.locator('#robby-pause').click();await chooseLevel(page,'19');await expect(shell).toHaveAttribute('data-total-points','0');await expect(view).toHaveAttribute('data-flowers','6');
 await page.locator('#robby-overlay').evaluate(el=>{el.style.visibility='hidden';});await view.evaluate(el=>{el.style.opacity='1';});await view.screenshot({path:info.outputPath('bonus-flower-workshop.png')});
 await page.locator('#robby-overlay').evaluate(el=>{el.style.visibility='';});await view.evaluate(el=>{el.style.opacity='';});expect(errors).toEqual([]);
});

test('flower points HUD fits narrow widths in all four languages',async({page},info)=>{
 test.skip(info.project.name!=='desktop','One responsive language matrix');test.setTimeout(180000);
 for(const lang of ['de','en','es','fr']){
  await page.setViewportSize({width:390,height:844});await page.goto(`/${lang}/jacktools-robby-quest/`);await expect(page.locator('#robby-shell')).toHaveAttribute('data-state','ready',{timeout:45000});
  for(const width of [320,360,390,600,900,1280]){
   await page.setViewportSize({width,height:844});
   const overflow=await page.locator('.robby-hud').evaluate(hud=>{
    const rect=hud.getBoundingClientRect();return [...hud.children].filter(el=>el.getClientRects().length).some(el=>{const r=el.getBoundingClientRect();return r.left<rect.left||r.right>rect.right;});
   });expect(overflow,`${lang} ${width}px`).toBe(false);
   for(const button of await page.locator('.robby-hud-actions button').all())expect((await button.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  }
 }
});

test('prototype regression: flower buds, full petals and fading petals are rendered as distinct 3D phases',async({page},info)=>{
 test.skip(info.project.name!=='desktop','One visual phase sampler');test.setTimeout(120000);
 await page.route('**/src/lib/robby-engine.ts*',async request=>{
  const response=await request.fetch(),source=await response.text(),renamed=source.replace(/export function newRobby\(/,'function fixtureOriginalNewRobby(');
  await request.fulfill({response,body:renamed+'\nexport function newRobby(rows){const game=fixtureOriginalNewRobby(rows);if(game.flowers.length>=6){game.tick=170;game.flowers[0].opensAt=200;game.flowers[1].opensAt=28;game.flowers[2].opensAt=84;}return game;}\n'});
 });
 await page.goto(route);await confirm(page);await chooseLevel(page,'19');await expect(page.locator('#robby-shell')).toHaveAttribute('data-tick','170');
 const view=page.locator('#robby-view');await expect(view).toHaveAttribute('data-flowers','6');
 await page.locator('#robby-overlay').evaluate(el=>{el.style.visibility='hidden';});await view.evaluate(el=>{el.style.opacity='1';});await view.screenshot({path:info.outputPath('flower-lifecycle-phases.png')});
});


test('prototype regression: new discovery workshops render distinct mushrooms, seeds, groups and golden stars',async({page},info)=>{
 test.setTimeout(180000);await page.setViewportSize({width:info.project.name==='mobile'?390:900,height:844});
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/src/lib/robby-engine.ts*',async request=>{
  const response=await request.fetch(),source=await response.text(),renamed=source.replace(/export function newRobby\(/,'function fixtureOriginalNewRobby(');
  await request.fulfill({response,body:renamed+'\nexport function newRobby(rows){const game=fixtureOriginalNewRobby(rows);if(game.flowers.some(f=>f.kind==="gold")){game.tick=30;for(const f of game.flowers){if(f.kind==="mushroom"){f.revealedAt=0;f.opensAt=0;}if(f.kind==="seed"){f.revealedAt=0;f.opensAt=56;}}}return game;}\n'});
 });
 await page.goto(route);await confirm(page);
 const select=page.locator('#robby-journey'),shell=page.locator('#robby-shell'),view=page.locator('#robby-view');
 await expect(select.locator('[data-robby-level]')).toHaveCount(100);
 for(const [index,count] of [['20','3'],['21','4'],['22','6'],['23','6']]){
  await chooseLevel(page,index);await expect(view).toHaveAttribute('data-flowers',count);await expect(shell).toHaveAttribute('data-state','paused');
 }
 await expect(select.locator('[aria-current=true]')).toContainText('Der goldene Umweg');
 await page.locator('#robby-overlay').evaluate(el=>{el.style.visibility='hidden';});await view.evaluate(el=>{el.style.opacity='1';});
 await view.screenshot({path:info.outputPath('discovery-workshop.png')});
 await page.locator('#robby-overlay').evaluate(el=>{el.style.visibility='';});await view.evaluate(el=>{el.style.opacity='';});
 await page.goto('/de/jacktools-robby-quest-usage/');await expect(page.locator('#robby-guide-bonuses')).toContainText('Leuchtpilze');await expect(page.locator('#robby-guide-bonuses')).toContainText('200');
 expect(errors).toEqual([]);
});


test('pause menu fullscreen slide toggle stays in sync with HUD and browser exit',async({page},info)=>{
 test.skip(info.project.name!=='desktop','Fullscreen browser support');test.setTimeout(120000);
 await page.setViewportSize({width:1024,height:768});await page.goto(route);await confirm(page);
 test.skip(!await page.evaluate(()=>document.fullscreenEnabled),'Fullscreen unavailable');
 const toggle=page.locator('.robby-settings .robby-fullscreen'),hud=page.locator('.robby-hud .robby-fullscreen');
 await expect(toggle).toHaveClass(/race-menu-toggle/);await expect(toggle.locator('i')).toBeVisible();await expect(toggle).toHaveAttribute('aria-pressed','false');
 const off=await toggle.locator('i').evaluate(el=>getComputedStyle(el,'::before').transform);
 await toggle.click();await expect.poll(()=>page.evaluate(()=>document.fullscreenElement?.id)).toBe('robby-shell');
 await expect(toggle).toHaveAttribute('aria-pressed','true');await expect(hud).toHaveAttribute('aria-pressed','true');
 expect(await toggle.locator('i').evaluate(el=>getComputedStyle(el,'::before').transform)).not.toBe(off);
 await toggle.click();await expect.poll(()=>page.evaluate(()=>document.fullscreenElement)).toBeNull();await expect(toggle).toHaveAttribute('aria-pressed','false');
 await hud.click();await expect(toggle).toHaveAttribute('aria-pressed','true');await page.evaluate(()=>document.exitFullscreen());
 await expect(toggle).toHaveAttribute('aria-pressed','false');await expect(hud).toHaveAttribute('aria-pressed','false');
});


test('workshop journey replaces the dropdown, starts a chosen level directly, and returns without losing progress',async({page},info)=>{
 test.setTimeout(180000);page.setDefaultTimeout(20000);
 await page.setViewportSize({width:info.project.name==='mobile'?390:1000,height:844});
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(route);await confirm(page);await start(page);await expect(page.locator('#robby-shell')).toHaveAttribute('data-level','1');await page.locator('#robby-pause').click();
 const shell=page.locator('#robby-shell'),journey=page.locator('#robby-journey'),open=page.locator('#robby-level-open');
 await expect(page.locator('#robby-level-select')).toHaveCount(0);await expect(journey).toBeHidden();
 await open.click();await expect(journey).toBeVisible();await expect(open).toHaveAttribute('aria-expanded','true');
 await expect(page.locator('.robby-menu')).toBeHidden();await expect(journey.locator('.robby-level-card')).toHaveCount(100);
 await expect(journey.locator('.robby-level-preview')).toHaveCount(100);await expect(journey.locator('[aria-current=true]')).toHaveAttribute('data-robby-level','0');
 const tick=await shell.getAttribute('data-tick');await page.waitForTimeout(500);await expect(shell).toHaveAttribute('data-tick',tick!);
 const timeline=await journey.locator('.robby-level-card').first().evaluate(button=>{
  const art=button.querySelector<HTMLElement>('.robby-level-art')!,text=button.querySelector<HTMLElement>('.robby-level-copy')!,a=art.getBoundingClientRect(),t=text.getBoundingClientRect();
  return {round:getComputedStyle(art).borderRadius,width:a.width,height:a.height,textRight:t.left>=a.right,images:[...document.querySelectorAll<HTMLImageElement>('.robby-level-preview')].every(i=>i.complete&&i.naturalWidth>0)};
 });expect(timeline.round).toBe('50%');expect(timeline.width).toBeCloseTo(timeline.height);expect(timeline.textRight).toBe(true);expect(timeline.images).toBe(true);
 const overflow=await journey.evaluate(el=>el.scrollWidth>el.clientWidth+1);expect(overflow).toBe(false);
 await journey.screenshot({path:info.outputPath('workshop-journey.png')});await journey.locator('.robby-journey-chapter').first().screenshot({path:info.outputPath('timeline-first-chapter.png')});
 await page.locator('[data-robby-level="23"]').click();await expect(shell).toHaveAttribute('data-level','24');await expect(shell).toHaveAttribute('data-state','countdown');
 await expect(journey).toBeHidden();await expect(page.locator('#robby-overlay')).toBeHidden();
 const stage=await page.locator('#robby-stage').boundingBox();expect(stage!.y).toBeGreaterThanOrEqual(-1);expect(stage!.y+stage!.height).toBeLessThanOrEqual(page.viewportSize()!.height+1);
 await expect(shell).toHaveAttribute('data-state','playing',{timeout:30000});await page.locator('#robby-pause').click();
 const pausedTick=await shell.getAttribute('data-tick');await open.click();await expect(journey.locator('[aria-current=true]')).toHaveAttribute('data-robby-level','23');
 await page.locator('#robby-level-back').click();await expect(journey).toBeHidden();await expect(shell).toHaveAttribute('data-level','24');await expect(shell).toHaveAttribute('data-tick',pausedTick!);
 await open.click();await page.keyboard.press('Escape');await expect(journey).toBeHidden();await expect(open).toBeFocused();
 await start(page);await expect(shell).toHaveAttribute('data-level','24');await page.locator('#robby-pause').click();
 await open.click();await page.locator('[data-robby-level="0"]').click();await expect(shell).toHaveAttribute('data-level','1');await expect(shell).toHaveAttribute('data-state','countdown');
 expect(errors).toEqual([]);
});

test('workshop journey remains within narrow screens in all four languages',async({page},info)=>{
 test.skip(info.project.name!=='desktop','One responsive language matrix');test.setTimeout(180000);
 for(const lang of ['de','en','es','fr']){
  await page.setViewportSize({width:390,height:844});await page.goto(`/${lang}/jacktools-robby-quest/`);
  await expect(page.locator('#robby-shell')).toHaveAttribute('data-state','ready',{timeout:45000});
  if(await page.locator('#robby-entry').isVisible())await confirm(page);
  await page.locator('#robby-level-open').click();await expect(page.locator('#robby-journey-title')).toHaveText(robbyCopy[lang as keyof typeof robbyCopy].journeyTitle);
  for(const width of [320,390,700,1100]){
   await page.setViewportSize({width,height:844});
   const navigation=await page.locator('#robby-level-back').evaluate(button=>{
    const b=button.getBoundingClientRect(),heading=button.closest('header')!,brand=heading.querySelector('.robby-journey-eyebrow')!.getBoundingClientRect(),icon=button.querySelector('svg')!.getBoundingClientRect(),h=heading.getBoundingClientRect();
    return {beside:b.right<=brand.left&&b.top>=h.top&&b.bottom<=h.bottom,left:Math.abs(b.left-h.left)<2,height:b.height,centered:Math.abs(icon.top+icon.height/2-(b.top+b.height/2))<2};
   });expect(navigation.beside).toBe(true);expect(navigation.left).toBe(true);expect(navigation.height).toBeGreaterThanOrEqual(44);expect(navigation.centered).toBe(true);
   const overflow=await page.locator('#robby-journey').evaluate(el=>{
    const rect=el.getBoundingClientRect();return el.scrollWidth>el.clientWidth+1||[...el.querySelectorAll('button')].some(b=>{const r=b.getBoundingClientRect();return r.width<44||r.left<rect.left-1||r.right>rect.right+1;});
   });expect(overflow,`${lang} ${width}px`).toBe(false);
  }
  if(lang==='de')await page.locator('#robby-journey .robby-journey-heading').screenshot({path:info.outputPath('timeline-back-navigation.png')});
  await page.locator('#robby-level-back').click();await expect(page.locator('.robby-menu')).toBeVisible();
 }
});


test('timeline fits fullscreen, starts the selected workshop, and remembers it for a fresh attempt',async({page},info)=>{
 test.skip(info.project.name!=='desktop','Fullscreen browser support');test.setTimeout(150000);page.setDefaultTimeout(20000);
 await page.setViewportSize({width:1280,height:800});await page.goto(route);await confirm(page);
 test.skip(!await page.evaluate(()=>document.fullscreenEnabled),'Fullscreen unavailable');
 const shell=page.locator('#robby-shell');await page.locator('.robby-menu .robby-fullscreen').click();await expect.poll(()=>page.evaluate(()=>document.fullscreenElement?.id)).toBe('robby-shell');
 await page.locator('#robby-level-open').click();await expect(page.locator('#robby-journey')).toBeVisible();
 expect(await page.locator('#robby-view').evaluate(el=>el.getBoundingClientRect().height)).toBeLessThanOrEqual(640);
 const scrollContainers=await page.locator('#robby-journey').evaluate(el=>[el,...el.querySelectorAll('*')].filter(e=>['auto','scroll'].includes(getComputedStyle(e).overflowY)&&e.scrollHeight>e.clientHeight+1).length);expect(scrollContainers).toBe(0);
 for(const scrollTop of [300,1200,2200]){
  await shell.evaluate((el,y)=>{el.scrollTop=y;},scrollTop);
  await expect.poll(()=>page.locator('#robby-journey .robby-journey-heading').evaluate(el=>Math.abs(el.getBoundingClientRect().top))).toBeLessThanOrEqual(1);
  expect(await page.locator('#robby-level-back').evaluate(el=>{const r=el.getBoundingClientRect();return el.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2));})).toBe(true);
 }
 await page.screenshot({path:info.outputPath('timeline-sticky-header.png')});
 await page.locator('#robby-level-back').click();await expect(page.locator('.robby-menu')).toBeVisible();await expect(shell).toHaveAttribute('data-state','ready');
 await page.locator('#robby-level-open').click();
 await page.locator('[data-robby-level="23"]').click();await expect(shell).toHaveAttribute('data-level','24');await expect(shell).toHaveAttribute('data-state','countdown');
 expect(await shell.evaluate(el=>el.scrollTop)).toBeLessThanOrEqual(1);
 await page.locator('#robby-pause').click();await page.evaluate(()=>document.exitFullscreen());await page.reload({waitUntil:'domcontentloaded',timeout:45000});
 await expect(shell).toHaveAttribute('data-state','ready',{timeout:45000});await expect(page.locator('#robby-entry')).not.toBeVisible();
 await expect(shell).toHaveAttribute('data-level','24');
 await expect(page.locator('[data-robby-level="23"]')).toHaveAttribute('aria-current','true');
 await start(page);await expect(shell).toHaveAttribute('data-level','24');await expect(shell).toHaveAttribute('data-total-points','0');
});

test('pause menu groups adventure actions separately from sound, music and fullscreen',async({page},info)=>{
 test.setTimeout(240000);page.setDefaultTimeout(25000);
 const langs=info.project.name==='desktop'?['de','en','es','fr'] as const:['de'] as const;
 for(const lang of langs){
  await page.setViewportSize({width:info.project.name==='mobile'?390:1024,height:info.project.name==='mobile'?844:600});
  await page.goto(`/${lang}/jacktools-robby-quest/`,{waitUntil:'domcontentloaded'});await expect(page.locator('#robby-shell')).toHaveAttribute('data-state','ready',{timeout:45000});
  if(await page.locator('#robby-entry').isVisible())await confirm(page);
  const c=robbyCopy[lang],adventure=page.getByRole('group',{name:c.menuAdventure,exact:true}),settings=page.getByRole('group',{name:c.menuSettings,exact:true});
  await expect(adventure).toBeVisible();await expect(settings).toBeVisible();
  for(const id of ['start','level-open','restart'])await expect(adventure.locator('#robby-'+id)).toBeVisible();
  await expect(adventure.locator('input')).toHaveCount(0);
  await expect(settings.locator('#robby-sound')).toBeVisible();await expect(settings.locator('#robby-music')).toBeVisible();await expect(settings.locator('.robby-fullscreen')).toBeVisible();
  const layout=await page.locator('.robby-menu-controls').evaluate(controls=>{
   const play=controls.querySelector('.robby-play-group')!.getBoundingClientRect(),options=controls.querySelector('.robby-options-group')!.getBoundingClientRect(),start=controls.querySelector('#robby-start')!.getBoundingClientRect(),levels=controls.querySelector('.robby-level-actions')!.getBoundingClientRect();
   return {ordered:play.bottom<=options.top&&start.bottom<=levels.top,overflow:controls.scrollWidth>controls.clientWidth+1,targets:[...controls.querySelectorAll('button,label')].filter(el=>el.getClientRects().length).every(el=>el.getBoundingClientRect().height>=44)};
  });expect(layout).toEqual({ordered:true,overflow:false,targets:true});
  if(info.project.name==='desktop'){
   await page.locator('.robby-menu').screenshot({path:info.outputPath(`grouped-menu-${lang}.png`)});
   if(await page.evaluate(()=>document.fullscreenEnabled)){
    await settings.locator('.robby-fullscreen').click();await expect.poll(()=>page.evaluate(()=>document.fullscreenElement?.id)).toBe('robby-shell');
    const overflow=await page.locator('#robby-shell').evaluate(el=>el.scrollHeight>el.clientHeight+2||el.scrollWidth>el.clientWidth+2);expect(overflow,lang+' fullscreen').toBe(false);
    await settings.locator('.robby-fullscreen').click();await expect.poll(()=>page.evaluate(()=>document.fullscreenElement)).toBeNull();
   }
  }else await page.locator('.robby-menu').screenshot({path:info.outputPath('grouped-menu-mobile.png')});
  if(lang==='de'){
   await settings.locator('label').filter({has:page.locator('#robby-sound')}).click();await expect(page.locator('#robby-sound')).not.toBeChecked();
   await settings.locator('label').filter({has:page.locator('#robby-music')}).click();await expect(page.locator('#robby-music')).not.toBeChecked();
   await start(page);await page.locator('#robby-pause').click();await expect(adventure.locator('#robby-start')).toContainText(c.resume);
   await adventure.locator('#robby-level-open').click();await expect(page.locator('#robby-journey')).toBeVisible();await page.locator('#robby-level-back').click();await expect(adventure).toBeVisible();
  }
 }
});
