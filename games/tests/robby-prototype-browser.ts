import type {Page} from '@playwright/test';
import {robbyMachinesCopy} from '../src/lib/robby-machines-copy';
import {robbyCopy} from '../src/lib/robby-copy';
import {robbyPrototypeRows} from './robby-prototype-fixture.ts';
/** Old mechanic-specific browser regressions retain their original fixtures.
 * Current introductory workshops are tested without these routes in robby-intro.spec.ts.
 * Intercept only the chapter modules, so tests with custom engine fixtures still compose.
 */
export async function useRobbyPrototype(page:Page){
 await page.route('**/src/lib/robby-intro-levels.ts*',r=>r.fulfill({contentType:'application/javascript',body:`export function robbyIntroRows(level){return ${JSON.stringify(Array.from({length:10},(_,i)=>robbyPrototypeRows(i)))}[level];}`}));
 await page.route('**/src/lib/robby-logistics-levels.ts*',r=>r.fulfill({contentType:'application/javascript',body:`export function robbyLogisticsRows(level){return ${JSON.stringify(Array.from({length:10},(_,i)=>robbyPrototypeRows(i+10)))}[level-10];}`}));
 await page.route('**/src/lib/robby-balance-levels.ts*',r=>r.fulfill({contentType:'application/javascript',body:`export function robbyBalanceRows(level){return ${JSON.stringify(Array.from({length:10},(_,i)=>robbyPrototypeRows(i+40)))}[level-40];}`}));
 await page.route('**/src/lib/robby-network-levels.ts*',r=>r.fulfill({contentType:'application/javascript',body:`export function robbyNetworkRows(level){return ${JSON.stringify(Array.from({length:10},(_,i)=>robbyPrototypeRows(i+30)))}[level-30];}`}));
 await page.route('**/src/lib/robby-machines-levels.ts*',r=>r.fulfill({contentType:'application/javascript',body:`export function robbyMachinesRows(level){return ${JSON.stringify(Array.from({length:10},(_,i)=>robbyPrototypeRows(i+20)))}[level-20];}`}));
 await page.route('**/src/lib/robby-spatial-levels.ts*',r=>r.fulfill({contentType:'application/javascript',body:`export function robbySpatialRows(level){return ${JSON.stringify(Array.from({length:10},(_,i)=>robbyPrototypeRows(i+50)))}[level-50];}`}));
 const machines=Object.fromEntries(Object.entries(robbyCopy).map(([lang,c])=>[lang,Array.from({length:10},(_,i)=>i<4?[c[('level'+(i+21)) as keyof typeof c],c[('level'+(i+21)+'Body') as keyof typeof c]]:robbyMachinesCopy[lang as keyof typeof robbyMachinesCopy][i])]));
 await page.route('**/src/lib/robby-machines-copy.ts*',r=>r.fulfill({contentType:'application/javascript',body:`export const robbyMachinesCopy=${JSON.stringify(machines)};`}));
 const copy=Object.fromEntries(Object.entries(robbyCopy).map(([lang,c])=>[lang,Array.from({length:10},(_,i)=>[c[(i===0?'level':'level'+(i+1)) as keyof typeof c],c[(i===0?'description':'level'+(i+1)+'Body') as keyof typeof c]])]));
 const logistics=Object.fromEntries(Object.entries(robbyCopy).map(([lang,c])=>[lang,Array.from({length:10},(_,i)=>[c[('level'+(i+11)) as keyof typeof c],c[('level'+(i+11)+'Body') as keyof typeof c]])]));
 await page.route('**/src/lib/robby-logistics-copy.ts*',r=>r.fulfill({contentType:'application/javascript',body:`export const robbyLogisticsCopy=${JSON.stringify(logistics)};`}));
 await page.route('**/src/lib/robby-intro-copy.ts*',r=>r.fulfill({contentType:'application/javascript',body:`export const robbyIntroCopy=${JSON.stringify(copy)};`}));
}
