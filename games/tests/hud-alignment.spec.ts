import {test,expect} from './fixtures';
test('HUD distances and seconds retain their right edge when digit counts change',async({page})=>{
 await page.route('**/api/v1/games/racer/**',route=>route.fulfill({status:503,json:{error:'racer_disabled'}}));
 await page.goto('/de/jacktools-racer/');
 await expect(page.locator('#race-shell')).toHaveAttribute('data-state','ready',{timeout:30000});
 const measured=await page.evaluate(()=>{
  const panel=document.querySelector('.race-instruments')!,width=panel.getBoundingClientRect().width;
  return ['race-remaining','race-time','race-distance'].map(id=>{
   const el=document.getElementById(id)!,style=getComputedStyle(el),original=el.textContent;
   const range=document.createRange();range.selectNodeContents(el);const before=range.getBoundingClientRect().right;
   el.textContent=id==='race-time'?'9 s':id==='race-distance'?'10.00 km':'999 m';
   range.selectNodeContents(el);const after=range.getBoundingClientRect().right,afterWidth=panel.getBoundingClientRect().width;
   el.textContent=original;
   return {alignment:style.textAlign,numerals:style.fontVariantNumeric,delta:Math.abs(after-before),widthDelta:Math.abs(width-afterWidth)};
  });
 });
 for(const value of measured){expect(value.alignment).toBe('right');expect(value.numerals).toContain('tabular-nums');expect(value.delta).toBeLessThan(1);expect(value.widthDelta).toBeLessThan(1);}
});
