import {test,expect} from './fixtures';
import {jackdokuCopy} from '../src/lib/jackdoku-copy';
import {RUN_KEY} from '../src/lib/jackdoku-engine';

test.beforeEach(async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.route('**/*',r=>['127.0.0.1','localhost'].includes(new URL(r.request().url()).hostname)?r.continue():r.abort());
});
test('selected play mode has a strong theme glow that follows selection and remains on hover',async({page})=>{
 await page.route('**/api/v1/games/**',route=>route.fulfill({status:503,json:{error:'unavailable'}}));
 await page.goto('/de/jackdoku/');
 const free=page.locator('[data-doku-play-mode=random]'),daily=page.locator('[data-doku-play-mode=daily]');
 const appearance=(button:typeof free)=>button.evaluate(el=>({shadow:getComputedStyle(el).boxShadow,background:getComputedStyle(el).backgroundImage,icon:getComputedStyle(el.querySelector('.doku-action-icon')!).boxShadow}));
 const initial=await appearance(free);expect(initial.shadow).toContain('32px');expect(initial.shadow).toContain('inset');expect(initial.icon).not.toBe('none');expect((await appearance(daily)).shadow).not.toContain('32px');
 await free.hover();expect(await appearance(free)).toEqual(initial);
 await daily.click();await expect(daily).toHaveAttribute('aria-pressed','true');await expect(free).toHaveAttribute('aria-pressed','false');
 const selected=await appearance(daily);expect(selected.shadow).toContain('32px');expect(selected.icon).not.toBe('none');expect((await appearance(free)).shadow).not.toContain('32px');
 await daily.hover();expect(await appearance(daily)).toEqual(selected);
 await free.click();await expect(free).toHaveAttribute('aria-pressed','true');expect(await appearance(free)).toEqual(initial);
});
for(const lang of ['de','en','es','fr'] as const)test(`${lang}: compact pause menu separates play/options and keeps all preferences exclusively in settings`,async({page},info)=>{
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('/'+lang+'/jackdoku/');const shell=page.locator('#jackdoku-shell'),menu=page.locator('#doku-main-menu'),settings=page.locator('#doku-settings');
 await expect(shell).toHaveAttribute('data-state','ready');
 await expect(menu.locator('[data-doku-audio], [data-doku-mode], [data-doku-piece-style], [data-doku-board-material]')).toHaveCount(0);
 await expect(menu.getByRole('heading',{name:jackdokuCopy[lang].settings,exact:true})).toHaveCount(0);
 await expect(page.locator('#doku-background-open,#doku-sound,#doku-music')).toHaveCount(0);
 const modeButtons=menu.locator('.doku-menu-play .doku-menu-modes [data-doku-play-mode]');await expect(modeButtons).toHaveCount(2);
 const startBox=(await menu.locator('#doku-start').boundingBox())!;
 for(const button of await modeButtons.all()){
  const box=(await button.boundingBox())!;expect(box.y+box.height).toBeLessThanOrEqual(startBox.y);expect(box.width).toBeCloseTo(startBox.width,0);expect(box.height).toBeCloseTo(startBox.height,0);
  expect(await button.evaluate(el=>{const icon=el.querySelector('.doku-action-icon')!.getBoundingClientRect(),label=el.lastElementChild!.getBoundingClientRect();return icon.bottom<=label.top&&Math.abs((icon.left+icon.right-label.left-label.right)/2)<2;})).toBe(true);
 }
 await expect(menu.locator('.doku-menu-play #doku-start')).toBeVisible();await expect(menu.locator('.doku-menu-options .doku-difficulties input')).toHaveCount(3);
 await expect(menu.locator('.doku-menu-options .doku-personal')).toBeVisible();await expect(menu.locator('.doku-menu-options .doku-menu-footer button')).toHaveCount(2);
 const play=(await menu.locator('.doku-menu-play').boundingBox())!,options=(await menu.locator('.doku-menu-options').boundingBox())!;
 if(info.project.name==='desktop'){
  expect(options.x).toBeGreaterThan(play.x+play.width);expect(options.y).toBeCloseTo(play.y,0);
  await page.setViewportSize({width:1024,height:600});
  expect(await menu.evaluate(el=>{const box=el.getBoundingClientRect();return box.top>=0&&box.bottom<=innerHeight+1;})).toBe(true);
 }else expect(options.y).toBeGreaterThanOrEqual(play.y+play.height);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 if(lang==='de')await page.screenshot({path:info.outputPath('jackdoku-compact-pause-menu.png'),animations:'disabled'});
 await menu.locator('[name=doku-level][value=medium]').check();await page.locator('#doku-start').click();await expect(shell).toHaveAttribute('data-state','playing');await expect(shell).toHaveAttribute('data-difficulty','medium');
 await page.locator('#doku-pause').click();const before=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)!),RUN_KEY);
 await page.locator('#doku-settings-open').click();await expect(settings).toBeVisible();await expect(settings.locator('[data-doku-audio]')).toHaveCount(2);
 await settings.locator('[data-doku-mode=symbols]').click();await settings.locator('[data-doku-piece-style=flat]').click();await settings.locator('[data-doku-board-material=wood]').click();
 await settings.locator('#doku-settings-sound').uncheck();await settings.locator('#doku-settings-music').uncheck();
 await settings.locator('#doku-settings-background-open').click();await expect(settings.locator('#doku-background-panel')).toBeVisible();await expect(page.locator('#doku-overlay #doku-background-panel')).toHaveCount(0);
 await settings.locator('[data-doku-background=bamboo]').click();await expect(settings).toBeHidden();await expect(shell).toHaveAttribute('data-state','paused');await expect(page.locator('#doku-settings-open')).toBeFocused();
 const after=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)!),RUN_KEY);for(const field of ['seed','values','notes','history','difficulty','hints','checks'])expect(after[field]).toEqual(before[field]);
 await page.reload();await expect(shell).toHaveAttribute('data-state','paused');
 for(const [name,value] of [['mode','symbols'],['piece-style','flat'],['board-material','wood'],['background','bamboo'],['sound','false'],['music','false']])await expect(shell).toHaveAttribute('data-'+name,value);
 if(lang==='de'&&info.project.name==='desktop'&&await page.evaluate(()=>document.fullscreenEnabled)){
  await page.locator('[data-doku-fullscreen]').click();await expect.poll(()=>page.evaluate(()=>document.fullscreenElement?.id)).toBe('jackdoku-shell');
  expect(await menu.evaluate(el=>{const box=el.getBoundingClientRect();return box.top>=0&&box.bottom<=innerHeight+1;})).toBe(true);
  await page.locator('[data-doku-fullscreen]').click();
 }
 await page.locator('#doku-start').click();await expect(shell).toHaveAttribute('data-state','playing');expect(errors).toEqual([]);
});
