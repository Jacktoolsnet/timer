import {test,expect} from '@playwright/test';
import {gameInformationCopy} from '../src/lib/game-information-copy';

test.use({javaScriptEnabled:false});
test('Invaders notices are age-neutral, game-specific and readable in all languages',async({page})=>{
 for(const lang of ['de','en','es','fr'] as const){
  await page.goto('/'+lang+'/jackinvaders/');
  await expect(page.locator('#classic-review')).toHaveText(gameInformationCopy[lang].manage);
  const nav=page.locator('#invaders-entry nav');
  for(const kind of ['privacy','terms','usage'])await expect(nav.locator(`a[href="/${lang}/jackinvaders-${kind}/"]`)).toHaveCount(1);
  for(const kind of ['privacy','terms','usage']){
   await page.goto(`/${lang}/jackinvaders-${kind}/`);await expect(page.locator('article')).toBeVisible();
   await expect(page.locator('article')).not.toContainText(/(?:ab|aged|de|moins) 18|adults|adultes|mayores de 18/);
   await page.emulateMedia({media:'print'});await expect(page.locator('h1')).toBeVisible();await expect(page.locator('.site-header')).toBeHidden();await page.emulateMedia({media:'screen'});
  }
 }
});
