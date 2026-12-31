import {clickGameSetting,toggleGameSettings} from './game-settings';
import {test,expect} from './fixtures';
test('driving story and personal bests share the result tiles, remain responsive and respect record opt-out',async({page},info)=>{
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>localStorage.setItem('jacktools.neon-racer.records.v1',JSON.stringify({version:1,enabled:true,runs:2,best:{distance:12500,points:12345,nearMisses:4,combo:5,maxSpeed:410,missions:3}})));
 await page.goto('/de/jacktools-racer/');await expect(page.locator('#race-shell')).toHaveAttribute('data-state','ready',{timeout:30000});
 await page.locator('#race-driving-story summary').click();await page.locator('#race-personal-bests summary').click();
 await expect(page.locator('#race-driving-story .race-results>div')).toHaveCount(5);await expect(page.locator('#race-best-values>div')).toHaveCount(6);
 await expect(page.locator('#race-best-points')).toHaveText('12.345');await expect(page.locator('#race-best-distance')).toHaveText('12.50 km');await expect(page.locator('#race-best-combo')).toHaveText('×5');await expect(page.locator('#race-best-missions')).toHaveText('3');await expect(page.locator('#race-best-near')).toHaveText('4');await expect(page.locator('#race-best-speed')).toHaveText('410 km/h');
 const style=await page.evaluate(()=>{
  const css=(selector:string)=>getComputedStyle(document.querySelector(selector)!);
  return {resultBg:css('#race-results>div').backgroundColor,storyBg:css('.race-story>div').backgroundColor,bestBg:css('#race-best-values>div').backgroundColor,resultInk:css('#race-results dd').color,storyInk:css('.race-story dd').color,bestInk:css('#race-best-values dd').color,columns:css('#race-best-values').gridTemplateColumns.split(' ').length,overflow:[...document.querySelectorAll('.race-stats-section .race-results')].some(el=>el.scrollWidth>el.clientWidth+1)};
 });
 expect(style.storyBg).toBe(style.resultBg);expect(style.bestBg).toBe(style.resultBg);expect(style.storyInk).toBe(style.resultInk);expect(style.bestInk).toBe(style.resultInk);expect(style.columns).toBe(info.project.name==='mobile'?2:3);expect(style.overflow).toBe(false);
 await page.locator('#race-driving-story').screenshot({path:info.outputPath('driving-story-tiles.png')});await page.locator('#race-personal-bests').screenshot({path:info.outputPath('personal-best-tiles.png')});
 await toggleGameSettings(page);await clickGameSetting(page,'#race-records');await expect(page.locator('#race-personal-bests')).toBeHidden();expect(await page.evaluate(()=>localStorage.getItem('jacktools.neon-racer.records.v1'))).toBeNull();expect(errors).toEqual([]);
});
