import {test,expect} from '@playwright/test';
import {LEGACY_GAME_ENTRY_KEYS} from '../src/lib/game-entry-migration';
import {GAME_CONFIRMATION_KEYS,GAME_CONFIRMATION_REVISION,GAME_CONFIRMATIONS_CLEARED} from '../src/lib/game-confirmations';
import {gameInformationCopy,gameConfirmationCopy} from '../src/lib/game-information-copy';

const games=[
 {route:'jacktools-racer',prefix:'race',game:'racer',entry:'#race-entry-dialog',review:'#race-privacy',close:'#race-entry-confirm'},
 {route:'jacktools-racer-circuit',prefix:'circuit',game:'racer',entry:'#race-entry-dialog',review:'#circuit-privacy',close:'#race-entry-confirm'},
 {route:'jacktools-racer-speedway',prefix:'circuit',game:'racer',entry:'#race-entry-dialog',review:'#circuit-privacy',close:'#race-entry-confirm'},
 {route:'jackinvaders',prefix:'classic',game:'invaders',entry:'#invaders-entry',review:'#classic-review',close:'#invaders-confirm'},
 {route:'jacktools-robby-quest',prefix:'robby',game:'robby',entry:'#robby-entry',review:'#robby-review',close:'#robby-entry-confirm'},
 {route:'jackdoku',prefix:'doku',game:'doku',entry:'#doku-entry',review:'#doku-privacy',close:'#doku-confirm'},
] as const;
test.beforeEach(async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.addInitScript(()=>Object.defineProperty(window,'devicePixelRatio',{get:()=>.1}));
 await page.route('**/*',r=>['127.0.0.1','localhost'].includes(new URL(r.request().url()).hostname)?r.continue():r.abort());
 await page.route('**/api/v1/games/**',r=>r.fulfill({status:503,json:{error:'unavailable'}}));
});
for(const game of games)test(`${game.route}: both switches required, remembered, revocable and not bypassed by Escape`,async({page},info)=>{
 test.setTimeout(240000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript((keys:readonly string[])=>{for(const key of keys)localStorage.setItem(key,'old-confirmation');},[...LEGACY_GAME_ENTRY_KEYS]);
 await page.goto('/de/'+game.route+'/');const shell=page.locator('#'+(game.prefix==='doku'?'jackdoku':game.prefix)+'-shell'),dialog=page.locator(game.entry);
 await expect(shell).toHaveAttribute('data-state','ready',{timeout:60000});await expect(dialog).toBeVisible();
 const privacy=dialog.locator('[data-confirmation=privacy]'),terms=dialog.locator('[data-confirmation=terms]'),confirm=page.locator(game.close);
 await expect(dialog.getByRole('switch')).toHaveCount(2);await expect(privacy).not.toBeChecked();await expect(terms).not.toBeChecked();await expect(page.locator('[name=age]')).toHaveCount(0);
 await expect(confirm).toBeDisabled();await page.keyboard.press('Escape');await expect(dialog).toBeVisible();
 await privacy.check();await expect(confirm).toBeDisabled();await page.keyboard.press('Escape');await expect(dialog).toBeVisible();
 // Native validation and the controller both reject a partial confirmation.
 await dialog.locator('form').evaluate(form=>form.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true})));await expect(dialog).toBeVisible();
 await expect(dialog.locator('nav a')).toHaveCount(3);await expect(dialog.locator('.information-back')).toHaveAttribute('href',/.*-info\//);
 await terms.check();await expect(confirm).toBeEnabled();await page.keyboard.press('Escape');await expect(dialog).toBeVisible();
 // A programmatic close cannot bypass the UI's missing final confirmation either.
 await dialog.evaluate((d:HTMLDialogElement)=>d.close());await expect(dialog).toBeVisible();
 if(info.project.name==='desktop'){
  const size=await dialog.evaluate(el=>({scroll:el.scrollHeight,height:el.clientHeight}));expect(size.scroll).toBeLessThanOrEqual(size.height+1);
  await page.screenshot({path:info.outputPath(game.game+'-confirmations.png'),animations:'disabled'});
 }
 await confirm.click();await expect(dialog).toBeHidden();await expect(shell).toHaveAttribute('data-state','ready');
 const key=GAME_CONFIRMATION_KEYS[game.game];
 expect(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)!),key)).toEqual({revision:GAME_CONFIRMATION_REVISION,privacy:true,terms:true});
 expect(await page.evaluate(keys=>keys.map(key=>localStorage.getItem(key)),[...LEGACY_GAME_ENTRY_KEYS])).toEqual([null,null,null,null]);
 // The shared circuit controller and store are also covered below. Avoid
 // recompiling two full SwiftShader arenas just to reread the same marker.
 if(game.prefix!=='circuit')await page.reload();await expect(shell).toHaveAttribute('data-state','ready',{timeout:60000});await expect(dialog).toBeHidden();
 await page.locator(game.review).click();await expect(privacy).toBeChecked();await expect(terms).toBeChecked();await page.keyboard.press('Escape');await expect(dialog).toBeHidden();await expect(page.locator(game.review)).toBeFocused();
 await page.locator('#'+game.prefix+'-start').click();await expect(shell).toHaveAttribute('data-state',/countdown|running|playing/);
 // Clearing in another tab stops a current run and requires both again.
 await page.evaluate(k=>{localStorage.removeItem(k);window.dispatchEvent(new StorageEvent('storage',{key:k,newValue:null}));},key);
 await expect(dialog).toBeVisible();await expect(shell).not.toHaveAttribute('data-state',/countdown|running|playing/);await expect(privacy).not.toBeChecked();await expect(terms).not.toBeChecked();
 await privacy.check();await terms.check();await confirm.click();await expect(dialog).toBeHidden();
 await page.locator(game.review).click();await terms.uncheck();await expect(confirm).toBeDisabled();expect(await page.evaluate(k=>localStorage.getItem(k),key)).toBeNull();
 await page.keyboard.press('Escape');await expect(dialog).toBeVisible();
 await terms.check();await confirm.click();await expect(dialog).toBeHidden();await expect(shell).not.toHaveAttribute('data-state',/countdown|running|playing/);
 // Global data deletion also clears in-memory confirmations, not just storage.
 await page.evaluate(event=>document.dispatchEvent(new Event(event)),GAME_CONFIRMATIONS_CLEARED);await expect(dialog).toBeVisible();await expect(confirm).toBeDisabled();
 expect(errors).toEqual([]);
});

test('blocked storage allows confirmed play for the visit but asks again after reload',async({page})=>{
 test.setTimeout(180000);
 await page.addInitScript(()=>{for(const key of ['getItem','setItem','removeItem'] as const)Storage.prototype[key]=()=>{throw new Error('Storage blocked');};});
 for(const game of games.filter(g=>g.prefix!=='circuit')){
  await page.goto('/en/'+game.route+'/');const dialog=page.locator(game.entry);
  await expect(dialog).toBeVisible({timeout:60000});await dialog.locator('[data-confirmation=privacy]').check();await dialog.locator('[data-confirmation=terms]').check();await page.locator(game.close).click();await expect(dialog).toBeHidden();
  await page.locator('#'+game.prefix+'-start').click();await expect(page.locator('#'+(game.prefix==='doku'?'jackdoku':game.prefix)+'-shell')).toHaveAttribute('data-state',/countdown|running|playing/);
 }
 await page.reload();await expect(page.locator('#doku-entry')).toBeVisible();await expect(page.locator('#doku-confirm')).toBeDisabled();
});

test('Racer confirmations are shared with both circuits, but not with the other games',async({page})=>{
 test.setTimeout(120000);
 await page.route('**/src/scripts/circuit.ts*',r=>r.abort());
 await page.goto('/de/jacktools-racer/');await expect(page.locator('#race-entry-dialog')).toBeVisible({timeout:60000});for(const input of await page.locator('#race-entry-dialog input').all())await input.check();await page.locator('#race-entry-confirm').click();
 for(const route of ['jacktools-racer-circuit','jacktools-racer-speedway']){
  await page.goto('/de/'+route+'/');
  await page.evaluate(async()=>{const module='/src/lib/game-information.ts';const {createGameInformation}=await import(module);createGameInformation(document.querySelector<HTMLDialogElement>('#race-entry-dialog')!).request(()=>{});});
  await expect(page.locator('#race-entry-dialog')).toHaveAttribute('data-confirmed','true');await expect(page.locator('#race-entry-dialog')).toBeHidden();
 }
 await page.goto('/de/jackdoku/');await expect(page.locator('#doku-entry')).toBeVisible();
});

test('confirmation switches and document links are translated in all four languages',async({page})=>{
 for(const lang of ['de','en','es','fr'] as const){
  await page.goto('/'+lang+'/jackdoku/');const dialog=page.locator('#doku-entry');await expect(dialog).toBeVisible();
  await expect(dialog.locator('h2')).toHaveText(gameInformationCopy[lang].manage);
  await expect(dialog.getByRole('switch',{name:gameConfirmationCopy[lang].privacy,exact:true})).toBeVisible();await expect(dialog.getByRole('switch',{name:gameConfirmationCopy[lang].terms,exact:true})).toBeVisible();
  await expect(page.locator('#doku-confirm')).toHaveText(gameConfirmationCopy[lang].continue);await expect(page.locator('[name=age]')).toHaveCount(0);
 }
});
