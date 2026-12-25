import {test,expect} from '@playwright/test';
test('a belt-driven crate triggers the sideways impact and loss menu',async({page},info)=>{
 test.setTimeout(120000);if(info.project.name==='desktop')await page.setViewportSize({width:1024,height:700});
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',r=>['127.0.0.1','localhost'].includes(new URL(r.request().url()).hostname)?r.continue():r.abort());
 await page.route('**/src/lib/robby-engine.ts*',async r=>{
  const response=await r.fetch(),source=await response.text();
  await r.fulfill({response,body:source.replace(/export function robbyLevelRows\(/,'function originalLevelRows(')+`\nexport function robbyLevelRows(level=0){return level===0?Array.from({length:11},(_,y)=>y===4?'###C############':y===5?'#..>R.........E#':'################'):originalLevelRows(level);}\n`});
 });
 await page.goto('/de/jacktools-robby-quest/');const shell=page.locator('#robby-shell');await expect(shell).toHaveAttribute('data-state','ready',{timeout:45000});
 for(const i of await page.locator('#robby-entry input').all())await i.check();await page.locator('#robby-entry-confirm').click();
 await page.locator('#robby-sound').uncheck();await page.locator('#robby-music').uncheck();await page.locator('#robby-start').click();
 await expect(shell).toHaveAttribute('data-state','impact',{timeout:45000});
 await expect(page.locator('#robby-view')).toHaveAttribute('data-impact-pose','crushed');
 await expect(shell).toHaveAttribute('data-state','lost',{timeout:30000});expect(errors).toEqual([]);
});
