import {test,expect} from '@playwright/test';
import {robbyLevelRows,robbySnapshot} from '../src/lib/robby-engine';
import {robby60Workshop} from './robby-60-jam-fixture';

test('60: the photographed stranded supply opens the two-icon decision and restart restores the real level',async({page},info)=>{
 test.setTimeout(150000);
 if(info.project.name==='desktop')await page.setViewportSize({width:1024,height:700});
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.route('**/*',r=>['127.0.0.1','localhost'].includes(new URL(r.request().url()).hostname)?r.continue():r.abort());
 await page.route('**/api/v1/games/robby/**',r=>r.fulfill({status:503,contentType:'application/json',body:'{"error":"offline"}'}));
 // The unit fixture replays real inputs without editing any cargo/terrain.
 // Seed that exact snapshot once to test the production controller/menu, not
 // several minutes of campaign walking in a software-rendered browser.
 const snapshot=robbySnapshot(robby60Workshop(true).g),rows=robbyLevelRows(59).join('\n');
 await page.route('**/src/lib/robby-engine.ts*',async request=>{
  const response=await request.fetch(),source=await response.text();
  await request.fulfill({response,body:source.replace(/export function newRobby\(/,'function originalNewRobby(')+`\nlet jamSeeded=false;export function newRobby(rows){const game=originalNewRobby(rows);if(!jamSeeded&&rows?.join('\\n')===${JSON.stringify(rows)}){Object.assign(game,${JSON.stringify(snapshot)});jamSeeded=true;}return game;}\n`});
 });
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('/de/jacktools-robby-quest/');const shell=page.locator('#robby-shell');
 await expect(shell).toHaveAttribute('data-state','ready',{timeout:45000});
 for(const input of await page.locator('#robby-entry input').all())await input.check();
 await page.locator('#robby-entry-confirm').click();
 await page.locator('#robby-sound').uncheck();await page.locator('#robby-music').uncheck();
 await page.locator('#robby-level-open').click();await page.locator('[data-robby-level="59"]').click();
 await expect(shell).toHaveAttribute('data-state','blocked',{timeout:60000});
 await expect(shell).toHaveAttribute('data-level','60');await expect(shell).toHaveAttribute('data-phase','playing');
 await expect(page.locator('#robby-overlay')).toHaveAttribute('data-screen','decision');
 const quick=page.locator('#robby-quick');await expect(quick).toBeVisible();await expect(quick.locator('button')).toHaveCount(2);
 await page.locator('#robby-stage').screenshot({path:info.outputPath('level-60-blocked-supply.png')});
 await page.locator('#robby-quick-restart').click();await expect(shell).toHaveAttribute('data-state','countdown');
 await expect(shell).toHaveAttribute('data-level','60');await expect(shell).toHaveAttribute('data-moves','0');
 await expect(quick).toBeHidden();expect(errors).toEqual([]);
});
