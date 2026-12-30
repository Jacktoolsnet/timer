import {test,expect,type Page} from '@playwright/test';
import {createRun,serialize,RUN_KEY,ACK_KEY,ACK_VERSION} from '../src/lib/jackdoku-engine';

// Desktop is deliberately a hybrid laptop: a normal desktop layout WITH touch.
test.use({hasTouch:true});
test.beforeEach(async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.route('**/*',r=>['127.0.0.1','localhost'].includes(new URL(r.request().url()).hostname)?r.continue():r.abort());
});
async function open(page:Page,sound=false){
 const run=createRun('hard',4371);
 await page.addInitScript(({raw,key,ack,version,sound})=>{
  if(!localStorage.getItem(key))localStorage.setItem(key,raw);
  localStorage.setItem(ack,version);
  if(!localStorage.getItem('jacktools.jackdoku.settings.v1'))localStorage.setItem('jacktools.jackdoku.settings.v1',JSON.stringify({mode:'colors',sound,music:false}));
 },{raw:serialize(run),key:RUN_KEY,ack:ACK_KEY,version:ACK_VERSION,sound});
 await page.goto('/de/jackdoku/');await page.locator('#doku-start').click();
 await expect(page.locator('#jackdoku-shell')).toHaveAttribute('data-state','playing');
 return run;
}
const saved=(page:Page)=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)!),RUN_KEY);

test('one real touch per field and colour works repeatedly, without rebuilding unchanged stones',async({page})=>{
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));const run=await open(page);
 const holes=run.givens.flatMap((v,i)=>v?[]:[i]).slice(0,12);
 await page.locator('#doku-keypad [data-value="1"] .doku-color').evaluate(el=>(window as any).__stone=el);
 for(const i of holes){
  const cell=page.locator(`[data-cell="${i}"]`);await cell.tap();await expect(cell).toHaveAttribute('aria-selected','true');
  expect(await page.locator('#doku-keypad [data-value="1"] .doku-color').evaluate(el=>el===(window as any).__stone)).toBe(true);
  await page.locator(`#doku-keypad [data-value="${run.solution[i]}"]`).tap();await expect(cell).toHaveAttribute('data-value',String(run.solution[i]));
 }
 expect((await saved(page)).history).toHaveLength(holes.length);
 const filled=page.locator(`[data-cell="${holes[0]}"]`);await filled.evaluate(el=>(window as any).__placedStone=el.querySelector('.doku-color'));
 await page.locator(`[data-cell="${holes[1]}"]`).tap();await filled.tap();
 expect(await filled.evaluate(el=>el.querySelector('.doku-color')===(window as any).__placedStone)).toBe(true);
 expect(errors).toEqual([]);
});

test('a touch note is toggled once, while keyboard and immediate mouse input still work',async({page})=>{
 const run=await open(page),holes=run.givens.flatMap((v,i)=>v?[]:[i]),cell=page.locator(`[data-cell="${holes[0]}"]`),key=page.locator('#doku-keypad [data-value="1"]');
 await cell.tap();await page.locator('#doku-notes').click();
 await key.tap();expect((await saved(page)).notes[holes[0]]).toBe(1);expect((await saved(page)).history).toHaveLength(1);
 await key.tap();expect((await saved(page)).notes[holes[0]]).toBe(0);expect((await saved(page)).history).toHaveLength(2);
 // Switching straight from touch to a mouse must not be mistaken for a ghost click.
 await key.click();expect((await saved(page)).notes[holes[0]]).toBe(1);expect((await saved(page)).history).toHaveLength(3);
 await key.focus();await page.keyboard.press('Enter');expect((await saved(page)).notes[holes[0]]).toBe(0);
 await page.locator('#doku-notes').click();await page.locator(`[data-cell="${holes[1]}"]`).tap();await page.keyboard.press(String(run.solution[holes[1]]));
 await expect(page.locator(`[data-cell="${holes[1]}"]`)).toHaveAttribute('data-value',String(run.solution[holes[1]]));
});

test('pen/touch release works without a click and ignores ghost clicks, drags and cancellations',async({page})=>{
 const run=await open(page),holes=run.givens.flatMap((v,i)=>v?[]:[i]);
 const send=async(i:number,kind:'touch'|'pen',cancel=false,drag=false)=>{
  const cell=page.locator(`[data-cell="${i}"]`),box=(await cell.boundingBox())!,x=box.x+box.width/2,y=box.y+box.height/2;
  const event={pointerId:72,pointerType:kind,isPrimary:true,button:0,clientX:x,clientY:y};
  await cell.dispatchEvent('pointerdown',event);
  if(drag)await cell.dispatchEvent('pointermove',{...event,clientX:x+25});
  await cell.dispatchEvent(cancel?'pointercancel':'pointerup',event);
  return cell;
 };
 const first=await send(holes[1],'pen');await expect(first).toHaveAttribute('aria-selected','true');
 await send(holes[2],'touch',true);await expect(first).toHaveAttribute('aria-selected','true');
 await send(holes[3],'touch',false,true);await expect(first).toHaveAttribute('aria-selected','true');
 await page.locator('#doku-notes').click();const key=page.locator('#doku-keypad [data-value="2"]'),box=(await key.boundingBox())!;
 const event={pointerId:73,pointerType:'touch',isPrimary:true,button:0,clientX:box.x+box.width/2,clientY:box.y+box.height/2};
 await key.dispatchEvent('pointerdown',event);await key.dispatchEvent('pointerup',event);expect((await saved(page)).notes[holes[1]]).toBe(2);
 await key.dispatchEvent('click',{detail:1});expect((await saved(page)).notes[holes[1]]).toBe(2);expect((await saved(page)).history).toHaveLength(1);
 await page.locator('#doku-pause').click();await send(holes[4],'touch');expect((await saved(page)).history).toHaveLength(1);
});

test('scrolling across a colour key does not enter a value',async({page,context})=>{
 const run=await open(page);await page.setViewportSize({width:390,height:600});
 const hole=run.givens.findIndex(v=>!v);await page.locator(`[data-cell="${hole}"]`).tap();
 const key=page.locator('#doku-keypad [data-value="1"]');await key.scrollIntoViewIfNeeded();
 const b=(await key.boundingBox())!,x=b.x+b.width/2,y=b.y+b.height/2;
 const cdp=await context.newCDPSession(page);
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
 for(let offset=10;offset<=70;offset+=10)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-offset}]});
 await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 expect((await saved(page)).values).toEqual(run.values);expect((await saved(page)).history).toHaveLength(0);
 await cdp.detach();
});

test('each field tap has one audible selection cue, including repeat taps, and respects sound off',async({page})=>{
 await page.addInitScript(()=>{
  const Native=window.AudioContext;(window as any).__selectVoices=0;
  window.AudioContext=class extends Native {createOscillator(){(window as any).__selectVoices++;return super.createOscillator();}};
 });
 const run=await open(page,true),holes=run.givens.flatMap((v,i)=>v?[]:[i]),count=()=>page.evaluate(()=>(window as any).__selectVoices);
 expect(await count()).toBe(0);
 const cell=page.locator(`[data-cell="${holes[1]}"]`);
 await cell.tap();await expect.poll(count).toBe(1);await page.waitForTimeout(90);
 await cell.tap();await expect.poll(count).toBe(2);await page.waitForTimeout(90);
 await page.locator('#doku-settings-open').click();await page.locator('#doku-settings-sound').uncheck();await page.locator('#doku-settings-done').click();
 await page.locator(`[data-cell="${holes[2]}"]`).tap();expect(await count()).toBe(2);await expect(page.locator('#jackdoku-shell')).toHaveAttribute('data-sound','false');
});
