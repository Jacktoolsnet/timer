import {withGameSettings} from './game-settings';
import {test,expect} from './fixtures';
const KEY='jacktools-racer-driving-mode-v1';
test('screen controls support two fingers, release, mode changes, storage failure and neutral resets',async({page,context},info)=>{
 test.skip(info.project.name!=='mobile');
 await page.goto('/en/jacktools-racer-modes/');
 await page.evaluate(async()=>{
  const path='/src/lib/race-driving-input.ts',lib=await import(path);
  document.body.innerHTML=`<div id="shell"><button data-driving-mode-choice="keys">Keys</button><button data-driving-mode-choice="touchpad">Pad</button><div data-race-touchpad style="position:fixed;left:40px;top:160px;width:200px;height:200px;touch-action:none"></div><div data-race-keypad><button data-drive="gas" style="position:fixed;left:270px;top:160px;width:60px;height:60px;touch-action:none">Gas</button><button data-drive="left" style="position:fixed;left:270px;top:240px;width:60px;height:60px;touch-action:none">Left</button><button data-drive="right" style="position:fixed;left:330px;top:240px;width:60px;height:60px;touch-action:none">Right</button><button data-drive="brake" style="position:fixed;left:330px;top:160px;width:60px;height:60px;touch-action:none">Brake</button></div></div>`;
  Object.defineProperty(window,'localStorage',{configurable:true,get(){throw new Error('Storage disabled');}});
  const state={enabled:true,input:lib.createRaceDrivingInput(document.querySelector('#shell'),()=>state.enabled)};(window as any).__driving=state;
 });
 const shell=page.locator('#shell');await expect(shell).toHaveAttribute('data-driving-mode','touchpad');
 await page.locator('[data-driving-mode-choice=keys]').click();await expect(shell).toHaveAttribute('data-driving-mode','keys');
 const cdp=await context.newCDPSession(page),gas={x:300,y:190,id:1},left={x:300,y:270,id:2};
 const send=(type:string,touchPoints:typeof gas[])=>cdp.send('Input.dispatchTouchEvent',{type:type as 'touchStart',touchPoints});
 const read=()=>page.evaluate(()=>(window as any).__driving.input.read());
 await send('touchStart',[gas]);await send('touchStart',[gas,left]);let value=await read();expect(value.throttle).toBe(1);expect(value.steer).toBe(-1);
 await send('touchEnd',[left]);value=await read();expect(value.throttle).toBe(1);expect(value.steer).toBe(0);
 await page.locator('[data-driving-mode-choice=touchpad]').evaluate((b:HTMLButtonElement)=>b.click());expect(await read()).toBe(null);await expect(page.locator('[data-drive=gas]')).toHaveAttribute('data-pressed','false');await send('touchCancel',[]);
 await page.locator('[data-driving-mode-choice=keys]').click();
 for(const reason of ['disabled','blur','resize','lostcapture']){
  await send('touchStart',[gas]);expect((await read()).throttle).toBe(1);
  if(reason==='lostcapture')await send('touchMove',[{...gas,x:301}]);
  await page.evaluate(reason=>{
   const state=(window as any).__driving;
   if(reason==='disabled'){state.enabled=false;state.input.read();}
   else if(reason==='lostcapture'){const b=document.querySelector('[data-drive=gas]')!;for(let id=1;id<10;id++)if(b.hasPointerCapture(id))b.releasePointerCapture(id);}
   else window.dispatchEvent(new Event(reason));
  },reason);
  expect(await read()).toBe(null);await send('touchCancel',[]);await page.evaluate(()=>(window as any).__driving.enabled=true);
 }
 await page.evaluate(()=>(window as any).__driving.input.dispose());await send('touchStart',[gas]);expect(await read()).toBe(null);await send('touchCancel',[]);
});

for(const [route,prefix] of [['jacktools-racer','race'],['jacktools-racer-circuit','circuit'],['jacktools-racer-speedway','circuit']])test(route+': chooses the device default and supports an explicit other control mode',async({page,context},info)=>{
 test.setTimeout(180000);const mobile=info.project.name==='mobile';const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/api/v1/games/racer/**',r=>r.fulfill({json:{ticket:'t'.repeat(64),entries:[],ownRun:null}}));
 await page.goto('/de/'+route+'/');const shell=page.locator('#'+prefix+'-shell');await expect(shell).toHaveAttribute('data-state','ready',{timeout:60000});
 await expect(shell).toHaveAttribute('data-driving-mode',mobile?'touchpad':'keys');
 const keys=page.locator('[data-driving-mode-choice=keys]'),padChoice=page.locator('[data-driving-mode-choice=touchpad]');
 await expect(mobile?padChoice:keys).toHaveAttribute('aria-pressed','true');await withGameSettings(page,async()=>{await (mobile?keys:padChoice).click();});
 await expect(shell).toHaveAttribute('data-driving-mode',mobile?'keys':'touchpad');
 expect(await page.evaluate(k=>localStorage.getItem(k),KEY)).toBe(mobile?'keys':'touchpad');
 await page.locator('#'+prefix+'-start').click();await expect(shell).toHaveAttribute('data-state','running',{timeout:30000});
 const pad=page.locator('[data-race-touchpad]'),keypad=page.locator('[data-race-keypad]');
 if(mobile){
  await expect(pad).toBeHidden();await expect(keypad).toBeVisible();
  const gas=page.locator('[data-drive=gas]'),left=page.locator('[data-drive=left]');const g=(await gas.boundingBox())!,l=(await left.boundingBox())!;
  for(const key of await page.locator('[data-drive]').all()){const r=(await key.boundingBox())!;expect(r.width).toBeGreaterThanOrEqual(64);expect(r.height).toBeGreaterThanOrEqual(64);}
  const cdp=await context.newCDPSession(page),gPoint={x:g.x+g.width/2,y:g.y+g.height/2,id:1},lPoint={x:l.x+l.width/2,y:l.y+l.height/2,id:2};
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[gPoint]});
  await expect.poll(async()=>Number((await page.locator('#'+prefix+'-speed').textContent())!.replace(/[^\d.]/g,'')),{timeout:25000}).toBeGreaterThan(25);
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[gPoint,lPoint]});await expect(left).toHaveAttribute('data-pressed','true');await expect(gas).toHaveAttribute('data-pressed','true');
  await page.locator('#'+prefix+'-stage').screenshot({path:info.outputPath(route+'-arrow-controls.png')});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});await expect(gas).toHaveAttribute('data-pressed','false');
 }else{await expect(pad).toBeVisible();await expect(keypad).toBeHidden();await page.locator('#'+prefix+'-stage').focus();await page.keyboard.down('ArrowUp');await expect.poll(async()=>Number(await page.locator('#'+prefix+'-speed').textContent()),{timeout:25000}).toBeGreaterThan(25);await page.keyboard.up('ArrowUp');}
 // The selected layout is retained while physical inputs hide it.
 await page.locator('#'+prefix+'-stage').focus();await page.keyboard.press('ArrowUp');
 await expect(shell).toHaveAttribute('data-driving-source','keyboard');await expect(pad).toBeHidden();await expect(keypad).toBeHidden();
 const screen=async()=>{
  await page.locator('#'+prefix+'-stage').dispatchEvent('pointerdown',{pointerType:'touch',pointerId:91,button:0});
  await expect(shell).toHaveAttribute('data-driving-source','screen');await expect(mobile?keypad:pad).toBeVisible();
 };
 await screen();
 // A neutral connected controller must not hide touch controls. The real gamepad
 // reader still performs dead-zone filtering and neutral arming in both modes.
 await page.evaluate(()=>{
  const w=window as any;w.__pad={index:0,connected:true,mapping:'standard',axes:[0,0],buttons:Array.from({length:16},()=>({value:0,pressed:false}))};w.__padPolls=0;
  Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>{w.__padPolls++;return [w.__pad];}});
 });
 await expect.poll(()=>page.evaluate(()=>(window as any).__padPolls)).toBeGreaterThan(2);
 await expect(shell).toHaveAttribute('data-driving-source','screen');
 await page.evaluate(()=>(window as any).__pad.buttons[7]={value:.8,pressed:true});
 await expect(shell).toHaveAttribute('data-driving-source','gamepad');await expect(pad).toBeHidden();await expect(keypad).toBeHidden();
 await screen(); // A held trigger must not repeatedly steal the display back.
 const polls=await page.evaluate(()=>(window as any).__padPolls);
 await expect.poll(()=>page.evaluate(()=>(window as any).__padPolls)).toBeGreaterThan(polls+2);
 await expect(shell).toHaveAttribute('data-driving-source','screen');
 await page.evaluate(()=>(window as any).__pad.axes[0]=-.7);
 await expect(shell).toHaveAttribute('data-driving-source','gamepad');
 await page.evaluate(()=>(window as any).__pad.connected=false);
 await expect(shell).toHaveAttribute('data-state','paused');await expect(shell).toHaveAttribute('data-driving-source','screen');
 await page.locator('#'+prefix+'-start').click();await expect(shell).toHaveAttribute('data-state','running',{timeout:30000});
 await page.keyboard.press('Space');await expect(shell).toHaveAttribute('data-state','paused');await expect(pad).toBeHidden();await expect(keypad).toBeHidden();
 await page.reload();await expect(shell).toHaveAttribute('data-state','ready',{timeout:60000});await expect(shell).toHaveAttribute('data-driving-mode',mobile?'keys':'touchpad');
 expect(errors).toEqual([]);
});
