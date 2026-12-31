import {test,expect} from './fixtures';
import {robbyCopy} from '../src/lib/robby-copy';
import {robbyBoardCopy} from '../src/lib/robby-board-copy';

test.beforeEach(async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.addInitScript(()=>Object.defineProperty(window,'devicePixelRatio',{get:()=>.1}));
 await page.route('**/*',r=>['127.0.0.1','localhost'].includes(new URL(r.request().url()).hostname)?r.continue():r.abort());
 await page.route('**/api/v1/games/**',r=>r.fulfill({status:503,json:{error:'unavailable'}}));
 // Keep actual engine, countdown and controllers, independent of campaign hazards.
 await page.route('**/src/lib/robby-engine.ts*',async r=>{
  const response=await r.fetch(),source=await response.text();
  await r.fulfill({response,body:source.replace(/export function robbyLevelRows\(/,'function originalLevelRows(')+'\nexport function robbyLevelRows(){return ["########","#RmmmhE#","#mmmmmm#","########"];}\n'});
 });
});
for(const lang of ['de','en','es','fr'] as const)test(`${lang}: large adventure tiles and exclusive audio/publication settings preserve the paused level`,async({page},info)=>{
 test.setTimeout(150000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 if(info.project.name==='desktop')await page.setViewportSize({width:1024,height:600});
 await page.goto('/'+lang+'/jacktools-robby-quest/');
 const shell=page.locator('#robby-shell'),menu=page.locator('.robby-menu'),settings=page.locator('#game-audio-settings');
 await expect(shell).toHaveAttribute('data-state','ready',{timeout:45000});
 await expect(menu.locator('input[role=switch],[data-robby-publication],.robby-options-group')).toHaveCount(0);
 await expect(page.locator('[data-robby-publication]')).toHaveCount(1);
 await expect(settings.locator('#robby-sound,#robby-music')).toHaveCount(2);
 const start=menu.locator('#robby-start'),restart=menu.locator('#robby-restart');
 await expect(start).toHaveText(robbyCopy[lang].start);await expect(restart).toHaveText(robbyCopy[lang].restart);
 async function tiles(){
  const a=(await start.boundingBox())!,b=(await restart.boundingBox())!;
  expect(Math.abs(a.y-b.y)).toBeLessThanOrEqual(1);expect(b.x).toBeGreaterThan(a.x+a.width);expect(a.height).toBeGreaterThanOrEqual(116);expect(b.height).toBeGreaterThanOrEqual(116);
  for(const button of [start,restart]){
   const icon=(await button.locator('svg').boundingBox())!,label=(await button.locator('span').boundingBox())!;
   expect(icon.y+icon.height).toBeLessThanOrEqual(label.y);expect(Math.abs(icon.x+icon.width/2-label.x-label.width/2)).toBeLessThanOrEqual(2);
  }
  expect(await menu.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
 }
 await tiles();
 if(info.project.name==='desktop'){
  expect(await shell.evaluate(el=>el.scrollHeight<=el.clientHeight+1)).toBe(true);
  await page.locator('.robby-hud .robby-fullscreen').click();
  await expect.poll(()=>page.evaluate(()=>document.fullscreenElement?.id)).toBe('robby-shell');await tiles();
  expect(await shell.evaluate(el=>el.scrollHeight<=el.clientHeight+1)).toBe(true);
  await page.locator('.robby-hud .robby-fullscreen').click();
 }else{
  await page.setViewportSize({width:320,height:568});await tiles();await page.setViewportSize({width:390,height:844});
 }
 if(lang==='de')await page.screenshot({path:info.outputPath('robby-compact-menu.png'),animations:'disabled'});
 await page.locator('[data-game-settings-open]').click();await expect(settings).toBeVisible();
 await expect(settings.getByRole('heading',{name:robbyBoardCopy(lang).preference,exact:true})).toBeVisible();
 await expect(settings.locator('[data-robby-publication]')).toHaveAttribute('data-value','ask');
 await settings.locator('#robby-sound').uncheck();await settings.locator('#robby-music').uncheck();
 await settings.locator('[data-publication-value=never]').click();await expect(settings.locator('[data-publication-value=never]')).toHaveAttribute('aria-pressed','true');
 for(const viewport of [{width:320,height:568},{width:844,height:390},{width:1024,height:600}]){
  await page.setViewportSize(viewport);
  const bounds=(await settings.boundingBox())!;expect(bounds.x).toBeGreaterThanOrEqual(0);expect(bounds.y).toBeGreaterThanOrEqual(0);expect(bounds.x+bounds.width).toBeLessThanOrEqual(viewport.width+1);expect(bounds.y+bounds.height).toBeLessThanOrEqual(viewport.height+1);
  expect(await settings.evaluate(el=>({horizontal:el.scrollWidth<=el.clientWidth+1,vertical:el.scrollHeight<=el.clientHeight+1})),JSON.stringify(viewport)).toEqual({horizontal:true,vertical:true});
 }
 await page.setViewportSize(info.project.name==='desktop'?{width:1024,height:600}:{width:390,height:844});
 if(lang==='de')await page.screenshot({path:info.outputPath('robby-settings.png'),animations:'disabled'});
 await settings.locator('.game-audio-done').click();await expect(shell).toHaveAttribute('data-state','ready');
 await start.click();await expect(shell).toHaveAttribute('data-state','playing',{timeout:45000});
 await page.locator('#robby-stage').focus();await page.keyboard.press('ArrowRight');await expect(shell).toHaveAttribute('data-x','2');
 await page.locator('#robby-pause').click();await expect(shell).toHaveAttribute('data-state','paused');
 const frozen=await shell.getAttribute('data-tick');
 await page.locator('[data-game-settings-open]').click();await expect(settings.locator('#robby-sound')).not.toBeChecked();await expect(settings.locator('#robby-music')).not.toBeChecked();
 await expect(settings.locator('[data-robby-publication]')).toHaveAttribute('data-value','never');
 await page.keyboard.press('KeyR');await page.keyboard.press('Space');await expect(shell).toHaveAttribute('data-tick',frozen!);
 await settings.locator('[data-publication-value=always]').click();await settings.locator('.game-audio-close').click();
 await expect(shell).toHaveAttribute('data-state','paused');await expect(shell).toHaveAttribute('data-x','2');
 await restart.click();await expect(shell).toHaveAttribute('data-state','countdown');await expect(shell).toHaveAttribute('data-x','1');await expect(shell).toHaveAttribute('data-moves','0');
 await expect(shell).toHaveAttribute('data-state','playing',{timeout:45000});
 // Closing a gear opened while playing resumes only through the usual countdown.
 await page.locator('[data-game-settings-open]').click();await expect(shell).toHaveAttribute('data-state','paused');
 await expect(settings.locator('[data-robby-publication]')).toHaveAttribute('data-value','always');
 await settings.locator('[data-publication-value=ask]').click();await page.keyboard.press('Escape');
 await expect(shell).toHaveAttribute('data-state','countdown');await expect(page.locator('#robby-countdown b')).toHaveText('3');
 expect(errors).toEqual([]);
});

test.describe('static settings geometry',()=>{
 test.use({javaScriptEnabled:false});
 test('final settings layout stays readable without scrolling on phone, landscape and laptop',async({page},info)=>{
  for(const lang of ['de','en','es','fr']){
   await page.goto('/'+lang+'/jacktools-robby-quest/');const settings=page.locator('#game-audio-settings');
   await settings.evaluate(el=>(el as HTMLDialogElement).showModal());
   for(const viewport of [{width:320,height:568},{width:390,height:844},{width:844,height:390},{width:1024,height:600}]){
    await page.setViewportSize(viewport);
    expect(await settings.evaluate(el=>({horizontal:el.scrollWidth<=el.clientWidth+1,vertical:el.scrollHeight<=el.clientHeight+1})),lang+' '+JSON.stringify(viewport)).toEqual({horizontal:true,vertical:true});
    const buttons=settings.locator('[data-publication-value]');
    for(const button of await buttons.all())expect((await button.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    if(viewport.width===320){
     const first=(await buttons.nth(0).boundingBox())!,second=(await buttons.nth(1).boundingBox())!;
     expect(second.y).toBeGreaterThanOrEqual(first.y+first.height);
     if(lang==='de')await page.screenshot({path:info.outputPath('robby-settings-readable-phone.png'),animations:'disabled'});
    }
   }
  }
 });
});
