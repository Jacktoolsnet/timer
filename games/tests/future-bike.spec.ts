import {test,expect} from './fixtures';
test('garage bike is a rotatable design study and never replaces the racing car',async({page},info)=>{
 test.setTimeout(120000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('/de/jacktools-racer-modes/');await page.locator('.garage-launch').click();
 const stage=page.locator('#vehicle-stage'),bike=page.locator('[data-vehicle-id=future-bike]'),car=page.locator('[data-vehicle-id=future-racer]');
 await expect(page.locator('#vehicle-status')).toBeHidden();await expect(car).toHaveAttribute('aria-pressed','true');await bike.click();
 await expect(stage).toHaveAttribute('data-model','jacktools-future-bike-v1');await expect(bike).toHaveAttribute('aria-pressed','true');await expect(car).toHaveAttribute('aria-pressed','false');
 await expect(page.locator('[data-vehicle-preview]')).toBeVisible();await expect(page.locator('.garage-confirm')).toHaveText('Zurück zum Rennwagen');
 await expect(page.locator('#vehicle-canvas')).toHaveAttribute('aria-label','JackTools Future Bike · 3D');
 await page.locator('#vehicle-dialog').screenshot({path:info.outputPath('future-bike-garage.png')});
 for(const view of ['side','front','top']){await page.locator('[data-garage-view='+view+']').click();await stage.screenshot({path:info.outputPath('future-bike-'+view+'.png')});}
 await stage.focus();const yaw=await stage.getAttribute('data-yaw');await page.keyboard.down('ArrowLeft');await page.waitForTimeout(200);await page.keyboard.up('ArrowLeft');expect(await stage.getAttribute('data-yaw')).not.toBe(yaw);
 for(let i=0;i<3;i++){await car.click();await expect(stage).toHaveAttribute('data-model','jacktools-future-v1');await bike.click();await expect(stage).toHaveAttribute('data-model','jacktools-future-bike-v1');}
 await page.locator('.garage-confirm').click();await expect(stage).toHaveAttribute('data-model','jacktools-future-v1');await expect(page.locator('[data-vehicle-preview]')).toBeHidden();
 await page.locator('.garage-confirm').click();await expect(page.locator('#vehicle-dialog')).not.toBeVisible();
 await page.locator('.garage-launch').click();await expect(stage).toHaveAttribute('data-model','jacktools-future-v1');await expect(car).toHaveAttribute('aria-pressed','true');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);expect(errors).toEqual([]);
});
test('bike study and safe return action are localized in every language',async({page})=>{
 test.setTimeout(120000);
 for(const [lang,badge,action] of [['de','Designstudie','Zurück zum Rennwagen'],['en','Design study','Back to the racing car'],['es','Estudio de diseño','Volver al bólido'],['fr','Étude de design','Retour au bolide']]){
  await page.goto('/'+lang+'/jacktools-racer-modes/');await page.locator('.garage-launch').click();await expect(page.locator('#vehicle-status')).toBeHidden();await page.locator('[data-vehicle-id=future-bike]').click();
  await expect(page.locator('[data-vehicle-id=future-bike] [data-vehicle-label]')).toHaveText(badge);await expect(page.locator('.garage-confirm')).toHaveText(action);await expect(page.locator('[data-vehicle-preview]')).toBeVisible();
  await page.locator('[data-garage-close]').click();await expect(page.locator('#vehicle-dialog')).not.toBeVisible();
 }
});
