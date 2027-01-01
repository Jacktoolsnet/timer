import {test,expect} from './fixtures';
import {classicCopy} from '../src/lib/classic-invaders-copy';

test('Invaders start menu omits the headline, notice and slogan in all four languages',async({page})=>{
 await page.route('**/src/scripts/classic-invaders.ts*',r=>r.abort());
 for(const lang of ['de','en','es','fr'] as const){
  await page.goto('/'+lang+'/jackinvaders/',{waitUntil:'domcontentloaded'});
  await expect(page.locator('#classic-title')).toBeHidden();await expect(page.locator('#classic-body')).toBeHidden();await expect(page.locator('#classic-body')).toHaveText('');await expect(page.locator('#classic-overlay [data-game-start-notice]')).toHaveCount(0);
  await expect(page.locator('.classic-menu')).toHaveAccessibleName(classicCopy[lang].ready);await expect(page.locator('.classic-wordmark')).toBeVisible();
 }
});

test('Invaders pauses stay compact, but game-over reasons and renderer errors remain visible',async({page})=>{
 await page.route('**/api/v1/games/invaders/**',r=>r.fulfill({json:{entries:[],ownRun:null}}));
 await page.route('**/src/lib/classic-invaders-scene.ts*',r=>r.fulfill({contentType:'text/javascript',body:'export function createClassicScene(){return {draw(){},dispose(){},renderer:{setAnimationLoop(){}}};}'}));
 await page.route('**/src/scripts/classic-invaders.ts*',async r=>{
  const response=await r.fetch(),source=await response.text();await r.fulfill({response,body:source+`\nglobalThis.invadersMenuCopyTest=(state)=>{failed=state==='error';run.phase=state==='gameover'?'gameover':state==='ready'?'ready':'playing';run.reason='lives';menu();};\n`});
 });
 await page.goto('/de/jackinvaders/');await expect(page.locator('#classic-shell')).toHaveAttribute('data-state','ready');
 for(const state of ['ready','paused']){
  await page.evaluate(state=>(window as any).invadersMenuCopyTest(state),state);await expect(page.locator('#classic-title')).toBeHidden();await expect(page.locator('#classic-body')).toBeHidden();await expect(page.locator('#classic-body')).toHaveText('');
 }
 await page.evaluate(()=>(window as any).invadersMenuCopyTest('gameover'));await expect(page.locator('#classic-title')).toBeVisible();await expect(page.locator('#classic-body')).toBeVisible();await expect(page.locator('#classic-body')).toHaveText(classicCopy.de.lost);await expect(page.locator('#classic-result')).toBeVisible();
 await page.evaluate(()=>(window as any).invadersMenuCopyTest('error'));await expect(page.locator('#classic-title')).toBeVisible();await expect(page.locator('#classic-title')).toHaveText('WebGL');await expect(page.locator('#classic-body')).toBeVisible();await expect(page.locator('#classic-body')).not.toHaveText('');
});
