import {setRobbyAudio} from './robby-settings';
import {test,expect} from './fixtures';
import {robbyCellBox} from '../src/lib/robby-tap';
import {robbyBoardFrame} from '../src/lib/robby-board-view';

test.beforeEach(async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.addInitScript(()=>Object.defineProperty(window,'devicePixelRatio',{get:()=>.35}));
 await page.route('**/*',r=>['127.0.0.1','localhost'].includes(new URL(r.request().url()).hostname)?r.continue():r.abort());
 await page.route('**/api/v1/games/**',r=>r.fulfill({status:503,json:{error:'unavailable'}}));
});

test.describe('responsive workshop geometry',()=>{
 test.beforeEach(async({page})=>{
  // Test actual responsive CSS without repeatedly starting a WebGL game.
  await page.route(/\/src\/scripts\/robby\.ts(?:\?|$)/,r=>r.abort());
 });
 for(const lang of ['de','en','es','fr'])test(`${lang}: compact landscape HUD, unobstructed board and optional portrait hint`,async({page},info)=>{
  await page.goto(`/${lang}/jacktools-robby-quest/`);
  const shell=page.locator('#robby-shell'),hint=page.locator('.robby-orientation-hint');
  for(const size of [{width:320,height:568},{width:390,height:844},{width:568,height:320},{width:667,height:375},{width:844,height:390},{width:1024,height:600},{width:1440,height:1000}]){
   await page.setViewportSize(size);
   await shell.evaluate(el=>{
    (el as HTMLElement).dataset.state='playing';
    (el.querySelector('#robby-overlay') as HTMLElement).hidden=true;
   });
   const portrait=size.width<=600&&size.height>size.width;
   if(portrait){await expect(hint).toBeVisible();await expect(hint).toHaveAttribute('role','note');await expect(hint).not.toBeEmpty();}
   else await expect(hint).toBeHidden();
   const hud=(await page.locator('.robby-hud').boundingBox())!,view=(await page.locator('#robby-view').boundingBox())!;
   expect(view.y).toBeCloseTo(hud.y+hud.height,0);
   expect(view.y+view.height).toBeCloseTo(size.height,0);
   if(size.height<=600&&size.width>size.height)expect(hud.height).toBeLessThanOrEqual(64);
   const buttons=await page.locator('.robby-hud-actions button').all();
   const exit=page.locator('[data-game-exit] > .game-exit-link');
   await expect(async()=>{
    const x=(await exit.boundingBox())!;
    for(const button of buttons){
     const b=(await button.boundingBox())!;
     expect(b.width).toBeGreaterThanOrEqual(44);expect(b.height).toBeGreaterThanOrEqual(44);
     expect(b.x).toBeGreaterThanOrEqual(0);expect(b.x+b.width).toBeLessThanOrEqual(x.x);
     expect(Math.abs(b.y-x.y)).toBeLessThan(1);
    }
   }).toPass();
   for(const panel of await page.locator('.robby-cores,.robby-tallies').all()){
    const b=(await panel.boundingBox())!;
    expect(b.x).toBeGreaterThanOrEqual(0);expect(b.x+b.width).toBeLessThanOrEqual(size.width);
    expect(await panel.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
   }
   expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&document.documentElement.scrollHeight<=innerHeight+1)).toBe(true);
   if(lang==='de'&&size.width===390)await page.locator('.robby-hud').screenshot({path:info.outputPath('portrait-hud.png')});
  }
  await page.setViewportSize({width:390,height:844});
  for(const state of ['ready','paused','lost','won','restart']){
   await shell.evaluate((el,state)=>(el as HTMLElement).dataset.state=state,state);
   await expect(hint).toBeHidden();
  }
  await shell.evaluate(el=>(el as HTMLElement).dataset.state='countdown');await expect(hint).toBeVisible();
  for(const size of [{width:320,height:568},{width:844,height:390}]){
   await page.setViewportSize(size);
   await page.locator('body').evaluate(el=>{
    el.style.setProperty('--game-safe-right','24px');el.style.setProperty('--game-safe-bottom','20px');
   });
   const view=(await page.locator('#robby-view').boundingBox())!;
   expect(view.x+view.width).toBeLessThanOrEqual(size.width-24);
   expect(view.y+view.height).toBeCloseTo(size.height-20,0);
  }
 });
});

test('real tapping survives portrait/landscape rotation and optional fullscreen without resetting the run',async({page},info)=>{
 test.setTimeout(300000);
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.setViewportSize({width:390,height:844});await page.goto('/en/jacktools-robby-quest/');
 const shell=page.locator('#robby-shell');await expect(shell).toHaveAttribute('data-state','ready',{timeout:60000});
 await setRobbyAudio(page,{music:false});await setRobbyAudio(page,{sound:false});await page.locator('#robby-start').click();
 await expect(shell).toHaveAttribute('data-state','playing',{timeout:45000});
 await expect(page.locator('.robby-orientation-hint')).toBeVisible();
 const tap=async(x:number,y:number)=>{
  const r=(await page.locator('#robby-canvas').boundingBox())!,box=robbyCellBox(r.width,r.height,{width:16,height:11},{x,y});
  const px=r.x+box.left+box.width/2,py=r.y+box.top+box.height/2;
  if(info.project.name==='mobile')await page.touchscreen.tap(px,py);else await page.mouse.click(px,py);
  // Software WebGL can need several seconds per simulation tick on CI hosts.
  await expect(shell).toHaveAttribute('data-x',String(x),{timeout:45000});await expect(shell).toHaveAttribute('data-y',String(y));
 };
 await tap(3,8);await expect(page.locator('#robby-hearts')).toHaveText('1 / 8');
 await page.setViewportSize({width:844,height:390});await expect(page.locator('.robby-orientation-hint')).toBeHidden();
 await tap(5,8);await expect(page.locator('#robby-hearts')).toHaveText('2 / 8');
 const r=(await page.locator('#robby-view').boundingBox())!,f=robbyBoardFrame(r.width,r.height,{width:16,height:11});
 const cellSize=r.width/(f.right-f.left);
 expect(cellSize).toBeGreaterThan(35); // Previously 27.56 CSS px at 844×390.
 if(await page.evaluate(()=>document.fullscreenEnabled)){
  await page.locator('.robby-hud .robby-fullscreen').click();
  await expect.poll(()=>page.evaluate(()=>document.fullscreenElement?.id)).toBe('robby-shell');
  await tap(6,8);await page.evaluate(()=>document.exitFullscreen());
  // The fullscreenchange handler clears old gestures; let it finish before a new tap.
  await expect(page.locator('.robby-hud .robby-fullscreen')).toHaveAttribute('aria-pressed','false');
 }
 await page.setViewportSize({width:390,height:844});await expect(page.locator('.robby-orientation-hint')).toBeVisible();
 await expect(shell).toHaveAttribute('data-hearts','2');await expect(shell).toHaveAttribute('data-level','1');
 await tap(5,8);
 await page.locator('#robby-pause').click();await expect(shell).toHaveAttribute('data-state','paused');await expect(page.locator('.robby-orientation-hint')).toBeHidden();
 // Freeze only the presentation for an inexpensive real-board screenshot.
 await page.locator('#robby-overlay').evaluate(el=>(el as HTMLElement).hidden=true);
 await page.locator('#robby-view').screenshot({path:info.outputPath('portrait-board.png'),timeout:60000});
 await page.setViewportSize({width:844,height:390});
 await page.locator('#robby-view').screenshot({path:info.outputPath('landscape-board.png'),timeout:60000});
 expect(errors).toEqual([]);
});
