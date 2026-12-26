import {test,expect,type Page} from '@playwright/test';
import {newRobby,robbyLevelRows,robbyTile,robbyGateOpen,robbyTransportTarget,ROBBY_DELTAS,stepRobby,type Direction} from '../src/lib/robby-engine';
import {robbyCellBox} from '../src/lib/robby-tap';
import {robbyCampaignCopy} from '../src/lib/robby-campaign-copy';

test.beforeEach(async({page},info)=>{
 if(info.project.name==='desktop')await page.setViewportSize({width:1024,height:700});
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.route('**/*',r=>['127.0.0.1','localhost'].includes(new URL(r.request().url()).hostname)?r.continue():r.abort());
 await page.route('**/api/v1/games/robby/**',r=>r.fulfill({status:503,contentType:'application/json',body:'{"error":"offline"}'}));
});
async function open(page:Page,level:number,lang:'de'|'en'='de'){
 await page.goto(`/${lang}/jacktools-robby-quest/`);const shell=page.locator('#robby-shell');
 await expect(shell).toHaveAttribute('data-state','ready',{timeout:45000});
 for(const input of await page.locator('#robby-entry input').all())await input.check();await page.locator('#robby-entry-confirm').click();
 await page.locator('#robby-sound').uncheck();await page.locator('#robby-music').uncheck();
 await page.locator('#robby-level-open').click();
 for(let i=50;i<60;i++)await expect(page.locator(`[data-robby-level="${i}"]`)).toContainText(robbyCampaignCopy(lang).titles[i]);
 await page.locator(`[data-robby-level="${level-1}"]`).click();await expect(shell).toHaveAttribute('data-state','countdown');
 await expect(shell).toHaveAttribute('data-state','playing',{timeout:60000});return shell;
}
async function tap(page:Page,x:number,y:number){
 const canvas=page.locator('#robby-canvas');await canvas.scrollIntoViewIfNeeded();const r=(await canvas.boundingBox())!,b=robbyCellBox(r.width,r.height,{width:16,height:11},{x,y});
 await page.touchscreen.tap(r.x+b.left+b.width/2,r.y+b.top+b.height/2);
}
/** A short real-input route to 51's resident dock; no runtime state injection. */
function residentPlan(){
 const g=newRobby(robbyLevelRows(50)),plan:{d:Direction;x:number;y:number}[]=[];
 for(const target of [{x:11,y:5},{x:11,y:4},{x:11,y:3},{x:9,y:3}]){
  for(let tries=0;(g.player.x!==target.x||g.player.y!==target.y)&&tries<100;tries++){
   const q=[{...g.player,path:[] as Direction[]}],seen=new Set<string>();let path:Direction[]|undefined;
   for(let i=0;i<q.length;i++){
    const p=q[i],key=p.x+','+p.y;if(seen.has(key))continue;seen.add(key);
    if(p.x===target.x&&p.y===target.y){path=p.path;break;}
    for(const [d,[dx,dy]] of Object.entries(ROBBY_DELTAS) as [Direction,readonly[number,number]][]){
     const x=p.x+dx,y=p.y+dy,t=robbyTile(g,x,y);
     if(['wall','brick','magnet','fragile','exit'].includes(t)||t==='gate'&&!robbyGateOpen(g,x,y)||g.objects.some(o=>o.x===x&&(o.y===y||o.y===y-1)))continue;
     const to=robbyTransportTarget(g,x,y)??{x,y};q.push({...to,path:[...p.path,d]});
    }
   }
   if(!path?.length)throw new Error('No resident route');stepRobby(g,path[0]);plan.push({d:path[0],...g.player});
  }
 }
 stepRobby(g,'right');plan.push({d:'right',...g.player});return plan;
}

test('51: current chapter copy, real resident unloading and stable desktop/touch rendering',async({page},info)=>{
 test.setTimeout(300000);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));const shell=await open(page,51);
 await expect(shell).toHaveAttribute('data-crates','5');await expect(shell).toHaveAttribute('data-bombs','1');await expect(shell).toHaveAttribute('data-transport-pads','4');
 const keys:Record<Direction,string>={left:'ArrowLeft',right:'ArrowRight',up:'ArrowUp',down:'ArrowDown'};
 const deltas=ROBBY_DELTAS;
 for(const s of residentPlan()){
  await expect(shell).toHaveAttribute('data-state','playing',{timeout:30000});
  if(info.project.name==='mobile'){
   const x=Number(await shell.getAttribute('data-x')),y=Number(await shell.getAttribute('data-y'));await tap(page,x+deltas[s.d][0],y+deltas[s.d][1]);
  }else await page.keyboard.press(keys[s.d]);
  await expect(shell).toHaveAttribute('data-x',String(s.x),{timeout:15000});await expect(shell).toHaveAttribute('data-y',String(s.y),{timeout:15000});
 }
 await expect(shell).toHaveAttribute('data-x','10');await expect(shell).toHaveAttribute('data-y','3');
 await page.keyboard.press('KeyP');await expect(shell).toHaveAttribute('data-state','paused');
 await expect(page.locator('#robby-level-title')).toContainText(robbyCampaignCopy('de').titles[50]);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.locator('#robby-stage').screenshot({path:info.outputPath('51-resident-unloaded.png')});expect(errors).toEqual([]);
});

test('60: eight-weight finale opens directly with countdown, English hints and fullscreen menu',async({page},info)=>{
 test.setTimeout(150000);const shell=await open(page,60,'en');
 await expect(shell).toHaveAttribute('data-crates','8');await expect(shell).toHaveAttribute('data-transport-pads','6');
 if(info.project.name==='mobile')await tap(page,1,8);else await page.keyboard.press('ArrowUp');
 await expect(shell).toHaveAttribute('data-y','8');await page.keyboard.press('KeyP');await expect(shell).toHaveAttribute('data-state','paused');
 await expect(page.locator('#robby-level-title')).toContainText(robbyCampaignCopy('en').titles[59]);
 if(info.project.name==='desktop'){
  await page.locator('.robby-hud-actions .robby-fullscreen').click();await expect.poll(()=>page.evaluate(()=>document.fullscreenElement?.id)).toBe('robby-shell');
  expect(await shell.evaluate(el=>el.scrollHeight<=el.clientHeight+1)).toBe(true);
 }
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.locator('#robby-stage').screenshot({path:info.outputPath('60-eight-weight-finale.png')});
});
