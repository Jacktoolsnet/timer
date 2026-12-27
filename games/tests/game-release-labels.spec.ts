import {test,expect} from '@playwright/test';
import {copy} from '../src/lib/copy';
import {invadersCopy} from '../src/lib/invaders-copy';

test.use({javaScriptEnabled:false});
test.beforeEach(async({page})=>{
 await page.route('**/*',route=>['127.0.0.1','localhost'].includes(new URL(route.request().url()).hostname)?route.continue():route.abort());
});
for(const lang of ['de','en','es','fr'] as const){
 test(`${lang}: release labels are absent from game cards, games, info and documents`,async({page})=>{
  await page.goto(`/${lang}/`);
  for(const name of ['JackInvaders','JackTools Robby Quest']){
   const card=page.getByRole('article',{name,exact:true});
   expect(await card.innerText()).not.toMatch(/prototyp|prototipo/i);
  }
  await expect(page.getByRole('article',{name:'JackInvaders',exact:true}).locator('.game-launch')).toHaveText(invadersCopy[lang].play);
  await expect(page.getByRole('article',{name:'JackTools Racer',exact:true})).toContainText(copy(lang).stage);
  for(const game of ['jackinvaders','jacktools-robby-quest'])for(const suffix of ['','-info','-privacy','-terms','-usage']){
   await page.goto(`/${lang}/${game}${suffix}/`);
   expect(await page.locator('main').innerText(),`${lang}/${game}${suffix}`).not.toMatch(/prototyp|prototipo/i);
   for(const alt of await page.locator('main img').evaluateAll(images=>images.map(img=>img.getAttribute('alt')||'')))expect(alt).not.toMatch(/prototyp|prototipo/i);
  }
 });
}
