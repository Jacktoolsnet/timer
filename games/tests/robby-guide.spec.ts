import {test,expect} from './fixtures';
import {robbyGuideCopy,ROBBY_GUIDE_TOPICS} from '../src/lib/robby-guide-copy';
import {robbyCopy} from '../src/lib/robby-copy';
import {robbyBoardCopy} from '../src/lib/robby-board-copy';
import {robbyCampaignCopy} from '../src/lib/robby-campaign-copy';
import {ROBBY_CHAPTER_SIZE,ROBBY_LEVEL_COUNT} from '../src/lib/robby-expansion-levels';

// The reference and menu markup must not depend on WebGL or JavaScript.
test.use({javaScriptEnabled:false});
test.beforeEach(async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.route('**/*',r=>['127.0.0.1','localhost'].includes(new URL(r.request().url()).hostname)?r.continue():r.abort());
});

test('level overview has one outer workshop frame and a continuous dark interior',async({page},info)=>{
 await page.goto('/de/jacktools-robby-quest/');
 // Render the levels-screen markup without starting a WebGL scene.
 await page.locator('#robby-overlay').evaluate(overlay=>{
  overlay.dataset.screen='levels';
  overlay.querySelector<HTMLElement>('.robby-menu')!.hidden=true;
  overlay.querySelector<HTMLElement>('#robby-journey')!.hidden=false;
 });
 const overlay=page.locator('#robby-overlay'),journey=page.locator('#robby-journey');
 await expect(journey).toBeVisible();await expect(journey.locator('[data-robby-level]')).toHaveCount(ROBBY_LEVEL_COUNT);
 const checkBackground=async()=>{
  await expect(overlay).toHaveCSS('background-color','rgb(7, 23, 21)');
  await expect(overlay).toHaveCSS('background-image','none');
  await expect(overlay).toHaveCSS('border-image-source',/robby-workshop-background\.webp/);
  await expect(overlay).toHaveCSS('border-image-slice','110 170 90');
  const frame=await overlay.evaluate(el=>{
   const style=getComputedStyle(el),bounds=el.getBoundingClientRect(),content=el.querySelector('#robby-journey')!.getBoundingClientRect();
   return {width:parseFloat(style.borderLeftWidth),inside:content.left>=bounds.left+parseFloat(style.borderLeftWidth)&&content.right<=bounds.right-parseFloat(style.borderRightWidth),encloses:bounds.top<=content.top&&bounds.bottom>=content.bottom};
  });
  expect(frame.width).toBeGreaterThanOrEqual(12);expect(frame.width).toBeLessThanOrEqual(32);
  expect(frame).toMatchObject({inside:true,encloses:true});
  expect(await overlay.evaluate(el=>getComputedStyle(el,'::before').content)).toBe('none');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth)).toBe(false);
  expect(await page.locator('#robby-view').evaluate(el=>el.getBoundingClientRect().height)).toBeLessThanOrEqual(640);
 };
 await checkBackground();
 await journey.locator('[data-robby-level="0"]').scrollIntoViewIfNeeded();
 await page.screenshot({path:info.outputPath('level-overview-start.png')});
 await journey.locator('[data-robby-level="'+(ROBBY_LEVEL_COUNT-1)+'"]').scrollIntoViewIfNeeded();
 await checkBackground();await page.screenshot({path:info.outputPath('level-overview-end.png')});
 await page.setViewportSize({width:320,height:844});await checkBackground();
 // The change is limited to level selection, not the actual workshop artwork.
 await expect(page.locator('#robby-view')).toHaveCSS('visibility','hidden');
 await expect(page.locator('#robby-view')).toHaveCSS('background-image',/robby-workshop-background\.webp/);
 await overlay.evaluate(el=>{el.dataset.screen='menu';});
 await expect(overlay).toHaveCSS('border-image-source','none');
});

for(const lang of ['de','en','es','fr'] as const){
 test(`${lang}: current guide is structured, localized, printable and readable without scripts`,async({page},info)=>{
  const c=robbyCopy[lang],g=robbyGuideCopy[lang],{chapters}=robbyCampaignCopy(lang);
  await page.goto(`/${lang}/jacktools-robby-quest-usage/`);
  await expect(page.locator('h1')).toHaveText(c.usage);
  await expect(page.locator('html')).toHaveAttribute('lang',lang);
  await expect(page.locator('.robby-guide section')).toHaveCount(ROBBY_GUIDE_TOPICS.length+3);
  await expect(page.locator('#robby-guide-campaign')).toContainText(g.campaignBody.replace('{levels}',String(ROBBY_LEVEL_COUNT)).replace('{chapters}',String(chapters.length)).replace('{size}',String(ROBBY_CHAPTER_SIZE)));
  await expect(page.locator('.robby-guide-chapters li')).toHaveCount(chapters.length);
  for(const chapter of chapters)await expect(page.locator('.robby-guide-chapters')).toContainText(chapter);
  await expect(page.locator('#robby-guide-controls')).toContainText(c.controls);
  await expect(page.locator('#robby-guide-bonuses')).toContainText(c.bonusRules);
  await expect(page.locator('#robby-guide-leaderboard')).toContainText(robbyBoardCopy(lang).publicationHelp);
  await expect(page.locator('article')).not.toContainText(c.nextBody);
  const contents=page.getByRole('navigation',{name:g.contents});
  for(const link of await contents.getByRole('link').all()){
   const href=(await link.getAttribute('href'))!;await expect(page.locator(href)).toHaveCount(1);
  }
  await contents.locator('a[href="#robby-guide-barriers"]').click();
  await expect(page).toHaveURL(/#robby-guide-barriers$/);
  for(const style of ['technical','minimal','soft','warm'])for(const theme of ['light','dark']){
   await page.locator('html').evaluate((el,{style,theme})=>Object.assign(el.dataset,{style,theme,fontSize:'3'}),{style,theme});
   expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`${lang} ${style} ${theme}`).toBe(true);
  }
  if(lang==='de')await page.screenshot({path:info.outputPath('current-guide.png'),fullPage:true});
  await page.emulateMedia({media:'print'});await expect(contents).toBeHidden();await expect(page.locator('.site-header')).toBeHidden();
  await expect(page.locator('#robby-guide-bonuses')).toBeVisible();
 });

 test(`${lang}: pause menu omits inline instructions and moves preferences into settings`,async({page},info)=>{
  const c=robbyCopy[lang],b=robbyBoardCopy(lang);
  await page.goto(`/${lang}/jacktools-robby-quest/`);
  const menu=page.locator('.robby-menu'),settings=page.locator('#game-audio-settings');
  await expect(menu.locator('.robby-play-group legend')).toHaveCount(0);
  await expect(menu.getByText(c.menuAdventure,{exact:true})).toHaveCount(0);
  await expect(menu.getByRole('group',{name:c.menuAdventure,exact:true})).toBeVisible();
  await expect(menu.getByText(c.help,{exact:true})).toHaveCount(0);
  for(const text of [c.controls,c.rules,c.bonusRules])await expect(menu).not.toContainText(text);
  await expect(menu.locator('summary,input[role=switch],[data-robby-publication]')).toHaveCount(0);
  await expect(menu.locator('[data-robby-board-open]')).toBeVisible();
  await expect(settings.locator('[data-publication-value]')).toHaveCount(3);
  await expect(settings.getByRole('group',{name:b.preference,exact:true})).toBeHidden();
  for(const kind of ['privacy','terms','usage'] as const){
   await expect(menu.locator(`a[href="/${lang}/jacktools-robby-quest-${kind}/"]`)).toHaveCount(0);
   await expect(page.locator(`#robby-entry a[href="/${lang}/jacktools-robby-quest-${kind}/"]`)).toHaveCount(1);
  }
  if(lang==='de')await page.screenshot({path:info.outputPath('menu-without-instructions.png')});
  // Native dialog markup is inspectable even with application JS disabled.
  await settings.evaluate(el=>(el as HTMLDialogElement).showModal());
  await expect(settings.getByRole('heading',{name:b.preference,exact:true})).toBeVisible();
  await expect(settings.getByRole('group',{name:b.preference,exact:true})).toBeVisible();
  for(const size of [{width:320,height:844},{width:1024,height:600}]){
   await page.setViewportSize(size);
   expect(await settings.evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
  }
 });
}
