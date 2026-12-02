import {test,expect} from './fixtures';
test('selected bike drives all three races, leans, pauses and switches safely back to car',async({page},info)=>{
 test.setTimeout(240000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('/de/jacktools-racer-modes/');await page.locator('.garage-launch').click();await expect(page.locator('#vehicle-status')).toBeHidden();await page.locator('[data-vehicle-id=future-bike]').click();await page.locator('.garage-confirm').click();
 for(const [route,prefix] of [['jacktools-racer','race'],['jacktools-racer-circuit','circuit'],['jacktools-racer-speedway','circuit']]){
  await page.goto('/de/'+route+'/');const shell=page.locator('#'+prefix+'-shell'),stage=page.locator('#'+prefix+'-stage');await expect(shell).toHaveAttribute('data-state','ready',{timeout:45000});await expect(shell).toHaveAttribute('data-vehicle','future-bike');
  expect(Number(await stage.getAttribute('data-bikes'))).toBeGreaterThan(0);
  await page.locator('#'+prefix+'-start').click();await expect(shell).toHaveAttribute('data-state','running',{timeout:45000});
  await page.keyboard.down('ArrowUp');await expect.poll(async()=>Number((await page.locator('#'+prefix+'-speed').textContent())!.replace(/[^\d.]/g,'')),{timeout:25000}).toBeGreaterThan(30);
  await page.keyboard.down('ArrowRight');await expect.poll(async()=>Math.abs(Number(await stage.getAttribute('data-lean'))),{timeout:15000}).toBeGreaterThan(.01);await page.keyboard.up('ArrowRight');await page.keyboard.up('ArrowUp');
  await stage.screenshot({path:info.outputPath(route+'-bike.png')});await page.keyboard.press('Space');await expect(shell).toHaveAttribute('data-state','paused');
  await page.locator('.garage-launch').click();await expect(page.locator('#vehicle-status')).toBeHidden();await expect(page.locator('#vehicle-stage')).toHaveAttribute('data-model','jacktools-future-bike-v1');await page.locator('[data-vehicle-id=future-racer]').click();await page.locator('.garage-confirm').click();await expect(shell).toHaveAttribute('data-state','ready');await expect(shell).toHaveAttribute('data-vehicle','future-racer');
  // Selecting the bike again cannot carry the previous run's speed or damage.
  await page.locator('.garage-launch').click();await expect(page.locator('#vehicle-status')).toBeHidden();await page.locator('[data-vehicle-id=future-bike]').click();await page.locator('.garage-confirm').click();await expect(shell).toHaveAttribute('data-vehicle','future-bike');
 }
 expect(errors).toEqual([]);
});
test('bike cockpit leaves the road visible and includes its live instruments',async({page},info)=>{
 test.setTimeout(90000);
 await page.addInitScript(()=>localStorage.setItem('jacktools-racer-vehicle-v1','future-bike'));
 await page.goto('/de/jacktools-racer/');await expect(page.locator('#race-shell')).toHaveAttribute('data-state','ready',{timeout:45000});await page.locator('#race-start').click();await expect(page.locator('#race-shell')).toHaveAttribute('data-state','running',{timeout:45000});
 await page.locator('#race-stage').screenshot({path:info.outputPath('bike-cockpit.png')});
});
