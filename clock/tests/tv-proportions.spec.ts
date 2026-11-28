import {test,expect} from '@playwright/test';
import {receiverDisplayKey} from '../src/scripts/tv-receiver-storage';

const snapshot={version:1,language:'de',settings:{view:'analog',analogReadout:'off',binaryReadout:'off',orbitReadout:'off',sundialReadout:'flip',analogDesign:'standard',background:'mountains',animateBackground:false,hemisphere:'north',transparency:35,date:'long',dateView:'calendarDate',calendarWeek:true,format:'medium',hourCycle:'24',zone:'Europe/Berlin',seconds:true,numbers:true,smooth:true},appearance:{palette:'green',style:'technical',theme:'light',fontSize:'3'}};

for(const viewport of [{width:640,height:480},{width:960,height:540},{width:1280,height:720},{width:1920,height:1080}])test(`stream keeps the dial dominant at ${viewport.width}x${viewport.height}, even with overscan correction`,async({page})=>{
 await page.setViewportSize(viewport);
 await page.route('**/api/v1/tv/**',route=>route.fulfill({status:503,json:{error:'offline'}}));
 await page.goto('/en/stream/');
 for(const [view,selector,readout] of [['analog','#analog-clock','off'],['orbit','#orbit-clock','off'],['orbit','#orbit-clock','flip'],['sundial','#sundial-view','flip'],['binary','#binary-clock','off'],['binaryFlip','#binary-clock','flip']]){
  let ratio=0;
  for(const displayScale of [100,60]){
   await page.evaluate(({key,snapshot})=>localStorage.setItem(key,JSON.stringify(snapshot)),{key:receiverDisplayKey,snapshot:{...snapshot,displayScale,settings:{...snapshot.settings,view,orbitReadout:readout}}});
   await page.reload();await expect(page.locator('body')).toHaveClass(/tv-ready/);
   await expect(page.locator('.clock-display')).toHaveAttribute('data-view',view);
   await expect(page.locator('html')).toHaveAttribute('data-font-size','3');
   await expect(page.locator('.clock-display')).toHaveCSS('transform',`matrix(${displayScale/100}, 0, 0, ${displayScale/100}, 0, 0)`);
   await expect.poll(async()=>{const d=await page.locator(selector).boundingBox(),c=await page.locator('.date-calendar').boundingBox();return c!.width/d!.width;}).toBeLessThan(.6);
   const dial=(await page.locator(selector).boundingBox())!,calendar=(await page.locator('.date-calendar').boundingBox())!;
   const current=calendar.width/dial.width;
   expect(current,view).toBeLessThan(.6);expect(calendar.height/dial.height,view).toBeLessThan(.7);
   expect(dial.x+dial.width,view).toBeLessThan(calendar.x);
   expect(Math.abs(dial.y+dial.height/2-viewport.height/2),view).toBeLessThan(readout==='off'?2:60);
   if(displayScale===100)ratio=current;else expect(current).toBeCloseTo(ratio,2);
   for(const box of [dial,calendar]){
    expect(box.x).toBeGreaterThanOrEqual(0);expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.x+box.width).toBeLessThanOrEqual(viewport.width+1);
    expect(box.y+box.height).toBeLessThanOrEqual(viewport.height+1);
   }
   const card=(await page.locator('.clock-card').boundingBox())!;
   expect(card.width).toBe(viewport.width);expect(card.height).toBe(viewport.height);
  }
 }
});
