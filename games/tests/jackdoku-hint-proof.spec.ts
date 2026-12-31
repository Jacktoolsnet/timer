import {test,expect} from './fixtures';
import {solutions,RUN_KEY} from '../src/lib/jackdoku-engine';
import {RED_HINT_BOARD} from './jackdoku-hint-fixture';

test('reported red hint shows missing candidates, explains the other free cell, and has aligned coordinates',async({page},info)=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.route('**/*',r=>['127.0.0.1','localhost'].includes(new URL(r.request().url()).hostname)?r.continue():r.abort());
 // Replay the exact visible screenshot as a puzzle. The real candidate solver,
 // explanation, rendering, application and undo paths remain unchanged.
 const solution=solutions(RED_HINT_BOARD,1)[0];expect(solution).toBeDefined();
 await page.route('**/src/lib/jackdoku-engine.ts*',async request=>{
  const response=await request.fetch(),source=await response.text();
  await request.fulfill({response,body:source.replace('export function createPuzzle(','function originalCreatePuzzle(')+`\nexport function createPuzzle(difficulty,seed){return {difficulty,seed,givens:${JSON.stringify(RED_HINT_BOARD)},solution:${JSON.stringify(solution)}};}\n`});
 });
 await page.addInitScript(()=>localStorage.setItem('jacktools.jackdoku.settings.v1',JSON.stringify({mode:'colors',sound:false,music:false})));
 await page.goto('/de/jackdoku/');
 await expect(page.locator('#jackdoku-shell')).toHaveAttribute('data-state','ready');
 await page.locator('#doku-start').click();await expect(page.locator('#jackdoku-shell')).toHaveAttribute('data-state','playing');
 const saved=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)!),RUN_KEY),before=await saved();
 await page.locator('#doku-hint').click();
 await expect(page.locator('.doku-hint-cell.target')).toHaveAttribute('data-hint-cell','12');
 await expect(page.locator('.doku-hint-cell.target')).toHaveText('?');
 await expect(page.locator('.doku-hint-evidence p')).toHaveText([
  'In Zeile 2 fehlen noch: Orange, Grün, Rot.',
  'In Spalte 4 fehlen noch: Blau, Orange, Grün, Rot.',
  'In Block 2 fehlen noch: Rosa, Rot.',
  'Rot ist auch bei Zeile 1, Spalte 6 noch ein Kandidat. Entscheidend ist aber das markierte Feld: Hier passt kein anderes Element. Würde Rot woanders im Block stehen, bliebe dieses Feld ohne möglichen Wert.',
  'Für das markierte Feld bleibt: Rot.',
 ]);
 await expect(page.locator('#doku-hint-place')).toHaveText('Trage Rot in Zeile 2, Spalte 4 ein.');
 await expect(page.locator('[data-hint-column]')).toHaveText(['1','2','3','4','5','6','7','8','9']);
 await expect(page.locator('[data-hint-row]')).toHaveText(['1','2','3','4','5','6','7','8','9']);
 await expect(page.locator('[data-hint-row][data-active=true]')).toHaveText('2');
 await expect(page.locator('[data-hint-column][data-active=true]')).toHaveText('4');
 const center=async(selector:string)=>{const box=(await page.locator(selector).boundingBox())!;return {x:box.x+box.width/2,y:box.y+box.height/2};};
 for(const width of [info.project.use.viewport!.width,320]){
  await page.setViewportSize({width,height:844});
  for(let n=1;n<=9;n++){
   const column=await center(`[data-hint-column="${n}"]`),top=await center(`[data-hint-cell="${n-1}"]`);
   const row=await center(`[data-hint-row="${n}"]`),left=await center(`[data-hint-cell="${(n-1)*9}"]`);
   expect(Math.abs(column.x-top.x)).toBeLessThan(1);expect(Math.abs(row.y-left.y)).toBeLessThan(1);
  }
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  if(width>650){
   const heading=(await page.locator('.doku-hint-heading').boundingBox())!,icon=(await page.locator('.doku-hint-emblem').boundingBox())!;
   expect(icon.x-heading.x).toBeGreaterThanOrEqual(12);
  }
  await page.locator('#doku-hint-title').scrollIntoViewIfNeeded();
  await page.screenshot({path:info.outputPath(`red-hint-coordinates-${width}.png`)});
 }
 const preview=await saved();for(const key of ['values','notes','history'])expect(preview[key]).toEqual(before[key]);
 await page.locator('#doku-hint-back').click();expect((await saved()).values).toEqual(before.values);
 await page.locator('#doku-hint').click();await page.locator('#doku-apply-hint').click();
 const after=await saved();expect(after.values[12]).toBe(8);expect(after.values[5]).toBe(0);
 expect(after.values.filter(Boolean).length).toBe(before.values.filter(Boolean).length+1);
 await page.locator('#doku-undo').click();expect((await saved()).values).toEqual(before.values);
});
