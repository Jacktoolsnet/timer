import {test,expect} from '@playwright/test';
for(const encounter of ['pincer','command'] as const)test('special '+encounter+' wave renders and plays in the cockpit',async({page},info)=>{
 test.setTimeout(120000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/api/v1/games/invaders/**',r=>r.fulfill({json:r.request().url().includes('/tickets/')?{ticket:'a'.repeat(64)}:{entries:[],ownRun:null}}));
 await page.route('**/src/lib/classic-invaders-engine.ts*',async route=>{
  const response=await route.fetch(),source=await response.text(),body=source.replace('export function newClassic(', 'function specialOriginalNew(');expect(body).not.toBe(source);
  await route.fulfill({response,body:body+`\nexport function newClassic(seed){const s=specialOriginalNew(seed);s.wave=${encounter==='pincer'?3:5};s.phase='wave-clear';s.waveDelay=.001;stepClassic(s,{move:0,fire:false},.01);s.phase='ready';s.march=99;s.enemyFire=999;s.ufoDelay=999;s.shields=[];${encounter==='command'?"s.aliens=s.aliens.filter(a=>a.commander);s.aliens[0].x=-.82;":''}return s;}\n`});
 });
 await page.goto('/de/jackinvaders/');for(const name of ['age','terms','privacy'])await page.locator('#invaders-entry input[name='+name+']').check();await page.locator('#invaders-confirm').click();
 const shell=page.locator('#classic-shell');await expect(shell).toHaveAttribute('data-state','ready',{timeout:45000});await page.locator('#classic-start').click();await expect(shell).toHaveAttribute('data-state','playing');
 await expect(shell).toHaveAttribute('data-special-wave',encounter);await expect(page.locator('#classic-status')).toContainText(encounter==='pincer'?'Zangenformation':'Kommandoschiff');
 await page.locator('#classic-stage').screenshot({path:info.outputPath(encounter+'.png')});
 // The status must fit alongside the remaining-enemy count, even on mobile.
 const fits=await page.locator('.classic-formation-status').evaluate(el=>el.scrollWidth<=el.clientWidth);expect(fits).toBe(true);
 if(encounter==='command'){
  await expect(shell).toHaveAttribute('data-command-hp','6');await page.locator('#classic-stage').focus();await page.keyboard.down('Space');
  await expect(shell).toHaveAttribute('data-command-hp','0',{timeout:30000});await page.keyboard.up('Space');await expect(shell).toHaveAttribute('data-kills','1');
 }
 await page.locator('#classic-pause').click();expect(errors).toEqual([]);
});
