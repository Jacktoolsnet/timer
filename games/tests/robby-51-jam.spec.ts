import {test,expect} from '@playwright/test';
import {newRobby,robbyLevelRows,stepRobby,ROBBY_DELTAS,type Direction} from '../src/lib/robby-engine';
import {robbyCellBox} from '../src/lib/robby-tap';
import {robby51JamInputs} from './robby-51-jam-fixture';

// Exercise the actual production level and detector, with real keyboard/touch
// input. No source interception or test-only runtime state injection.
test('51: sealing the moss-access room opens the restart/menu choice on desktop and touch',async({page},info)=>{
 test.setTimeout(420000);
 if(info.project.name==='desktop')await page.setViewportSize({width:1024,height:700});
 await page.emulateMedia({reducedMotion:'reduce'});
 // Only lower the WebGL backing resolution for this long input replay under
 // SwiftShader. CSS viewport, hit areas, game state and controls stay unchanged.
 await page.addInitScript(()=>Object.defineProperty(window,'devicePixelRatio',{get:()=>0.5}));
 await page.route('**/*',r=>['127.0.0.1','localhost'].includes(new URL(r.request().url()).hostname)?r.continue():r.abort());
 await page.route('**/api/v1/games/robby/**',r=>r.fulfill({status:503,contentType:'application/json',body:'{"error":"offline"}'}));
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('/de/jacktools-robby-quest/');const shell=page.locator('#robby-shell');
 await expect(shell).toHaveAttribute('data-state','ready',{timeout:45000});
 for(const input of await page.locator('#robby-entry input').all())await input.check();await page.locator('#robby-entry-confirm').click();
 await page.locator('#robby-sound').uncheck();await page.locator('#robby-music').uncheck();
 await page.locator('#robby-level-open').click();await page.locator('[data-robby-level="50"]').click();
 await expect(shell).toHaveAttribute('data-state','playing',{timeout:60000});
 const g=newRobby(robbyLevelRows(50)),inputs=robby51JamInputs(),keys:Record<Direction,string>={left:'ArrowLeft',right:'ArrowRight',up:'ArrowUp',down:'ArrowDown'};
 for(let i=0;i<inputs.length;i++){
  const d=inputs[i];
  if(!d){
   let ticks=0;while(i<inputs.length&&!inputs[i]){stepRobby(g);ticks++;i++;}i--;
   const start=Number(await shell.getAttribute('data-tick'));
   // The unit fixture deliberately waits much longer. In a software-rendered
   // browser, wait only for the actual drop (two cells), or fragile break +
   // transport + landing. There are no belts/mowers/timers affected by this.
   const settle=ticks>15?18:3;
   await expect.poll(async()=>Number(await shell.getAttribute('data-tick')),{timeout:90000}).toBeGreaterThanOrEqual(start+settle);continue;
  }
  await expect(shell).toHaveAttribute('data-state','playing');
  if(info.project.name==='mobile'){
   const [dx,dy]=ROBBY_DELTAS[d],canvas=page.locator('#robby-canvas');await canvas.scrollIntoViewIfNeeded();
   const r=(await canvas.boundingBox())!,b=robbyCellBox(r.width,r.height,{width:16,height:11},{x:g.player.x+dx,y:g.player.y+dy});
   await page.touchscreen.tap(r.x+b.left+b.width/2,r.y+b.top+b.height/2);
  }else await page.keyboard.press(keys[d]);
  stepRobby(g,d);await expect(shell).toHaveAttribute('data-x',String(g.player.x));await expect(shell).toHaveAttribute('data-y',String(g.player.y));
 }
 await expect(shell).toHaveAttribute('data-state','blocked',{timeout:45000});
 await expect(shell).toHaveAttribute('data-phase','playing');await expect(shell).toHaveAttribute('data-crates','5');await expect(shell).toHaveAttribute('data-bombs','1');
 await expect(page.locator('#robby-quick')).toBeVisible();await expect(page.locator('#robby-quick button')).toHaveCount(2);
 await expect(page.locator('.robby-menu')).toBeHidden();await page.locator('#robby-stage').screenshot({path:info.outputPath('51-detected-moss-access-jam.png')});
 await page.locator('#robby-quick-restart').click();await expect(shell).toHaveAttribute('data-state','countdown');
 await expect(shell).toHaveAttribute('data-level','51');await expect(shell).toHaveAttribute('data-moves','0');expect(errors).toEqual([]);
});
