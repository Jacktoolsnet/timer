import {closeGameSettings,openGameSettings,toggleGameSettings} from './game-settings';
import {test,expect} from './fixtures';
test('keyboard bindings show keycaps, reject duplicates, drive with custom keys and restore arrow/Space defaults',async({page},info)=>{
 test.setTimeout(180000);await page.addInitScript(()=>Object.defineProperty(window,'devicePixelRatio',{get:()=>.1}));await page.route('**/api/v1/games/**',r=>r.fulfill({status:503,json:{error:'unavailable'}}));const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('/de/jacktools-racer/');const shell=page.locator('#race-shell');await expect(shell).toHaveAttribute('data-state','ready',{timeout:30000});
 await expect(page.locator('#race-overlay-body')).toBeHidden();await expect(page.locator('#race-pad-hint')).toBeHidden();
 await toggleGameSettings(page);
 await expect(page.locator('#race-options')).not.toContainText('Blau');
 await expect(page.locator('#race-overlay #race-hold-speed-hint, #race-overlay #race-key-help, #race-overlay #race-key-hint')).toHaveCount(0);
 await toggleGameSettings(page);
 await openGameSettings(page);await page.locator('#race-keyboard summary').click();
 const button=(action:string)=>page.locator('[data-bind-action="'+action+'"]');
 const cap=(action:string)=>button(action).locator('kbd');
 const reset=page.locator('.race-key-grid > button').nth(5);
 await expect(reset).toHaveAttribute('id','race-default-keys');await expect(reset).toHaveText('Zurücksetzen');
 if(info.project.name==='desktop'){
  const pauseBox=await button('pause').boundingBox(),resetBox=await reset.boundingBox(),rightBox=await button('right').boundingBox();
  expect(Math.abs(resetBox!.y-pauseBox!.y)).toBeLessThan(2);expect(Math.abs(resetBox!.x-rightBox!.x)).toBeLessThan(2);
 }
 await expect(cap('gas')).toHaveText('↑');await expect(cap('pause')).toHaveText('Leertaste');
 for(const [action,key] of [['gas','w'],['brake','s'],['left','a'],['right','d'],['pause','m']]){await button(action).click();await expect(button(action)).toHaveAttribute('aria-pressed','true');await page.keyboard.press(key);await expect(cap(action)).toHaveText(key.toUpperCase());await expect(button(action)).toHaveAttribute('aria-pressed','false');}
 await button('brake').click();await page.keyboard.press('w');await expect(page.locator('#race-key-status')).toContainText('bereits belegt');await expect(cap('brake')).toHaveText('S');await page.keyboard.press('Escape');await expect(button('brake')).toHaveAttribute('aria-pressed','false');
 await button('left').click();await page.keyboard.press('Enter');await expect(page.locator('#race-key-status')).toContainText('reserviert');await page.keyboard.press('Tab');await expect(button('left')).toHaveAttribute('aria-pressed','false');await expect(cap('left')).toHaveText('A');
 expect(await page.locator('[data-keycap=gas]').allTextContents()).toEqual(['W']);
 await page.screenshot({path:info.outputPath('custom-keyboard.png'),animations:'disabled'});
 await closeGameSettings(page);await page.locator('#race-start').click();await expect(shell).toHaveAttribute('data-state','running',{timeout:30000});
 await page.keyboard.down('ArrowUp');await page.waitForTimeout(350);await page.keyboard.up('ArrowUp');await expect(page.locator('#race-speed')).toHaveText('0');
 await page.keyboard.down('w');await expect.poll(async()=>Number(await page.locator('#race-speed').textContent()),{timeout:20000}).toBeGreaterThan(20);await page.keyboard.up('w');await page.keyboard.press('m');await expect(shell).toHaveAttribute('data-state','paused');
 await page.keyboard.press('m');await expect(shell).toHaveAttribute('data-state','countdown');await page.keyboard.press('m');await expect(shell).toHaveAttribute('data-state','paused');
 await closeGameSettings(page);await page.locator('#race-restart').click();await expect(shell).toHaveAttribute('data-state','countdown');await page.keyboard.press('m');await expect(shell).toHaveAttribute('data-state','paused');await expect(cap('gas')).toHaveText('W');
 await openGameSettings(page);await page.locator('#race-default-keys').click();
 for(const [action,label] of [['gas','↑'],['brake','↓'],['left','←'],['right','→'],['pause','Leertaste']])await expect(cap(action)).toHaveText(label);
 expect(await page.evaluate(()=>Object.keys(localStorage).filter(key=>!key.startsWith('jacktools.games.')&&key!=='jacktools.racer.entry-confirmation.v1').length)).toBe(0);expect(errors).toEqual([]);
});
