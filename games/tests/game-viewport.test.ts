import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gameViewportMode,gameExitCopy,connectGameExit,GAME_EXIT_REQUEST} from '../src/lib/game-viewport.ts';

test('all games and Racer selection screens use an explicit application viewport',()=>{
 for(const route of ['jacktools-racer','jacktools-racer-circuit','jacktools-racer-speedway','jackinvaders','jacktools-robby-quest','jackdoku','jacktools-calcu-fighter'])assert.equal(gameViewportMode(route),'play');
 for(const route of ['jacktools-racer-modes','jacktools-racer-circuits'])assert.equal(gameViewportMode(route),'selection');
 for(const prefix of ['jacktools-racer','jackinvaders','jacktools-robby-quest','jackdoku','jacktools-calcu-fighter'])for(const suffix of ['info','usage','privacy','terms'])assert.equal(gameViewportMode(prefix+'-'+suffix),undefined);
 for(const route of ['','legal','licenses','privacy','terms','usage','not-a-game','constructor','toString','__proto__'])assert.equal(gameViewportMode(route),undefined);
});
test('exit samples actual progress before pausing and leaves confirmation to the shared UI',()=>{
 const root=new EventTarget();let active=true,paused=0;
 const off=connectGameExit(root,{hasProgress:()=>active,pause:()=>{paused++;active=false;}});
 const first={needsConfirmation:false};root.dispatchEvent(new CustomEvent(GAME_EXIT_REQUEST,{detail:first}));assert.equal(first.needsConfirmation,true);assert.equal(paused,1);
 const idle={needsConfirmation:true};root.dispatchEvent(new CustomEvent(GAME_EXIT_REQUEST,{detail:idle}));assert.equal(idle.needsConfirmation,false);assert.equal(paused,2);
 off();root.dispatchEvent(new CustomEvent(GAME_EXIT_REQUEST,{detail:idle}));assert.equal(paused,2);
});
test('all four languages have complete, distinct exit messages without a browser-fullscreen requirement',()=>{
 for(const copy of Object.values(gameExitCopy))for(const text of Object.values(copy))assert.ok(text.length>5);
 assert.equal(new Set(Object.values(gameExitCopy).map(c=>c.title)).size,4);
 const script=readFileSync(new URL('../src/scripts/game-viewport.ts',import.meta.url),'utf8');
 assert.ok(script.includes('shell?.append(widget)'));assert.ok(!script.includes('requestFullscreen('));assert.ok(!script.includes('localStorage'));
 for(const name of ['racer','circuit','classic-invaders','robby']){
  const source=readFileSync(new URL('../src/scripts/'+name+'.ts',import.meta.url),'utf8');assert.ok(source.includes('connectGameExit(shell,'));assert.ok(source.includes('gameExitOpen()'));
 }
});
