import {test,expect} from './fixtures';
type TouchType='touchStart'|'touchEnd'|'touchMove'|'touchCancel';
test.beforeEach(async({page},info)=>{test.skip(info.project.name!=='mobile','The thumb pad is shown on touch devices.');await page.route('**/api/v1/games/racer/**',r=>r.fulfill({json:{ticket:'t'.repeat(64),entries:[],ownRun:null}}));});

test('captured touchpad supports diagonals, multiple fingers, cancellation and reset without sticky input',async({page,context})=>{
 await page.goto('/de/jacktools-racer-modes/');
 await page.evaluate(async()=>{
  const path='/src/lib/race-touchpad.ts',lib=await import(path);
  document.body.innerHTML='<div id="pad" style="position:fixed;left:40px;top:80px;width:200px;height:200px;touch-action:none"></div>';
  const surface=document.querySelector<HTMLElement>('#pad')!;surface.addEventListener('pointerdown',e=>surface.dataset.pointer=String(e.pointerId));
  const state={enabled:true,pad:lib.createRaceTouchpad(surface,()=>state.enabled)};(window as any).__touch=state;
 });
 const cdp=await context.newCDPSession(page),pad=page.locator('#pad');
 const send=(type:TouchType,points:{x:number;y:number;id:number}[])=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points});
 const read=()=>page.evaluate(()=>(window as any).__touch.pad.read());
 await send('touchStart',[{x:140,y:180,id:1}]);await expect(pad).toHaveAttribute('data-active','true');expect((await read()).throttle).toBe(0);
 await send('touchMove',[{x:15,y:55,id:1}]);await expect(pad).toHaveAttribute('data-steer','-1');await expect(pad).toHaveAttribute('data-throttle','1');
 expect(await pad.evaluate(el=>parseFloat((el as HTMLElement).style.getPropertyValue('--thumb-x')))).toBeLessThan(-100);
 await send('touchStart',[{x:15,y:55,id:1},{x:235,y:275,id:2}]);await expect(pad).toHaveAttribute('data-throttle','1');
 await send('touchMove',[{x:15,y:55,id:1},{x:140,y:275,id:2}]);await expect(pad).toHaveAttribute('data-steer','-1');
 await send('touchEnd',[{x:140,y:275,id:2}]);await expect(pad).toHaveAttribute('data-active','true');
 await send('touchMove',[{x:365,y:310,id:1}]);await expect(pad).toHaveAttribute('data-steer','1');await expect(pad).toHaveAttribute('data-braking','1');await expect(pad).toHaveAttribute('data-throttle','0');
 await send('touchCancel',[]);await expect(pad).toHaveAttribute('data-active','false');expect(await read()).toBe(null);
 for(const reason of ['disabled','blur','resize','lostcapture','pendingcapture']){
  await send('touchStart',[{x:140,y:85,id:1}]);await expect(pad).toHaveAttribute('data-active','true');
  if(reason==='lostcapture')await send('touchMove',[{x:141,y:86,id:1}]);
  await pad.evaluate((el,reason)=>{
   if(reason==='disabled'){(window as any).__touch.enabled=false;(window as any).__touch.pad.read();}
   else if(reason==='lostcapture'||reason==='pendingcapture'){el.releasePointerCapture(Number((el as HTMLElement).dataset.pointer));if(reason==='pendingcapture')(window as any).__touch.pad.read();}
   else window.dispatchEvent(new Event(reason));
  },reason);
  if(reason==='lostcapture')await send('touchMove',[{x:143,y:87,id:1}]);
  await expect(pad).toHaveAttribute('data-active','false');await expect(pad).toHaveAttribute('data-throttle','0');expect(await read()).toBe(null);
  await send('touchEnd',[]);await page.evaluate(()=>(window as any).__touch.enabled=true);
 }
 await page.evaluate(()=>(window as any).__touch.pad.dispose());await send('touchStart',[{x:140,y:85,id:1}]);expect(await read()).toBe(null);await send('touchEnd',[]);
});

for(const [route,prefix,vehicle] of [['jacktools-racer','race','future-bike'],['jacktools-racer-circuit','circuit','future-racer'],['jacktools-racer-speedway','circuit','future-bike']])test(route+': thumb pad really accelerates, steers and brakes, and pause clears it',async({page,context},info)=>{
 test.setTimeout(180000);const errors:string[]=[];page.on('pageerror',error=>errors.push(error.message));
 await page.addInitScript(vehicle=>localStorage.setItem('jacktools-racer-vehicle-v1',vehicle),vehicle);
 await page.goto('/de/'+route+'/');const shell=page.locator('#'+prefix+'-shell'),pad=page.locator('[data-race-touchpad]');
 await expect(shell).toHaveAttribute('data-state','ready',{timeout:60000});await expect(pad).toBeHidden();
 await page.locator('#'+prefix+'-start').click();await expect(shell).toHaveAttribute('data-state','running',{timeout:30000});
 await expect(pad).toBeVisible();await pad.scrollIntoViewIfNeeded();const bounds=(await pad.boundingBox())!;
 const stageBounds=(await page.locator('#'+prefix+'-stage').boundingBox())!;
 expect(bounds.width).toBeGreaterThanOrEqual(223);expect(bounds.height).toBeGreaterThanOrEqual(199);
 expect(Math.abs(bounds.x+bounds.width/2-stageBounds.x-stageBounds.width/2)).toBeLessThan(1);
 expect(stageBounds.y+stageBounds.height-bounds.y-bounds.height).toBeLessThanOrEqual(20);
 const cdp=await context.newCDPSession(page);
 const send=(type:TouchType,x=.5,y=.5)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'||type==='touchCancel'?[]:[{x:bounds.x+bounds.width*x,y:bounds.y+bounds.height*y,id:1}]});
 const speed=async()=>Number((await page.locator('#'+prefix+'-speed').textContent())!.replace(/[^\d.]/g,''));
 await send('touchStart',.5,.08);await expect(pad).toHaveAttribute('data-throttle','1');
 await expect.poll(speed,{timeout:25000}).toBeGreaterThan(25);
 await send('touchMove',-.08,.08);await expect(pad).toHaveAttribute('data-steer','-1');await expect(pad).toHaveAttribute('data-throttle','1');
 await page.locator('#'+prefix+'-stage').screenshot({path:info.outputPath(route+'-touchpad.png')});
 const before=await speed();await send('touchMove',1.08,.92);await expect(pad).toHaveAttribute('data-steer','1');await expect(pad).toHaveAttribute('data-braking','1');
 await expect.poll(speed,{timeout:15000}).toBeLessThan(before);await send('touchEnd');
 await expect(pad).toHaveAttribute('data-active','false');await expect(pad).toHaveAttribute('data-throttle','0');
 await send('touchStart',.5,.08);await expect(pad).toHaveAttribute('data-active','true');
 await page.keyboard.press('Space');await expect(shell).toHaveAttribute('data-state','paused');await expect(pad).toBeHidden();await expect(pad).toHaveAttribute('data-throttle','0');
 // Cancel the held CDP contact: touchEnd on the newly revealed menu can
 // synthesize a click on its resume button after capture was released.
 await send('touchCancel');await page.locator('#'+prefix+'-start').click();await expect(shell).toHaveAttribute('data-state','countdown');
 await expect(pad).toHaveAttribute('data-active','false');await expect(pad).toHaveAttribute('data-braking','0');
 await expect(shell).toHaveAttribute('data-state','running',{timeout:30000});await page.keyboard.press('Space');
 expect(errors).toEqual([]);
});
