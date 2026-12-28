import {test,expect} from '@playwright/test';
const games=[
 {route:'jacktools-racer',shell:'#race-shell',entry:'#race-entry-dialog',confirm:'#race-entry-confirm',start:'#race-start',state:'paused',full:'#race-fullscreen'},
 {route:'jacktools-racer-circuit',shell:'#circuit-shell',entry:'#race-entry-dialog',confirm:'#race-entry-confirm',start:'#circuit-start',state:'paused',full:'#circuit-fullscreen'},
 {route:'jackinvaders',shell:'#classic-shell',entry:'#invaders-entry',confirm:'#invaders-confirm',start:'#classic-start',state:'paused',full:'#classic-fullscreen'},
 {route:'jacktools-robby-quest',shell:'#robby-shell',entry:'#robby-entry',confirm:'#robby-entry-confirm',start:'#robby-start',state:'paused',full:'.robby-settings .robby-fullscreen'},
];
test.beforeEach(async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.addInitScript(()=>Object.defineProperty(window,'devicePixelRatio',{get:()=>.5}));
 await page.route('**/*',r=>['127.0.0.1','localhost'].includes(new URL(r.request().url()).hostname)?r.continue():r.abort());
 await page.route('**/api/v1/games/**',r=>r.fulfill({status:503,json:{error:'unavailable'}}));
});
test.describe('viewport geometry',()=>{
 test.use({javaScriptEnabled:false});
 test('every game and selection fills the window, with a reachable X and no site chrome',async({page},info)=>{
  for(const route of [...games.map(g=>g.route),'jacktools-racer-speedway','jacktools-racer-modes','jacktools-racer-circuits']){
   await page.goto('/de/'+route+'/');await expect(page.locator('body')).toHaveAttribute('data-game-page',/play|selection/);
   await expect(page.locator('.site-header')).toBeHidden();await expect(page.locator('.site-footer')).toBeHidden();
   const geometry=await page.locator('#main').evaluate(el=>{const r=el.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,vw:innerWidth,vh:innerHeight,documentScroll:document.documentElement.scrollHeight>innerHeight+1,horizontal:document.documentElement.scrollWidth>innerWidth};});
   expect(geometry.x).toBe(0);expect(geometry.y).toBe(0);expect(geometry.w).toBe(geometry.vw);expect(geometry.h).toBe(geometry.vh);expect(geometry.documentScroll).toBe(false);expect(geometry.horizontal).toBe(false);
   const exit=page.locator('[data-game-exit] > .game-exit-link');await expect(exit).toBeVisible();const b=(await exit.boundingBox())!;expect(b.width).toBeGreaterThanOrEqual(44);expect(b.height).toBeGreaterThanOrEqual(44);expect(b.x+b.width).toBeLessThanOrEqual(geometry.vw);expect(b.y).toBeGreaterThanOrEqual(0);
   const shell=page.locator('#race-shell,#circuit-shell,#classic-shell,#robby-shell');if(await shell.count()){
    const r=(await shell.boundingBox())!;expect(r.width).toBe(geometry.vw);expect(r.height).toBe(geometry.vh);
    expect(await shell.evaluate(el=>el.scrollWidth<=el.clientWidth+1&&el.scrollHeight<=el.clientHeight+1)).toBe(true);
   }
   if(route==='jacktools-robby-quest')await page.screenshot({path:info.outputPath('viewport-robby-menu.png')});
  }
  const original=page.viewportSize()!;
  for(const viewport of [{width:320,height:568},{width:844,height:390},{width:1024,height:600}]){
   await page.setViewportSize(viewport);
   for(const game of games){
    await page.goto('/de/'+game.route+'/');
    await page.locator('body').evaluate(el=>{el.style.setProperty('--game-safe-top','20px');el.style.setProperty('--game-safe-right','12px');});
    const exit=page.locator('[data-game-exit] > a'),x=(await exit.boundingBox())!;
    expect(x.y).toBeGreaterThanOrEqual(20);expect(x.x+x.width).toBeLessThanOrEqual(viewport.width-12);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&document.documentElement.scrollHeight<=innerHeight+1)).toBe(true);
    if(game.route==='jacktools-robby-quest')for(const button of await page.locator('.robby-hud-actions button').all()){
     const b=(await button.boundingBox())!;expect(b.x+b.width).toBeLessThanOrEqual(x.x);
    }
   }
  }
  await page.setViewportSize(original);
  await page.locator('[data-game-exit-link]').click();await expect(page).toHaveURL(/\/de\/$/);await expect(page.locator('.site-header')).toBeVisible();
  for(const lang of ['de','en','es','fr'])for(const game of games){
   await page.goto('/'+lang+'/'+game.route+'/');await expect(page.locator('[data-game-exit-link]')).toHaveAttribute('href','/'+lang+'/');await expect(page.locator('[data-game-exit-link]')).toHaveAttribute('aria-label',/\S/);
  }
  await page.goto('/de/jacktools-robby-quest-info/');await expect(page.locator('body')).not.toHaveAttribute('data-game-page');await expect(page.locator('.site-header')).toBeVisible();await expect(page.locator('.site-footer')).toBeVisible();
 });
});
test('Robby exit is level with Pause and Fullscreen at every screen size',async({page})=>{
 await page.goto('/de/jacktools-robby-quest/');
 const actions=page.locator('.robby-hud-actions');
 const exit=page.locator('[data-game-exit] > .game-exit-link');
 await expect(exit).toBeVisible();
 for(const viewport of [{width:1440,height:1000},{width:390,height:844},{width:320,height:568},{width:844,height:390}]){
  await page.setViewportSize(viewport);
  for(const inset of [0,20]){
   await page.locator('body').evaluate((el,inset)=>{el.style.setProperty('--game-safe-top',inset+'px');el.style.setProperty('--game-safe-right','12px');},inset);
   const x=(await exit.boundingBox())!;
   expect(x.y).toBeGreaterThanOrEqual(inset);
   expect(x.x+x.width).toBeLessThanOrEqual(viewport.width-12);
   for(const button of await actions.locator(':scope > button').all()){
    const b=(await button.boundingBox())!;
    expect(Math.abs(b.y-x.y)).toBeLessThan(1);
    expect(b.height).toBe(x.height);
    expect(b.x+b.width).toBeLessThanOrEqual(x.x);
   }
  }
 }
});
for(const game of games)test(game.route+': exit pauses the real run, confirms, stays paused on cancel, and works in optional fullscreen',async({page},info)=>{
 test.setTimeout(180000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('/de/'+game.route+'/');const shell=page.locator(game.shell);await expect(shell).toHaveAttribute('data-state','ready',{timeout:60000});
 const entry=page.locator(game.entry);await expect(entry.locator('.game-exit-entry')).toHaveAttribute('href','/de/');
 for(const input of await entry.locator('input[type=checkbox]').all())await input.check();await page.locator(game.confirm).click();
 await expect(shell.locator('[data-game-exit]')).toHaveCount(1);
 if(await page.evaluate(()=>document.fullscreenEnabled)){
  await page.locator(game.full).click();await expect.poll(()=>page.evaluate(()=>!!document.fullscreenElement)).toBe(true);
  await expect(shell.locator('[data-game-exit] > .game-exit-link')).toBeVisible();
 }
 await page.locator(game.start).click();await expect(shell).toHaveAttribute('data-state','countdown');
 await shell.locator('[data-game-exit] > .game-exit-link').click();await expect(page.locator('#game-exit-dialog')).toBeVisible();await expect(shell).toHaveAttribute('data-state',game.state);
 await page.keyboard.press('p');await page.keyboard.press('ArrowLeft');await expect(shell).toHaveAttribute('data-state',game.state);
 if(!await page.locator('#game-exit-dialog').isVisible())throw new Error('Game shortcut dismissed the exit dialog');
 await page.locator('[data-game-exit-stay]').click();await expect(page.locator('#game-exit-dialog')).toBeHidden();await expect(shell).toHaveAttribute('data-state',game.state);
 await shell.locator('[data-game-exit] > .game-exit-link').click();await expect(page.locator('#game-exit-dialog')).toBeVisible();await page.keyboard.press('Escape');await expect(page.locator('#game-exit-dialog')).toBeHidden();await expect(shell).toHaveAttribute('data-state',game.state);
 await shell.locator('[data-game-exit] > .game-exit-link').click();await page.locator('[data-game-exit-confirm]').click();await expect(page).toHaveURL(/\/de\/$/);await expect(page.locator('.site-header')).toBeVisible();expect(errors).toEqual([]);
});
