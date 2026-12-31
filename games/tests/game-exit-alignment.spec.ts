import {test,expect} from './fixtures';

const games=[
 {route:'jacktools-racer',shell:'#race-shell',actions:'.race-hud-actions',playing:'running'},
 {route:'jacktools-racer-circuit',shell:'#circuit-shell',actions:'.race-hud-actions',playing:'running'},
 {route:'jacktools-racer-speedway',shell:'#circuit-shell',actions:'.race-hud-actions',playing:'running'},
 {route:'jackinvaders',shell:'#classic-shell',actions:'.classic-hud-actions',playing:'playing'},
 {route:'jacktools-robby-quest',shell:'#robby-shell',actions:'.robby-hud-actions',playing:'playing'},
 {route:'jackdoku',shell:'#jackdoku-shell',actions:'.doku-hud-actions',playing:'playing'},
];

test.beforeEach(async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.route('**/*',r=>['127.0.0.1','localhost'].includes(new URL(r.request().url()).hostname)?r.continue():r.abort());
 // Measure the real responsive HUD and shared exit controller without creating
 // six unrelated game engines/WebGL scenes. Runtime exit behaviour has its own tests.
 await page.route(/\/src\/scripts\/(racer|circuit|classic-invaders|robby|jackdoku)\.ts(?:\?|$)/,r=>r.abort());
});

for(const game of games)test(`${game.route}: X follows the visible HUD row across breakpoints, wrapping and safe areas`,async({page},info)=>{
 test.setTimeout(120000);
 await page.goto(`/de/${game.route}/`);
 const shell=page.locator(game.shell),exit=shell.locator('[data-game-exit] > .game-exit-link'),actions=page.locator(game.actions);
 await expect(exit).toHaveCount(1);
 const aligned=async()=>{
  const x=(await exit.boundingBox())!;
  const buttons=await actions.locator(':scope > button:visible').all();
  expect(buttons.length).toBeGreaterThan(0);
  for(const button of buttons){
   const b=(await button.boundingBox())!;
   expect(Math.abs(b.y+b.height/2-x.y-x.height/2)).toBeLessThan(1);
   expect(b.x+b.width).toBeLessThanOrEqual(x.x+1);
  }
  if(game.actions==='.race-hud-actions'){
   // Racer actions form one right-aligned row directly beside the shared X.
   const last=(await buttons.at(-1)!.boundingBox())!;
   expect(Math.abs(x.x-last.x-last.width-8)).toBeLessThan(1);
   const instruments=(await shell.locator('.checkpoint-hud,.circuit-hud').boundingBox())!;
   expect(instruments.y).toBeGreaterThanOrEqual(last.y+last.height+8);
  }
 };
 for(const viewport of [{width:1440,height:1000},{width:1024,height:600},{width:601,height:800},{width:600,height:800},{width:390,height:844},{width:381,height:844},{width:380,height:844},{width:320,height:568},{width:844,height:390}]){
  await page.setViewportSize(viewport);
  for(const safe of [0,20]){
   await page.locator('body').evaluate((body,safe)=>{
    body.style.setProperty('--game-safe-top',safe+'px');body.style.setProperty('--game-safe-right','12px');
   },safe);
   await shell.evaluate((el,state)=>{
    (el as HTMLElement).dataset.state=state;
    el.querySelectorAll<HTMLElement>('#race-overlay,#circuit-overlay,#classic-overlay,#robby-overlay,#doku-overlay').forEach(overlay=>overlay.hidden=true);
   },game.playing);
   await expect(async()=>{await aligned();}).toPass({timeout:5000});
   const b=(await exit.boundingBox())!;expect(b.y).toBeGreaterThanOrEqual(safe);expect(b.x+b.width).toBeLessThanOrEqual(viewport.width-12);
  }
  if([1440,320,844].includes(viewport.width))await page.screenshot({path:info.outputPath(`exit-${viewport.width}.png`)});
 }
 // Larger text/score and a return to the menu can move or resize the action row
 // without a window resize. The X must track that change too.
 await page.setViewportSize({width:390,height:844});
 await page.locator('html').evaluate(el=>(el as HTMLElement).dataset.fontSize='3');
 if(game.route==='jackinvaders')await page.locator('#classic-score').evaluate(el=>el.textContent='9999999999');
 await expect(async()=>{await aligned();}).toPass({timeout:5000});
 await shell.evaluate(el=>(el as HTMLElement).dataset.state='paused');
 await expect(async()=>{await aligned();}).toPass({timeout:5000});
 if(game.actions==='.race-hud-actions'){
  for(const viewport of [{width:390,height:844},{width:844,height:390}]){
   await page.setViewportSize(viewport);
   await shell.evaluate(el=>el.requestFullscreen());
   await expect.poll(()=>page.evaluate(()=>document.fullscreenElement?.id)).toBe(game.shell.slice(1));
   await expect(async()=>{await aligned();}).toPass({timeout:5000});
   await page.evaluate(()=>document.exitFullscreen());
   await expect.poll(()=>page.evaluate(()=>document.fullscreenElement===null)).toBe(true);
  }
 }
});

test('HUD alignment does not shift the separate X inside the information dialog',async({page})=>{
 await page.goto('/de/jackinvaders/');
 await expect(page.locator('#classic-shell [data-game-exit]')).toHaveCount(1);
 const dialog=page.locator('#invaders-entry');
 await dialog.evaluate((el:HTMLDialogElement)=>el.showModal());
 const clone=dialog.locator('.game-exit-entry');await expect(clone).toBeVisible();
 const x=(await clone.boundingBox())!,box=(await dialog.boundingBox())!;
 expect(x.y-box.y).toBeGreaterThanOrEqual(10);expect(x.y-box.y).toBeLessThanOrEqual(12);
 expect(box.x+box.width-x.x-x.width).toBeGreaterThanOrEqual(10);
});
