import {test,expect} from '@playwright/test';
const games=[{route:'jacktools-racer',prefix:'race',play:'running',entry:'#race-entry-dialog',confirm:'#race-entry-confirm'}, {route:'jacktools-racer-circuit',prefix:'circuit',play:'running',entry:'#race-entry-dialog',confirm:'#race-entry-confirm'}, {route:'jackinvaders',prefix:'classic',play:'playing',entry:'#invaders-entry',confirm:'#invaders-confirm'}];
for(const game of games)test(game.route+': menu expands the page, not an inner scrolling panel; playfield restores on start',async({page},info)=>{
 test.setTimeout(150000);
 await page.route('**/api/v1/games/**',async r=>{
  if(r.request().url().includes('/tickets/'))return r.fulfill({json:{ticket:'a'.repeat(64)}});
  return r.fulfill({json:{entries:Array.from({length:25},(_,i)=>({rank:i+1,points:10000-i,distanceMm:12000000,checkpoints:3,wave:2,kills:60,elapsedMs:160000,isOwn:false})),ownRun:null}});
 });
 await page.goto('/de/'+game.route+'/');const shell=page.locator('#'+game.prefix+'-shell'),stage=page.locator('#'+game.prefix+'-stage'),overlay=page.locator('#'+game.prefix+'-overlay'),card=overlay.locator('.race-overlay-card');
 await expect(shell).toHaveAttribute('data-state','ready',{timeout:60000});
 for(const input of await page.locator(game.entry+' input').all())await input.check();await page.locator(game.confirm).click();
 const assertNoInnerScroll=async()=>{
  for(const node of [shell,stage,overlay,card,...await card.locator('.race-board-scroll:visible').all()]){
   const box=await node.evaluate(el=>({scroll:el.scrollHeight,client:el.clientHeight,overflow:getComputedStyle(el).overflowY}));
   expect(box.scroll).toBeLessThanOrEqual(box.client+2);
   expect(['auto','scroll']).not.toContain(box.overflow);
  }
  const s=(await stage.boundingBox())!,c=(await card.boundingBox())!;
  expect(c.y).toBeGreaterThanOrEqual(s.y);expect(c.y+c.height).toBeLessThanOrEqual(s.y+s.height+2);
  await expect(stage).toHaveCSS('touch-action','pan-y');
 };
 await assertNoInnerScroll();const initialHeight=(await stage.boundingBox())!.height;
 // Expanding settings and populated rankings must resize naturally, including
 // async content and both one-/two-column menus.
 await card.locator('details').evaluateAll(nodes=>nodes.forEach(n=>(n as HTMLDetailsElement).open=true));
 if(game.prefix==='circuit')await expect(card.locator('#circuit-board-list li')).toHaveCount(25);
 else await expect(card.locator('tbody tr')).toHaveCount(25);
 await assertNoInnerScroll();expect((await stage.boundingBox())!.height).toBeGreaterThanOrEqual(initialHeight);
 await card.scrollIntoViewIfNeeded();const before=await page.evaluate(()=>scrollY);await page.mouse.move((await card.boundingBox())!.x+40,Math.max(100,Math.min((page.viewportSize()?.height??844)-100,(await card.boundingBox())!.y+80)));await page.mouse.wheel(0,350);
 await expect.poll(()=>page.evaluate(()=>scrollY)).toBeGreaterThan(before);
 await expect(card).toHaveJSProperty('scrollTop',0);
 await card.locator('details').evaluateAll(nodes=>nodes.forEach(n=>(n as HTMLDetailsElement).open=false));
 await assertNoInnerScroll();
 await page.locator('#'+game.prefix+'-start').click();await expect(shell).toHaveAttribute('data-state',game.play,{timeout:30000});
 await expect(overlay).toBeHidden();await expect(stage).toHaveCSS('touch-action','none');
 expect((await stage.boundingBox())!.height).toBeLessThan(initialHeight);
 await page.locator('#'+game.prefix+'-pause').click();await expect(overlay).toBeVisible();await assertNoInnerScroll();
 if(info.project.name==='desktop'){
  await page.locator('#'+game.prefix+'-fullscreen').click();await expect.poll(()=>page.evaluate(()=>document.fullscreenElement?.id)).toBe(game.prefix+'-shell');
  await card.locator('details').evaluateAll(nodes=>nodes.forEach(n=>(n as HTMLDetailsElement).open=true));
  await expect(shell).toHaveCSS('overflow-y','auto');await expect(card).toHaveCSS('overflow-y','visible');
  const size=await card.evaluate(el=>({client:el.clientHeight,scroll:el.scrollHeight}));expect(size.scroll).toBeLessThanOrEqual(size.client+2);
  await page.evaluate(()=>document.exitFullscreen());
 }
 await stage.screenshot({path:info.outputPath('expanded-menu.png')});
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});
