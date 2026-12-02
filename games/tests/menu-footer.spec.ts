import {test,expect} from './fixtures';
test('both race menus have matching aligned privacy/mode actions without overflow, including long translations',async({page},info)=>{
 test.setTimeout(150000);
 for(const lang of ['de','fr'])for(const [route,prefix] of [['jacktools-racer','race'],['jacktools-racer-circuit','circuit']] as const){
  await page.goto('/'+lang+'/'+route+'/');await expect(page.locator('#'+prefix+'-shell')).toHaveAttribute('data-state','ready',{timeout:45000});
  const footer=page.locator('.race-menu-footer'),privacy=page.locator('#'+prefix+'-privacy'),modes=page.locator('#'+prefix+'-change-mode');
  await footer.scrollIntoViewIfNeeded();await expect(privacy).toBeVisible();await expect(modes).toBeVisible();
  await expect(privacy).toHaveAttribute('aria-controls','race-entry-dialog');await expect(modes).toHaveAttribute('href','/'+lang+'/jacktools-racer-modes/');
  expect(await footer.locator(':scope > .race-menu-button .race-icon').count()).toBe(prefix==='circuit'?4:3);
  if(prefix==='circuit'){
   const track=page.locator('#circuit-change-track');await expect(track).toBeVisible();
   await expect(track).toHaveAttribute('href','/'+lang+'/jacktools-racer-circuits/');
   const c=(await track.boundingBox())!;expect(c.y).toBeLessThan((await privacy.boundingBox())!.y);
  }else await expect(page.locator('#circuit-change-track')).toHaveCount(0);
  const a=(await privacy.boundingBox())!,b=(await modes.boundingBox())!;
  expect(Math.abs(a.width-b.width)).toBeLessThan(1);
  if(info.project.name==='mobile'){expect(Math.abs(a.x-b.x)).toBeLessThan(1);expect(b.y).toBeGreaterThanOrEqual(a.y+a.height+6);}
  else{expect(Math.abs(a.y-b.y)).toBeLessThan(1);expect(Math.abs(a.height-b.height)).toBeLessThan(1);expect(b.x).toBeGreaterThanOrEqual(a.x+a.width+6);}
  expect(await footer.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
  if(lang==='de')await footer.screenshot({path:info.outputPath(prefix+'-menu-footer.png')});
 }
 await page.locator('#circuit-change-track').click();await expect(page).toHaveURL(/\/fr\/jacktools-racer-circuits\/$/);
 await expect(page.locator('[data-track=neon-ring]')).toBeVisible();
 await page.locator('[data-track=neon-ring] [data-track-start]').click();await expect(page.locator('#circuit-shell')).toHaveAttribute('data-state','ready',{timeout:45000});
 await page.locator('#circuit-change-mode').click();await expect(page).toHaveURL(/\/fr\/jacktools-racer-modes\/$/);
});
