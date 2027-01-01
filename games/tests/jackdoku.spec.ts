import {test,expect,type Page} from './fixtures';
import {createPuzzle,createRun,nextHint,enter,serialize,conflicts,PEERS,RUN_KEY,STATS_KEY,type Difficulty,type DisplayMode} from '../src/lib/jackdoku-engine';
import {GAME_CONFIRMATION_KEYS} from '../src/lib/game-confirmations';
import {jackdokuCopy} from '../src/lib/jackdoku-copy';
import {TOKEN_COLORS,CELEBRATION_ORDER,CELEBRATION_DURATION_MS} from '../src/lib/jackdoku-view';
import {DOKU_BACKGROUNDS} from '../src/lib/jackdoku-backgrounds';
import {hintEvidence} from '../src/lib/jackdoku-hints';
const ACK_KEY=GAME_CONFIRMATION_KEYS.doku;
const route='/de/jackdoku/';
test.beforeEach(async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.route('**/*',r=>['127.0.0.1','localhost'].includes(new URL(r.request().url()).hostname)?r.continue():r.abort());
 await page.route('**/api/v1/games/**',r=>r.fulfill({status:503,json:{error:'unavailable'}}));
});
async function acknowledge(page:Page){
 await expect(page.locator('#jackdoku-shell')).toHaveAttribute('data-state',/ready|paused|won/);
 if(await page.locator('#doku-entry').isVisible()){for(const input of await page.locator('#doku-entry input[type=checkbox]').all())await input.check();await page.locator('#doku-confirm').click();}
}
async function start(page:Page){await acknowledge(page);await page.locator('#doku-start').click();await expect(page.locator('#jackdoku-shell')).toHaveAttribute('data-state','playing');}
async function openSettings(page:Page){
 if(await page.locator('#doku-settings').isHidden())await page.locator('#doku-settings-open').click();
 await expect(page.locator('#doku-settings')).toBeVisible();await expect(page.locator('#jackdoku-shell')).toHaveAttribute('data-state','settings');
}
async function closeSettings(page:Page){
 if(await page.locator('#doku-settings').isVisible())await page.locator('#doku-settings-done').click();
 await expect(page.locator('#doku-settings')).toBeHidden();await expect(page.locator('#jackdoku-shell')).not.toHaveAttribute('data-state','settings');
}
async function setDisplay(page:Page,mode:string){
 await openSettings(page);const button=page.locator(`#doku-settings [data-doku-mode=${mode}]`);
 await button.click();await expect(button).toHaveAttribute('aria-pressed','true');await closeSettings(page);
}
async function setPieceStyle(page:Page,style:string){await openSettings(page);await page.locator(`[data-doku-piece-style=${style}]`).click();await closeSettings(page);}
async function setBoardMaterial(page:Page,material:string){await openSettings(page);await page.locator(`[data-doku-board-material=${material}]`).click();await closeSettings(page);}
async function openBackgrounds(page:Page){
 if(await page.locator('#doku-settings').isHidden()){
  if(await page.locator('#doku-overlay').isHidden())await page.locator('#doku-pause').click();
  await openSettings(page);
 }
 await page.locator('#doku-settings-background-open').click();await expect(page.locator('#doku-background-panel')).toBeVisible();await expect(page.locator('#doku-settings-main')).toBeHidden();
}
async function setAudio(page:Page,channel:'sound'|'music',enabled:boolean){
 await openSettings(page);await page.locator('#doku-settings-'+channel).setChecked(enabled);await closeSettings(page);
}
async function chooseBackground(page:Page,id:string){
 if(await page.locator('#doku-background-panel').isHidden())await openBackgrounds(page);
 await page.locator(`[data-doku-background="${id}"]`).click();
 await expect(page.locator('#jackdoku-shell')).toHaveAttribute('data-background',id);
 await expect(page.locator('#doku-background-panel')).toBeHidden();await expect(page.locator('#doku-settings')).toBeHidden();
}
async function saved(page:Page){return JSON.parse((await page.evaluate(key=>localStorage.getItem(key),RUN_KEY))!);}

test('pause menu omits the redundant break notice in every language',async({page})=>{
 await page.addInitScript(()=>localStorage.setItem('jacktools.jackdoku.settings.v1',JSON.stringify({sound:false,music:false})));
 for(const lang of ['de','en','es','fr']){
  await page.goto('/'+lang+'/jackdoku/');await start(page);
  await page.locator('#doku-pause').click();
  await expect(page.locator('#jackdoku-shell')).toHaveAttribute('data-state','paused');
  await expect(page.locator('#doku-main-menu')).toBeVisible();
  await expect(page.locator('#doku-main-menu [data-game-start-notice]')).toHaveCount(0);
  await expect(page.locator('#doku-start')).toBeVisible();
  await page.locator('#doku-start').click();
  await expect(page.locator('#jackdoku-shell')).toHaveAttribute('data-state','playing');
 }
});

test('completed keypad values disable in all display modes and reactivate after deleting, replacing or undoing',async({page},info)=>{
 const run=createRun('hard',4371),holes=Array.from({length:9},(_,i)=>run.solution.findIndex((v,cell)=>v===i+1&&!run.givens[cell]));
 expect(holes.every(i=>i>=0)).toBe(true);run.values=[...run.solution];holes.forEach(i=>run.values[i]=0);
 await page.addInitScript(({key,raw})=>{if(!localStorage.getItem(key))localStorage.setItem(key,raw);if(!localStorage.getItem('jacktools.jackdoku.settings.v1'))localStorage.setItem('jacktools.jackdoku.settings.v1',JSON.stringify({sound:false,music:false}));},{key:RUN_KEY,raw:serialize(run)});
 await page.goto(route);await start(page);const one=page.locator('#doku-keypad [data-value="1"]'),two=page.locator('#doku-keypad [data-value="2"]'),cell=page.locator(`[data-cell="${holes[0]}"]`);
 for(const key of await page.locator('#doku-keypad button').all())await expect(key).toBeEnabled();
 // A candidate is not a placed value and must not consume the ninth occurrence.
 await cell.click();await page.locator('#doku-notes').click();await one.click();await expect(cell.locator('.doku-notes-grid')).toBeVisible();await expect(one).toBeEnabled();
 await page.locator('#doku-notes').click();await one.click();await expect(one).toBeDisabled();await expect(one).toHaveAttribute('data-complete','true');await expect(two).toBeEnabled();
 for(const mode of ['numbers','symbols','colors'] as const){
  await setDisplay(page,mode);await expect(one).toBeDisabled();await expect(two).toBeEnabled();
  const before=await saved(page);await page.locator(`[data-cell="${holes[1]}"]`).click();await one.evaluate((button:HTMLButtonElement)=>button.click());expect((await saved(page)).values).toEqual(before.values);
 }
 await page.screenshot({path:info.outputPath('jackdoku-completed-key-disabled.png')});
 await cell.click();await page.keyboard.press('Delete');await expect(one).toBeEnabled();await page.locator('#doku-undo').click();await expect(one).toBeDisabled();
 await two.click();await expect(one).toBeEnabled();await expect(two).toBeDisabled();await page.locator('#doku-undo').click();await expect(one).toBeDisabled();await expect(two).toBeEnabled();
 await page.reload();await start(page);await expect(one).toBeDisabled();await expect(two).toBeEnabled();await cell.click();await page.locator('#doku-erase').click();await expect(one).toBeEnabled();
 await page.locator('#doku-pause').click();await page.locator('#doku-new').click();await page.locator('#doku-replace-confirm').click();await expect(page.locator('#jackdoku-shell')).toHaveAttribute('data-state','playing');
 const fresh=await saved(page);for(let value=1;value<=9;value++){const key=page.locator(`#doku-keypad [data-value="${value}"]`),complete=fresh.values.filter((v:number)=>v===value).length>=9;await expect(key).toHaveAttribute('data-complete',String(complete));expect(await key.isDisabled()).toBe(complete);}
});

test('restored nearly complete puzzles disable all nine values correctly regardless of their representation',async({page})=>{
 const {run,last}=await prepareVictory(page,'hard','numbers'),missing=run.solution[last];
 for(const mode of ['numbers','symbols','colors'] as const){
  await setDisplay(page,mode);
  for(let value=1;value<=9;value++){const key=page.locator(`#doku-keypad [data-value="${value}"]`);expect(await key.isDisabled()).toBe(value!==missing);await expect(key).toHaveAttribute('data-complete',String(value!==missing));}
 }
 await page.locator(`#doku-keypad [data-value="${missing}"]`).click();await expect(page.locator('#jackdoku-shell')).toHaveAttribute('data-state','won');for(const key of await page.locator('#doku-keypad button').all())await expect(key).toBeDisabled();
});

test('one puzzle survives switching numbers, symbols, colours, notes, undo and a reload',async({page},info)=>{
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(route);await start(page);
 const state=await saved(page),puzzle=createPuzzle(state.difficulty,state.seed),free=puzzle.givens.flatMap((v,i)=>!v?[i]:[]),given=puzzle.givens.findIndex(Boolean),cell=page.locator(`[data-cell="${free[0]}"]`);
 await cell.click();await page.keyboard.press(String(puzzle.solution[free[0]]));await expect(cell).toHaveAttribute('data-value',String(puzzle.solution[free[0]]));
 const canonicalValues=(await saved(page)).values;
 await expect(page.locator('#doku-auto-notes')).toHaveCount(0);await expect(page.locator('#doku-notes')).toBeVisible();await expect(page.locator('#doku-hint')).toBeVisible();
 await expect(page.locator('.doku-play [data-doku-mode]')).toHaveCount(0);await expect(page.locator('#doku-settings [data-doku-mode]')).toHaveCount(3);await expect(page.locator('[data-doku-mode]:visible')).toHaveCount(0);await expect(page.locator('#doku-settings-open')).toBeVisible();
 for(const mode of ['symbols','colors','numbers']){
  await setDisplay(page,mode);await expect(page.locator('#jackdoku-shell')).toHaveAttribute('data-mode',mode);
  expect((await saved(page)).values).toEqual(canonicalValues);await expect(cell).toHaveAttribute('data-value',String(puzzle.solution[free[0]]));
 }
 await page.locator(`[data-cell="${free[1]}"]`).click();await page.locator('#doku-notes').click();await page.keyboard.press('7');await expect(page.locator(`[data-cell="${free[1]}"] .doku-notes-grid`)).toBeVisible();
 await page.locator('#doku-undo').click();await expect(page.locator(`[data-cell="${free[1]}"] .doku-notes-grid`)).toHaveCount(0);
 const locked=page.locator(`[data-cell="${given}"]`);await locked.click();await page.keyboard.press('1');await expect(locked).toHaveAttribute('data-value',String(puzzle.givens[given]));
 await setDisplay(page,'colors');await page.locator('#doku-pause').click();await expect(page.locator('#doku-overlay')).toBeVisible();
 const elapsed=(await saved(page)).elapsed;await page.waitForTimeout(1100);expect((await saved(page)).elapsed).toBe(elapsed);
 await page.reload();await expect(page.locator('#doku-entry')).toBeHidden();await expect(page.locator('#jackdoku-shell')).toHaveAttribute('data-state','paused');await expect(page.locator('#jackdoku-shell')).toHaveAttribute('data-mode','colors');
 await page.locator('#doku-start').click();await expect(cell).toHaveAttribute('data-value',String(puzzle.solution[free[0]]));
 await page.screenshot({path:info.outputPath('jackdoku-colour-play.png')});
 await page.locator('#doku-pause').click();await page.screenshot({path:info.outputPath('jackdoku-pause.png')});
 expect(errors).toEqual([]);
});

test('header settings pause the clock and move icon display controls out of the puzzle',async({page},info)=>{
 await page.goto(route);await start(page);const before=await saved(page),selected=await page.locator('#doku-board .selected').getAttribute('data-cell');
 await page.locator('#doku-settings-open').focus();await page.keyboard.press('Space');await expect(page.locator('#doku-settings')).toBeVisible();
 const elapsed=(await saved(page)).elapsed;await page.waitForTimeout(1100);expect((await saved(page)).elapsed).toBe(elapsed);
 await expect(page.locator('.doku-play [data-doku-mode],.doku-play [data-doku-piece-style],.doku-play [data-doku-board-material]')).toHaveCount(0);
 const symbols=page.locator('[data-doku-mode=symbols]'),colors=page.locator('[data-doku-mode=colors]');
 if(info.project.name==='mobile')await symbols.tap();else await symbols.click();
 await expect(symbols).toHaveAttribute('aria-pressed','true');await expect(page.locator('.doku-display [aria-pressed=true]')).toHaveCount(1);
 await colors.focus();await page.keyboard.press('Space');await expect(colors).toHaveAttribute('aria-pressed','true');await expect(page.locator('#jackdoku-shell')).toHaveAttribute('data-state','settings');
 const after=await saved(page);for(const field of ['values','notes','history','hints','checks'])expect(after[field]).toEqual(before[field]);await expect(page.locator('#doku-board .selected')).toHaveAttribute('data-cell',selected!);
 await page.screenshot({path:info.outputPath('jackdoku-settings.png')});
 await page.keyboard.press('Escape');await expect(page.locator('#doku-settings')).toBeHidden();await expect(page.locator('#jackdoku-shell')).toHaveAttribute('data-state','playing');await expect(page.locator('#doku-settings-open')).toBeFocused();
 await page.locator('#doku-pause').click();await symbols.evaluate(button=>(button as HTMLButtonElement).click());await expect(page.locator('#jackdoku-shell')).toHaveAttribute('data-mode','colors');
 await page.reload();await expect(page.locator('#jackdoku-shell')).toHaveAttribute('data-mode','colors');await page.locator('#doku-start').click();await expect(colors).toHaveAttribute('aria-pressed','true');
});

test('symbol keypad shows only symbols while keyboard shortcuts and button input still use canonical values',async({page},info)=>{
 await page.goto(route);await start(page);await setDisplay(page,'symbols');
 const state=await saved(page),puzzle=createPuzzle(state.difficulty,state.seed),free=puzzle.givens.flatMap((v,i)=>!v?[i]:[]);
 await expect(page.locator('.doku-keypad [data-key]')).toHaveCount(0);await expect(page.locator('.doku-keypad .doku-symbol svg')).toHaveCount(9);
 for(let value=1;value<=9;value++){
  const key=page.locator(`.doku-keypad [data-value="${value}"]`);
  await expect(key).toHaveText('');await expect(key).toHaveAttribute('aria-label',`${value}: ${jackdokuCopy.de.symbolNames[value-1]}`);
 }
 const first=page.locator(`[data-cell="${free[0]}"]`),second=page.locator(`[data-cell="${free[1]}"]`);
 await first.click();await page.keyboard.press(String(puzzle.solution[free[0]]));await expect(first).toHaveAttribute('data-value',String(puzzle.solution[free[0]]));
 await second.click();const key=page.locator(`.doku-keypad [data-value="${puzzle.solution[free[1]]}"]`);if(info.project.name==='mobile')await key.tap();else await key.click();
 await expect(second).toHaveAttribute('data-value',String(puzzle.solution[free[1]]));await expect(page.locator('#jackdoku-shell')).toHaveAttribute('data-mode','symbols');
 await page.screenshot({path:info.outputPath('jackdoku-symbol-keys.png')});
});

test('cell positions stay accessible without visible coordinate messages',async({page})=>{
 for(const lang of ['de','en','es','fr'] as const){
  await page.goto('/'+lang+'/jackdoku/');await start(page);
  const state=await saved(page),puzzle=createPuzzle(state.difficulty,state.seed),free=puzzle.givens.findIndex(v=>!v),cell=page.locator(`[data-cell="${free}"]`),c=jackdokuCopy[lang];
  await cell.click();await expect(page.locator('#doku-status')).toBeEmpty();
  await expect(cell).toHaveAttribute('aria-label',new RegExp(`^${c.row} ${Math.floor(free/9)+1}, ${c.column} ${free%9+1}:`));
  await page.keyboard.press(String(puzzle.solution[free]));await expect(page.locator('#doku-status')).toBeEmpty();await expect(cell).toHaveAttribute('data-value',String(puzzle.solution[free]));
  await page.keyboard.press('Delete');await expect(page.locator('#doku-status')).toBeEmpty();
  await page.keyboard.press('ArrowDown');await expect(page.locator('#doku-status')).not.toContainText(c.row+' ');
 }
});

test('game start tiles share one row with centred icons above labels in every language',async({page},info)=>{
 // Each language begins with a fresh game; later assertions cover the paused label.
 await page.addInitScript(key=>localStorage.removeItem(key),RUN_KEY);
 for(const lang of ['de','en','es','fr'] as const){
  await page.goto('/'+lang+'/jackdoku/');await acknowledge(page);
  await expect(page.locator('#doku-start')).toHaveAccessibleName(jackdokuCopy[lang].play);
  await expect(page.locator('#doku-new')).toHaveAccessibleName(jackdokuCopy[lang].newGame);
  await expect(page.locator('#doku-start svg')).toHaveCount(1);
  await start(page);await page.locator('#doku-pause').click();
  await expect(page.locator('#doku-start')).toHaveText(jackdokuCopy[lang].resume);
  await expect(page.locator('#doku-start')).toHaveAccessibleName(jackdokuCopy[lang].resume);
  await expect(page.locator('.doku-difficulties small')).toHaveCount(0);
  await expect(page.locator('.doku-difficulties label')).toHaveText([jackdokuCopy[lang].easy,jackdokuCopy[lang].medium,jackdokuCopy[lang].hard]);
  for(const viewport of [{width:1440,height:1000},{width:1024,height:600},{width:390,height:844},{width:320,height:568},{width:844,height:390},{width:651,height:800}]){
   await page.setViewportSize(viewport);
   const choices=await page.locator('.doku-difficulties label').all(),cards=await Promise.all(choices.map(label=>label.boundingBox()));
   for(const [i,label] of choices.entries()){
    const box=cards[i]!;expect(box.height).toBeGreaterThanOrEqual(44);expect(box.y).toBeCloseTo(cards[0]!.y,0);if(i)expect(box.x).toBeGreaterThanOrEqual(cards[i-1]!.x+cards[i-1]!.width);
    expect(await label.evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true);
   }
   await expect(page.locator('.doku-menu-columns > section:last-child .doku-menu-footer button')).toHaveCount(2);
   const footer=(await page.locator('.doku-menu-footer').boundingBox())!,preview=(await page.locator('#doku-free-card').boundingBox())!;
   expect(footer.y).toBeGreaterThanOrEqual(preview.y+preview.height);
   expect(await page.locator('.doku-menu-footer').evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true);
   const resume=(await page.locator('#doku-start').boundingBox())!,fresh=(await page.locator('#doku-new').boundingBox())!;
   expect(Math.abs(resume.y-fresh.y)).toBeLessThan(1);expect(Math.abs(resume.height-fresh.height)).toBeLessThan(1);expect(fresh.x).toBeGreaterThan(resume.x+resume.width);
   for(const box of [resume,fresh]){expect(box.width).toBeGreaterThanOrEqual(44);expect(box.height).toBeGreaterThanOrEqual(44);expect(box.x+box.width).toBeLessThanOrEqual(viewport.width);}
   expect(await page.locator('.doku-puzzle-actions').evaluate(el=>[el,...el.querySelectorAll('button')].every(item=>item.scrollWidth<=item.clientWidth+1))).toBe(true);
   for(const id of ['doku-start','doku-new']){
    const button=page.locator('#'+id);await expect(button.locator('svg')).toHaveCount(1);
    const layout=await button.evaluate(el=>{
     const b=el.getBoundingClientRect(),icon=el.querySelector('svg')!.getBoundingClientRect(),label=el.lastElementChild!.getBoundingClientRect(),css=getComputedStyle(el);
     return {height:b.height,iconWidth:icon.width,iconCentre:icon.x+icon.width/2,labelCentre:label.x+label.width/2,buttonCentre:b.x+b.width/2,iconBottom:icon.bottom,labelTop:label.top,fontSize:parseFloat(css.fontSize),direction:css.flexDirection,textAlign:css.textAlign};
    });
    expect(layout.height).toBeGreaterThanOrEqual(116);expect(layout.iconWidth).toBeGreaterThanOrEqual(32);expect(layout.fontSize).toBeGreaterThanOrEqual(16);
    expect(layout.direction).toBe('column');expect(layout.textAlign).toBe('center');expect(Math.abs(layout.iconCentre-layout.buttonCentre)).toBeLessThan(1);expect(Math.abs(layout.labelCentre-layout.buttonCentre)).toBeLessThan(1);expect(layout.labelTop).toBeGreaterThan(layout.iconBottom);
   }

   if(lang==='de'&&viewport.width===390)await page.screenshot({path:info.outputPath('jackdoku-puzzle-actions.png')});
  }
  await page.setViewportSize(info.project.use.viewport!);
 }
});

test('all difficulties, explanatory hints, checks and guarded replacement use the real engine',async({page})=>{
 await page.goto(route);await acknowledge(page);await page.locator('[name=doku-level][value=hard]').check();await page.locator('#doku-start').click();
 await expect(page.locator('#jackdoku-shell')).toHaveAttribute('data-difficulty','hard');
 await page.locator('#doku-hint').click();await expect(page.locator('#doku-hint-panel')).toBeVisible();await expect(page.locator('#doku-hint-place')).toContainText('Zeile');
 const before=await saved(page);await page.locator('#doku-apply-hint').click();const after=await saved(page);
 expect(after.values.filter(Boolean).length).toBe(before.values.filter(Boolean).length+1);expect(after.hints).toBe(1);await expect(page.locator('#jackdoku-shell')).toHaveAttribute('data-assisted','true');
 await page.keyboard.press('Control+z');expect((await saved(page)).values).toEqual(before.values);
 const puzzle=createPuzzle(before.difficulty,before.seed),empty=puzzle.givens.findIndex(v=>!v);await page.locator(`[data-cell="${empty}"]`).click();await page.keyboard.press(String(puzzle.solution[empty]%9+1));await page.locator('#doku-check').click();await expect(page.locator(`[data-cell="${empty}"]`)).toHaveAttribute('aria-invalid','true');
 await page.locator('#doku-pause').click();await page.locator('[name=doku-level][value=medium]').check();await page.locator('#doku-new').click();await expect(page.locator('#doku-replace')).toBeVisible();await page.locator('#doku-replace-cancel').click();expect((await saved(page)).seed).toBe(before.seed);
 await page.locator('#doku-new').click();await page.locator('#doku-replace-confirm').click();await expect(page.locator('#jackdoku-shell')).toHaveAttribute('data-state','playing');await expect(page.locator('#jackdoku-shell')).toHaveAttribute('data-difficulty','medium');expect((await saved(page)).hints).toBe(0);
});

test('dedicated hint screen returns without edits and cannot accept ordinary game shortcuts',async({page})=>{
 await page.goto(route);await start(page);const before=await saved(page),selected=await page.locator('#doku-board .selected').getAttribute('data-cell');
 await page.locator('#doku-hint').click();await expect(page.locator('#jackdoku-shell')).toHaveAttribute('data-state','hint');await expect(page.locator('.doku-play')).toBeHidden();await expect(page.locator('#doku-overlay')).toBeHidden();
 await expect(page.locator('#doku-hint-panel button')).toHaveCount(2);await expect(page.locator('#doku-hint-board [data-hint-cell]')).toHaveCount(81);await expect(page.locator('#doku-hint-title')).toBeFocused();
 const clock=await page.locator('#doku-time').textContent();await page.keyboard.press('1');await page.keyboard.press('Control+z');await expect(page.locator('#doku-time')).not.toHaveText(clock!);
 await page.locator('#doku-hint-back').click();await expect(page.locator('#jackdoku-shell')).toHaveAttribute('data-state','playing');await expect(page.locator('#doku-hint-panel')).toBeHidden();await expect(page.locator('#doku-hint')).toBeFocused();
 const after=await saved(page);expect(after.values).toEqual(before.values);expect(after.notes).toEqual(before.notes);expect(after.history).toEqual(before.history);expect(after.hints).toBe(before.hints+1);await expect(page.locator('#doku-board .selected')).toHaveAttribute('data-cell',selected!);
 await page.locator('#doku-hint').click();await page.keyboard.press('Escape');await expect(page.locator('#jackdoku-shell')).toHaveAttribute('data-state','playing');expect((await saved(page)).values).toEqual(before.values);
 await page.locator('#doku-hint').click();await page.locator('#doku-pause').click();await expect(page.locator('#doku-hint-panel')).toBeHidden();await expect(page.locator('#doku-main-menu')).toBeVisible();
 await page.locator('#doku-apply-hint').evaluate(button=>(button as HTMLButtonElement).click());expect((await saved(page)).values).toEqual(before.values);
 await page.locator('#doku-start').click();await expect(page.locator('#doku-hint-panel')).toBeHidden();
});

test('hint preview uses the active display and applying it creates one undoable normal entry',async({page})=>{
 await page.goto(route);await start(page);
 for(const mode of ['numbers','symbols','colors']){
  await setDisplay(page,mode);
  const before=await saved(page),hint=nextHint(before.values)!;expect(hint).not.toBeNull();
  await page.locator('#doku-notes').click();await page.locator('#doku-hint').click();
  const token=mode==='numbers'?'.doku-digit':mode==='symbols'?'.doku-symbol':'.doku-color';await expect(page.locator('#doku-hint-value '+token)).toHaveCount(1);
  await expect(page.locator(`[data-hint-cell="${hint.cell}"]`)).toHaveClass(/target/);expect((await saved(page)).values).toEqual(before.values);
  await page.locator('#doku-apply-hint').click();await expect(page.locator('#jackdoku-shell')).toHaveAttribute('data-state','playing');
  const after=await saved(page);expect(after.values[hint.cell]).toBe(hint.value);expect(after.notes[hint.cell]).toBe(0);expect(after.values.filter(Boolean).length).toBe(before.values.filter(Boolean).length+1);expect(after.hints).toBe(before.hints+1);
  await page.locator('#doku-undo').click();expect((await saved(page)).values).toEqual(before.values);expect((await saved(page)).hints).toBe(after.hints);
 }
});

test('single hints explain visible exclusions in every language and display mode, leaving the target empty',async({page},info)=>{
 const run=createRun('easy',66);
 await page.addInitScript(({key,raw})=>{if(!localStorage.getItem(key))localStorage.setItem(key,raw);},{key:RUN_KEY,raw:serialize(run)});
 for(const [lang,mode] of [['de','colors'],['en','numbers'],['es','symbols'],['fr','colors']] as const){
  await page.goto('/'+lang+'/jackdoku/');await start(page);await setDisplay(page,mode);
  const state=await saved(page),hint=nextHint(state.values)!,proof=hintEvidence(state.values,hint.steps).at(-1)!,c=jackdokuCopy[lang];
  expect(proof.step.kind).toBe('single');expect(proof.initial).toEqual(proof.remaining);
  const label=(v:number)=>mode==='numbers'?String(v):mode==='symbols'?c.symbolNames[v-1]:c.colorNames[v-1];
  const format=(text:string,values:Record<string,string|number>)=>Object.entries(values).reduce((s,[key,value])=>s.replaceAll('{'+key+'}',String(value)),text);
  await page.locator('#doku-hint').click();
  const target=page.locator('.doku-hint-cell.target');await expect(target).toHaveText('?');await expect(target.locator('.doku-piece,.doku-color')).toHaveCount(0);
  await expect(page.locator('#doku-hint-steps>li>p')).toHaveText(format(c.hintSingleDirect,{row:Math.floor(hint.cell/9)+1,col:hint.cell%9+1,value:label(hint.value)}));
  const facts=proof.units.map(u=>format(c.hintUnitMissing,{unit:`${u.unit<9?c.row:u.unit<18?c.column:c.block} ${u.unit%9+1}`,values:u.missing.map(label).join(', ')||c.none}));
  if(proof.blockAlternatives.length)facts.push(format(c.hintSingleOtherPositions,{value:label(hint.value),cells:proof.blockAlternatives.map(cell=>`${c.row} ${Math.floor(cell/9)+1}, ${c.column} ${cell%9+1}`).join('; ')}));
  facts.push(format(c.hintRemaining,{values:proof.remaining.map(label).join(', ')}));
  await expect(page.locator('.doku-hint-evidence p')).toHaveText(facts);
  await expect(page.locator('[data-hint-column]')).toHaveText(['1','2','3','4','5','6','7','8','9']);
  await expect(page.locator('[data-hint-row]')).toHaveText(['1','2','3','4','5','6','7','8','9']);
  await expect(page.locator('[data-hint-column][data-active=true]')).toHaveText(String(hint.cell%9+1));
  await expect(page.locator('[data-hint-row][data-active=true]')).toHaveText(String(Math.floor(hint.cell/9)+1));
  await expect(page.locator('.doku-hint-cell.related')).toHaveCount(20);
  expect((await saved(page)).values).toEqual(state.values);
  if(lang==='de')await page.screenshot({path:info.outputPath('jackdoku-visible-hint-evidence.png')});
  await page.locator('#doku-hint-back').click();expect((await saved(page)).values).toEqual(state.values);
 }
});

test('multi-step hints explain deductions without modifying the saved grid until confirmed',async({page})=>{
 const run=createRun('hard',66);let hint=nextHint(run.values);
 while(hint&&hint.steps.length===1){enter(run,hint.cell,hint.value);hint=nextHint(run.values);}
 expect(hint).not.toBeNull();expect(hint!.steps.length).toBeGreaterThan(1);
 await page.addInitScript(({key,run})=>localStorage.setItem(key,run),{key:RUN_KEY,run:serialize(run)});
 await page.goto(route);await start(page);await page.locator('#doku-hint').click();
 await expect(page.locator('#doku-hint-steps li')).toHaveCount(hint!.steps.length);await expect(page.locator('#doku-hint-board .removed').first()).toBeVisible();
 expect((await saved(page)).values).toEqual(run.values);await page.locator('#doku-apply-hint').click();
 const after=await saved(page);expect(after.values[hint!.cell]).toBe(hint!.value);expect(after.values.filter(Boolean).length).toBe(run.values.filter(Boolean).length+1);
});

test('full-stage hint layout keeps both actions reachable in every language and viewport',async({page},info)=>{
 test.setTimeout(120000);
 for(const lang of ['de','en','es','fr'] as const){
  await page.goto('/'+lang+'/jackdoku/');await start(page);await page.locator('#doku-hint').click();
  await expect(page.locator('#doku-hint-title')).toHaveText(jackdokuCopy[lang].hint);await expect(page.locator('#doku-apply-hint')).toHaveText(jackdokuCopy[lang].applyHint);await expect(page.locator('#doku-hint-back')).toHaveAttribute('aria-label',jackdokuCopy[lang].cancel);await expect(page.locator('#doku-hint-back')).toHaveText(jackdokuCopy[lang].cancel);
  await expect(page.locator('.doku-hint-heading button')).toHaveCount(0);
  expect(await page.locator('.doku-hint-actions button').evaluateAll(buttons=>buttons.map(button=>button.id))).toEqual(['doku-apply-hint','doku-hint-back']);
  for(const viewport of [{width:1440,height:1000},{width:1024,height:600},{width:390,height:844},{width:320,height:568},{width:844,height:390}]){
   await page.setViewportSize(viewport);await page.locator('.doku-stage').evaluate(el=>el.scrollTop=0);
   const stage=(await page.locator('.doku-stage').boundingBox())!,panel=(await page.locator('#doku-hint-panel').boundingBox())!,back=(await page.locator('#doku-hint-back').boundingBox())!;
   expect(panel.width).toBeCloseTo(stage.width,0);expect(panel.height).toBeGreaterThanOrEqual(stage.height-1);expect(back.width).toBeGreaterThanOrEqual(44);expect(back.height).toBeGreaterThanOrEqual(44);expect(back.y).toBeGreaterThanOrEqual(stage.y-1);
   expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&document.documentElement.scrollHeight<=innerHeight+1)).toBe(true);
   if(lang==='de'&&[1440,390].includes(viewport.width))await page.screenshot({path:info.outputPath(`jackdoku-full-hint-${viewport.width}.png`)});
   await page.locator('#doku-apply-hint').scrollIntoViewIfNeeded();const apply=(await page.locator('#doku-apply-hint').boundingBox())!;expect(apply.height).toBeGreaterThanOrEqual(48);expect(apply.y+apply.height).toBeLessThanOrEqual(stage.y+stage.height+1);
   const cancel=(await page.locator('#doku-hint-back').boundingBox())!;expect(cancel.x).toBeCloseTo(apply.x,0);expect(cancel.width).toBeCloseTo(apply.width,0);expect(cancel.y).toBeGreaterThanOrEqual(apply.y+apply.height+8);
   await page.locator('#doku-hint-back').scrollIntoViewIfNeeded();const visibleCancel=(await page.locator('#doku-hint-back').boundingBox())!;expect(visibleCancel.height).toBeGreaterThanOrEqual(48);expect(visibleCancel.y).toBeGreaterThanOrEqual(stage.y);expect(visibleCancel.y+visibleCancel.height).toBeLessThanOrEqual(stage.y+stage.height+1);
  }
  await page.locator('#doku-hint-back').click();await expect(page.locator('#jackdoku-shell')).toHaveAttribute('data-state','playing');await page.setViewportSize(info.project.use.viewport!);
 }
});

async function prepareCheck(page:Page){
 await page.goto(route);await acknowledge(page);await page.locator('[name=doku-level][value=hard]').check();await page.locator('#doku-start').click();
 const state=await saved(page),puzzle=createPuzzle(state.difficulty,state.seed);
 // A wrong but conflict-free entry can only be exposed by checking, not by
 // the ordinary duplicate highlighting that is already active while typing.
 const choices=puzzle.givens.flatMap((v,i)=>v?[]:Array.from({length:9},(_,n)=>n+1).filter(d=>d!==puzzle.solution[i]&&!PEERS[i].some(peer=>puzzle.givens[peer]===d)).map(value=>({cell:i,value})));
 expect(choices.length).toBeGreaterThan(0);const wrong=choices.at(-1)!;
 await page.locator(`[data-cell="${wrong.cell}"]`).click();await page.keyboard.press(String(wrong.value));
 await expect(page.locator(`[data-cell="${wrong.cell}"]`)).toHaveAttribute('aria-invalid','false');
 return {wrong,puzzle};
}

for(const mode of ['numbers','symbols','colors'] as const)test(`checked mistakes can be cleared together in ${mode}, and restored with one undo`,async({page},info)=>{
 const run=createRun('hard',19),empty=run.givens.flatMap((v,i)=>v?[]:[i]),[a,b,correct,note]=empty;
 for(const cell of [a,b])enter(run,cell,run.solution[cell]%9+1);
 enter(run,correct,run.solution[correct]);enter(run,note,3,true);
 await page.addInitScript(({key,raw,mode})=>{
  if(!localStorage.getItem(key))localStorage.setItem(key,raw);
  localStorage.setItem('jacktools.jackdoku.settings.v1',JSON.stringify({mode,sound:false,music:false}));
 },{key:RUN_KEY,raw:serialize(run),mode});
 await page.goto(route);await start(page);const clear=page.locator('#doku-clear-wrong');
 await expect(clear).toBeHidden();await page.locator('#doku-check').click();await expect(clear).toBeVisible();
 await expect(clear).toHaveAccessibleName('Alle falschen löschen');
 await page.mouse.move(2,2);await page.locator('#doku-check').focus();await page.keyboard.press('Tab');
 await expect(clear).toBeFocused();await expect(clear).toBeVisible();
 const before=await saved(page);
 if(info.project.name==='mobile')await clear.tap();else await page.keyboard.press('Enter');
 await expect(clear).toBeHidden();const after=await saved(page);
 expect(after.values[a]).toBe(0);expect(after.values[b]).toBe(0);expect(after.values[correct]).toBe(run.solution[correct]);
 expect(after.notes).toEqual(before.notes);expect(after.history.length).toBe(before.history.length+1);
 expect(after.checks).toBe(1);expect(after.hints).toBe(0);await expect(page.locator('#doku-board .error')).toHaveCount(0);
 await page.locator('#doku-undo').click();expect((await saved(page)).values).toEqual(before.values);expect((await saved(page)).notes).toEqual(before.notes);
 await expect(clear).toBeHidden();await page.locator('#doku-check').click();await expect(clear).toBeVisible();
 await clear.click();await page.locator('#doku-check').click();await expect(page.locator('#doku-toast-message')).toHaveText(jackdokuCopy.de.checkGood);await expect(clear).toBeHidden();
});

test('clear-mistakes action and check marks disappear together after another action, including touch and no-op edits',async({page},info)=>{
 const {wrong,puzzle}=await prepareCheck(page),clear=page.locator('#doku-clear-wrong'),cell=page.locator(`[data-cell="${wrong.cell}"]`);
 for(const action of ['select','arrow','notes','input','keypad','fixed-input','settings','pause','fullscreen','hint','undo','erase']){
  await cell.click();
  if(action==='fixed-input')await page.locator(`[data-cell="${puzzle.givens.findIndex(Boolean)}"]`).click();
  await page.locator('#doku-check').click();await expect(clear).toBeVisible();await expect(cell).toHaveAttribute('aria-invalid','true');
  if(action==='select'){if(info.project.name==='mobile')await cell.tap();else await cell.click();}
  else if(action==='arrow')await page.keyboard.press('ArrowLeft');
  else if(action==='input'||action==='fixed-input')await page.keyboard.press(String(wrong.value));
  else if(action==='keypad'){
   const key=page.locator(`#doku-keypad [data-value="${wrong.value}"]`);if(info.project.name==='mobile')await key.tap();else await key.click();
  }
  else if(action==='settings'){await openSettings(page);await closeSettings(page);}
  else if(action==='pause'){await page.locator('#doku-pause').click();await page.locator('#doku-start').click();}
  else if(action==='fullscreen'){
   await page.locator('[data-doku-fullscreen]').click();await expect(cell).toHaveAttribute('aria-invalid','false');
   if(await page.evaluate(()=>!!document.fullscreenElement))await page.locator('[data-doku-fullscreen]').click();
  }
  else await page.locator('#doku-'+action).click();
  await expect(clear).toBeHidden();
  // A requested hint can independently discover and mark the same errors.
  if(action!=='hint'){await expect(cell).toHaveAttribute('aria-invalid','false');await expect(page.locator('#doku-board .error')).toHaveCount(0);}
  if(action==='notes')await page.locator('#doku-notes').click();
  if(action==='undo'||action==='erase'){
   await cell.click();await page.keyboard.press(String(wrong.value));
  }
 }
 await page.locator('#doku-check').click();await expect(clear).toBeVisible();await page.reload();await start(page);await expect(clear).toBeHidden();await expect(cell).toHaveAttribute('aria-invalid','false');
});

test('dismissing check feedback clears only check marks and retains independent duplicate warnings',async({page})=>{
 const {wrong,puzzle}=await prepareCheck(page),before=(await saved(page)).values as number[];
 const candidates=before.flatMap((v,i)=>v?[]:PEERS[i].filter(j=>puzzle.givens[j]).map(j=>({cell:i,value:puzzle.givens[j]})));
 const duplicate=candidates.find(({cell,value})=>{const trial=[...before];trial[cell]=value;return value!==puzzle.solution[cell]&&!conflicts(trial).includes(wrong.cell);});
 expect(duplicate).toBeDefined();await page.locator(`[data-cell="${duplicate!.cell}"]`).click();await page.keyboard.press(String(duplicate!.value));
 const values=(await saved(page)).values as number[],expected=conflicts(values);expect(expected.length).toBeGreaterThan(0);
 await page.locator('#doku-check').click();await expect(page.locator('#doku-clear-wrong')).toBeVisible();await expect(page.locator(`[data-cell="${wrong.cell}"]`)).toHaveAttribute('aria-invalid','true');
 await page.locator(`[data-cell="${wrong.cell}"]`).click();await expect(page.locator('#doku-clear-wrong')).toBeHidden();await expect(page.locator(`[data-cell="${wrong.cell}"]`)).toHaveAttribute('aria-invalid','false');
 expect(await page.locator('#doku-board .error').evaluateAll(cells=>cells.map(cell=>Number((cell as HTMLElement).dataset.cell)))).toEqual(expected);
});

test('clear-mistakes button is translated for all languages',async({page})=>{
 const run=createRun('hard',19),cell=run.givens.findIndex(v=>!v);enter(run,cell,run.solution[cell]%9+1);
 await page.addInitScript(({key,raw})=>{if(!localStorage.getItem(key))localStorage.setItem(key,raw);localStorage.setItem('jacktools.jackdoku.settings.v1',JSON.stringify({sound:false,music:false}));},{key:RUN_KEY,raw:serialize(run)});
 for(const lang of ['de','en','es','fr'] as const){
  await page.goto('/'+lang+'/jackdoku/');await start(page);await page.locator('#doku-check').click();
  await expect(page.locator('#doku-clear-wrong')).toHaveAccessibleName(jackdokuCopy[lang].clearWrong);await expect(page.locator('#doku-clear-wrong')).toBeVisible();
 }
});

test('entry checking lights occupied cells in order and leaves a red glow without an exclamation mark',async({page},info)=>{
 await page.emulateMedia({reducedMotion:'no-preference'});const {wrong}=await prepareCheck(page);
 const values=(await saved(page)).values as number[],order=values.flatMap((v,i)=>v?[i]:[]);
 await page.locator('#doku-board').evaluate(board=>{
  const seen=new Set<number>(),order:number[]=[];
  new MutationObserver(records=>{for(const record of records){const cell=record.target as HTMLElement;if(cell.classList.contains('check-scan')){const i=Number(cell.dataset.cell);if(!seen.has(i)){seen.add(i);order.push(i);board.setAttribute('data-scan-order',JSON.stringify(order));}}}}).observe(board,{subtree:true,attributes:true,attributeFilter:['class']});
 });
 await page.locator('#doku-check').click();await expect(page.locator('#doku-board')).toHaveAttribute('aria-busy','true');await expect(page.locator('#doku-check')).toBeDisabled();await expect(page.locator('#doku-clear-wrong')).toBeHidden();
 await expect.poll(()=>page.locator('.check-scan').count()).toBeGreaterThan(0);
 await page.locator('#doku-check').evaluate(button=>(button as HTMLButtonElement).click());
 await page.screenshot({path:info.outputPath('jackdoku-check-sweep.png')});
 await expect(page.locator('#doku-board')).toHaveAttribute('aria-busy','false');await expect(page.locator('#doku-check')).toBeEnabled();await expect(page.locator('.check-scan')).toHaveCount(0);
 expect(JSON.parse((await page.locator('#doku-board').getAttribute('data-scan-order'))!)).toEqual(order);
 const cell=page.locator(`[data-cell="${wrong.cell}"]`);await expect(cell).toHaveAttribute('aria-invalid','true');
 expect(await cell.evaluate(el=>getComputedStyle(el,'::after').content)).toBe('""');
 expect((await saved(page)).checks).toBe(1);await expect(page.locator('#doku-toast')).toHaveAttribute('data-kind','warning');await expect(page.locator('#doku-status')).toBeEmpty();
 await page.screenshot({path:info.outputPath('jackdoku-check-errors.png')});
});

test('reduced-motion checking keeps errors visible in every display and clears them after correction',async({page},info)=>{
 const {wrong,puzzle}=await prepareCheck(page);
 for(const mode of ['numbers','symbols','colors']){
  await setDisplay(page,mode);
  await page.locator('#doku-check').click();await expect(page.locator('#doku-board')).toHaveAttribute('aria-busy','false');await expect(page.locator('.check-scan')).toHaveCount(0);
  const cell=page.locator(`[data-cell="${wrong.cell}"]`);await expect(cell).toHaveAttribute('aria-invalid','true');
  const glow=await cell.evaluate(el=>{const style=getComputedStyle(el,'::after');return {content:style.content,shadow:style.boxShadow,events:style.pointerEvents};});
  expect(glow.content).toBe('""');expect(glow.shadow).toContain('rgb(229, 50, 76)');expect(glow.events).toBe('none');
  if(mode==='colors')await page.screenshot({path:info.outputPath('jackdoku-colour-check-errors.png')});
 }
 await page.locator(`[data-cell="${wrong.cell}"]`).click();await page.keyboard.press(String(puzzle.solution[wrong.cell]));
 await expect(page.locator('#doku-board .error')).toHaveCount(0);await page.locator('#doku-check').click();await expect(page.locator('#doku-toast-message')).toHaveText(jackdokuCopy.de.checkGood);await expect(page.locator('#doku-status')).toBeEmpty();
 expect((await saved(page)).checks).toBe(4);
});

test('incorrect entries and blocked hints use a warning toast instead of inline text, then return to a success toast after correction',async({page},info)=>{
 const {wrong,puzzle}=await prepareCheck(page),toast=page.locator('#doku-toast'),cell=page.locator(`[data-cell="${wrong.cell}"]`);
 for(const mode of ['numbers','symbols','colors']){
  await setDisplay(page,mode);
  await page.locator('#doku-check').click();await expect(toast).toHaveAttribute('data-kind','warning');await expect(toast).toBeVisible();
  await expect(page.locator('#doku-toast-message')).toHaveText(jackdokuCopy.de.checkBad);await expect(page.locator('#doku-status')).toBeEmpty();
  await expect(page.locator('.doku-toast-warning')).toBeVisible();await expect(page.locator('.doku-toast-success')).toBeHidden();await expect(cell).toHaveAttribute('aria-invalid','true');
 }
 await page.screenshot({path:info.outputPath('jackdoku-check-warning-toast.png'),animations:'disabled'});
 await expect(toast).toBeHidden({timeout:3500});await expect(cell).toHaveAttribute('aria-invalid','true');
 await page.locator('#doku-hint').click();await expect(toast).toBeVisible();await expect(toast).toHaveAttribute('data-kind','warning');await expect(page.locator('#doku-status')).toBeEmpty();await expect(page.locator('#doku-hint-panel')).toBeHidden();
 await cell.click();await page.keyboard.press(String(puzzle.solution[wrong.cell]));await page.locator('#doku-check').click();
 await expect(toast).toHaveAttribute('data-kind','success');await expect(page.locator('#doku-toast-message')).toHaveText(jackdokuCopy.de.checkGood);
 await expect(page.locator('.doku-toast-success')).toBeVisible();await expect(page.locator('.doku-toast-warning')).toBeHidden();await expect(page.locator('#doku-board .error')).toHaveCount(0);await expect(page.locator('#doku-status')).toBeEmpty();
});

test('successful entry checks show a themed non-blocking toast for three seconds in every display',async({page},info)=>{
 await page.emulateMedia({reducedMotion:'no-preference'});await page.goto(route);await start(page);
 const toast=page.locator('#doku-toast');
 await expect(toast).toBeHidden();
 await toast.evaluate(el=>{
  let shown=0;new MutationObserver(()=>{
   if((el as HTMLElement).dataset.visible==='true')shown=performance.now();
   else if(shown&&!el.hasAttribute('data-test-duration'))el.setAttribute('data-test-duration',String(performance.now()-shown));
  }).observe(el,{attributes:true,attributeFilter:['data-visible']});
 });
 await page.locator('#doku-check').click();
 await expect(toast).toHaveAttribute('data-visible','true');await expect(toast).toBeVisible();
 await expect(toast).toHaveAttribute('role','status');await expect(toast).toHaveAttribute('aria-live','polite');
 await expect(page.locator('#doku-toast-message')).toHaveText(jackdokuCopy.de.checkGood);await expect(page.locator('#doku-status')).toBeEmpty();
 expect(await toast.evaluate(el=>getComputedStyle(el).pointerEvents)).toBe('none');
 const box=(await toast.boundingBox())!,viewport=page.viewportSize()!;
 expect(box.x).toBeGreaterThanOrEqual(0);expect(box.x+box.width).toBeLessThanOrEqual(viewport.width);expect(box.y+box.height).toBeLessThanOrEqual(viewport.height);
 const before=(await saved(page)).values;const free=before.findIndex((v:number)=>!v);
 await page.locator(`[data-cell="${free}"]`).click();await expect(toast).toHaveAttribute('data-visible','true');
 // The timer starts after the light sweep finishes, not when checking is clicked.
 // Keep screenshot encoding out of this three-second timing assertion.
 await page.waitForTimeout(500);await expect(toast).toHaveAttribute('data-visible','true');
 await expect(toast).toHaveAttribute('data-visible','false',{timeout:3500});await expect(toast).toBeHidden();await expect(page.locator('#doku-toast-message')).toBeEmpty();
 expect(Number(await toast.getAttribute('data-test-duration'))).toBeGreaterThanOrEqual(2950);
 expect((await saved(page)).values).toEqual(before);
 await page.emulateMedia({reducedMotion:'reduce'});
 for(const mode of ['symbols','colors']){
  await setDisplay(page,mode);await page.locator('#doku-check').click();await expect(toast).toHaveAttribute('data-visible','true');
  if(mode==='colors')await page.screenshot({path:info.outputPath('jackdoku-check-toast.png'),animations:'disabled'});
  await page.locator('#doku-pause').click();await expect(toast).toBeHidden();await expect(page.locator('#doku-toast-message')).toBeEmpty();await page.locator('#doku-start').click();await expect(toast).toBeHidden();
 }
});

test('success toast resets its timer and never survives an edit, a hint or a new puzzle',async({page})=>{
 await page.goto(route);await start(page);const toast=page.locator('#doku-toast');
 await page.locator('#doku-check').click();await expect(toast).toHaveAttribute('data-visible','true');
 await page.waitForTimeout(2000);await page.locator('#doku-check').click();await page.waitForTimeout(1300);await expect(toast).toHaveAttribute('data-visible','true');
 await page.locator('#doku-hint').click();await expect(toast).toBeHidden();await page.locator('#doku-hint-back').click();await expect(toast).toBeHidden();
 await page.locator('#doku-check').click();await expect(toast).toHaveAttribute('data-visible','true');
 const state=await saved(page),puzzle=createPuzzle(state.difficulty,state.seed),free=puzzle.givens.findIndex(v=>!v);
 await page.locator(`[data-cell="${free}"]`).click();await page.keyboard.press(String(puzzle.solution[free]));await expect(toast).toBeHidden();
 await page.locator('#doku-check').click();await expect(toast).toHaveAttribute('data-visible','true');await page.locator('#doku-pause').click();await page.locator('#doku-new').click();await page.locator('#doku-replace-confirm').click();await expect(toast).toBeHidden();
});

test('successful entry toast uses the existing translated message in all four languages',async({page})=>{
 for(const lang of ['de','en','es','fr'] as const){
  await page.goto('/'+lang+'/jackdoku/');await start(page);await page.locator('#doku-check').click();
  await expect(page.locator('#doku-toast')).toBeVisible();await expect(page.locator('#doku-toast-message')).toHaveText(jackdokuCopy[lang].checkGood);await expect(page.locator('#doku-status')).toBeEmpty();
 }
});

test('editing or pausing cancels the checking sweep without stale results or extra assistance counts',async({page})=>{
 await page.emulateMedia({reducedMotion:'no-preference'});const {wrong,puzzle}=await prepareCheck(page);
 await page.locator('#doku-check').click();await expect(page.locator('#doku-board')).toHaveAttribute('aria-busy','true');
 await page.locator(`[data-cell="${wrong.cell}"]`).click();await expect(page.locator('#doku-board')).toHaveAttribute('aria-busy','false');await page.keyboard.press(String(puzzle.solution[wrong.cell]));
 await expect(page.locator('#doku-board')).toHaveAttribute('aria-busy','false');await expect(page.locator('.check-scan')).toHaveCount(0);
 await page.locator('#doku-check').click();await expect(page.locator('#doku-board')).toHaveAttribute('aria-busy','true');
 await page.locator('#doku-pause').click();await expect(page.locator('#doku-board')).toHaveAttribute('aria-busy','false');await expect(page.locator('.check-scan')).toHaveCount(0);
 await page.locator('#doku-start').click();await page.waitForTimeout(3600);
 await expect(page.locator('#doku-board .error')).toHaveCount(0);await expect(page.locator('#doku-status')).not.toHaveText(jackdokuCopy.de.checkBad);await expect(page.locator('#doku-check')).toBeEnabled();
 expect((await saved(page)).checks).toBe(2);await expect(page.locator('#doku-clear-wrong')).toBeHidden();
});

test('completion records one local best and completed saves cannot double-count',async({page})=>{
 await page.goto(route);await start(page);const state=await saved(page),puzzle=createPuzzle(state.difficulty,state.seed);
 for(let i=0;i<81;i++)if(!puzzle.givens[i]){await page.locator(`[data-cell="${i}"]`).click();await page.keyboard.press(String(puzzle.solution[i]));}
 await expect(page.locator('#jackdoku-shell')).toHaveAttribute('data-state','won');await expect(page.locator('#doku-result')).toBeVisible();await expect(page.locator('#doku-result-title')).toHaveText(jackdokuCopy.de.won);await expect(page.locator('#doku-main-menu')).toBeHidden();
 const stats=JSON.parse((await page.evaluate(key=>localStorage.getItem(key),STATS_KEY))!);expect(stats.easy.solved).toBe(1);expect(stats.easy.best).toBeGreaterThan(0);
 await page.reload();await expect(page.locator('#jackdoku-shell')).toHaveAttribute('data-state','won');expect(JSON.parse((await page.evaluate(key=>localStorage.getItem(key),STATS_KEY))!).easy.solved).toBe(1);
});

async function prepareVictory(page:Page,difficulty:Difficulty,mode:DisplayMode,lang:'de'|'en'|'es'|'fr'='de'){
 const run=createRun(difficulty,4371),last=run.givens.findIndex(v=>!v);run.values=[...run.solution];run.values[last]=0;run.elapsed=65000;
 await page.addInitScript(({key,raw,mode})=>{
  // Only install the fixture once: reload must restore the real completed run.
  if(!localStorage.getItem(key))localStorage.setItem(key,raw);
  if(!localStorage.getItem('jacktools.jackdoku.settings.v1'))localStorage.setItem('jacktools.jackdoku.settings.v1',JSON.stringify({mode,sound:false,music:false}));
 },{key:RUN_KEY,raw:serialize(run),mode});
 await page.goto('/'+lang+'/jackdoku/');await start(page);await page.locator(`[data-cell="${last}"]`).click();
 return {run,last,finish:()=>page.keyboard.press(String(run.solution[last]))};
}

for(const {difficulty,mode,lang} of [
 {difficulty:'easy',mode:'numbers',lang:'de'},
 {difficulty:'medium',mode:'symbols',lang:'en'},
 {difficulty:'hard',mode:'colors',lang:'fr'},
 {difficulty:'easy',mode:'colors',lang:'es'},
] as const)test(`victory celebrates ${mode} in ${lang} from the centre out, then replays at ${difficulty}`,async({page},info)=>{
 await page.emulateMedia({reducedMotion:'no-preference'});const {run,finish}=await prepareVictory(page,difficulty,mode,lang);
 await finish();const shell=page.locator('#jackdoku-shell');
 await expect(shell).toHaveAttribute('data-state','celebrating');await expect(shell).toHaveAttribute('data-celebrating','true');await expect(page.locator('#doku-overlay')).toBeHidden();
 expect(await page.locator('.doku-play').evaluate(el=>(el as HTMLElement).inert)).toBe(true);
 const complete=await saved(page);expect(complete.counted).toBe(true);expect(complete.values).toEqual(run.solution);
 await page.keyboard.press('Delete');await page.keyboard.press('1');await page.locator('#doku-undo').evaluate(el=>(el as HTMLButtonElement).click());
 expect((await saved(page)).values).toEqual(run.solution);
 const lights=await page.locator('#doku-board .doku-cell').evaluateAll(cells=>cells.map(cell=>{const s=getComputedStyle(cell,':after');return {name:s.animationName,delay:parseFloat(s.animationDelay)};}));
 for(const [order,cell] of CELEBRATION_ORDER.entries()){expect(lights[cell].name).toBe('doku-win-light');expect(lights[cell].delay).toBeCloseTo(order*.016,3);}
 await expect(shell).toHaveAttribute('data-state','won');await expect(shell).toHaveAttribute('data-celebrating','false');
 const result=page.locator('#doku-result');await expect(result).toBeVisible();await expect(page.locator('#doku-main-menu')).toBeHidden();await expect(page.locator('#doku-toast')).toBeHidden();
 const again=page.locator('#doku-again'),menu=page.locator('#doku-result-menu'),c=jackdokuCopy[lang];
 await expect(again).toHaveAttribute('aria-label',c.playAgain);await expect(menu).toHaveAttribute('aria-label',c.resultMenu);await expect(again).toBeFocused();
 for(const button of [again,menu]){await expect(button.locator('svg')).toHaveCount(1);const box=(await button.boundingBox())!;expect(box.width).toBeGreaterThanOrEqual(100);expect(box.height).toBeGreaterThanOrEqual(100);expect(box.x).toBeGreaterThanOrEqual(0);expect(box.x+box.width).toBeLessThanOrEqual(page.viewportSize()!.width);}
 expect((await saved(page)).elapsed).toBe(complete.elapsed);
 const stats=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)!),STATS_KEY);expect(stats[difficulty].solved).toBe(1);expect(stats[difficulty].best).toBe(complete.elapsed);
 if(lang==='de')await page.screenshot({path:info.outputPath('jackdoku-victory-result.png'),animations:'disabled'});
 await menu.click();await expect(result).toBeHidden();await expect(page.locator('#doku-main-menu')).toBeVisible();await expect(page.locator('#doku-menu-title')).toBeFocused();
 await page.reload();await expect(result).toBeVisible();await expect(shell).toHaveAttribute('data-celebrating','false');
 expect((await page.evaluate(key=>JSON.parse(localStorage.getItem(key)!),STATS_KEY))[difficulty].solved).toBe(1);
 // The replay choice must not depend on a stale selection in the hidden menu.
 await page.locator(`[name=doku-level][value=${difficulty==='hard'?'easy':'hard'}]`).evaluate(el=>(el as HTMLInputElement).checked=true);
 if(info.project.name==='mobile')await again.tap();else {await again.focus();await page.keyboard.press('Space');}
 await expect(shell).toHaveAttribute('data-state','playing');await expect(page.locator('#doku-overlay')).toBeHidden();await expect(shell).toHaveAttribute('data-mode',mode);
 const fresh=await saved(page);expect(fresh.difficulty).toBe(difficulty);expect(fresh.seed).not.toBe(run.seed);expect(fresh.counted).toBe(false);expect(fresh.hints).toBe(0);expect(fresh.checks).toBe(0);expect(fresh.notes.every((v:number)=>v===0)).toBe(true);expect(fresh.values).not.toEqual(run.solution);
 await page.locator('#doku-pause').click();await expect(page.locator(`[name=doku-level][value=${difficulty}]`)).toBeChecked();
});

test('interrupting the victory animation cancels its delayed overlay without losing or recounting the result',async({page})=>{
 await page.emulateMedia({reducedMotion:'no-preference'});const {finish}=await prepareVictory(page,'medium','colors');await finish();
 const shell=page.locator('#jackdoku-shell');await expect(shell).toHaveAttribute('data-state','celebrating');
 await page.keyboard.press('KeyP');await expect(shell).toHaveAttribute('data-celebrating','false');await expect(page.locator('#doku-main-menu')).toBeVisible();await expect(page.locator('#doku-result')).toBeHidden();
 const complete=await saved(page);await page.locator('#doku-new').click();await expect(shell).toHaveAttribute('data-state','playing');const fresh=await saved(page);expect(fresh.seed).not.toBe(complete.seed);
 await page.waitForTimeout(CELEBRATION_DURATION_MS+150);await expect(shell).toHaveAttribute('data-state','playing');await expect(page.locator('#doku-overlay')).toBeHidden();
 expect((await page.evaluate(key=>JSON.parse(localStorage.getItem(key)!),STATS_KEY)).medium.solved).toBe(1);
});

test('reduced-motion victories skip the light animation, preserve assistance and show the two choices immediately',async({page})=>{
 const {run,last}=await prepareVictory(page,'hard','symbols');
 // The final value may also be supplied by a logical hint.
 await page.locator('#doku-hint').click();await page.locator('#doku-apply-hint').click();
 await expect(page.locator('#jackdoku-shell')).toHaveAttribute('data-state','won');await expect(page.locator('#doku-result')).toBeVisible();await expect(page.locator('#jackdoku-shell')).toHaveAttribute('data-celebrating','false');
 await expect(page.locator(`[data-cell="${last}"]`)).toHaveAttribute('data-value',String(run.solution[last]));
 const state=await saved(page),stats=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)!),STATS_KEY);expect(state.hints).toBe(1);expect(stats.hard.helped).toBe(1);expect(stats.hard.solved).toBe(1);expect(stats.hard.best).toBe(0);
 await page.keyboard.press('Escape');await expect(page.locator('#doku-main-menu')).toBeVisible();await expect(page.locator('#doku-result')).toBeHidden();
});

test('accepted confirmations are freely closable, fullscreen and the common X remain usable',async({page})=>{
 await page.goto(route);await acknowledge(page);await expect(page.locator('#doku-entry')).toBeHidden();
 await page.locator('#doku-privacy').click();await expect(page.locator('#doku-entry')).toBeVisible();await page.keyboard.press('Escape');await expect(page.locator('#doku-entry')).toBeHidden();
 expect(await page.evaluate(key=>localStorage.getItem(key),ACK_KEY)).not.toBeNull();
 if(await page.evaluate(()=>document.fullscreenEnabled)){await page.locator('[data-doku-fullscreen]').click();await expect.poll(()=>page.evaluate(()=>document.fullscreenElement?.id)).toBe('jackdoku-shell');await expect(page.locator('#jackdoku-shell [data-game-exit] > [data-game-exit-link]')).toBeVisible();}
 await page.locator('#doku-start').click();await page.locator('#jackdoku-shell [data-game-exit] > [data-game-exit-link]').click();await expect(page).toHaveURL('/de/');
});

test('only the header controls fullscreen while sound and music live in settings',async({page})=>{
 await page.goto(route);await acknowledge(page);
 await expect(page.locator('#doku-fullscreen')).toHaveCount(0);await expect(page.locator('.doku-menu-toggles input[role=switch]')).toHaveCount(2);
 const hud=page.locator('[data-doku-fullscreen]');await expect(hud).toHaveCount(1);await expect(hud).toBeVisible();await expect(hud).toHaveAttribute('aria-pressed','false');
 if(await page.evaluate(()=>document.fullscreenEnabled)){
  await hud.click();await expect.poll(()=>page.evaluate(()=>document.fullscreenElement?.id)).toBe('jackdoku-shell');await expect(hud).toHaveAttribute('aria-pressed','true');
  await hud.click();await expect.poll(()=>page.evaluate(()=>document.fullscreenElement)).toBeNull();await expect(hud).toHaveAttribute('aria-pressed','false');
  await hud.click();await expect.poll(()=>page.evaluate(()=>document.fullscreenElement?.id)).toBe('jackdoku-shell');await page.evaluate(()=>document.exitFullscreen());await expect(hud).toHaveAttribute('aria-pressed','false');
 }
 await page.locator('#doku-start').click();await expect(page.locator('#jackdoku-shell')).toHaveAttribute('data-state','playing');
});

test('audio switches sit directly beside their labels and wrap as complete pairs on small screens',async({page})=>{
 for(const lang of ['de','en','es','fr'] as const){
  await page.goto('/'+lang+'/jackdoku/');await acknowledge(page);await openSettings(page);
  for(const viewport of [{width:1440,height:1000},{width:390,height:844},{width:320,height:568}]){
   await page.setViewportSize(viewport);
   for(const id of ['sound','music']){
    const input=page.locator('#doku-settings-'+id),label=input.locator('..'),text=label.locator('span');
    const a=(await input.boundingBox())!,b=(await text.boundingBox())!,box=(await label.boundingBox())!;
    expect(a.x-b.x-b.width).toBeGreaterThanOrEqual(10);expect(a.y+a.height/2).toBeCloseTo(b.y+b.height/2,0);
    expect(box.height).toBeGreaterThanOrEqual(44);expect(box.x+box.width).toBeLessThanOrEqual(viewport.width);
   }
   expect(await page.locator('.doku-menu-toggles').evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true);
  }
  await page.locator('#doku-settings-music').locator('..').click();await expect(page.locator('#doku-settings-music')).not.toBeChecked();await expect(page.locator('#doku-settings-sound')).toBeChecked();
  await page.locator('#doku-settings-music').locator('..').click();await expect(page.locator('#doku-settings-music')).toBeChecked();
 }
});

test('music and effects have separate persistent settings switches and no audio starts before playing',async({page},info)=>{
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 let downloads=0;page.on('request',r=>{if(/\/audio\/(?:jackdoku-calm\.mp3|jackdoku\/[^/]+\.mp3)$/.test(r.url()))downloads++;});
 await page.addInitScript(()=>{
  const trace={contexts:0,oscillators:0,started:0,stopped:0,durations:[] as number[],loops:[] as boolean[]};
  (window as any).__dokuAudioTrace=trace;
  const Native=window.AudioContext;
  window.AudioContext=class extends Native {
   constructor(options?:AudioContextOptions){super(options);trace.contexts++;}
   createOscillator(){trace.oscillators++;return super.createOscillator();}
   createBufferSource(){
    const source=super.createBufferSource(),start=source.start.bind(source),stop=source.stop.bind(source);
    source.start=(when=0,offset=0)=>{trace.started++;trace.durations.push(source.buffer?.duration??0);trace.loops.push(source.loop);start(when,offset);};
    source.stop=(when=0)=>{trace.stopped++;stop(when);};return source;
   }
  };
 });
 const trace=()=>page.evaluate(()=>(window as any).__dokuAudioTrace);
 await page.goto(route);await acknowledge(page);
 await expect(page.locator('#doku-settings-sound')).toBeChecked();await expect(page.locator('#doku-settings-music')).toBeChecked();
 expect((await trace()).contexts).toBe(0);expect(downloads).toBe(0);
 await setAudio(page,'sound',false);await setAudio(page,'music',false);await page.locator('#doku-start').click();
 expect((await trace()).contexts).toBe(0);expect(downloads).toBe(0);
 await expect(page.locator('.doku-play input[role=switch]')).toHaveCount(0);
 await page.locator('#doku-pause').click();await setAudio(page,'music',true);expect(downloads).toBe(0);
 await page.locator('#doku-start').click();await expect.poll(async()=>(await trace()).started).toBe(1);
 expect(downloads).toBe(1);expect((await trace()).oscillators).toBe(0);expect((await trace()).loops).toEqual([true]);expect([57,87]).toContain(Math.round((await trace()).durations[0]));
 await page.locator('#doku-pause').click();await expect.poll(async()=>(await trace()).stopped).toBeGreaterThanOrEqual(1);
 await setAudio(page,'music',false);await setAudio(page,'sound',true);await expect.poll(async()=>(await trace()).oscillators).toBeGreaterThan(0);
 await page.locator('#doku-start').click();await setDisplay(page,'colors');await page.locator('#doku-pause').click();
 expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('jacktools.jackdoku.settings.v1')!))).toEqual({mode:'colors',pieceStyle:'round',boardMaterial:'marble',sound:true,music:false,background:'none',backgroundMotion:true});
 await page.screenshot({path:info.outputPath('jackdoku-audio-menu.png')});
 await page.reload();await expect(page.locator('#doku-settings-sound')).toBeChecked();await expect(page.locator('#doku-settings-music')).not.toBeChecked();expect((await trace()).contexts).toBe(0);
 await page.locator('#doku-start').click();expect(downloads).toBe(1);await expect(page.locator('#jackdoku-shell')).toHaveAttribute('data-mode','colors');
 expect(errors).toEqual([]);
});

test('missing Web Audio does not block the puzzle, pause menu or sound settings',async({page})=>{
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>Object.defineProperty(window,'AudioContext',{configurable:true,value:undefined}));
 await page.goto(route);await start(page);
 const state=await saved(page),puzzle=createPuzzle(state.difficulty,state.seed),empty=puzzle.givens.findIndex(v=>!v);
 await page.locator(`[data-cell="${empty}"]`).click();await page.keyboard.press(String(puzzle.solution[empty]));
 await expect(page.locator(`[data-cell="${empty}"]`)).toHaveAttribute('data-value',String(puzzle.solution[empty]));
 await page.locator('#doku-pause').click();await setAudio(page,'music',false);await setAudio(page,'sound',false);await page.locator('#doku-start').click();
 await expect(page.locator('#jackdoku-shell')).toHaveAttribute('data-state','playing');expect(errors).toEqual([]);
});

test('twelve optional background cards preview local artwork without changing the puzzle',async({page},info)=>{
 const fullRequests:string[]=[];page.on('request',r=>{if(/backgrounds\/(?!.*-thumb)[a-z-]+\.webp$/.test(r.url()))fullRequests.push(r.url());});
 await page.goto(route);await start(page);const state=await saved(page);await expect(page.locator('#doku-backdrop')).toBeHidden();expect(fullRequests).toEqual([]);
 await openBackgrounds(page);await expect(page.locator('input[name=doku-background]')).toHaveCount(13);await expect(page.locator('.doku-background-grid label')).toHaveCount(12);
 await expect(page.locator('#doku-background-motion')).toBeDisabled();
 await chooseBackground(page,'zen-garden');
 const image=page.locator('#doku-backdrop picture.visible img');await expect(image).toBeVisible();await expect.poll(()=>image.evaluate(img=>(img as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
 const source=await image.evaluate(img=>(img as HTMLImageElement).currentSrc);expect(source).toContain(info.project.name==='mobile'?'zen-garden-mobile.webp':'zen-garden.webp');expect(fullRequests).toHaveLength(1);
 await page.screenshot({path:info.outputPath('jackdoku-background-gallery.png')});
 await expect(page.locator('#doku-settings-open')).toBeFocused();await expect(page.locator('#doku-settings-background-current')).toHaveText('Zen-Garten');
 await page.locator('#doku-start').click();expect((await saved(page)).values).toEqual(state.values);await expect(page.locator('#doku-overlay')).toBeHidden();
 expect(await page.locator('.doku-tools').evaluate(el=>getComputedStyle(el).backgroundColor)).not.toBe('rgba(0, 0, 0, 0)');
 await page.screenshot({path:info.outputPath('jackdoku-zen-background-play.png')});
 await page.locator('#doku-pause').click();await openBackgrounds(page);await chooseBackground(page,'none');await expect(page.locator('#doku-backdrop')).toBeHidden();await expect(page.locator('#doku-backdrop picture')).toHaveCount(0);
});

test('old transparency preferences cannot restore the removed opacity slider',async({page})=>{
 await page.addInitScript(()=>localStorage.setItem('jacktools.jackdoku.settings.v1',JSON.stringify({mode:'symbols',sound:false,music:false,background:'zen-garden',backgroundMotion:false,transparency:70})));
 await page.goto(route);await start(page);
 await expect(page.locator('#doku-transparency,.doku-transparency')).toHaveCount(0);await expect(page.locator('#jackdoku-shell')).not.toHaveAttribute('data-translucent');
 await expect(page.locator('#jackdoku-shell')).toHaveAttribute('data-mode','symbols');await expect(page.locator('#jackdoku-shell')).toHaveAttribute('data-background','zen-garden');
 expect(await page.locator('.doku-board').evaluate(el=>getComputedStyle(el).backgroundColor)).toBe('rgb(240, 241, 235)');
 expect(await page.locator('#jackdoku-shell').evaluate(el=>(el as HTMLElement).style.getPropertyValue('--doku-surface-opacity'))).toBe('');
 await page.locator('#doku-pause').click();await setAudio(page,'sound',true);
 const settings=await page.evaluate(()=>JSON.parse(localStorage.getItem('jacktools.jackdoku.settings.v1')!));expect(settings.transparency).toBeUndefined();expect(settings.background).toBe('zen-garden');expect(settings.mode).toBe('symbols');expect(settings.music).toBe(false);
});

test('background animation respects saved preferences, reduced motion and hidden tabs',async({page})=>{
 await page.emulateMedia({reducedMotion:'no-preference'});await page.goto(route);await start(page);await openBackgrounds(page);await chooseBackground(page,'firefly-meadow');await openBackgrounds(page);
 await expect(page.locator('#doku-backdrop')).toHaveAttribute('data-motion','true');await expect(page.locator('#doku-background-motion')).toBeChecked();
 expect(await page.locator('.doku-particles i').first().evaluate(el=>getComputedStyle(el).animationName)).toBe('doku-firefly-drift');
 await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'));});await expect(page.locator('#doku-backdrop')).toHaveAttribute('data-motion','false');
 await page.evaluate(()=>{delete (document as any).hidden;document.dispatchEvent(new Event('visibilitychange'));});await expect(page.locator('#doku-backdrop')).toHaveAttribute('data-motion','true');
 await page.emulateMedia({reducedMotion:'reduce'});await expect(page.locator('#doku-backdrop')).toHaveAttribute('data-motion','false');await expect(page.locator('#doku-background-motion')).toBeDisabled();await expect(page.locator('#doku-background-reduced')).toBeVisible();
 expect(await page.locator('.doku-particles').evaluate(el=>getComputedStyle(el).display)).toBe('none');
 await page.emulateMedia({reducedMotion:'no-preference'});await expect(page.locator('#doku-background-motion')).toBeEnabled();await expect(page.locator('#doku-backdrop')).toHaveAttribute('data-motion','true');
 await page.locator('#doku-background-motion').uncheck();await expect(page.locator('#doku-backdrop')).toHaveAttribute('data-motion','false');
 await page.reload();await expect(page.locator('#jackdoku-shell')).toHaveAttribute('data-background','firefly-meadow');await expect(page.locator('#doku-backdrop')).toHaveAttribute('data-motion','false');
 await openBackgrounds(page);await expect(page.locator('input[name=doku-background][value=firefly-meadow]')).toBeChecked();await expect(page.locator('#doku-background-motion')).not.toBeChecked();
 await page.locator('#doku-settings-background-back').click();await closeSettings(page);await page.locator('#doku-clear').click();await page.locator('#doku-replace-confirm').click();await expect(page.locator('#jackdoku-shell')).toHaveAttribute('data-background','none');await expect(page.locator('#doku-backdrop')).toBeHidden();
});

test('background gallery uses native radio navigation, Escape returns to settings and the header stays reachable',async({page},info)=>{
 await page.goto(route);await acknowledge(page);await openBackgrounds(page);
 await page.locator('input[name=doku-background][value=none]').focus();await page.keyboard.press('ArrowRight');await expect(page.locator('input[name=doku-background][value=zen-garden]')).toBeChecked();
 await expect(page.locator('#doku-background-panel')).toBeHidden();await expect(page.locator('#jackdoku-shell')).toHaveAttribute('data-state','ready');await openBackgrounds(page);await page.keyboard.press('Escape');await expect(page.locator('#doku-background-panel')).toBeHidden();await expect(page.locator('#doku-settings-main')).toBeVisible();await expect(page.locator('#doku-settings-background-open')).toBeFocused();
 for(const viewport of [{width:1440,height:1000},{width:1024,height:600},{width:390,height:844},{width:320,height:568}]){
  await page.setViewportSize(viewport);await openBackgrounds(page);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&document.documentElement.scrollHeight<=innerHeight+1)).toBe(true);
  const panel=(await page.locator('#doku-background-panel').boundingBox())!;expect(panel.x).toBeGreaterThanOrEqual(0);expect(panel.x+panel.width).toBeLessThanOrEqual(viewport.width+1);
  const dialog=(await page.locator('#doku-settings').boundingBox())!;expect(dialog.y).toBeGreaterThanOrEqual(0);expect(dialog.y+dialog.height).toBeLessThanOrEqual(viewport.height+1);
  await page.locator('#doku-settings').evaluate(el=>el.scrollTop=el.scrollHeight);
  const back=(await page.locator('#doku-settings-background-back').boundingBox())!;expect(back.y).toBeGreaterThanOrEqual(dialog.y-1);expect(back.y+back.height).toBeLessThanOrEqual(dialog.y+dialog.height+1);
  await page.locator('#doku-settings-background-back').click();
 }
 await page.setViewportSize(info.project.use.viewport!);
});

test('all twelve backgrounds load and the selected artwork fills native fullscreen',async({page})=>{
 test.setTimeout(120000);await page.goto(route);await acknowledge(page);await openBackgrounds(page);
 for(const bg of DOKU_BACKGROUNDS){
  await chooseBackground(page,bg.id);
  await expect.poll(()=>page.locator('#doku-backdrop picture.visible img').last().evaluate(img=>(img as HTMLImageElement).currentSrc)).toContain(bg.id);
  await expect(page.locator('#doku-backdrop')).toHaveAttribute('data-error','false');
 }
 await expect(page.locator('#doku-background-panel')).toBeHidden();
 if(await page.evaluate(()=>document.fullscreenEnabled)){
  await page.locator('[data-doku-fullscreen]').click();await expect.poll(()=>page.evaluate(()=>document.fullscreenElement?.id)).toBe('jackdoku-shell');
  const backdrop=(await page.locator('#doku-backdrop').boundingBox())!,shell=(await page.locator('#jackdoku-shell').boundingBox())!;expect(backdrop).toEqual(shell);
  await page.locator('[data-doku-fullscreen]').click();await expect.poll(()=>page.evaluate(()=>document.fullscreenElement===null)).toBe(true);
 }
});

test('a missing background never blocks playing and stale image loads cannot replace the newest choice',async({page})=>{
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route(/\/bamboo(?:-mobile)?\.webp$/,r=>r.fulfill({status:503,body:'Unavailable'}));
 let release!:()=>void;const wait=new Promise<void>(r=>release=r);
 await page.route(/\/zen-garden(?:-mobile)?\.webp$/,async r=>{await wait;await r.continue();});
 await page.goto(route);await start(page);await openBackgrounds(page);await chooseBackground(page,'bamboo');await expect(page.locator('#doku-backdrop')).toHaveAttribute('data-error','true');
 await chooseBackground(page,'zen-garden');await chooseBackground(page,'dunes');await expect(page.locator('#doku-backdrop picture.visible img')).toBeVisible();release();
 await expect.poll(()=>page.locator('#doku-backdrop picture').count()).toBe(1);await expect(page.locator('#doku-backdrop')).toHaveAttribute('data-error','false');
 expect(await page.locator('#doku-backdrop img').evaluate(img=>(img as HTMLImageElement).currentSrc)).toContain('dunes');
 await page.locator('#doku-start').click();await expect(page.locator('#jackdoku-shell')).toHaveAttribute('data-state','playing');expect(errors).toEqual([]);
});

test('undo and erase form a primary action row in all languages and screen sizes',async({page},info)=>{
 await page.addInitScript(key=>localStorage.removeItem(key),RUN_KEY);
 for(const lang of ['de','en','es','fr'] as const){
  await page.goto('/'+lang+'/jackdoku/');await start(page);const c=jackdokuCopy[lang],initial=await saved(page),puzzle=createPuzzle(initial.difficulty,initial.seed),i=puzzle.givens.findIndex(v=>!v);
  const cell=page.locator(`[data-cell="${i}"]`),undo=page.locator('#doku-undo'),erase=page.locator('#doku-erase');
  await expect(undo).toBeDisabled();await cell.click();await page.keyboard.press(String(puzzle.solution[i]));await expect(undo).toBeEnabled();
  await expect(undo).toHaveAccessibleName(c.undo);await expect(erase).toHaveAccessibleName(c.erase);
  expect(await page.locator('.doku-actions>button:not([hidden])').evaluateAll(buttons=>buttons.map(b=>b.id))).toEqual(['doku-undo','doku-erase','doku-notes','doku-hint','doku-check']);
  for(const viewport of [{width:1440,height:1000},{width:1280,height:720},{width:768,height:900},{width:390,height:844},{width:320,height:568}]){
   await page.setViewportSize(viewport);
   const a=(await undo.boundingBox())!,b=(await erase.boundingBox())!,notes=(await page.locator('#doku-notes').boundingBox())!;
   expect(a.y).toBeCloseTo(b.y,0);expect(a.width).toBeCloseTo(b.width,0);expect(a.height).toBeCloseTo(b.height,0);expect(b.x).toBeGreaterThan(a.x+a.width);expect(notes.y).toBeGreaterThanOrEqual(a.y+a.height);
   for(const button of [undo,erase]){
    await expect(button).toHaveClass(/doku-primary/);await expect(button.locator('svg')).toBeVisible();
    const box=(await button.boundingBox())!;expect(box.height).toBeGreaterThanOrEqual(54);expect(box.width).toBeGreaterThanOrEqual(100);
    expect(await button.evaluate(el=>el.scrollWidth<=el.clientWidth+1&&getComputedStyle(el).justifyContent==='center')).toBe(true);
   }
   const colors=await page.locator('#doku-undo,#doku-erase,#doku-notes').evaluateAll(buttons=>buttons.map(b=>getComputedStyle(b).backgroundColor));expect(colors[0]).toBe(colors[1]);expect(colors[0]).not.toBe(colors[2]);
   expect(await page.locator('.doku-actions').evaluate(el=>el.scrollWidth<=el.clientWidth+1)).toBe(true);
   if(lang==='de'&&viewport.width===390)await page.locator('.doku-tools').screenshot({path:info.outputPath('jackdoku-primary-edit-actions.png')});
  }
  await page.setViewportSize(info.project.use.viewport!);
  await undo.click();await expect(cell).toHaveAttribute('data-value','0');await expect(undo).toBeDisabled();
  await cell.click();await page.keyboard.press(String(puzzle.solution[i]));await erase.click();await expect(cell).toHaveAttribute('data-value','0');await undo.click();await expect(cell).toHaveAttribute('data-value',String(puzzle.solution[i]));
 }
});

test('normal play centres the keypad beside the board and keeps portrait controls below it',async({page},info)=>{
 await page.goto(route);await start(page);
 await expect(page.locator('.doku-controls')).toHaveCount(0);
 await expect(page.locator('#doku-status')).toBeEmpty();
 for(const background of ['none','zen-garden']){
  if(background!=='none'){
   await openBackgrounds(page);await chooseBackground(page,background);
   await page.locator('#doku-start').click();
  }
  const viewports=info.project.name==='desktop'?[{width:1440,height:1000},{width:1280,height:720}]:[{width:390,height:844}];
  for(const viewport of viewports){
   await page.setViewportSize(viewport);
   const board=(await page.locator('#doku-board').boundingBox())!,tools=(await page.locator('.doku-tools').boundingBox())!;
   if(info.project.name==='desktop'){
    expect(tools.x).toBeGreaterThanOrEqual(board.x+board.width);
    expect(Math.abs(board.y+board.height/2-tools.y-tools.height/2)).toBeLessThan(2);
   }else{
    expect(tools.y).toBeGreaterThanOrEqual(board.y+board.height);
    expect((await page.locator('.doku-keypad button').first().boundingBox())!.height).toBeGreaterThanOrEqual(44);
   }
   const check=await page.locator('#doku-check').evaluate(button=>{
    const grid=button.parentElement!,style=getComputedStyle(grid),columns=style.gridTemplateColumns.split(' ').map(Number.parseFloat),gap=Number.parseFloat(style.columnGap);
    return {span:getComputedStyle(button).gridColumnStart,width:button.getBoundingClientRect().width,expected:columns[0]+columns[1]+gap,height:button.getBoundingClientRect().height};
   });
   expect(check.span).toBe('span 2');expect(check.width).toBeCloseTo(check.expected,0);expect(check.height).toBeGreaterThanOrEqual(44);
   expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  }
 }
 await page.screenshot({path:info.outputPath('jackdoku-centred-keypad.png')});
});

test('desktop fullscreen centres the board and controls vertically without clipping short screens',async({page},info)=>{
 test.skip(info.project.name!=='desktop','Large-screen fullscreen layout');
 await page.goto(route);await acknowledge(page);await page.locator('[name=doku-level][value=hard]').check();await page.locator('#doku-start').click();
 test.skip(!await page.evaluate(()=>document.fullscreenEnabled),'Native fullscreen is unavailable');
 const enterFullscreen=async()=>{
  await page.locator('[data-doku-fullscreen]').click();await expect.poll(()=>page.evaluate(()=>document.fullscreenElement?.id)).toBe('jackdoku-shell');
  if(await page.locator('#doku-overlay').isVisible())await page.locator('#doku-start').click();
 };
 const exitFullscreen=async()=>{await page.locator('[data-doku-fullscreen]').click();await expect.poll(()=>page.evaluate(()=>document.fullscreenElement===null)).toBe(true);};
 for(const viewport of [{width:1440,height:1000},{width:1920,height:1080},{width:2560,height:1440}]){
  await page.setViewportSize(viewport);await enterFullscreen();
  await expect.poll(()=>page.locator('.doku-stage').evaluate(el=>Math.abs(el.scrollHeight-el.clientHeight))).toBeLessThanOrEqual(1);
  const stage=(await page.locator('.doku-stage').boundingBox())!,play=(await page.locator('.doku-play').boundingBox())!,board=(await page.locator('#doku-board').boundingBox())!,tools=(await page.locator('.doku-tools').boundingBox())!;
  expect(Math.abs(play.y+play.height/2-stage.y-stage.height/2)).toBeLessThan(2);
  expect(Math.abs(board.y+board.height/2-tools.y-tools.height/2)).toBeLessThan(2);
  const shell=(await page.locator('#jackdoku-shell').boundingBox())!;
  expect(shell.width).toBe(viewport.width);expect(shell.height).toBe(viewport.height);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&document.documentElement.scrollHeight<=innerHeight+1)).toBe(true);
  await page.screenshot({path:info.outputPath(`jackdoku-fullscreen-centred-${viewport.width}.png`)});await exitFullscreen();
 }
 await page.setViewportSize({width:1280,height:600});await enterFullscreen();await page.locator('#doku-hint').click();await expect(page.locator('#doku-hint-panel')).toBeVisible();
 await page.locator('.doku-stage').evaluate(el=>el.scrollTop=0);
 const stage=(await page.locator('.doku-stage').boundingBox())!,hint=(await page.locator('#doku-hint-panel').boundingBox())!;
 await expect(page.locator('.doku-play')).toBeHidden();expect(hint.y).toBeGreaterThanOrEqual(stage.y-1);expect(hint.width).toBeCloseTo(stage.width,0);
 await page.locator('#doku-apply-hint').scrollIntoViewIfNeeded();
 const apply=(await page.locator('#doku-apply-hint').boundingBox())!;expect(apply.y+apply.height).toBeLessThanOrEqual(stage.y+stage.height+1);
 await page.locator('[data-doku-fullscreen]').click();await expect.poll(()=>page.evaluate(()=>document.fullscreenElement===null)).toBe(true);
});

test('blocked storage does not prevent play and leaving protects the in-memory puzzle',async({page})=>{
 await page.addInitScript(()=>{Storage.prototype.setItem=()=>{throw new Error('Blocked for test');};});
 await page.goto(route);await start(page);await setBoardMaterial(page,'glass');await expect(page.locator('#jackdoku-shell')).toHaveAttribute('data-board-material','glass');await page.locator('#doku-pause').click();await expect(page.locator('#doku-storage')).toHaveAttribute('data-failed','true');await expect(page.locator('#doku-storage')).toBeVisible();await expect(page.locator('#doku-storage')).toHaveText(jackdokuCopy.de.notSaved);
 await page.locator('#doku-start').click();await page.locator('#jackdoku-shell [data-game-exit] > [data-game-exit-link]').click();await expect(page.locator('#game-exit-dialog')).toBeVisible();await page.locator('[data-game-exit-stay]').click();await expect(page.locator('#jackdoku-shell')).toHaveAttribute('data-state','paused');
});

test('ceramic colour stones are raised and matching values glow after entry and selection',async({page},info)=>{
 await page.goto(route);await start(page);await setPieceStyle(page,'ceramic');
 const state=await saved(page),puzzle=createPuzzle(state.difficulty,state.seed);
 const free=puzzle.givens.findIndex(v=>!v),value=puzzle.solution[free];
 const cell=page.locator(`[data-cell="${free}"]`);
 await setDisplay(page,'colors');await cell.click();await page.keyboard.press(String(value));
 const matching=page.locator('#doku-board .doku-cell.same');
 await expect(matching).toHaveCount(puzzle.givens.filter(v=>v===value).length+1);
 for(const match of await matching.all()){
  await expect(match).toHaveAttribute('data-value',String(value));
  const styles=await match.locator(':scope > .doku-color').evaluate(el=>({shadow:getComputedStyle(el).boxShadow,filter:getComputedStyle(el).filter}));
  expect(styles.shadow).not.toBe('none');expect(styles.filter).toBe('none');
 }
 const plain=page.locator('#doku-board .doku-cell:not(.same) > .doku-color').first();
 expect(await plain.evaluate(el=>getComputedStyle(el).boxShadow)).not.toBe('none');
 expect(await plain.evaluate(el=>getComputedStyle(el).boxShadow)).not.toBe(await cell.locator(':scope > .doku-color').evaluate(el=>getComputedStyle(el).boxShadow));
 const fill=(await cell.locator(':scope > .doku-color').boundingBox())!,box=(await cell.boundingBox())!;
 const borders=await cell.evaluate(el=>({x:parseFloat(getComputedStyle(el).borderRightWidth),y:parseFloat(getComputedStyle(el).borderBottomWidth)}));
 expect(fill.width).toBeCloseTo((box.width-borders.x)*.92,0);expect(fill.height).toBeCloseTo((box.height-borders.y)*.88,0);
 const ceramic=await cell.locator(':scope > .doku-color').evaluate(el=>({edge:getComputedStyle(el).borderTopLeftRadius,face:getComputedStyle(el,':before').backgroundImage,glaze:getComputedStyle(el,':after').backgroundImage}));
 expect(parseFloat(ceramic.edge)).toBeGreaterThan(0);expect(ceramic.face).toContain('gradient');expect(ceramic.glaze).toContain('gradient');
 await expect(cell.locator('.doku-selection-ring')).toBeVisible();
 await page.mouse.move(0,0); // The permanent selection is a separate frame, not the hover pseudo-element.
 expect(await cell.evaluate(el=>getComputedStyle(el,':before').content)).toBe('none');
 await page.screenshot({path:info.outputPath('jackdoku-colour-glow.png')});
 const other=page.locator('#doku-board .doku-cell:not(.same)[data-given=true]').first(),otherValue=await other.getAttribute('data-value');
 await other.click();await expect(cell).not.toHaveClass(/same/);
 for(const match of await matching.all())await expect(match).toHaveAttribute('data-value',otherValue!);
 expect((await saved(page)).values[free]).toBe(value);
});

test('all three modes use one identical glowing selection frame on empty, noted, given and filled cells',async({page},info)=>{
 await page.goto(route);await start(page);const state=await saved(page),puzzle=createPuzzle(state.difficulty,state.seed),free=puzzle.givens.flatMap((v,i)=>!v?[i]:[]),given=puzzle.givens.findIndex(Boolean);
 const cell=page.locator(`[data-cell="${free[0]}"]`),noted=page.locator(`[data-cell="${free[1]}"]`),locked=page.locator(`[data-cell="${given}"]`),ring=page.locator('#doku-board .doku-selection-ring');
 const samples=[];
 for(const mode of ['numbers','symbols','colors']){
  await setDisplay(page,mode);await cell.click();
  await expect(ring).toHaveCount(1);await expect(ring).toBeVisible();await expect(ring).toHaveAttribute('aria-hidden','true');await expect(cell).toHaveAttribute('aria-selected','true');
  samples.push(await ring.evaluate(el=>{const s=getComputedStyle(el);return {border:s.border,shadow:s.boxShadow,background:s.backgroundColor,events:s.pointerEvents,inset:s.inset};}));
  expect(await cell.evaluate(el=>getComputedStyle(el).backgroundColor)).toBe(await page.locator('#doku-board .doku-cell[data-value="0"]:not(.related):not(.selected):not(.error)').first().evaluate(el=>getComputedStyle(el).backgroundColor));
  await page.keyboard.press(String(puzzle.solution[free[0]]));await expect(cell.locator('.doku-selection-ring')).toBeVisible();await expect(cell).toHaveAttribute('data-value',String(puzzle.solution[free[0]]));
  await noted.click();await page.locator('#doku-notes').click();await page.keyboard.press('2');await expect(noted.locator('.doku-selection-ring')).toBeVisible();await expect(noted.locator('.doku-notes-grid')).toBeVisible();await page.locator('#doku-notes').click();
  await locked.click();await expect(locked.locator('.doku-selection-ring')).toBeVisible();await expect(noted.locator('.doku-selection-ring')).toHaveCount(0);
  await page.keyboard.press('ArrowDown');await expect(ring).toHaveCount(1);await expect(ring.locator('..')).toHaveAttribute('aria-selected','true');
  // Reset entries/notes without changing the givens or the active display.
  await noted.click();await page.keyboard.press('Delete');await cell.click();await page.keyboard.press('Delete');
 }
 for(const sample of samples){expect(sample).toEqual(samples[0]);expect(sample.shadow).not.toBe('none');expect(sample.background).toBe('rgba(0, 0, 0, 0)');expect(sample.events).toBe('none');}
 await expect(page.locator('.doku-color-cursor')).toHaveCount(0);
 const before=(await saved(page));expect(before.values).toEqual(state.values);expect(before.notes).toEqual(state.notes);
 await cell.click();await page.keyboard.press(String(puzzle.solution[free[0]]));
 await page.screenshot({path:info.outputPath('jackdoku-ceramic-selection.png')});
});

test('all eight appearance palettes theme highlights and check glows live without changing Sudoku colours',async({page},info)=>{
 await page.emulateMedia({reducedMotion:'no-preference'});
 await page.addInitScript(()=>{
  localStorage.setItem('jacktools.games.storage-consent.v1','yes');
  localStorage.setItem('jacktools.games.appearance.v1',JSON.stringify({colorScheme:'violet',themeMode:'dark'}));
 });
 await page.goto(route);await start(page);await setDisplay(page,'colors');
 await expect(page.locator('html')).toHaveAttribute('data-palette','violet');await expect(page.locator('html')).toHaveAttribute('data-theme','dark');
 await page.locator('#doku-board .doku-cell[data-given=true]').first().click();const before=await saved(page);
 // Sample settled palette colours, not the global button background transition.
 await page.addStyleTag({content:'#doku-board .doku-cell{transition:none!important}'});
 const samples=[];
 for(const palette of ['terracotta','blue','green','orange','red','violet','teal','rose'])for(const theme of ['light','dark']){
  samples.push(await page.evaluate(({palette,theme})=>{
   document.documentElement.dataset.palette=palette;document.documentElement.dataset.theme=theme;
   const style=(selector:string,pseudo?:string)=>getComputedStyle(document.querySelector(selector)!,pseudo);
   const cell=document.querySelector<HTMLElement>('#doku-board .doku-cell.selected')!;
   cell.classList.add('check-scan');getComputedStyle(cell,':after').animationName;
   for(const a of cell.getAnimations()){a.pause();a.currentTime=0;}
   const sample={ring:style('.doku-selection-ring').borderTopColor,related:style('.doku-cell.related').backgroundColor,
    matched:style('.doku-cell.same > .doku-color').boxShadow,check:getComputedStyle(cell,':after').boxShadow,
    tokens:Array.from(document.querySelectorAll('.doku-keypad .doku-color'),el=>getComputedStyle(el,':before').backgroundColor)};
   cell.classList.remove('check-scan');return sample;
  },{palette,theme}));
 }
 for(const key of ['ring','related','matched','check'] as const)expect(new Set(samples.map(s=>s[key])).size, key+': '+JSON.stringify(samples.map(s=>s[key]))).toBe(16);
 const expected=TOKEN_COLORS.map(hex=>`rgb(${[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)).join(', ')})`);
 for(const sample of samples)expect(sample.tokens).toEqual(expected);
 const after=await saved(page);expect(after.values).toEqual(before.values);expect(after.notes).toEqual(before.notes);expect(after.history).toEqual(before.history);
 await page.locator('#doku-hint').click();const hint=page.locator('.doku-hint-cell.target');
 const pink=await hint.evaluate(el=>getComputedStyle(el).backgroundColor);
 await page.evaluate(()=>document.documentElement.dataset.palette='blue');
 expect(await hint.evaluate(el=>getComputedStyle(el).backgroundColor)).not.toBe(pink);
 await page.screenshot({path:info.outputPath('jackdoku-theme-hint.png'),animations:'disabled'});
});

test('colour hover highlights only the border without darkening empty fields, colours, notes or errors',async({page},info)=>{
 await page.goto(route);await start(page);await setDisplay(page,'colors');
 const state=await saved(page),puzzle=createPuzzle(state.difficulty,state.seed),free=puzzle.givens.flatMap((v,i)=>!v?[i]:[]);
 const note=page.locator(`[data-cell="${free[0]}"]`);await note.click();await page.locator('#doku-notes').click();await page.keyboard.press('2');await page.locator('#doku-notes').click();
 const wrong=page.locator(`[data-cell="${free[1]}"]`),duplicate=PEERS[free[1]].map(i=>puzzle.givens[i]).find(Boolean)!;
 await wrong.click();await page.keyboard.press(String(duplicate));await expect(wrong).toHaveClass(/error/);
 const selected=await page.locator('#doku-board .selected').getAttribute('data-cell'),before=await saved(page);
 const targets=[page.locator('#doku-board .doku-cell[data-value="0"]:not(.related):not(.selected)').first(),page.locator('#doku-board .doku-cell.related[data-value="0"]').first(),page.locator('#doku-board .doku-cell[data-given=true]:not(.error)').first(),note,wrong];
 const styles=(cell:typeof wrong)=>cell.evaluate(el=>{
  const s=getComputedStyle(el),color=el.querySelector('.doku-color'),c=color?getComputedStyle(color):null;
  return {background:s.backgroundColor,filter:s.filter,border:s.borderRightColor,token:color?getComputedStyle(color,':before').backgroundColor:null,tokenFilter:c?.filter,tokenGlow:c?.boxShadow,error:getComputedStyle(el,':after').boxShadow};
 });
 const hasHover=await page.evaluate(()=>matchMedia('(hover:hover) and (pointer:fine)').matches);
 for(const motion of ['reduce','no-preference'] as const){
  await page.emulateMedia({reducedMotion:motion});
  for(const cell of targets){
   await page.mouse.move(0,0);const plain=await styles(cell);await cell.hover();expect(await styles(cell)).toEqual(plain);
   expect(plain.filter).toBe('none');
   const rim=await cell.evaluate(el=>{const s=getComputedStyle(el,':before');return {content:s.content,background:s.backgroundColor,border:s.borderTopStyle,events:s.pointerEvents};});
   expect(rim.content).toBe(hasHover?'""':'none');if(hasHover){expect(rim.background).toBe('rgba(0, 0, 0, 0)');expect(rim.border).toBe('solid');expect(rim.events).toBe('none');}
  }
 }
 await expect(wrong).toHaveAttribute('aria-invalid','true');await expect(wrong.locator('.doku-selection-ring')).toBeVisible();
 await page.mouse.move(0,0);expect(await wrong.evaluate(el=>getComputedStyle(el,':before').content)).toBe('none');
 const plain=targets[0];await plain.hover();
 if(hasHover){
  const old=await plain.evaluate(el=>getComputedStyle(el,':before').borderTopColor);await page.evaluate(()=>document.documentElement.dataset.palette='blue');
  expect(await plain.evaluate(el=>getComputedStyle(el,':before').borderTopColor)).not.toBe(old);
  await page.screenshot({path:info.outputPath('jackdoku-colour-hover-border.png')});
 }
 await expect(page.locator('#doku-board .selected')).toHaveAttribute('data-cell',selected!);
 const after=await saved(page);expect(after.values).toEqual(before.values);expect(after.notes).toEqual(before.notes);expect(after.history).toEqual(before.history);
});

test('colour mode separates every cell and emphasises the 3×3 blocks without changing other modes',async({page},info)=>{
 await page.goto(route);await start(page);await setDisplay(page,'colors');
 const borders=()=>page.locator('#doku-board .doku-cell').evaluateAll(cells=>cells.map(cell=>{
  const s=getComputedStyle(cell);return {right:parseFloat(s.borderRightWidth),bottom:parseFloat(s.borderBottomWidth),rightColor:s.borderRightColor,bottomColor:s.borderBottomColor};
 }));
 for(const [i,border] of (await borders()).entries()){
  const row=Math.floor(i/9),col=i%9;
  expect(border.right).toBe(col===8?0:col%3===2?4:2);expect(border.bottom).toBe(row===8?0:row%3===2?4:2);
  if(col<8)expect(border.rightColor).toBe(col%3===2?'rgb(22, 60, 59)':'rgb(68, 100, 95)');
  if(row<8)expect(border.bottomColor).toBe(row%3===2?'rgb(22, 60, 59)':'rgb(68, 100, 95)');
 }
 await page.screenshot({path:info.outputPath('jackdoku-colour-grid.png')});
 for(const mode of ['numbers','symbols']){
  await setDisplay(page,mode);
  const grid=await borders();expect(grid[0].right).toBe(1);expect(grid[0].bottom).toBe(1);expect(grid[2].right).toBe(2);expect(grid[18].bottom).toBe(2);
 }
});

test('pure colours, landscape layout and clearing local data preserve only the confirmations',async({page},info)=>{
 await page.addInitScript(()=>localStorage.setItem('jacktools.jackdoku.settings.v1',JSON.stringify({mode:'colors',markers:true})));
 await page.goto(route);await start(page);
 await expect(page.locator('#doku-markers')).toHaveCount(0);
 for(let i=0;i<9;i++){
  const key=page.locator(`.doku-keypad [data-value="${i+1}"]`),hex=TOKEN_COLORS[i].slice(1);
  await expect(key).toHaveAttribute('aria-label',`${i+1}: ${jackdokuCopy.de.colorNames[i]}`);
  const rgb=[0,2,4].map(n=>parseInt(hex.slice(n,n+2),16));
  expect(await key.locator('.doku-color').evaluate(el=>getComputedStyle(el,':before').backgroundColor)).toBe(`rgb(${rgb.join(', ')})`);
 }

 const tile=page.locator('#doku-board .doku-cell > .doku-color').first(),cell=tile.locator('..');
 const tileBox=(await tile.boundingBox())!,cellBox=(await cell.boundingBox())!;
 expect(tileBox.width/cellBox.width).toBeGreaterThan(.75);expect(tileBox.height/cellBox.height).toBeGreaterThan(.75);
 expect(tileBox.width/cellBox.width).toBeLessThan(1);expect(tileBox.height/cellBox.height).toBeLessThan(1);
 await expect(tile).toBeEmpty();await expect(page.locator('.doku-keypad .doku-color svg')).toHaveCount(0);await expect(page.locator('.doku-keypad [data-key]')).toHaveCount(0);
 await expect(page.locator('#doku-board .doku-color svg')).toHaveCount(0);await page.setViewportSize({width:844,height:390});
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&document.documentElement.scrollHeight<=innerHeight+1)).toBe(true);
 const board=(await page.locator('#doku-board').boundingBox())!,tools=(await page.locator('.doku-tools').boundingBox())!;expect(tools.x).toBeGreaterThanOrEqual(board.x+board.width);
 await page.screenshot({path:info.outputPath('jackdoku-landscape.png')});
 await page.locator('#doku-pause').click();await page.locator('#doku-clear').click();await page.locator('#doku-replace-confirm').click();
 await expect(page.locator('#jackdoku-shell')).toHaveAttribute('data-state','ready');await expect(page.locator('#jackdoku-shell')).toHaveAttribute('data-mode','colors');await expect(page.locator('#jackdoku-shell')).toHaveAttribute('data-board-material','marble');
 for(const key of [RUN_KEY,STATS_KEY,'jacktools.jackdoku.settings.v1'])expect(await page.evaluate(key=>localStorage.getItem(key),key)).toBeNull();
 expect(await page.evaluate(key=>localStorage.getItem(key),ACK_KEY)).not.toBeNull();await expect(page.locator('#doku-entry')).toBeHidden();await page.locator('#doku-start').click();await expect(page.locator('#jackdoku-shell')).toHaveAttribute('data-state','playing');
});

test('catalogue, four languages, small screens and printable documents are complete',async({page},info)=>{
 test.setTimeout(120000);
 for(const lang of ['de','en','es','fr'] as const){
  await page.goto('/'+lang+'/');await expect(page.locator('.game-tile')).toHaveCount(4);await expect(page.locator('.doku-tile .game-launch')).toHaveAttribute('href','/'+lang+'/jackdoku/');
  await page.goto('/'+lang+'/jackdoku-info/');await expect(page.locator('.header-launch')).toHaveAttribute('href','/'+lang+'/jackdoku/');
  await page.goto('/'+lang+'/jackdoku/');await acknowledge(page);await expect(page.locator('#doku-auto-notes')).toHaveCount(0);await expect(page.locator('html')).toHaveAttribute('lang',lang);await expect(page.locator('.site-header')).toBeHidden();
  await expect(page.locator('.doku-menu-footer a')).toHaveCount(0);await expect(page.locator('#doku-privacy')).toBeVisible();
  await expect(page.locator('#doku-storage')).toBeHidden();await expect(page.locator('#doku-storage')).toBeEmpty();await expect(page.locator('.doku-how')).toHaveCount(0);await expect(page.locator('#doku-overlay [data-doku-mode]')).toHaveCount(0);
  for(const doc of ['privacy','terms','usage'])await expect(page.locator(`#doku-entry nav a[href="/${lang}/jackdoku-${doc}/"]`)).toHaveCount(1);
  for(const viewport of [{width:1440,height:1000},{width:1024,height:600},{width:390,height:844},{width:320,height:568},{width:844,height:390}]){
   await page.setViewportSize(viewport);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&document.documentElement.scrollHeight<=innerHeight+1)).toBe(true);
   const menu=await page.locator('.doku-menu').boundingBox();expect(menu!.x).toBeGreaterThanOrEqual(0);expect(menu!.x+menu!.width).toBeLessThanOrEqual(viewport.width);
  }
  await page.setViewportSize(info.project.use.viewport!);await page.locator('#doku-start').click();await openSettings(page);
  for(const mode of ['numbers','symbols','colors'] as const){
   const button=page.getByRole('button',{name:jackdokuCopy[lang][mode],exact:true});await expect(button).toBeVisible();await expect(button).toHaveAttribute('title',jackdokuCopy[lang][mode]);await expect(button).toHaveText('');await expect(button.locator('svg')).toHaveCount(1);
   const box=(await button.boundingBox())!;expect(box.width).toBeGreaterThanOrEqual(44);expect(box.height).toBeGreaterThanOrEqual(44);
  }
  await closeSettings(page);for(const key of await page.locator('#doku-keypad button').all()){const b=(await key.boundingBox())!;expect(b.width).toBeGreaterThanOrEqual(44);expect(b.height).toBeGreaterThanOrEqual(44);}
  expect(await page.locator('#doku-board .doku-cell').count()).toBe(81);
  for(const doc of ['privacy','terms','usage']){
   await page.goto('/'+lang+'/jackdoku-'+doc+'/');await expect(page.locator('.legal-page h1')).toHaveText(jackdokuCopy[lang][doc as 'privacy']);await page.emulateMedia({media:'print'});await expect(page.locator('.site-header')).toBeHidden();await expect(page.locator('.legal-page')).toBeVisible();await page.emulateMedia({media:'screen',reducedMotion:'reduce'});
  }
 }
});

test('three piece styles combine independently with every display without changing the puzzle',async({page},info)=>{
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(route);await start(page);
 const state=await saved(page),puzzle=createPuzzle(state.difficulty,state.seed),free=puzzle.givens.flatMap((v,i)=>!v?[i]:[]);
 const cell=page.locator(`[data-cell="${free[0]}"]`),noted=page.locator(`[data-cell="${free[1]}"]`),shell=page.locator('#jackdoku-shell');
 await cell.click();await page.keyboard.press(String(puzzle.solution[free[0]]));
 await noted.click();await page.locator('#doku-notes').click();await page.keyboard.press('3');await page.locator('#doku-notes').click();await cell.click();
 const before=await saved(page),ringStyle=await cell.locator('.doku-selection-ring').evaluate(el=>getComputedStyle(el).boxShadow);
 await expect(page.locator('.doku-piece-styles button')).toHaveCount(3);
 await expect(page.locator('#doku-overlay [data-doku-piece-style]')).toHaveCount(0);
 await openSettings(page);const modeBox=(await page.locator('.doku-display').boundingBox())!,styleBox=(await page.locator('.doku-piece-styles').boundingBox())!;
 expect(styleBox.y).toBeGreaterThanOrEqual(modeBox.y+modeBox.height);await closeSettings(page);
 for(const mode of ['numbers','symbols','colors']){
  await setDisplay(page,mode);
  for(const style of ['flat','ceramic','round']){
   await openSettings(page);const choice=page.locator(`[data-doku-piece-style=${style}]`);
   if(info.project.name==='mobile')await choice.tap();else await choice.click();
   await expect(shell).toHaveAttribute('data-mode',mode);await expect(shell).toHaveAttribute('data-piece-style',style);
   await expect(choice).toHaveAttribute('aria-pressed','true');await expect(page.locator('.doku-piece-styles [aria-pressed=true]')).toHaveCount(1);
   await expect(page.locator('.doku-display [aria-pressed=true]')).toHaveCount(1);
   const box=(await choice.boundingBox())!;expect(box.height).toBeGreaterThanOrEqual(44);expect(box.width).toBeGreaterThanOrEqual(44);await closeSettings(page);
   await expect(cell.locator('.doku-selection-ring')).toBeVisible();expect(await cell.locator('.doku-selection-ring').evaluate(el=>getComputedStyle(el).boxShadow)).toBe(ringStyle);
   const piece=cell.locator(mode==='colors'?':scope > .doku-color':':scope > .doku-piece');
   const surface=await piece.evaluate(el=>{const s=getComputedStyle(el),b=el.getBoundingClientRect();return {display:s.display,radius:s.borderTopLeftRadius,shadow:s.boxShadow,background:s.backgroundColor,width:b.width,height:b.height};});
   if(style==='flat'){
    if(mode==='colors'){expect(surface.radius).toBe('0px');expect(surface.background).not.toBe('rgba(0, 0, 0, 0)');}
    else expect(surface.display).toBe('contents');
   }else{
    expect(surface.shadow).not.toBe('none');expect(surface.width).toBeGreaterThan(20);expect(surface.height).toBeGreaterThan(20);
    if(style==='round'){expect(surface.radius).toBe('50%');expect(Math.abs(surface.width-surface.height)).toBeLessThan(1);}
    else expect(parseFloat(surface.radius)).toBeGreaterThan(0);
   }
   await expect(noted.locator('.doku-notes-grid')).toBeVisible();
   await page.screenshot({path:info.outputPath(`jackdoku-${mode}-${style}.png`)});
  }
 }
 const after=await saved(page);for(const field of ['values','givens','notes','history','hints','checks','seed','difficulty'])expect(after[field]).toEqual(before[field]);
 expect(errors).toEqual([]);
});

test('piece style persists, has translated icon labels and remains locked in pause and hint views',async({page})=>{
 for(const lang of ['de','en','es','fr'] as const){
  await page.goto('/'+lang+'/jackdoku/');await start(page);
  const c=jackdokuCopy[lang],round=page.locator('[data-doku-piece-style=round]'),flat=page.locator('[data-doku-piece-style=flat]'),shell=page.locator('#jackdoku-shell');
  await openSettings(page);await expect(page.locator('.doku-piece-styles')).toHaveAttribute('aria-label',c.pieceStyle);
  for(const style of ['flat','ceramic','round'] as const){const b=page.locator(`[data-doku-piece-style=${style}]`);await expect(b).toHaveAttribute('aria-label',c[style]);await expect(b).toHaveAttribute('title',c[style]);await expect(b).toHaveText('');}
  await round.focus();await page.keyboard.press('Space');await expect(round).toHaveAttribute('aria-pressed','true');await closeSettings(page);
  await page.locator('#doku-pause').click();await flat.evaluate(el=>(el as HTMLButtonElement).click());await expect(shell).toHaveAttribute('data-piece-style','round');
  await page.reload();await expect(shell).toHaveAttribute('data-piece-style','round');await page.locator('#doku-start').click();
  await setDisplay(page,'symbols');await page.locator('#doku-hint').click();await flat.evaluate(el=>(el as HTMLButtonElement).click());await expect(shell).toHaveAttribute('data-piece-style','round');
  const hint=page.locator('.doku-hint-cell.target .doku-piece');await expect(hint).toBeVisible();expect(await hint.evaluate(el=>getComputedStyle(el).borderTopLeftRadius)).toBe('50%');
  expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('jacktools.jackdoku.settings.v1')!).pieceStyle)).toBe('round');
  await page.locator('#doku-hint-back').click();
 }
});

test('board materials combine with all nine piece displays while preserving grid, notes and selection',async({page},info)=>{
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(route);await start(page);const shell=page.locator('#jackdoku-shell'),state=await saved(page),puzzle=createPuzzle(state.difficulty,state.seed),free=puzzle.givens.flatMap((v,i)=>!v?[i]:[]);
 const cell=page.locator(`[data-cell="${free[0]}"]`),noted=page.locator(`[data-cell="${free[1]}"]`);
 await cell.click();await page.keyboard.press(String(puzzle.solution[free[0]]));await noted.click();await page.locator('#doku-notes').click();await page.keyboard.press('2');await page.locator('#doku-notes').click();await cell.click();
 const before=await saved(page),selection=await cell.locator('.doku-selection-ring').evaluate(el=>getComputedStyle(el).boxShadow);
 await expect(shell).toHaveAttribute('data-board-material','marble');await expect(page.locator('.doku-board-materials button')).toHaveCount(3);await expect(page.locator('#doku-overlay [data-doku-board-material]')).toHaveCount(0);
 await openSettings(page);const pieceRow=(await page.locator('.doku-piece-styles').boundingBox())!,materialRow=(await page.locator('.doku-board-materials').boundingBox())!;expect(materialRow.y).toBeGreaterThanOrEqual(pieceRow.y+pieceRow.height);await closeSettings(page);
 for(const mode of ['numbers','symbols','colors']){
  await setDisplay(page,mode);
  for(const style of ['flat','ceramic','round']){
   await setPieceStyle(page,style);
   for(const material of ['marble','wood','glass']){
    await openSettings(page);const choice=page.locator(`[data-doku-board-material=${material}]`);
    if(info.project.name==='mobile')await choice.tap();else await choice.click();
    await expect(shell).toHaveAttribute('data-board-material',material);await expect(shell).toHaveAttribute('data-piece-style',style);await expect(shell).toHaveAttribute('data-mode',mode);
    await expect(choice).toHaveAttribute('aria-pressed','true');await expect(page.locator('.doku-board-materials [aria-pressed=true]')).toHaveCount(1);
    const box=(await choice.boundingBox())!;expect(box.width).toBeGreaterThanOrEqual(44);expect(box.height).toBeGreaterThanOrEqual(44);await closeSettings(page);
    const texture=await page.locator('#doku-board').evaluate(el=>getComputedStyle(el).backgroundImage);expect(texture).toContain(material==='glass'?'linear-gradient':`jackdoku-board-${material}.svg`);
    const grid=await page.locator('#doku-board .doku-row').first().locator('.doku-cell').evaluateAll(cells=>cells.map(el=>parseFloat(getComputedStyle(el).borderRightWidth)));
    expect(grid.slice(0,8)).toEqual(mode==='colors'?[2,2,4,2,2,4,2,2]:[1,1,2,1,1,2,1,1]);
    await expect(cell.locator('.doku-selection-ring')).toBeVisible();expect(await cell.locator('.doku-selection-ring').evaluate(el=>getComputedStyle(el).boxShadow)).toBe(selection);await expect(noted.locator('.doku-notes-grid')).toBeVisible();
    if(style==='round'&&mode==='colors')await page.screenshot({path:info.outputPath(`jackdoku-board-${material}.png`)});
   }
  }
 }
 const after=await saved(page);for(const field of ['values','givens','notes','history','hints','checks','seed','difficulty'])expect(after[field]).toEqual(before[field]);
 expect(errors).toEqual([]);
});

test('board material labels, persistence and hint preview work in all languages and remain locked in menus',async({page})=>{
 for(const lang of ['de','en','es','fr'] as const){
  await page.goto('/'+lang+'/jackdoku/');await start(page);const c=jackdokuCopy[lang],shell=page.locator('#jackdoku-shell'),wood=page.locator('[data-doku-board-material=wood]'),glass=page.locator('[data-doku-board-material=glass]');
  await openSettings(page);await expect(page.locator('.doku-board-materials')).toHaveAttribute('aria-label',c.boardMaterial);
  for(const material of ['marble','wood','glass'] as const){const b=page.locator(`[data-doku-board-material=${material}]`);await expect(b).toHaveText('');await expect(b).toHaveAttribute('aria-label',c[material]);await expect(b).toHaveAttribute('title',c[material]);}
  await wood.focus();await page.keyboard.press('Space');await expect(wood).toHaveAttribute('aria-pressed','true');await closeSettings(page);
  await page.locator('#doku-pause').click();await glass.evaluate(el=>(el as HTMLButtonElement).click());await expect(shell).toHaveAttribute('data-board-material','wood');
  await page.reload();await expect(shell).toHaveAttribute('data-board-material','wood');await page.locator('#doku-start').click();await expect(wood).toHaveAttribute('aria-pressed','true');
  await page.locator('#doku-hint').click();await expect(page.locator('#doku-hint-panel')).toBeVisible();expect(await page.locator('#doku-hint-board').evaluate(el=>getComputedStyle(el).backgroundImage)).toContain('jackdoku-board-wood.svg');
  await glass.evaluate(el=>(el as HTMLButtonElement).click());await expect(shell).toHaveAttribute('data-board-material','wood');
  expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('jacktools.jackdoku.settings.v1')!).boardMaterial)).toBe('wood');await page.locator('#doku-hint-back').click();
 }
});

test('glass reveals the chosen scenery without fading controls, and red error signals survive every material',async({page},info)=>{
 await page.goto(route);await start(page);
 // Decode the original local vector textures, not merely their CSS URLs.
 expect(await page.evaluate(async()=>Promise.all(['marble','wood'].map(async material=>{const img=new Image();img.src=`/images/jackdoku-board-${material}.svg`;await img.decode();return img.naturalWidth>0&&img.naturalHeight>0;})))).toEqual([true,true]);
 await openBackgrounds(page);await chooseBackground(page,'zen-garden');await page.locator('#doku-start').click();
 await setPieceStyle(page,'flat');await setBoardMaterial(page,'glass');
 const surface=await page.locator('#doku-board').evaluate(el=>({color:getComputedStyle(el).backgroundColor,filter:getComputedStyle(el).backdropFilter}));
 expect(surface.color).toMatch(/^rgba\(/);expect(surface.filter).toContain('blur');
 await expect(page.locator('#doku-transparency,.doku-transparency')).toHaveCount(0);expect(await page.locator('.doku-tools').evaluate(el=>getComputedStyle(el).opacity)).toBe('1');
 await page.screenshot({path:info.outputPath('jackdoku-glass-with-scenery.png')});
 const state=await saved(page),puzzle=createPuzzle(state.difficulty,state.seed),free=puzzle.givens.findIndex(v=>!v),duplicate=PEERS[free].map(i=>puzzle.givens[i]).find(Boolean)!;
 const cell=page.locator(`[data-cell="${free}"]`);await cell.click();await page.keyboard.press(String(duplicate));
 for(const mode of ['numbers','symbols','colors']){
  await setDisplay(page,mode);
  for(const material of ['marble','wood','glass']){
   await setBoardMaterial(page,material);await expect(cell).toHaveClass(/error/);await expect(cell).toHaveAttribute('aria-invalid','true');
   const warning=await cell.evaluate(el=>({shadow:getComputedStyle(el,':after').boxShadow,content:getComputedStyle(el,':after').content}));
   expect(warning.shadow).toContain('229, 50, 76');expect(warning.content).not.toBe('none');await expect(cell.locator('.doku-selection-ring')).toBeVisible();
  }
 }
});

test('background selection closes settings immediately, including the current image and no background',async({page},info)=>{
 await page.goto(route);await acknowledge(page);
 const shell=page.locator('#jackdoku-shell'),dialog=page.locator('#doku-settings');
 await openSettings(page);await page.locator('#doku-settings-background-open').click();await chooseBackground(page,'zen-garden');
 await expect(dialog).toBeHidden();await expect(shell).toHaveAttribute('data-state','ready');await expect(page.locator('#doku-main-menu')).toBeVisible();
 await page.locator('#doku-start').click();const before=await saved(page);
 await openSettings(page);await page.locator('#doku-settings-background-open').click();
 const bamboo=page.locator('[data-doku-background=bamboo]');if(info.project.name==='mobile')await bamboo.tap();else await bamboo.click();
 await expect(dialog).toBeHidden();await expect(page.locator('#doku-background-panel')).toBeHidden();await expect(shell).toHaveAttribute('data-background','bamboo');await expect(shell).toHaveAttribute('data-state','playing');await expect(page.locator('#doku-overlay')).toBeHidden();
 // A checked radio emits no change event, but choosing it must still close.
 await openSettings(page);await page.locator('#doku-settings-background-open').click();await chooseBackground(page,'bamboo');
 await expect(shell).toHaveAttribute('data-state','playing');
 await openSettings(page);await page.locator('#doku-settings-background-open').click();
 await page.locator('input[name=doku-background][value=bamboo]').focus();await page.keyboard.press('Space');
 await expect(dialog).toBeHidden();await expect(shell).toHaveAttribute('data-state','playing');
 await openSettings(page);await page.locator('#doku-settings-background-open').click();await chooseBackground(page,'none');
 await expect(shell).toHaveAttribute('data-state','playing');await expect(page.locator('#doku-backdrop')).toBeHidden();
 expect((await saved(page)).values).toEqual(before.values);expect((await saved(page)).notes).toEqual(before.notes);
 await openBackgrounds(page);await chooseBackground(page,'zen-garden');await expect(shell).toHaveAttribute('data-state','paused');await expect(page.locator('#doku-settings-open')).toBeFocused();
 await page.reload();await expect(shell).toHaveAttribute('data-background','zen-garden');await expect(shell).toHaveAttribute('data-state','paused');
});

test('settings own the gallery, preserve the puzzle and persist the background preview',async({page},info)=>{
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(route);await start(page);
 const initial=await saved(page),puzzle=createPuzzle(initial.difficulty,initial.seed),free=puzzle.givens.findIndex(v=>!v),cell=page.locator(`[data-cell="${free}"]`);
 await cell.click();await page.keyboard.press(String(puzzle.solution[free]));await openSettings(page);
 const frozen=await saved(page),dialog=page.locator('#doku-settings');
 await page.locator('#doku-settings-background-open').click();await expect(page.locator('#doku-settings #doku-background-panel')).toBeVisible();await expect(page.locator('#doku-settings-title')).toHaveText(jackdokuCopy.de.chooseBackground);
 await expect(page.locator('.doku-background-grid label')).toHaveCount(12);await expect(page.locator('input[name=doku-background]')).toHaveCount(13);
 await chooseBackground(page,'bamboo');await expect(page.locator('#doku-backdrop picture.visible img')).toHaveAttribute('src',/bamboo.webp$/);
 await expect(dialog).toBeHidden();await expect(page.locator('#jackdoku-shell')).toHaveAttribute('data-state','playing');await expect(page.locator('#doku-settings-open')).toBeFocused();
 const unchanged=await saved(page);expect(unchanged.values).toEqual(frozen.values);expect(unchanged.notes).toEqual(frozen.notes);expect(unchanged.elapsed).toBeGreaterThanOrEqual(frozen.elapsed);
 // Without a choice, Escape still returns just one level to settings.
 await openSettings(page);await page.locator('#doku-settings-background-open').click();
 await expect(page.locator('#doku-background-motion')).toBeDisabled();await expect(page.locator('#doku-background-reduced')).toBeVisible();
 await page.keyboard.press('Escape');await expect(dialog).toBeVisible();await expect(page.locator('#doku-settings-background-open')).toBeFocused();await expect(page.locator('#doku-settings-background-current')).toHaveText('Bambuswald');
 await expect(page.locator('#doku-settings-background-preview')).toHaveAttribute('src',/bamboo-thumb.webp$/);
 await page.keyboard.press('Escape');await expect(dialog).toBeHidden();await expect(page.locator('#jackdoku-shell')).toHaveAttribute('data-state','playing');await expect(cell).toHaveAttribute('data-value',String(puzzle.solution[free]));
 await page.locator('#doku-pause').click();await expect(page.locator('#doku-settings-background-current')).toHaveText('Bambuswald');
 await openSettings(page);await page.locator('#doku-settings-background-open').click();await chooseBackground(page,'none');await closeSettings(page);await expect(page.locator('#jackdoku-shell')).toHaveAttribute('data-state','paused');await expect(page.locator('#doku-overlay #doku-background-panel')).toHaveCount(0);
 await openBackgrounds(page);await chooseBackground(page,'zen-garden');
 await openSettings(page);await expect(page.locator('#doku-settings-background-current')).toHaveText('Zen-Garten');await page.locator('#doku-settings-background-open').click();await expect(page.locator('input[name=doku-background][value=zen-garden]')).toBeChecked();
 await page.screenshot({path:info.outputPath('jackdoku-settings-background-gallery.png')});
 // Retiring old markers must not interrupt an unrelated settings decision.
 await page.evaluate(()=>document.dispatchEvent(new Event('entry-confirmation-cleared')));await expect(dialog).toBeVisible();await expect(page.locator('#doku-entry')).toBeHidden();await page.keyboard.press('Escape');await closeSettings(page);
 await page.reload();await openSettings(page);await expect(page.locator('#doku-settings-background-current')).toHaveText('Zen-Garten');await expect(page.locator('#jackdoku-shell')).not.toHaveAttribute('data-state','playing');
 expect(errors).toEqual([]);
});

test('settings background controls are localized, keyboard accessible and use the saved motion preference',async({page})=>{
 for(const lang of ['de','en','es','fr'] as const){
  await page.goto('/'+lang+'/jackdoku/');await acknowledge(page);await openSettings(page);const c=jackdokuCopy[lang];
  await expect(page.locator('#doku-settings-background-open b')).toHaveText(c.backgrounds);await page.locator('#doku-settings-background-open').click();
  await expect(page.locator('#doku-settings-title')).toHaveText(c.chooseBackground);await expect(page.locator('#doku-settings-background-back')).toHaveAttribute('aria-label',c.backgroundBack);
  await page.locator('input[name=doku-background]:checked').focus();await page.keyboard.press('ArrowRight');await expect(page.locator('#jackdoku-shell')).not.toHaveAttribute('data-background','none');
  await expect(page.locator('#doku-settings')).toBeHidden();await expect(page.locator('#jackdoku-shell')).toHaveAttribute('data-state',/ready|paused/);
  await openSettings(page);await page.locator('#doku-settings-background-open').click();
  await page.emulateMedia({reducedMotion:'no-preference'});await expect(page.locator('#doku-background-motion')).toBeEnabled();await page.locator('#doku-background-motion').uncheck();
  await expect(page.locator('#doku-backdrop')).toHaveAttribute('data-motion','false');
  await page.locator('#doku-settings-background-back').click();await expect(page.locator('#doku-settings-background-open')).toBeFocused();await closeSettings(page);await expect(page.locator('#jackdoku-shell')).toHaveAttribute('data-state',/ready|paused/);
 }
});

test('settings audio switches stay independent and synced, persist, and never start a paused puzzle',async({page})=>{
 for(const lang of ['de','en','es','fr'] as const){
  await page.goto('/'+lang+'/jackdoku/');await acknowledge(page);const shell=page.locator('#jackdoku-shell'),c=jackdokuCopy[lang];
  await expect(page.locator('#doku-settings-open')).toHaveAttribute('aria-label',c.preferences);await openSettings(page);
  await expect(page.locator('#doku-settings-title')).toHaveText(c.preferences);await expect(page.locator('#doku-settings-close')).toHaveAttribute('aria-label',c.closePreferences);
  await page.locator('#doku-settings-music').check();await page.locator('#doku-settings-sound').uncheck();await expect(page.locator('#doku-settings-music')).toBeChecked();await expect(page.locator('#doku-settings-sound')).not.toBeChecked();await expect(page.locator('#doku-settings-music')).toBeChecked();
  await page.locator('#doku-settings-music').uncheck();await closeSettings(page);await expect(shell).toHaveAttribute('data-state',/ready|paused/);await expect(page.locator('#doku-main-menu')).toBeVisible();
  await openSettings(page);await page.locator('#doku-settings-sound').check();await expect(page.locator('#doku-settings-sound')).toBeChecked();await expect(page.locator('#doku-settings-music')).not.toBeChecked();await closeSettings(page);
  await page.reload();await openSettings(page);await expect(page.locator('#doku-settings-sound')).toBeChecked();await expect(page.locator('#doku-settings-music')).not.toBeChecked();await closeSettings(page);
  const stored=await page.evaluate(()=>JSON.parse(localStorage.getItem('jacktools.jackdoku.settings.v1')!));expect(stored.sound).toBe(true);expect(stored.music).toBe(false);
 }
});

test('settings preserve a logical hint and ignore retired confirmation events',async({page})=>{
 await page.goto(route);await start(page);await page.locator('#doku-hint').click();await expect(page.locator('#doku-hint-panel')).toBeVisible();
 const before=await saved(page),target=await page.locator('.doku-hint-cell.target').getAttribute('data-hint-cell');
 await openSettings(page);await page.locator('[data-doku-mode=colors]').click();await page.locator('[data-doku-piece-style=round]').click();await page.locator('[data-doku-board-material=wood]').click();
 await expect(page.locator('#doku-settings-preview .doku-color')).toHaveCount(9);expect(await page.locator('#doku-settings-preview').evaluate(el=>getComputedStyle(el).backgroundImage)).toContain('jackdoku-board-wood.svg');
 await page.keyboard.press('1');await page.keyboard.press('Delete');await page.keyboard.press('Control+z');await page.keyboard.press('p');await expect(page.locator('#doku-settings')).toBeVisible();
 await closeSettings(page);await expect(page.locator('#jackdoku-shell')).toHaveAttribute('data-state','hint');await expect(page.locator('.doku-hint-cell.target')).toHaveAttribute('data-hint-cell',target!);await expect(page.locator('.doku-hint-cell.target')).toHaveText('?');await expect(page.locator('#doku-hint-value .doku-color')).toBeVisible();
 const after=await saved(page);for(const field of ['values','notes','history','hints','checks','elapsed'])expect(after[field]).toEqual(before[field]);
 await page.locator('#doku-apply-hint').click();expect((await saved(page)).hints).toBe(before.hints);await expect(page.locator('#jackdoku-shell')).toHaveAttribute('data-state','playing');
 await openSettings(page);await page.evaluate(()=>document.dispatchEvent(new Event('entry-confirmation-cleared')));await expect(page.locator('#doku-settings')).toBeVisible();await expect(page.locator('#doku-entry')).toBeHidden();
 await page.keyboard.press('Escape');await expect(page.locator('#doku-settings')).toBeHidden();await expect(page.locator('#jackdoku-shell')).toHaveAttribute('data-state','playing');
});

test('settings fit large and small viewports, trap focus and keep header actions aligned',async({page},info)=>{
 await page.goto(route);await start(page);
 for(const viewport of [{width:1440,height:1000},{width:1024,height:600},{width:390,height:844},{width:320,height:568},{width:844,height:390}]){
  await page.setViewportSize(viewport);
  const header=await page.locator('.doku-hud-actions button').evaluateAll(buttons=>buttons.map(el=>{const b=el.getBoundingClientRect();return {x:b.x,y:b.y,width:b.width,height:b.height};}));
  expect(header).toHaveLength(3);for(const [i,b] of header.entries()){expect(b.width).toBeGreaterThanOrEqual(44);expect(b.height).toBeGreaterThanOrEqual(44);expect(Math.abs(b.y-header[0].y)).toBeLessThan(1);if(i)expect(b.x).toBeGreaterThanOrEqual(header[i-1].x+header[i-1].width);}
  await openSettings(page);const dialog=page.locator('#doku-settings'),box=(await dialog.boundingBox())!;
  expect(box.x).toBeGreaterThanOrEqual(0);expect(box.y).toBeGreaterThanOrEqual(0);expect(box.x+box.width).toBeLessThanOrEqual(viewport.width+1);expect(box.y+box.height).toBeLessThanOrEqual(viewport.height+1);
  expect(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true);
  if(viewport.width>=1024)expect(await dialog.evaluate(el=>el.scrollHeight<=el.clientHeight+1)).toBe(true);
  for(const b of await page.locator('#doku-settings [aria-pressed]').all()){const r=(await b.boundingBox())!;expect(r.width).toBeGreaterThanOrEqual(44);expect(r.height).toBeGreaterThanOrEqual(44);}
  for(let i=0;i<15;i++){await page.keyboard.press('Tab');expect(await page.evaluate(()=>!!document.activeElement?.closest('#doku-settings'))).toBe(true);}
  await page.locator('#doku-settings-close').click();await expect(dialog).toBeHidden();await expect(page.locator('#doku-settings-open')).toBeFocused();await expect(page.locator('#jackdoku-shell')).toHaveAttribute('data-state','playing');
 }
 await page.setViewportSize(info.project.use.viewport!);await openSettings(page);await page.screenshot({path:info.outputPath('jackdoku-settings-responsive.png')});await closeSettings(page);
 await page.screenshot({path:info.outputPath('jackdoku-uncluttered-play.png')});
 if(info.project.name==='desktop'){
  await page.locator('[data-doku-fullscreen]').click();await expect.poll(()=>page.evaluate(()=>document.fullscreenElement?.id)).toBe('jackdoku-shell');
  if(await page.locator('#doku-overlay').isVisible())await page.locator('#doku-start').click();await openSettings(page);await page.locator('#doku-settings-close').click();await expect.poll(()=>page.evaluate(()=>document.fullscreenElement?.id)).toBe('jackdoku-shell');
 }
});

test('new JackDoku defaults are colours, round stones and marble; saved choices survive until reset',async({page})=>{
 await page.goto(route);await start(page);
 const shell=page.locator('#jackdoku-shell');
 const defaults=async()=>{
  await expect(shell).toHaveAttribute('data-mode','colors');
  await expect(shell).toHaveAttribute('data-piece-style','round');
  await expect(shell).toHaveAttribute('data-board-material','marble');
 };
 await defaults();await openSettings(page);
 for(const selector of ['[data-doku-mode=colors]','[data-doku-piece-style=round]','[data-doku-board-material=marble]'])await expect(page.locator(selector)).toHaveAttribute('aria-pressed','true');
 await closeSettings(page);
 await setDisplay(page,'symbols');await setPieceStyle(page,'ceramic');await setBoardMaterial(page,'wood');
 await page.reload();await acknowledge(page);
 await expect(shell).toHaveAttribute('data-mode','symbols');await expect(shell).toHaveAttribute('data-piece-style','ceramic');await expect(shell).toHaveAttribute('data-board-material','wood');
 await page.locator('#doku-clear').click();await page.locator('#doku-replace-confirm').click();await defaults();
 await page.reload();await acknowledge(page);await defaults();
});
