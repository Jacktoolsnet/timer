import {test,expect} from './fixtures';
for(const mode of ['endless','circuit'])test(`${mode}: player selects reverse and returns to forward using the existing pedals`,async({page})=>{
 test.setTimeout(150000);const prefix=mode==='endless'?'race':'circuit';const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('/de/jacktools-racer'+(mode==='circuit'?'-circuit':'')+'/');
 const shell=page.locator('#'+prefix+'-shell'),speed=page.locator('#'+prefix+'-speed');
 await expect(shell).toHaveAttribute('data-state','ready',{timeout:45000});await page.locator('#'+prefix+'-start').click();
 await expect(shell).toHaveAttribute('data-state','running',{timeout:30000});
 await page.keyboard.down('ArrowUp');await expect.poll(async()=>Number(await speed.textContent()),{timeout:25000}).toBeGreaterThan(35);await page.keyboard.up('ArrowUp');
 await page.keyboard.down('ArrowDown');await expect(speed).toHaveText(/^R /,{timeout:25000});
 await expect.poll(async()=>Number((await speed.textContent())!.replace('R ','')),{timeout:20000}).toBeGreaterThan(5);
 const before=Number(await shell.getAttribute('data-distance'));
 await expect.poll(async()=>Number(await shell.getAttribute('data-distance')),{timeout:15000}).toBeLessThan(before-.05);
 await page.keyboard.up('ArrowDown');await page.keyboard.down('ArrowUp');
 await expect(speed).not.toHaveText(/^R /,{timeout:20000});await expect.poll(async()=>Number(await speed.textContent()),{timeout:20000}).toBeGreaterThan(5);await page.keyboard.up('ArrowUp');
 await page.keyboard.press('Space');await expect(shell).toHaveAttribute('data-state','paused');expect(errors).toEqual([]);
});
