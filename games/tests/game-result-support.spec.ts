import {clickGameSetting,closeGameSettings,setGameAudio} from './game-settings';
import {setRobbyAudio} from './robby-settings';
import {test,expect,type Page,type Locator} from '@playwright/test';
import {createRun,serialize,RUN_KEY} from '../src/lib/jackdoku-engine';
import {gameResultSupportCopy} from '../src/lib/game-result-support-copy';

const supportUrl='https://buymeacoffee.com/jacktoolsnet';
test.beforeEach(async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.route('**/*',r=>['127.0.0.1','localhost'].includes(new URL(r.request().url()).hostname)?r.continue():r.abort());
 await page.route('**/api/v1/games/**',r=>r.fulfill({status:503,json:{error:'offline'}}));
 await page.addInitScript(()=>Object.defineProperty(window,'devicePixelRatio',{get:()=>.1}));
});
async function acknowledge(page:Page,dialog:string,confirm:string){
 await expect(page.locator(dialog)).toBeVisible();
 for(const input of await page.locator(dialog+' input[type=checkbox]').all())await input.check();
 await page.locator(confirm).click();
}
async function support(block:Locator){
 await expect(block).toBeVisible();await expect(block.locator('strong')).toHaveText(gameResultSupportCopy.de.title);
 const link=block.getByRole('link',{name:/Buy Me a Coffee/});
 await expect(link).toHaveAttribute('href',supportUrl);await expect(link).toHaveAttribute('target','_blank');
 await expect(link).toHaveAttribute('rel','noopener noreferrer');await expect(link).toHaveAttribute('referrerpolicy','no-referrer');
 await expect(link).toHaveAttribute('data-astro-prefetch','false');
 const box=(await link.boundingBox())!;expect(box.height).toBeGreaterThanOrEqual(44);
}
// Rendering is irrelevant to result visibility. These two UI tests retain the
// real simulation/controller/countdown but replace the costly WebGL scene only.
async function noWebglScene(page:Page,file:string,factory:string){
 await page.route(`**/src/lib/${file}.ts*`,r=>r.fulfill({contentType:'application/javascript',body:`export function ${factory}(){let frame;return {draw(){},dirty:false,renderer:{setAnimationLoop(callback){cancelAnimationFrame(frame);if(callback){function tick(now){callback(now);frame=requestAnimationFrame(tick);}frame=requestAnimationFrame(tick);}}},dispose(){cancelAnimationFrame(frame);}};}`}));
}

test('every result surface has translated, optional support and a plain external link, with no widget',async({browser,baseURL})=>{
 const context=await browser.newContext({javaScriptEnabled:false,baseURL}),page=await context.newPage();
 try{
  for(const lang of ['de','en','es','fr'] as const)for(const route of ['jackdoku','jacktools-robby-quest','jackinvaders','jacktools-racer','jacktools-racer-circuit','jacktools-racer-speedway']){
   await page.goto('/'+lang+'/'+route+'/');const blocks=page.locator('[data-game-result-support]');
   await expect(blocks).toHaveCount(route==='jacktools-robby-quest'?2:1);
   for(const block of await blocks.all()){
    await expect(block).toBeHidden();await expect(block.locator('strong')).toHaveText(gameResultSupportCopy[lang].title);
    await expect(block.locator('p')).toHaveText(gameResultSupportCopy[lang].body);
    await expect(block.locator('a')).toHaveAttribute('href',supportUrl);
   }
   await expect(page.locator('script[src*="buymeacoffee"],iframe[src*="buymeacoffee"],img[src*="buymeacoffee"],link[href*="buymeacoffee"]')).toHaveCount(0);
  }
 }finally{await context.close();}
});

test('JackDoku win shows support below the two choices, remains keyboard accessible and replay hides it',async({page},info)=>{
 const run=createRun('easy',4371),last=run.givens.findIndex(v=>!v);run.values=[...run.solution];run.values[last]=0;
 await page.addInitScript(({key,raw})=>{localStorage.setItem(key,raw);localStorage.setItem('jacktools.jackdoku.settings.v1',JSON.stringify({sound:false,music:false}));},{key:RUN_KEY,raw:serialize(run)});
 const requests:string[]=[];page.on('request',r=>{if(r.url().includes('buymeacoffee'))requests.push(r.url());});
 await page.goto('/de/jackdoku/');await acknowledge(page,'#doku-entry','#doku-confirm');
 const block=page.locator('#doku-result [data-game-result-support]');await expect(block).toBeHidden();
 await page.locator('#doku-start').click();await page.locator(`[data-cell="${last}"]`).click();await page.keyboard.press(String(run.solution[last]));
 await support(block);await expect(page.locator('#doku-again')).toBeFocused();
 await page.keyboard.press('Tab');await expect(page.locator('#doku-result-menu')).toBeFocused();await page.keyboard.press('Tab');await expect(block.locator('a')).toBeFocused();
 const buttons=(await page.locator('.doku-result-actions').boundingBox())!,panel=(await block.boundingBox())!;expect(panel.y).toBeGreaterThanOrEqual(buttons.y+buttons.height);
 expect(requests).toEqual([]);await page.screenshot({path:info.outputPath('doku-result-support.png')});
 await page.setViewportSize({width:320,height:400});await block.locator('a').scrollIntoViewIfNeeded();await expect(block.locator('a')).toBeInViewport();expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.locator('#doku-again').click();await expect(block).toBeHidden();await expect(page.locator('#jackdoku-shell')).toHaveAttribute('data-state','playing');
 await page.locator('#doku-pause').click();await expect(block).toBeHidden();
});

test('Robby failure includes support in the focus cycle and both quick choices still work',async({page},info)=>{
 await page.route('**/src/lib/robby-engine.ts*',async request=>{
  const response=await request.fetch(),source=await response.text(),renamed=source.replace(/export function newRobby\(/,'function supportOriginalNewRobby(');expect(renamed).not.toBe(source);
  await request.fulfill({response,body:renamed+'\nexport function newRobby(){return supportOriginalNewRobby(["#######","#R#O..#","#.#.E.#","#...#.#","#######"]);}\n'});
 });
 await page.goto('/de/jacktools-robby-quest/');await acknowledge(page,'#robby-entry','#robby-entry-confirm');
 await setRobbyAudio(page,{sound:false,music:false});await expect(page.locator('[data-game-result-support]:visible')).toHaveCount(0);
 await page.locator('#robby-start').click();await expect(page.locator('#robby-shell')).toHaveAttribute('data-state','blocked',{timeout:30000});
 const block=page.locator('#robby-quick [data-game-result-support]');await support(block);
 await expect(page.locator('#robby-quick-restart')).toBeFocused();await page.keyboard.press('Tab');await expect(page.locator('#robby-quick-menu')).toBeFocused();
 await page.keyboard.press('Tab');await expect(block.locator('a')).toBeFocused();await page.keyboard.press('Tab');await expect(page.locator('#robby-quick-restart')).toBeFocused();
 await page.keyboard.press('Shift+Tab');await expect(block.locator('a')).toBeFocused();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.screenshot({path:info.outputPath('robby-result-support.png')});
 // Even on a very short phone landscape all three actions remain scrollable.
 await page.setViewportSize({width:568,height:320});await block.locator('a').scrollIntoViewIfNeeded();await expect(block.locator('a')).toBeInViewport();
 await page.locator('#robby-quick-menu').click();await support(page.locator('#robby-result-support'));await expect(block).toBeHidden();
 await page.locator('#robby-start').click();await expect(page.locator('#robby-shell')).toHaveAttribute('data-state','countdown');await expect(page.locator('[data-game-result-support]:visible')).toHaveCount(0);
});

test('Invaders shows support only after game over, never during a normal pause or a fresh run',async({page})=>{
 await noWebglScene(page,'classic-invaders-scene','createClassicScene');
 await page.route('**/src/lib/classic-invaders-engine.ts*',async request=>{
  const response=await request.fetch(),source=await response.text(),renamed=source.replace('export function stepClassic(', 'function supportOriginalStep(');expect(renamed).not.toBe(source);
  await request.fulfill({response,body:renamed+'\nexport function stepClassic(s,input,dt){supportOriginalStep(s,input,dt);if(input.fire){s.phase="gameover";s.reason="lives";s.lives=0;}}\n'});
 });
 await page.goto('/de/jackinvaders/');await acknowledge(page,'#invaders-entry','#invaders-confirm');
 const block=page.locator('#classic-result-support'),shell=page.locator('#classic-shell'),actions=page.locator('#classic-overlay .game-play-actions');await expect(block).toBeHidden();await expect(actions.locator('button:visible')).toHaveCount(1);await expect(page.locator('#classic-start [data-label]')).toHaveText('Spiel starten');await expect(page.locator('#classic-restart')).toBeHidden();
 await setGameAudio(page,'classic',{sound:false,music:false});await closeGameSettings(page);await page.locator('#classic-start').click();await expect(shell).toHaveAttribute('data-state','playing');
 await page.locator('#classic-pause').click();await expect(block).toBeHidden();await expect(actions.locator('button:visible')).toHaveCount(2);await expect(page.locator('#classic-start [data-label]')).toHaveText('Weiter');await expect(page.locator('#classic-restart')).toBeVisible();await closeGameSettings(page);await page.locator('#classic-start').click();await expect(shell).toHaveAttribute('data-state','playing');
 await page.locator('#classic-stage').focus();await page.keyboard.down('Space');await expect(shell).toHaveAttribute('data-state','gameover');await page.keyboard.up('Space');await expect(page.locator('#invaders-rank-dialog')).toBeVisible();await page.locator('#invaders-rank-cancel').click();await support(block);await expect(actions.locator('button:visible')).toHaveCount(1);await expect(actions.getByRole('button',{name:'Neue Mission',exact:true})).toHaveCount(1);await expect(page.locator('#classic-restart')).toBeHidden();const button=await page.locator('#classic-start').boundingBox(),row=await actions.boundingBox();expect(Math.abs(button!.width-row!.width)).toBeLessThanOrEqual(1);
 await closeGameSettings(page);await page.locator('#classic-start').click();await expect(block).toBeHidden();await expect(shell).toHaveAttribute('data-state','countdown');await expect(shell).toHaveAttribute('data-time','0');await page.locator('#classic-pause').click();await expect(actions.locator('button:visible')).toHaveCount(2);await expect(page.locator('#classic-restart')).toBeVisible();
});

for(const route of ['jacktools-racer-circuit','jacktools-racer-speedway'])test(route+': finish shows support and restarting clears it',async({page})=>{
 await noWebglScene(page,'circuit-scene','createCircuitScene');
 await page.route('**/src/scripts/circuit.ts*',async request=>{
  const response=await request.fetch(),source=await response.text();expect(source).toContain('return next;');
  await request.fulfill({response,body:source.replace('return next;',`if(!globalThis.__supportFinishSeeded){next.phase='racing';next.elapsed=next.laps*60;for(const c of next.cars){c.completed=next.laps-1;c.gates=next.laps*4-1;c.lapTimes=Array(next.laps-1).fill(60);c.lapStarted=next.elapsed-60;c.distance=next.course.length*next.laps-(c.id===0?.01:90+c.id*65);c.offset=0;c.target=0;c.speed=70;c.heading=next.course.sample(c.distance).heading;}globalThis.__supportFinishSeeded=true;}return next;`)});
 });
 await page.goto('/de/'+route+'/');await acknowledge(page,'#race-entry-dialog','#race-entry-confirm');
 const shell=page.locator('#circuit-shell'),block=page.locator('#circuit-result-support');await expect(shell).toHaveAttribute('data-state','ready');await expect(block).toBeHidden();await expect(page.locator('#circuit-overlay .game-play-actions button:visible')).toHaveCount(1);await expect(page.locator('#circuit-restart')).toBeHidden();
 await clickGameSetting(page,'#circuit-sound');await clickGameSetting(page,'#circuit-music');await closeGameSettings(page);await page.locator('#circuit-start').click();await expect(shell).toHaveAttribute('data-state','finished');await support(block);await expect(page.locator('#circuit-restart')).toBeHidden();await expect(page.locator('#circuit-overlay .game-play-actions button:visible')).toHaveCount(2);
 await closeGameSettings(page);await page.locator('#circuit-start').click();await expect(shell).toHaveAttribute('data-state','countdown');await expect(block).toBeHidden();await page.keyboard.press('Space');await expect(shell).toHaveAttribute('data-state','paused');await expect(block).toBeHidden();
});

test('endless Racer shows support after timeout and clears it for replay and ordinary pause',async({page})=>{
 test.setTimeout(90000);
 await page.route('**/src/lib/checkpoint-run.ts*',async request=>{
  const response=await request.fetch(),source=await response.text(),renamed=source.replace('export function createCheckpointRun(', 'function supportOriginalRun(');expect(renamed).not.toBe(source);
  await request.fulfill({response,body:renamed+'\nlet firstSupportRun=true;export function createCheckpointRun(seed){const next=supportOriginalRun(seed);if(firstSupportRun){firstSupportRun=false;next.timeLeft=.05;next.countdown=.05;}return next;}\n'});
 });
 // Keep the real controller/frame loop/HUD; skip expensive mesh rendering in this UI test.
 await page.route('**/src/scripts/racer.ts*',async request=>{
  const response=await request.fetch(),source=await response.text(),body=source.replace(/function draw\([^)]*\)\s*\{/, '$& updateGameplayHud(); return;');expect(body).not.toBe(source);
  await request.fulfill({response,body});
 });
 await page.goto('/de/jacktools-racer/');await acknowledge(page,'#race-entry-dialog','#race-entry-confirm');
 const shell=page.locator('#race-shell'),block=page.locator('#race-result-support');await expect(shell).toHaveAttribute('data-state','ready',{timeout:45000});await expect(block).toBeHidden();
 await clickGameSetting(page,'#race-sound');await clickGameSetting(page,'#race-music');await closeGameSettings(page);await page.locator('#race-start').click();await expect(shell).toHaveAttribute('data-state','finished');await expect(page.locator('#race-rank-dialog')).toBeVisible();await page.locator('#race-rank-cancel').click();await support(block);
 const actions=page.locator('#race-overlay .game-play-actions');await expect(actions.locator('button:visible')).toHaveCount(1);await expect(actions.getByRole('button',{name:'Neue Fahrt',exact:true})).toHaveCount(1);await expect(page.locator('#race-restart')).toBeHidden();await expect(page.locator('#race-start')).toBeEnabled();
 const action=await page.locator('#race-start').boundingBox(),row=await actions.boundingBox();expect(Math.abs(action!.width-row!.width)).toBeLessThanOrEqual(1);
 await closeGameSettings(page);await page.locator('#race-start').click();await expect(shell).toHaveAttribute('data-state','countdown');await expect(block).toBeHidden();await page.locator('#race-pause').click();await expect(shell).toHaveAttribute('data-state','paused');await expect(block).toBeHidden();await expect(actions.locator('button:visible')).toHaveCount(2);await expect(page.locator('#race-restart')).toBeVisible();
});
