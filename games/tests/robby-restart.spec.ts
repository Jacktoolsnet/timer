import {test,expect} from '@playwright/test';
import {robbyCellBox} from '../src/lib/robby-tap';

test('pause-menu restart immediately resets the selected level and starts its countdown',async({page},info)=>{
 test.setTimeout(150000);
 if(info.project.name==='desktop')await page.setViewportSize({width:1024,height:700});
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.route('**/*',r=>['127.0.0.1','localhost'].includes(new URL(r.request().url()).hostname)?r.continue():r.abort());
 // A small real board keeps the interaction regression independent of campaign
 // revisions and software-GPU speed. Production menu/controller code is unchanged.
 await page.route('**/src/lib/robby-engine.ts*',async request=>{
  const response=await request.fetch(),source=await response.text();
  await request.fulfill({response,body:source.replace(/export function robbyLevelRows\(/,'function originalLevelRows(')+'\nexport function robbyLevelRows(){return ["########","#RmhmmE#","#mmmmmm#","#mmmmmm#","#mmmmmm#","########"];}\n'});
 });
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('/de/jacktools-robby-quest/');const shell=page.locator('#robby-shell');
 await expect(shell).toHaveAttribute('data-state','ready',{timeout:45000});
 for(const input of await page.locator('#robby-entry input').all())await input.check();
 await page.locator('#robby-entry-confirm').click();
 await page.locator('#robby-sound').uncheck();await page.locator('#robby-music').uncheck();
 await page.locator('#robby-level-open').click();await page.locator('[data-robby-level="6"]').click();
 await expect(shell).toHaveAttribute('data-state','playing',{timeout:45000});
 const canvas=page.locator('#robby-canvas');await canvas.scrollIntoViewIfNeeded();
 const rect=(await canvas.boundingBox())!,box=robbyCellBox(rect.width,rect.height,{width:8,height:6},{x:3,y:1});
 if(info.project.name==='mobile')await page.touchscreen.tap(rect.x+box.left+box.width/2,rect.y+box.top+box.height/2);
 else await canvas.click({position:{x:box.left+box.width/2,y:box.top+box.height/2}});
 await expect(shell).toHaveAttribute('data-moves','2');await expect(shell).toHaveAttribute('data-hearts','1');await expect(shell).toHaveAttribute('data-points','100');
 await page.keyboard.press('Space');await expect(shell).toHaveAttribute('data-state','paused');
 if(info.project.name==='mobile')await page.locator('#robby-restart').tap();else await page.locator('#robby-restart').click();
 // No second confirmation or main Start click: the same workshop resets now.
 await expect(shell).toHaveAttribute('data-state','countdown');await expect(page.locator('#robby-overlay')).toBeHidden();
 await expect(shell).toHaveAttribute('data-level','7');await expect(shell).toHaveAttribute('data-moves','0');await expect(shell).toHaveAttribute('data-hearts','0');
 await expect(shell).toHaveAttribute('data-points','0');await expect(shell).toHaveAttribute('data-x','1');await expect(shell).toHaveAttribute('data-y','1');
 await expect(page.locator('#robby-sound')).not.toBeChecked();await expect(page.locator('#robby-music')).not.toBeChecked();
 await expect(shell).toHaveAttribute('data-state','playing',{timeout:45000});
 // An accidental R while playing still offers the existing cancelable prompt.
 await page.keyboard.press('KeyR');await expect(shell).toHaveAttribute('data-state','restart');
 await expect(page.locator('#robby-cancel')).toBeVisible();await page.locator('#robby-cancel').click();await expect(shell).toHaveAttribute('data-state','paused');
 expect(errors).toEqual([]);
});
