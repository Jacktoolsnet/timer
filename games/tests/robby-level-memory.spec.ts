import {test,expect,type Page} from '@playwright/test';
import {ROBBY_LAST_LEVEL_KEY} from '../src/lib/robby-storage';

const route='/de/jacktools-robby-quest/';
test.beforeEach(async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.route('**/*',r=>['127.0.0.1','localhost'].includes(new URL(r.request().url()).hostname)?r.continue():r.abort());
 await page.route('**/api/v1/games/robby/**',r=>r.fulfill({status:503,json:{error:'offline'}}));
 // Persistence does not depend on WebGL. Use a lightweight animation loop while
 // keeping the actual controller, engine, menus and navigation under test.
 await page.route('**/src/lib/robby-scene.ts*',r=>r.fulfill({contentType:'text/javascript',body:`
  export function createRobbyScene(){
   let frame=0,active=true;
   return {robotSize:{x:.8,y:.9},draw(){},dispose(){active=false;cancelAnimationFrame(frame);},
    renderer:{setAnimationLoop(callback){
     cancelAnimationFrame(frame);
     const loop=now=>{if(!active)return;callback(now);if(active)frame=requestAnimationFrame(loop);};
     frame=requestAnimationFrame(loop);
    }}};
  }
 `}));
 // Keep completion quick, without changing production controls,
 // persistence, entry confirmations, level selection or automatic transitions.
 await page.route('**/src/lib/robby-engine.ts*',async request=>{
  const response=await request.fetch(),source=await response.text();
  await request.fulfill({response,body:source.replace(/export function robbyLevelRows\(/,'function originalLevelRows(')+'\nexport function robbyLevelRows(){return ["############","#RhhhhhhhhE#","#mmmmmmmmmm#","#mmmmmmmmmm#","############"];}\n'});
 });
});
async function ready(page:Page,level:string){
 const shell=page.locator('#robby-shell');
 await expect(shell).toHaveAttribute('data-state','ready',{timeout:45000});
 await expect(shell).toHaveAttribute('data-level',level);
 await expect(page.locator(`[data-robby-level="${Number(level)-1}"]`)).toHaveAttribute('aria-current','true');
 await expect(page.locator('[data-robby-level][aria-current=true]')).toHaveCount(1);
 await expect(page.locator('#robby-level-title')).toContainText(level.padStart(2,'0')+' / ');
 if(await page.locator('#robby-entry').isVisible()){
  for(const input of await page.locator('#robby-entry input').all())await input.check();
  await page.locator('#robby-entry-confirm').click();
 }
 await page.locator('#robby-sound').uncheck();await page.locator('#robby-music').uncheck();
 return shell;
}
async function choose(page:Page,index:number){
 await page.locator('#robby-level-open').click();
 await page.locator(`[data-robby-level="${index}"]`).click();
 await expect(page.locator('#robby-shell')).toHaveAttribute('data-state','countdown');
}
const stored=(page:Page)=>page.evaluate(key=>localStorage.getItem(key),ROBBY_LAST_LEVEL_KEY);

test('last played level survives reloads and language changes without restoring or auto-starting an attempt',async({page})=>{
 test.setTimeout(150000);
 await page.goto(route);const shell=await ready(page,'1');expect(await stored(page)).toBeNull();
 await choose(page,36);expect(await stored(page)).toBe('37');
 await expect(shell).toHaveAttribute('data-state','playing',{timeout:30000});
 await page.keyboard.press('ArrowRight');await expect(shell).toHaveAttribute('data-moves','1');
 await page.locator('#robby-pause').click();await expect(shell).toHaveAttribute('data-state','paused');
 await page.reload();await ready(page,'37');
 await expect(shell).toHaveAttribute('data-moves','0');await expect(shell).toHaveAttribute('data-hearts','0');
 await page.locator('#robby-level-open').click();await page.locator('#robby-level-back').click();
 expect(await stored(page)).toBe('37');
 await page.locator('#robby-start').click();await expect(shell).toHaveAttribute('data-state','countdown');
 await expect(shell).toHaveAttribute('data-level','37');
 await page.goto('/en/jacktools-robby-quest/');await ready(page,'37');
 await choose(page,99);expect(await stored(page)).toBe('100');
 await page.reload();await ready(page,'100');
 await choose(page,0);expect(await stored(page)).toBe('1');
 await page.reload();await ready(page,'1');
});

test('automatic progression remembers the next level and clearing local data removes that selection',async({page})=>{
 test.setTimeout(150000);
 await page.goto(route);const shell=await ready(page,'1');await choose(page,36);
 await expect(shell).toHaveAttribute('data-state','playing',{timeout:30000});
 for(let moves=1;moves<=9;moves++){
  await page.keyboard.press('ArrowRight');await expect(shell).toHaveAttribute('data-moves',String(moves));
 }
 await expect(shell).toHaveAttribute('data-level','38',{timeout:30000});
 expect(await stored(page)).toBe('38');
 await page.reload();await ready(page,'38');
 // Exercise the existing site-wide deletion handler without opening another modal.
 await page.locator('#clear-storage').evaluate((button:HTMLButtonElement)=>button.click());
 expect(await stored(page)).toBeNull();
 await page.reload();await ready(page,'1');
});

test('corrupt saved selection falls back to level one and is replaced on start',async({page})=>{
 await page.addInitScript(key=>{if(!sessionStorage.getItem('memory-test-seeded')){localStorage.setItem(key,'100000');sessionStorage.setItem('memory-test-seeded','yes');}},ROBBY_LAST_LEVEL_KEY);
 await page.goto(route);const shell=await ready(page,'1');
 await page.locator('#robby-start').click();await expect(shell).toHaveAttribute('data-state','countdown');
 expect(await stored(page)).toBe('1');
});

test('blocked browser storage still permits level selection and play',async({page})=>{
 await page.addInitScript(()=>Object.defineProperty(window,'localStorage',{configurable:true,get(){throw new DOMException('Storage blocked','SecurityError');}}));
 await page.goto(route);const shell=await ready(page,'1');
 await choose(page,36);await expect(shell).toHaveAttribute('data-level','37');
 await page.reload();await ready(page,'1');
});
