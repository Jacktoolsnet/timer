import {connectGameExit,gameExitOpen} from '../lib/game-viewport';
import {connectGameAudioSettings} from '../lib/game-audio-settings';
import {robbyExitBeamPose} from '../lib/robby-exit-beam';
import {robbyCampaignCopy} from '../lib/robby-campaign-copy';
import {createRobbyLeaderboardMenu} from './robby-leaderboard-menu';
import {robbyBoardCopy} from '../lib/robby-board-copy';
import {robbyFinalResult,robbyOwnStep} from '../lib/robby-leaderboard';
import {robbyTapCell,robbyCellBox,robbyTapWalk,robbyContinueWalk,type RobbyWalk} from '../lib/robby-tap';
import {newRobby,robbyLevelRows,ROBBY_LEVEL_COUNT,stepRobby,ROBBY_TICK,robbyGateOpen,robbyBeltDirection,robbyBarrierState,robbyMagnetActive,type Direction} from '../lib/robby-engine';
import {robbyHasPossibleRoute} from '../lib/robby-route';
import {RobbyExplosionAudio} from '../lib/robby-explosion-audio';
import {RobbyResultAudio,robbyResultMenuReady} from '../lib/robby-result';
import {RobbyMusic} from '../lib/robby-music';
import {createRobbyScene} from '../lib/robby-scene';
import {ROBBY_TRANSPORT_SECONDS} from '../lib/robby-transport-view';
import {robbyLevelFade} from '../lib/robby-level-transition';
import {ROBBY_IMPACT_SECONDS} from '../lib/robby-impact';
import {robbyCopy} from '../lib/robby-copy';
import {createGameInformation} from '../lib/game-information';
import {robbyLevelStore} from '../lib/robby-storage';
import type {Language} from '../lib/i18n';
const c=robbyCopy[document.documentElement.lang as Language]??robbyCopy.en;
const {titles:levelTitles,bodies:levelBodies}=robbyCampaignCopy(document.documentElement.lang as Language in robbyCopy?document.documentElement.lang as Language:'en');
const el=<E extends HTMLElement=HTMLElement>(id:string)=>document.querySelector<E>('#robby-'+id)!;
const shell=el('shell'),stage=el('stage'),overlay=el('overlay'),canvas=el<HTMLCanvasElement>('canvas');
let levelStorage:Storage|null=null;try{levelStorage=window.localStorage;}catch{/* Play without remembering the level. */}
const lastLevel=robbyLevelStore(levelStorage,ROBBY_LEVEL_COUNT);
let levelIndex=lastLevel.read(),game=newRobby(robbyLevelRows(levelIndex)),running=false,failed=false,previous=0,accumulator=0,countdown=0,lastCount=-1,disposed=false;
let completedPoints=0,levelSummary='',levelMapOpen=false,ownSteps=0,boardOpen=false,boardFromMap=false;
const boardCopy=robbyBoardCopy(document.documentElement.lang as Language in robbyCopy?document.documentElement.lang as Language:'en');
let transportElapsed:number|null=null,exitElapsed:number|null=null;
let impactElapsed:number|null=null,portalOut:number|null=null,revealElapsed:number|null=null;
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
type MenuKind='ready'|'paused'|'lost'|'won'|'restart'|'blocked'|'error';
let resultElapsed:number|null=null,pendingResult:'lost'|'blocked'|null=null;
let menuKind:MenuKind='ready',beforeRestart:MenuKind='ready',quickResult=false;
let view:ReturnType<typeof createRobbyScene>|undefined,audio:AudioContext|undefined,music:RobbyMusic|undefined,explosionAudio:RobbyExplosionAudio|undefined,resultAudio:RobbyResultAudio|undefined;
const held=new Map<string,Direction>();let pending:Direction|undefined,walk:RobbyWalk|undefined;
let tap:{id:number;x:number;y:number}|undefined;
const targetMarker=el('tap-target');
function showTarget(){
 targetMarker.hidden=!walk;if(!walk)return;
 const rect=canvas.getBoundingClientRect(),box=robbyCellBox(rect.width,rect.height,game,walk.target);
 Object.assign(targetMarker.style,{left:box.left+'px',top:box.top+'px',width:box.width+'px',height:box.height+'px'});
}
const targetResize=new ResizeObserver(showTarget);targetResize.observe(canvas);
const keyDirections:Record<string,Direction>={ArrowUp:'up',KeyW:'up',ArrowDown:'down',KeyS:'down',ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right'};
function clear(){held.clear();pending=undefined;walk=undefined;showTarget();if(tap&&canvas.hasPointerCapture(tap.id))canvas.releasePointerCapture(tap.id);tap=undefined;}
function suspendIfIdle(){if(!running&&!explosionAudio?.active&&!resultAudio?.active)void audio?.suspend().catch(()=>{});}
function unlock(){
 if(!el<HTMLInputElement>('sound').checked&&!el<HTMLInputElement>('music').checked)return;
 try{audio??=new AudioContext();music??=new RobbyMusic(audio,audio.destination);explosionAudio??=new RobbyExplosionAudio(audio,audio.destination,suspendIfIdle);resultAudio??=new RobbyResultAudio(audio,audio.destination,suspendIfIdle);music.setEnabled(el<HTMLInputElement>('music').checked);void audio.resume().catch(()=>{});}catch{/* Silent play remains available. */}
}
function tone(frequency:number,duration=.08,delay=0,volume=.035){
 if(!audio||audio.state!=='running'||!el<HTMLInputElement>('sound').checked)return;
 const o=audio.createOscillator(),gain=audio.createGain(),at=audio.currentTime+delay;o.type='sine';o.frequency.setValueAtTime(frequency,at);o.frequency.exponentialRampToValueAtTime(frequency*.7,at+duration);gain.gain.setValueAtTime(.001,at);gain.gain.exponentialRampToValueAtTime(volume,at+.008);gain.gain.exponentialRampToValueAtTime(.001,at+duration);o.connect(gain);gain.connect(audio.destination);o.start(at);o.stop(at+duration+.01);o.onended=()=>{o.disconnect();gain.disconnect();};
}
function hud(){
 showTarget();
 el('level-number').textContent=String(levelIndex+1).padStart(2,'0');el('level-title').textContent=String(levelIndex+1).padStart(2,'0')+' / '+levelTitles[levelIndex];shell.querySelectorAll<HTMLButtonElement>('[data-robby-level]').forEach(button=>{const current=Number(button.dataset.robbyLevel)===levelIndex;if(current)button.setAttribute('aria-current','true');else button.removeAttribute('aria-current');button.querySelector<HTMLElement>('.robby-level-current')!.hidden=!current;});
 el('hearts').textContent=game.hearts+' / '+game.total;el('moves').textContent=String(ownSteps);el('points').textContent=String(completedPoints+(game.score??0));
 el('status').textContent=game.phase==='won'?c.statusWon:game.phase==='lost'?c.statusLost:game.hearts===game.total?c.statusExit:c.statusReady;
 const barrierStates=(game.barriers??[]).map(b=>robbyBarrierState(game,b.x,b.y)!);
 for(const [key,value] of Object.entries({points:game.score??0,totalPoints:completedPoints+(game.score??0),flowers:game.flowers?.length??0,collectedFlowers:game.flowers?.filter(f=>f.collectedAt!==undefined).length??0,mowers:game.mowers?.length??0,mowerX:game.mowers?.[0]?.x??-1,mowerY:game.mowers?.[0]?.y??-1,mowerDirection:game.mowers?.[0]?.direction??'',magnets:game.magnets?.length??0,activeMagnets:game.magnets?.filter(m=>robbyMagnetActive(game,m)).length??0,barriers:barrierStates.length,barrierPhase:barrierStates[0]?.phase??'',barrierRemaining:barrierStates[0]?.remaining??0,openBarriers:barrierStates.filter(b=>b.open).length,warningBarriers:barrierStates.filter(b=>b.phase==='warning'||b.phase==='held').length,boardWidth:game.width,boardHeight:game.height,walking:!!walk,x:game.player.x,y:game.player.y,hearts:game.hearts,moves:game.moves,tick:game.tick,phase:game.phase,level:levelIndex+1,bombs:game.objects.filter(o=>o.kind==='bomb').length,armed:game.objects.filter(o=>o.fuse!==undefined).length,bricks:game.tiles.filter(t=>t==='brick').length,crates:game.objects.filter(o=>o.kind==='crate').length,transportPads:game.tiles.filter(t=>t==='transport').length,transportLocked:!!game.portalLock&&game.portalLock.x===game.player.x&&game.portalLock.y===game.player.y,warps:game.warps?.length??0,fragile:game.tiles.filter(t=>t==='fragile').length,switches:(game.circuits??[]).reduce((n,c)=>n+(c.switches?.length??0),0),latched:(game.circuits??[]).filter(c=>c.latched).length,beltDirections:(game.circuits??[]).flatMap(c=>(c.belts??[]).map(b=>robbyBeltDirection(game,b.x,b.y))).join(','),cracking:game.floors?.filter(f=>f.breakAt!==undefined&&f.brokenAt===undefined).length??0,openGates:(game.circuits??[]).reduce((n,c)=>n+c.gates.filter(g=>robbyGateOpen(game,g.x,g.y)).length,0)}))shell.dataset[key]=String(value);
}
function completePortalSwap(){
 if(portalOut===null)return;portalOut=null;loadLevel(levelIndex+1,true);
}
function menu(kind:typeof menuKind,focus=true,reveal=false,decision=kind==='lost'||kind==='blocked'){
 // Pausing, restarting or reviewing consent during the dissolve must never
 // leave a won old level or a transparent canvas behind the menu.
 if(kind==='error')exitElapsed=null;
 if(portalOut!==null&&kind!=='error')try{completePortalSwap();}catch{failed=true;kind='error';}
 portalOut=null;revealElapsed=null;canvas.style.opacity='1';canvas.dataset.levelFade='none';
 resultElapsed=null;pendingResult=null;overlay.dataset.reveal=reveal?'result':'instant';
 closeBoard(false);setLevelMap(false,false);
 quickResult=decision;el('quick').hidden=!decision;shell.querySelector<HTMLElement>('.robby-menu')!.hidden=decision;
 overlay.dataset.screen=decision?'decision':'menu';
 running=false;transportElapsed=null;impactElapsed=null;countdown=0;accumulator=0;previous=0;clear();menuKind=kind;shell.dataset.state=kind;overlay.hidden=false;el('countdown').hidden=true;
 const title=kind==='ready'?c.ready:kind==='won'?c.won:kind==='lost'?c.lost:kind==='restart'?c.restartTitle:kind==='error'?c.error:kind==='blocked'?c.blockedTitle:c.paused;
 el('title').textContent=title;el('body').textContent=kind==='won'?(levelIndex<ROBBY_LEVEL_COUNT-1?c.wonBody:c.completeBody):kind==='lost'?(game.death==='blast'?c.blastLost:c.lostBody):kind==='restart'?c.restartBody:kind==='blocked'?c.blockedBody:kind==='error'?c.error:levelBodies[levelIndex];
 const quiet=kind==='ready'||kind==='paused';el('title').hidden=el('body').hidden=quiet;
 const menuPanel=shell.querySelector<HTMLElement>('.robby-menu')!;
 if(quiet)menuPanel.removeAttribute('aria-describedby');else menuPanel.setAttribute('aria-describedby','robby-body');
 el('quick-title').textContent=title;el('quick-body').textContent=el('body').textContent;
 el<HTMLButtonElement>('start').disabled=failed;el('start').querySelector('span')!.textContent=kind==='won'&&levelIndex<ROBBY_LEVEL_COUNT-1?c.nextLevel:kind==='paused'?c.resume:kind==='lost'||kind==='won'||kind==='restart'||kind==='blocked'?c.restart:c.start;
 el('cancel').hidden=kind!=='restart';
 el('result-support').hidden=decision||!['won','lost','blocked'].includes(kind);el('result').hidden=!['won','lost'].includes(kind);el('final-hearts').textContent=game.hearts+' / '+game.total;el('final-moves').textContent=String(ownSteps);el('final-points').textContent=String(game.score??0);el('final-flowers').textContent=String(game.flowers?.filter(f=>f.collectedAt!==undefined).length??0);
 el<HTMLButtonElement>('restart').disabled=failed||kind==='restart';hud();view?.draw(game,0,false,undefined,undefined,exitElapsed??undefined);
 music?.setPlaying(false);
 // A failed gate opening can show this menu on the explosion tick. Let its
 // discharge finish instead of suspending the AudioContext before it is heard.
 if(kind!=='blocked'&&kind!=='lost'){explosionAudio?.stop();resultAudio?.stop();}
 suspendIfIdle();if(focus)el(decision?'quick-restart':quiet?'start':'title').focus({preventScroll:true});
}
function result(kind:'lost'|'blocked'){
 clear();accumulator=0;previous=0;transportElapsed=null;impactElapsed=null;countdown=0;
 resultElapsed=0;pendingResult=kind;music?.setPlaying(false);shell.dataset.state='result-transition';
 view?.draw(game);if(el<HTMLInputElement>('sound').checked)resultAudio?.play();
}
function pause(){if(running){if(pendingResult)menu(pendingResult,true,true);else menu(exitElapsed!==null||portalOut!==null||game.phase==='playing'?'paused':game.phase);}}
connectGameExit(shell,{hasProgress:()=>!failed&&game.phase==='playing'&&(menuKind!=='ready'||game.tick>0),pause});
const entry=createGameInformation(el<HTMLDialogElement>('entry'),pause);
function loadLevel(index:number,carry=false){
 const finished=robbyFinalResult(game,ownSteps);
 clear();boardMenu.reset();ownSteps=0;
 if(carry){
  levelSummary=c.levelSummary.replace('{level}',String(levelIndex+1)).replace('{flowers}',String(game.flowers?.filter(f=>f.collectedAt!==undefined).length??0)).replace('{points}',String(game.score??0));
  if(finished)levelSummary+=' · '+finished.steps+' '+boardCopy.steps+' · '+new Intl.NumberFormat(document.documentElement.lang,{maximumFractionDigits:2}).format(finished.elapsedMs/1000)+' s';
  levelSummary+=' · '+boardCopy.notice;
  completedPoints+=game.score??0;
 }else{levelSummary='';if(index!==levelIndex)completedPoints=0;}
 transportElapsed=null;exitElapsed=null;const changed=index!==levelIndex;game=newRobby(robbyLevelRows(index));levelIndex=index;
 if(changed&&view){const old=view;view=undefined;old.dispose();view=createRobbyScene(canvas,el('view'),game);view.renderer.setAnimationLoop(frame);}
 hud();
}
function setLevelMap(open:boolean,focus=true){
 levelMapOpen=open;el('journey').hidden=!open;shell.querySelector<HTMLElement>('.robby-menu')!.hidden=open;
 overlay.dataset.screen=open?'levels':'menu';el('level-open').setAttribute('aria-expanded',String(open));
 if(focus)(open?el('journey-title'):el('level-open')).focus();
}
el('level-open').addEventListener('click',()=>{if(!failed&&!entry.open&&!running){clear();setLevelMap(true);}});
el('level-back').addEventListener('click',()=>setLevelMap(false));
shell.querySelectorAll<HTMLButtonElement>('[data-robby-level]').forEach(button=>button.addEventListener('click',()=>{
 if(failed||entry.open||running||!levelMapOpen)return;
 try{completedPoints=0;loadLevel(Number(button.dataset.robbyLevel));setLevelMap(false,false);startCountdown();shell.scrollTop=0;stage.scrollIntoView({block:'nearest',behavior:'instant'});}catch{fatal();}
}));
function startCountdown(reveal=false){
 if(!entry.accepted){entry.request(()=>startCountdown(reveal));return;}
 lastLevel.save(levelIndex);
 boardMenu.start(levelIndex);
 quickResult=false;el('quick').hidden=true;
 menuKind='paused';clear();transportElapsed=null;resultElapsed=null;pendingResult=null;resultAudio?.stop();explosionAudio?.stop();unlock();running=true;previous=0;accumulator=0;
 portalOut=null;revealElapsed=reveal?0:null;canvas.style.opacity=reveal?'0':'1';canvas.dataset.levelFade=reveal?'in':'none';
 el('level-summary').textContent=levelSummary;el('level-summary').hidden=!levelSummary;levelSummary='';
 countdown=3;lastCount=-1;music?.setPlaying(false);overlay.hidden=true;el('countdown').hidden=false;
 el('countdown').querySelector('b')!.textContent='3';shell.dataset.state='countdown';hud();view?.draw(game,0,false,undefined,undefined,exitElapsed??undefined);stage.focus({preventScroll:true});
}
function begin(){
 if(failed||disposed||gameExitOpen())return;entry.request(()=>{
  try{if(menuKind==='ready'){completedPoints=0;loadLevel(levelIndex);}else if(menuKind==='won'&&levelIndex<ROBBY_LEVEL_COUNT-1)loadLevel(levelIndex+1,true);else if(menuKind==='won'||menuKind==='lost'||menuKind==='restart'||menuKind==='blocked')loadLevel(levelIndex);}catch{fatal();return;}
  startCountdown();
 });
}
function restart(){
 if(failed||impactElapsed!==null||resultElapsed!==null||entry.open||menuKind==='restart')return;
 // A deliberate menu action restarts immediately; only the in-game shortcut
 // needs confirmation to avoid throwing away progress on an accidental keypress.
 if(!running){try{loadLevel(levelIndex);startCountdown();}catch{fatal();}return;}
 beforeRestart='paused';menu('restart');
}
el('start').addEventListener('click',begin);el('pause').addEventListener('click',pause);el('restart').addEventListener('click',restart);el('cancel').addEventListener('click',()=>menu(beforeRestart));
el('quick-restart').addEventListener('click',()=>{if(quickResult)restart();});
el('quick-menu').addEventListener('click',()=>{if(quickResult)menu(menuKind,true,false,false);});
el('review').addEventListener('click',()=>{pause();entry.review(()=>{el<HTMLButtonElement>('start').disabled=failed;el('review').focus({preventScroll:true});});});
el('sound').addEventListener('change',()=>{if(el<HTMLInputElement>('sound').checked){unlock();tone(520);}else{resultAudio?.stop();explosionAudio?.stop();if(!running||!el<HTMLInputElement>('music').checked)void audio?.suspend().catch(()=>{});}});
el('music').addEventListener('change',()=>{music?.setEnabled(el<HTMLInputElement>('music').checked);if(running){unlock();music?.setPlaying(countdown===0&&resultElapsed===null&&impactElapsed===null&&portalOut===null&&game.phase==='playing');}});
const audioSettings=connectGameAudioSettings(shell,{
 controls:{sound:el<HTMLInputElement>('sound'),music:el<HTMLInputElement>('music')},
 canOpen:()=>!failed&&!disposed&&!entry.open&&exitElapsed===null&&portalOut===null&&impactElapsed===null&&resultElapsed===null,
 isRunning:()=>running,pause,resume:()=>{if(menuKind==='paused'&&game.phase==='playing')begin();},
});
async function fullscreen(){
 try{if(document.fullscreenElement===shell)await document.exitFullscreen();else if(shell.requestFullscreen)await shell.requestFullscreen();}catch{/* Browser may not offer fullscreen; keep the puzzle usable. */}
}
shell.querySelectorAll<HTMLButtonElement>('.robby-fullscreen').forEach(button=>{if(!document.fullscreenEnabled){button.hidden=true;return;}button.addEventListener('click',()=>void fullscreen());});
document.addEventListener('fullscreenchange',()=>{const active=document.fullscreenElement===shell;shell.querySelectorAll<HTMLElement>('.robby-fullscreen').forEach(button=>{button.setAttribute('aria-pressed',String(active));button.setAttribute('aria-label',active?c.exitFullscreen:c.fullscreen);button.title=active?c.exitFullscreen:c.fullscreen;});clear();});
window.addEventListener('keydown',event=>{
 if(audioSettings.open)return;
 if(entry.open||failed||disposed||event.altKey||event.metaKey||event.ctrlKey)return;
 if(quickResult){
  if(event.code==='Tab'){
   event.preventDefault();const buttons=Array.from(el('quick').querySelectorAll<HTMLElement>('button:not(:disabled),a[href],input:not(:disabled)')).filter(node=>node.getClientRects().length>0),index=buttons.indexOf(document.activeElement as HTMLElement);
   buttons[(index+(event.shiftKey?-1:1)+buttons.length)%buttons.length].focus({preventScroll:true});
  }else if(event.code==='Escape'||event.code==='KeyP'){event.preventDefault();menu(menuKind,true,false,false);}
  else if(event.code==='KeyR'&&!event.repeat){event.preventDefault();restart();}
  return; // Space/Enter retain the focused button's native activation.
 }
 if(boardOpen){
  if(event.target instanceof HTMLElement&&event.target.closest('dialog'))return;
  if(event.code==='Escape'){event.preventDefault();closeBoard();}return;
 }
 if(event.target instanceof HTMLElement&&(event.target.closest('dialog')||event.target.matches('input,textarea,select')||(!running&&!stage.contains(event.target))))return;
 if(levelMapOpen){if(event.code==='Escape'){event.preventDefault();setLevelMap(false);}return;}
 if(event.code==='Space'&&event.target instanceof HTMLElement&&event.target.closest('button,a,input'))return;
 if(event.code==='Space'||event.code==='KeyP'||event.code==='Escape'){
  if(!running)return;event.preventDefault();if(!event.repeat)pause();return;
 }
 if(event.code==='KeyR'){if(!event.repeat){event.preventDefault();restart();}return;}
 const direction=keyDirections[event.code];if(!direction||!running)return;event.preventDefault();if(countdown||exitElapsed!==null||transportElapsed!==null||portalOut!==null||impactElapsed!==null||resultElapsed!==null)return;if(event.repeat&&!held.has(event.code))return;walk=undefined;showTarget();if(!held.has(event.code)){held.set(event.code,direction);pending=direction;}
});
window.addEventListener('keyup',event=>held.delete(event.code));
function canTap(){return running&&!countdown&&exitElapsed===null&&transportElapsed===null&&portalOut===null&&impactElapsed===null&&resultElapsed===null&&!entry.open&&game.phase==='playing';}
canvas.addEventListener('pointerdown',event=>{
 if(!canTap()||!event.isPrimary||event.button!==0||tap)return;
 tap={id:event.pointerId,x:event.clientX,y:event.clientY};canvas.setPointerCapture(event.pointerId);
});
canvas.addEventListener('pointerup',event=>{
 if(!tap||tap.id!==event.pointerId)return;const gesture=tap;tap=undefined;
 if(canvas.hasPointerCapture(event.pointerId))canvas.releasePointerCapture(event.pointerId);
 if(!canTap()||Math.hypot(event.clientX-gesture.x,event.clientY-gesture.y)>12)return;
 const rect=canvas.getBoundingClientRect(),target=robbyTapCell(rect.width,rect.height,game,event.clientX-rect.left,event.clientY-rect.top);
 if(!target)return;
 clear();walk=robbyTapWalk(game.player,target);showTarget();hud();stage.focus({preventScroll:true});
});
canvas.addEventListener('pointercancel',()=>{tap=undefined;});
canvas.addEventListener('lostpointercapture',()=>{tap=undefined;});
canvas.addEventListener('contextmenu',event=>event.preventDefault());
window.addEventListener('blur',pause);document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
shell.addEventListener('focusout',event=>{if(running&&event.relatedTarget instanceof Node&&!shell.contains(event.relatedTarget))pause();});
function fatal(){failed=true;boardMenu.cancelOffer();menu('error');}
canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();fatal();});
function offerCompletedLevel(){
 clear();accumulator=0;previous=0;running=false;music?.setPlaying(false);view!.draw(game);shell.dataset.state='level-complete';
 void boardMenu.offer(levelIndex,String(levelIndex+1).padStart(2,'0')+' / '+levelTitles[levelIndex]).then(()=>{
  if(disposed||failed)return;
  if(document.hidden){menu('won',false);return;}
  if(levelIndex<ROBBY_LEVEL_COUNT-1){
   running=true;previous=0;menuKind='paused';portalOut=0;revealElapsed=null;
   canvas.dataset.levelFade='out';shell.dataset.state='transition';stage.focus({preventScroll:true});
  }else{menu('won');unlock();}
 });
}
function frame(now:number){
  if(!running||failed||disposed){previous=0;return;}
  const dt=previous?Math.min(.08,(now-previous)/1000):0;previous=now;
  if(resultElapsed!==null){
   resultElapsed+=dt;
   if(robbyResultMenuReady(resultElapsed,reducedMotion.matches)&&pendingResult)menu(pendingResult,true,true);
   return; // Freeze simulation and the final board while the cue begins.
  }
  if(portalOut!==null){
   portalOut+=dt;const fade=robbyLevelFade(portalOut,'out',reducedMotion.matches);canvas.style.opacity=String(fade.opacity);
   // Fade the last rendered board through the compositor; no physics or
   // expensive WebGL redraws are needed while the world is frozen.
   if(fade.done){try{completePortalSwap();startCountdown(true);}catch{fatal();}}return;
  }
  if(impactElapsed!==null){
   impactElapsed+=dt;view!.draw(game,now,true,impactElapsed);
   if(impactElapsed>=ROBBY_IMPACT_SECONDS)result('lost');return;
  }
  if(countdown>0){
   countdown=Math.max(0,countdown-dt);
   if(revealElapsed!==null){
    revealElapsed+=dt;const fade=robbyLevelFade(revealElapsed,'in',reducedMotion.matches);canvas.style.opacity=String(fade.opacity);
    if(fade.done){revealElapsed=null;canvas.dataset.levelFade='none';}
   }
   const count=Math.ceil(countdown);if(count!==lastCount){lastCount=count;el('countdown').querySelector('b')!.textContent=String(count||1);tone(count?420:740,.08);}
   if(countdown===0){revealElapsed=null;canvas.style.opacity='1';canvas.dataset.levelFade='none';el('countdown').hidden=true;shell.dataset.state=exitElapsed!==null?'exit-beam':'playing';clear();music?.setPlaying(game.phase==='playing');}return;
  }
  if(exitElapsed!==null){
   exitElapsed+=dt;view!.draw(game,now,true,undefined,undefined,exitElapsed);
   if(robbyExitBeamPose(exitElapsed,reducedMotion.matches).done){exitElapsed=null;offerCompletedLevel();}
   return;
  }
  if(transportElapsed!==null){
   transportElapsed=Math.min(ROBBY_TRANSPORT_SECONDS,transportElapsed+dt);
   view!.draw(game,now,true,undefined,transportElapsed);
   if(transportElapsed>=ROBBY_TRANSPORT_SECONDS){transportElapsed=null;shell.dataset.state='playing';}
   return;
  }
  accumulator+=dt;
  while(accumulator>=ROBBY_TICK&&running){
   accumulator-=ROBBY_TICK;const direction=pending??[...held.values()].at(-1)??walk?.direction;pending=undefined;
   const before={...game.player},beforeMoves=game.moves;stepRobby(game,direction);ownSteps+=robbyOwnStep(beforeMoves,game,!!direction);walk=game.phase==='playing'?robbyContinueWalk(walk,before,game.player,game):undefined;
   // A push is deliberate and single-cell, never a repeated walk/held-key action.
   // Existing keydown repeat protection requires a fresh press after this clear.
   if(game.events.some(event=>event.kind==='push'))clear();
   for(const event of game.events){if(event.kind==='heart'){tone(660,.1);tone(990,.16,.08);}else if(event.kind==='flower-group'){tone(660,.15,0,.022);tone(990,.18,.1,.018);tone(1320,.24,.2,.016);}else if(event.kind==='flower'){tone(780,.10,0,.018);tone(1170,.16,.07,.014);}else if(event.kind==='dig')tone(155,.035,0,.015);else if(event.kind==='crack')tone(290,.1,0,.022);else if(event.kind==='crumble'){tone(130,.15,0,.025);tone(75,.2,.08,.012);}else if(event.kind==='barrier-open'){tone(320,.13,0,.012);tone(480,.14,.08,.01);}else if(event.kind==='crate-burn'){tone(820,.10,0,.02);tone(140,.18,.06,.025);}else if(event.kind==='barrier-close')tone(210,.12,0,.009);else if(event.kind==='barrier-warn')tone(570,.13,0,.012);else if(event.kind==='warp'){tone(330,.12,0,.018);tone(660,.18,.08,.02);tone(990,.18,.15,.012);}else if(event.kind==='switch'){tone(420,.065,0,.025);tone(740,.12,.065,.02);}else if(event.kind==='convey')tone(185,.04,0,.006);else if(event.kind==='mow')tone(140,.07,0,.009);else if(event.kind==='mower-break'){tone(130,.15,0,.025);tone(65,.18,.07,.015);}else if(event.kind==='magnet')tone(240,.08,0,.009);else if(event.kind==='push')tone(95,.09);else if(event.kind==='fall')tone(100,.035,0,.009);else if(event.kind==='arm')tone(480,.12);else if(event.kind==='gate'){tone(360,.12,0,.025);tone(720,.16,.07,.02);}}
   // One combined energy blast per tick, including multi-bomb chain reactions.
   if(game.events.some(event=>event.kind==='explode')&&el<HTMLInputElement>('sound').checked)explosionAudio?.explode();
   for(const bomb of game.objects)if(bomb.fuse!==undefined&&bomb.fuse%6===0)tone(650,.055,0,.025);
   hud();if(game.phase==='lost'){
    clear();accumulator=0;impactElapsed=0;music?.setPlaying(false);shell.dataset.state='impact';
    if(game.death!=='blast'){tone(85,.22,0,.055);tone(185,.12,.08,.025);}view!.draw(game,now,true,0);return;
   }
   if(game.phase==='won'){
    const finished=robbyFinalResult(game,ownSteps);if(finished)boardMenu.finish(finished);
    clear();accumulator=0;exitElapsed=0;music?.setPlaying(false);shell.dataset.state='exit-beam';
    view!.draw(game,now,true,undefined,undefined,0);
    tone(523,.16);tone(659,.18,.12);tone(784,.3,.26);return;
   }
   if(!robbyHasPossibleRoute(game)){result('blocked');return;}
   if(!reducedMotion.matches&&game.warps?.some(w=>w.tick===game.tick)){
    transportElapsed=0;accumulator=0;shell.dataset.state='transporting';
    view!.draw(game,now,true,undefined,0);return;
   }
  }
  if(running)view!.draw(game,now,true);
}
const boardMenu=createRobbyLeaderboardMenu(shell,boardCopy,()=>!entry.open);
function closeBoard(focus=true){
 if(!boardOpen)return;if(focus&&boardMenu.back())return;boardOpen=false;boardMenu.hide();setLevelMap(boardFromMap,false);
 if(focus)(boardFromMap?el('journey-title'):shell.querySelector<HTMLElement>('[data-robby-board-open]')!).focus({preventScroll:true});
}
for(const button of shell.querySelectorAll<HTMLButtonElement>('[data-robby-board-open]'))button.addEventListener('click',()=>{
 if(running||failed||entry.open)return;boardFromMap=levelMapOpen;boardOpen=true;
 el('journey').hidden=true;shell.querySelector<HTMLElement>('.robby-menu')!.hidden=true;overlay.dataset.screen='leaderboard';boardMenu.show(levelIndex);shell.scrollTop=0;
});
el('board-back').addEventListener('click',()=>closeBoard());
try{
 view=createRobbyScene(canvas,el('view'),game);shell.dataset.robotWidth=String(view.robotSize.x);shell.dataset.robotHeight=String(view.robotSize.y);menu('ready',false);
 view.renderer.setAnimationLoop(frame);
 entry.request(()=>el('start').focus({preventScroll:true}));
}catch{fatal();}
window.addEventListener('pagehide',event=>{pause();if(!event.persisted){disposed=true;boardMenu.dispose();targetResize.disconnect();music?.dispose();resultAudio?.dispose();explosionAudio?.dispose();view?.dispose();void audio?.close().catch(()=>{});}});
