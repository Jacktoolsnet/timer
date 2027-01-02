import {closeGameSettings,openGameSettings,setGameAudio} from './game-settings';
import {test,expect} from './fixtures';
test('neon menu keeps large driving actions and moves every preference into the gear dialog',async({page},info)=>{
 test.setTimeout(120000);const errors:string[]=[];page.on('pageerror',error=>errors.push(error.message));
 await page.addInitScript(()=>Object.defineProperty(window,'devicePixelRatio',{get:()=>.1}));
 await page.route('**/api/v1/games/**',r=>r.fulfill({status:503,json:{error:'offline'}}));
 await page.goto('/de/jacktools-racer/');const shell=page.locator('#race-shell'),overlay=page.locator('#race-overlay');
 await expect(shell).toHaveAttribute('data-state','ready',{timeout:45000});
 await expect(overlay.locator('.game-play-actions button:visible')).toHaveCount(1);await expect(overlay.locator('#race-start')).toBeVisible();await expect(overlay.locator('#race-start svg')).toHaveCount(1);await expect(overlay.locator('#race-restart')).toBeHidden();
 const action=await page.locator('#race-start').boundingBox(),row=await overlay.locator('.game-play-actions').boundingBox();expect(Math.abs(action!.width-row!.width)).toBeLessThanOrEqual(1);
 await expect(overlay.locator('[role=switch],.race-menu-toggle,.race-key-grid,.race-control-choice')).toHaveCount(0);
 const settings=await openGameSettings(page);await expect(settings.locator('#race-sound')).toBeChecked();await settings.locator('#race-sound').uncheck();await expect(settings.locator('#race-sound')).toBeEnabled();
 await closeGameSettings(page);await expect(shell).toHaveAttribute('data-state','ready');
 await page.screenshot({path:info.outputPath('start-menu.png'),animations:'disabled'});
 await page.locator('#race-start').click();await expect(overlay).toBeHidden();await page.locator('#race-pause').click();
 await expect(shell).toHaveAttribute('data-state','paused');await expect(page.locator('#race-start')).toContainText('Weiterfahren');await expect(overlay.locator('.game-play-actions button:visible')).toHaveCount(2);await expect(page.locator('#race-restart')).toBeVisible();
 const time=await shell.getAttribute('data-time-left');await openGameSettings(page);await settings.locator('#race-music').uncheck();await expect(settings.locator('#race-music')).toBeEnabled();await closeGameSettings(page);
 await expect(shell).toHaveAttribute('data-time-left',time!);await expect(shell).toHaveAttribute('data-state','paused');
 await page.locator('#race-restart').click();await expect(shell).toHaveAttribute('data-state','countdown');await expect(page.locator('#race-distance')).toHaveText('0.00 km');
 expect(errors).toEqual([]);
});


for(const route of ['jacktools-racer-circuit','jacktools-racer-speedway'])test(route+': ready has one start action; pause offers distinct resume and restart actions',async({page},info)=>{
 const errors:string[]=[];page.on('pageerror',error=>errors.push(error.message));
 await page.route('**/api/v1/games/**',r=>r.fulfill({status:503,json:{error:'offline'}}));
 // Real controller/physics, lightweight scene for this menu-only regression.
 await page.route('**/src/lib/circuit-scene.ts*',r=>r.fulfill({contentType:'application/javascript',body:`export function createCircuitScene(){let frame;return {draw(){},dirty:false,renderer:{setAnimationLoop(callback){cancelAnimationFrame(frame);if(callback){function tick(now){callback(now);frame=requestAnimationFrame(tick);}frame=requestAnimationFrame(tick);}}},dispose(){cancelAnimationFrame(frame);}};}`}));
 await page.goto('/de/'+route+'/');const shell=page.locator('#circuit-shell'),actions=page.locator('#circuit-overlay .game-play-actions');await expect(shell).toHaveAttribute('data-state','ready');await expect(actions.locator('button:visible')).toHaveCount(1);await expect(page.locator('#circuit-start')).toBeEnabled();await expect(page.locator('#circuit-restart')).toBeHidden();await expect(page.locator('#circuit-publish')).toBeHidden();
 const action=await page.locator('#circuit-start').boundingBox(),row=await actions.boundingBox();expect(Math.abs(action!.width-row!.width)).toBeLessThanOrEqual(1);await page.screenshot({path:info.outputPath(route+'-single-start.png')});
 await setGameAudio(page,'circuit',{sound:false,music:false});await page.locator('#circuit-start').click();await expect(shell).toHaveAttribute('data-state','countdown');await page.locator('#circuit-pause').click();await expect(shell).toHaveAttribute('data-state','paused');await expect(actions.locator('button:visible')).toHaveCount(2);await expect(page.locator('#circuit-start')).toContainText('Weiterfahren');await expect(page.locator('#circuit-restart')).toBeVisible();expect(await page.locator('#circuit-start').innerText()).not.toBe(await page.locator('#circuit-restart').innerText());
 await page.locator('#circuit-restart').click();await expect(shell).toHaveAttribute('data-state','countdown');await expect(page.locator('#circuit-result')).toBeHidden();await page.locator('#circuit-pause').click();await expect(actions.locator('button:visible')).toHaveCount(2);expect(errors).toEqual([]);
});
