import {test,expect} from './fixtures';
import {copy} from '../src/lib/copy';
import {circuitCopy} from '../src/lib/circuit-copy';

test('Racer menus omit the ready headline and safety block in all languages while retaining an accessible name',async({page})=>{
 await page.route('**/src/scripts/racer.ts*',r=>r.abort());await page.route('**/src/scripts/circuit.ts*',r=>r.abort());
 for(const lang of ['de','en','es','fr'] as const)for(const route of ['jacktools-racer','jacktools-racer-circuit','jacktools-racer-speedway']){
  await page.goto('/'+lang+'/'+route+'/',{waitUntil:'domcontentloaded'});
  const endless=route==='jacktools-racer',title=page.locator(endless?'#race-overlay-title':'#circuit-title');
  await expect(title).toBeHidden();await expect(page.locator('.race-overlay [data-game-start-notice]')).toHaveCount(0);
  await expect(page.locator('.race-overlay-card')).toHaveAccessibleName(endless?copy(lang).ready:circuitCopy[lang].ready);
  await expect(page.locator('.race-menu-brand')).toBeVisible();
 }
});
