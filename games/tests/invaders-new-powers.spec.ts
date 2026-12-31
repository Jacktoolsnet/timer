import {test,expect} from './fixtures';
for(const kind of ['rapid','laser','split'] as const)test('new '+kind+' supply works with actual firing and has a visible timer',async({page},info)=>{
 test.setTimeout(120000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/api/v1/games/invaders/**',r=>r.fulfill({json:r.request().url().includes('/tickets/')?{ticket:'a'.repeat(64)}:{entries:[],ownRun:null}}));
 await page.route('**/src/lib/classic-invaders-engine.ts*',async route=>{
  const response=await route.fetch(),source=await response.text();let body=source.replace('export function newClassic(', 'function newPowerOriginalNew(');expect(body).not.toBe(source);
  if(kind==='split')body=body.replace('export function stepClassic(', 'function newPowerOriginalStep(');
  body+=`\nexport function newClassic(seed){const s=newPowerOriginalNew(seed);s.march=s.enemyFire=s.ufoDelay=999;s.shields=[];s.powerDropMade=true;s.pickups=[{id:8888,kind:'${kind}',x:0,z:16.5}];s.aliens=[{id:999,col:7,row:0,x:10,z:-18,hp:1,value:30}];${kind==='laser'?"s.aliens.push(...[0,1,2,3].map(row=>({id:900+row,col:0,row,x:0,z:-18+row*3.1,hp:row===0?2:1,value:row===0?30:10})));":kind==='split'?"s.aliens.push(...[-4,0,4].map((x,i)=>({id:900+i,col:i,row:2,x,z:0,hp:1,value:10})));":''}return s;}\n`;
  if(kind==='split')body+=`export function stepClassic(s,input,dt){if(s.splitLinks.length)return;return newPowerOriginalStep(s,input,dt);}\n`;
  await route.fulfill({response,body});
 });
 await page.goto('/de/jackinvaders/');await expect(page.locator('#invaders-entry')).toBeHidden();
 const shell=page.locator('#classic-shell'),canvas=page.locator('#classic-canvas');await expect(shell).toHaveAttribute('data-state','ready',{timeout:45000});await page.locator('[data-game-settings-open]').click();await page.locator('#game-audio-settings #classic-auto').check();await page.locator('#game-audio-settings .game-audio-done').click();await page.locator('#classic-start').click();await expect(shell).toHaveAttribute('data-state','playing');
 await expect(shell).toHaveAttribute('data-power-collected','1');await expect(page.locator('[data-power='+kind+']')).toBeVisible();await expect(page.locator('[data-power='+kind+'] [data-power-time]')).toContainText('s');
 if(kind==='rapid')await expect.poll(async()=>Number(await shell.getAttribute('data-shots'))).toBeGreaterThan(3);
 if(kind==='laser'){await expect(canvas).toHaveAttribute('data-continuous-laser','true');await expect(shell).toHaveAttribute('data-kills','4');}
 if(kind==='split'){await expect(canvas).toHaveAttribute('data-split-links','2');await expect(shell).toHaveAttribute('data-kills','3');await expect(page.locator('#classic-score')).toHaveText('000030');}
 await page.locator('#classic-stage').screenshot({path:info.outputPath(kind+'.png')});
 await page.locator('#classic-pause').click();const attr='data-'+kind+'-time',remaining=await shell.getAttribute(attr);await page.waitForTimeout(300);await expect(shell).toHaveAttribute(attr,remaining!);
 if(kind==='laser'){await page.locator('#classic-start').click();await expect(shell).toHaveAttribute(attr,'0',{timeout:30000});await expect(canvas).toHaveAttribute('data-continuous-laser','false');await expect(page.locator('[data-power=laser]')).toBeHidden();await page.locator('#classic-pause').click();}
 expect(errors).toEqual([]);
});
