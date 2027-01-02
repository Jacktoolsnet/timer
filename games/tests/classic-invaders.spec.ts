import {closeGameSettings,setGameAudio} from './game-settings';
import {test,expect} from './fixtures';
// Keep browser runs isolated from any locally running backend/database.
test.beforeEach(async({page})=>{await page.route('**/api/v1/games/invaders/**',async route=>{
 const path=new URL(route.request().url()).pathname;
 if(path.endsWith('/tickets/'))return route.fulfill({status:201,json:{ticket:'a'.repeat(64)}});
 if(path.endsWith('/leaderboard/'))return route.fulfill({json:{entries:[],ownRun:null}});
 if(path.endsWith('/preview/')){const b=route.request().postDataJSON();return route.fulfill({json:{rank:1,entries:[{rank:1,points:b.points,wave:b.wave,kills:b.kills,isOwn:true}]}});}
 return route.fulfill({status:503,json:{error:'test_publication_not_requested'}});
});});
for(const lang of ['en','de','es','fr'])test('classic mode, catalog and localized guide: '+lang,async({page})=>{
 await page.route('**/api/v1/games/racer/**',r=>r.fulfill({json:{entries:[]}}));await page.goto('/'+lang+'/');await expect(page.locator('.game-launch').nth(1)).toHaveAttribute('href','/'+lang+'/jackinvaders/');await page.locator('.game-launch').nth(1).click();await expect(page.locator('html')).toHaveAttribute('lang',lang);await expect(page.locator('h1')).toHaveCount(1);await expect(page.locator('.invaders-modes')).toHaveCount(0);await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href','https://games.jacktools.net/'+lang+'/jackinvaders/');await page.goto('/'+lang+'/jackinvaders-usage/');await expect(page.locator('.legal-page')).toContainText(/Classic|Klassisch|Clásico|Classique/);await expect(page.locator('.legal-page a[href="/'+lang+'/jackinvaders/"]')).not.toHaveCount(0);
});
test('classic 3D: direct entry, countdown, keyboard movement, hits, pause and information',async({page},info)=>{
 test.setTimeout(180000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',e=>{if(e.type()==='error'&&e.text().includes('THREE'))errors.push(e.text());});await page.goto('/en/jackinvaders/');const shell=page.locator('#classic-shell'),entry=page.locator('#invaders-entry');await expect(entry).toBeHidden();await expect(shell).toHaveAttribute('data-state','ready',{timeout:60000});
 await page.locator('#classic-start').evaluate(button=>button.addEventListener('click',()=>{(button as HTMLElement).dataset.initialCountdown=document.querySelector('#classic-count')?.textContent??'';},{once:true}));await closeGameSettings(page);await page.locator('#classic-start').click();await expect(shell).toHaveAttribute('data-state','countdown');await expect(page.locator('#classic-start')).toHaveAttribute('data-initial-countdown','3');const frozen=await shell.getAttribute('data-time');await page.keyboard.press('Space');await page.waitForTimeout(500);await expect(shell).toHaveAttribute('data-time',frozen!);await expect(shell).toHaveAttribute('data-state','playing',{timeout:15000});await expect(page.locator('#classic-canvas')).toHaveAttribute('data-view','cockpit');await expect(page.locator('#classic-canvas')).toHaveAttribute('data-cannons','1');await expect(page.locator('#classic-canvas')).toHaveAttribute('data-cockpit','ion-turret');await expect(page.locator('#classic-canvas')).toHaveAttribute('data-invader-style','biomechanical');await expect(page.locator('#classic-canvas')).toHaveAttribute('data-laser-style','layered-ion-pulse');await expect(page.locator('#classic-canvas')).toHaveAttribute('data-eye-below-field','true');await expect(page.locator('#classic-canvas')).toHaveAttribute('data-look-direction','0,1,0');await expect(page.locator('#classic-canvas')).toHaveAttribute('data-space','volumetric');await expect(page.locator('#classic-canvas')).toHaveAttribute('data-rock-chunks','184');expect(Number(await page.locator('#classic-canvas').getAttribute('data-farthest-enemy'))-Number(await page.locator('#classic-canvas').getAttribute('data-nearest-enemy'))).toBeGreaterThan(10);
 const map=await page.locator('#classic-map-view').boundingBox(),stage=await page.locator('#classic-stage').boundingBox();expect(map!.x).toBeGreaterThan(stage!.x+stage!.width/2);expect(map!.y+map!.height).toBeLessThan(stage!.y+stage!.height);
 // Both passes must actually contain geometry, not an empty/black inset.
 const colors=await page.evaluate(()=>{const canvas=document.querySelector<HTMLCanvasElement>('#classic-canvas')!,slot=document.querySelector('#classic-map-view')!.getBoundingClientRect(),base=canvas.getBoundingClientRect(),c=document.createElement('canvas');c.width=canvas.width;c.height=canvas.height;const ctx=c.getContext('2d')!;ctx.drawImage(canvas,0,0);const ratio=canvas.width/base.width;return [[0,0,canvas.width,canvas.height],[(slot.left-base.left)*ratio,(slot.top-base.top)*ratio,slot.width*ratio,slot.height*ratio]].map(([x,y,w,h])=>{const data=ctx.getImageData(x,y,w,h).data,set=new Set<string>();for(let i=0;i<data.length;i+=16)set.add(`${data[i]},${data[i+1]},${data[i+2]}`);return set.size;});});expect(colors[0]).toBeGreaterThan(30);expect(colors[1]).toBeGreaterThan(30);
 await page.locator('#classic-stage').screenshot({path:info.outputPath('classic-first-wave.png')});
 await page.locator('#classic-stage').focus();await page.keyboard.down('ArrowLeft');await expect.poll(async()=>Number(await shell.getAttribute('data-x'))).toBeLessThan(-14.6);await page.keyboard.up('ArrowLeft');await expect.poll(async()=>Number(await page.locator('#classic-canvas').getAttribute('data-camera-x'))).toBeGreaterThan(14.6);await page.keyboard.down('KeyD');await expect.poll(async()=>Number(await shell.getAttribute('data-x'))).toBeGreaterThan(-1);await page.keyboard.up('KeyD');await page.keyboard.down('Space');await expect.poll(async()=>Number(await shell.getAttribute('data-shots'))).toBeGreaterThan(2);await expect.poll(async()=>Number(await shell.getAttribute('data-kills')),{timeout:20000}).toBeGreaterThan(0);await expect(page.locator('#classic-canvas')).toHaveAttribute('data-telemetry',/^1:\d+:\d+:\d+:playing$/);await expect(shell).toHaveAttribute('data-controls','keyboard');await page.locator('#classic-stage').screenshot({path:info.outputPath('classic-combat.png')});await page.keyboard.up('Space');
 await page.keyboard.press('KeyP');await expect(shell).toHaveAttribute('data-state','paused');const time=await shell.getAttribute('data-time');await page.waitForTimeout(350);await expect(shell).toHaveAttribute('data-time',time!);await page.keyboard.press('KeyP');await expect(shell).toHaveAttribute('data-state','countdown');await page.waitForTimeout(400);await expect(shell).toHaveAttribute('data-time',time!);await page.keyboard.press('KeyP');await expect(shell).toHaveAttribute('data-state','paused');await expect(page.locator('#classic-countdown')).toBeHidden();await page.keyboard.press('KeyP');await expect(shell).toHaveAttribute('data-state','playing');await page.locator('#classic-pause').click();await closeGameSettings(page);await page.locator('#classic-restart').click();await expect(shell).toHaveAttribute('data-state','countdown');await expect(shell).toHaveAttribute('data-time','0');await expect(shell).toHaveAttribute('data-shots','0');await expect(page.locator('#classic-score')).toHaveText('000000');await expect(shell).toHaveAttribute('data-state','playing');await page.locator('#classic-pause').click();await closeGameSettings(page);await page.locator('#classic-review').click();await expect(entry).toBeVisible();await page.keyboard.press('Escape');await expect(entry).toBeHidden();await page.reload();await expect(entry).toBeHidden();expect(errors).toEqual([]);
});
test('classic mobile: simultaneous horizontal touch movement and held fire, cancellation and remembered confirmations',async({page,context},info)=>{
 test.skip(info.project.name!=='mobile');test.setTimeout(180000);await page.goto('/de/jackinvaders/');await expect(page.locator('#invaders-entry')).toBeHidden();const shell=page.locator('#classic-shell');await expect(shell).toHaveAttribute('data-state','ready',{timeout:60000});await closeGameSettings(page);await page.locator('#classic-start').click();await expect(shell).toHaveAttribute('data-state','playing');
 const touch=page.locator('.classic-touch'),fireButton=page.getByRole('button',{name:'Feuern',exact:true});
 await expect(touch).toBeVisible();await expect(fireButton).toHaveAttribute('id','classic-fire');
 await expect(fireButton).toHaveText('');await expect(fireButton.locator('svg')).toHaveAttribute('aria-hidden','true');
 await expect(page.locator('#classic-pad')).toHaveAccessibleName('Bewegen');await expect(page.locator('#classic-pad')).toHaveText('');
 await expect(page.locator('#classic-pad .classic-pad-direction')).toHaveCount(2);
 await expect(page.locator('#classic-pause svg')).toHaveCount(1);
 await page.locator('#classic-pad').scrollIntoViewIfNeeded();const p=(await page.locator('#classic-pad').boundingBox())!,f=(await page.locator('#classic-fire').boundingBox())!;expect(f.width).toBeGreaterThanOrEqual(90);expect(p.width).toBeGreaterThan(200);expect(f.x-(p.x+p.width)).toBeGreaterThanOrEqual(17);const aim={x:p.x+p.width/2,y:p.y+p.height/2,id:1},fire={x:f.x+f.width/2,y:f.y+f.height/2,id:2},cdp=await context.newCDPSession(page);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[aim]});await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{...aim,x:aim.x+75}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{...aim,x:aim.x+75},fire]});await expect.poll(async()=>Number(await shell.getAttribute('data-x'))).toBeGreaterThan(10);await expect.poll(async()=>Number(await shell.getAttribute('data-shots'))).toBeGreaterThan(2);await expect(page.locator('#classic-fire')).toHaveAttribute('data-held','true');await cdp.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});await expect(page.locator('#classic-fire')).toHaveAttribute('data-held','false');const x=await shell.getAttribute('data-x'),shots=await shell.getAttribute('data-shots');await page.waitForTimeout(350);await expect(shell).toHaveAttribute('data-x',x!);await expect(shell).toHaveAttribute('data-shots',shots!);await page.locator('#classic-stage').screenshot({path:info.outputPath('classic-mobile.png')});await page.locator('#classic-stage').focus();await page.keyboard.press('ArrowLeft');await expect(shell).toHaveAttribute('data-controls','keyboard');await expect(page.locator('#classic-pad')).toBeHidden();await page.reload();await expect(page.locator('#invaders-entry')).toBeHidden();await expect(shell).toHaveAttribute('data-state','ready',{timeout:60000});
});
test('classic mode keeps documents and portal reachable if WebGL is unavailable',async({page})=>{
 await page.addInitScript(()=>{const original=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(this:HTMLCanvasElement,type:string,...args:unknown[]){if(type.includes('webgl'))return null;return Reflect.apply(original,this,[type,...args]);} as typeof original;});await page.goto('/fr/jackinvaders/');await expect(page.locator('#invaders-entry')).toBeHidden();await expect(page.locator('#classic-shell')).toHaveAttribute('data-state','error');await expect(page.locator('#classic-start')).toBeDisabled();await expect(page.locator('#classic-title')).toHaveText('WebGL');await expect(page.locator('.classic-heading a')).toHaveAttribute('href','/fr/');await expect(page.locator('#classic-overlay .classic-docs')).toHaveCount(0);
 await closeGameSettings(page);await page.locator('#classic-review').click();await expect(page.locator('#invaders-entry')).toBeVisible();
 for(const kind of ['privacy','terms','usage'])await expect(page.locator(`#invaders-entry nav a[href="/fr/jackinvaders-${kind}/"]`)).toBeVisible();
 await page.locator('#invaders-confirm').click();await expect(page.locator('#invaders-entry')).toBeHidden();
});

test('cockpit passes directly underneath the nearby asteroid ceiling',async({page},info)=>{
 test.setTimeout(90000);await page.goto('/en/jackinvaders/');await expect(page.locator('#invaders-entry')).toBeHidden();const shell=page.locator('#classic-shell');await expect(shell).toHaveAttribute('data-state','ready',{timeout:60000});await closeGameSettings(page);await page.locator('#classic-start').click();await expect(shell).toHaveAttribute('data-state','playing');await page.locator('#classic-stage').focus();await page.keyboard.down('ArrowRight');await expect.poll(async()=>Number(await shell.getAttribute('data-x')),{intervals:[16,16,16]}).toBeGreaterThan(3.2);await page.keyboard.up('ArrowRight');await page.locator('#classic-stage').screenshot({path:info.outputPath('classic-under-asteroid.png')});await page.keyboard.press('KeyP');await expect(shell).toHaveAttribute('data-state','paused');
});

for(const lang of ['en','de','es','fr'])test('old cockpit bookmark redirects to the sole game: '+lang,async({page})=>{await page.goto('/'+lang+'/jackinvaders-classic/?from=bookmark#game');await expect(page).toHaveURL(new RegExp('/'+lang+'/jackinvaders/\\?from=bookmark#game$'));await expect(page.locator('#classic-shell')).toHaveCount(1);await expect(page.locator('#invaders-shell')).toHaveCount(0);});

test('music and effects are independent, gesture-unlocked and quiet during pause/countdown',async({page})=>{
 test.setTimeout(120000);
 await page.addInitScript(()=>{
  const contexts:AudioContext[]=[];let notes=0;const Native=window.AudioContext;
  window.AudioContext=class extends Native{constructor(){super();contexts.push(this);}};
  const create=Native.prototype.createOscillator;Native.prototype.createOscillator=function(){notes++;return create.call(this);};
  Object.assign(window,{audioProbe:()=>({contexts:contexts.length,notes,states:contexts.map(c=>c.state)})});
 });
 await page.goto('/en/jackinvaders/');
 const shell=page.locator('#classic-shell');
 await expect(page.locator('#invaders-entry')).toBeHidden();await expect(shell).toHaveAttribute('data-state','ready',{timeout:60000});
 const probe=()=>page.evaluate(()=>(window as unknown as {audioProbe:()=>{contexts:number;notes:number;states:string[]}}).audioProbe());
 expect((await probe()).contexts).toBe(0);
 await expect(page.locator('#classic-music')).toBeChecked();await expect(page.locator('#classic-sound')).toBeChecked();
 await setGameAudio(page,'classic',{sound:false});await closeGameSettings(page);await page.locator('#classic-start').click();
 await expect(shell).toHaveAttribute('data-state','countdown');expect((await probe()).notes).toBe(0);
 await expect(shell).toHaveAttribute('data-state','playing');await expect(shell).toHaveAttribute('data-music','playing');
 await expect.poll(async()=>(await probe()).notes).toBeGreaterThan(3);
 await page.locator('#classic-pause').click();await expect(shell).toHaveAttribute('data-music','silent');
 await expect.poll(async()=>(await probe()).states).toEqual(['suspended']);
 const stopped=(await probe()).notes;await page.waitForTimeout(300);expect((await probe()).notes).toBe(stopped);
 await setGameAudio(page,'classic',{music:false});await setGameAudio(page,'classic',{sound:true});await closeGameSettings(page);await page.locator('#classic-start').click();
 await expect(shell).toHaveAttribute('data-state','playing');await expect(shell).toHaveAttribute('data-music','silent');
 await page.locator('#classic-stage').focus();const before=(await probe()).notes;await page.keyboard.down('Space');
 await expect.poll(async()=>(await probe()).notes).toBeGreaterThan(before);await page.keyboard.up('Space');await page.locator('#classic-pause').click();
 expect((await probe()).contexts).toBe(1);
});

test('Invaders console shares Racer menu styling, icons and accessible independent switches',async({page},info)=>{
 test.setTimeout(90000);await page.goto('/de/jackinvaders/');
 await expect(page.locator('#invaders-entry')).toBeHidden();const shell=page.locator('#classic-shell');await expect(shell).toHaveAttribute('data-state','ready',{timeout:60000});
 const menu=page.getByRole('dialog',{name:'Halte die Linie.'});await expect(menu).toBeVisible();
 await expect(menu.locator('#classic-start .race-icon')).toHaveCount(1);await expect(menu.locator('#classic-fullscreen')).toHaveCount(0);await expect(page.locator('#classic-hud-fullscreen')).toBeVisible();
 for(const id of ['sound','music'])await expect(menu.locator('#classic-'+id)).toHaveCount(0);
 await expect(menu.locator('#classic-auto')).toHaveCount(0);
 await page.locator('[data-game-settings-open]').click();const settings=page.locator('#game-audio-settings');await settings.locator('#classic-auto').check();await expect(settings.locator('#classic-auto')).toBeChecked();await settings.locator('#classic-auto').uncheck();await settings.locator('.game-audio-done').click();
 const sizes=await menu.evaluate(node=>{const box=node.getBoundingClientRect(),stage=document.querySelector('#classic-stage')!.getBoundingClientRect(),start=node.querySelector('#classic-start')!.getBoundingClientRect(),grid=node.querySelector('.game-play-actions')!.getBoundingClientRect();return {contained:box.left>=stage.left&&box.right<=stage.right+1,button:start.width,grid:grid.width,columns:getComputedStyle(node.querySelector('.game-play-actions')!).gridTemplateColumns.split(' ').length};});
 // Long phone menus use one outer scroller instead of a clipped inner card.
 await expect(page.locator('#classic-overlay')).toHaveCSS('overflow-y','auto');await expect(menu).toHaveCSS('overflow-y','visible');
 expect(sizes.contained).toBe(true);expect(Math.abs(sizes.button-sizes.grid)).toBeLessThan(2);expect(sizes.columns).toBe(1);await expect(menu.locator('.game-play-actions button:visible')).toHaveCount(1);await expect(page.locator('#classic-restart')).toBeHidden();
 await page.locator('#classic-stage').screenshot({path:info.outputPath('invaders-start-menu.png')});
 await closeGameSettings(page);await page.locator('#classic-start').click();await expect(shell).toHaveAttribute('data-state','playing');await page.locator('#classic-pause').click();
 await expect(page.locator('#classic-start [data-label]')).toHaveText('Weiter');await expect(page.locator('#classic-start .race-icon')).toHaveCount(1);await expect(page.locator('#classic-restart .race-icon')).toHaveCount(1);
 await page.locator('#classic-stage').screenshot({path:info.outputPath('invaders-pause-menu.png')});
 await closeGameSettings(page);await page.locator('#classic-review').click();await expect(page.locator('#invaders-entry')).toBeVisible();
});

async function finishFixture(page:import('@playwright/test').Page){
 // Test-only Vite response fixture: no production debug/state mutation interface.
 await page.route('**/src/lib/classic-invaders-engine.ts*',async route=>{
  const response=await route.fetch(),source=await response.text();
  const renamed=source.replace('export function newClassic(', 'function fixtureOriginalNewClassic(');
  expect(renamed).not.toBe(source);
  await route.fulfill({response,body:renamed+`\nexport function newClassic(seed){const s=fixtureOriginalNewClassic(seed);Object.assign(s,{time:50,score:80,kills:4,shots:20,hits:2,lives:1,shields:[],bolts:[{id:99999,x:0,z:16.5,friendly:false}],march:99,enemyFire:99,ufoDelay:99});return s;}\n`});
 });
}
test('Invaders global ranking: periods, game-over preview, neighbours and voluntary single publication',async({page},info)=>{
 test.setTimeout(180000);await finishFixture(page);
 const calls:{path:string;body:any}[]=[];let published=false;
 const id='aaaaaaaa-0000-0000-0000-000000000001',own={rank:5,points:80,wave:1,kills:4,elapsedMs:50000,isOwn:true};
 await page.route('**/api/v1/games/invaders/**',async route=>{
  const req=route.request(),url=new URL(req.url()),body=req.postDataJSON();calls.push({path:url.pathname+url.search,body});
  if(url.pathname.endsWith('/tickets/'))return route.fulfill({status:201,json:{ticket:'b'.repeat(64)}});
  if(url.pathname.endsWith('/leaderboard/'))return route.fulfill({json:{entries:published?[own]:[{...own,rank:1,points:200,isOwn:false}],ownRun:published?own:null}});
  if(url.pathname.endsWith('/preview/'))return route.fulfill({json:{rank:5,entries:[{...own,rank:3,points:100,isOwn:false},{...own,rank:4,points:90,isOwn:false},own,{...own,rank:6,points:70,isOwn:false},{...own,rank:7,points:60,isOwn:false}]}});
  if(url.pathname.endsWith('/runs/')){published=true;return route.fulfill({status:201,json:{runId:id}});}
  return route.abort();
 });
 await page.goto('/de/jackinvaders/');await expect(page.locator('#invaders-entry')).toBeHidden();
 await expect(page.locator('#classic-shell')).toHaveAttribute('data-state','ready',{timeout:60000});
 await expect(page.locator('#invaders-board-rows tr')).toHaveCount(1);
 for(const period of ['week','month','all']){await page.locator(`[data-board-period=${period}]`).click();await expect(page.locator('#invaders-board-results')).not.toHaveAttribute('aria-busy','true');}
 expect(calls.filter(c=>c.path.includes('/tickets/'))).toHaveLength(0);
 await closeGameSettings(page);await page.locator('#classic-start').click();await expect(page.locator('#classic-shell')).toHaveAttribute('data-state','gameover');
 const dialog=page.locator('#invaders-rank-dialog');await expect(dialog).toBeVisible();await expect(page.locator('#invaders-preview-rank')).toHaveText('#5');await expect(page.locator('#invaders-preview-rows tr')).toHaveCount(5);
 expect(calls.filter(c=>c.path.includes('/tickets/'))).toHaveLength(1);expect(calls.filter(c=>c.path.includes('/runs/'))).toHaveLength(0);
 const preview=calls.find(c=>c.path.includes('/preview/'))!.body;expect(Object.keys(preview).sort()).toEqual(['board','period','points','wave','kills'].sort());
 expect(preview.board.game).toBe('jackinvaders');expect(preview.points).toBe(80);
 await page.screenshot({path:info.outputPath('invaders-rank-preview.png')});
 await page.locator('#invaders-rank-cancel').click();await expect(dialog).not.toBeVisible();expect(published).toBe(false);
 await page.locator('#invaders-submit-run').click();await expect(dialog).toBeVisible();await page.locator('[data-preview-period=week]').click();await expect(page.locator('#invaders-preview-results')).not.toHaveAttribute('aria-busy','true');
 await page.locator('#invaders-rank-publish').click();await expect(dialog).not.toBeVisible();await expect(page.locator('#invaders-submit-run')).toBeDisabled();await expect(page.locator('#invaders-board-own')).toContainText('#5');
 const submissions=calls.filter(c=>c.path.includes('/runs/'));expect(submissions).toHaveLength(1);expect(submissions[0].body.ticket).toBe('b'.repeat(64));
 expect(submissions[0].body.result).toMatchObject({points:80,wave:1,kills:4,hits:3,reason:'lives',shots:20,ufoKills:0});
 expect(calls.some(c=>c.path.includes('ownRun='+id))).toBe(true);
 expect(calls.filter(c=>c.path.includes('/leaderboard/')).map(c=>new URL('https://test'+c.path).searchParams.get('period'))).toEqual(expect.arrayContaining(['today','week','month','all']));
 await expect(page.locator('#invaders-board-results')).not.toHaveAttribute('aria-busy','true');
 await page.screenshot({path:info.outputPath('invaders-leaderboard.png')});
});

test('Invaders ranking failures remain nonfatal and unpublished results stay unpublished',async({page})=>{
 test.setTimeout(90000);await finishFixture(page);let writes=0;
 await page.route('**/api/v1/games/invaders/**',async route=>{if(route.request().url().includes('/runs/'))writes++;await route.fulfill({status:503,json:{error:'invaders_disabled'}});});
 await page.goto('/en/jackinvaders/');await expect(page.locator('#invaders-entry')).toBeHidden();
 await expect(page.locator('#invaders-board-retry')).toHaveCount(0);await closeGameSettings(page);await page.locator('#classic-start').click();await expect(page.locator('#classic-shell')).toHaveAttribute('data-state','gameover');
 await expect(page.locator('#invaders-rank-dialog')).toBeVisible();await expect(page.locator('#invaders-rank-publish')).toBeDisabled();await expect(page.locator('#invaders-rank-submit-status')).toContainText('offline');
 await page.locator('#invaders-rank-cancel').click();expect(writes).toBe(0);await closeGameSettings(page);await page.locator('#classic-review').click();await expect(page.locator('#invaders-entry')).toBeVisible();await page.keyboard.press('Escape');await expect(page.locator('#invaders-entry')).toBeHidden();expect(writes).toBe(0);
});

test('fighter-style sight remains on the firing column, reports real slots and hides in menus',async({page},info)=>{
 test.setTimeout(120000);await page.goto('/en/jackinvaders/');await expect(page.locator('#invaders-entry')).toBeHidden();
 const shell=page.locator('#classic-shell'),sight=page.locator('#classic-reticle');await expect(shell).toHaveAttribute('data-state','ready',{timeout:60000});await expect(sight).toBeHidden();
 await closeGameSettings(page);await page.locator('#classic-start').click();await expect(shell).toHaveAttribute('data-state','countdown');await expect(sight).toBeHidden();await expect(shell).toHaveAttribute('data-state','playing');await expect(sight).toBeVisible();await expect(sight).toHaveAttribute('aria-hidden','true');await expect(sight).toHaveAttribute('data-available','3');
 const layout=await sight.evaluate(node=>{const box=node.getBoundingClientRect(),stage=document.querySelector('#classic-stage')!.getBoundingClientRect();return {width:box.width,center:(box.left+box.width/2-stage.left)/stage.width,y:(box.top+box.height/2-stage.top)/stage.height,pointer:getComputedStyle(node).pointerEvents};});
 expect(layout.width).toBeLessThanOrEqual(220);expect(layout.center).toBeCloseTo(.5,3);expect(layout.y).toBeGreaterThan(.2);expect(layout.y).toBeLessThan(.5);expect(layout.pointer).toBe('none');
 await expect(sight.locator('[data-reticle-slot]')).toHaveCount(3);await expect(sight.locator('svg')).toHaveCount(1);
 await page.locator('#classic-stage').focus();await page.keyboard.down('Space');await expect.poll(async()=>Number(await shell.getAttribute('data-shots'))).toBeGreaterThan(0);await expect.poll(async()=>Number(await sight.getAttribute('data-available'))).toBeLessThan(3);await page.keyboard.up('Space');
 await page.screenshot({path:info.outputPath('invaders-fighter-hud.png')});
 await page.keyboard.press('KeyP');await expect(shell).toHaveAttribute('data-state','paused');await expect(sight).toBeHidden();
});

for(const reduced of [false,true])test(`canopy damage: persistent hit stages, final break and safe restart (${reduced?'reduced':'normal'} motion)`,async({page},info)=>{
 test.setTimeout(150000);await page.emulateMedia({reducedMotion:reduced?'reduce':'no-preference'});
 await page.addInitScript(()=>{
  const original=Element.prototype.animate;Object.assign(window,{damageAnimationCount:0});
  Element.prototype.animate=function(...args:Parameters<typeof original>){if(this.classList.contains('damage-flash')||this.classList.contains('glass-shard'))(window as unknown as {damageAnimationCount:number}).damageAnimationCount++;return original.apply(this,args);};
 });
 await page.route('**/src/lib/classic-invaders-engine.ts*',async route=>{
  const response=await route.fetch(),source=await response.text();
  const patched=source.replace('export function newClassic(','function damageFixtureNewClassic(').replace('export function stepClassic(','function damageFixtureStepClassic(');
  expect(patched).not.toBe(source);
  await route.fulfill({response,body:patched+`\nexport function newClassic(seed){const s=damageFixtureNewClassic(seed);Object.assign(s,{shields:[],march:99,enemyFire:99,ufoDelay:99});return s;}\nexport function stepClassic(s,input,dt){if(s.phase==='playing'&&s.invulnerable<=0&&!s.bolts.some(b=>!b.friendly))s.bolts.push({id:s.id++,x:s.x,z:16.5,friendly:false});return damageFixtureStepClassic(s,input,dt);}\n`});
 });
 await page.goto('/en/jackinvaders/');await expect(page.locator('#invaders-entry')).toBeHidden();
 const shell=page.locator('#classic-shell'),damage=page.locator('#classic-damage');await expect(shell).toHaveAttribute('data-state','ready',{timeout:60000});await expect(damage).toHaveAttribute('data-level','0');
 await page.evaluate(()=>{
  const shell=document.querySelector('#classic-shell')!;
  new MutationObserver(()=>{if(shell.getAttribute('data-state')==='ending')Object.assign(window,{damageEndingCapture:{menuHidden:(document.querySelector('#classic-overlay') as HTMLElement).hidden,rankOpen:(document.querySelector('#invaders-rank-dialog') as HTMLDialogElement).open,shattered:document.querySelector('#classic-damage')?.getAttribute('data-shattered')}});}).observe(shell,{attributes:true,attributeFilter:['data-state']});
 });
 await closeGameSettings(page);await page.locator('#classic-start').click();await expect(damage).toHaveAttribute('data-level','1');await page.locator('#classic-stage').focus();await page.keyboard.press('KeyP');await expect(shell).toHaveAttribute('data-state','paused');await expect(damage).toHaveAttribute('data-level','1');
 await page.waitForTimeout(300);await expect(damage).toHaveAttribute('data-level','1');
 expect(await damage.evaluate(node=>getComputedStyle(node).pointerEvents)).toBe('none');
 if(reduced){expect(await damage.locator('.damage-flash').evaluate(node=>getComputedStyle(node).display)).toBe('none');expect(await page.evaluate(()=>(window as unknown as {damageAnimationCount:number}).damageAnimationCount)).toBe(0);}
 await page.keyboard.press('KeyP');await expect(shell).toHaveAttribute('data-state','countdown');await expect(damage).toHaveAttribute('data-level','1');
 await expect(damage).toHaveAttribute('data-level','2');await expect(damage.locator('[data-crack-level="1"]')).toBeVisible();await expect(damage.locator('[data-crack-level="2"]')).toBeVisible();
 await page.screenshot({path:info.outputPath(`canopy-damage-${reduced?'reduced':'normal'}.png`)});
 await expect(shell).toHaveAttribute('data-state','gameover');await expect(damage).toHaveAttribute('data-shattered','true');await expect(damage).toHaveAttribute('data-level','3');
 expect(await page.evaluate(()=>(window as unknown as {damageEndingCapture:unknown}).damageEndingCapture)).toEqual({menuHidden:true,rankOpen:false,shattered:'true'});
 await expect(page.locator('#invaders-rank-dialog')).toBeVisible();await page.locator('#invaders-rank-cancel').click();await closeGameSettings(page);await page.locator('#classic-start').click();await expect(shell).toHaveAttribute('data-state','countdown');await expect(damage).toHaveAttribute('data-level','0');await expect(damage).toHaveAttribute('data-shattered','false');
 await page.keyboard.press('KeyP');
});
