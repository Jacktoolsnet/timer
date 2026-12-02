import {test,expect} from './fixtures';
test('bike head and cockpit share the lean without doubling it in endless and circuit',async({page},info)=>{
 test.setTimeout(210000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>localStorage.setItem('jacktools-racer-vehicle-v1','future-bike'));
 for(const [route,prefix] of [['jacktools-racer','race'],['jacktools-racer-circuit','circuit']]){
  await page.goto('/de/'+route+'/');const shell=page.locator('#'+prefix+'-shell'),stage=page.locator('#'+prefix+'-stage');await expect(shell).toHaveAttribute('data-state','ready',{timeout:45000});
  await page.locator('#'+prefix+'-start').click();await expect(shell).toHaveAttribute('data-state','running',{timeout:60000});
  await page.keyboard.down('ArrowUp');await expect.poll(async()=>Number((await page.locator('#'+prefix+'-speed').textContent())!.replace(/[^\d.]/g,'')),{timeout:25000}).toBeGreaterThan(45);
  await page.keyboard.down('ArrowRight');await expect.poll(async()=>Math.abs(Number(await stage.getAttribute('data-lean'))),{timeout:15000}).toBeGreaterThan(.03);
  await page.keyboard.up('ArrowRight');await page.keyboard.up('ArrowUp');
  await stage.screenshot({path:info.outputPath(route+'-camera-lean.png')});
  await page.keyboard.press('Space');await expect(shell).toHaveAttribute('data-state','paused');
  const values=await stage.evaluate(el=>({lean:Number((el as HTMLElement).dataset.lean),camera:Number((el as HTMLElement).dataset.cameraRoll),cockpit:Number((el as HTMLElement).dataset.cockpitRoll)}));
  expect(Math.abs(values.camera+values.cockpit-values.lean)).toBeLessThan(.0001);
  expect(Math.abs(values.camera-values.lean*.8)).toBeLessThan(.0001);
  expect(Math.abs(values.cockpit-values.lean*.2)).toBeLessThan(.0001);
  await page.waitForTimeout(300);expect(Number(await stage.getAttribute('data-camera-roll'))).toBe(values.camera);
 }
 expect(errors).toEqual([]);
});
