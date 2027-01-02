import {test,expect,type Page} from './fixtures';
import {fighterQuestions,type FighterLevel} from '../src/lib/calcu-fighter-engine';
import {fighterCopy} from '../src/lib/calcu-fighter-copy';
import {GAME_CONFIRMATION_KEYS} from '../src/lib/game-confirmations';
import {FIGHTER_MOVES,DOJO_TECHNIQUES,FIGHTER_CEREMONY_TIMING as CEREMONY,FIGHTER_CEREMONY_MS,FIGHTER_EXAM_INTRO_MS,FIGHTER_REFEREE_MS,FIGHTER_ROUND_GAP_MS,fighterCombatEvents,fighterFinishEvents} from '../src/lib/calcu-fighter-motion';
import {DOJO_IDS,BELT_COLORS,DOJO_PROGRESS_KEY,dojoProgress,dojoLearn,dojoEquation,dojoMusic,dojoImage} from '../src/lib/calcu-fighter-dojos';
import {DOJO_SESSION_KEY} from '../src/lib/calcu-fighter-dojo-session';
import {DOJO_CURRICULUM,DOJO_LEGACY_CURRICULUM,dojoCurriculum,dojoLegacyCurriculum,dojoLearningQuestion,type LearningQuestion} from '../src/lib/calcu-fighter-curriculum';
import {dojoCopy} from '../src/lib/calcu-fighter-dojo-copy';
const route='/de/jacktools-calcu-fighter/',settings='jacktools.calcu-fighter.settings.v1';
type Mock={online:boolean;starts:number;previews:number;publishes:number;lists:string[];answers:any[]};
const mocks=new WeakMap<Page,Mock>(),errors=new WeakMap<Page,string[]>();
test.beforeEach(async({page})=>{
 const state:Mock={online:true,starts:0,previews:0,publishes:0,lists:[],answers:[]};mocks.set(page,state);const failures:string[]=[];errors.set(page,failures);page.on('pageerror',e=>failures.push(e.message));
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.addInitScript(key=>{if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({sound:false,music:false}));},settings);
 await page.route('**/api/v1/games/**',async r=>{
  const url=new URL(r.request().url()),body=r.request().postDataJSON();if(!url.pathname.includes('/calcu-fighter/')||!state.online){await r.fulfill({status:503,json:{error:'unavailable'}});return;}
  if(url.pathname.includes('/tickets/')){state.starts++;await r.fulfill({status:201,json:{ticket:'a'.repeat(64)}});}
  else if(url.pathname.includes('/preview/')){state.previews++;await r.fulfill({json:{rank:2,entries:[{rank:1,correct:10,responseMs:1000},{rank:2,correct:body.correct,responseMs:body.responseMs,isOwn:true},{rank:3,correct:4,responseMs:80000}]}});}
  else if(url.pathname.includes('/runs/')){state.publishes++;state.answers=body.answers;await r.fulfill({status:201,json:{runId:'aaaaaaaa-0000-0000-0000-000000000001'}});}
  else if(url.pathname.includes('/recent/'))await r.fulfill({json:{entries:[{rank:3,difficulty:'hard',correct:8,responseMs:40000,publishedAt:'2027-01-01T10:00:00Z'},{rank:1,difficulty:'easy',correct:10,responseMs:25000,publishedAt:'2027-01-01T09:00:00Z'}]}});
  else {const period=url.searchParams.get('period')!;state.lists.push(period);await r.fulfill({json:{entries:[{rank:1,correct:period==='week'?7:9,responseMs:30000}]}});}
 });
});
test.afterEach(async({page})=>expect(errors.get(page)).toEqual([]));
async function open(page:Page,level:FighterLevel='easy'){
 await page.goto(route);await expect(page.locator('#fighter-shell')).toHaveAttribute('data-state','menu');await page.locator('[data-fighter-mode=duel]').click();await page.locator(`input[name=fighter-level][value=${level}]`).check();
}
async function begin(page:Page,level:FighterLevel='easy'){
 await page.clock.install();await open(page,level);await page.locator('#fighter-start').click();await expect(page.locator('#fighter-shell')).toHaveAttribute('data-state','countdown');await page.clock.runFor(3400);await expect(page.locator('#fighter-shell')).toHaveAttribute('data-state','question');
 const seed=Number(await page.locator('#fighter-shell').getAttribute('data-seed'));return fighterQuestions(seed,level);
}
async function complete(page:Page,correct=10){
 const questions=await begin(page),moves=new Set<string>();
 for(let i=0;i<10;i++){
  const q=questions[i],value=i<correct?q.value:q.choices.find(v=>v!==q.value)!,index=q.choices.indexOf(value);
  if(i===0)await page.keyboard.press(String(index+1));else await page.locator(`[data-fighter-answer="${index}"]`).click();
  await expect(page.locator('#fighter-shell')).toHaveAttribute('data-state',i===9&&correct!==5?'finish':'combat');moves.add((await page.locator('#fighter-shell').getAttribute('data-move'))!);await page.clock.runFor(1550);
  if(i<9)await expect(page.locator('#fighter-round')).toHaveText(String(i+2));
 }
 expect(moves.size).toBe(10);
 await expect(page.locator('#fighter-shell')).toHaveAttribute('data-state','finish');await page.clock.runFor(2400);await expect(page.locator('#fighter-shell')).toHaveAttribute('data-state','result');
}

test('new visitors explicitly acknowledge both documents, cannot escape the dialog, and confirmations persist without an age gate',async({page})=>{
 await page.addInitScript(key=>{if(!sessionStorage.getItem('cf-new-visitor')){localStorage.removeItem(key);sessionStorage.setItem('cf-new-visitor','yes');}},GAME_CONFIRMATION_KEYS.fighter);
 await page.goto(route);const dialog=page.locator('#fighter-entry');await expect(dialog).toBeVisible();await expect(dialog.locator('input[type=checkbox]')).toHaveCount(2);await expect(dialog).not.toContainText('18');
 await page.keyboard.press('Escape');await expect(dialog).toBeVisible();await dialog.locator('[name=privacy]').check();await expect(page.locator('#fighter-confirm')).toBeDisabled();await dialog.locator('[name=terms]').check();await page.locator('#fighter-confirm').click();await expect(dialog).toBeHidden();await expect(page.locator('#fighter-shell')).toHaveAttribute('data-state','menu');
 await page.reload();await expect(dialog).toBeHidden();await page.locator('#fighter-privacy').click();await expect(dialog).toBeVisible();await dialog.locator('[name=privacy]').uncheck();await page.keyboard.press('Escape');await expect(dialog).toBeVisible();await expect(dialog.locator('.game-exit-entry')).toHaveAttribute('href','/de/');
});

test('thinking has animated footwork and guard movement, while pause and reduced-motion freeze the rig',async({page})=>{
 await page.emulateMedia({reducedMotion:'no-preference'});await begin(page);const canvas=page.locator('#fighter-canvas'),pixels=()=>canvas.evaluate((c:HTMLCanvasElement)=>c.toDataURL());
 const first=await pixels();await page.clock.runFor(800);expect(await pixels()).not.toBe(first);
 await page.emulateMedia({reducedMotion:'reduce'});await page.clock.runFor(100);const still=await pixels();await page.clock.runFor(800);expect(await pixels()).toBe(still);
 await page.emulateMedia({reducedMotion:'no-preference'});await page.clock.runFor(100);await page.locator('#fighter-pause').click();await page.clock.runFor(100);const paused=await pixels();await page.clock.runFor(3000);expect(await pixels()).toBe(paused);
});

test('swing and impact sounds follow each move’s contacts, do not replay on resume and never award extra combo points',async({page},info)=>{
 await page.addInitScript(key=>localStorage.setItem(key,JSON.stringify({sound:true,music:false})),settings);
 await page.emulateMedia({reducedMotion:'no-preference'});const q=await begin(page);
 await page.evaluate(async()=>{
  const moduleUrl=new URL('/src/lib/calcu-fighter-audio.ts',location.href).href,{FighterAudio}=await import(moduleUrl),original=FighterAudio.prototype.fight;
  (window as any).__fightCues=[];FighterAudio.prototype.fight=function(kind:any,heavy:any,variant:any){(window as any).__fightCues.push(kind);return original.call(this,kind,heavy,variant);};
 });
 await page.locator(`[data-fighter-answer="${q[0].choices.indexOf(q[0].value)}"]`).click();const id=await page.locator('#fighter-shell').getAttribute('data-move'),move=FIGHTER_MOVES.findIndex(m=>m.id===id);expect(move).toBeGreaterThanOrEqual(0);
 const events=fighterCombatEvents(move),firstHit=events.find(e=>e.kind==='impact')!.at*1500,cues=()=>page.evaluate(()=>(window as any).__fightCues as string[]);
 await page.clock.runFor(firstHit-75);expect((await cues()).filter(c=>c==='impact')).toHaveLength(0);await page.clock.runFor(120);expect((await cues()).filter(c=>c==='impact')).toHaveLength(1);await page.screenshot({path:info.outputPath('articulated-contact.png')});
 await page.locator('#fighter-pause').click();const before=await cues();await page.clock.runFor(30000);expect(await cues()).toEqual(before);await page.locator('#fighter-start').click();await page.clock.runFor(3320);expect(await cues()).toEqual(before);await page.clock.runFor(1600);expect(await cues()).toEqual(events.map(e=>e.kind));await expect(page.locator('#fighter-player-score')).toHaveAttribute('aria-valuenow','1');await expect(page.locator('#fighter-cpu-score')).toHaveAttribute('aria-valuenow','0');
});

test('round announcements sit above the countdown inside the arena, replace the header round info and return for each new question',async({page},info)=>{
 await page.clock.install();await open(page);await expect(page.locator('.fighter-scoreboard>div:visible')).toHaveCount(2);await expect(page.locator('.fighter-scoreboard #fighter-round')).toHaveCount(0);await expect(page.locator('#fighter-round-intro')).toBeHidden();
 await page.locator('#fighter-start').click();await expect(page.locator('#fighter-round-intro')).toBeVisible();await expect(page.locator('.fighter-round-card')).toContainText(fighterCopy.de.round);await expect(page.locator('.fighter-round-card')).not.toContainText('/ 10');await expect(page.locator('.fighter-round-card small')).toHaveCount(0);await expect(page.locator('#fighter-round')).toHaveText('1');await expect(page.locator('#fighter-countdown strong')).toHaveText('3');
 for(const viewport of [{width:1440,height:940},{width:390,height:844},{width:320,height:568},{width:844,height:390}]){
  await page.setViewportSize(viewport);await page.clock.runFor(50);
  expect(await page.locator('.fighter-round-card>span').evaluate(el=>parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(22);
  const stage=(await page.locator('.fighter-stage').boundingBox())!,card=(await page.locator('.fighter-round-card').boundingBox())!,digit=(await page.locator('#fighter-countdown strong').boundingBox())!;
  expect(card.y).toBeGreaterThanOrEqual(stage.y);expect(card.y+card.height).toBeLessThanOrEqual(digit.y);expect(digit.y+digit.height).toBeLessThanOrEqual(stage.y+stage.height);expect(card.x).toBeGreaterThanOrEqual(stage.x);expect(card.x+card.width).toBeLessThanOrEqual(stage.x+stage.width);
  await page.screenshot({path:info.outputPath(`round-intro-${viewport.width}x${viewport.height}.png`)});
 }
 await page.clock.runFor(3300);await expect(page.locator('#fighter-countdown')).toBeHidden();await expect(page.locator('#fighter-shell')).toHaveAttribute('data-state','question');await page.clock.runFor(1700);await expect(page.locator('#fighter-round-intro')).toBeHidden();
 const seed=Number(await page.locator('#fighter-shell').getAttribute('data-seed')),q=fighterQuestions(seed,'easy')[0];await page.locator(`[data-fighter-answer="${q.choices.indexOf(q.value)}"]`).click();await expect(page.locator('#fighter-round-intro')).toBeHidden();await page.clock.runFor(1550);await expect(page.locator('#fighter-round-intro')).toBeVisible();await expect(page.locator('#fighter-round')).toHaveText('2');await expect(page.locator('#fighter-countdown')).toBeHidden();await page.clock.runFor(1700);await expect(page.locator('#fighter-round-intro')).toBeHidden();
});

test('approved dojo artwork and large touch answers fit desktop, portrait, landscape and short viewports',async({page},info)=>{
 const q=await begin(page);expect(q).toHaveLength(10);
 for(const viewport of [{width:1440,height:940},{width:1280,height:720},{width:1280,height:801},{width:1440,height:820},{width:390,height:844},{width:320,height:568},{width:844,height:390}]){
  await page.setViewportSize(viewport);await page.clock.runFor(50);await expect(page.locator('.site-header')).toBeHidden();await expect(page.locator('.site-footer')).toBeHidden();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&document.documentElement.scrollHeight<=innerHeight+1)).toBe(true);
  for(const answer of await page.locator('[data-fighter-answer]').all()){const r=(await answer.boundingBox())!;expect(r.width).toBeGreaterThanOrEqual(60);expect(r.height).toBeGreaterThanOrEqual(44);expect(r.y+r.height).toBeLessThanOrEqual(viewport.height+1);}
  expect(await page.locator('.fighter-scenery').evaluate(el=>(el as HTMLImageElement).complete&&(el as HTMLImageElement).naturalWidth>1000)).toBe(true);
  const x=(await page.locator('#fighter-shell>[data-game-exit]>.game-exit-link').boundingBox())!,pause=(await page.locator('#fighter-pause').boundingBox())!;expect(x.y).toBeCloseTo(pause.y,0);expect(x.height).toBeCloseTo(pause.height,0);
  await page.screenshot({path:info.outputPath(`dojo-${viewport.width}x${viewport.height}.png`)});
 }
});

test('round points start at zero, accumulate for the attacker and persist across questions without duplicate attacks',async({page},info)=>{
 const q=await begin(page);for(const who of ['player','cpu']){await expect(page.locator(`#fighter-${who}-score`)).toHaveAttribute('aria-valuenow','0');await expect(page.locator(`#fighter-${who}-score i[data-empty=true]`)).toHaveCount(10);}
 const index=q[0].choices.indexOf(q[0].value),choice=page.locator(`[data-fighter-answer="${index}"]`);
 if(info.project.name==='mobile')await choice.tap();else await choice.click();await expect(page.locator('#fighter-shell')).toHaveAttribute('data-state','combat');await expect(page.locator('#fighter-player-score')).toHaveAttribute('aria-valuenow','1');await expect(page.locator('#fighter-cpu-score')).toHaveAttribute('aria-valuenow','0');
 await page.keyboard.press('1');await choice.evaluate((b:HTMLButtonElement)=>b.click());await page.clock.runFor(1550);await expect(page.locator('#fighter-round')).toHaveText('2');await expect(page.locator('#fighter-time')).toHaveText('20');await expect(page.locator('#fighter-player-score i[data-empty=false]')).toHaveCount(1);await expect(page.locator('#fighter-cpu-score i[data-empty=false]')).toHaveCount(0);
 const wrong=q[1].choices.findIndex(v=>v!==q[1].value);await page.locator(`[data-fighter-answer="${wrong}"]`).click();await expect(page.locator('#fighter-player-score')).toHaveAttribute('aria-valuenow','1');await expect(page.locator('#fighter-cpu-score')).toHaveAttribute('aria-valuenow','1');await expect(page.locator('#fighter-feedback')).toContainText(String(q[1].value));
 await page.screenshot({path:info.outputPath('attack-feedback.png')});
});

test('a timeout is exactly one computer attack and a new question gets a fresh timer',async({page})=>{
 await begin(page,'hard');await page.clock.runFor(12100);await expect(page.locator('#fighter-shell')).toHaveAttribute('data-state','combat');await expect(page.locator('#fighter-player-score')).toHaveAttribute('aria-valuenow','0');await expect(page.locator('#fighter-cpu-score')).toHaveAttribute('aria-valuenow','1');await expect(page.locator('#fighter-feedback')).toContainText(fighterCopy.de.timeout);await page.clock.runFor(1550);await expect(page.locator('#fighter-round')).toHaveText('2');await expect(page.locator('#fighter-time')).toHaveText('12');
});

test('pause freezes answer time and resumes with three seconds; pausing an attack also preserves its remaining animation',async({page})=>{
 const q=await begin(page);await page.clock.runFor(2100);const time=await page.locator('#fighter-time').textContent();await page.keyboard.press('KeyP');await expect(page.locator('#fighter-shell')).toHaveAttribute('data-state','paused');await page.clock.runFor(60000);await expect(page.locator('#fighter-time')).toHaveText(time!);
 await page.locator('#fighter-start').click();await expect(page.locator('#fighter-countdown')).toBeVisible();await page.clock.runFor(3320);await expect(page.locator('#fighter-shell')).toHaveAttribute('data-state','question');await expect(page.locator('#fighter-time')).toHaveText(time!);
 await page.locator(`[data-fighter-answer="${q[0].choices.indexOf(q[0].value)}"]`).click();await page.clock.runFor(400);await page.locator('#fighter-pause').click();await page.clock.runFor(30000);await page.locator('#fighter-start').click();await page.clock.runFor(3320);await expect(page.locator('#fighter-shell')).toHaveAttribute('data-state','combat');await page.clock.runFor(1200);await expect(page.locator('#fighter-round')).toHaveText('2');
});

test('a finished duel has an explicit publish preview, anonymous neighbours, a success toast and no duplicate publication',async({page},info)=>{
 await complete(page);await expect(page.locator('#fighter-menu-title')).toHaveText(fighterCopy.de.win);await expect(page.locator('#fighter-result-correct')).toHaveText('10 / 10');await expect(page.locator('#fighter-player-score')).toHaveAttribute('aria-valuenow','10');await expect(page.locator('#fighter-cpu-score')).toHaveAttribute('aria-valuenow','0');await expect.poll(()=>mocks.get(page)!.starts).toBe(1);await expect(page.locator('#fighter-publish-open')).toBeVisible();expect(mocks.get(page)!.publishes).toBe(0);
 await page.locator('#fighter-publish-open').click();await expect(page.locator('#fighter-publish')).toBeVisible();await expect(page.locator('#fighter-preview-rank')).toHaveText('2');await expect(page.locator('#fighter-preview-rows tr')).toHaveCount(3);expect(mocks.get(page)!.publishes).toBe(0);await page.screenshot({path:info.outputPath('publish-preview.png')});
 await page.locator('#fighter-publish-yes').click();await expect(page.locator('#fighter-publish')).toBeHidden();await expect(page.locator('[data-game-toast-message]')).toHaveText(fighterCopy.de.published);await expect(page.locator('#fighter-publish-open')).toBeHidden();expect(mocks.get(page)!.answers).toHaveLength(10);expect(mocks.get(page)!.publishes).toBe(1);await page.screenshot({path:info.outputPath('duel-result.png')});
});

test('a five-to-five duel ends in a draw and is not labelled as a win or loss',async({page})=>{
 await complete(page,5);await expect(page.locator('#fighter-shell')).toHaveAttribute('data-finisher','draw');await expect(page.locator('#fighter-menu-title')).toHaveText(fighterCopy.de.draw);await expect(page.locator('#fighter-result-correct')).toHaveText('5 / 10');await expect(page.locator('#fighter-player-score')).toHaveAttribute('aria-valuenow','5');await expect(page.locator('#fighter-cpu-score')).toHaveAttribute('aria-valuenow','5');await page.locator('#fighter-again').click();await expect(page.locator('#fighter-shell')).toHaveAttribute('data-state','countdown');for(const who of ['player','cpu']){await expect(page.locator(`#fighter-${who}-score`)).toHaveAttribute('aria-valuenow','0');await expect(page.locator(`#fighter-${who}-score i[data-empty=true]`)).toHaveCount(10);}
});

for(const ending of [
 {name:'player winner attacks last',winner:'player',counter:false,correct:[true,true,true,true,true,true,false,false,false,true]},
 {name:'player winner blocks the last computer attack',winner:'player',counter:true,correct:[true,true,true,true,true,true,true,false,false,false]},
 {name:'computer winner attacks last',winner:'cpu',counter:false,correct:[true,true,true,false,false,false,false,false,false,false]},
 {name:'computer winner blocks the last player attack',winner:'cpu',counter:true,correct:[true,true,false,false,false,false,false,false,false,true]},
] as const)test(`finale: ${ending.name}, lands a combination and leaves the loser on the mat`,async({page},info)=>{
 if(ending.winner==='player'&&ending.counter)await page.addInitScript(key=>localStorage.setItem(key,JSON.stringify({sound:true,music:false})),settings);
 await page.emulateMedia({reducedMotion:'no-preference'});const questions=await begin(page),shell=page.locator('#fighter-shell');
 // Screenshots and locator actions must not consume the short mat-hold window.
 // Advance the animation explicitly, independently of machine/screenshot speed.
 await page.clock.pauseAt(await page.evaluate(()=>Date.now()+1000));
 for(let i=0;i<9;i++){const q=questions[i],value=ending.correct[i]?q.value:q.choices.find(v=>v!==q.value)!;await page.locator(`[data-fighter-answer="${q.choices.indexOf(value)}"]`).click();await page.clock.runFor(1550);}
 await page.evaluate(async()=>{const {FighterAudio}=await import(new URL('/src/lib/calcu-fighter-audio.ts',location.href).href),original=FighterAudio.prototype.fight;(window as any).__finishCues=[];FighterAudio.prototype.fight=function(kind:any,heavy:any,variant:any){(window as any).__finishCues.push(kind);return original.call(this,kind,heavy,variant);};});
 const q=questions[9],value=ending.correct[9]?q.value:q.choices.find(v=>v!==q.value)!;await page.locator(`[data-fighter-answer="${q.choices.indexOf(value)}"]`).click();await expect(shell).toHaveAttribute('data-state','finish');await expect(shell).toHaveAttribute('data-winner',ending.winner);await expect(shell).toHaveAttribute('data-finisher',ending.counter?'counter':'combo');
 const cues=()=>page.evaluate(()=>(window as any).__finishCues as string[]);await page.clock.runFor(650);
 if(ending.counter){
  await expect(shell).toHaveAttribute('data-finish-stage','block');expect(await cues()).toEqual(['swing','block']);await page.screenshot({path:info.outputPath('final-block.png')});
  await page.locator('#fighter-pause').click();const before=await cues();await page.clock.runFor(30000);expect(await cues()).toEqual(before);await page.locator('#fighter-start').click();await page.clock.runFor(3320);await expect(shell).toHaveAttribute('data-state','finish');expect(await cues()).toEqual(before);
 }
 await page.clock.runFor(2500);await expect(shell).toHaveAttribute('data-state','finish');await expect(shell).toHaveAttribute('data-finish-stage','settled');expect(await cues()).toEqual(fighterFinishEvents(ending.counter).map(e=>e.kind));await page.screenshot({path:info.outputPath('final-knockdown.png')});
 const correct=ending.correct.filter(Boolean).length;await expect(page.locator('#fighter-player-score')).toHaveAttribute('aria-valuenow',String(correct));await expect(page.locator('#fighter-cpu-score')).toHaveAttribute('aria-valuenow',String(10-correct));await page.clock.runFor(600);await expect(shell).toHaveAttribute('data-state','result');await expect(page.locator('#fighter-result-correct')).toHaveText(correct+' / 10');
 const canvas=page.locator('#fighter-canvas'),rest=await canvas.evaluate((el:HTMLCanvasElement)=>el.toDataURL());await page.clock.runFor(5000);expect(await canvas.evaluate((el:HTMLCanvasElement)=>el.toDataURL())).toBe(rest);
});

test('training removes the time limit and does not request a result ticket',async({page})=>{
 await page.clock.install();await open(page);await page.locator('[data-game-settings-open]').click();await page.locator('#fighter-practice').check();await page.locator('[data-game-settings-close]').last().click();await page.locator('#fighter-start').click();await page.clock.runFor(3400);await page.clock.runFor(90000);await expect(page.locator('#fighter-shell')).toHaveAttribute('data-state','question');await expect(page.locator('#fighter-time')).toHaveText('∞');expect(mocks.get(page)!.starts).toBe(0);
});

test('audio settings are independent and persistent; closing settings during a duel uses the resume countdown',async({page})=>{
 await begin(page);await page.locator('[data-game-settings-open]').click();await expect(page.locator('#fighter-shell')).toHaveAttribute('data-state','paused');await page.locator('#fighter-sound').check();await expect(page.locator('#fighter-music')).not.toBeChecked();await page.locator('[data-game-settings-close]').last().click();await expect(page.locator('#fighter-shell')).toHaveAttribute('data-state','countdown');await page.clock.runFor(3400);await expect(page.locator('#fighter-shell')).toHaveAttribute('data-state','question');
 const stored=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)!),settings);expect(stored.sound).toBe(true);expect(stored.music).toBe(false);await page.reload();await page.locator('[data-game-settings-open]').click();await expect(page.locator('#fighter-sound')).toBeChecked();await expect(page.locator('#fighter-music')).not.toBeChecked();
});

test('default music starts only after a gesture, decodes locally, and pauses with the duel',async({page})=>{
 await page.addInitScript(key=>{
  localStorage.removeItem(key);
  const NativeAudio=window.Audio;
  window.Audio=class extends NativeAudio{constructor(src?:string){super(src);(window as any).__fighterMusic=this;}};
 },settings);
 let downloads=0;page.on('request',r=>{if(r.url().includes('/audio/calcu-fighter/dojo.mp3'))downloads++;});
 await open(page);expect(downloads).toBe(0);
 await page.locator('#fighter-start').click();
 await expect.poll(()=>page.evaluate(()=>{const a=(window as any).__fighterMusic as HTMLAudioElement|undefined;return !!a&&!a.paused&&a.readyState>=2&&a.duration>60&&a.loop;})).toBe(true);
 expect(downloads).toBeGreaterThan(0);
 await page.locator('#fighter-pause').click();
 await expect.poll(()=>page.evaluate(()=>(window as any).__fighterMusic.paused)).toBe(true);
 await page.locator('[data-game-settings-open]').click();await expect(page.locator('#fighter-sound')).toBeChecked();await expect(page.locator('#fighter-music')).toBeChecked();
});

test('the header fullscreen button enters and leaves native fullscreen without losing the menu',async({page})=>{
 await open(page);await page.locator('#fighter-fullscreen').click();await expect(page.locator('#fighter-fullscreen')).toHaveAttribute('aria-pressed','true');await expect(page.locator('#fighter-start')).toBeVisible();
 await page.locator('#fighter-fullscreen').click();await expect(page.locator('#fighter-fullscreen')).toHaveAttribute('aria-pressed','false');await expect(page.locator('#fighter-shell')).toHaveAttribute('data-state','menu');
});

test('leaderboard periods and belt levels update locally; an offline backend never prevents playing',async({page})=>{
 await open(page);await page.locator('#fighter-rank-open').click();await expect(page.locator('#fighter-table')).toBeVisible();await expect(page.locator('#fighter-table tbody')).toContainText('9 / 10');await page.locator('[data-fighter-period=week]').click();await expect(page.locator('#fighter-table')).toBeHidden();await expect(page.locator('#fighter-table')).toBeVisible();await expect(page.locator('#fighter-table tbody')).toContainText('7 / 10');
 await page.locator('[data-fighter-board-level=hard]').click();await expect(page.locator('[data-fighter-board-level=hard]')).toHaveAttribute('aria-pressed','true');await expect(page.locator('#fighter-table')).toBeVisible();await page.locator('[data-fighter-board-close]').click();mocks.get(page)!.online=false;await page.locator('#fighter-rank-open').click();await expect(page.locator('#fighter-board-status')).toHaveText(fighterCopy.de.unavailable);await page.locator('[data-fighter-board-close]').click();await page.locator('#fighter-start').click();await expect(page.locator('#fighter-shell')).toHaveAttribute('data-state','countdown');
});

test('all four language versions expose the new game in the catalog and have their own documents',async({page})=>{
 for(const lang of ['de','en','es','fr'] as const){
  await page.goto('/'+lang+'/');const tile=page.locator('article[aria-label="JackTools CalcuFighter"]');await expect(tile).toBeVisible();await expect(tile.locator('.game-launch')).toHaveAttribute('href','/'+lang+'/jacktools-calcu-fighter/');await expect(tile.locator('.game-launch')).toHaveText(fighterCopy[lang].launch);await expect(tile.locator('[data-cf-list]')).toBeVisible();await expect(tile.locator('[data-cf-list] li')).toHaveCount(2);
  await page.goto('/'+lang+'/jacktools-calcu-fighter/');await expect(page.locator('#fighter-start')).toContainText(fighterCopy[lang].play);await expect(page.locator('body')).toHaveAttribute('data-game-page','play');await page.locator('[data-fighter-mode=dojo]').click();await expect(page.locator('#fighter-dojo-play')).toContainText(dojoCopy[lang].practice);for(const [i,id] of DOJO_IDS.entries())await expect(page.locator(`[data-dojo-choice=${id}]`)).toContainText(dojoCopy[lang].names[i]);
  for(const kind of ['info','usage','privacy','terms']){const response=await page.goto('/'+lang+'/jacktools-calcu-fighter-'+kind+'/');expect(response?.status()).toBe(200);await expect(page.locator('.fighter-document')).toBeVisible();expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);}
 }
});

async function openDojos(page:Page){await page.clock.install();await page.goto(route);await page.locator('[data-fighter-mode=dojo]').click();await page.clock.pauseAt(await page.evaluate(()=>Date.now()+1000));}
async function dojoPlay(page:Page){await page.locator(await page.locator('#fighter-shell').getAttribute('data-state')==='paused'?'#fighter-pause-resume':'#fighter-dojo-play').click();}
async function activeDojoQuestions(page:Page):Promise<LearningQuestion[]>{
 const saved=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)!),DOJO_SESSION_KEY),pool=dojoCurriculum(saved.dojo.id,saved.dojo.belt);
 return saved.taskIds.map((id:string,i:number)=>dojoLearningQuestion(saved.seed,pool.find(t=>t.taskId===id)!,i,saved.dojo.belt));
}
async function answerCurrentDojo(page:Page,correct=true){
 const saved=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)!),DOJO_SESSION_KEY),q=(await activeDojoQuestions(page))[saved.answers.length];
 await page.locator(`[data-fighter-answer="${q.choices.findIndex(v=>correct?v===q.value:v!==q.value)}"]`).click();await page.clock.runFor(1550+(saved.dojo.exam?FIGHTER_REFEREE_MS+FIGHTER_ROUND_GAP_MS:0));
}
async function enterExam(page:Page){await expect(page.locator('#fighter-shell')).toHaveAttribute('data-state','exam-intro');await expect(page.locator('#fighter-overlay')).toBeHidden();await page.clock.runFor(FIGHTER_EXAM_INTRO_MS+3400);await expect(page.locator('#fighter-shell')).toHaveAttribute('data-state','question');}
test('five dojo cards and nine square belt tiles fit large screens; narrow screens never overflow horizontally',async({page},info)=>{
 await openDojos(page);await expect(page.locator('.dojo-choices h3')).toHaveCount(0);await expect(page.locator('#fighter-dojo-range,.dojo-practice-hint,.dojo-exam-rule')).toHaveCount(0);await expect(page.locator('[data-dojo-choice]')).toHaveCount(5);await expect(page.locator('[data-dojo-belt]')).toHaveCount(9);await expect(page.locator('.dojo-legend,[data-dojo-progress]')).toHaveCount(0);await expect(page.locator('#fighter-shell')).toHaveAttribute('data-headband','0,0,0,0,0');
 for(const viewport of [{width:1920,height:1080},{width:1440,height:940},{width:1280,height:720},{width:1280,height:801},{width:1440,height:820},{width:1024,height:768},{width:390,height:844},{width:320,height:568}]){
  await page.setViewportSize(viewport);await page.clock.runFor(80);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&document.documentElement.scrollHeight<=innerHeight+1)).toBe(true);
  if(viewport.width>650)expect(await page.locator('#fighter-overlay').evaluate(el=>el.scrollHeight-el.clientHeight)).toBeLessThanOrEqual(1);
  const beltRows=new Map<number,number>();
  for(let rank=0;rank<9;rank++){
   const tile=page.locator(`[data-dojo-belt="${rank}"]`),rect=await tile.boundingBox();expect(rect).not.toBeNull();expect(Math.abs(rect!.width-rect!.height)).toBeLessThanOrEqual(1);beltRows.set(Math.round(rect!.y),(beltRows.get(Math.round(rect!.y))??0)+1);if(viewport.width>=1100)expect(rect!.width).toBeGreaterThan(100);
   if(rank===0)await expect(tile).toBeEnabled();else await expect(tile).toBeDisabled();if(rank===0)await expect(tile.locator('[data-dojo-lock]')).toBeHidden();else{await expect(tile.locator('[data-dojo-lock]')).toBeVisible();const lock=await tile.locator('[data-dojo-lock] svg').boundingBox();expect(lock!.x+lock!.width).toBeLessThanOrEqual(rect!.x+rect!.width);expect(lock!.y+lock!.height).toBeLessThanOrEqual(rect!.y+rect!.height);}
  }
  expect([...beltRows.values()]).toEqual(viewport.width>=1100?[5,4]:[3,3,3]);
  if(viewport.width>=1100){
   const rects=await Promise.all([0,4,5,8].map(rank=>page.locator(`[data-dojo-belt="${rank}"]`).boundingBox()));
   expect(Math.abs((rects[0]!.x+rects[1]!.x+rects[1]!.width)-(rects[2]!.x+rects[3]!.x+rects[3]!.width))).toBeLessThanOrEqual(1);
  }
  for(const [i,id] of DOJO_IDS.entries()){
   const card=page.locator(`[data-dojo-choice=${id}]`),image=await card.locator('img').boundingBox(),label=await card.locator('.dojo-choice-name').boundingBox();
   expect(image).not.toBeNull();expect(label).not.toBeNull();expect(Math.abs(image!.width-image!.height)).toBeLessThanOrEqual(1);expect(label!.y).toBeGreaterThanOrEqual(image!.y+image!.height);
   await expect(card.locator('.dojo-choice-name')).toHaveText(dojoCopy.de.names[i]);await expect(card.locator('[data-dojo-current]')).toHaveText(dojoCopy.de.noBelt);await expect(card.locator('small,svg')).toHaveCount(0);
   const badge=await card.locator('[data-dojo-current]').boundingBox();expect(badge!.x).toBeGreaterThanOrEqual(image!.x);expect(badge!.x+badge!.width).toBeLessThanOrEqual(image!.x+image!.width+1);expect(badge!.y+badge!.height).toBeLessThanOrEqual(image!.y+image!.height);
  }
  await page.screenshot({path:info.outputPath(`dojos-${viewport.width}.png`)});
 }
});
test('dojo practice has no deadline, uses a question mark before the equals sign at Orange/Violet/Black, and never starts a publish ticket',async({page})=>{
 await page.addInitScript(key=>localStorage.setItem(key,JSON.stringify({version:1,belts:{plus:1,mixed:4,divide:7}})),DOJO_PROGRESS_KEY);await openDojos(page);
 for(const [id,belt] of [['plus',2],['mixed',5],['divide',8]] as const){
  await page.locator(`[data-dojo-choice=${id}]`).click();await page.locator(`[data-dojo-belt="${belt}"]`).click();await dojoPlay(page);await page.clock.runFor(3400);await expect(page.locator('#fighter-timer')).toBeHidden();await expect(page.locator('#fighter-dojo-run-label')).toHaveCount(0);await page.clock.runFor(60000);await expect(page.locator('#fighter-shell')).toHaveAttribute('data-state','question');
  const q=(await activeDojoQuestions(page))[0];await page.locator(`[data-fighter-answer="${q.choices.indexOf(q.value)}"]`).click();await page.clock.runFor(1550);await expect(page.locator('#fighter-equation')).toHaveText(/\?.*=/);await expect(page.locator('#fighter-equation')).not.toContainText('x');
  await page.locator('#fighter-pause').click();await page.locator('#fighter-pause-end').click();
 }
 expect(mocks.get(page)!.starts).toBe(0);expect(mocks.get(page)!.publishes).toBe(0);
});
test('continuous training leads straight to an announced exam; a referee scores the sparring and a master awards the next headband',async({page},info)=>{
 // Two belts, an unsuccessful exam and its retry, with the full animated ceremonies.
 test.setTimeout(150000);await page.emulateMedia({reducedMotion:'no-preference'});await openDojos(page);await expect(page.locator('#fighter-dojo-exam')).toBeDisabled();await expect(page.locator('[data-dojo-belt="4"]')).toBeDisabled();await dojoPlay(page);await page.clock.runFor(3400);
 for(let i=0;i<10;i++)await answerCurrentDojo(page,i<9);
 await expect(page.locator('#fighter-shell')).toHaveAttribute('data-state','question');await expect(page.locator('#fighter-overlay')).toBeHidden();await expect(page.locator('#fighter-learning-count')).toHaveText('9 / 20');
 await page.locator('#fighter-pause').click();await expect(page.locator('[data-dojo-belt="0"] [data-dojo-percent]')).toHaveText('45 %');await dojoPlay(page);await page.clock.runFor(3400);
 for(let i=0;i<30&&await page.locator('#fighter-shell').getAttribute('data-state')==='question';i++)await answerCurrentDojo(page);
 await expect(page.locator('#fighter-exam-intro')).toBeVisible();await page.screenshot({path:info.outputPath('automatic-belt-exam-announcement.png')});await enterExam(page);await expect(page.locator('#fighter-shell')).toHaveAttribute('data-dojo-exam','true');await expect(page.locator('#fighter-rank-open')).toBeHidden();await expect(page.locator('#fighter-learning')).toBeHidden();await expect(page.locator('#fighter-opponent-name')).toHaveText(dojoCopy.de.examOpponent);
 for(let i=0;i<10;i++)await answerCurrentDojo(page,i<7);await page.clock.runFor(2400);await expect(page.locator('#fighter-shell')).toHaveAttribute('data-state','result');await expect(page.locator('#fighter-menu-title')).toHaveText(dojoCopy.de.tryAgain);await page.locator('#fighter-result-menu').click();await expect(page.locator('[data-dojo-belt="1"]')).toBeDisabled();await expect(page.locator('[data-dojo-belt="0"] [data-dojo-percent]')).toHaveText('100 %');
 await page.locator('#fighter-dojo-exam').click();await enterExam(page);for(let i=0;i<10;i++)await answerCurrentDojo(page,i<8);await expect(page.locator('#fighter-shell')).toHaveAttribute('data-state','ceremony');await expect(page.locator('#fighter-overlay')).toBeHidden();await page.clock.runFor(FIGHTER_CEREMONY_MS+50);await expect(page.locator('#fighter-shell')).toHaveAttribute('data-state','question');await expect(page.locator('#fighter-overlay')).toBeHidden();await expect(page.locator('#fighter-shell')).toHaveAttribute('data-dojo-rank','1');await expect(page.locator('#fighter-learning-count')).toHaveText('0 / 35');
 for(let i=0;i<40&&await page.locator('#fighter-shell').getAttribute('data-state')==='question';i++)await answerCurrentDojo(page);
 await enterExam(page);for(let i=0;i<10;i++)await answerCurrentDojo(page,i<8);await expect(page.locator('#fighter-shell')).toHaveAttribute('data-state','ceremony');await page.clock.runFor(CEREMONY.attach+150);await page.screenshot({path:info.outputPath('master-puts-on-yellow-headband-while-player-kneels.png')});await page.clock.runFor(FIGHTER_CEREMONY_MS-CEREMONY.attach+50);await expect(page.locator('#fighter-shell')).toHaveAttribute('data-state','question');await expect(page.locator('#fighter-overlay')).toBeHidden();await expect(page.locator('#fighter-shell')).toHaveAttribute('data-dojo-rank','2');
 await page.reload();await expect(page.locator('#fighter-shell')).toHaveAttribute('data-state','paused');await page.locator('#fighter-pause-end').click();await expect(page.locator('[data-dojo-belt="2"]')).toBeEnabled();await expect(page.locator('[data-dojo-current=plus]')).toHaveText(dojoCopy.de.belts[1]);expect(mocks.get(page)!.starts).toBe(0);expect(mocks.get(page)!.publishes).toBe(0);
});
test('all five dojo soundtracks are local, gesture-started, distinct and pause with training',async({page})=>{
 await page.addInitScript(key=>{localStorage.setItem(key,JSON.stringify({sound:false,music:true}));const Native=window.Audio;window.Audio=class extends Native{constructor(src?:string){super(src);(window as any).__dojoSong=this;}};},settings);
 await page.goto(route);await page.locator('[data-fighter-mode=dojo]').click();
 for(const id of DOJO_IDS){
  await page.locator(`[data-dojo-choice=${id}]`).click();await expect(page.locator('.fighter-scenery')).toHaveAttribute('src',dojoImage(id));await dojoPlay(page);
  await expect.poll(()=>page.evaluate(expected=>{const a=(window as any).__dojoSong as HTMLAudioElement|undefined;return !!a&&!a.paused&&a.readyState>=2&&a.duration>60&&a.src.endsWith(expected);},dojoMusic(id))).toBe(true);
  await page.locator('#fighter-pause').click();await expect.poll(()=>page.evaluate(()=>(window as any).__dojoSong.paused)).toBe(true);await page.locator('#fighter-pause-end').click();
 }
 expect(mocks.get(page)!.starts).toBe(0);
});
test('the punching bag rewards correct answers; mistakes show disappointment and a correction without a counterattack',async({page},info)=>{
 await page.addInitScript(({key,settings})=>{localStorage.setItem(key,JSON.stringify({version:1,belts:{plus:1,minus:2,multiply:4,divide:6,mixed:8}}));localStorage.setItem(settings,JSON.stringify({sound:true,music:false}));},{key:DOJO_PROGRESS_KEY,settings});
 await page.emulateMedia({reducedMotion:'no-preference'});await openDojos(page);await expect(page.locator('#fighter-shell')).toHaveAttribute('data-headband','1,2,4,6,8');
 for(const [i,id] of DOJO_IDS.entries()){const badge=page.locator(`[data-dojo-current=${id}]`),rank=[1,2,4,6,8][i];await expect(badge).toHaveText(dojoCopy.de.belts[rank]);expect(await badge.evaluate(e=>e.style.getPropertyValue('--belt'))).toBe(BELT_COLORS[rank]);}
 await dojoPlay(page);await page.clock.runFor(3400);const q=await activeDojoQuestions(page);
 await page.evaluate(async()=>{const {FighterAudio}=await import(new URL('/src/lib/calcu-fighter-audio.ts',location.href).href),original=FighterAudio.prototype.fight;(window as any).__fightCues=[];FighterAudio.prototype.fight=function(kind:any,heavy:any,variant:any){(window as any).__fightCues.push(kind);return original.call(this,kind,heavy,variant);};});
 const cues=()=>page.evaluate(()=>(window as any).__fightCues as string[]),pixels=()=>page.locator('#fighter-canvas').evaluate((c:HTMLCanvasElement)=>c.toDataURL());
 await page.locator(`[data-fighter-answer="${q[0].choices.indexOf(q[0].value)}"]`).click();const id=await page.locator('#fighter-shell').getAttribute('data-move'),punch=FIGHTER_MOVES.find(m=>m.id===id)!;expect(punch.strikes).toHaveLength(1);expect(punch.strikes[0].limb.endsWith('Arm')).toBe(true);
 await page.clock.runFor(810);expect(await cues()).toEqual(['swing','bag']);await page.screenshot({path:info.outputPath('single-punch-and-swinging-bag.png')});
 await page.locator('#fighter-pause').click();await page.clock.runFor(80);const paused=await pixels();await page.clock.runFor(2000);expect(await pixels()).toBe(paused);expect(await cues()).toEqual(['swing','bag']);await dojoPlay(page);await page.clock.runFor(3320);expect(await cues()).toEqual(['swing','bag']);await page.clock.runFor(900);
 await page.emulateMedia({reducedMotion:'reduce'});await page.clock.runFor(80);const idle=await pixels(),wrong=q[1].choices.findIndex(v=>v!==q[1].value);
 await page.locator(`[data-fighter-answer="${wrong}"]`).click();await page.clock.runFor(750);await expect(page.locator('#fighter-shell')).toHaveAttribute('data-move','disappointed');expect(await pixels()).not.toBe(idle);expect(await cues()).toEqual(['swing','bag']);
 await expect(page.locator('#fighter-feedback')).toContainText(dojoEquation(q[1],true));await expect(page.locator('#fighter-opponent-name')).toHaveText(dojoCopy.de.mistakes);await expect(page.locator('#fighter-cpu-score')).toHaveAttribute('aria-valuenow','1');await page.screenshot({path:info.outputPath('wrong-answer-without-counterattack.png')});
 await page.clock.runFor(800);await expect(page.locator('#fighter-round')).toHaveText('3');expect(await cues()).toEqual(['swing','bag']);await page.locator('#fighter-pause').click();await page.locator('#fighter-pause-end').click();await page.locator('[data-fighter-mode=duel]').click();await expect(page.locator('#fighter-shell')).toHaveAttribute('data-headband','1,2,4,6,8');
});
test('blocked learning storage keeps continuous progress for the visit and shows an honest toast',async({page})=>{
 await page.addInitScript(key=>{const original=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k===key)throw new DOMException('blocked');return original.call(this,k,v);};},DOJO_PROGRESS_KEY);await openDojos(page);await dojoPlay(page);await expect(page.locator('[data-game-toast-message]')).toHaveText(dojoCopy.de.noSave);await page.clock.runFor(3400);for(let i=0;i<10;i++)await answerCurrentDojo(page);await expect(page.locator('#fighter-overlay')).toBeHidden();await page.locator('#fighter-pause').click();await expect(page.locator('[data-dojo-belt="0"] [data-dojo-percent]')).toHaveText('50 %');await page.reload();await expect(page.locator('[data-dojo-belt="0"] [data-dojo-percent]')).toHaveText('0 %');
});

test('dojo headbands use only the earned dojo belt, not the practice rank; duel headbands retain five independent segments',async({page},info)=>{
 await page.addInitScript(key=>{
  localStorage.setItem(key,JSON.stringify({version:1,belts:{plus:1,minus:2,multiply:4,divide:6,mixed:8}}));
  const original=CanvasRenderingContext2D.prototype.fillRect;
  CanvasRenderingContext2D.prototype.fillRect=function(x,y,w,h){
   if(this.canvas.id==='fighter-canvas'){
    const m=this.getTransform();
    if(m.a*m.d-m.b*m.c>0&&y===-36&&h===23){
     if(x===-60&&w===125)(window as any).__fighterHeadband={base:String(this.fillStyle),segments:[]};
     else if(w===25)(window as any).__fighterHeadband?.segments.push(String(this.fillStyle));
    }
   }
   return original.call(this,x,y,w,h);
  };
 },DOJO_PROGRESS_KEY);
 await openDojos(page);
 const band=()=>page.evaluate(()=>(window as any).__fighterHeadband);
 for(const [i,id] of DOJO_IDS.entries()){
  await page.locator(`[data-dojo-choice=${id}]`).click();await page.clock.runFor(80);
  await expect.poll(band).toEqual({base:BELT_COLORS[[1,2,4,6,8][i]],segments:[]});
 }
 await page.locator('[data-dojo-choice=minus]').click();await page.locator('[data-dojo-belt="3"]').click();await page.clock.runFor(80);await expect.poll(band).toEqual({base:BELT_COLORS[2],segments:[]});
 await dojoPlay(page);await page.clock.runFor(3400);await expect.poll(band).toEqual({base:BELT_COLORS[2],segments:[]});await page.screenshot({path:info.outputPath('solid-orange-dojo-headband.png')});
 await page.locator('#fighter-pause').click();await page.locator('#fighter-pause-end').click();await page.locator('[data-fighter-mode=duel]').click();await page.clock.runFor(80);
 await expect.poll(band).toEqual({base:'#16dce7',segments:[1,2,4,6,8].map(n=>BELT_COLORS[n])});
 await page.locator('#fighter-start').click();await page.clock.runFor(3400);await expect.poll(band).toEqual({base:'#16dce7',segments:[1,2,4,6,8].map(n=>BELT_COLORS[n])});await page.screenshot({path:info.outputPath('five-segment-duel-headband.png')});
});


test('leaving Games during a feedback animation resumes the next unanswered question and keeps solved tasks',async({page})=>{
 await openDojos(page);await dojoPlay(page);await page.clock.runFor(3400);const q=await activeDojoQuestions(page);
 for(let i=0;i<3;i++){const value=i===1?q[i].choices.find(v=>v!==q[i].value)!:q[i].value;await page.locator(`[data-fighter-answer="${q[i].choices.indexOf(value)}"]`).click();if(i<2)await page.clock.runFor(1550);}
 await expect(page.locator('#fighter-learning-count')).toHaveText('2 / 20');await page.locator('[data-game-exit] > [data-game-exit-link]').click();await expect(page).toHaveURL('/de/');
 await page.goto(route);await expect(page.locator('#fighter-shell')).toHaveAttribute('data-state','paused');await expect(page.locator('#fighter-pause-resume')).toHaveAttribute('aria-label',dojoCopy.de.resume);await expect(page.locator('[data-dojo-belt="0"] [data-dojo-percent]')).toHaveText('10 %');
 await dojoPlay(page);await expect(page.locator('#fighter-shell')).toHaveAttribute('data-state','countdown');await page.clock.runFor(3400);await expect(page.locator('#fighter-equation')).toHaveText(dojoEquation(q[3]));await expect(page.locator('#fighter-round')).toHaveText('4');
 await page.locator(`[data-fighter-answer="${q[3].choices.indexOf(q[3].value)}"]`).click();await page.reload();await expect(page.locator('#fighter-learning-count')).toHaveText('3 / 20');await dojoPlay(page);await page.clock.runFor(3400);await expect(page.locator('#fighter-equation')).toHaveText(dojoEquation(q[4]));expect(mocks.get(page)!.starts).toBe(0);
});
test('an exam closed after its last answer resumes the ceremony and grants the belt once, without losing preparation',async({page})=>{
 let prepared=dojoProgress(null);for(const task of dojoCurriculum('plus',0))prepared=dojoLearn(prepared,'plus',0,task.taskId,true,1);
 await page.addInitScript(({key,progress})=>{if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(progress));},{key:DOJO_PROGRESS_KEY,progress:prepared});
 await openDojos(page);await expect(page.locator('#fighter-dojo-exam')).toBeEnabled();await page.locator('#fighter-dojo-exam').click();await enterExam(page);const q=await activeDojoQuestions(page);
 for(let i=0;i<10;i++){await page.locator(`[data-fighter-answer="${q[i].choices.indexOf(q[i].value)}"]`).click();if(i<9)await page.clock.runFor(1550+FIGHTER_REFEREE_MS+FIGHTER_ROUND_GAP_MS);}
 await page.reload();await expect(page.locator('#fighter-shell')).toHaveAttribute('data-state','paused');await dojoPlay(page);await page.clock.runFor(5000+FIGHTER_REFEREE_MS+FIGHTER_ROUND_GAP_MS+FIGHTER_CEREMONY_MS);await expect(page.locator('#fighter-shell')).toHaveAttribute('data-state','question');await expect(page.locator('#fighter-shell')).toHaveAttribute('data-dojo-rank','1');await expect(page.locator('#fighter-overlay')).toBeHidden();
 await page.reload();await expect(page.locator('#fighter-shell')).toHaveAttribute('data-state','paused');await page.locator('#fighter-pause-end').click();await expect(page.locator('[data-dojo-belt="1"]')).toBeEnabled();await expect(page.locator('[data-dojo-belt="2"]')).toBeDisabled();await expect(page.locator('[data-dojo-belt="0"] [data-dojo-percent]')).toHaveText('100 %');expect(await page.evaluate(key=>localStorage.getItem(key),DOJO_SESSION_KEY)).toBeNull();
});


test('answer buttons show only values: green/red glow and distinct answer sounds replace keyboard badges and verdict icons in both modes',async({page},info)=>{
 await page.addInitScript(key=>localStorage.setItem(key,JSON.stringify({sound:true,music:false})),settings);await openDojos(page);await dojoPlay(page);await page.clock.runFor(3400);const q=await activeDojoQuestions(page);
 await page.evaluate(async()=>{const {FighterAudio}=await import(new URL('/src/lib/calcu-fighter-audio.ts',location.href).href),original=FighterAudio.prototype.cue;(window as any).__answerCues=[];FighterAudio.prototype.cue=function(kind:any){(window as any).__answerCues.push(kind);return original.call(this,kind);};});
 const buttons=page.locator('[data-fighter-answer]');await expect(buttons.locator('kbd,i,svg')).toHaveCount(0);
 const correct=page.locator(`[data-fighter-answer="${q[0].choices.indexOf(q[0].value)}"]`);await expect(correct).toHaveText(String(q[0].value));await correct.click();await page.clock.runFor(80);await expect(correct).toHaveAttribute('data-correct','true');expect(await correct.evaluate(e=>getComputedStyle(e).borderColor)).toBe('rgb(87, 255, 187)');expect(await correct.evaluate(e=>getComputedStyle(e).opacity)).toBe('1');await page.clock.runFor(1500);
 const wrong=page.locator(`[data-fighter-answer="${q[1].choices.findIndex(v=>v!==q[1].value)}"]`);await wrong.click();await page.clock.runFor(80);await expect(wrong).toHaveAttribute('data-wrong','true');expect(await wrong.evaluate(e=>getComputedStyle(e).borderColor)).toBe('rgb(255, 87, 117)');expect(await wrong.evaluate(e=>getComputedStyle(e).opacity)).toBe('1');expect(await wrong.evaluate(e=>getComputedStyle(e).boxShadow)).not.toBe('none');await expect(buttons.locator('kbd,i,svg')).toHaveCount(0);expect(await page.evaluate(()=>(window as any).__answerCues.filter((v:string)=>['correct','miss'].includes(v)))).toEqual(['correct','miss']);await page.screenshot({path:info.outputPath('answer-values-without-icons-red-and-green.png')});
 await page.locator('#fighter-pause').click();await page.locator('#fighter-pause-end').click();await page.locator('[data-fighter-mode=duel]').click();await page.locator('#fighter-start').click();await page.clock.runFor(3400);await expect(buttons.locator('kbd,i,svg')).toHaveCount(0);const seed=Number(await page.locator('#fighter-shell').getAttribute('data-seed')),duel=fighterQuestions(seed,'easy')[0];await page.keyboard.press(String(duel.choices.indexOf(duel.value)+1));await expect(page.locator('[data-fighter-answer][data-correct=true]')).toHaveText(String(duel.value));await expect(buttons.locator('kbd,i,svg')).toHaveCount(0);
});

for(const playerAttacks of [true,false])test(`paired throws ${playerAttacks?'by the player':'by the opponent'} remain paired through pause, land once and score only one point`,async({page},info)=>{
 await page.addInitScript(key=>localStorage.setItem(key,JSON.stringify({sound:true,music:false})),settings);await page.emulateMedia({reducedMotion:'no-preference'});const questions=await begin(page);await page.clock.pauseAt(new Date(await page.evaluate(()=>Date.now())+100));
 await page.evaluate(async()=>{const {FighterAudio}=await import(new URL('/src/lib/calcu-fighter-audio.ts',location.href).href),original=FighterAudio.prototype.fight;(window as any).__throwCues=[];FighterAudio.prototype.fight=function(kind:any,heavy:any,variant:any){(window as any).__throwCues.push(kind);return original.call(this,kind,heavy,variant);};});
 const cues=()=>page.evaluate(()=>(window as any).__throwCues as string[]),pixels=()=>page.locator('#fighter-canvas').evaluate((c:HTMLCanvasElement)=>c.toDataURL());let found=false;
 for(let i=0;i<9;i++){
  await page.evaluate(()=>(window as any).__throwCues=[]);const q=questions[i],choice=q.choices.findIndex(v=>playerAttacks?v===q.value:v!==q.value);await page.locator(`[data-fighter-answer="${choice}"]`).click();
  const id=await page.locator('#fighter-shell').getAttribute('data-move'),profile=FIGHTER_MOVES.find(m=>m.id===id)!;
  if(!profile.throw){await page.clock.runFor(1550);continue;}
  found=true;await page.clock.runFor(800);expect(await cues()).toEqual(['block','swing']);await page.screenshot({path:info.outputPath(`paired-${profile.id}-${playerAttacks?'player':'cpu'}.png`)});
  await page.locator('#fighter-pause').click();await page.clock.runFor(80);const before=await pixels();await page.clock.runFor(5000);expect(await pixels()).toBe(before);expect(await cues()).toEqual(['block','swing']);
  await page.locator('#fighter-start').click();await page.clock.runFor(3320);expect(await cues()).toEqual(['block','swing']);await page.clock.runFor(850);expect(await cues()).toEqual(['block','swing','land']);
  await expect(page.locator('#fighter-round')).toHaveText(String(i+2));await expect(page.locator(playerAttacks?'#fighter-player-score':'#fighter-cpu-score')).toHaveAttribute('aria-valuenow',String(i+1));break;
 }
 expect(found).toBe(true);
});

test('the near-side guard glove is visible in front of each face, while the far hand stays behind it',async({page},info)=>{
 await open(page);await page.evaluate(async()=>{
  const canvas=document.createElement('canvas');canvas.id='guard-layer-probe';canvas.style.cssText='position:fixed;inset:100px auto auto 0;width:800px;height:340px;z-index:10000;background:#4f4140';document.body.append(canvas);
  const {FighterRenderer}=await import(new URL('/src/lib/calcu-fighter-renderer.ts',location.href).href);(window as any).__guardRenderer=new FighterRenderer(canvas);
 });
 await page.waitForTimeout(100);
 const order=await page.evaluate(()=>{
  const canvas=document.querySelector<HTMLCanvasElement>('#guard-layer-probe')!,c=canvas.getContext('2d')!,arc=c.arc.bind(c),ellipse=c.ellipse.bind(c),order:string[]=[];
  c.arc=(...args:Parameters<typeof c.arc>)=>{if(args[2]===54)order.push('head');arc(...args);};c.ellipse=(...args:Parameters<typeof c.ellipse>)=>{if(args[2]===23&&args[3]===21)order.push('glove');ellipse(...args);};
  (window as any).__guardRenderer.draw({mode:'idle',move:0,progress:0,time:0,playerAttacks:true,reduced:true});return order;
 });
 expect(order).toEqual(['glove','head','glove','glove','head','glove']);await page.screenshot({path:info.outputPath('compact-visible-guard.png')});
 await page.evaluate(()=>{(window as any).__guardRenderer.dispose();document.querySelector('#guard-layer-probe')!.remove();});
});

test('White-belt training already mixes hands, kicks and combinations; all contacts animate and sound but each answer counts once',async({page},info)=>{
 await page.addInitScript(key=>localStorage.setItem(key,JSON.stringify({sound:true,music:false})),settings);await page.emulateMedia({reducedMotion:'no-preference'});await openDojos(page);await dojoPlay(page);await page.clock.runFor(3400);const questions=await activeDojoQuestions(page);
 await page.evaluate(async()=>{
  const {FighterAudio}=await import(new URL('/src/lib/calcu-fighter-audio.ts',location.href).href),original=FighterAudio.prototype.fight;(window as any).__trainingCues=[];FighterAudio.prototype.fight=function(kind:any,heavy:any,variant:any){(window as any).__trainingCues.push({kind,heavy});return original.call(this,kind,heavy,variant);};
  const {FighterRenderer}=await import(new URL('/src/lib/calcu-fighter-renderer.ts',location.href).href),draw=FighterRenderer.prototype.draw;FighterRenderer.prototype.draw=function(scene:any){(window as any).__trainingScene={...scene};return draw.call(this,scene);};
 });
 const cues=()=>page.evaluate(()=>(window as any).__trainingCues as {kind:string;heavy:boolean}[]),pixels=()=>page.locator('#fighter-canvas').evaluate((c:HTMLCanvasElement)=>c.toDataURL());
 for(let i=0;i<3;i++){
  await page.evaluate(()=>(window as any).__trainingCues=[]);const q=questions[i];await page.locator(`[data-fighter-answer="${q.choices.indexOf(q.value)}"]`).click();
  const id=await page.locator('#fighter-shell').getAttribute('data-move'),move=FIGHTER_MOVES.findIndex(m=>m.id===id),profile=FIGHTER_MOVES[move];expect(DOJO_TECHNIQUES.find(t=>t.move===move)!.kind).toBe(['hand','kick','combo'][i]);
  const elapsed=profile.strikes[0].at*1500+40;await page.clock.runFor(elapsed);expect((await cues()).filter(e=>e.kind==='bag')).toHaveLength(1);await page.screenshot({path:info.outputPath(`dojo-${['hand','kick','combo'][i]}-contact.png`)});
  if(i===2){
   await page.locator('#fighter-pause').click();await page.clock.runFor(80);const before=await pixels(),soundBefore=await cues();await page.clock.runFor(5000);expect(await pixels()).toBe(before);expect(await cues()).toEqual(soundBefore);await dojoPlay(page);await page.clock.runFor(3320);expect(await cues()).toEqual(soundBefore);
  }
  await page.clock.runFor(1550-elapsed);expect(await cues()).toEqual(fighterCombatEvents(move).map(e=>({kind:e.kind==='impact'?'bag':e.kind,heavy:e.heavy})));await expect(page.locator('#fighter-player-score')).toHaveAttribute('aria-valuenow',String(i+1));await expect(page.locator('#fighter-round')).toHaveText(String(i+2));
 }
 await page.evaluate(()=>(window as any).__trainingCues=[]);const q=questions[3];await page.locator(`[data-fighter-answer="${q.choices.findIndex(v=>v!==q.value)}"]`).click();await page.clock.runFor(700);await expect(page.locator('#fighter-shell')).toHaveAttribute('data-move','disappointed');expect(await page.evaluate(()=>(window as any).__trainingScene.mode)).toBe('disappointed');expect(await cues()).toEqual([]);await page.screenshot({path:info.outputPath('dojo-head-down-arms-down.png')});
 await page.locator('#fighter-pause').click();await page.clock.runFor(80);const sad=await pixels();await page.clock.runFor(3000);expect(await pixels()).toBe(sad);await dojoPlay(page);await page.clock.runFor(3320);expect(await cues()).toEqual([]);await page.clock.runFor(850);await expect(page.locator('#fighter-round')).toHaveText('5');expect(await page.evaluate(()=>(window as any).__trainingScene.mode)).toBe('idle');await expect(page.locator('#fighter-player-score')).toHaveAttribute('aria-valuenow','3');
 // A mistake does not consume the next technique: the fourth success is still a hand technique, not the fifth question's kick.
 const next=questions[4];await page.locator(`[data-fighter-answer="${next.choices.indexOf(next.value)}"]`).click();const nextId=await page.locator('#fighter-shell').getAttribute('data-move');expect(DOJO_TECHNIQUES.find(t=>FIGHTER_MOVES[t.move].id===nextId)!.kind).toBe('hand');await page.clock.runFor(1550);await expect(page.locator('#fighter-player-score')).toHaveAttribute('aria-valuenow','4');expect(mocks.get(page)!.starts).toBe(0);
});

test('exam announcement fits short screens and resumes after reload; opponent strikes and frontal referee gestures replace the bag',async({page},info)=>{
 let prepared=dojoProgress(null);for(const q of dojoCurriculum('plus',0))prepared=dojoLearn(prepared,'plus',0,q.taskId,true,1);
 await page.addInitScript(({key,progress})=>{if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(progress));},{key:DOJO_PROGRESS_KEY,progress:prepared});await page.emulateMedia({reducedMotion:'no-preference'});await openDojos(page);await page.locator('#fighter-dojo-exam').click();await page.clock.runFor(50);
 await page.evaluate(()=>{(window as any).__introChanges=0;new MutationObserver(records=>(window as any).__introChanges+=records.length).observe(document.querySelector('#fighter-exam-belt')!,{subtree:true,childList:true,characterData:true});});await page.clock.runFor(500);expect(await page.evaluate(()=>(window as any).__introChanges)).toBe(0);
 for(const size of [{width:320,height:568},{width:844,height:390},{width:1440,height:940}]){
  await page.setViewportSize(size);await page.clock.runFor(50);const box=(await page.locator('.fighter-exam-card').boundingBox())!,stage=(await page.locator('.fighter-stage').boundingBox())!;expect(box.x).toBeGreaterThanOrEqual(stage.x);expect(box.x+box.width).toBeLessThanOrEqual(stage.x+stage.width+1);expect(box.y).toBeGreaterThanOrEqual(stage.y);expect(box.y+box.height).toBeLessThanOrEqual(stage.y+stage.height+1);
 }
 await page.reload();await expect(page.locator('#fighter-shell')).toHaveAttribute('data-state','paused');await dojoPlay(page);await page.clock.runFor(3400);await enterExam(page);
 await page.evaluate(async()=>{
  const ellipse=CanvasRenderingContext2D.prototype.ellipse;(window as any).__refereeEyes=[];CanvasRenderingContext2D.prototype.ellipse=function(...args:Parameters<typeof ellipse>){if(this.canvas.id==='fighter-canvas'&&args[1]===-1&&args[2]===8&&args[3]===11)(window as any).__refereeEyes.push(args[0]);return ellipse.apply(this,args);};
  const fill=CanvasRenderingContext2D.prototype.fillRect;(window as any).__examStripes=0;(window as any).__examBands=[];CanvasRenderingContext2D.prototype.fillRect=function(x,y,w,h){if(this.canvas.id==='fighter-canvas'&&h===23){if(w===25)(window as any).__examStripes++;if(w===125)(window as any).__examBands.push(String(this.fillStyle));}return fill.call(this,x,y,w,h);};
  const {FighterAudio}=await import(new URL('/src/lib/calcu-fighter-audio.ts',location.href).href),fight=FighterAudio.prototype.fight;(window as any).__examCues=[];FighterAudio.prototype.fight=function(kind:any,h:any,v:any){(window as any).__examCues.push(kind);return fight.call(this,kind,h,v);};
  const {FighterRenderer}=await import(new URL('/src/lib/calcu-fighter-renderer.ts',location.href).href),proto=FighterRenderer.prototype as any,bag=proto.punchingBag,ref=proto.referee;(window as any).__bagDraws=0;(window as any).__refDraws=0;proto.punchingBag=function(this:any,...args:any[]){(window as any).__bagDraws++;return bag.apply(this,args);};proto.referee=function(this:any,...args:any[]){(window as any).__refDraws++;return ref.apply(this,args);};
 });
 const q=await activeDojoQuestions(page);await page.locator(`[data-fighter-answer="${q[0].choices.findIndex(v=>v!==q[0].value)}"]`).click();await page.clock.runFor(1500+FIGHTER_REFEREE_MS*.6);await page.screenshot({path:info.outputPath('exam-opponent-and-referee-point.png')});
 await expect(page.locator('#fighter-cpu-score')).toHaveAttribute('aria-valuenow','1');expect(await page.evaluate(()=>(window as any).__bagDraws)).toBe(0);expect(await page.evaluate(()=>(window as any).__refDraws)).toBeGreaterThan(0);const cues=await page.evaluate(()=>(window as any).__examCues as string[]);expect(cues).not.toContain('bag');expect(cues).toContain('impact');expect(await page.evaluate(()=>(window as any).__examStripes)).toBe(0);expect(await page.evaluate(()=>(window as any).__examBands as string[])).not.toContain(BELT_COLORS[0]);expect(await page.evaluate(()=>[...new Set((window as any).__refereeEyes as number[])].sort((a,b)=>a-b))).toEqual([-17,17]);
});

test('pausing or reloading a headband ceremony preserves the earned belt and never unlocks the following belt twice',async({page},info)=>{
 let prepared=dojoProgress(null);for(const q of dojoCurriculum('plus',0))prepared=dojoLearn(prepared,'plus',0,q.taskId,true,1);const seed=19,dojo={id:'plus' as const,belt:0,exam:true},questions=dojoCurriculum('plus',0).slice(0,10).map((q,i)=>dojoLearningQuestion(seed,q,i,0)),answers=questions.map(q=>({choice:q.value,ms:100}));
 await page.addInitScript(({progressKey,sessionKey,progress,session})=>{if(!localStorage.getItem(progressKey)){localStorage.setItem(progressKey,JSON.stringify(progress));localStorage.setItem(sessionKey,JSON.stringify(session));}},{progressKey:DOJO_PROGRESS_KEY,sessionKey:DOJO_SESSION_KEY,progress:prepared,session:{version:1,curriculum:DOJO_CURRICULUM,seed,dojo,taskIds:questions.map(q=>q.taskId),answers}});
 await page.emulateMedia({reducedMotion:'no-preference'});await page.clock.install();await page.goto(route);await page.clock.pauseAt(await page.evaluate(()=>Date.now()+1000));await dojoPlay(page);await page.clock.runFor(3450+FIGHTER_REFEREE_MS+FIGHTER_ROUND_GAP_MS);await expect(page.locator('#fighter-shell')).toHaveAttribute('data-state','ceremony');await page.clock.runFor(CEREMONY.attach+100);await page.locator('#fighter-pause').click();await page.clock.runFor(80);const before=await page.locator('#fighter-canvas').evaluate((c:HTMLCanvasElement)=>c.toDataURL());await page.clock.runFor(4000);expect(await page.locator('#fighter-canvas').evaluate((c:HTMLCanvasElement)=>c.toDataURL())).toBe(before);
 await page.reload();await expect(page.locator('#fighter-shell')).toHaveAttribute('data-state','paused');expect(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)!).passed.plus,DOJO_PROGRESS_KEY)).toBe(0);await dojoPlay(page);await page.clock.runFor(3400+FIGHTER_CEREMONY_MS+100);await expect(page.locator('#fighter-shell')).toHaveAttribute('data-state','question');await expect(page.locator('#fighter-shell')).toHaveAttribute('data-dojo-rank','1');await expect(page.locator('#fighter-overlay')).toBeHidden();expect(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)!).passed.plus,DOJO_PROGRESS_KEY)).toBe(0);await page.locator('#fighter-pause').click();await page.locator('#fighter-pause-end').click();await expect(page.locator('[data-dojo-belt="1"]')).toBeEnabled();await expect(page.locator('[data-dojo-belt="2"]')).toBeDisabled();await page.screenshot({path:info.outputPath('award-reloaded-without-skipping-belt.png')});
});


test('Dojo hides and blocks leaderboard entry points, while switching to Duel restores them',async({page})=>{
 await openDojos(page);const rank=page.locator('#fighter-rank-open'),menuRank=page.locator('#fighter-menu-rank'),board=page.locator('#fighter-leaderboard');
 await expect(rank).toBeHidden();await expect(menuRank).toBeHidden();await rank.dispatchEvent('click');await menuRank.dispatchEvent('click');await expect(board).not.toBeVisible();expect(mocks.get(page)!.lists).toEqual([]);
 await dojoPlay(page);await page.clock.runFor(3400);await expect(rank).toBeHidden();await rank.dispatchEvent('click');await expect(page.locator('#fighter-shell')).toHaveAttribute('data-state','question');
 await page.locator('#fighter-pause').click();await expect(rank).toBeHidden();await page.locator('#fighter-pause-end').click();await page.locator('[data-fighter-mode=duel]').click();await expect(rank).toBeVisible();await expect(menuRank).toBeVisible();await rank.click();await expect(board).toBeVisible();await page.clock.runFor(2100);await expect(page.locator('#fighter-table')).toBeVisible();
 await page.locator('[data-fighter-board-close]').click();await page.locator('[data-fighter-mode=dojo]').click();await expect(rank).toBeHidden();await expect(menuRank).toBeHidden();
});

test('exam: centred referee, a full second after judging, then the next round directly above his head',async({page},info)=>{
 let prepared=dojoProgress(null);for(const q of dojoCurriculum('plus',0))prepared=dojoLearn(prepared,'plus',0,q.taskId,true,1);
 await page.addInitScript(({key,progress})=>{if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(progress));},{key:DOJO_PROGRESS_KEY,progress:prepared});await page.emulateMedia({reducedMotion:'no-preference'});await openDojos(page);await page.locator('#fighter-dojo-exam').click();await enterExam(page);
 await page.evaluate(()=>{const arc=CanvasRenderingContext2D.prototype.arc;CanvasRenderingContext2D.prototype.arc=function(...args:Parameters<typeof arc>){if(this.canvas.id==='fighter-canvas'&&args[0]===0&&args[1]===0&&args[2]===48){const t=this.getTransform(),box=this.canvas.getBoundingClientRect(),ratio=box.width/this.canvas.width;(window as any).__refHead={x:box.x+t.e*ratio,top:box.y+(t.f-48*Math.hypot(t.c,t.d))*ratio};}return arc.apply(this,args);};});
 const original=page.viewportSize()!;
 for(const size of [{width:1440,height:940},{width:390,height:844},{width:844,height:390},{width:320,height:568}]){
  await page.setViewportSize(size);await page.clock.runFor(80);
  await expect.poll(async()=>{await page.clock.runFor(32);const stage=await page.locator('.fighter-stage').boundingBox(),card=await page.locator('#fighter-round-card').boundingBox(),ref=await page.evaluate(()=>(window as any).__refHead as {x:number;top:number}|undefined);return !!stage&&!!card&&!!ref&&Math.abs(ref.x-stage.x-stage.width/2)<1&&Math.abs(card.x+card.width/2-ref.x)<1&&card.y>=stage.y-1&&card.y+card.height<=ref.top-1;}, {message:`Round card above the centred referee at ${size.width}×${size.height}`}).toBe(true);
 }
 await page.setViewportSize(original);await page.clock.runFor(80);
 await page.evaluate(()=>{(window as any).__phaseTimes=[];new MutationObserver(()=>{(window as any).__phaseTimes.push({phase:document.querySelector<HTMLElement>('#fighter-shell')!.dataset.state,at:performance.now()});}).observe(document.querySelector('#fighter-shell')!,{attributes:true,attributeFilter:['data-state']});});
 const q=(await activeDojoQuestions(page))[0];await page.locator(`[data-fighter-answer="${q.choices.indexOf(q.value)}"]`).click();await page.clock.runFor(1540);await expect(page.locator('#fighter-shell')).toHaveAttribute('data-state','judging');await expect(page.locator('#fighter-round-intro')).toBeHidden();await page.clock.runFor(600);await page.screenshot({path:info.outputPath('centred-referee-judges-after-fighters-return.png')});
 await page.clock.runFor(600);await expect(page.locator('#fighter-shell')).toHaveAttribute('data-state','round-gap');await expect(page.locator('#fighter-round-intro')).toBeHidden();await expect(page.locator('[data-fighter-answer="0"]')).toBeDisabled();await page.clock.runFor(900);await expect(page.locator('#fighter-round-intro')).toBeHidden();await expect(page.locator('#fighter-round')).toHaveText('1');await page.clock.runFor(150);await expect(page.locator('#fighter-shell')).toHaveAttribute('data-state','question');await expect(page.locator('#fighter-round-intro')).toBeVisible();await expect(page.locator('#fighter-round')).toHaveText('2');
 const times=await page.evaluate(()=>(window as any).__phaseTimes as {phase:string;at:number}[]),gap=times.find(t=>t.phase==='round-gap')!,next=times.find(t=>t.phase==='question')!;expect(next.at-gap.at).toBeGreaterThanOrEqual(1000);expect(next.at-gap.at).toBeLessThan(1050);await page.screenshot({path:info.outputPath('round-two-above-centred-referee.png')});
});

test('pausing and reloading the one-second exam gap never skips it or replays an answer',async({page})=>{
 let progress=dojoProgress(null);for(const q of dojoCurriculum('plus',0))progress=dojoLearn(progress,'plus',0,q.taskId,true,1);const seed=51,dojo={id:'plus' as const,belt:0,exam:true},questions=dojoCurriculum('plus',0).slice(0,10).map((q,i)=>dojoLearningQuestion(seed,q,i,0));
 await page.addInitScript(({key,sessionKey,progress,session})=>{if(!localStorage.getItem(key)){localStorage.setItem(key,JSON.stringify(progress));localStorage.setItem(sessionKey,JSON.stringify(session));}},{key:DOJO_PROGRESS_KEY,sessionKey:DOJO_SESSION_KEY,progress,session:{version:1,curriculum:DOJO_CURRICULUM,seed,dojo,taskIds:questions.map(q=>q.taskId),answers:[{choice:questions[0].value,ms:100}],stage:'round-gap'}});
 await page.clock.install();await page.goto(route);await page.clock.pauseAt(await page.evaluate(()=>Date.now()+1000));await expect(page.locator('#fighter-shell')).toHaveAttribute('data-state','paused');await expect(page.locator('#fighter-player-score')).toHaveAttribute('aria-valuenow','1');await dojoPlay(page);await expect(page.locator('#fighter-round-card')).toBeHidden();await page.clock.runFor(3400);await expect(page.locator('#fighter-shell')).toHaveAttribute('data-state','round-gap');await page.locator('#fighter-pause').click();await page.clock.runFor(5000);await expect(page.locator('#fighter-shell')).toHaveAttribute('data-state','paused');
 await page.reload();await expect(page.locator('#fighter-shell')).toHaveAttribute('data-state','paused');await dojoPlay(page);await page.clock.runFor(3400);await expect(page.locator('#fighter-shell')).toHaveAttribute('data-state','round-gap');await page.clock.runFor(850);await expect(page.locator('#fighter-round-intro')).toBeHidden();await expect(page.locator('#fighter-round')).toHaveText('1');await page.clock.runFor(150);await expect(page.locator('#fighter-shell')).toHaveAttribute('data-state','question');await expect(page.locator('#fighter-round')).toHaveText('2');await expect(page.locator('#fighter-player-score')).toHaveAttribute('aria-valuenow','1');expect(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)!).answers.length,DOJO_SESSION_KEY)).toBe(1);
});


test('passed exam flows through the opponent farewell, master entrance, bows and kneeling award before training returns',async({page},info)=>{
 test.setTimeout(120000);
 let progress=dojoProgress(null);for(const q of dojoCurriculum('plus',0))progress=dojoLearn(progress,'plus',0,q.taskId,true,1);
 const seed=67,dojo={id:'plus' as const,belt:0,exam:true},questions=dojoCurriculum('plus',0).slice(0,10).map((q,i)=>dojoLearningQuestion(seed,q,i,0));
 await page.addInitScript(({key,sessionKey,progress,session})=>{
  localStorage.setItem(key,JSON.stringify(progress));localStorage.setItem(sessionKey,JSON.stringify(session));
  (window as any).__ceremonyCameras=[];
  const scale=CanvasRenderingContext2D.prototype.scale;
  CanvasRenderingContext2D.prototype.scale=function(x,y){
   const m=this.getTransform();if(this.canvas.id==='fighter-canvas'&&x===y&&m.a===1&&m.d===1&&m.e===this.canvas.width/2)(window as any).__ceremonyCameras.push({phase:document.querySelector<HTMLElement>('#fighter-shell')?.dataset.state,y:m.f,scale:x});
   return scale.call(this,x,y);
  };
 },{key:DOJO_PROGRESS_KEY,sessionKey:DOJO_SESSION_KEY,progress,session:{version:1,curriculum:DOJO_CURRICULUM,seed,dojo,taskIds:questions.map(q=>q.taskId),answers:questions.map(q=>({choice:q.value,ms:100})),stage:'round-gap'}});
 await page.emulateMedia({reducedMotion:'no-preference'});await page.clock.install();await page.goto(route);await page.clock.pauseAt(await page.evaluate(()=>Date.now()+1000));await dojoPlay(page);
 await page.clock.runFor(3300+FIGHTER_ROUND_GAP_MS+32);
 const shell=page.locator('#fighter-shell');await expect(shell).toHaveAttribute('data-state','ceremony');
 const cameras=await page.evaluate(()=>(window as any).__ceremonyCameras as {phase:string;y:number;scale:number}[]),before=cameras.filter(c=>c.phase==='round-gap').at(-1)!,after=cameras.find(c=>c.phase==='ceremony')!;
 expect(before).toBeTruthy();expect(after).toBeTruthy();expect(Math.abs(after.y-before.y)).toBeLessThan(1);expect(Math.abs(after.scale-before.scale)).toBeLessThan(.01);
 let previous=0;
 for(const [at,stage] of [[700,'opponent-exit'],[2700,'master-enter'],[4250,'bow'],[5700,'kneel'],[6750,'award'],[7050,'award'],[8500,'stand'],[9350,'thank'],[10900,'master-exit'],[11900,'complete']] as const){
  await page.clock.runFor(at-previous);previous=at;await expect(shell).toHaveAttribute('data-ceremony-stage',stage);await expect(shell).toHaveAttribute('data-state','ceremony');await expect(page.locator('#fighter-overlay')).toBeHidden();
  await expect(page.locator('#fighter-ceremony-caption')).toHaveText(stage==='opponent-exit'||stage==='master-enter'?dojoCopy.de.passed:dojoCopy.de.ceremony);
  await page.screenshot({path:info.outputPath(`ceremony-${at}-${stage}.png`)});
 }
 await page.clock.runFor(FIGHTER_CEREMONY_MS-previous+100);await expect(shell).toHaveAttribute('data-state','question');await expect(shell).not.toHaveAttribute('data-ceremony-stage');await expect(shell).toHaveAttribute('data-dojo-rank','1');
 expect(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)!).passed.plus,DOJO_PROGRESS_KEY)).toBe(0);expect(mocks.get(page)!.publishes).toBe(0);
});

test('beginners have no headband or waist belt; their first headband appears only when the kneeling ceremony attaches it',async({page},info)=>{
 test.setTimeout(120000);
 let prepared=dojoProgress(null);for(const q of dojoCurriculum('plus',0))prepared=dojoLearn(prepared,'plus',0,q.taskId,true,1);
 await page.addInitScript(({key,progress})=>{
  if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(progress));
  const fill=CanvasRenderingContext2D.prototype.fillRect,ellipse=CanvasRenderingContext2D.prototype.ellipse;
  (window as any).__rookieBands=[];(window as any).__rookieWaists=0;
  CanvasRenderingContext2D.prototype.fillRect=function(x,y,w,h){const m=this.getTransform();if(this.canvas.id==='fighter-canvas'&&m.a*m.d-m.b*m.c>0&&x===-60&&y===-36&&w===125&&h===23)(window as any).__rookieBands.push(String(this.fillStyle));return fill.call(this,x,y,w,h);};
  CanvasRenderingContext2D.prototype.ellipse=function(...args:Parameters<typeof ellipse>){const m=this.getTransform();if(this.canvas.id==='fighter-canvas'&&m.a*m.d-m.b*m.c>0&&args[2]===15&&args[3]===4)(window as any).__rookieWaists++;return ellipse.apply(this,args);};
 },{key:DOJO_PROGRESS_KEY,progress:prepared});
 await page.emulateMedia({reducedMotion:'no-preference'});await openDojos(page);await page.clock.runFor(80);await expect(page.locator('#fighter-dojo-owned')).toHaveText(dojoCopy.de.noBelt);await expect(page.locator('[data-dojo-current=plus]')).toHaveAttribute('data-earned','false');
 const bands=()=>page.evaluate(()=>(window as any).__rookieBands as string[]);expect(await bands()).toEqual([]);expect(await page.evaluate(()=>(window as any).__rookieWaists)).toBe(0);
 await page.locator('#fighter-dojo-exam').click();await enterExam(page);expect(await bands()).toEqual([]);await page.screenshot({path:info.outputPath('beginner-without-headband.png')});for(let i=0;i<10;i++)await answerCurrentDojo(page);await expect(page.locator('#fighter-shell')).toHaveAttribute('data-state','ceremony');
 await page.clock.runFor(CEREMONY.presented+50);expect(await bands()).toEqual([]);await page.screenshot({path:info.outputPath('first-band-kneeling-before-award.png')});await page.clock.runFor(CEREMONY.attach-CEREMONY.presented+100);expect(await bands()).toContain(BELT_COLORS[0]);await page.screenshot({path:info.outputPath('first-band-awarded-while-kneeling.png')});
 await page.clock.runFor(FIGHTER_CEREMONY_MS-CEREMONY.attach+50);await expect(page.locator('#fighter-shell')).toHaveAttribute('data-state','question');await expect(page.locator('#fighter-shell')).toHaveAttribute('data-dojo-rank','1');await expect(page.locator('#fighter-overlay')).toBeHidden();await expect(page.locator('#fighter-canvas')).toHaveAttribute('aria-label',new RegExp(dojoCopy.de.belts[0]));
 expect(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)!).dojo,DOJO_SESSION_KEY)).toEqual({id:'plus',belt:1,exam:false});await page.locator('#fighter-pause').click();await expect(page.locator('[data-dojo-current=plus]')).toHaveAttribute('data-earned','true');await expect(page.locator('[data-dojo-current=plus]')).toHaveText(dojoCopy.de.belts[0]);
});

test('after the final Black headband ceremony, training continues at Black without repeating the exam or skipping a belt',async({page})=>{
 const progress=dojoProgress({version:1,belts:{plus:8}}),seed=23,dojo={id:'plus' as const,belt:8,exam:true},questions=dojoCurriculum('plus',8).slice(0,10).map((q,i)=>dojoLearningQuestion(seed,q,i,8));
 await page.addInitScript(({progressKey,sessionKey,progress,session})=>{if(!localStorage.getItem(progressKey)){localStorage.setItem(progressKey,JSON.stringify(progress));localStorage.setItem(sessionKey,JSON.stringify(session));}},{progressKey:DOJO_PROGRESS_KEY,sessionKey:DOJO_SESSION_KEY,progress,session:{version:1,curriculum:DOJO_CURRICULUM,seed,dojo,taskIds:questions.map(q=>q.taskId),answers:questions.map(q=>({choice:q.value,ms:100})),stage:'ceremony'}});
 await page.clock.install();await page.goto(route);await page.clock.pauseAt(await page.evaluate(()=>Date.now()+1000));await expect(page.locator('#fighter-shell')).toHaveAttribute('data-state','paused');await dojoPlay(page);await page.clock.runFor(3400+FIGHTER_CEREMONY_MS+100);await expect(page.locator('#fighter-shell')).toHaveAttribute('data-state','question');await expect(page.locator('#fighter-overlay')).toBeHidden();await expect(page.locator('#fighter-shell')).toHaveAttribute('data-dojo-rank','8');await expect(page.locator('#fighter-shell')).toHaveAttribute('data-dojo-exam','false');
 expect(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)!).dojo,DOJO_SESSION_KEY)).toEqual({id:'plus',belt:8,exam:false});for(let i=0;i<10;i++)await answerCurrentDojo(page);await expect(page.locator('#fighter-shell')).toHaveAttribute('data-state','question');await expect(page.locator('#fighter-overlay')).toBeHidden();expect(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)!).passed.plus,DOJO_PROGRESS_KEY)).toBe(8);
});


test('replaying White starts at zero while keeping earned headbands, other belts and progress across question blocks, pauses and reloads',async({page})=>{
 await page.addInitScript(key=>{if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify({version:2,passed:{plus:1,minus:1}}));},DOJO_PROGRESS_KEY);await openDojos(page);await page.locator('[data-dojo-belt="0"]').click();await expect(page.locator('[data-dojo-belt="0"] [data-dojo-percent]')).toHaveText('100 %');
 await dojoPlay(page);await page.clock.runFor(3400);await expect(page.locator('#fighter-learning-count')).toHaveText('0 / 20');await expect(page.locator('#fighter-learning-percent')).toHaveText('0 %');await expect(page.locator('#fighter-shell')).toHaveAttribute('data-headband','1,1,0,0,0');
 for(let i=0;i<10;i++)await answerCurrentDojo(page);await expect(page.locator('#fighter-shell')).toHaveAttribute('data-state','question');await expect(page.locator('#fighter-overlay')).toBeHidden();await expect(page.locator('#fighter-learning-count')).toHaveText('10 / 20');
 await answerCurrentDojo(page,false);await expect(page.locator('#fighter-learning-count')).toHaveText('10 / 20');await answerCurrentDojo(page);await expect(page.locator('#fighter-learning-count')).toHaveText('11 / 20');
 await page.locator('#fighter-pause').click();await expect(page.locator('[data-dojo-belt="0"] [data-dojo-percent]')).toHaveText('55 %');await expect(page.locator('[data-dojo-belt="1"] [data-dojo-percent]')).toHaveText('100 %');await dojoPlay(page);await page.clock.runFor(3400);await expect(page.locator('#fighter-learning-count')).toHaveText('11 / 20');
 const saved=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)!),DOJO_SESSION_KEY);await page.reload();await expect(page.locator('#fighter-shell')).toHaveAttribute('data-state','paused');await expect(page.locator('[data-dojo-belt="0"] [data-dojo-percent]')).toHaveText('55 %');await dojoPlay(page);await page.clock.runFor(3400);await expect(page.locator('#fighter-learning-count')).toHaveText('11 / 20');expect(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)!),DOJO_SESSION_KEY)).toEqual(saved);
 await page.locator('#fighter-pause').click();await page.locator('#fighter-pause-end').click();await dojoPlay(page);await page.clock.runFor(3400);await expect(page.locator('#fighter-learning-count')).toHaveText('0 / 20');const progress=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)!),DOJO_PROGRESS_KEY);expect(progress.passed.plus).toBe(1);expect(progress.passed.minus).toBe(1);expect(progress.solved['minus:0']).toHaveLength(40);
});

test('the explicit training restart resets unfinished learning to zero, while a normal resume keeps it',async({page})=>{
 await openDojos(page);await dojoPlay(page);await page.clock.runFor(3400);for(let i=0;i<3;i++)await answerCurrentDojo(page);await expect(page.locator('#fighter-learning-count')).toHaveText('3 / 20');await page.locator('#fighter-pause').click();await dojoPlay(page);await page.clock.runFor(3400);await expect(page.locator('#fighter-learning-count')).toHaveText('3 / 20');
 await page.locator('#fighter-pause').click();await expect(page.locator('#fighter-pause-restart')).toHaveAttribute('aria-label',dojoCopy.de.restart);await page.locator('#fighter-pause-restart').click();await page.clock.runFor(3400);await expect(page.locator('#fighter-shell')).toHaveAttribute('data-state','question');await expect(page.locator('#fighter-learning-count')).toHaveText('0 / 20');await answerCurrentDojo(page);await expect(page.locator('#fighter-learning-count')).toHaveText('1 / 20');
 await page.reload();await expect(page.locator('#fighter-shell')).toHaveAttribute('data-state','paused');await expect(page.locator('[data-dojo-belt="0"] [data-dojo-percent]')).toHaveText('5 %');await expect(page.locator('[data-dojo-belt="1"]')).toBeDisabled();await dojoPlay(page);await page.clock.runFor(3400);await expect(page.locator('#fighter-learning-count')).toHaveText('1 / 20');expect(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)!).passed.plus,DOJO_PROGRESS_KEY)).toBe(-1);
});

test('Dojo pauses show just three large centred icons without menu scrolling, and resume the same question after a countdown',async({page},info)=>{
 await openDojos(page);await dojoPlay(page);await page.clock.runFor(3400);await answerCurrentDojo(page);const question=await page.locator('#fighter-equation').textContent(),saved=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)!),DOJO_SESSION_KEY);
 await page.locator('#fighter-pause').click();const quick=page.locator('#fighter-quick-pause');await expect(quick).toBeVisible();await expect(page.locator('#fighter-main-menu')).toBeHidden();await expect(quick.locator('button')).toHaveCount(3);await expect(quick).toHaveText('');await expect(page.locator('#fighter-pause-resume')).toBeFocused();
 for(const [id,label] of [['resume',dojoCopy.de.resume],['restart',dojoCopy.de.restart],['end',dojoCopy.de.end]]){const button=page.locator('#fighter-pause-'+id);await expect(button).toHaveAttribute('aria-label',label);await expect(button).toHaveAttribute('title',label);await expect(button.locator('svg')).toHaveCount(1);}
 for(const viewport of [{width:1920,height:1080},{width:1280,height:720},{width:390,height:844},{width:320,height:568},{width:844,height:390},{width:667,height:280}]){
  await page.setViewportSize(viewport);await page.clock.runFor(80);await expect.poll(()=>page.locator('#fighter-overlay').evaluate(el=>el.scrollHeight-el.clientHeight)).toBeLessThanOrEqual(1);
  const rects=await quick.locator('button').evaluateAll(buttons=>buttons.map(button=>{const b=button.getBoundingClientRect(),s=button.querySelector('svg')!.getBoundingClientRect();return {x:b.x,y:b.y,w:b.width,h:b.height,dx:Math.abs(b.x+b.width/2-s.x-s.width/2),dy:Math.abs(b.y+b.height/2-s.y-s.height/2)};}));
  for(const r of rects){expect(r.w).toBeGreaterThanOrEqual(44);expect(r.h).toBeGreaterThanOrEqual(44);expect(r.dx).toBeLessThanOrEqual(1);expect(r.dy).toBeLessThanOrEqual(1);expect(r.x).toBeGreaterThanOrEqual(0);expect(r.x+r.w).toBeLessThanOrEqual(viewport.width);expect(r.y+r.h).toBeLessThanOrEqual(viewport.height);}
  expect(Math.max(...rects.map(r=>r.y))-Math.min(...rects.map(r=>r.y))).toBeLessThanOrEqual(1);
  // ResizeObserver can clear a canvas after the last fake-clock frame. Allow
  // the paused renderer to repaint its still pose before visual snapshots.
  await expect.poll(async()=>{await page.clock.runFor(32);return page.locator('#fighter-canvas').evaluate((canvas:HTMLCanvasElement)=>{const pixels=canvas.getContext('2d')!.getImageData(0,0,canvas.width,canvas.height).data;for(let i=3;i<pixels.length;i+=4)if(pixels[i])return true;return false;});}).toBe(true);
  await page.screenshot({path:info.outputPath(`compact-dojo-pause-${viewport.width}x${viewport.height}.png`)});
 }
 await page.clock.runFor(5000);await expect(page.locator('#fighter-shell')).toHaveAttribute('data-state','paused');await expect(page.locator('#fighter-equation')).toHaveText(question!);await page.locator('#fighter-pause-resume').focus();await page.keyboard.press('Enter');await expect(page.locator('#fighter-shell')).toHaveAttribute('data-state','countdown');await expect(page.locator('#fighter-overlay')).toBeHidden();await page.clock.runFor(3400);await expect(page.locator('#fighter-shell')).toHaveAttribute('data-state','question');await expect(page.locator('#fighter-equation')).toHaveText(question!);await expect(page.locator('#fighter-learning-count')).toHaveText('1 / 20');expect(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)!),DOJO_SESSION_KEY)).toEqual(saved);
 await page.locator('#fighter-pause').click();await page.locator('#fighter-pause-end').click();await expect(page.locator('#fighter-shell')).toHaveAttribute('data-state','menu');await expect(page.locator('#fighter-main-menu')).toBeVisible();await expect(quick).toBeHidden();await expect(page.locator('[data-dojo-belt="0"] [data-dojo-percent]')).toHaveText('5 %');expect(await page.evaluate(key=>localStorage.getItem(key),DOJO_SESSION_KEY)).toBeNull();
 await page.reload();await expect(page.locator('#fighter-shell')).toHaveAttribute('data-state','menu');await expect(page.locator('[data-dojo-belt="0"] [data-dojo-percent]')).toHaveText('5 %');await expect(page.locator('[data-fighter-mode=duel]')).toBeVisible();
});

test('compact exam restart resets answers but not preparation; restarting the ceremony only replays the presentation',async({page})=>{
 let prepared=dojoProgress(null);for(const q of dojoCurriculum('plus',0))prepared=dojoLearn(prepared,'plus',0,q.taskId,true,1);
 await page.addInitScript(({key,progress})=>{if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(progress));},{key:DOJO_PROGRESS_KEY,progress:prepared});await openDojos(page);await page.locator('#fighter-dojo-exam').click();await enterExam(page);await answerCurrentDojo(page);await page.locator('#fighter-pause').click();await expect(page.locator('#fighter-quick-pause')).toBeVisible();await page.locator('#fighter-pause-restart').click();await enterExam(page);await expect(page.locator('#fighter-player-score')).toHaveAttribute('aria-valuenow','0');expect(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)!).answers,DOJO_SESSION_KEY)).toEqual([]);
 for(let i=0;i<10;i++)await answerCurrentDojo(page);await expect(page.locator('#fighter-shell')).toHaveAttribute('data-state','ceremony');await page.clock.runFor(1500);await page.locator('#fighter-pause').click();await expect(page.locator('#fighter-quick-pause')).toBeVisible();await page.locator('#fighter-pause-restart').click();await expect(page.locator('#fighter-shell')).toHaveAttribute('data-state','countdown');await page.clock.runFor(3400);await expect(page.locator('#fighter-shell')).toHaveAttribute('data-state','ceremony');expect(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)!).passed.plus,DOJO_PROGRESS_KEY)).toBe(0);await page.clock.runFor(FIGHTER_CEREMONY_MS+50);await expect(page.locator('#fighter-shell')).toHaveAttribute('data-state','question');await expect(page.locator('#fighter-shell')).toHaveAttribute('data-dojo-rank','1');
 await page.locator('#fighter-pause').click();await page.locator('#fighter-pause-end').click();await expect(page.locator('[data-dojo-belt="1"]')).toBeEnabled();await expect(page.locator('[data-dojo-belt="2"]')).toBeDisabled();expect(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)!).passed.plus,DOJO_PROGRESS_KEY)).toBe(0);expect(await page.evaluate(key=>localStorage.getItem(key),DOJO_SESSION_KEY)).toBeNull();
});

test('audio settings opened from the compact pause keep training paused, but settings opened while playing still resume through the countdown',async({page})=>{
 await openDojos(page);await dojoPlay(page);await page.clock.runFor(3400);await page.locator('#fighter-pause').click();await page.locator('[data-game-settings-open]').click();await expect(page.locator('#game-audio-settings')).toBeVisible();await page.locator('[data-game-settings-close]').first().click();await expect(page.locator('#fighter-shell')).toHaveAttribute('data-state','paused');await expect(page.locator('#fighter-quick-pause')).toBeVisible();await dojoPlay(page);await page.clock.runFor(3400);
 await page.locator('[data-game-settings-open]').click();await expect(page.locator('#fighter-shell')).toHaveAttribute('data-state','paused');await page.locator('[data-game-settings-close]').first().click();await expect(page.locator('#fighter-shell')).toHaveAttribute('data-state','countdown');await page.clock.runFor(3400);await expect(page.locator('#fighter-shell')).toHaveAttribute('data-state','question');
});


test('Dojo training starts and restarts immediately without a round card or countdown; pause resume retains its centred countdown',async({page})=>{
 await openDojos(page);
 await page.evaluate(async()=>{const {FighterAudio}=await import(new URL('/src/lib/calcu-fighter-audio.ts',location.href).href),cue=FighterAudio.prototype.cue;(window as any).__startCues=[];FighterAudio.prototype.cue=function(kind:any){(window as any).__startCues.push(kind);return cue.call(this,kind);};});
 await dojoPlay(page);const round=page.locator('#fighter-round-card'),countdown=page.locator('#fighter-countdown');await expect(page.locator('#fighter-shell')).toHaveAttribute('data-state','question');await expect(round).toBeHidden();await expect(countdown).toBeHidden();await expect(page.locator('#fighter-round-intro')).toBeHidden();await expect(page.locator('[data-fighter-answer="0"]')).toBeEnabled();expect(await page.evaluate(()=>(window as any).__startCues)).toEqual([]);
 await answerCurrentDojo(page);await expect(round).toBeHidden();await expect(page.locator('#fighter-round-intro')).toBeHidden();await page.locator('#fighter-pause').click();await dojoPlay(page);await expect(page.locator('#fighter-shell')).toHaveAttribute('data-state','countdown');await expect(countdown).toBeVisible();await expect(round).toBeHidden();
 const stage=await page.locator('.fighter-stage').boundingBox(),digit=await countdown.locator('strong').boundingBox();expect(Math.abs(digit!.x+digit!.width/2-stage!.x-stage!.width/2)).toBeLessThanOrEqual(1);expect(Math.abs(digit!.y+digit!.height/2-stage!.y-stage!.height/2)).toBeLessThanOrEqual(1);
 await page.clock.runFor(3400);await expect(round).toBeHidden();await page.locator('#fighter-pause').click();await page.evaluate(()=>(window as any).__startCues=[]);await page.locator('#fighter-pause-restart').click();await expect(page.locator('#fighter-shell')).toHaveAttribute('data-state','question');await expect(countdown).toBeHidden();await expect(round).toBeHidden();await expect(page.locator('#fighter-learning-count')).toHaveText('0 / 20');expect(await page.evaluate(()=>(window as any).__startCues)).toEqual([]);
});


test('White multiplication practises varied rows before its exam, and every exam exercise matches a previously solved training exercise',async({page},info)=>{
 await openDojos(page);await page.locator('[data-dojo-choice=multiply]').click();await expect(page.locator('#fighter-dojo-exam')).toBeDisabled();await page.locator('#fighter-dojo-exam').dispatchEvent('click');await expect(page.locator('#fighter-shell')).toHaveAttribute('data-state','menu');await dojoPlay(page);await page.clock.runFor(3400);
 const seen=new Map<string,string>(),real:LearningQuestion[]=[];
 for(let i=0;i<10;i++){
  const saved=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)!),DOJO_SESSION_KEY),question=(await activeDojoQuestions(page))[saved.answers.length];seen.set(question.taskId,JSON.stringify([question.a,question.op,question.b,question.result,question.missing,question.value]));if(question.a>1&&question.b>1)real.push(question);await answerCurrentDojo(page);
 }
 expect(seen.size).toBe(10);expect(real).toHaveLength(5);expect(new Set(real.map(question=>question.a)).size).toBe(2);await enterExam(page);
 for(const question of await activeDojoQuestions(page))expect(JSON.stringify([question.a,question.op,question.b,question.result,question.missing,question.value])).toBe(seen.get(question.taskId));
 await page.screenshot({path:info.outputPath('white-multiplication-exam-only-practised-tasks.png')});for(let i=0;i<10;i++)await answerCurrentDojo(page,i<8);await expect(page.locator('#fighter-shell')).toHaveAttribute('data-state','ceremony');await page.clock.runFor(FIGHTER_CEREMONY_MS+50);await expect(page.locator('#fighter-shell')).toHaveAttribute('data-dojo-rank','1');expect(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)!).passed.multiply,DOJO_PROGRESS_KEY)).toBe(0);expect(mocks.get(page)!.starts).toBe(0);
});

test('an old White multiplication exam safely resumes the newly required learning instead of asking untrained questions',async({page})=>{
 const seed=19,old=dojoLegacyCurriculum('multiply',0),questions=old.map((task,i)=>dojoLearningQuestion(seed,task,i,0)),progress={version:3,passed:{multiply:-1},solved:{'multiply:0':old.map(task=>task.taskId)}},session={version:1,curriculum:DOJO_LEGACY_CURRICULUM,seed,dojo:{id:'multiply',belt:0,exam:true},taskIds:questions.map(task=>task.taskId),answers:[{choice:questions[0].value,ms:100}],stage:'judging'};
 await page.addInitScript(({key,sessionKey,progress,session})=>{if(!localStorage.getItem(key)){localStorage.setItem(key,JSON.stringify(progress));localStorage.setItem(sessionKey,JSON.stringify(session));}},{key:DOJO_PROGRESS_KEY,sessionKey:DOJO_SESSION_KEY,progress,session});await page.clock.install();await page.goto(route);await page.clock.pauseAt(await page.evaluate(()=>Date.now()+1000));await expect(page.locator('#fighter-shell')).toHaveAttribute('data-state','paused');await expect(page.locator('#fighter-shell')).toHaveAttribute('data-dojo-exam','false');await expect(page.locator('#fighter-learning-count')).toHaveText('6 / 10');expect(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)!).curriculum,DOJO_SESSION_KEY)).toBe(DOJO_CURRICULUM);
 await page.reload();await expect(page.locator('#fighter-learning-count')).toHaveText('6 / 10');await dojoPlay(page);await page.clock.runFor(3400);for(let i=0;i<4;i++)await answerCurrentDojo(page);await enterExam(page);await expect(page.locator('#fighter-shell')).toHaveAttribute('data-dojo-exam','true');await expect(page.locator('#fighter-player-score')).toHaveAttribute('aria-valuenow','0');
 const solved=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)!).solved['multiply:0'] as string[],DOJO_PROGRESS_KEY);for(const task of await activeDojoQuestions(page))expect(solved).toContain(task.taskId);expect(mocks.get(page)!.starts).toBe(0);
});

test('updating the early multiplication curriculum preserves an earned White belt and compatible Yellow progress',async({page})=>{
 const seed=7,old=dojoLegacyCurriculum('multiply',1),questions=old.slice(0,10).map((task,i)=>dojoLearningQuestion(seed,task,i,1)),progress={version:3,passed:{multiply:0},solved:{'multiply:1':old.slice(0,5).map(task=>task.taskId)}},session={version:1,curriculum:DOJO_LEGACY_CURRICULUM,seed,dojo:{id:'multiply',belt:1,exam:false},taskIds:questions.map(task=>task.taskId),answers:[]};
 await page.addInitScript(({key,sessionKey,progress,session})=>{if(!localStorage.getItem(key)){localStorage.setItem(key,JSON.stringify(progress));localStorage.setItem(sessionKey,JSON.stringify(session));}},{key:DOJO_PROGRESS_KEY,sessionKey:DOJO_SESSION_KEY,progress,session});await page.clock.install();await page.goto(route);await page.clock.pauseAt(await page.evaluate(()=>Date.now()+1000));await expect(page.locator('#fighter-shell')).toHaveAttribute('data-state','paused');await expect(page.locator('#fighter-shell')).toHaveAttribute('data-dojo-rank','1');await expect(page.locator('#fighter-learning-count')).toHaveText('2 / 11');await expect(page.locator('#fighter-canvas')).toHaveAttribute('aria-label',/Mal: Weiß/);expect(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)!).passed.multiply,DOJO_PROGRESS_KEY)).toBe(0);
 await page.locator('#fighter-pause-end').click();await expect(page.locator('[data-dojo-current=multiply]')).toHaveText(dojoCopy.de.belts[0]);await expect(page.locator('[data-dojo-belt="1"]')).toBeEnabled();await expect(page.locator('[data-dojo-belt="2"]')).toBeDisabled();await expect(page.locator('[data-dojo-belt="1"] [data-dojo-percent]')).toHaveText('18 %');
});
