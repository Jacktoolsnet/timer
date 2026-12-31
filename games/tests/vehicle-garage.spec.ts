import {test,expect} from './fixtures';
test('real model garage supports keyboard, drag, presets, close/reopen and all translations',async({page},info)=>{
 test.setTimeout(120000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('/de/jacktools-racer-modes/');const dialog=page.locator('#vehicle-dialog'),stage=page.locator('#vehicle-stage');
 await expect(dialog).not.toBeVisible();await page.locator('.garage-launch').click();await expect(dialog).toBeVisible();await expect(stage).toHaveAttribute('data-model','jacktools-future-v1');await expect(page.locator('#vehicle-status')).toBeHidden();
 await expect(dialog.locator('[data-vehicle-description]')).toHaveCount(0);
 const yaw=await stage.getAttribute('data-yaw');await stage.focus();await page.keyboard.down('ArrowRight');await page.waitForTimeout(300);await page.keyboard.up('ArrowRight');expect(await stage.getAttribute('data-yaw')).not.toBe(yaw);
 await page.locator('[data-garage-view=front]').click();await expect(stage).toHaveAttribute('data-yaw','0.0000');
 const box=(await stage.boundingBox())!;await page.mouse.move(box.x+box.width*.4,box.y+box.height*.5);await page.mouse.down();await page.mouse.move(box.x+box.width*.7,box.y+box.height*.5,{steps:5});await page.mouse.up();expect(await stage.getAttribute('data-yaw')).not.toBe('0.0000');
 const reset=page.locator('[data-garage-view=reset]');await expect(reset).toHaveAttribute('aria-label','Ansicht zurücksetzen');await expect(reset).toHaveAttribute('title','Ansicht zurücksetzen');await expect(reset.locator('svg')).toBeVisible();expect((await reset.textContent())!.trim()).toBe('');
 const buttons=await page.locator('.garage-views button').all(),bounds=await Promise.all(buttons.map(b=>b.boundingBox()));
 expect(Math.abs(bounds[3]!.width-bounds[3]!.height)).toBeLessThan(1);expect(bounds[3]!.width).toBeGreaterThanOrEqual(44);
 expect(Math.max(...bounds.map(b=>b!.y))-Math.min(...bounds.map(b=>b!.y))).toBeLessThan(1);expect(Math.abs(bounds[0]!.width-bounds[2]!.width)).toBeLessThan(1);
 const rotation=(await page.locator('.garage-rotation').boundingBox())!;
 if(info.project.name==='mobile')expect(rotation.y).toBeGreaterThanOrEqual(bounds[0]!.y+44+8);else expect(Math.abs(rotation.y-bounds[0]!.y)).toBeLessThan(1);
 await reset.click();await dialog.screenshot({path:info.outputPath('vehicle-garage.png')});
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.keyboard.press('Escape');await expect(dialog).not.toBeVisible();await expect(page.locator('.garage-launch')).toBeFocused();
 await page.locator('.garage-launch').click();await expect(page.locator('#vehicle-status')).toBeHidden();await expect(stage).toHaveAttribute('data-yaw','0.6500');await page.locator('.garage-confirm').click();await expect(dialog).not.toBeVisible();
 await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true})));await page.locator('.garage-launch').click();await expect(page.locator('#vehicle-status')).toBeHidden();await page.locator('.garage-confirm').click();await expect(dialog).not.toBeVisible();
 for(const lang of ['en','es','fr']){await page.goto('/'+lang+'/jacktools-racer-modes/');await expect(page.locator('.garage-launch')).not.toHaveText('Fahrzeug wählen');await expect(page.locator('#vehicle-title')).not.toBeEmpty();await expect(page.locator('[data-garage-view=reset]')).toHaveAttribute('title',/.+/);await expect(page.locator('[data-garage-view=reset]')).not.toHaveAttribute('aria-label','Ansicht zurücksetzen');}
 expect(errors).toEqual([]);
});
test('garage inside every race menu isolates pause and arrow input and never resumes the race',async({page},info)=>{
 test.setTimeout(150000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 for(const [route,prefix] of [['jacktools-racer','race'],['jacktools-racer-circuit','circuit'],['jacktools-racer-speedway','circuit']]){
  await page.goto('/de/'+route+'/');const shell=page.locator('#'+prefix+'-shell');await expect(shell).toHaveAttribute('data-state','ready',{timeout:45000});
  if(route==='jacktools-racer'&&info.project.name==='desktop'){await page.locator('#race-hud-fullscreen').click();await expect.poll(()=>page.evaluate(()=>!!document.fullscreenElement)).toBe(true);}
  await page.locator('.garage-launch').click();await expect(page.locator('#vehicle-status')).toBeHidden();await page.locator('[data-vehicle-id=future-bike]').click();await expect(page.locator('#vehicle-stage')).toHaveAttribute('data-model','jacktools-future-bike-v1');await page.locator('#vehicle-stage').focus();await page.keyboard.press('Space');await page.keyboard.press('ArrowUp');await expect(shell).toHaveAttribute('data-state','ready');
  if(route==='jacktools-racer')await page.locator('#vehicle-dialog').screenshot({path:info.outputPath('garage-in-race-menu.png')});
  await page.locator('#vehicle-dialog [data-garage-close]').first().click();await expect(page.locator('#vehicle-dialog')).not.toBeVisible();await expect(shell).toHaveAttribute('data-state','ready');await expect(page.locator('.garage-launch')).toBeFocused();
 }
 expect(errors).toEqual([]);
});

test('garage degrades gracefully without WebGL and the selected car can still be confirmed',async({page})=>{
 await page.addInitScript({content:`const original=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(type,...args){if(type==='webgl'||type==='webgl2'||type==='experimental-webgl')return null;return original.call(this,type,...args);};`});
 await page.goto('/en/jacktools-racer-modes/');await page.locator('.garage-launch').click();
 await expect(page.locator('#vehicle-status')).toContainText('unavailable');await expect(page.locator('[data-vehicle-id=future-racer]')).toHaveAttribute('aria-pressed','true');
 await page.locator('.garage-confirm').click();await expect(page.locator('#vehicle-dialog')).not.toBeVisible();await expect(page.locator('.garage-launch')).toBeFocused();
});
