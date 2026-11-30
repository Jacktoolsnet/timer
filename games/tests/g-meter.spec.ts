import {test,expect} from './fixtures';
test('both cockpit G axes grow from their middle, and LCD tracks signs independently',async({page})=>{
 await page.goto('/en/');
 const result=await page.evaluate(async()=>{
  const carPath='/src/lib/race-car.ts';const {createCarWorkshop}=await import(carPath);
  const driver=createCarWorkshop().cockpit(),screen=driver.group.getObjectByName('steering-speed-display') as any;
  const texture=screen.material.map,canvas=texture.image as HTMLCanvasElement;
  const colors=(vertical=false)=>Array.from({length:9},(_,i)=>(driver.group.getObjectByName((vertical?'cockpit-longitudinal-g-led-':'cockpit-g-led-')+i) as any).material.color.getHexString());
  const snapshots=[];
  for(const [lateral,longitudinal] of [[0,0],[-2,0],[2,0],[0,5],[0,-5],[1,-3],[0,0]]){
   driver.update(60,100,0,true,{longitudinal,lateral,total:Math.hypot(lateral,longitudinal)});
   snapshots.push({horizontal:colors(),vertical:colors(true),image:canvas.toDataURL(),version:texture.version});
  }
  return snapshots;
 });
 const neutral=Array.from({length:9},(_,i)=>i===4?'809aaa':'142333');
 expect(result[0].horizontal).toEqual(neutral);expect(result[0].vertical).toEqual(neutral);
 for(const [snapshot,vertical,sign] of [[1,false,-1],[2,false,1],[3,true,1],[4,true,-1]] as const){
  const item=result[snapshot],bar=vertical?item.vertical:item.horizontal;
  expect(vertical?item.horizontal:item.vertical).toEqual(neutral);
  for(let i=0;i<9;i++)if(i!==4)expect(bar[i]!=='142333').toBe(Math.sign(i-4)===sign);
  expect(item.image).not.toBe(result[snapshot-1].image);expect(item.version).toBeGreaterThan(result[snapshot-1].version);
 }
 expect(result[5].horizontal).not.toEqual(neutral);expect(result[5].vertical).not.toEqual(neutral);
 expect(result[6].horizontal).toEqual(neutral);expect(result[6].vertical).toEqual(neutral);expect(result[6].image).toBe(result[0].image);
});

test('actual driving shows acceleration/braking G, freezes on pause and resets for a new run',async({page},info)=>{
 test.setTimeout(120000);const errors:string[]=[];page.on('pageerror',error=>errors.push(error.message));
 await page.goto('/en/jacktools-racer/');const shell=page.locator('#race-shell'),meter=page.locator('#race-g-force');
 await expect(shell).toHaveAttribute('data-state','ready',{timeout:30000});await expect(meter).toHaveText('0.0');
 await page.locator('#race-start').click();await expect(shell).toHaveAttribute('data-state','running',{timeout:30000});
 await page.keyboard.down('ArrowUp');
 await expect.poll(async()=>Number(await meter.textContent()),{timeout:20000,intervals:[50,100]}).toBeGreaterThan(1);
 await expect.poll(async()=>Number(await page.locator('#race-speed').textContent()),{timeout:30000}).toBeGreaterThan(150);
 await expect.poll(async()=>Number(await page.locator('#race-g-longitudinal').textContent())).toBeGreaterThan(1);
 await page.keyboard.up('ArrowUp');await page.keyboard.down('ArrowDown');
 await expect.poll(async()=>Number(await meter.textContent()),{timeout:15000,intervals:[25,50]}).toBeGreaterThan(3);
 await expect.poll(async()=>Number(await page.locator('#race-g-longitudinal').textContent()),{intervals:[25,50]}).toBeLessThan(-3);
 await page.keyboard.press('Space');await page.keyboard.up('ArrowDown');await expect(shell).toHaveAttribute('data-state','paused');
 const frozen=await meter.textContent();await page.waitForTimeout(250);await expect(meter).toHaveText(frozen!);
 await page.locator('#race-restart').click();await expect(meter).toHaveText('0.0');
 await expect(shell).toHaveAttribute('data-state','running',{timeout:30000});
 await page.keyboard.down('ArrowUp');await expect.poll(async()=>Number(await meter.textContent()),{timeout:15000}).toBeGreaterThan(1);
 await page.locator('#race-stage').screenshot({path:info.outputPath('cockpit-g-meter-acceleration.png')});
 await page.keyboard.up('ArrowUp');expect(errors).toEqual([]);
});
