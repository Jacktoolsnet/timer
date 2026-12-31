import {clickGameSetting,closeGameSettings,toggleGameSettings} from './game-settings';
import {test,expect} from './fixtures';
test('countdown and clock pause, timeout shows results, restart resets the run',async({page},testInfo)=>{
 test.skip(testInfo.project.name==='mobile','Desktop lifecycle test; touch driving is covered separately.');test.setTimeout(240000); // Software WebGL, including both mirrors, advances fewer frames per wall-clock second.
 await page.addInitScript(()=>{
  const native=window.requestAnimationFrame.bind(window);let offset=0;
  window.requestAnimationFrame=callback=>native(now=>{if((window as unknown as {fastCheckpointClock?:boolean}).fastCheckpointClock)offset+=250;callback(now+offset);});
 });
 const errors:string[]=[];page.on('pageerror',error=>errors.push(error.message));page.on('console',message=>{if(message.type()==='error')errors.push(message.text());});
 await page.route('**/api/v1/games/racer/**',async route=>{
  const path=new URL(route.request().url()).pathname;
  if(path.endsWith('/tickets/'))await route.fulfill({status:201,json:{ticket:'a'.repeat(64)}});
  else if(path.endsWith('/preview/'))await route.fulfill({json:{rank:1,entries:[{rank:1,points:0,distanceMm:0,isOwn:true}]}});
  else await route.fulfill({json:{entries:[],ownRun:null}});
 });
 const shell=page.locator('#race-shell');
 await page.goto('/de/jacktools-racer/');await expect(shell).toHaveAttribute('data-state','ready',{timeout:30000});
 await closeGameSettings(page);await page.locator('#race-start').click();await expect(shell).toHaveAttribute('data-state','countdown');
 await page.keyboard.down('ArrowUp');await page.waitForTimeout(450);await page.locator('#race-pause').click();await page.keyboard.up('ArrowUp');
 await expect(shell).toHaveAttribute('data-state','paused');await expect(page.locator('#race-speed')).toHaveText('0');await expect(page.locator('#race-distance')).toHaveText('0.00 km');
 const countdownTime=await shell.getAttribute('data-time-left');await page.waitForTimeout(650);await expect(shell).toHaveAttribute('data-time-left',countdownTime!);
 await closeGameSettings(page);await page.locator('#race-start').click();await expect(shell).toHaveAttribute('data-state','running',{timeout:30000});
 await page.locator('#race-pause').click();const frozenTime=await shell.getAttribute('data-time-left');await page.waitForTimeout(650);await expect(shell).toHaveAttribute('data-time-left',frozenTime!);
 await closeGameSettings(page);await page.locator('#race-start').click();
 await page.evaluate(()=>(window as unknown as {fastCheckpointClock:boolean}).fastCheckpointClock=true);
 await expect(shell).toHaveAttribute('data-state','finished',{timeout:180000});
 await expect(page.locator('#race-rank-dialog')).toBeVisible();await page.locator('#race-rank-cancel').click();
 await expect(page.locator('#race-time')).toHaveText('0 s');await expect(page.locator('#race-results')).toBeVisible();await expect(page.locator('#race-result-points')).toHaveText('0');await expect(page.locator('#race-result-near')).toHaveText('0');await expect(page.locator('#race-result-combo')).toHaveText('×1');await expect(page.locator('#race-run-note')).toBeVisible();await expect(page.locator('#race-result-checkpoints')).toHaveText('0');await expect(page.locator('#race-pause')).toBeDisabled();
 await toggleGameSettings(page);await clickGameSetting(page,'#race-records');
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('jacktools.neon-racer.records.v1')!).runs)).toBe(1);
 await clickGameSetting(page,'#race-records');expect(await page.evaluate(()=>localStorage.getItem('jacktools.neon-racer.records.v1'))).toBeNull();
 const finalDistance=await page.locator('#race-distance').textContent();await page.waitForTimeout(400);await expect(page.locator('#race-distance')).toHaveText(finalDistance!);
 await page.screenshot({path:testInfo.outputPath('checkpoint-results.png'),fullPage:true});
 await closeGameSettings(page);await page.locator('#race-start').click();await page.evaluate(()=>(window as unknown as {fastCheckpointClock:boolean}).fastCheckpointClock=false);
 await expect(shell).toHaveAttribute('data-state','countdown');await expect(page.locator('#race-time')).toHaveText('45 s');await expect(page.locator('#race-results')).toBeHidden();expect(errors).toEqual([]);
});

test('HUD groups instruments on the left and shows a live track radar on the right',async({page},testInfo)=>{
 test.setTimeout(120000); // Software WebGL screenshots can be slow on CI.
 const errors:string[]=[];page.on('pageerror',error=>errors.push(error.message));
 await page.goto('/de/jacktools-racer/');
 const shell=page.locator('#race-shell');
 await expect(shell).toHaveAttribute('data-state','ready',{timeout:30000});
 const panel=page.locator('.race-instruments'),radar=page.locator('#race-radar');
 await expect(page.locator('#race-remaining')).toHaveText('1500 m');
 await expect(page.locator('#race-time')).toHaveText('45 s');
 await expect(panel.locator('#race-distance')).toBeVisible();
 await expect(panel.locator('#race-distance')).toHaveText('0.00 km');
 await expect(panel.locator('#race-time')).toBeVisible();
 await expect(radar).toBeVisible();
 await expect(radar).toHaveAttribute('data-checkpoint','1500');
 await expect(radar).toHaveAttribute('data-opponents','9');
 const left=await panel.boundingBox(),right=await page.locator('.race-radar').boundingBox();
 expect(left!.x+left!.width).toBeLessThan(right!.x);
 const stage=await page.locator('#race-stage').boundingBox();
 expect(left!.y-stage!.y).toBeGreaterThanOrEqual(36);
 expect(Math.abs(left!.y-right!.y)).toBeLessThan(1);
 await expect(page.locator('#race-progress')).toHaveCount(0);
 await expect(page.locator('#race-feedback')).toHaveCount(0);
 const initialMap=await radar.evaluate(el=>(el as HTMLCanvasElement).toDataURL());
 await closeGameSettings(page);await page.locator('#race-start').click();
 await expect(shell).toHaveAttribute('data-state','running',{timeout:30000});
 await expect(page.locator('#race-countdown')).toBeHidden({timeout:15000});
 await expect(page.locator('#race-time')).not.toHaveText('45 s');
 await expect(page.locator('#race-time')).toHaveText(/^\d+ s$/);
 await expect(page.locator('#race-overlay')).toBeHidden();
 await expect.poll(()=>radar.evaluate(el=>(el as HTMLCanvasElement).toDataURL())).not.toBe(initialMap);
 await page.locator('#race-stage').screenshot({path:testInfo.outputPath('radar-hud.png')});
 await page.locator('#race-pause').click();
 const frozen=await page.locator('#race-time').textContent(),frozenMap=await radar.evaluate(el=>(el as HTMLCanvasElement).toDataURL());
 await page.waitForTimeout(350);
 await expect(page.locator('#race-time')).toHaveText(frozen!);
 expect(await radar.evaluate(el=>(el as HTMLCanvasElement).toDataURL())).toBe(frozenMap);
 if(testInfo.project.name==='desktop'){
  await page.locator('#race-hud-fullscreen').click();
  await expect.poll(()=>page.evaluate(()=>document.fullscreenElement?.id)).toBe('race-shell');
  const fullscreenPanel=await panel.boundingBox(),fullscreenStage=await page.locator('#race-stage').boundingBox();
  expect(fullscreenPanel!.y-fullscreenStage!.y).toBeCloseTo(22,0);
  await page.evaluate(()=>document.exitFullscreen());
 }
 expect(errors).toEqual([]);
});
