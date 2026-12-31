import {clickGameSetting,closeGameSettings} from './game-settings';
import {test,expect} from './fixtures';
import {circuitSelectionCopy} from '../src/lib/circuit-selection-copy';
import type {Language} from '../src/lib/i18n';
test('all four languages offer the two real race modes and reciprocal links',async({page})=>{
 for(const lang of ['de','en','es','fr']){
  await page.goto('/'+lang+'/jacktools-racer-modes/');await expect(page.locator('[data-mode]')).toHaveCount(2);
  await expect(page.locator('[data-mode=endless]')).toHaveAttribute('href','/'+lang+'/jacktools-racer/');
  await expect(page.locator('[data-mode=circuit]')).toHaveAttribute('href','/'+lang+'/jacktools-racer-circuits/');
  await expect(page.locator('html')).toHaveAttribute('lang',lang);await expect(page.locator('h1')).not.toBeEmpty();
  await page.locator('[data-mode=circuit]').click();
  await expect(page).toHaveURL('/'+lang+'/jacktools-racer-circuits/');
  await expect(page.locator('[data-track]')).toHaveCount(2);
  const label=circuitSelectionCopy[lang as Language].select+' →';
  await expect(page.locator('[data-track-start]')).toHaveText([label,label]);
  await expect(page.locator('[data-track=neon-ring] svg')).toBeVisible();
  await expect(page.locator('[data-track=neon-ring] [data-track-start]')).toHaveAttribute('href','/'+lang+'/jacktools-racer-circuit/');
  await expect(page.locator('html')).toHaveAttribute('lang',lang);
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href','https://games.jacktools.net/'+lang+'/jacktools-racer-circuits/');
  await expect(page.locator('#circuit-canvas')).toHaveCount(0);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
 }
});
test('circuit drives from sixth, supports pause countdown, settings, custom keys and its own leaderboard',async({page},info)=>{
 test.setTimeout(150000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));const tickets:any[]=[];
 await page.route('**/api/v1/games/racer/**',async route=>{
  const request=route.request();if(request.url().includes('/tickets/')){tickets.push(request.postDataJSON());await route.fulfill({json:{ticket:'c'.repeat(64)}});}
  else await route.fulfill({json:{entries:[{rank:1,points:21420000,distanceMm:10518694,checkpoints:3,elapsedMs:180000,isOwn:false}],ownRun:null}});
 });
 await page.goto('/de/jacktools-racer-circuit/');const shell=page.locator('#circuit-shell');await expect(shell).toHaveAttribute('data-state','ready',{timeout:45000});
 await expect(page.locator('#circuit-position')).toHaveText('6 / 8');await expect(page.locator('#circuit-map')).toHaveAttribute('data-opponents','7');expect(tickets).toHaveLength(0);
 await closeGameSettings(page);await page.locator('#circuit-start').click();await expect(shell).toHaveAttribute('data-state','countdown');await expect(shell).toHaveAttribute('data-state','running',{timeout:30000});
 await expect.poll(()=>tickets.length).toBe(1);expect(tickets[0].board).toEqual({game:'jacktools-racer',mode:'circuit',track:'neon-ring',ruleset:'neon-ring-v1'});
 if(info.project.name==='mobile'){
  const gas=page.locator('[data-race-touchpad]');await gas.scrollIntoViewIfNeeded();const bounds=await gas.boundingBox();await page.mouse.move(bounds!.x+bounds!.width/2,bounds!.y+bounds!.height*.12);await page.mouse.down();
  await expect.poll(async()=>Number(await page.locator('#circuit-speed').textContent()),{timeout:25000}).toBeGreaterThan(40);await page.mouse.up();await page.locator('#circuit-stage').focus();
 }else{
  await expect(page.locator('[data-race-touchpad]')).toBeHidden();
  await page.keyboard.down('ArrowUp');await expect.poll(async()=>Number(await page.locator('#circuit-speed').textContent()),{timeout:25000}).toBeGreaterThan(40);await page.keyboard.up('ArrowUp');
 }
 await page.locator('#circuit-stage').screenshot({path:info.outputPath('neon-ring-driving.png')});
 await page.keyboard.press('Space');await expect(shell).toHaveAttribute('data-state','paused');const distance=await shell.getAttribute('data-distance');await page.waitForTimeout(200);await expect(shell).toHaveAttribute('data-distance',distance!);
 await clickGameSetting(page,'#circuit-line');await expect(page.locator('#circuit-line')).toHaveAttribute('aria-pressed','false');
 await clickGameSetting(page,'#circuit-sound');await expect(page.locator('#circuit-sound')).not.toBeChecked();await expect(page.locator('#circuit-music')).toBeChecked();
 await page.locator('.circuit-menu details').first().locator('summary').click();await page.locator('[data-circuit-bind=gas]').click();await page.keyboard.press('KeyW');await expect(page.locator('[data-circuit-bind=gas] kbd')).toHaveText('W');
 await page.locator('#circuit-reset-keys').click();await expect(page.locator('[data-circuit-bind=gas] kbd')).toHaveText('↑');
 await page.locator('#circuit-board summary').click();await expect(page.locator('#circuit-board-list')).toContainText('3:00.000');
 await closeGameSettings(page);await page.locator('#circuit-start').click();await expect(shell).toHaveAttribute('data-state','countdown');await expect(shell).toHaveAttribute('data-distance',distance!);await expect(shell).toHaveAttribute('data-state','running',{timeout:30000});expect(tickets).toHaveLength(1);
 await page.keyboard.press('Space');await expect(shell).toHaveAttribute('data-state','paused');await expect(page.locator('#circuit-privacy')).toBeVisible();
 expect(errors).toEqual([]);await expect(page.locator('script[src*="googlesyndication"]')).toHaveCount(0);
});
