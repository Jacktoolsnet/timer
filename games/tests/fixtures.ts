import {test as base,expect} from '@playwright/test';
import {GAME_CONFIRMATION_KEYS,GAME_CONFIRMATION_REVISION} from '../src/lib/game-confirmations';
/** Gameplay tests begin with explicit, current confirmations. Dedicated entry
 * tests use Playwright directly to exercise the real first-visit/revocation UI.
 * Seed once per browser tab, never recreate a marker deleted by a test. */
export const test=base.extend({
 page:async({page},use)=>{
  await page.addInitScript(({keys,revision})=>{
   try{
    const seeded='jacktools.test.confirmations-seeded';if(sessionStorage.getItem(seeded))return;
    for(const key of keys)if(localStorage.getItem(key)===null)localStorage.setItem(key,JSON.stringify({revision,privacy:true,terms:true}));
    sessionStorage.setItem(seeded,'yes');
   }catch{/* Tests that block storage must confirm through the UI themselves. */}
  },{keys:Object.values(GAME_CONFIRMATION_KEYS),revision:GAME_CONFIRMATION_REVISION});
  await use(page);
 },
});
export {expect};
export type {Page} from '@playwright/test';
