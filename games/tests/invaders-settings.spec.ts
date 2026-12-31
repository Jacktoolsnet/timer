import {test,expect} from './fixtures';
import {invadersCopy} from '../src/lib/invaders-copy';

test.describe('localized Invaders settings',()=>{
 test.use({javaScriptEnabled:false});
 for(const lang of ['de','en','es','fr'] as const)test(lang+': autofire is styled with the other settings, not in the pause menu',async({page},info)=>{
  await page.goto('/'+lang+'/jackinvaders/');
  const dialog=page.locator('#game-audio-settings'),auto=dialog.getByRole('switch',{name:invadersCopy[lang].auto,exact:true});
  await expect(page.locator('#classic-overlay #classic-auto')).toHaveCount(0);
  await expect(page.locator('#classic-auto')).toHaveCount(1);
  await dialog.evaluate(el=>(el as HTMLDialogElement).showModal());
  await expect(dialog.getByRole('switch')).toHaveCount(3);await expect(auto).not.toBeChecked();
  for(const viewport of [{width:320,height:568},{width:390,height:844},{width:844,height:390}]){
   await page.setViewportSize(viewport);
   const bounds=(await dialog.boundingBox())!;
   expect(bounds.x).toBeGreaterThanOrEqual(0);expect(bounds.y).toBeGreaterThanOrEqual(0);
   expect(bounds.x+bounds.width).toBeLessThanOrEqual(viewport.width);expect(bounds.y+bounds.height).toBeLessThanOrEqual(viewport.height);
   expect(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth&&el.scrollHeight<=el.clientHeight+1)).toBe(true);
   await expect(auto).toBeVisible();await expect(auto).toHaveCSS('appearance','none');
   const rows=await dialog.locator('.game-audio-channels>label').evaluateAll(nodes=>nodes.map(el=>el.getBoundingClientRect().width));
   expect(rows).toHaveLength(3);expect(Math.max(...rows)-Math.min(...rows)).toBeLessThan(1);
   if(lang==='de'&&viewport.width===320)await page.screenshot({path:info.outputPath('invaders-settings-320.png')});
  }
 });
});

test('autofire in settings controls actual shots and preserves pause/resume behavior',async({page},info)=>{
 test.setTimeout(120000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.addInitScript(()=>Object.defineProperty(window,'devicePixelRatio',{get:()=>.25}));
 await page.route('**/api/v1/games/**',r=>r.fulfill({status:503,json:{error:'unavailable'}}));
 await page.goto('/de/jackinvaders/');
 const shell=page.locator('#classic-shell'),trigger=page.locator('[data-game-settings-open]'),dialog=page.locator('#game-audio-settings'),auto=dialog.getByRole('switch',{name:invadersCopy.de.auto,exact:true});
 await expect(shell).toHaveAttribute('data-state','ready',{timeout:45000});
 await expect(page.locator('#classic-overlay #classic-auto')).toHaveCount(0);
 await trigger.click();await expect(auto).not.toBeChecked();
 await auto.focus();await page.keyboard.press('Space');await expect(auto).toBeChecked();await expect(shell).toHaveAttribute('data-state','ready');
 await dialog.locator('.game-audio-done').click();await expect(shell).toHaveAttribute('data-state','ready');
 await trigger.click();await expect(auto).toBeChecked();await page.keyboard.press('Escape');
 await page.locator('#classic-start').click();await expect(shell).toHaveAttribute('data-state','playing');
 await expect.poll(async()=>Number(await shell.getAttribute('data-shots'))).toBeGreaterThan(0);
 await trigger.click();await expect(shell).toHaveAttribute('data-state','paused');await auto.uncheck();
 const shots=await shell.getAttribute('data-shots');await page.waitForTimeout(300);await expect(shell).toHaveAttribute('data-shots',shots!);
 await dialog.locator('.game-audio-done').click();await expect(shell).toHaveAttribute('data-state','countdown');await expect(shell).toHaveAttribute('data-state','playing');
 await page.waitForTimeout(600);await expect(shell).toHaveAttribute('data-shots',shots!);
 await page.locator('#classic-pause').click();await trigger.click();await expect(auto).not.toBeChecked();await auto.check();
 await page.screenshot({path:info.outputPath('invaders-autofire-settings.png')});
 await dialog.locator('.game-audio-close').click();await expect(shell).toHaveAttribute('data-state','paused');
 await page.waitForTimeout(300);await expect(shell).toHaveAttribute('data-shots',shots!);
 await page.locator('#classic-start').click();await expect(shell).toHaveAttribute('data-state','playing');
 await expect.poll(async()=>Number(await shell.getAttribute('data-shots'))).toBeGreaterThan(Number(shots));expect(errors).toEqual([]);
});
