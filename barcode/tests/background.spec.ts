import {test,expect} from '@playwright/test';
import {backgroundCopy} from '../../shared/background-copy';

test('style backgrounds follow the appearance controls and can be paused without storage',async({page})=>{
 const errors:string[]=[];page.on('pageerror',error=>errors.push(error.message));
 await page.goto('/de/');
 const canvas=page.locator('#ambient-background');
 await expect(canvas).toBeVisible();await expect(canvas).toHaveAttribute('aria-hidden','true');
 await expect(canvas).toHaveCSS('pointer-events','none');
 await page.locator('#palette-dropdown summary').click();
 const scenes:string[]=[];
 for(const style of ['warm','minimal','technical','soft']){
  const previous=await canvas.evaluate(element=>(element as HTMLCanvasElement).toDataURL());
  await page.locator(`[name=visualStyle][value=${style}]`).check({force:true});
  await expect(page.locator('html')).toHaveAttribute('data-style',style);
  await expect.poll(()=>canvas.evaluate(element=>(element as HTMLCanvasElement).toDataURL())).not.toBe(previous);
  scenes.push(await canvas.evaluate(element=>(element as HTMLCanvasElement).toDataURL()));
 }
 expect(new Set(scenes).size).toBe(4);
 const toggle=page.getByRole('switch',{name:'Hintergrundanimation',exact:true});
 await expect(toggle).toBeEnabled();await toggle.uncheck();await expect(canvas).toBeHidden();
 const paused=await canvas.evaluate(element=>(element as HTMLCanvasElement).toDataURL());
 await page.locator('[name=colorScheme][value=blue]').check({force:true});
 await expect.poll(()=>canvas.evaluate(element=>(element as HTMLCanvasElement).toDataURL())).not.toBe(paused);
 const light=await canvas.evaluate(element=>(element as HTMLCanvasElement).toDataURL());
 await page.locator('#theme').click();
 await expect.poll(()=>canvas.evaluate(element=>(element as HTMLCanvasElement).toDataURL())).not.toBe(light);
 await expect(canvas).toBeHidden();await toggle.check();await expect(canvas).toBeVisible();
 expect(await page.evaluate(()=>localStorage.length)).toBe(0);expect(errors).toEqual([]);
});

test('system motion preferences, forced colours and printing suppress the background',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});await page.goto('/de/');
 const canvas=page.locator('#ambient-background'),toggle=page.locator('#background-motion');
 await expect(canvas).toBeHidden();await expect(toggle).toBeDisabled();
 await expect(page.locator('#background-motion-status')).toContainText('reduzierte Bewegung');
 await page.emulateMedia({reducedMotion:'no-preference'});
 await expect(canvas).toBeVisible();await expect(toggle).toBeEnabled();await expect(toggle).toBeChecked();
 await page.emulateMedia({forcedColors:'active'});
 // Match the Company regression: also verify initialization with forced colours already active.
 await page.reload();
 await expect(canvas).toBeHidden();await expect(toggle).toBeDisabled();
 await expect(page.locator('#background-motion-status')).toContainText('Systemfarben');
 await page.emulateMedia({forcedColors:'none'});await expect(canvas).toBeVisible();
 await page.emulateMedia({media:'print'});await expect(canvas).toBeHidden();
 await expect(page.locator('.background-motion-choice')).toBeHidden();
 await page.emulateMedia({media:'screen'});await expect(canvas).toBeVisible();
});

test('background controls are localized, keyboard accessible and fit small screens',async({page})=>{
 await page.setViewportSize({width:320,height:800});
 for(const lang of ['en','de','es','fr'] as const){
  await page.goto(`/${lang}/`);await page.locator('#palette-dropdown summary').click();
  await page.locator('#font-size').fill('3');
  const toggle=page.getByRole('switch',{name:backgroundCopy[lang].label,exact:true});
  await expect(toggle).toBeEnabled();await toggle.focus();await page.keyboard.press('Space');
  await expect(toggle).not.toBeChecked();await expect(page.locator('#ambient-background')).toBeHidden();
  await page.keyboard.press('Space');await expect(toggle).toBeChecked();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 }
});

test('unsupported canvas and disabled JavaScript leave a safe static background',async({browser})=>{
 const unavailable=await browser.newContext();
 try{
  await unavailable.addInitScript(()=>{HTMLCanvasElement.prototype.getContext=(()=>null) as typeof HTMLCanvasElement.prototype.getContext;});
  const page=await unavailable.newPage();
  for(const lang of ['en','de','es','fr'] as const){
   await page.goto(`http://127.0.0.1:4439/${lang}/`);await page.locator('#palette-dropdown summary').click();
   await expect(page.getByRole('switch',{name:backgroundCopy[lang].label,exact:true})).toBeDisabled();
   await expect(page.locator('#background-motion-status')).toHaveText(backgroundCopy[lang].unavailable);
   await expect(page.locator('#ambient-background')).toBeHidden();
  }
 }finally{await unavailable.close();}
 const noJs=await browser.newContext({javaScriptEnabled:false});
 try{
  const page=await noJs.newPage();await page.goto('http://127.0.0.1:4439/de/');
  await page.locator('#palette-dropdown summary').click();
  await expect(page.getByRole('switch',{name:'Hintergrundanimation',exact:true})).toBeDisabled();
  await expect(page.locator('#ambient-background')).toBeHidden();
  await expect(page.locator('#background-motion-status')).toHaveText(backgroundCopy.de.requires);
 }finally{await noJs.close();}
});

test('background resources are bounded, stop in hidden tabs and restore after page caching',async({page})=>{
 const errors:string[]=[];page.on('pageerror',error=>errors.push(error.message));
 await page.goto('/de/');await page.setViewportSize({width:1920,height:1200});
 const canvas=page.locator('#ambient-background');await expect(canvas).toHaveAttribute('data-initialized','true');
 await expect.poll(()=>canvas.evaluate(element=>(element as HTMLCanvasElement).width)).toBeGreaterThan(1);
 expect(await canvas.evaluate(element=>(element as HTMLCanvasElement).width*(element as HTMLCanvasElement).height)).toBeLessThanOrEqual(2_200_000);
 const stopped=await page.evaluate(async()=>{
  Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'));
  const canvas=document.querySelector<HTMLCanvasElement>('#ambient-background')!,before=canvas.toDataURL();
  await new Promise(resolve=>setTimeout(resolve,100));return before===canvas.toDataURL();
 });
 expect(stopped).toBe(true);
 const paused=await canvas.evaluate(element=>(element as HTMLCanvasElement).toDataURL());
 await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,value:false});document.dispatchEvent(new Event('visibilitychange'));});
 await expect.poll(()=>canvas.evaluate(element=>(element as HTMLCanvasElement).toDataURL())).not.toBe(paused);
 await page.locator('#palette-dropdown summary').click();await page.locator('#background-motion').uncheck();
 await page.evaluate(()=>{window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true}));window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}));});
 await expect(canvas).toHaveAttribute('data-initialized','true');await expect(canvas).toBeHidden();
 await page.locator('#background-motion').check();await expect(canvas).toBeVisible();expect(errors).toEqual([]);
});

test('style decoration stays out of barcode previews and image downloads',async({page})=>{
 await page.goto('/de/qrcode/');await page.locator('#use-example').click();
 await expect(page.locator('#download-png')).toBeEnabled();
 const image=page.locator('#barcode-image');
 const source=()=>image.evaluate(element=>fetch((element as HTMLImageElement).src).then(response=>response.text()));
 const original=await source();
 await page.locator('#palette-dropdown summary').click();
 for(const style of ['warm','minimal','technical','soft']){
  await page.locator(`[name=visualStyle][value=${style}]`).check({force:true});
  await expect(page.locator('#ambient-background')).toBeVisible();expect(await source()).toBe(original);
  await expect(page.locator('#barcode-preview')).toHaveCSS('background-color','rgb(255, 255, 255)');
 }
 await page.locator('#preferences-close').click();
 for(const extension of ['png','svg']){
  const download=page.waitForEvent('download');await page.locator(`#download-${extension}`).click();
  const file=await download;expect(await file.failure()).toBeNull();
 }
});
