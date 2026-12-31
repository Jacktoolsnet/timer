import {test,expect} from './fixtures';
for(const game of [{route:'jacktools-racer',prefix:'race',state:'running'},{route:'jacktools-racer-circuit',prefix:'circuit',state:'running'},{route:'jacktools-racer-speedway',prefix:'circuit',state:'running'},{route:'jackinvaders',prefix:'classic',state:'playing'}])test(game.route+' uses only the header fullscreen action, including while paused',async({page},info)=>{
 test.setTimeout(150000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>Object.defineProperty(window,'devicePixelRatio',{get:()=>.5}));
 await page.route('**/api/v1/games/**',r=>r.fulfill({json:r.request().url().includes('/tickets/')?{ticket:'a'.repeat(64)}:{entries:[],ownRun:null}}));
 await page.goto('/de/'+game.route+'/');if(game.prefix==='classic'){await expect(page.locator('#invaders-entry')).toBeHidden();}
 const id=game.prefix,shell=page.locator('#'+id+'-shell'),hud=page.locator('#'+id+'-hud-fullscreen'),menu=page.locator('#'+id+'-fullscreen'),pause=page.locator('#'+id+'-pause');
 await expect(shell).toHaveAttribute('data-state','ready',{timeout:60000});await expect(menu).toHaveCount(0);await expect(hud).toBeVisible();
 await hud.click();await expect.poll(()=>page.evaluate(()=>document.fullscreenElement?.id)).toBe(id+'-shell');await expect(shell).toHaveAttribute('data-state','ready');await hud.click();await expect.poll(()=>page.evaluate(()=>document.fullscreenElement===null)).toBe(true);
 await page.locator('#'+id+'-start').click();await expect(shell).toHaveAttribute('data-state',game.state,{timeout:30000});
 await expect(hud).toBeVisible();await expect(pause).toBeVisible();await expect(hud).toHaveAttribute('aria-label','Vollbild');
 const a=await pause.boundingBox(),b=await hud.boundingBox();expect(b!.x).toBeGreaterThanOrEqual(a!.x+a!.width);expect(Math.abs(a!.y-b!.y)).toBeLessThan(2);expect(b!.width).toBeGreaterThanOrEqual(id==='classic'&&info.project.name==='mobile'?40:44);expect(b!.height).toBeGreaterThanOrEqual(44);
 await hud.click();await expect.poll(()=>page.evaluate(()=>document.fullscreenElement?.id)).toBe(id+'-shell');await expect(hud).toHaveAttribute('aria-pressed','true');await expect(hud).toHaveAttribute('aria-label','Vollbild verlassen');
 expect(await hud.locator('.icon-enter').evaluate(el=>getComputedStyle(el).display)).toBe('none');
 await expect(shell).toHaveAttribute('data-state',game.state);await hud.click();await expect.poll(()=>page.evaluate(()=>document.fullscreenElement===null)).toBe(true);await expect(hud).toHaveAttribute('aria-pressed','false');
 if(id==='classic'){await page.keyboard.down('ArrowRight');await expect.poll(async()=>Number(await shell.getAttribute('data-x'))).toBeGreaterThan(0);await page.keyboard.up('ArrowRight');}
 await hud.focus();await page.keyboard.press('Enter');await expect.poll(()=>page.evaluate(()=>document.fullscreenElement?.id)).toBe(id+'-shell');await page.evaluate(()=>document.exitFullscreen());await expect(hud).toHaveAttribute('aria-label','Vollbild');
 if(info.project.name==='mobile')await page.setViewportSize({width:320,height:844});
 const bounds=await hud.boundingBox(),stage=await page.locator('#'+id+'-stage').boundingBox();expect(bounds!.x).toBeGreaterThanOrEqual(stage!.x);expect(bounds!.x+bounds!.width).toBeLessThanOrEqual(stage!.x+stage!.width);
 if(id==='classic')expect(await page.locator('.classic-hud').evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true);
 await page.locator('#'+id+'-stage').screenshot({path:info.outputPath(id+'-actions.png')});await pause.click();await expect(shell).toHaveAttribute('data-state','paused');await expect(hud).toBeVisible();await expect(menu).toHaveCount(0);
 await hud.click();await expect.poll(()=>page.evaluate(()=>document.fullscreenElement?.id)).toBe(id+'-shell');await expect(hud).toHaveAttribute('aria-pressed','true');await expect(shell).toHaveAttribute('data-state','paused');await hud.click();await expect.poll(()=>page.evaluate(()=>document.fullscreenElement===null)).toBe(true);await expect(hud).toHaveAttribute('aria-label','Vollbild');await expect(shell).toHaveAttribute('data-state','paused');expect(errors).toEqual([]);
});
