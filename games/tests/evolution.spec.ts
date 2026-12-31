import {clickGameSetting,closeGameSettings,openGameSettings,toggleGameSettings} from './game-settings';
import {test,expect} from './fixtures';
const KEY='jacktools.neon-racer.records.v1';
test('racing line is optional and session-only; local bests require their own opt-in and can be erased globally',async({page},info)=>{
 test.setTimeout(120000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('/de/jacktools-racer/');const shell=page.locator('#race-shell');await expect(shell).toHaveAttribute('data-state','ready',{timeout:30000});
 await expect(page.locator('#race-assist')).toBeVisible();expect(await page.evaluate(()=>Object.keys(localStorage).filter(key=>!key.startsWith('jacktools.games.')&&key!=='jacktools.racer.entry-confirmation.v1').length)).toBe(0);
 await toggleGameSettings(page);await expect(page.locator('#race-line')).toHaveAttribute('aria-pressed','true');
 await clickGameSetting(page,'#race-line');await expect(page.locator('#race-assist')).toBeHidden();
 await clickGameSetting(page,'#race-line');await expect(page.locator('#race-line')).toHaveAttribute('aria-pressed','true');await expect(page.locator('#race-assist')).toBeVisible();await expect(page.locator('#race-assist-speed')).toHaveText('350 km/h');await expect(page.locator('#race-assist')).toHaveAttribute('data-pace','accelerate');
 expect(await page.evaluate(()=>Object.keys(localStorage).filter(key=>!key.startsWith('jacktools.games.')&&key!=='jacktools.racer.entry-confirmation.v1').length)).toBe(0);await expect(page.locator('#race-records')).toHaveAttribute('aria-pressed','false');
 await clickGameSetting(page,'#race-records');await expect(page.locator('#race-records')).toHaveAttribute('aria-pressed','true');
 const data=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)!),KEY);expect(data.enabled).toBe(true);expect(data.best.points).toBe(0);expect(Object.keys(data).sort()).toEqual(['best','enabled','runs','version']);
 await clickGameSetting(page,'#race-line');await expect(page.locator('#race-assist')).toBeHidden();
 await page.reload();await expect(shell).toHaveAttribute('data-state','ready',{timeout:30000});await expect(page.locator('#race-assist')).toBeVisible();
 await toggleGameSettings(page);await expect(page.locator('#race-records')).toHaveAttribute('aria-pressed','true');await expect(page.locator('#race-personal-bests')).toBeVisible();
 await clickGameSetting(page,'#race-clear-records');await expect(page.locator('#race-records')).toHaveAttribute('aria-pressed','true');
 await closeGameSettings(page);await page.locator('#race-start').click();await expect(shell).toHaveAttribute('data-state','running',{timeout:30000});
 await page.locator('#race-stage').screenshot({path:info.outputPath('racing-line-and-objective.png')});await page.locator('#race-pause').click();
 const time=await shell.getAttribute('data-time-left');await openGameSettings(page);await clickGameSetting(page,'#race-line');await expect(shell).toHaveAttribute('data-time-left',time!);
 await page.locator('#privacy-open').click();await page.locator('#clear-storage').click();expect(await page.evaluate(key=>localStorage.getItem(key),KEY)).toBeNull();await expect(page.locator('#race-records')).toHaveAttribute('aria-pressed','false');
 expect(errors).toEqual([]);
});
test('blocked record storage fails gracefully without disabling the racing line or driving',async({page})=>{
 await page.addInitScript(()=>{Storage.prototype.setItem=()=>{throw new DOMException('Blocked','SecurityError');};});
 await page.goto('/en/jacktools-racer/');await expect(page.locator('#race-shell')).toHaveAttribute('data-state','ready',{timeout:30000});
 await toggleGameSettings(page);await clickGameSetting(page,'#race-records');await expect(page.locator('#race-records')).toHaveAttribute('aria-pressed','false');await expect(page.locator('#race-record-status')).toContainText('unavailable');
 await expect(page.locator('#race-line')).toHaveAttribute('aria-pressed','true');await expect(page.locator('#race-assist')).toBeVisible();await closeGameSettings(page);await page.locator('#race-start').click();await expect(page.locator('#race-shell')).toHaveAttribute('data-state',/countdown|running/);
});
test('coastal ambience, tunnel reverb and draft sounds respect the effects mute',async({page})=>{
 await page.goto('/en/');await page.mouse.click(1,1);
 const result=await page.evaluate(async()=>{
  const audioPath='/src/lib/race-audio.ts',enginePath='/src/lib/race-engine.ts',coursePath='/src/lib/race-course.ts';
  const {RaceAudio}=await import(audioPath),{createRace,emptyControls}=await import(enginePath),{biomeAt}=await import(coursePath);
  const audio=new RaceAudio();await audio.setEnabled(true);audio.setPlaying(true);
  const race=createRace(),input=emptyControls(),start=(biome:string)=>Array.from({length:9},(_,i)=>i*1200+600).find(s=>biomeAt(s)===biome)!;
  const internals=audio as unknown as {ctx:AudioContext;sea:GainNode;tunnelWet:GainNode};await internals.ctx.resume();
  race.distance=start('coast');audio.update(race,input);
  await new Promise(r=>setTimeout(r,1100));const sea=internals.sea.gain.value;
  race.distance=start('tunnel');audio.update(race,input);await new Promise(r=>setTimeout(r,600));const wet=internals.tunnelWet.gain.value;
  let voices=0;const original=internals.ctx.createBufferSource.bind(internals.ctx);internals.ctx.createBufferSource=()=>{voices++;return original();};
  race.draft.count++;audio.update(race,input);const draft=voices;
  await audio.setEnabled(false);
  // Both channels off suspend the context; render one muted block before inspecting AudioParam automation.
  await internals.ctx.resume();await new Promise(r=>setTimeout(r,50));const mutedWet=internals.tunnelWet.gain.value;race.draft.count++;audio.update(race,input);await audio.setEnabled(true);audio.update(race,input);const afterMute=voices;
  audio.dispose();return {sea,wet,mutedWet,draft,afterMute};
 });
 expect(result.sea).toBeGreaterThan(.001);expect(result.wet).toBeGreaterThan(.01);expect(result.mutedWet).toBe(0);expect(result.draft).toBe(1);expect(result.afterMute).toBe(1);
});
