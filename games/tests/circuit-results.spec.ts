import {test,expect} from './fixtures';
test('race classification has podium ranks, own-row emphasis, aligned times and honest unfinished rows in every language',async({page},info)=>{
 test.setTimeout(150000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 for(const lang of ['de','en','es','fr']){
  await page.goto('/'+lang+'/jacktools-racer-circuit/');await expect(page.locator('#circuit-shell')).toHaveAttribute('data-state','ready',{timeout:45000});
  const labels=await page.evaluate(async(lang)=>{
   const runPath='/src/lib/circuit-run.ts',resultPath='/src/lib/circuit-results.ts';const {createCircuitRun}=await import(runPath),{renderCircuitClassification}=await import(resultPath);
   const run=createCircuitRun();run.cars.forEach((c:any,i:number)=>{c.finishTime=i<4?180+i*3.125:null;c.completed=i<4?3:2;c.lapTimes=i<4?[61,60,59+i]:[62,63];c.distance=9000-i;});
   run.player.finishTime=188;run.player.completed=3;run.player.lapTimes=[64,60,58];
   const t=JSON.parse(document.querySelector<HTMLElement>('#circuit-shell')!.dataset.copy!);
   renderCircuitClassification(document.querySelector('#circuit-classification')!,run,t,lang);document.querySelector<HTMLElement>('#circuit-result')!.hidden=false;
   return {you:t.you,pending:t.pending,winner:t.winner};
  },lang);
  const table=page.locator('.circuit-classification');await table.scrollIntoViewIfNeeded();await expect(table).toBeVisible();
  await expect(table.locator('tbody tr')).toHaveCount(8);await expect(table.locator('[data-podium]')).toHaveCount(3);await expect(table.locator('[data-player=true]')).toHaveCount(1);
  await expect(table.locator('[data-player=true] .classification-position')).toHaveText('4');await expect(table.locator('[data-player=true] strong')).toHaveText(labels.you);await expect(table.locator('[data-player=true] .classification-fastest')).toContainText('0:58.000');
  await expect(table.locator('.classification-winner')).toHaveText(labels.winner);await expect(table.locator('[data-finished=false] .classification-time').first()).toHaveText(labels.pending);
  await expect(table.locator('[data-finished=false] .classification-gap').first()).toHaveText('—');
  expect(await table.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
  const own=table.locator('[data-player=true]');expect(await own.locator('.classification-time').evaluate(el=>getComputedStyle(el).textAlign)).toBe('right');
  if(lang==='de')await table.screenshot({path:info.outputPath('race-classification.png')});
 }
 expect(errors).toEqual([]);
});
