import {newRobby,stepRobby,undoRobby,ROBBY_TICK,type Direction} from '../lib/robby-engine';
import {createRobbyScene} from '../lib/robby-scene';
import {robbyCopy} from '../lib/robby-copy';
import {createRaceEntry} from '../lib/race-entry';
import {ROBBY_ACK_KEY,robbyConfirmationStore} from '../lib/robby-storage';
import type {Language} from '../lib/i18n';
const c=robbyCopy[document.documentElement.lang as Language]??robbyCopy.en;
const el=<E extends HTMLElement=HTMLElement>(id:string)=>document.querySelector<E>('#robby-'+id)!;
const shell=el('shell'),stage=el('stage'),overlay=el('overlay'),canvas=el<HTMLCanvasElement>('canvas');
let game=newRobby(),running=false,failed=false,previous=0,accumulator=0,countdown=0,lastCount=-1,disposed=false;
type MenuKind='ready'|'paused'|'lost'|'won'|'restart'|'error';
let menuKind:MenuKind='ready',beforeRestart:MenuKind='ready';
let view:ReturnType<typeof createRobbyScene>|undefined,audio:AudioContext|undefined;
const held=new Map<string,Direction>();let touch:{id:number;button:HTMLButtonElement;direction:Direction}|null=null,pending:Direction|undefined;
const keyDirections:Record<string,Direction>={ArrowUp:'up',KeyW:'up',ArrowDown:'down',KeyS:'down',ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right'};
function clear(){held.clear();pending=undefined;if(touch){touch.button.dataset.held='false';if(touch.button.hasPointerCapture(touch.id))touch.button.releasePointerCapture(touch.id);touch=null;}}
function unlock(){if(!el<HTMLInputElement>('sound').checked)return;try{audio??=new AudioContext();void audio.resume().catch(()=>{});}catch{/* Silent play remains available. */}}
function tone(frequency:number,duration=.08,delay=0,volume=.035){
 if(!audio||audio.state!=='running'||!el<HTMLInputElement>('sound').checked)return;
 const o=audio.createOscillator(),gain=audio.createGain(),at=audio.currentTime+delay;o.type='sine';o.frequency.setValueAtTime(frequency,at);o.frequency.exponentialRampToValueAtTime(frequency*.7,at+duration);gain.gain.setValueAtTime(.001,at);gain.gain.exponentialRampToValueAtTime(volume,at+.008);gain.gain.exponentialRampToValueAtTime(.001,at+duration);o.connect(gain);gain.connect(audio.destination);o.start(at);o.stop(at+duration+.01);o.onended=()=>{o.disconnect();gain.disconnect();};
}
function hud(){
 el('hearts').textContent=game.hearts+' / '+game.total;el('moves').textContent=String(game.moves);el<HTMLButtonElement>('undo').disabled=!game.history.length||failed;
 el('status').textContent=game.phase==='won'?c.statusWon:game.phase==='lost'?c.statusLost:game.hearts===game.total?c.statusExit:c.statusReady;
 for(const [key,value] of Object.entries({x:game.player.x,y:game.player.y,hearts:game.hearts,moves:game.moves,tick:game.tick,history:game.history.length,phase:game.phase}))shell.dataset[key]=String(value);
}
function menu(kind:typeof menuKind,focus=true){
 running=false;countdown=0;accumulator=0;previous=0;clear();menuKind=kind;shell.dataset.state=kind;overlay.hidden=false;el('countdown').hidden=true;
 const title=kind==='ready'?c.ready:kind==='won'?c.won:kind==='lost'?c.lost:kind==='restart'?c.restartTitle:kind==='error'?c.error:c.paused;
 el('title').textContent=title;el('body').textContent=kind==='won'?c.wonBody:kind==='lost'?c.lostBody:kind==='restart'?c.restartBody:kind==='error'?c.error:c.description;
 el<HTMLButtonElement>('start').disabled=failed;el('start').querySelector('span')!.textContent=kind==='paused'?c.resume:kind==='lost'||kind==='won'||kind==='restart'?c.restart:c.start;
 el('menu-undo').hidden=!game.history.length||!['lost','paused'].includes(kind);el('cancel').hidden=kind!=='restart';
 el('result').hidden=!['won','lost'].includes(kind);el('final-hearts').textContent=game.hearts+' / '+game.total;el('final-moves').textContent=String(game.moves);
 el<HTMLButtonElement>('restart').disabled=failed||kind==='restart';hud();view?.draw(game);
 void audio?.suspend().catch(()=>{});if(focus)el('title').focus({preventScroll:true});
}
function pause(){if(running)menu(game.phase==='playing'?'paused':game.phase);}
const entry=createRaceEntry(el<HTMLDialogElement>('entry'),()=>{pause();el<HTMLButtonElement>('start').disabled=true;},{storageKey:ROBBY_ACK_KEY,store:robbyConfirmationStore,ids:{confirm:'robby-entry-confirm',revoke:'robby-entry-revoke',status:'robby-entry-status'}});
function begin(){
 if(failed||disposed)return;entry.request(()=>{
  if(menuKind==='won'||menuKind==='lost'||menuKind==='restart')game=newRobby();
  menuKind='paused';
  clear();unlock();running=true;previous=0;accumulator=0;countdown=3;lastCount=-1;overlay.hidden=true;el('countdown').hidden=false;el('countdown').querySelector('b')!.textContent='3';shell.dataset.state='countdown';hud();view?.draw(game);stage.focus({preventScroll:true});
 });
}
function undo(){if(failed||entry.open||!entry.accepted||countdown)return;clear();if(undoRobby(game)){hud();view?.draw(game);tone(300);if(!running)menu('paused');}}
function restart(){if(failed||entry.open||!entry.accepted||menuKind==='restart')return;beforeRestart=running?'paused':menuKind;menu('restart');}
el('start').addEventListener('click',begin);el('pause').addEventListener('click',pause);el('restart').addEventListener('click',restart);el('undo').addEventListener('click',undo);el('menu-undo').addEventListener('click',undo);el('cancel').addEventListener('click',()=>menu(beforeRestart));
el('review').addEventListener('click',()=>{pause();entry.review(()=>{el<HTMLButtonElement>('start').disabled=failed;el('start').focus({preventScroll:true});});});
el('sound').addEventListener('change',()=>{if(el<HTMLInputElement>('sound').checked){unlock();tone(520);}else void audio?.suspend().catch(()=>{});});
async function fullscreen(){
 try{if(document.fullscreenElement===shell)await document.exitFullscreen();else if(shell.requestFullscreen)await shell.requestFullscreen();}catch{/* Browser may not offer fullscreen; keep the puzzle usable. */}
}
shell.querySelectorAll<HTMLButtonElement>('.robby-fullscreen').forEach(button=>{if(!document.fullscreenEnabled){button.hidden=true;return;}button.addEventListener('click',()=>void fullscreen());});
document.addEventListener('fullscreenchange',()=>{const active=document.fullscreenElement===shell;shell.querySelectorAll<HTMLElement>('.robby-fullscreen').forEach(button=>{button.setAttribute('aria-pressed',String(active));button.setAttribute('aria-label',active?c.exitFullscreen:c.fullscreen);button.title=active?c.exitFullscreen:c.fullscreen;const span=button.querySelector('span');if(span)span.textContent=active?c.exitFullscreen:c.fullscreen;});clear();});
window.addEventListener('keydown',event=>{
 if(entry.open||!entry.accepted||failed||disposed||event.altKey||event.metaKey||event.ctrlKey)return;
 if(event.target instanceof HTMLElement&&(event.target.closest('dialog')||event.target.matches('input,textarea,select')||(!running&&!stage.contains(event.target))))return;
 if(event.code==='Space'||event.code==='KeyP'||event.code==='Escape'){
  if(!running)return;event.preventDefault();if(!event.repeat)pause();return;
 }
 if(event.code==='KeyZ'){if(!event.repeat){event.preventDefault();undo();}return;}
 if(event.code==='KeyR'){if(!event.repeat){event.preventDefault();restart();}return;}
 const direction=keyDirections[event.code];if(!direction||!running)return;event.preventDefault();if(countdown)return;if(!held.has(event.code)){held.set(event.code,direction);pending=direction;}
});
window.addEventListener('keyup',event=>held.delete(event.code));
shell.querySelectorAll<HTMLButtonElement>('[data-direction]').forEach(button=>{
 button.addEventListener('pointerdown',event=>{if(!running||countdown||touch||entry.open)return;event.preventDefault();const direction=button.dataset.direction as Direction;touch={id:event.pointerId,button,direction};pending=direction;button.dataset.held='true';button.setPointerCapture(event.pointerId);stage.focus({preventScroll:true});});
 const release=(event:PointerEvent)=>{if(touch?.id===event.pointerId){const id=touch.id;touch.button.dataset.held='false';touch=null;if(event.type!=='pointerup')pending=undefined;if(button.hasPointerCapture(id))button.releasePointerCapture(id);}};
 button.addEventListener('pointerup',release);button.addEventListener('pointercancel',release);button.addEventListener('lostpointercapture',release);button.addEventListener('contextmenu',event=>event.preventDefault());
});
window.addEventListener('blur',pause);document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
shell.addEventListener('focusout',event=>{if(running&&event.relatedTarget instanceof Node&&!shell.contains(event.relatedTarget))pause();});
function fatal(){failed=true;menu('error');}
canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();fatal();});
try{
 view=createRobbyScene(canvas,el('view'),game);shell.dataset.robotWidth=String(view.robotSize.x);shell.dataset.robotHeight=String(view.robotSize.y);menu('ready',false);
 view.renderer.setAnimationLoop((now:number)=>{
  if(!running||failed||disposed){previous=0;return;}
  const dt=previous?Math.min(.08,(now-previous)/1000):0;previous=now;
  if(countdown>0){countdown=Math.max(0,countdown-dt);const count=Math.ceil(countdown);if(count!==lastCount){lastCount=count;el('countdown').querySelector('b')!.textContent=String(count||1);tone(count?420:740,.08);}if(countdown===0){el('countdown').hidden=true;shell.dataset.state='playing';clear();}return;}
  accumulator+=dt;
  while(accumulator>=ROBBY_TICK&&running){
   accumulator-=ROBBY_TICK;const direction=pending??touch?.direction??[...held.values()].at(-1);pending=undefined;
   stepRobby(game,direction);
   for(const event of game.events){if(event.kind==='heart'){tone(660,.1);tone(990,.16,.08);}else if(event.kind==='dig')tone(155,.035,0,.015);else if(event.kind==='push')tone(95,.09);else if(event.kind==='fall')tone(100,.035,0,.009);}
   hud();if(game.phase!=='playing'){const phase=game.phase;menu(phase);unlock();if(phase==='won'){tone(523,.16);tone(659,.18,.12);tone(784,.3,.26);}else tone(100,.25);break;}
  }
  if(running)view!.draw(game,now,true);
 });
 entry.request(()=>el('start').focus({preventScroll:true}));
}catch{fatal();}
window.addEventListener('pagehide',event=>{pause();if(!event.persisted){disposed=true;view?.dispose();void audio?.close().catch(()=>{});}});
