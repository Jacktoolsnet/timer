import {test,expect} from '@playwright/test';

const routes=['jacktools-racer-modes','jacktools-racer-circuits'];
test.beforeEach(async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.addInitScript(()=>Object.defineProperty(window,'devicePixelRatio',{get:()=>.5}));
 await page.route('**/*',r=>['127.0.0.1','localhost'].includes(new URL(r.request().url()).hostname)?r.continue():r.abort());
});

test('Racer selection stays in the arcade menu style in every language and portal theme',async({page},info)=>{
 test.setTimeout(120000);
 for(const lang of ['de','en','es','fr'])for(const route of routes){
  await page.goto('/'+lang+'/'+route+'/');
  await expect(page.locator('.racer-selection')).toBeVisible();
  await expect(page.locator('#selection-title')).not.toBeEmpty();
  await expect(page.locator('.site-header')).toBeHidden();
  await expect(page.locator('.site-footer')).toBeHidden();
  await expect(page.locator('[data-game-exit-link]')).toHaveAttribute('href','/'+lang+'/');
  await expect(page.locator('#vehicle-dialog')).toHaveAttribute('data-garage-theme','game');
  const errors=await page.evaluate(()=>{
   const root=document.documentElement,panel=document.querySelector('.racer-selection')!,card=document.querySelector('.racer-mode,.track-card')!,title=document.querySelector('#selection-title')!;
   const sample=()=>JSON.stringify([getComputedStyle(panel).backgroundImage,getComputedStyle(card).backgroundColor,getComputedStyle(card).borderRadius,getComputedStyle(title).fontFamily,getComputedStyle(title).color]);
   const expected=sample(),errors:string[]=[];
   for(const palette of ['terracotta','blue','green','orange','red','violet','teal','rose'])for(const theme of ['light','dark'])for(const style of ['warm','minimal','technical','soft']){
    Object.assign(root.dataset,{palette,theme,style});if(sample()!==expected)errors.push([palette,theme,style].join('/'));
   }
   return errors;
  });expect(errors).toEqual([]);
  if(route===routes[1])await expect(page.locator('.selection-back')).toHaveAttribute('href','/'+lang+'/'+routes[0]+'/');
 }
 await page.screenshot({path:info.outputPath('racer-circuits-menu.png')});
 await page.locator('.selection-back').click();
 await expect(page).toHaveURL('/fr/jacktools-racer-modes/');
 await page.screenshot({path:info.outputPath('racer-modes-menu.png')});
});

test('selection cards and controls fit small, wide and short screens without document scrolling',async({page})=>{
 for(const route of routes){
  await page.goto('/de/'+route+'/');
  for(const viewport of [{width:1440,height:1000},{width:1024,height:600},{width:390,height:844},{width:320,height:568},{width:844,height:390}]){
   await page.setViewportSize(viewport);
   await page.evaluate(()=>{Object.assign(document.documentElement.dataset,{fontSize:'3',theme:'light',style:'soft'});document.body.style.setProperty('--game-safe-top','20px');document.body.style.setProperty('--game-safe-right','12px');});
   expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&document.documentElement.scrollHeight<=innerHeight+1)).toBe(true);
   const panel=(await page.locator('.racer-selection').boundingBox())!;
   expect(panel.x).toBeGreaterThanOrEqual(0);expect(panel.x+panel.width).toBeLessThanOrEqual(viewport.width);
   const garage=(await page.locator('.garage-launch').boundingBox())!;
   expect(garage.x).toBeGreaterThanOrEqual(panel.x);expect(garage.x+garage.width).toBeLessThanOrEqual(panel.x+panel.width);
   for(const card of await page.locator('.racer-mode,.track-card').all()){
    const b=(await card.boundingBox())!;expect(b.x).toBeGreaterThanOrEqual(panel.x);expect(b.x+b.width).toBeLessThanOrEqual(panel.x+panel.width);
   }
   const cards=await page.locator('.racer-mode,.track-card').all(),a=(await cards[0].boundingBox())!,b=(await cards[1].boundingBox())!;
   if(viewport.width<=700)expect(b.y).toBeGreaterThanOrEqual(a.y+a.height);else expect(Math.abs(a.y-b.y)).toBeLessThan(1);
  }
 }
});

test('the same working vehicle garage is available in mode and circuit selection',async({page},info)=>{
 test.setTimeout(120000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 for(const route of routes){
  await page.goto('/de/'+route+'/');
  await page.locator('.garage-launch').click();
  const dialog=page.locator('#vehicle-dialog');await expect(dialog).toBeVisible();
  await expect(page.locator('#vehicle-status')).toBeHidden({timeout:45000});
  await page.locator('[data-vehicle-id=future-bike]').click();
  await expect(page.locator('#vehicle-stage')).toHaveAttribute('data-model','jacktools-future-bike-v1');
  await page.locator('[data-garage-brake]').click();await expect(page.locator('[data-garage-brake]')).toHaveAttribute('aria-pressed','true');
  await page.locator('.garage-confirm').click();await expect(dialog).toBeHidden();await expect(page.locator('.garage-launch')).toBeFocused();
  expect(await page.evaluate(()=>localStorage.getItem('jacktools-racer-vehicle-v1'))).toBe('future-bike');
  await page.locator('.garage-launch').click();await expect(page.locator('[data-vehicle-id=future-bike]')).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('#vehicle-status')).toBeHidden();
  if(route===routes[1])await page.screenshot({path:info.outputPath('racer-selection-garage.png')});
  await page.keyboard.press('Escape');await expect(dialog).toBeHidden();await expect(page.locator('.garage-launch')).toBeFocused();
 }
 await page.locator('[data-track=jacktools-speedway] [data-track-start]').click();
 await expect(page).toHaveURL('/de/jacktools-racer-speedway/');
 expect(errors).toEqual([]);
});
