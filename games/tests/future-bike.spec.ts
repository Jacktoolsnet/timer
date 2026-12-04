import {test,expect} from './fixtures';
test('garage bike can be selected, rotated and remembered for racing',async({page},info)=>{
 test.setTimeout(120000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('/de/jacktools-racer-modes/');await page.locator('.garage-launch').click();
 const stage=page.locator('#vehicle-stage'),bike=page.locator('[data-vehicle-id=future-bike]'),car=page.locator('[data-vehicle-id=future-racer]');
 await expect(page.locator('#vehicle-status')).toBeHidden();await expect(car).toHaveAttribute('aria-pressed','true');await bike.click();
 await expect(stage).toHaveAttribute('data-model','jacktools-future-bike-v1');await expect(bike).toHaveAttribute('aria-pressed','true');await expect(car).toHaveAttribute('aria-pressed','false');
 await expect(page.locator('[data-vehicle-preview]')).toHaveCount(0);await expect(page.locator('.garage-confirm')).toHaveText('Mit diesem Fahrzeug fahren');
 await expect(page.locator('#vehicle-canvas')).toHaveAttribute('aria-label','JackTools Future Bike · 3D');
 await page.locator('#vehicle-dialog').screenshot({path:info.outputPath('future-bike-garage.png')});
 for(const view of ['side','front','top']){await page.locator('[data-garage-view='+view+']').click();await stage.screenshot({path:info.outputPath('future-bike-'+view+'.png')});}
 await stage.focus();const yaw=await stage.getAttribute('data-yaw');await page.keyboard.down('ArrowLeft');await page.waitForTimeout(200);await page.keyboard.up('ArrowLeft');expect(await stage.getAttribute('data-yaw')).not.toBe(yaw);
 for(let i=0;i<3;i++){await car.click();await expect(stage).toHaveAttribute('data-model','jacktools-future-v1');await bike.click();await expect(stage).toHaveAttribute('data-model','jacktools-future-bike-v1');}
 await page.locator('.garage-confirm').click();await expect(page.locator('#vehicle-dialog')).not.toBeVisible();
 await page.reload();await page.locator('.garage-launch').click();await expect(stage).toHaveAttribute('data-model','jacktools-future-bike-v1');await expect(bike).toHaveAttribute('aria-pressed','true');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);expect(errors).toEqual([]);
});
test('bike selection is localized in every language',async({page})=>{
 test.setTimeout(120000);
 for(const [lang,badge,action,brakeLabel] of [['de','✓ Ausgewählt','Mit diesem Fahrzeug fahren','Bremslicht testen'],['en','✓ Selected','Drive this vehicle','Test brake light'],['es','✓ Seleccionado','Conducir este vehículo','Probar luz de freno'],['fr','✓ Sélectionné','Conduire ce véhicule','Tester le feu stop']]){
  await page.goto('/'+lang+'/jacktools-racer-modes/');await page.locator('.garage-launch').click();await expect(page.locator('#vehicle-status')).toBeHidden();await page.locator('[data-vehicle-id=future-bike]').click();
  await expect(page.locator('[data-vehicle-id=future-bike] [data-vehicle-label]')).toHaveText(badge);await expect(page.locator('.garage-confirm')).toHaveText(action);await expect(page.locator('[data-garage-brake]')).toHaveText(brakeLabel);await expect(page.locator('[data-vehicle-preview]')).toHaveCount(0);
  await page.locator('[data-garage-close]').click();await expect(page.locator('#vehicle-dialog')).not.toBeVisible();
 }
});

test('brake-light preview shows the rear pod, toggles without racing and resets when changing vehicles',async({page},info)=>{
 test.setTimeout(120000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('/de/jacktools-racer-modes/');await page.locator('.garage-launch').click();await expect(page.locator('#vehicle-status')).toBeHidden();
 const stage=page.locator('#vehicle-stage'),button=page.locator('[data-garage-brake]');await expect(button).toBeVisible();
 await expect(page.locator('#vehicle-help')).toHaveCount(0);
 await page.locator('[data-vehicle-id=future-bike]').click();await expect(button).toBeVisible();await expect(button).toHaveText('Bremslicht testen');await expect(button).toHaveAttribute('aria-pressed','false');
 await button.click();await expect(button).toHaveAttribute('aria-pressed','true');await expect(stage).toHaveAttribute('data-brake-brightness','1.1');await expect(stage).toHaveAttribute('data-brake-preview','on');
 await stage.screenshot({path:info.outputPath('bike-brake-on.png')});
 await button.click();await expect(stage).toHaveAttribute('data-brake-brightness','0.3');await stage.screenshot({path:info.outputPath('bike-brake-tail.png')});
 await page.locator('[data-vehicle-id=future-racer]').click();await expect(button).toBeVisible();await expect(button).toHaveAttribute('aria-pressed','false');await expect(stage).toHaveAttribute('data-brake-brightness','0.3');
 await button.click();await expect(button).toHaveAttribute('aria-pressed','true');await expect(stage).toHaveAttribute('data-brake-brightness','1.1');await stage.screenshot({path:info.outputPath('car-brake-on.png')});
 await button.click();await expect(stage).toHaveAttribute('data-brake-brightness','0.3');await stage.screenshot({path:info.outputPath('car-brake-tail.png')});
 await page.locator('[data-vehicle-id=future-bike]').click();await expect(button).toHaveAttribute('aria-pressed','false');await expect(stage).toHaveAttribute('data-brake-preview','off');
 await page.locator('[data-garage-close]').click();await page.locator('.garage-launch').click();await expect(button).toBeVisible();expect(errors).toEqual([]);
});
