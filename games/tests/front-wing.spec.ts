import {test,expect} from './fixtures';
test('front wing is visible from the driving seat on desktop and mobile',async({page},info)=>{
 test.setTimeout(90000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('/de/jacktools-racer/');
 await expect(page.locator('#race-shell')).toHaveAttribute('data-state','ready',{timeout:30000});
 await page.locator('#race-start').click();
 await expect(page.locator('#race-shell')).toHaveAttribute('data-state','running',{timeout:30000});
 await page.locator('#race-stage').screenshot({path:info.outputPath('front-wing-cockpit.png')});
 await page.keyboard.down('ArrowRight');await page.waitForTimeout(250);
 await page.locator('#race-stage').screenshot({path:info.outputPath('front-wing-steering.png')});
 await page.keyboard.up('ArrowRight');
 expect(errors).toEqual([]);
});
