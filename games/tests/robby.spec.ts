import {test,expect} from '@playwright/test';
import {robbyCopy} from '../src/lib/robby-copy';
const route='/de/jacktools-robby-quest/';
test.beforeEach(async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.route('**/*',r=>['127.0.0.1','localhost'].includes(new URL(r.request().url()).hostname)?r.continue():r.abort());
});
async function confirm(page:import('@playwright/test').Page){
 await expect(page.locator('#robby-shell')).toHaveAttribute('data-state','ready',{timeout:45000});
 await expect(page.locator('#robby-entry')).toBeVisible();
 for(const input of await page.locator('#robby-entry input').all())await input.check();
 await page.locator('#robby-entry-confirm').click();
}
async function start(page:import('@playwright/test').Page){
 await page.locator('#robby-start').click();await expect(page.locator('#robby-shell')).toHaveAttribute('data-state','countdown');
 await expect(page.locator('#robby-shell')).toHaveAttribute('data-state','playing',{timeout:30000});
}
test('robot puzzle: entry, movement, undo, pause, countdown, restart and touch controls',async({page},info)=>{
 test.setTimeout(150000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(route);await confirm(page);
 await page.locator('#robby-sound').uncheck();
 const shell=page.locator('#robby-shell'),overlay=page.locator('#robby-overlay');
 await page.locator('.robby-menu summary').click();
 for(const selector of ['#robby-stage','#robby-overlay','.robby-menu']){
  const size=await page.locator(selector).evaluate(el=>({scroll:el.scrollHeight,client:el.clientHeight,overflow:getComputedStyle(el).overflowY}));
  expect(size.scroll).toBeLessThanOrEqual(size.client+2);expect(['auto','scroll']).not.toContain(size.overflow);
 }
 await page.locator('.robby-menu summary').click();await start(page);
 expect(Number(await shell.getAttribute('data-robot-width'))).toBeLessThanOrEqual(1);expect(Number(await shell.getAttribute('data-robot-height'))).toBeLessThanOrEqual(1);
 await expect(shell).toHaveAttribute('data-x','2');await expect(shell).toHaveAttribute('data-y','8');
 await page.keyboard.press('ArrowUp');await expect(shell).toHaveAttribute('data-moves','1');await expect(shell).toHaveAttribute('data-y','7');
 await page.locator('#robby-undo').click();await expect(shell).toHaveAttribute('data-moves','0');await expect(shell).toHaveAttribute('data-y','8');
 // The screenshot captures the real rendered prototype, not the concept image.
 await page.locator('#robby-stage').screenshot({path:info.outputPath('robby-workshop.png')});
 await page.locator('#robby-stage').focus();
 await page.keyboard.press('Space');await expect(shell).toHaveAttribute('data-state','paused');await expect(overlay).toBeVisible();
 const moves=await shell.getAttribute('data-moves');await page.keyboard.press('ArrowUp');await expect(shell).toHaveAttribute('data-moves',moves!);
 await start(page);await page.locator('#robby-pause').click();
 await page.locator('#robby-restart').click();await expect(page.locator('#robby-title')).toHaveText(robbyCopy.de.restartTitle);
 await page.locator('#robby-cancel').click();await expect(shell).toHaveAttribute('data-state','paused');
 await page.locator('#robby-restart').click();await start(page);await expect(shell).toHaveAttribute('data-moves','0');
 await page.keyboard.press('KeyR');await expect(shell).toHaveAttribute('data-state','restart');await page.locator('#robby-cancel').click();await start(page);
 // A real tap/click moves once, and releasing capture stops repeated moves.
 const down=page.locator('[data-direction=down]');await down.click();await expect(shell).toHaveAttribute('data-y','9');
 await page.waitForTimeout(500);await expect(shell).toHaveAttribute('data-y','9');
 await page.locator('#robby-pause').click();
 if(info.project.name==='desktop'&&await page.evaluate(()=>document.fullscreenEnabled)){
  await page.locator('.robby-settings .robby-fullscreen').click();await expect.poll(()=>page.evaluate(()=>document.fullscreenElement?.id)).toBe('robby-shell');
  await expect(page.locator('.robby-hud .robby-fullscreen')).toHaveAttribute('aria-pressed','true');await page.evaluate(()=>document.exitFullscreen());
 }
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 expect(errors).toEqual([]);
});
test('confirmations persist, are separate from other games, and cannot be bypassed after withdrawal',async({page})=>{
 test.setTimeout(120000);await page.goto(route);await confirm(page);await page.reload();
 await expect(page.locator('#robby-shell')).toHaveAttribute('data-state','ready',{timeout:45000});await expect(page.locator('#robby-entry')).not.toBeVisible();
 expect(await page.evaluate(()=>localStorage.getItem('jacktools.robby-quest.entry.v1'))).toBe('2026-12-21');
 expect(await page.evaluate(()=>localStorage.getItem('jacktools-invaders-entry-v1'))).toBeNull();
 await page.locator('#robby-review').click();await page.locator('#robby-entry-revoke').click();
 await page.keyboard.press('Escape');await expect(page.locator('#robby-entry')).toBeVisible();await expect(page.locator('#robby-entry-confirm')).toBeDisabled();
 expect(await page.evaluate(()=>localStorage.getItem('jacktools.robby-quest.entry.v1'))).toBeNull();
 await expect(page.locator('#robby-entry a').last()).toHaveAttribute('href','/de/jacktools-robby-quest-info/');
});
test('catalogue and four localized information pages include SEO and game documents',async({page})=>{
 for(const lang of ['de','en','es','fr'] as const){
  const c=robbyCopy[lang];await page.goto(`/${lang}/`);
  await expect(page.locator('.game-tile')).toHaveCount(3);await expect(page.locator('.robby-tile .game-launch')).toHaveAttribute('href',`/${lang}/jacktools-robby-quest/`);
  await page.locator('.robby-tile .game-more-info').click();await expect(page.locator('h1')).toHaveText('JackTools Robby Quest');
  await expect(page.locator('meta[name=description]')).toHaveAttribute('content',c.description);
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content','https://games.jacktools.net/images/robby-quest-concept.png');
  await expect(page.locator('link[hreflang]')).toHaveCount(5);
  for(const kind of ['privacy','terms','usage'] as const){
   await page.goto(`/${lang}/jacktools-robby-quest-${kind}/`);await expect(page.locator('h1')).toHaveText(c[kind]);
   await expect(page.locator('html')).toHaveAttribute('lang',lang);
   if(kind==='privacy')await expect(page.locator('article')).toContainText('jacktools.robby-quest.entry.v1');
   await page.emulateMedia({media:'print'});await expect(page.locator('.site-header')).toBeHidden();await expect(page.locator('article')).toBeVisible();await page.emulateMedia({media:'screen'});
  }
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 }
 const xml=await(await page.request.get('/sitemap.xml')).text();expect(xml).toContain('jacktools-robby-quest-info/');expect(xml).not.toContain('jacktools-robby-quest-privacy/');
});
test('blocked storage keeps page-local acknowledgement and renderer failure has a useful fallback',async({page})=>{
 test.setTimeout(120000);
 await page.addInitScript(()=>{Storage.prototype.setItem=function(){throw new DOMException('blocked','SecurityError');};});
 await page.goto(route);await confirm(page);await expect(page.locator('#robby-entry')).not.toBeVisible();
 await page.locator('#robby-review').click();await expect(page.locator('#robby-entry-status')).toContainText('blockiert');
 await expect(page.locator('#robby-entry input:checked')).toHaveCount(3);
 await page.locator('#robby-entry-confirm').click();
 await page.addInitScript(()=>{const original=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(this:HTMLCanvasElement,type:string,...args:unknown[]){if(type.includes('webgl'))return null;return (original as Function).call(this,type,...args);} as typeof original;});
 await page.reload();await expect(page.locator('#robby-shell')).toHaveAttribute('data-state','error');
 await expect(page.locator('#robby-title')).toContainText('WebGL');await expect(page.locator('#robby-start')).toBeDisabled();
});
test('information and documents remain readable without JavaScript and in large themed text',async({browser},info)=>{
 const context=await browser.newContext({javaScriptEnabled:false,viewport:info.project.use.viewport}),page=await context.newPage();
 await page.route('**/*',r=>['127.0.0.1','localhost'].includes(new URL(r.request().url()).hostname)?r.continue():r.abort());
 for(const lang of ['de','en','es','fr'] as const){
  await page.goto(`/${lang}/jacktools-robby-quest-info/`);await expect(page.locator('h1')).toHaveText('JackTools Robby Quest');
  for(const style of ['technical','minimal','soft','warm'])for(const theme of ['light','dark']){
   await page.locator('html').evaluate((el,{style,theme})=>Object.assign(el.dataset,{style,theme,fontSize:'3'}),{style,theme});
   expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  }
 }
 await page.goto(route);await expect(page.locator('noscript p')).toContainText(robbyCopy.de.noJs);await expect(page.locator('noscript a')).toHaveAttribute('href','/de/jacktools-robby-quest-usage/');await context.close();
});
