import {clickGameSetting,closeGameSettings,toggleGameSettings} from './game-settings';
import {test,expect} from './fixtures';
type MockPad={index:number;connected:boolean;mapping:string;axes:number[];buttons:{value:number;pressed:boolean;touched:boolean}[]};
type PadWindow=Window&{mockRacePad:MockPad};
test('standard gamepad drives with analog triggers, pauses once per press and safely disconnects',async({page},info)=>{
 test.skip(info.project.name==='mobile','Controller integration is tested on desktop; touch regression is covered by site.spec.');test.setTimeout(150000);
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{
  const pad={index:0,connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({value:0,pressed:false,touched:false}))};
  (window as unknown as PadWindow).mockRacePad=pad;
  Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>pad.connected?[pad]:[]});
 });
 const press=async(index:number,value:number)=>page.evaluate(({index,value})=>{const p=(window as unknown as PadWindow).mockRacePad;p.buttons[index]={value,pressed:value>.5,touched:value>0};},{index,value});
 await page.goto('/de/jacktools-racer/');const shell=page.locator('#race-shell');
 await expect(shell).toHaveAttribute('data-state','ready',{timeout:30000});
 await expect(page.locator('#race-pad-hint')).toContainText('Gamepad bereit');await expect(page.locator('#race-points')).toHaveText('0');await expect(page.locator('#race-combo')).toHaveText('×1');
 // Isolate analogue steering/trigger integration from lift-off deceleration.
 await toggleGameSettings(page);await clickGameSetting(page,'#race-hold-speed');
 await closeGameSettings(page);await page.locator('#race-start').click();await expect(shell).toHaveAttribute('data-state','running',{timeout:30000});
 await press(7,.55);await expect.poll(async()=>Number(await page.locator('#race-speed').textContent()),{timeout:25000}).toBeGreaterThan(20);await press(7,0);
 await expect.poll(async()=>Number((await page.locator('#race-points').textContent())?.replace(/\D/g,'')||0),{timeout:20000}).toBeGreaterThan(0);
 const before=Number(await shell.getAttribute('data-offset'));
 await page.evaluate(()=>(window as unknown as PadWindow).mockRacePad.axes[0]=.7);
 await expect.poll(async()=>Number(await shell.getAttribute('data-offset')),{timeout:20000}).toBeGreaterThan(before+.2);
 await page.evaluate(()=>(window as unknown as PadWindow).mockRacePad.axes[0]=0);
 await page.locator('#race-stage').screenshot({path:info.outputPath('arcade-driving-hud.png')});
 await press(9,1);await expect(shell).toHaveAttribute('data-state','paused');const points=await page.locator('#race-points').textContent(),time=await shell.getAttribute('data-time-left');
 await page.waitForTimeout(350);await expect(shell).toHaveAttribute('data-state','paused');await expect(shell).toHaveAttribute('data-time-left',time!);await expect(page.locator('#race-points')).toHaveText(points!);
 await press(9,0);await page.waitForTimeout(200);await press(0,1);await expect(shell).toHaveAttribute('data-state','countdown');await press(0,0);await expect(shell).toHaveAttribute('data-state','running',{timeout:30000});
 await page.evaluate(()=>(window as unknown as PadWindow).mockRacePad.connected=false);
 await expect(shell).toHaveAttribute('data-state','paused');await expect(page.locator('#race-overlay-body')).toContainText('Controller getrennt');
 await page.locator('#race-stage').screenshot({path:info.outputPath('arcade-controller-pause.png')});
 await closeGameSettings(page);await page.locator('#race-restart').click();await expect(page.locator('#race-points')).toHaveText('0');await expect(page.locator('#race-combo')).toHaveText('×1');
 expect(await page.evaluate(()=>Object.keys(localStorage).filter(key=>!key.startsWith('jacktools.games.')&&key!=='jacktools.racer.entry-confirmation.v1').length)).toBe(0);expect(errors).toEqual([]);
});
