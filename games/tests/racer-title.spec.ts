import {test,expect} from '@playwright/test';
test('Racer titles have no adjacent artwork on selection and game pages',async({page})=>{
 await page.route('**/*',r=>['127.0.0.1','localhost'].includes(new URL(r.request().url()).hostname)?r.continue():r.abort());
 for(const path of ['','jacktools-racer-modes/','jacktools-racer-circuits/','jacktools-racer/','jacktools-racer-circuit/','jacktools-racer-speedway/']){
  await page.goto('/de/'+path);
  const brand=page.locator('.racer-brand');
  expect(await brand.count()).toBeGreaterThan(0);
  await expect(brand.locator('img,svg')).toHaveCount(0);
  for(const name of await brand.all())await expect(name).toHaveAttribute('aria-label','JackTools Racer');
 }
});
