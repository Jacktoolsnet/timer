import {test,expect} from '@playwright/test';
test('catalogue, translations, standard preferences and legal navigation',async({page})=>{
 await page.goto('/de/');await expect(page).toHaveTitle(/Browsergames/);await expect(page.locator('.game-tile')).toHaveCount(1);
 await expect(page.locator('.game-launch')).toHaveAttribute('href','/de/jacktools-racer/');
 await page.locator('#palette-dropdown summary').click();await expect(page.locator('[name=colorScheme]')).toHaveCount(8);
 await page.getByRole('radio',{name:'Blau',exact:true}).check();await expect(page.locator('html')).toHaveAttribute('data-palette','blue');
 await page.getByRole('radio',{name:'Minimal',exact:true}).check();await expect(page.locator('html')).toHaveAttribute('data-style','minimal');
 await page.locator('#theme').click();await expect(page.locator('html')).toHaveAttribute('data-theme','dark');
 await page.locator('#remember-preferences').check();await page.reload();await expect(page.locator('html')).toHaveAttribute('data-palette','blue');
 await page.locator('#palette-dropdown summary').click();await page.locator('.language-menu a[lang=fr]').click();await expect(page).toHaveURL(/\/fr\/$/);await expect(page.locator('h1')).toContainText('Une petite pause');
 await page.locator('footer a[href="/en/terms/"]').click();await expect(page.locator('h1')).toHaveText('Terms of use');
});
test('prototype drives, cruises, brakes, steers, pauses, restarts and loads no ads',async({page},testInfo)=>{
 test.setTimeout(90000);
 const errors:string[]=[];page.on('pageerror',error=>errors.push(error.message));
 await page.goto('/de/jacktools-racer/');await expect(page.locator('#race-shell')).toHaveAttribute('data-state','ready',{timeout:20000});
 await expect(page.locator('script[src*="googlesyndication"]')).toHaveCount(0);await page.locator('#race-start').click();
 await expect(page.locator('#race-shell')).toHaveAttribute('data-state','running',{timeout:30000});
 if(testInfo.project.name==='mobile'){
  await page.locator('[data-drive=gas]').scrollIntoViewIfNeeded();
  const bounds=await page.locator('[data-drive=gas]').boundingBox();
  await page.mouse.move(bounds!.x+bounds!.width/2,bounds!.y+bounds!.height/2);await page.mouse.down();
  await expect.poll(async()=>Number(await page.locator('#race-speed').textContent()),{timeout:20000}).toBeGreaterThan(30);await page.mouse.up();await page.locator('#race-stage').focus();
 }else {await page.keyboard.down('ArrowUp');await expect.poll(async()=>Number(await page.locator('#race-speed').textContent()),{timeout:20000}).toBeGreaterThan(30);await page.keyboard.up('ArrowUp');}
 await expect.poll(async()=>Number(await page.locator('#race-speed').textContent())).toBeGreaterThan(30);
 const cruisingSpeed=await page.locator('#race-speed').textContent();await page.waitForTimeout(600);await expect(page.locator('#race-speed')).toHaveText(cruisingSpeed!);
 const offset=Number(await page.locator('#race-shell').getAttribute('data-offset'));await page.keyboard.down('ArrowRight');await expect.poll(async()=>Number(await page.locator('#race-shell').getAttribute('data-offset')),{timeout:15000}).toBeGreaterThan(offset+.3);await page.keyboard.up('ArrowRight');
 expect(Number(await page.locator('#race-shell').getAttribute('data-offset'))).toBeGreaterThan(offset);
 await page.keyboard.press('KeyP');await expect(page.locator('#race-shell')).toHaveAttribute('data-state','paused');
 const distance=await page.locator('#race-distance').textContent();await page.waitForTimeout(250);await expect(page.locator('#race-distance')).toHaveText(distance!);
 await page.locator('#race-start').click();await page.keyboard.down('ArrowDown');await expect(page.locator('#race-speed')).toHaveText('0',{timeout:20000});await page.keyboard.up('ArrowDown');await expect(page.locator('#race-speed')).toHaveText('0');
 await page.locator('#race-pause').click();await page.locator('#race-restart').click();await expect(page.locator('#race-speed')).toHaveText('0');await expect(page.locator('#race-distance')).toHaveText('0.00 km');
 await page.keyboard.press('Space');await expect(page.locator('#race-shell')).toHaveAttribute('data-state','paused');
 await page.screenshot({path:testInfo.outputPath('prototype.png'),fullPage:true});expect(errors).toEqual([]);
});
test('no overflow, accessible links and no default preference writes',async({page})=>{
 for(const path of ['/en/','/de/usage/','/en/terms/','/de/privacy/','/es/jacktools-racer/']){
  await page.goto(path);await expect(page.locator('h1')).toHaveCount(1);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
 }
 expect(await page.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith('jacktools.games')))).toEqual([]);
});

test('renderer failure has a useful fallback instead of a broken play button',async({page})=>{
 await page.addInitScript(()=>{const original=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(this:HTMLCanvasElement,type:string,...args:unknown[]){if(type.includes('webgl'))return null;return (original as Function).call(this,type,...args);} as typeof original;});
 await page.goto('/en/jacktools-racer/');await expect(page.locator('#race-shell')).toHaveAttribute('data-state','error');await expect(page.locator('#race-overlay-body')).toContainText('WebGL');await expect(page.locator('#race-start')).toBeDisabled();
});
test('leaving the game pauses and settings can be cleared',async({page})=>{
 await page.goto('/en/jacktools-racer/');await expect(page.locator('#race-shell')).toHaveAttribute('data-state','ready',{timeout:20000});await page.locator('#race-start').click();
 await page.locator('.race-heading a').focus();await expect(page.locator('#race-shell')).toHaveAttribute('data-state','paused');
 await page.locator('#palette-dropdown summary').click();await page.locator('#remember-preferences').check();await page.locator('#preferences-close').click();await page.locator('#privacy-open').click();await page.locator('#clear-storage').click();
 expect(await page.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith('jacktools.games')))).toEqual([]);
});
