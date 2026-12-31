import {test,expect} from './fixtures';

const games=[
 {route:'jacktools-racer',prefix:'race',playing:'running'},
 {route:'jacktools-racer-circuit',prefix:'circuit',playing:'running'},
 {route:'jacktools-racer-speedway',prefix:'circuit',playing:'running'},
 {route:'jackinvaders',prefix:'classic',playing:'playing'},
];
test.beforeEach(async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.addInitScript(()=>Object.defineProperty(window,'devicePixelRatio',{get:()=>.1}));
 await page.route('**/*',r=>['127.0.0.1','localhost'].includes(new URL(r.request().url()).hostname)?r.continue():r.abort());
 await page.route('**/api/v1/games/**',r=>r.fulfill({status:503,json:{error:'unavailable'}}));
 await page.route('**/src/lib/circuit-scene.ts*',async route=>{
  const response=await route.fetch(),code=await response.text();
  const body=code.replace(/return\s*\{\s*draw,\s*dispose,\s*renderer,\s*get dirty\(\)\s*\{\s*return dirty;?\s*\}\s*\};?/,'let firstMenuFrame=true; return {draw(...args){if(firstMenuFrame){firstMenuFrame=false;draw(...args);}},dispose,renderer,get dirty(){return false;}};');
  expect(body).not.toBe(code);await route.fulfill({response,body});
 });
});
for(const game of games)test(`${game.route}: preferences belong only to settings; large play tiles, key capture and countdown still work`,async({page},info)=>{
 test.setTimeout(180000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 if(info.project.name==='desktop')await page.setViewportSize({width:1024,height:700});
 await page.goto('/de/'+game.route+'/');const id=game.prefix,shell=page.locator('#'+id+'-shell'),menu=page.locator('#'+id+'-overlay'),dialog=page.locator('#game-audio-settings');
 await expect(shell).toHaveAttribute('data-state','ready',{timeout:60000});
 await expect(menu.locator('[role=switch],.race-menu-toggle,.race-control-choice,[data-bind-action],[data-circuit-bind]')).toHaveCount(0);
 const start=page.locator('#'+id+'-start'),restart=page.locator('#'+id+'-restart');await expect(restart).toBeVisible();
 const a=(await start.boundingBox())!,b=(await restart.boundingBox())!;
 expect(Math.abs(a.y-b.y)).toBeLessThanOrEqual(1);expect(b.x).toBeGreaterThan(a.x+a.width);expect(a.height).toBeGreaterThanOrEqual(116);
 for(const button of [start,restart]){const icon=(await button.locator('svg').boundingBox())!,label=(await button.locator('span').boundingBox())!;expect(icon.y+icon.height).toBeLessThanOrEqual(label.y);expect(Math.abs(icon.x+icon.width/2-label.x-label.width/2)).toBeLessThanOrEqual(2);}
 if(info.project.name==='desktop')await page.screenshot({path:info.outputPath(id+'-play-tiles.png'),animations:'disabled'});
 await page.locator('[data-game-settings-open]').click();await expect(dialog).toBeVisible();
 const sound=dialog.locator('#'+id+'-sound'),music=dialog.locator('#'+id+'-music');await expect(sound).toBeChecked();await expect(music).toBeChecked();
 await sound.uncheck();await expect(sound).toBeEnabled();await music.uncheck();await expect(music).toBeEnabled();
 if(id!=='classic'){
  await dialog.locator('#'+id+'-line').click();await expect(dialog.locator('#'+id+'-line')).toHaveAttribute('aria-pressed','false');
  await dialog.locator('#'+id+'-line').click();await dialog.locator(id==='race'?'#race-hold-speed':'#circuit-hold').click();
  await dialog.locator('[data-driving-mode-choice=touchpad]').click();await expect(shell).toHaveAttribute('data-driving-mode','touchpad');
  await dialog.locator('[data-driving-mode-choice=keys]').click();await expect(shell).toHaveAttribute('data-driving-mode','keys');
  if(id==='race'){
   await dialog.locator('#race-map-orientation').click();await expect(dialog.locator('#race-map-orientation')).toHaveAttribute('aria-pressed','false');
   await dialog.locator('#race-records').click();await expect(page.locator('#race-personal-bests')).not.toHaveAttribute('hidden','');
   expect(await page.evaluate(()=>localStorage.getItem('jacktools.neon-racer.records.v1'))).not.toBeNull();
   await dialog.locator('#race-clear-records').click();await dialog.locator('#race-records').click();
  }
  await dialog.locator('#'+id+'-keyboard summary').click();
  const gas=dialog.locator(id==='race'?'[data-bind-action=gas]':'[data-circuit-bind=gas]');
  await gas.click();await page.keyboard.press('Escape');await expect(dialog).toBeVisible();await expect(gas).toHaveAttribute('aria-pressed','false');
  await gas.click();await page.keyboard.press('KeyW');await expect(gas.locator('kbd')).toHaveText('W');
  const pause=dialog.locator(id==='race'?'[data-bind-action=pause]':'[data-circuit-bind=pause]');
  await pause.click();await page.keyboard.press('KeyP');await expect(pause.locator('kbd')).toHaveText('P');
 }else await dialog.locator('#classic-auto').check();
 await dialog.locator('.game-audio-done').focus();await page.keyboard.press('Tab');await expect(dialog.locator('.game-audio-close')).toBeFocused();
 if(info.project.name==='desktop')await page.screenshot({path:info.outputPath(id+'-settings.png'),animations:'disabled'});
 await dialog.locator('.game-audio-done').click();await expect(shell).toHaveAttribute('data-state','ready');
 await start.click();await expect(shell).toHaveAttribute('data-state',game.playing,{timeout:60000});
 if(id!=='classic'){
  await page.keyboard.down('KeyW');await expect.poll(async()=>Number((await page.locator('#'+id+'-speed').innerText()).replace(/[^0-9.]/g,''))).toBeGreaterThan(0);await page.keyboard.up('KeyW');
  await page.keyboard.press('KeyP');await expect(shell).toHaveAttribute('data-state','paused');
 }else{await expect.poll(async()=>Number(await shell.getAttribute('data-shots'))).toBeGreaterThan(0);await page.locator('#classic-pause').click();}
 await page.locator('[data-game-settings-open]').click();await expect(sound).not.toBeChecked();await expect(music).not.toBeChecked();
 if(id!=='classic'){
  await dialog.locator(id==='race'?'#race-default-keys':'#circuit-reset-keys').click();
  await expect(dialog.locator(id==='race'?'[data-bind-action=pause] kbd':'[data-circuit-bind=pause] kbd')).toHaveText('Leertaste');
 }else await dialog.locator('#classic-auto').uncheck();
 await dialog.locator('.game-audio-close').click();await expect(shell).toHaveAttribute('data-state','paused');
 await start.click();await expect(shell).toHaveAttribute('data-state',game.playing,{timeout:45000});
 await page.locator('[data-game-settings-open]').click();await expect(shell).toHaveAttribute('data-state','paused');
 await page.keyboard.press('Escape');await expect(shell).toHaveAttribute('data-state','countdown');
 await expect(shell).toHaveAttribute('data-state',game.playing,{timeout:45000});
 await page.locator('#'+id+'-pause').click();await restart.click();await expect(shell).toHaveAttribute('data-state','countdown');
 expect(errors).toEqual([]);
});

test.describe('localized static layouts',()=>{
 test.use({javaScriptEnabled:false});
 for(const lang of ['de','en','es','fr'])test(lang+': all racer modes and Invaders have paired actions and responsive settings',async({page},info)=>{
  test.setTimeout(120000);
  for(const game of games){
   await page.goto('/'+lang+'/'+game.route+'/');const menu=page.locator('#'+game.prefix+'-overlay'),dialog=page.locator('#game-audio-settings');
   await expect(menu.locator('.race-menu-toggle,[role=switch],.race-control-choice,.race-key-grid')).toHaveCount(0);
   // Native dialog inspection does not depend on WebGL initialization.
   await dialog.evaluate(el=>(el as HTMLDialogElement).showModal());
   await expect(dialog.locator('#'+game.prefix+'-sound')).toHaveCount(1);
   for(const size of [{width:320,height:568},{width:844,height:390},{width:1024,height:600}]){
    await page.setViewportSize(size);const box=(await dialog.boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);expect(box.y).toBeGreaterThanOrEqual(0);expect(box.x+box.width).toBeLessThanOrEqual(size.width+1);expect(box.y+box.height).toBeLessThanOrEqual(size.height+1);
    expect(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
    for(const button of await dialog.locator('[data-game-settings-close]').all())await expect(button).toBeInViewport();
    if(lang==='de'&&size.width===320)await page.screenshot({path:info.outputPath(game.prefix+'-settings-320.png'),animations:'disabled'});
   }
  }
 });
});
