import {connectGameExit,gameExitOpen} from '../lib/game-viewport';
import {connectGameAudioSettings} from '../lib/game-audio-settings';
import {createRaceDrivingInput} from '../lib/race-driving-input';
import {selectedVehicle} from '../lib/vehicle-selection';
import {trafficVehicle} from '../lib/race-vehicle';
import {createStableResults} from '../lib/stable-results';
import {createGameToast} from '../lib/game-toast';
import {updateDraftIndicator} from '../lib/draft-indicator';
import {circuitTrack} from '../lib/circuit-tracks';
import {damageFraction,speedLimit} from '../lib/race-damage';
import {speedLabel} from '../lib/player-drive';
import {circuitResultRows,renderCircuitClassification} from '../lib/circuit-results';
import type {Language} from '../lib/i18n';
import {createLeaderboardApi,type LeaderboardPeriod} from '../lib/racer-leaderboard';
import {createCircuitRun,stepCircuitRun,stepCircuitFinishers,resumeCircuitRun,circuitPosition,circuitGap} from '../lib/circuit-run';
import {createCircuitScene} from '../lib/circuit-scene';
import {raceTime,circuitCopy} from '../lib/circuit-copy';
import {createGameInformation} from '../lib/game-information';
import {createRace,emptyControls,FIXED_STEP} from '../lib/race-engine';
import {RaceAudio} from '../lib/race-audio';
import {DEFAULT_BINDINGS,boundAction,keyLabel,assignKey,type KeyBindings,type BindingAction} from '../lib/race-keyboard';
import {createGamepadReader,mergeDriving} from '../lib/race-gamepad';
const shell=document.querySelector<HTMLElement>('#circuit-shell')!,stage=document.querySelector<HTMLElement>('#circuit-stage')!,canvas=document.querySelector<HTMLCanvasElement>('#circuit-canvas')!;
const track=circuitTrack(shell.dataset.track||'neon-ring');
const t=JSON.parse(shell.dataset.copy!) as typeof circuitCopy.en,common=JSON.parse(shell.dataset.common!);
const el=(id:string)=>document.querySelector<HTMLElement>('#circuit-'+id)!,button=(id:string)=>el(id) as HTMLButtonElement;
const toast=createGameToast(shell);
function freshRun(){const next=createCircuitRun(track.course,track.laps);next.player.vehicleId=selectedVehicle();next.cars.filter(c=>c.id!==0).forEach((c,i)=>c.vehicleId=trafficVehicle(i));return next;}
let run=freshRun(),running=false,started=false,failed=false,lineEnabled=true,hold=false,previous=0,accumulator=0,binding:BindingAction|null=null,lastCue='',laps=0,bestVisit=Infinity;
const keyboard=emptyControls(),bindings:KeyBindings={...DEFAULT_BINDINGS},gamepad=createGamepadReader();let analog=emptyControls();
const boardEmpty=el('board').querySelector<HTMLElement>('[data-leaderboard-empty]')!;
const boardTransition=createStableResults(el('board-results'),el('board-list'),[boardEmpty]);
const api=createLeaderboardApi(shell.dataset.apiBase||'',fetch,track.board);
let ticket:Promise<string|null>=Promise.resolve(null),generation=0,period:LeaderboardPeriod='all',boardRequest=0,published:string|null=null,maxSpeed=0;
const audio=new RaceAudio({sound:true,music:true}),audioRace=createRace();audioRace.traffic=[];
const audioControls={sound:el('sound') as HTMLInputElement,music:el('music') as HTMLInputElement};
const entry=createGameInformation(document.querySelector<HTMLDialogElement>('#race-entry-dialog')!,pause);
let scene:ReturnType<typeof createCircuitScene>|undefined;
let drivingInput:ReturnType<typeof createRaceDrivingInput>|undefined;
let classificationVersion='';
function updateClassification(){
 const version=JSON.stringify(circuitResultRows(run));if(version===classificationVersion)return;
 classificationVersion=version;renderCircuitClassification(el('classification'),run,t,document.documentElement.lang as Language);
}
function clear(){Object.assign(keyboard,emptyControls());analog=emptyControls();drivingInput?.reset();}
function controls(){return {...mergeDriving(keyboard,drivingInput?.read()??analog),holdSpeed:hold};}
function menu(){button('publish').hidden=run.phase!=='finished'||!!published;button('restart').hidden=!started||run.phase==='finished';el('overlay').hidden=false;button('pause').disabled=true;el('title').textContent=run.phase==='finished'?t.finished:started?t.pause:t.ready;el('title').hidden=run.phase!=='finished';el('body').textContent=t.rules;button('start').querySelector('span')!.textContent=run.phase==='finished'?t.restart:started?t.resume:t.start;el('result').hidden=run.phase!=='finished';el('result-support').hidden=run.phase!=='finished';}
function pause(){if(!running)return;running=false;clear();audio.setPlaying(false);previous=0;accumulator=0;shell.dataset.state=run.phase==='finished'?'finished':'paused';binding=null;syncBindings();menu();scene?.draw(run,lineEnabled);button('start').focus({preventScroll:true});}
function start(){
 if(failed||gameExitOpen())return;entry.request(()=>{
  if(run.phase==='finished')reset();else if(started)resumeCircuitRun(run);
  if(!started)ticket=api.start(0);
  running=true;started=true;clear();previous=0;accumulator=0;el('overlay').hidden=true;button('pause').disabled=false;shell.dataset.state='countdown';stage.focus({preventScroll:true});audio.setPlaying(true);
 });
}
function reset(){toast.hide();button('publish').hidden=true;classificationVersion='';generation++;published=null;maxSpeed=0;button('publish').disabled=false;el('publish-status').textContent='';run=freshRun();laps=0;started=false;lastCue='';el('result').hidden=true;el('result-support').hidden=true;clear();audioRace.boostCount=0;scene?.draw(run,lineEnabled);hud();}
connectGameExit(shell,{hasProgress:()=>started&&run.phase!=='finished'&&!failed,pause});
const audioSettings=connectGameAudioSettings(shell,{
 controls:audioControls,
 canOpen:()=>!failed&&!entry.open,isRunning:()=>running,pause,
 resume:()=>{if(started&&run.phase!=='finished')start();},
});
window.addEventListener('racer:vehicle',()=>{if(run.player.vehicleId===selectedVehicle())return;pause();reset();shell.dataset.state='ready';menu();});
function finish(){
 bestVisit=Math.min(bestVisit,...run.player.lapTimes);pause();shell.dataset.state='finished';el('final-position').textContent=circuitPosition(run)+' / 8';el('total').textContent=raceTime(run.player.finishTime);el('final-best').textContent=raceTime(Math.min(...run.player.lapTimes));
 updateClassification();
}
button('publish').addEventListener('click',async()=>{
 if(run.phase!=='finished'||published)return;
 const ownGeneration=generation,finishedRun=run;button('publish').disabled=true;el('publish-status').textContent=common.leaderboardSubmitting;
 try{
  const verification=await ticket;if(!verification)throw new Error('offline');
  const elapsedMs=Math.round(finishedRun.player.finishTime!*1000);
  const id=await api.submit(verification,{points:21600000-elapsedMs,distanceMm:Math.round(finishedRun.course.length*finishedRun.laps*1000),checkpoints:finishedRun.laps,elapsedMs,overtakes:0,nearMisses:0,missions:0,collisions:finishedRun.collisions,maxSpeedKmh:Math.min(385,Math.ceil(maxSpeed*3.6))});
  if(generation!==ownGeneration)return;published=id;el('publish-status').textContent='';button('publish').hidden=true;toast.show(t.saved);void loadBoard();
 }catch{if(generation===ownGeneration){el('publish-status').textContent=t.unavailable;button('publish').disabled=false;}}
});
async function loadBoard(){
 const request=++boardRequest,loading=boardTransition.begin();el('board-status').textContent=common.leaderboardLoading;
 try{
  const data=await api.list(period,published??undefined);await loading;if(request!==boardRequest)return;
  el('board-status').textContent='';el('board-list').replaceChildren();el('board-list').hidden=!data.entries.length;boardEmpty.hidden=!!data.entries.length;
  for(const item of data.entries){const li=document.createElement('li');li.textContent=item.rank+'. '+raceTime(item.elapsedMs/1000)+(item.isOwn?' · '+t.you:'');el('board-list').append(li);}
 }catch{await loading;if(request===boardRequest){el('board-list').replaceChildren();el('board-list').hidden=true;boardEmpty.hidden=true;el('board-status').textContent=common.leaderboardError;}}
 finally{if(request===boardRequest)boardTransition.finish();}
}
el('board').addEventListener('toggle',()=>{if((el('board') as HTMLDetailsElement).open)void loadBoard();});
document.querySelectorAll<HTMLButtonElement>('[data-period]').forEach(b=>b.addEventListener('click',()=>{period=b.dataset.period as LeaderboardPeriod;document.querySelectorAll<HTMLButtonElement>('[data-period]').forEach(other=>other.setAttribute('aria-pressed',String(other===b)));void loadBoard();}));
button('start').addEventListener('click',start);button('pause').addEventListener('click',pause);button('restart').addEventListener('click',()=>{if(running)pause();reset();start();});
button('privacy').addEventListener('click',()=>{pause();entry.review(()=>button('privacy').focus({preventScroll:true}));});
entry.request(()=>button('start').focus({preventScroll:true}));
for(const channel of ['sound','music'] as const)audioControls[channel].addEventListener('change',async()=>{
 const requested=audioControls[channel].checked;audioControls.sound.disabled=audioControls.music.disabled=true;
 try{if(channel==='sound')await audio.setEnabled(requested);else await audio.setMusicEnabled(requested);}
 finally{syncAudio();audioControls.sound.disabled=audioControls.music.disabled=false;}
});
function syncAudio(){for(const channel of ['sound','music'] as const)audioControls[channel].checked=audio.channels[channel];}
audio.onUnavailable=syncAudio;
button('line').addEventListener('click',()=>{lineEnabled=!lineEnabled;button('line').setAttribute('aria-pressed',String(lineEnabled));scene?.draw(run,lineEnabled);});
button('hold').addEventListener('click',()=>{hold=!hold;button('hold').setAttribute('aria-pressed',String(hold));});
async function toggleFullscreen(){try{if(document.fullscreenElement===shell)await document.exitFullscreen();else await shell.requestFullscreen();}catch{/* Browser may deny fullscreen; gameplay remains available. */}}
button('hud-fullscreen').addEventListener('click',toggleFullscreen);
function syncFullscreen(){const active=document.fullscreenElement===shell,label=active?common.exitFullscreen:common.fullscreen,control=button('hud-fullscreen');control.setAttribute('aria-pressed',String(active));control.setAttribute('aria-label',label);control.title=label;}
document.addEventListener('fullscreenchange',syncFullscreen);syncFullscreen();
function syncBindings(){document.querySelectorAll<HTMLButtonElement>('[data-circuit-bind]').forEach(b=>{const action=b.dataset.circuitBind as BindingAction;b.setAttribute('aria-pressed',String(action===binding));b.querySelector('kbd')!.textContent=action===binding?'…':keyLabel(bindings[action],common.spaceKey);});}
document.querySelectorAll<HTMLButtonElement>('[data-circuit-bind]').forEach(b=>b.addEventListener('click',()=>{binding=b.dataset.circuitBind as BindingAction;clear();syncBindings();el('key-status').textContent=t.cancel;}));
button('reset-keys').addEventListener('click',()=>{binding=null;Object.assign(bindings,DEFAULT_BINDINGS);clear();syncBindings();el('key-status').textContent='';});
function cancelBindingCapture(){if(binding===null)return;binding=null;syncBindings();el('key-status').textContent='';}
function captureBindingKey(e:KeyboardEvent){
 if(binding===null)return false;
 if(e.code==='Tab'||e.ctrlKey||e.altKey||e.metaKey){cancelBindingCapture();return false;}
 e.preventDefault();if(e.repeat||e.isComposing)return true;
 if(e.code==='Escape'){cancelBindingCapture();return true;}
 if(assignKey(bindings,binding,e.code)!=='ok'){el('key-status').textContent=t.keyError;return true;}
 binding=null;el('key-status').textContent='';syncBindings();return true;
}
el('keyboard').addEventListener('keydown',e=>{if(captureBindingKey(e))e.stopPropagation();});
document.querySelectorAll<HTMLButtonElement>('[data-circuit-bind]').forEach(b=>b.addEventListener('blur',()=>{if(binding===b.dataset.circuitBind)cancelBindingCapture();}));
document.querySelector('#game-audio-settings')!.addEventListener('close',cancelBindingCapture);
document.addEventListener('keydown',e=>{
 if(audioSettings.open)return;
 if(document.querySelector('#vehicle-dialog[open]'))return;
 if(entry.open||e.isComposing||e.ctrlKey||e.altKey||e.metaKey)return;
 if(captureBindingKey(e))return;
 const target=e.target as HTMLElement;if(!shell.contains(document.activeElement)||target.matches('input,textarea,select')||target.isContentEditable)return;
 const action=boundAction(bindings,e.code);if(!action)return;
 if(action==='pause'){if(target.closest('button,a,summary')&&e.code==='Space')return;drivingInput?.keyboard();e.preventDefault();if(!e.repeat){if(running)pause();else start();}return;}
 if(running){drivingInput?.keyboard();e.preventDefault();keyboard[action]=true;}
});
document.addEventListener('keyup',e=>{const action=boundAction(bindings,e.code);if(action&&action!=='pause')keyboard[action]=false;});
window.addEventListener('blur',()=>{pause();clear();binding=null;syncBindings();});document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});shell.addEventListener('focusout',e=>{if(e.relatedTarget instanceof Node&&!shell.contains(e.relatedTarget))pause();});
drivingInput=createRaceDrivingInput(shell,()=>running&&!failed&&!entry.open,()=>stage.focus({preventScroll:true}));
function hud(){
 const p=run.player;maxSpeed=Math.max(maxSpeed,p.speed);el('position').textContent=circuitPosition(run)+' / 8';el('lap').textContent=Math.min(run.laps,p.completed+1)+' / '+run.laps;el('lap-time').textContent=raceTime(run.phase==='finished'?p.lapTimes.at(-1)!:run.elapsed-p.lapStarted);el('best').textContent=raceTime(p.lapTimes.length?Math.min(...p.lapTimes):Number.isFinite(bestVisit)?bestVisit:null);el('gap').textContent=circuitPosition(run)===1?'—':Math.round(circuitGap(run))+' m';el('speed').textContent=speedLabel(p.speed,p.reversing);
 const count=el('countdown');count.hidden=!running||run.phase!=='countdown';const cue=run.phase==='countdown'?String(Math.ceil(run.countdown)):'GO';if(count.textContent!==cue)count.textContent=cue;
 if(running&&lastCue!==cue){audio.cue(cue==='GO'?'go':'countdown');lastCue=cue;}
 if(run.lapEvents>laps){laps=run.lapEvents;audio.cue('checkpoint');}
 document.querySelector('#circuit-damage')!.textContent=(damageFraction(p)*100).toFixed(1)+' %';document.querySelector('#circuit-speed-limit')!.textContent=Math.round(speedLimit(p)*3.6)+' km/h';document.querySelector<HTMLElement>('#circuit-condition')!.dataset.damaged=String(damageFraction(p)>0);shell.dataset.damage=String(damageFraction(p));updateDraftIndicator(shell,'circuit',p.draft);
 shell.dataset.vehicle=p.vehicleId;shell.dataset.distance=String(p.distance);shell.dataset.speed=String(p.speed);shell.dataset.lap=String(p.completed);shell.dataset.position=String(circuitPosition(run));
}
function fatal(){failed=true;pause();el('title').textContent=t.error;el('title').hidden=false;el('body').textContent='';button('start').disabled=true;button('restart').disabled=true;shell.dataset.state='error';el('overlay').hidden=false;audio.setPlaying(false);}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fatal();});
try{
 scene=createCircuitScene(canvas,stage,track.course);button('start').disabled=false;button('restart').disabled=false;shell.dataset.state='ready';menu();hud();scene.draw(run,lineEnabled);
 scene.renderer.setAnimationLoop((now:number)=>{
  let pads:ReturnType<typeof navigator.getGamepads>=[];try{pads=navigator.getGamepads?.()??[];}catch{}
  const state=gamepad.poll(Array.from(pads));analog=state.input;
  if(state.disconnected)pause();
  const eligible=!audioSettings.open&&!gameExitOpen()&&!entry.open&&!document.hidden&&!failed&&!document.querySelector('#vehicle-dialog[open]')&&shell.contains(document.activeElement);
  drivingInput?.gamepad(state,eligible);
  if(eligible){if(state.pause){if(running)pause();else start();}else if(state.resume&&!running)start();}
  const dt=previous?Math.min(.25,(now-previous)/1000):0;previous=now;
  if(running&&!failed){
   accumulator+=dt;const input=controls();while(accumulator>=FIXED_STEP&&running){stepCircuitRun(run,input,FIXED_STEP);accumulator-=FIXED_STEP;if(run.phase==='finished')finish();}
   if(running)shell.dataset.state=run.phase==='countdown'?'countdown':'running';
   Object.assign(audioRace,{speed:run.player.speed,reversing:run.player.reversing,distance:0,heading:run.player.heading,steering:run.player.steering,elapsed:run.elapsed,impact:run.impact,rail:run.rail});audio.update(audioRace,input,'circuit');
  }else if(!audioSettings.open&&!failed&&run.phase==='finished'&&!document.hidden&&!entry.open&&!document.querySelector('#vehicle-dialog[open]')&&run.cars.some(c=>c.finishTime===null)){
   // The player's result stays frozen; unfinished rivals keep racing silently.
   // Use the same capped frame clock, without catching up time spent off-tab.
   accumulator+=dt;while(accumulator>=FIXED_STEP){stepCircuitFinishers(run,FIXED_STEP);accumulator-=FIXED_STEP;}
   updateClassification();
  }else accumulator=0;
  hud();if(running||scene!.dirty)scene!.draw(run,lineEnabled);
 });
}catch(error){console.error('JackTools Racer circuit:',error);fatal();}
window.addEventListener('pagehide',()=>{toast.dispose();drivingInput?.dispose();scene?.renderer.setAnimationLoop(null);scene?.dispose();audio.dispose();clear();},{once:true});
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload();});
