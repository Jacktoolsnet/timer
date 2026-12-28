import {test,expect} from '@playwright/test';
const games=[{route:'jacktools-racer',prefix:'race',play:'running',entry:'#race-entry-dialog',confirm:'#race-entry-confirm'}, {route:'jacktools-racer-circuit',prefix:'circuit',play:'running',entry:'#race-entry-dialog',confirm:'#race-entry-confirm'}, {route:'jackinvaders',prefix:'classic',play:'playing',entry:'#invaders-entry',confirm:'#invaders-confirm'}];
for(const game of games)test(game.route+': long menus scroll once inside the fixed app viewport; playfield keeps the window height',async({page},info)=>{
 test.setTimeout(150000);
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.addInitScript(()=>Object.defineProperty(window,'devicePixelRatio',{get:()=>.5}));
 await page.route('**/*',r=>['127.0.0.1','localhost'].includes(new URL(r.request().url()).hostname)?r.continue():r.abort());
 await page.route('**/api/v1/games/**',async r=>{
  if(r.request().url().includes('/tickets/'))return r.fulfill({json:{ticket:'a'.repeat(64)}});
  return r.fulfill({json:{entries:Array.from({length:25},(_,i)=>({rank:i+1,points:10000-i,distanceMm:12000000,checkpoints:3,wave:2,kills:60,elapsedMs:160000,isOwn:false})),ownRun:null}});
 });
 await page.goto('/de/'+game.route+'/');const shell=page.locator('#'+game.prefix+'-shell'),stage=page.locator('#'+game.prefix+'-stage'),overlay=page.locator('#'+game.prefix+'-overlay'),card=overlay.locator('.race-overlay-card');
 await expect(shell).toHaveAttribute('data-state','ready',{timeout:60000});
 for(const input of await page.locator(game.entry+' input').all())await input.check();await page.locator(game.confirm).click();
 const assertViewport=async()=>{
  const h=page.viewportSize()!.height;expect((await shell.boundingBox())!.height).toBe(h);expect((await stage.boundingBox())!.height).toBe(h);
  await expect(overlay).toHaveCSS('overflow-y','auto');await expect(card).toHaveCSS('overflow-y','visible');
  for(const node of [shell,stage,card])expect(await node.evaluate(el=>el.scrollHeight<=el.clientHeight+2)).toBe(true);
  expect(await page.evaluate(()=>document.documentElement.scrollHeight<=innerHeight+1&&document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await expect(shell.locator('[data-game-exit] > a')).toBeVisible();
 };
 await assertViewport();
 await card.locator('details').evaluateAll(nodes=>nodes.forEach(n=>(n as HTMLDetailsElement).open=true));
 if(game.prefix==='circuit')await expect(card.locator('#circuit-board-list li')).toHaveCount(25);
 else await expect(card.locator('tbody tr')).toHaveCount(25);
 await assertViewport();expect(await overlay.evaluate(el=>el.scrollHeight>el.clientHeight)).toBe(true);
 await overlay.evaluate(el=>el.scrollTo(0,el.scrollHeight));expect(await overlay.evaluate(el=>el.scrollTop)).toBeGreaterThan(0);expect(await page.evaluate(()=>scrollY)).toBe(0);
 for(const table of await card.locator('.race-board-scroll:visible').all())expect(await table.evaluate(el=>el.scrollHeight<=el.clientHeight+2)).toBe(true);
 await card.locator('details').evaluateAll(nodes=>nodes.forEach(n=>(n as HTMLDetailsElement).open=false));
 await page.locator('#'+game.prefix+'-start').click();await expect(shell).toHaveAttribute('data-state',game.play,{timeout:30000});await expect(overlay).toBeHidden();await expect(stage).toHaveCSS('touch-action','none');
 expect((await stage.boundingBox())!.height).toBe(page.viewportSize()!.height);
 await page.locator('#'+game.prefix+'-pause').click();await expect(overlay).toBeVisible();await assertViewport();
 if(info.project.name==='desktop'){
  await page.locator('#'+game.prefix+'-fullscreen').click();await expect.poll(()=>page.evaluate(()=>document.fullscreenElement?.id)).toBe(game.prefix+'-shell');
  await card.locator('details').evaluateAll(nodes=>nodes.forEach(n=>(n as HTMLDetailsElement).open=true));await expect(overlay).toHaveCSS('overflow-y','auto');await expect(card).toHaveCSS('overflow-y','visible');
  await page.evaluate(()=>document.exitFullscreen());
 }
 await page.screenshot({path:info.outputPath('expanded-menu.png')});
});
