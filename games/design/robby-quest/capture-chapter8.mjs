import {chromium} from '@playwright/test';
import {copyFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';

// Capture the real authored level through the normal UI, without changing its state.
const browser=await chromium.launch({headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
try{
 const page=await browser.newPage({viewport:{width:1920,height:1200},deviceScaleFactor:1});
 await page.emulateMedia({reducedMotion:'reduce'});
 const base=new URL(process.env.ROBBY_CAPTURE_URL||'http://127.0.0.1:4321');
 await page.route('**/*',r=>new URL(r.request().url()).origin===base.origin?r.continue():r.abort());
 await page.route('**/api/v1/games/**',r=>r.fulfill({status:503,json:{error:'unavailable'}}));
 await page.goto(new URL('/de/jacktools-robby-quest/',base).href);
 await page.locator('#robby-shell[data-state=ready]').waitFor({timeout:60000});
 for(const input of await page.locator('#robby-entry input[type=checkbox]').all())await input.check();
 await page.locator('#robby-entry-confirm').click();
 await page.locator('#robby-level-open').click();
 await page.evaluate(()=>{
  const shell=document.querySelector('#robby-shell');
  const observer=new MutationObserver(()=>{
   if(shell.dataset.state==='countdown'){observer.disconnect();document.querySelector('#robby-pause').click();}
  });observer.observe(shell,{attributes:true});
 });
 await page.locator('[data-robby-level="75"]').click();
 await page.locator('#robby-shell[data-level="76"][data-state=paused]').waitFor();
 // Remove only the menu presentation and its dimming; the simulation stays paused.
 await page.locator('#robby-overlay').evaluate(el=>el.hidden=true);
 await page.waitForTimeout(1000);
 const path=fileURLToPath(new URL('../../public/images/robby-quest-chapter8-level76.png',import.meta.url));
 await page.screenshot({path});
 await copyFile(path,new URL('../../../company/public/images/games/robby-quest-chapter8-level76.png',import.meta.url));
 console.log('Captured chapter 8, level 76 (1920 × 1200) for Games and Company.');
}finally{await browser.close();}
