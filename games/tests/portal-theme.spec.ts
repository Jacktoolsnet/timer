import {test,expect} from './fixtures';
const palettes=['terracotta','blue','green','orange','red','violet','teal','rose'];
const styles=['warm','minimal','technical','soft'];
test('game-info launch is a single localized header action, including narrow screens and enlarged text',async({page})=>{
 for(const lang of ['de','en','es','fr']){
  await page.goto('/'+lang+'/jacktools-racer-info/');
  const action=page.locator('.site-header .header-launch');await expect(action).toHaveCount(1);
  await expect(action).toHaveAttribute('href','/'+lang+'/jacktools-racer-modes/');
  await expect(page.locator('.racer-info a[href$="/jacktools-racer-modes/"]')).toHaveCount(0);
  for(const width of [1440,390,320]){
   await page.setViewportSize({width,height:900});await page.evaluate(()=>document.documentElement.dataset.fontSize='3');
   const box=(await action.boundingBox())!;expect(box.x).toBeGreaterThanOrEqual(0);expect(box.x+box.width).toBeLessThanOrEqual(width);
   expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  }
 }
});
test('portal illustrations, cards and track previews follow all appearance combinations',async({page},info)=>{
 test.setTimeout(120000);
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.route('**/api/v1/games/racer/**',r=>r.fulfill({json:{entries:[],ownRun:null}}));
 for(const route of ['/de/','/de/jacktools-racer-info/','/de/jacktools-racer-modes/','/de/jacktools-racer-circuits/']){
  await page.goto(route);await expect(page.locator('.portal-race-art,.track-preview svg,img[src="/images/jacktools-racer-concept.png"]').first()).toBeVisible();
  const failures=await page.evaluate(({palettes,styles})=>{
   const root=document.documentElement,errors:string[]=[];
   const normal=(colour:string)=>{const probe=document.createElement('span');probe.style.color=colour;document.body.append(probe);const value=getComputedStyle(probe).color;probe.remove();return value;};
   for(const palette of palettes)for(const theme of ['light','dark'])for(const style of styles){
    Object.assign(root.dataset,{palette,theme,style});const css=getComputedStyle(root),accent=normal(css.getPropertyValue('--accent')),surface=normal(css.getPropertyValue('--surface'));
    const art=document.querySelector('.portal-race-art [stroke="var(--accent)"],.track-edge,.vehicle-artwork [stroke="var(--accent)"]');
    if(art&&getComputedStyle(art).stroke!==accent)errors.push([palette,theme,style,'art'].join('/'));
    const card=document.querySelector('.game-tile,.info-sections section,.racer-mode,.track-card')!;
    if(getComputedStyle(card).backgroundColor!==surface)errors.push([palette,theme,style,'card'].join('/'));
    const brand=document.querySelector('[data-portal-brand]');
    if(brand&&getComputedStyle(brand).color!==normal(css.getPropertyValue('--text')))errors.push([palette,theme,style,'brand'].join('/'));
   }
   Object.assign(root.dataset,{palette:'violet',theme:'light',style:'soft'});return errors;
  },{palettes,styles});expect(failures).toEqual([]);
  const preview=page.locator('img[src="/images/jacktools-racer-concept.png"]');
  if(await preview.count())expect(await preview.evaluate((img:HTMLImageElement)=>img.complete&&img.naturalWidth===1672)).toBe(true);
  if(await page.locator('.poster-car').count()){
   const art=(await page.locator('.portal-race-art').boundingBox())!,car=(await page.locator('.poster-car').boundingBox())!;
   expect(car.width).toBeLessThan(art.width*.55);expect(car.x+car.width).toBeLessThan(art.x+art.width);
  }
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  if(route.includes('jacktools-racer-info')){
   const grid=(await page.locator('.info-sections').boundingBox())!;
   for(const tile of await page.locator('.info-sections > section').all()){
    const box=(await tile.boundingBox())!;expect(Math.abs(box.x-grid.x)).toBeLessThan(1);expect(Math.abs(box.width-grid.width)).toBeLessThan(1);
   }
  }
  await page.screenshot({path:info.outputPath((route.split('/')[2]||'catalogue')+'.png'),fullPage:true});
 }
 // Exercise the existing settings UI as well as direct appearance combinations.
 await page.locator('#palette-dropdown > summary').click();await page.locator('#theme').click();
 await expect(page.locator('html')).toHaveAttribute('data-theme','dark');
 await page.locator('input[name=colorScheme][value=orange]').check({force:true});
 await expect(page.locator('html')).toHaveAttribute('data-palette','orange');
});

test('outside-game titles follow the portal while arcade overlays retain their appearance',async({page})=>{
 test.setTimeout(60000);
 // Layout-only check: no GPU or running race is needed here.
 await page.addInitScript(()=>{const original=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(this:HTMLCanvasElement,type:string,...args:any[]){if(type.includes('webgl'))return null;return (original as any).call(this,type,...args);} as any;});
 for(const route of ['jacktools-racer','jacktools-racer-circuit']){
  await page.goto('/de/'+route+'/');await expect(page.locator('.race-title')).toBeVisible();
  const result=await page.evaluate(()=>{
   const root=document.documentElement,title=document.querySelector('.race-title')!,overlay=document.querySelector('.race-overlay-card')!;
   const before=getComputedStyle(overlay).backgroundImage;
   Object.assign(root.dataset,{palette:'rose',theme:'light',style:'soft'});
   const css=getComputedStyle(root),probe=document.createElement('span');probe.style.color=css.getPropertyValue('--surface');document.body.append(probe);
   const surface=getComputedStyle(probe).color;probe.remove();
   return {title:getComputedStyle(title).backgroundColor,surface,before,after:getComputedStyle(overlay).backgroundImage,radius:getComputedStyle(title).borderRadius};
  });expect(result.title).toBe(result.surface);expect(result.radius).toBe('28px');expect(result.after).toBe(result.before);
  await expect(page.locator('#vehicle-dialog')).toHaveAttribute('data-garage-theme','game');
 }
});

test('garage outside the race uses the portal theme around its unchanged 3D stage',async({page},info)=>{
 await page.addInitScript(()=>{const original=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(this:HTMLCanvasElement,type:string,...args:any[]){if(type.includes('webgl'))return null;return (original as any).call(this,type,...args);} as any;});
 await page.goto('/de/jacktools-racer-modes/');
 await page.evaluate(()=>Object.assign(document.documentElement.dataset,{palette:'teal',theme:'light',style:'soft'}));
 await page.locator('.garage-launch').click();await expect(page.locator('#vehicle-dialog')).toBeVisible();
 await expect(page.locator('#vehicle-dialog')).toHaveAttribute('data-garage-theme','portal');
 const colours=await page.evaluate(()=>{
  const root=getComputedStyle(document.documentElement),probe=document.createElement('span');document.body.append(probe);
  const resolved=(name:string)=>{probe.style.color=root.getPropertyValue(name);return getComputedStyle(probe).color;};
  const expected={surface:resolved('--surface'),accent:resolved('--accent')};probe.remove();
  return {...expected,dialog:getComputedStyle(document.querySelector('#vehicle-dialog')!).backgroundColor,confirm:getComputedStyle(document.querySelector('.garage-confirm')!).backgroundColor};
 });expect(colours.dialog).toBe(colours.surface);expect(colours.confirm).toBe(colours.accent);
 await expect(page.locator('#vehicle-dialog .vehicle-artwork')).toHaveCount(2);
 await page.locator('#vehicle-dialog').screenshot({path:info.outputPath('portal-garage.png')});
 await page.keyboard.press('Escape');await expect(page.locator('#vehicle-dialog')).not.toBeVisible();
});
