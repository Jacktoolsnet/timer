import {test,expect} from '@playwright/test';
import {robbyCopy} from '../src/lib/robby-copy';
import {robbyLegalCopy,ROBBY_LEGAL_DATE,ROBBY_PRIVACY_TOPICS,ROBBY_TERMS_TOPICS} from '../src/lib/robby-legal-copy';
import {ROBBY_ACK_REVISION} from '../src/lib/robby-storage';

test.use({javaScriptEnabled:false});
test.beforeEach(async({page})=>{
 await page.route('**/*',r=>['127.0.0.1','localhost'].includes(new URL(r.request().url()).hostname)?r.continue():r.abort());
});
for(const lang of ['de','en','es','fr'] as const)for(const kind of ['privacy','terms','usage'] as const){
 test(`${lang} ${kind}: current Robby document uses Racer-style links and remains accessible`,async({page},info)=>{
  const c=robbyCopy[lang],portalLang=lang==='de'?'de':'en';
  await page.goto(`/${lang}/jacktools-robby-quest-${kind}/`);
  await expect(page.locator('h1')).toHaveText(c[kind]);
  await expect(page.locator('time')).toHaveAttribute('datetime',ROBBY_LEGAL_DATE);
  await expect(page.locator('article')).toContainText(ROBBY_ACK_REVISION);
  if(kind!=='usage'){
   await expect(page.locator('.robby-legal-content > section')).toHaveCount(kind==='privacy'?ROBBY_PRIVACY_TOPICS.length:ROBBY_TERMS_TOPICS.length);
   await expect(page.locator('meta[name=robots]')).toHaveAttribute('content','noindex, follow');
  }
  if(kind==='privacy'){
   for(const key of ['jacktools.robby-quest.entry.v1','jacktools.robby-quest.last-level.v1','jacktools.games.storage-consent.v1','jacktools.games.appearance.v1'])await expect(page.locator('article')).toContainText(key);
   await expect(page.locator('#robby-privacy-retention')).toContainText('24');
   await expect(page.locator('#robby-privacy-security')).toContainText('15');
   await expect(page.locator('#robby-privacy-rights a')).toHaveAttribute('href','https://www.lfd.niedersachsen.de/beschwerde');
  }
  const footer=page.locator('.robby-document-footer'),documents=footer.locator('.game-document-links');
  await expect(documents.locator('li')).toHaveCount(3);
  for(const doc of ['privacy','terms','usage'])await expect(documents.locator(`a[href="/${lang}/jacktools-robby-quest-${doc}/"]`)).toHaveCount(1);
  for(const doc of ['legal','privacy','terms']){
   const link=footer.locator(`a[href="/${portalLang}/${doc}/"]`);await expect(link).toHaveCount(1);await expect(link).toHaveAttribute('hreflang',portalLang);
   if(lang==='es'||lang==='fr')await expect(link).toContainText('(EN)');
  }
  await expect(footer.locator(`a[href="/${lang}/usage/"]`)).toHaveCount(1);
  await expect(footer.getByRole('link',{name:'← '+robbyLegalCopy[lang].details})).toHaveAttribute('href',`/${lang}/jacktools-robby-quest-info/`);
  for(const style of ['technical','minimal','soft','warm'])for(const theme of ['light','dark']){
   await page.locator('html').evaluate((el,{style,theme})=>Object.assign(el.dataset,{style,theme,fontSize:'3'}),{style,theme});
   for(const link of await documents.locator('a').all())await expect(link).toHaveCSS('text-decoration-line','underline');
   expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`${lang} ${kind} ${style} ${theme}`).toBe(true);
  }
  if(lang==='de')await footer.screenshot({path:info.outputPath(`robby-${kind}-document-links.png`)});
  await page.emulateMedia({media:'print'});await expect(footer).toBeHidden();await expect(page.locator('h1')).toBeVisible();
 });
}

test('Racer keeps its existing document list and language fallbacks',async({page})=>{
 for(const lang of ['de','en','es','fr']){
  await page.goto(`/${lang}/jacktools-racer-usage/`);
  const legalLang=lang==='de'?'de':'en';
  for(const kind of ['privacy','terms'])await expect(page.locator(`.game-document-links a[href="/${legalLang}/jacktools-racer-${kind}/"]`)).toHaveCount(1);
  await expect(page.locator(`.game-document-links a[href="/${lang}/jacktools-racer-usage/"]`)).toHaveCount(1);
 }
});

test.describe('updated entry confirmations',()=>{
 test.use({javaScriptEnabled:true});
 test('previous notice revision requires renewed acknowledgement',async({page})=>{
  // Use the real entry controller and markup without creating a WebGL scene.
  await page.route('**/src/scripts/robby.ts*',route=>route.abort());
  await page.addInitScript(()=>localStorage.setItem('jacktools.robby-quest.entry.v1','2026-12-26.2'));
  await page.goto('/de/jacktools-robby-quest/',{waitUntil:'domcontentloaded'});
  await page.evaluate(async()=>{
   const entryModule='/src/lib/race-entry.ts',storageModule='/src/lib/robby-storage.ts';
   const {createRaceEntry}=await import(entryModule),{robbyConfirmationStore,ROBBY_ACK_KEY}=await import(storageModule);
   const entry=createRaceEntry(document.querySelector<HTMLDialogElement>('#robby-entry')!,()=>{},{storageKey:ROBBY_ACK_KEY,store:robbyConfirmationStore,ids:{confirm:'robby-entry-confirm',revoke:'robby-entry-revoke',status:'robby-entry-status'}});
   entry.request(()=>{document.querySelector<HTMLElement>('#robby-shell')!.dataset.legalConfirmed='true';});
  });
  const dialog=page.locator('#robby-entry');await expect(dialog).toBeVisible();
  await expect(dialog.locator('input:checked')).toHaveCount(0);await expect(page.locator('#robby-entry-confirm')).toBeDisabled();
  for(const checkbox of await dialog.locator('input').all())await checkbox.check();
  await page.locator('#robby-entry-confirm').click();await expect(dialog).toBeHidden();
  await expect(page.locator('#robby-shell')).toHaveAttribute('data-legal-confirmed','true');
  expect(await page.evaluate(()=>localStorage.getItem('jacktools.robby-quest.entry.v1'))).toBe(ROBBY_ACK_REVISION);
 });
});
