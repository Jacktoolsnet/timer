import {test,expect,type Page} from '@playwright/test';
import {gameAudioSettingsCopy} from '../src/lib/game-audio-settings-copy';

const games=[
 {route:'jacktools-racer',prefix:'race',entry:'#race-entry-dialog',confirm:'#race-entry-confirm',start:'#race-start',play:'running',metric:'data-time-left',count:'#race-countdown',sound:'#race-sound',music:'#race-music'},
 {route:'jacktools-racer-circuit',prefix:'circuit',entry:'#race-entry-dialog',confirm:'#race-entry-confirm',start:'#circuit-start',play:'running',metric:'data-distance',count:'#circuit-countdown',sound:'#circuit-sound',music:'#circuit-music'},
 {route:'jacktools-racer-speedway',prefix:'circuit',entry:'#race-entry-dialog',confirm:'#race-entry-confirm',start:'#circuit-start',play:'running',metric:'data-distance',count:'#circuit-countdown',sound:'#circuit-sound',music:'#circuit-music'},
 {route:'jackinvaders',prefix:'classic',entry:'#invaders-entry',confirm:'#invaders-confirm',start:'#classic-start',play:'playing',metric:'data-time',count:'#classic-count',sound:'#classic-sound',music:'#classic-music'},
 {route:'jacktools-robby-quest',prefix:'robby',entry:'#robby-entry',confirm:'#robby-entry-confirm',start:'#robby-start',play:'playing',metric:'data-moves',count:'#robby-countdown b',sound:'#robby-sound',music:'#robby-music'},
];
test.beforeEach(async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.addInitScript(()=>Object.defineProperty(window,'devicePixelRatio',{get:()=>.1}));
 await page.route('**/*',r=>['127.0.0.1','localhost'].includes(new URL(r.request().url()).hostname)?r.continue():r.abort());
 await page.route('**/api/v1/games/**',r=>r.fulfill({status:503,json:{error:'unavailable'}}));
 // The circuit's real scene provides the initial reference frame. Subsequent
 // rendering is irrelevant to these UI/controller tests and extremely slow on
 // SwiftShader. Keep the actual engine, frame clock and three-second countdown;
 // only the scene adapter's drawing is frozen. circuit.spec.ts covers driving.
 await page.route('**/src/lib/circuit-scene.ts*',async route=>{
  const response=await route.fetch(),code=await response.text();
  const replacement=code.replace(/return\s*\{\s*draw,\s*dispose,\s*renderer,\s*get dirty\(\)\s*\{\s*return dirty;?\s*\}\s*\};?/,
   'let firstSettingsFrame=true; return {draw(...args){if(firstSettingsFrame){firstSettingsFrame=false;draw(...args);}},dispose,renderer,get dirty(){return false;}};');
  expect(replacement).not.toBe(code);await route.fulfill({response,body:replacement});
 });
});
async function sourceSelected(page:Page,selector:string){return page.locator(selector).evaluate(el=>el instanceof HTMLInputElement?el.checked:el.getAttribute('aria-pressed')==='true');}

for(const game of games)test(game.route+': shared audio settings pause safely and resume through 3, 2, 1',async({page},info)=>{
 test.setTimeout(180000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('/de/'+game.route+'/');const shell=page.locator('#'+game.prefix+'-shell'),entry=page.locator(game.entry);
 await expect(page.locator(game.start)).toBeEnabled({timeout:45000});
 // The gear cannot bypass the mandatory entry confirmation.
 await expect(entry).toBeVisible();await page.locator('[data-game-settings-open]').evaluate((b:HTMLButtonElement)=>b.click());await expect(page.locator('#game-audio-settings')).not.toBeVisible();
 for(const input of await entry.locator('input').all())await input.check();await page.locator(game.confirm).click();await expect(entry).not.toBeVisible();
 const trigger=page.locator('[data-game-settings-open]'),dialog=page.locator('#game-audio-settings');
 const sound=dialog.locator('[data-game-audio=sound]'),music=dialog.locator('[data-game-audio=music]');
 const state=await shell.getAttribute('data-state');
 await trigger.click();await expect(dialog).toBeVisible();await expect(dialog.getByRole('switch')).toHaveCount(2);await expect(trigger).toHaveAttribute('aria-expanded','true');
 // Keyboard focus stays inside the dialog; game shortcuts must not start a run.
 await page.keyboard.press('Shift+Tab');await expect(dialog.locator('.game-audio-done')).toBeFocused();await page.keyboard.press('Tab');await expect(dialog.locator('.game-audio-close')).toBeFocused();
 await page.keyboard.press('KeyP');await page.keyboard.press('KeyR');await page.keyboard.press('ArrowUp');await expect(shell).toHaveAttribute('data-state',state!);
 await sound.uncheck();await expect.poll(()=>sourceSelected(page,game.sound)).toBe(false);await expect(music).toBeChecked();
 await music.uncheck();await expect.poll(()=>sourceSelected(page,game.music)).toBe(false);
 await sound.check();await expect.poll(()=>sourceSelected(page,game.sound)).toBe(true);await expect(music).not.toBeChecked();
 await music.check();await expect.poll(()=>sourceSelected(page,game.music)).toBe(true);
 await page.screenshot({path:info.outputPath(game.prefix+'-audio-settings.png')});
 await dialog.locator('.game-audio-done').click();await expect(dialog).not.toBeVisible();await expect(shell).toHaveAttribute('data-state',state!);await expect(trigger).toBeFocused();
 // Opening from an already paused menu must stay paused too, not start a timer.
 await page.locator(game.start).click();await expect(shell).toHaveAttribute('data-state','countdown');
 await expect(shell).toHaveAttribute('data-state',game.play,{timeout:60000});
 await trigger.focus();await page.keyboard.press('Space');await expect(dialog).toBeVisible();await expect(shell).toHaveAttribute('data-state','paused');
 const frozen=await shell.getAttribute(game.metric);await page.waitForTimeout(300);await expect(shell).toHaveAttribute(game.metric,frozen!);
 await page.keyboard.press('KeyP');await page.keyboard.press('KeyR');await expect(dialog).toBeVisible();await expect(shell).toHaveAttribute('data-state','paused');
 const closedAt=Date.now();await page.keyboard.press('Escape');await expect(dialog).not.toBeVisible();await expect(shell).toHaveAttribute('data-state','countdown');await expect(page.locator(game.count)).toHaveText('3');
 await expect(shell).toHaveAttribute(game.metric,frozen!);await expect(page.locator(game.count)).toHaveText('2');await expect(shell).toHaveAttribute(game.metric,frozen!);await expect(page.locator(game.count)).toHaveText('1');await expect(shell).toHaveAttribute('data-state',game.play,{timeout:30000});expect(Date.now()-closedAt).toBeGreaterThanOrEqual(2800);
 await page.locator('#'+game.prefix+'-pause').click();await expect(shell).toHaveAttribute('data-state','paused');
 await trigger.click();await dialog.locator('.game-audio-close').click();await expect(shell).toHaveAttribute('data-state','paused');
 // Changing a pause-menu shortcut is reflected the next time settings opens.
 await page.locator(game.sound).click();await trigger.click();await expect(sound).not.toBeChecked();await expect(music).toBeChecked();await dialog.locator('.game-audio-done').click();
 // Losing focus while settings is open cancels automatic resumption.
 await page.locator(game.start).click();await expect(shell).toHaveAttribute('data-state',game.play,{timeout:30000});await trigger.click();await page.evaluate(()=>window.dispatchEvent(new Event('blur')));await dialog.locator('.game-audio-done').click();await expect(shell).toHaveAttribute('data-state','paused');
 // A newly required confirmation closes settings without starting a countdown.
 await trigger.click();await page.evaluate(()=>document.dispatchEvent(new Event('entry-confirmation-cleared')));await expect(entry).toBeVisible();await expect(dialog).not.toBeVisible();await expect(shell).toHaveAttribute('data-state','paused');
 expect(errors).toEqual([]);
});

test.describe('localized settings markup',()=>{
 test.use({javaScriptEnabled:false});
 test('all games localize the audio-only dialog',async({page})=>{
 for(const lang of ['en','es','fr'] as const)for(const game of games){
  await page.goto('/'+lang+'/'+game.route+'/');await expect(page.locator('[data-game-settings-open]')).toHaveAttribute('aria-label',gameAudioSettingsCopy[lang].title);await expect(page.locator('#game-audio-settings h2')).toHaveText(gameAudioSettingsCopy[lang].title);
 }
 });
});

test.describe('header layout without rendering',()=>{
 test.use({javaScriptEnabled:false});
 test('gear stays level with the exit instead of wrapping over menu content',async({page},info)=>{
  for(const viewport of [{width:320,height:568},{width:390,height:844},{width:844,height:390},{width:1024,height:600}]){
   await page.setViewportSize(viewport);
   for(const game of games){
    await page.goto('/de/'+game.route+'/');const gear=(await page.locator('[data-game-settings-open]').boundingBox())!,exit=(await page.locator('[data-game-exit]>.game-exit-link').boundingBox())!;
    expect(Math.abs(gear.y-exit.y)).toBeLessThanOrEqual(8);expect(gear.x).toBeGreaterThanOrEqual(0);expect(gear.x+gear.width).toBeLessThanOrEqual(exit.x);
    if(game.prefix==='classic'&&viewport.width===320)await page.screenshot({path:info.outputPath('invaders-header-320-aligned.png')});
   }
  }
 });
});

test('audio settings and headers fit narrow and short screens',async({page},info)=>{
 test.setTimeout(240000);
 for(const viewport of [{width:320,height:568},{width:390,height:844},{width:844,height:390},{width:1024,height:600}]){
  await page.setViewportSize(viewport);
  for(const game of games){
   await page.goto('/de/'+game.route+'/');await expect(page.locator(game.start)).toBeEnabled({timeout:45000});
   if(await page.locator(game.entry).isVisible()){for(const input of await page.locator(game.entry+' input').all())await input.check();await page.locator(game.confirm).click();}
   const gear=page.locator('[data-game-settings-open]');await gear.click();
   const dialog=page.locator('#game-audio-settings');await expect(dialog).toBeVisible();
   const box=(await dialog.boundingBox())!;expect(box.x).toBeGreaterThanOrEqual(0);expect(box.y).toBeGreaterThanOrEqual(0);expect(box.x+box.width).toBeLessThanOrEqual(viewport.width);expect(box.y+box.height).toBeLessThanOrEqual(viewport.height);
   expect(await dialog.evaluate(el=>el.scrollHeight<=el.clientHeight+1&&el.scrollWidth<=el.clientWidth+1)).toBe(true);
   await dialog.locator('.game-audio-close').click();const g=(await gear.boundingBox())!,exit=(await page.locator('[data-game-exit]>.game-exit-link').boundingBox())!;
   expect(g.width).toBeGreaterThanOrEqual(44);expect(g.height).toBeGreaterThanOrEqual(44);expect(g.x).toBeGreaterThanOrEqual(0);expect(g.x+g.width).toBeLessThanOrEqual(exit.x);
   expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&document.documentElement.scrollHeight<=innerHeight+1)).toBe(true);
   if(viewport.width===320)await page.screenshot({path:info.outputPath(game.prefix+'-header-320.png')});
  }
 }
});
