import {test,expect} from './fixtures';
for(const [route,prefix] of [['jacktools-racer','race'],['jacktools-racer-circuit','circuit']] as const){
 test(`${prefix}: real guardrail contact updates damage and top speed, pause preserves it and restart repairs it`,async({page},info)=>{
  test.setTimeout(120000);const errors:string[]=[];page.on('pageerror',error=>errors.push(error.message));
  await page.goto('/de/'+route+'/');const shell=page.locator('#'+prefix+'-shell');
  await expect(shell).toHaveAttribute('data-state','ready',{timeout:45000});
  await expect(page.locator('#'+prefix+'-damage')).toHaveText('0.0 %');
  await expect(page.locator('#'+prefix+'-speed-limit')).toHaveText('350 km/h');
  await page.locator('#'+prefix+'-start').click();await expect(shell).toHaveAttribute('data-state','running',{timeout:30000});
  await page.keyboard.down('ArrowUp');await page.keyboard.down('ArrowRight');
  await expect.poll(async()=>Number(await shell.getAttribute('data-damage')),{timeout:35000}).toBeGreaterThan(.003);
  await page.keyboard.up('ArrowRight');await page.keyboard.up('ArrowUp');
  await expect(page.locator('#'+prefix+'-condition')).toHaveAttribute('data-damaged','true');
  const limit=Number((await page.locator('#'+prefix+'-speed-limit').textContent())!.split(' ')[0]);expect(limit).toBeLessThan(350);
  await page.keyboard.press('Space');await expect(shell).toHaveAttribute('data-state','paused');
  const damage=await shell.getAttribute('data-damage');await page.waitForTimeout(300);await expect(shell).toHaveAttribute('data-damage',damage!);
  // Pausing keeps the instrument state even though the menu dims the scene.
  await page.locator('#'+prefix+'-condition').screenshot({path:info.outputPath(prefix+'-condition.png')});
  await page.locator('#'+prefix+'-restart').click();await expect(shell).toHaveAttribute('data-state','countdown');
  await expect(page.locator('#'+prefix+'-damage')).toHaveText('0.0 %');
  await expect(page.locator('#'+prefix+'-speed-limit')).toHaveText('350 km/h');expect(errors).toEqual([]);
 });
}
