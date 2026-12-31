import {test,expect} from './fixtures';
for(const route of ['jacktools-racer','jacktools-racer-circuit','jacktools-racer-speedway'])test(route+' has icon-only pause and adjacent fullscreen controls',async({page},info)=>{
 test.setTimeout(180000);
 // Keep real WebGL/fullscreen behaviour, but render fewer pixels on software GPUs.
 await page.addInitScript(()=>Object.defineProperty(window,'devicePixelRatio',{get:()=>.5}));
if(info.project.name==='desktop')await page.setViewportSize({width:1000,height:740});const id=route==='jacktools-racer'?'race':'circuit',errors:string[]=[];page.on('pageerror',e=>{errors.push(e.message);console.error('Page error:',e.message);});
 await page.route('**/api/v1/games/racer/**',r=>r.fulfill({json:r.request().url().includes('/tickets/')?{ticket:'a'.repeat(64)}:{entries:[],ownRun:null}}));
 await page.goto('/de/'+route+'/');const shell=page.locator('#'+id+'-shell');await expect(shell).toHaveAttribute('data-state','ready',{timeout:60000});await page.locator('#'+id+'-start').click();await expect(shell).toHaveAttribute('data-state',/countdown|running/,{timeout:30000});
 const pause=page.locator('#'+id+'-pause'),fullscreen=page.locator('#'+id+'-hud-fullscreen');await expect(pause).toHaveText('');await expect(pause).toHaveAttribute('aria-label','Pause');await expect(fullscreen).toBeVisible();const a=await pause.boundingBox(),b=await fullscreen.boundingBox();expect(b!.x).toBeGreaterThanOrEqual(a!.x+a!.width);expect(Math.abs(a!.y-b!.y)).toBeLessThan(2);expect(b!.width).toBeGreaterThanOrEqual(44);
 await fullscreen.click();await expect.poll(()=>page.evaluate(()=>document.fullscreenElement?.id)).toBe(id+'-shell');await expect(fullscreen).toHaveAttribute('aria-label','Vollbild verlassen');await expect(fullscreen).toHaveAttribute('aria-pressed','true');await expect(page.locator('#'+id+'-fullscreen')).toHaveCount(0);await expect(shell).toHaveAttribute('data-state',/countdown|running/);
 await fullscreen.click();await expect.poll(()=>page.evaluate(()=>document.fullscreenElement===null)).toBe(true);await expect(fullscreen).toHaveAttribute('aria-pressed','false');await expect(shell).toHaveAttribute('data-state',/countdown|running/);
 await page.locator('#'+id+'-stage').screenshot({path:info.outputPath(route+'-actions.png')});await pause.click();await expect(shell).toHaveAttribute('data-state','paused');expect(errors).toEqual([]);
});
