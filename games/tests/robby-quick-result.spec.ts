import {test,expect} from '@playwright/test';
import {robbyCellBox} from '../src/lib/robby-tap';
import {robbyCopy} from '../src/lib/robby-copy';

test.beforeEach(async({page},info)=>{
 if(info.project.name==='desktop')await page.setViewportSize({width:1024,height:700});
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.route('**/*',r=>['127.0.0.1','localhost'].includes(new URL(r.request().url()).hostname)?r.continue():r.abort());
 await page.route('**/api/v1/games/robby/**',r=>r.fulfill({status:503,contentType:'application/json',body:'{"error":"offline"}'}));
});
async function open(page:import('@playwright/test').Page,level:number){
 await page.goto('/de/jacktools-robby-quest/');const shell=page.locator('#robby-shell');
 await expect(shell).toHaveAttribute('data-state','ready',{timeout:45000});
 for(const input of await page.locator('#robby-entry input').all())await input.check();await page.locator('#robby-entry-confirm').click();
 await page.locator('#robby-sound').uncheck();await page.locator('#robby-music').uncheck();
 await page.locator('#robby-level-open').click();await page.locator(`[data-robby-level="${level-1}"]`).click();
 await expect(shell).toHaveAttribute('data-state','playing',{timeout:60000});return shell;
}
async function tap(page:import('@playwright/test').Page,mobile:boolean,x:number,y:number){
 const canvas=page.locator('#robby-canvas');await canvas.scrollIntoViewIfNeeded();const rect=(await canvas.boundingBox())!,box=robbyCellBox(rect.width,rect.height,{width:16,height:11},{x,y});
 const sx=rect.x+box.left+box.width/2,sy=rect.y+box.top+box.height/2;
 if(mobile)await page.touchscreen.tap(sx,sy);else await page.mouse.click(sx,sy);
}
async function assertChoices(page:import('@playwright/test').Page){
 const quick=page.locator('#robby-quick'),shell=page.locator('#robby-shell');
 await expect(quick).toBeVisible();await expect(page.locator('.robby-menu')).toBeHidden();
 await expect(page.locator('#robby-overlay')).toHaveAttribute('data-screen','decision');
 await expect(quick.locator('button')).toHaveCount(2);
 await expect(page.locator('#robby-quick-restart')).toHaveAccessibleName(robbyCopy.de.restart);
 await expect(page.locator('#robby-quick-menu')).toHaveAccessibleName(robbyCopy.de.resultMenu);
 for(const button of await quick.locator('button').all()){
  expect((await button.innerText()).trim()).toBe('');const box=(await button.boundingBox())!;expect(box.width).toBeGreaterThanOrEqual(96);expect(box.height).toBeGreaterThanOrEqual(96);
  const svg=(await button.locator('svg').boundingBox())!;expect(Math.abs(svg.x+svg.width/2-box.x-box.width/2)).toBeLessThan(1);expect(Math.abs(svg.y+svg.height/2-box.y-box.height/2)).toBeLessThan(1);
 }
 const tick=await shell.getAttribute('data-tick');await page.keyboard.press('ArrowRight');await page.waitForTimeout(300);await expect(shell).toHaveAttribute('data-tick',tick!);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
}

test('47: destroying the crate triggers the two-icon decision; menu cannot resume the broken attempt',async({page},info)=>{
 test.setTimeout(240000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));const shell=await open(page,47),mobile=info.project.name==='mobile';
 const size=await page.locator('#robby-view').boundingBox();
 await tap(page,mobile,1,2);await expect(shell).toHaveAttribute('data-y','2');
 await tap(page,mobile,3,2);await expect(shell).toHaveAttribute('data-x','3');
 await tap(page,mobile,2,2);await expect(shell).toHaveAttribute('data-x','2');
 await expect(shell).toHaveAttribute('data-state','blocked',{timeout:120000});await expect(shell).toHaveAttribute('data-phase','playing');await expect(shell).toHaveAttribute('data-crates','4');
 await assertChoices(page);const after=(await page.locator('#robby-view').boundingBox())!;expect(Math.abs(after.height-size!.height)).toBeLessThan(2);
 await page.keyboard.press('Tab');await expect(page.locator('#robby-quick-menu')).toBeFocused();await page.keyboard.press('Shift+Tab');await expect(page.locator('#robby-quick-restart')).toBeFocused();
 if(!mobile){
  await page.locator('.robby-hud-actions .robby-fullscreen').click();await expect.poll(()=>page.evaluate(()=>document.fullscreenElement?.id)).toBe('robby-shell');
  expect(await shell.evaluate(el=>el.scrollHeight<=el.clientHeight+1)).toBe(true);
 }
 await page.locator('#robby-stage').screenshot({path:info.outputPath('blocked-47-two-icons.png')});
 await page.locator('#robby-quick-menu').click();await expect(page.locator('.robby-menu')).toBeVisible();await expect(page.locator('#robby-quick')).toBeHidden();
 await expect(shell).toHaveAttribute('data-state','blocked');await expect(page.locator('#robby-start')).toContainText(robbyCopy.de.restart);
 await page.locator('#robby-start').click();await expect(shell).toHaveAttribute('data-state','countdown');await expect(shell).toHaveAttribute('data-level','47');await expect(shell).toHaveAttribute('data-crates','5');await expect(shell).toHaveAttribute('data-moves','0');
 expect(errors).toEqual([]);
});

test('a crushed Robby keeps the impact animation, then the restart icon resets that same level',async({page},info)=>{
 test.setTimeout(180000);const shell=await open(page,3),mobile=info.project.name==='mobile';
 await tap(page,mobile,2,4);await expect(shell).toHaveAttribute('data-y','4');await tap(page,mobile,5,4);
 await expect(shell).toHaveAttribute('data-state','lost',{timeout:90000});await assertChoices(page);
 await expect(page.locator('#robby-view')).toHaveAttribute('data-impact-pose','crushed');
 await page.locator('#robby-stage').screenshot({path:info.outputPath('lost-two-icons.png')});
 await page.locator('#robby-quick-restart').click();await expect(shell).toHaveAttribute('data-state','countdown');await expect(shell).toHaveAttribute('data-level','3');await expect(shell).toHaveAttribute('data-moves','0');await expect(shell).toHaveAttribute('data-phase','playing');
 await expect(page.locator('#robby-quick')).toBeHidden();await expect(page.locator('#robby-view')).toHaveAttribute('data-impact-pose','normal');
});
