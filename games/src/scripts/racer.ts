import {connectGameExit,gameExitOpen} from '../lib/game-viewport';
import {connectGameAudioSettings} from '../lib/game-audio-settings';
import {createRaceDrivingInput} from '../lib/race-driving-input';
import {createBikeView} from '../lib/bike-view';
import {addCockpitCompositing} from '../lib/cockpit-compositing';
import {selectedVehicle} from '../lib/vehicle-selection';
import {trafficVehicle} from '../lib/race-vehicle';
import {createBlindSpotWarnings} from '../lib/blind-spot-warning';
import {endlessPose} from '../lib/endless-pose';
import {endlessSurface,roadBank,BIOMES} from '../lib/race-course';
import {updateDraftIndicator} from '../lib/draft-indicator';
import {damageFraction,speedLimit} from '../lib/race-damage';
import {blindSpots} from '../lib/blind-spot';
import {speedLabel} from '../lib/player-drive';
import {createGameInformation} from '../lib/game-information';
import {createLeaderboardMenu} from './racer-leaderboard-menu';
import {bindingActions,DEFAULT_BINDINGS,assignKey,boundAction,keyLabel,type BindingAction,type KeyBindings} from '../lib/race-keyboard';
import {createRaceMirrors} from '../lib/race-mirrors';
import {laneChangeSpeed} from '../lib/traffic-tactics';
import {createRacingLine} from '../lib/racing-line';
import {guideSample} from '../lib/driving-guide';
import {missionGoals} from '../lib/race-missions';
import {createRecords,RECORDS_KEY,type Bests} from '../lib/race-records';
import {createGamepadReader,mergeDriving} from '../lib/race-gamepad';
import {biomeAt} from '../lib/race-course';
import {createBoostStrips} from '../lib/boost-strips';
import {createRaceRadar,type RadarOrientation} from '../lib/race-radar';
import {createCheckpointRun,stepCheckpointRun,resumeCheckpointRun,remainingDistance} from '../lib/checkpoint-run';
import {createCheckpointGates} from '../lib/checkpoint-gates';
import {createEnvironment,asphaltTexture} from '../lib/race-environment';
import {createRaceRoad} from '../lib/race-road';
import {RaceAudio} from '../lib/race-audio';
import {createRaceWorkshop,bikeLean} from '../lib/race-workshop';
import {gMeterReading,signedGReading} from '../lib/race-g-forces';
import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {roadAt,emptyControls,FIXED_STEP,MAX_SPEED,type Controls} from '../lib/race-engine';
import {copy} from '../lib/copy';

type Labels=ReturnType<typeof copy>;
const shell=document.querySelector<HTMLElement>('#race-shell')!;
const stage=document.querySelector<HTMLElement>('#race-stage')!;
const canvas=document.querySelector<HTMLCanvasElement>('#race-canvas')!;
const t=JSON.parse(shell.dataset.copy!) as Labels;
const leaderboard=createLeaderboardMenu(shell,t);
const entry=createGameInformation(shell.querySelector<HTMLDialogElement>('#race-entry-dialog')!,()=>setRunning(false));
const overlay=document.querySelector<HTMLElement>('#race-overlay')!;
const title=document.querySelector<HTMLElement>('#race-overlay-title')!;
const body=document.querySelector<HTMLElement>('#race-overlay-body')!;
const start=document.querySelector<HTMLButtonElement>('#race-start')!;
entry.request(()=>start.focus({preventScroll:true}));
const pause=document.querySelector<HTMLButtonElement>('#race-pause')!;
const restart=document.querySelector<HTMLButtonElement>('#race-restart')!;
const fullscreen=document.querySelector<HTMLButtonElement>('#race-hud-fullscreen')!;
const speed=document.querySelector<HTMLElement>('#race-speed')!;
const gForce=document.querySelector<HTMLElement>('#race-g-force')!;
const region=document.querySelector<HTMLElement>('#race-region')!;
const distance=document.querySelector<HTMLElement>('#race-distance')!;
const overtakes=document.querySelector<HTMLElement>('#race-overtakes')!;
const status=document.querySelector<HTMLElement>('#race-status')!;
const sound=document.querySelector<HTMLInputElement>('#race-sound')!;
const music=document.querySelector<HTMLInputElement>('#race-music')!;
const timer=document.querySelector<HTMLElement>('#race-time')!;
const remaining=document.querySelector<HTMLElement>('#race-remaining')!;
const section=document.querySelector<HTMLElement>('#race-section')!;
const radar=createRaceRadar(document.querySelector<HTMLCanvasElement>('#race-radar')!);
const countdown=document.querySelector<HTMLElement>('#race-countdown')!;
const numberFormat=new Intl.NumberFormat(document.documentElement.lang);
const points=document.querySelector<HTMLElement>('#race-points')!;
const combo=document.querySelector<HTMLElement>('#race-combo')!;
const runNote=document.querySelector<HTMLElement>('#race-run-note')!;
const padHint=document.querySelector<HTMLElement>('#race-pad-hint')!;
const gamepads=createGamepadReader();let padInput=emptyControls(),padConnected=false;
const results=document.querySelector<HTMLElement>('#race-results')!;
let announcedCheckpoint=0,lastCount='',warned=false;
let resetFrameClock:()=>void=()=>{};
const audio=new RaceAudio({sound:true,music:true});
let lineEnabled=true,holdSpeedEnabled=false,recordedRun=false;
let radarOrientation:RadarOrientation='heading';
const mapButton=document.querySelector<HTMLButtonElement>('#race-map-orientation')!;
mapButton.addEventListener('click',()=>{
 radarOrientation=radarOrientation==='heading'?'north':'heading';const heading=radarOrientation==='heading';
 mapButton.setAttribute('aria-pressed',String(heading));buttonLabel(mapButton,heading?t.radarHeading:t.radarNorth);
 document.querySelector('#race-radar-mode')!.textContent=heading?t.radarHeadingShort:t.radarNorthShort;renderFrame();
});
const lineButton=document.querySelector<HTMLButtonElement>('#race-line')!,recordButton=document.querySelector<HTMLButtonElement>('#race-records')!,clearRecordButton=document.querySelector<HTMLButtonElement>('#race-clear-records')!;
const holdSpeedButton=document.querySelector<HTMLButtonElement>('#race-hold-speed')!;
holdSpeedButton.addEventListener('click',()=>{holdSpeedEnabled=!holdSpeedEnabled;holdSpeedButton.setAttribute('aria-pressed',String(holdSpeedEnabled));buttonLabel(holdSpeedButton,holdSpeedEnabled?t.holdSpeedOn:t.holdSpeedOff);});
const recordStatus=document.querySelector<HTMLElement>('#race-record-status')!,assist=document.querySelector<HTMLElement>('#race-assist')!;
const browserStore=()=>{try{return window.localStorage;}catch{return null;}};
let records=createRecords(browserStore());
function runBests():Bests{return {distance:run.score.lastDistance,points:run.score.points,nearMisses:run.score.nearMisses,combo:run.score.bestCombo,maxSpeed:run.score.maxSpeed,missions:run.missions.completed};}
function syncRecords(){const state=records.state;recordButton.setAttribute('aria-pressed',String(state.enabled));buttonLabel(recordButton,state.enabled?t.recordsOn:t.recordsOff);clearRecordButton.hidden=!state.enabled;document.querySelector<HTMLElement>('#race-personal-bests')!.hidden=!state.enabled;const values:Record<string,string>={points:numberFormat.format(state.best.points),distance:(state.best.distance/1000).toFixed(2)+' km',combo:'×'+state.best.combo,missions:numberFormat.format(state.best.missions),near:numberFormat.format(state.best.nearMisses),speed:Math.round(state.best.maxSpeed)+' km/h'};for(const [key,value] of Object.entries(values))document.querySelector('#race-best-'+key)!.textContent=value;document.querySelector('#race-record-note')!.textContent=state.enabled?t.recordSaved:state.available?t.recordNone:t.recordUnavailable;}
lineButton.addEventListener('click',()=>{lineEnabled=!lineEnabled;lineButton.setAttribute('aria-pressed',String(lineEnabled));buttonLabel(lineButton,lineEnabled?t.lineOn:t.lineOff);renderFrame();});
recordButton.addEventListener('click',()=>{const ok=records.enable(!records.state.enabled);if(ok&&records.state.enabled&&run.phase==='finished'&&!recordedRun)recordedRun=records.finish(runBests());recordStatus.textContent=ok&&records.state.available?'':t.recordUnavailable;syncRecords();});
clearRecordButton.addEventListener('click',()=>{recordStatus.textContent=records.clear()?'':t.recordUnavailable;syncRecords();});
document.addEventListener('preferences-cleared',()=>{records.forget();syncRecords();});
window.addEventListener('storage',event=>{if(event.key===RECORDS_KEY||event.key===null){records=createRecords(browserStore());syncRecords();}});
syncRecords();
function buttonLabel(button:HTMLButtonElement,label:string){button.querySelector<HTMLElement>('[data-label]')!.textContent=label;}
function syncAudioButtons(){
 const selected=audio.channels;
 sound.checked=selected.sound;
 music.checked=selected.music;
}
audio.onUnavailable=()=>{syncAudioButtons();status.textContent=t.soundUnavailable;};
for(const [button,channel] of [[sound,'sound'],[music,'music']] as const){
 button.addEventListener('change',async()=>{
  const requested=button.checked,restoreFocus=document.activeElement===button;
  sound.disabled=true;music.disabled=true;
  if(channel==='sound')await audio.setEnabled(requested);else await audio.setMusicEnabled(requested);
  const selected=audio.channels;
  syncAudioButtons();
  if(requested&&!selected[channel])status.textContent=t.soundUnavailable;
  sound.disabled=false;music.disabled=false;
  if(restoreFocus&&(document.activeElement===document.body||document.activeElement===button))(running?stage:button).focus({preventScroll:true});
 });
}
const freshRun=()=>{const next=createCheckpointRun(crypto.getRandomValues(new Uint32Array(1))[0]);next.race.vehicleId=selectedVehicle();next.race.traffic.forEach((car,i)=>car.vehicleId=trafficVehicle(i));return next;};
let run=freshRun(),race=run.race;
let running=false,started=false,failed=false;
const keyboard=emptyControls();
const bindings:KeyBindings={...DEFAULT_BINDINGS};
const capturedKeyLabels=new Map<string,string>();
let bindingAction:BindingAction|null=null;
let drivingInput:ReturnType<typeof createRaceDrivingInput>|undefined;
function clearInput(){Object.assign(keyboard,emptyControls());drivingInput?.reset();}
const controls=():Controls=>({...mergeDriving(keyboard,drivingInput?.read()??padInput),holdSpeed:holdSpeedEnabled});
function showOverlay(){
 const finished=run.phase==='finished';overlay.hidden=false;results.hidden=!finished;runNote.hidden=!finished;restart.hidden=!started||finished;document.getElementById('race-result-support')!.hidden=!finished;
 buttonLabel(start,finished?t.restart:started?t.resume:t.start);title.textContent=finished?t.timeUp:started?t.paused:t.ready;title.hidden=!finished;
 body.textContent='';body.hidden=true;
 updateStory();
 if(finished){document.querySelector('#race-result-distance')!.textContent=(run.score.lastDistance/1000).toFixed(2)+' km';document.querySelector('#race-result-checkpoints')!.textContent=String(run.completed);document.querySelector('#race-result-overtakes')!.textContent=String(race.overtakes);document.querySelector('#race-result-points')!.textContent=numberFormat.format(run.score.points);document.querySelector('#race-result-near')!.textContent=String(run.score.nearMisses);document.querySelector('#race-result-combo')!.textContent='×'+run.score.bestCombo;document.querySelector('#race-result-top')!.textContent=String(Math.round(run.score.maxSpeed));}
}
let renderFrame:()=>void=()=>{};
function setRunning(next:boolean,focusButton=false){
 if((next&&gameExitOpen())||failed||(next&&(run.phase==='finished'||entry.open)))return;
 if(next&&!entry.accepted){entry.request(()=>setRunning(true,focusButton));return;}
  if(next&&!started)leaderboard.start(race.courseSeed);
 if(next&&!running&&started){resumeCheckpointRun(run);lastCount='';}
 cancelBindingCapture();
 running=next;clearInput();resetFrameClock();
 shell.dataset.state=next?(run.phase==='countdown'?'countdown':'running'):started?'paused':'ready';
 if(next){started=true;overlay.hidden=true;stage.focus({preventScroll:true});status.textContent=t.start;}
 else {showOverlay();if(focusButton)start.focus({preventScroll:true});status.textContent=t.paused;}
 audio.setPlaying(next);renderFrame();
}
connectGameExit(shell,{hasProgress:()=>started&&run.phase!=='finished'&&!failed,pause:()=>{if(running)setRunning(false);}});
const audioSettings=connectGameAudioSettings(shell,{
 controls:{sound,music},canOpen:()=>!failed&&!entry.open,
 isRunning:()=>running,pause:()=>setRunning(false),
 resume:()=>{if(started&&run.phase!=='finished')setRunning(true);},
});
window.addEventListener('racer:vehicle',()=>{if(race.vehicleId===selectedVehicle())return;run=freshRun();race=run.race;recordedRun=false;announcedCheckpoint=0;lastCount='';warned=false;started=false;pause.disabled=false;setRunning(false);});
function resetRun(){recordedRun=false;run=freshRun();race=run.race;announcedCheckpoint=0;lastCount='';warned=false;started=false;pause.disabled=false;setRunning(true);}
function finishRun(){
 leaderboard.finish({points:run.score.points,distanceMm:Math.round(run.score.lastDistance*1000),checkpoints:run.completed,elapsedMs:Math.round(race.elapsed*1000),overtakes:race.overtakes,nearMisses:run.score.nearMisses,missions:run.missions.completed,collisions:run.collisions,maxSpeedKmh:Math.ceil(run.score.maxSpeed)});
 if(records.state.enabled&&!recordedRun){recordedRun=records.finish(runBests());if(!recordedRun&&!records.state.available)recordStatus.textContent=t.recordUnavailable;syncRecords();}running=false;audio.setPlaying(false);clearInput();shell.dataset.state='finished';pause.disabled=true;countdown.hidden=true;showOverlay();status.textContent=t.timeUp;start.focus({preventScroll:true});}
function updateStory(){
 const m=run.missions;
 document.querySelector('#race-stat-missions')!.textContent=String(m.completed);document.querySelector('#race-stat-clean')!.textContent=Math.floor(m.longestClean)+' m';document.querySelector('#race-stat-section')!.textContent=t.regionNames[m.bestSection.biome]+' · '+Math.floor(m.bestSection.metres)+' m';document.querySelector('#race-stat-streak')!.textContent=String(run.score.bestStreak);document.querySelector('#race-stat-visited')!.textContent=m.visited.size+' / '+BIOMES.length;document.querySelector('#race-visited-names')!.textContent=[...m.visited].map(b=>t.regionNames[b]).join(' · ');
}
function updateGameplayHud(){
 const a=run.missions.active;document.querySelector('#race-mission-title')!.textContent=t.missionNames[a.biome];document.querySelector('#race-mission-progress')!.textContent=a.completed?'✓ +750':Math.floor(a.progress)+' / '+missionGoals[a.biome]+(['city','forest','harbor'].includes(a.biome)?'':a.biome==='desert'?' s':' m');

 assist.hidden=!lineEnabled;if(lineEnabled){const guide=guideSample(race.distance,race.speed,race.courseSeed);assist.dataset.pace=guide.state;document.querySelector('#race-assist-state')!.textContent=guide.state==='brake'?t.brakeNow:guide.state==='perfect'?t.paceGood:t.accelerateNow;document.querySelector('#race-assist-speed')!.textContent=Math.round(guide.target*3.6)+' km/h';}

 points.textContent=numberFormat.format(run.score.points);combo.textContent='×'+run.score.multiplier;combo.dataset.active=String(run.score.multiplier>1);
 const seconds=Math.ceil(Math.max(0,run.timeLeft));timer.textContent=String(seconds)+' s';timer.dataset.penalty=String(run.penaltyRemaining>0);shell.dataset.collisions=String(run.collisions);shell.dataset.penaltySeconds=String(run.penaltySeconds);
 remaining.textContent=String(Math.ceil(remainingDistance(run)))+' m';section.textContent=String(run.section).padStart(2,'0');
 const label=run.phase==='countdown'?String(Math.ceil(run.countdown)):run.phase==='racing'&&run.goRemaining>0?t.go:'';
 countdown.hidden=!running||!label;
 if(label!==lastCount){countdown.textContent=label;if(running&&label)audio.cue(label===t.go?'go':'countdown');lastCount=label;}
 const warning=run.phase==='racing'&&run.timeLeft<=10;shell.dataset.timeWarning=String(warning);
 if(running&&warning&&!warned){warned=true;status.textContent=t.warning;}else if(!warning)warned=false;
 audio.timeWarning(run.timeLeft,running&&run.phase==='racing');
 if(run.completed>announcedCheckpoint){announcedCheckpoint=run.completed;status.textContent=t.bonus.replace('{seconds}',String(Math.round(run.lastBonus*10)/10));audio.cue('checkpoint');}
 if(running)shell.dataset.state=run.phase==='countdown'?'countdown':'running';
 shell.dataset.phase=run.phase;shell.dataset.timeLeft=String(run.timeLeft);shell.dataset.checkpoints=String(run.completed);shell.dataset.boost=run.race.boostPhase;
}
function fatal(message:string){failed=true;running=false;audio.setPlaying(false);clearInput();shell.dataset.state='error';countdown.hidden=true;results.hidden=true;overlay.hidden=false;title.textContent='JackTools Racer';title.hidden=false;body.hidden=false;body.textContent=message;start.disabled=true;pause.disabled=true;restart.disabled=true;status.textContent=message;}
start.addEventListener('click',()=>{if(run.phase==='finished')resetRun();else setRunning(true);});
pause.addEventListener('click',()=>setRunning(!running,true));
restart.addEventListener('click',resetRun);
const privacyMenu=document.querySelector<HTMLButtonElement>('#race-privacy')!;
privacyMenu.addEventListener('click',()=>{
 if(running)setRunning(false);
 clearInput();entry.review(()=>privacyMenu.focus({preventScroll:true}));
});
fullscreen.addEventListener('click',async()=>{try{if(document.fullscreenElement===shell)await document.exitFullscreen();else if(shell.requestFullscreen)await shell.requestFullscreen();else status.textContent=t.fullscreenError;}catch{status.textContent=t.fullscreenError;}});
function syncFullscreen(){const active=document.fullscreenElement===shell,label=active?t.exitFullscreen:t.fullscreen;fullscreen.setAttribute('aria-pressed',String(active));fullscreen.setAttribute('aria-label',label);fullscreen.title=label;}
document.addEventListener('fullscreenchange',syncFullscreen);syncFullscreen();
const bindingButtons=[...document.querySelectorAll<HTMLButtonElement>('[data-bind-action]')];
const keyStatus=document.querySelector<HTMLElement>('#race-key-status')!;
const actionLabels:Record<BindingAction,string>={gas:t.accelerate,brake:t.brake,left:t.left,right:t.right,pause:t.pause};
function syncKeyBindings(){
 for(const action of bindingActions){
  const label=capturedKeyLabels.get(bindings[action])??keyLabel(bindings[action],t.spaceKey);
  document.querySelectorAll<HTMLElement>('[data-keycap="'+action+'"]').forEach(cap=>{cap.textContent=label;});
 }
 for(const button of bindingButtons){const active=button.dataset.bindAction===bindingAction;button.setAttribute('aria-pressed',String(active));button.dataset.capturing=String(active);}
}
function cancelBindingCapture(){if(bindingAction===null)return;bindingAction=null;syncKeyBindings();keyStatus.textContent=t.keyCancelled;}
for(const button of bindingButtons){
 button.addEventListener('click',()=>{
  if(running)setRunning(false);clearInput();bindingAction=button.dataset.bindAction as BindingAction;
  keyStatus.textContent=t.chooseKey.replace('{action}',actionLabels[bindingAction]);syncKeyBindings();
 });
 button.addEventListener('blur',()=>{if(bindingAction===button.dataset.bindAction)cancelBindingCapture();});
}
document.querySelector('#race-default-keys')!.addEventListener('click',()=>{
 cancelBindingCapture();clearInput();Object.assign(bindings,DEFAULT_BINDINGS);capturedKeyLabels.clear();syncKeyBindings();keyStatus.textContent=t.keysReset;
});
syncKeyBindings();
function captureBindingKey(event:KeyboardEvent){
 if(bindingAction===null)return false;
  if(event.code==='Tab'||event.ctrlKey||event.altKey||event.metaKey){cancelBindingCapture();return false;}
  event.preventDefault();
  if(event.code==='Escape'){cancelBindingCapture();return true;}
  if(event.repeat||event.isComposing)return true;
  const result=assignKey(bindings,bindingAction,event.code);
  if(result!=='ok'){keyStatus.textContent=result==='duplicate'?t.keyDuplicate:t.keyReserved;return true;}
  if(event.key.length===1&&event.code!=='Space')capturedKeyLabels.set(event.code,event.key.toLocaleUpperCase(document.documentElement.lang));
  bindingAction=null;clearInput();syncKeyBindings();keyStatus.textContent=t.keyChanged;return true;
}
const keyboardPanel=document.querySelector<HTMLElement>('#race-keyboard')!;
keyboardPanel.addEventListener('keydown',event=>{if(captureBindingKey(event))event.stopPropagation();});
document.querySelector('#game-audio-settings')!.addEventListener('close',cancelBindingCapture);
document.addEventListener('keydown',event=>{
 if(audioSettings.open)return;
 if(document.querySelector('#vehicle-dialog[open]'))return;
 if(captureBindingKey(event))return;
 const target=event.target as HTMLElement;
 if(event.isComposing||event.ctrlKey||event.altKey||event.metaKey||target.matches('input,textarea,select')||target.isContentEditable)return;
 if(!shell.contains(document.activeElement))return;
 const action=boundAction(bindings,event.code);if(!action)return;
 if(action==='pause'){
  // Native Space activation remains available for focused menu controls.
  if(event.code==='Space'&&target.closest('button,a,summary,[role="button"]'))return;
  drivingInput?.keyboard();event.preventDefault();if(!event.repeat&&run.phase!=='finished')setRunning(!running,!running);return;
 }
 if(!running)return;drivingInput?.keyboard();event.preventDefault();keyboard[action]=true;
});
document.addEventListener('keyup',event=>{const action=boundAction(bindings,event.code);if(action&&action!=='pause')keyboard[action]=false;});
window.addEventListener('blur',()=>{cancelBindingCapture();if(running)setRunning(false);else clearInput();});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&running)setRunning(false);});
// Do not trap keyboard navigation. Moving to menus/links pauses immediately.
shell.addEventListener('focusout',event=>{if(running&&event.relatedTarget instanceof Node&&!shell.contains(event.relatedTarget))setRunning(false);});
drivingInput=createRaceDrivingInput(shell,()=>running&&!failed&&!entry.open,()=>stage.focus({preventScroll:true}));
function pollGamepad(){
 let pads:ReturnType<typeof navigator.getGamepads>=[];try{pads=navigator.getGamepads?.()??[];}catch{}
 const state=gamepads.poll(Array.from(pads));padInput=state.input;
 if(state.connected!==padConnected){padConnected=state.connected;padHint.hidden=!padConnected;padHint.textContent=padConnected?t.gamepadDetected:'';}
 if(state.disconnected&&running){setRunning(false,true);body.hidden=false;body.textContent=t.gamepadLost;status.textContent=t.gamepadLost;}
 const eligible=!audioSettings.open&&!gameExitOpen()&&!entry.open&&!document.querySelector('#vehicle-dialog[open]')&&started&&!failed&&!document.hidden&&run.phase!=='finished'&&shell.contains(document.activeElement);
 drivingInput?.gamepad(state,eligible);
 if(!eligible)return;
 if(state.pause)setRunning(!running,true);else if(state.resume&&!running)setRunning(true);
}
canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();fatal(t.lost);});

try{init();}catch(error){console.error('JackTools Racer renderer:',error);fatal(t.error);}
function init(){
 // Retain the completed frame across browser compositing/repaints.
 // A resize must also redraw synchronously rather than exposing an empty canvas.
 const renderer=new THREE.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',preserveDrawingBuffer:true});
 renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.5));
 renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.18;
 const scene=new THREE.Scene();scene.background=new THREE.Color('#070b1e');scene.fog=new THREE.FogExp2('#241736',.0011);
 const camera=new THREE.PerspectiveCamera(70,16/9,.08,1600);
 // Camera-space bodywork needs its own depth buffer: otherwise the downward
 // road camera buries low chassis parts under the asphalt. Do not raise the wing
 // to compensate. Keep normal depth testing *within* the cockpit.
 const cockpitScene=new THREE.Scene();cockpitScene.add(camera);
 scene.add(new THREE.HemisphereLight('#b0d0ff','#342446',2.6));
 const light=new THREE.DirectionalLight('#ffcee9',3.1);light.position.set(-20,60,20);scene.add(light);
 const renderTarget=new THREE.WebGLRenderTarget(1,1,{type:THREE.HalfFloatType,samples:4});
 const composer=new EffectComposer(renderer,renderTarget);composer.addPass(new RenderPass(scene,camera));
 const bloom=new UnrealBloomPass(new THREE.Vector2(1,1),.35,.25,.85);
 const cockpitCompositing=addCockpitCompositing(composer,cockpitScene,camera,bloom);composer.addPass(new OutputPass());
 const asphalt=new THREE.MeshStandardMaterial({color:'#9ba7c7',map:asphaltTexture(),roughness:.55,metalness:.3,side:THREE.DoubleSide});
 const warnings=createBlindSpotWarnings(stage);
 const workshop=createRaceWorkshop(),driver=workshop.cockpit(),cockpit=driver.group;camera.add(cockpit);
 cockpitScene.add(new THREE.HemisphereLight('#b0d0ff','#342446',2.6));cockpitScene.add(light.clone());
 const cockpitFill=new THREE.PointLight('#9abaff',1.2,5,1);cockpitFill.position.set(0,.35,-.35);camera.add(cockpitFill);
 const road=createRaceRoad(scene,asphalt);
 const environment=createEnvironment(scene);
 const gates=createCheckpointGates(scene,t.checkpoint);
 const boosts=createBoostStrips(scene);
 const racingLine=createRacingLine(scene);
 const traffic=race.traffic.map((_,i)=>{const car=workshop.traffic(i);scene.add(car);return car;});
 stage.dataset.bikes=String(traffic.filter(model=>model.userData.vehicleId==='future-bike').length);
 const mirrors=createRaceMirrors(renderer,scene,cockpit,driver.mirrors,roadAt,()=>endlessPose(race.distance,race.offset,race.heading,race.courseSeed));
 const bikeView=createBikeView();
 const aim=new THREE.Vector3();const reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 let hudTime=0;let portraitOffset=0,surfaceWidth=0,surfaceHeight=0;
 function draw(forceMirrors=false){
  road.update(race.distance,race.courseSeed);environment.update(race.distance,race.courseSeed,reducedMotion?0:race.elapsed);gates.update(run);boosts.update(race);racingLine.update(race,lineEnabled);audio.update(race,controls());updateGameplayHud();radar.update(run,radarOrientation);
  const pose=endlessPose(race.distance,race.offset,race.heading,race.courseSeed);
  camera.position.copy(pose.position).addScaledVector(pose.up,race.vehicleId==='future-bike'?1.23:1.45);camera.up.copy(pose.up);aim.copy(camera.position).addScaledVector(pose.forward,45).addScaledVector(pose.up,race.vehicleId==='future-bike'?-5:-14);camera.lookAt(aim);
  if(race.vehicleId!=='future-bike'&&!reducedMotion&&running)camera.rotateZ(-race.steering*.008*race.speed/MAX_SPEED);
  const motion=!reducedMotion&&running;
  cockpit.position.y=(race.vehicleId==='future-bike'?0:portraitOffset)+(motion?Math.sin(race.distance*1.6)*.003*race.speed/MAX_SPEED+Math.sin(race.elapsed*58)*race.impact*.012:0);
  cockpit.rotation.x=motion?race.acceleration*.001:0;
  // Steering articulates wheels/hands only. No steering-driven chassis/wing roll.
  cockpit.rotation.z=motion?Math.sin(race.elapsed*49)*race.impact*.016:0;
  driver.setVehicle(race.vehicleId??'future-racer');shell.dataset.vehicle=race.vehicleId;
  driver.update(race.speed,race.distance,race.steering,motion,race.gForces,race.reversing);
  const view=bikeView.update(race.elapsed,race.speed,race.gForces.lateral,race.vehicleId==='future-bike',reducedMotion);
  if(race.vehicleId==='future-bike'){camera.rotateZ(view.camera);cockpit.rotation.z=view.cockpit;}
  stage.dataset.lean=String(race.vehicleId==='future-bike'?-view.lean:cockpit.rotation.z);stage.dataset.cameraRoll=String(view.camera);stage.dataset.cockpitRoll=String(cockpit.rotation.z);
  race.traffic.forEach((car,i)=>{
   const m=traffic[i],z=car.distance-race.distance,lateral=Math.max(-laneChangeSpeed(car),Math.min(laneChangeSpeed(car),(car.target-car.offset)*2));
   const heading=Math.atan2(roadAt(car.distance+1,race.courseSeed).x-roadAt(car.distance-1,race.courseSeed).x,2)+Math.atan2(lateral,Math.max(20,car.speed));
   const pose=endlessPose(car.distance,car.offset,heading,race.courseSeed);
   const delta=race.elapsed-(m.userData.leanTime??race.elapsed);
   if(delta>0&&delta<.5){
    const lateralG=car.speed*(heading-(m.userData.leanHeading??heading))/delta/9.80665;
    m.userData.lean=(m.userData.lean??0)+(bikeLean(car.speed,lateralG)-(m.userData.lean??0))*(1-Math.exp(-delta*8));
   }else if(delta<0||delta>=.5)m.userData.lean=0;
   m.userData.leanHeading=heading;m.userData.leanTime=race.elapsed;
   workshop.updateTrafficBrake(m,car.brake,race.elapsed,reducedMotion,m.userData.lean??0);m.visible=z> -300&&z<1100;m.position.copy(pose.position);m.position.z=z;
   m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(pose.right,pose.up,pose.forward));
  });
  warnings.update(blindSpots(race,race.traffic,(distance,offset)=>{const p=endlessSurface(distance,-offset,0,race.courseSeed);return {x:-p.x,y:p.y,z:distance};},undefined,-roadBank(race.distance,race.courseSeed)),race.elapsed,reducedMotion);
  camera.updateMatrixWorld(true);mirrors.update(race,forceMirrors);cockpitCompositing.setVehicle(race.vehicleId);composer.render();
  region.textContent=t.regionNames[biomeAt(race.distance,race.courseSeed)];
  document.querySelector('#race-damage')!.textContent=(damageFraction(race)*100).toFixed(1)+' %';document.querySelector('#race-speed-limit')!.textContent=Math.round(speedLimit(race)*3.6)+' km/h';document.querySelector<HTMLElement>('#race-condition')!.dataset.damaged=String(damageFraction(race)>0);shell.dataset.damage=String(damageFraction(race));updateDraftIndicator(shell,'race',race.draft);
  speed.textContent=speedLabel(race.speed,race.reversing);distance.textContent=(race.distance/1000).toFixed(2)+' km';overtakes.textContent=String(race.overtakes);
  gForce.textContent=gMeterReading(race.gForces.total).value.toFixed(1);
 document.querySelector('#race-g-lateral')!.textContent=signedGReading(race.gForces.lateral).toFixed(1);
 document.querySelector('#race-g-longitudinal')!.textContent=signedGReading(race.gForces.longitudinal).toFixed(1);
  // Debuggable state on the element also makes browser integration tests independent of rendering pixels.
  hudTime+=FIXED_STEP;if(hudTime>.1){shell.dataset.distance=String(race.distance);shell.dataset.offset=String(race.offset);hudTime=0;}
 }
 renderFrame=()=>draw(true);
 function resize(){const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h||w===surfaceWidth&&h===surfaceHeight)return;surfaceWidth=w;surfaceHeight=h;camera.aspect=w/h;
  const portraitScale=Math.max(1,1.3/camera.aspect);
  camera.fov=THREE.MathUtils.radToDeg(2*Math.atan(Math.tan(THREE.MathUtils.degToRad(70)/2)*portraitScale));
  portraitOffset=-(portraitScale-1)*.22;cockpit.position.y=race.vehicleId==='future-bike'?0:portraitOffset;
  camera.updateProjectionMatrix();renderer.setSize(w,h,false);composer.setSize(w,h);if(!failed)draw(true);}
 const observer=new ResizeObserver(resize);observer.observe(stage);resize();
 start.disabled=false;pause.disabled=false;restart.disabled=false;shell.dataset.state='ready';showOverlay();
 let previous=0,accumulator=0;resetFrameClock=()=>{previous=0;accumulator=0;};
 renderer.setAnimationLoop((now:number)=>{
  pollGamepad();
  const dt=previous?Math.min((now-previous)/1000,.25):0;previous=now;
  if(!running||failed){accumulator=0;return;}
  accumulator+=dt;const input=controls();while(accumulator>=FIXED_STEP&&running){stepCheckpointRun(run,input,FIXED_STEP);accumulator-=FIXED_STEP;if(run.phase==='finished')finishRun();}
  draw();
 });
 window.addEventListener('pagehide',()=>{drivingInput?.dispose();warnings.dispose();renderer.setAnimationLoop(null);mirrors.dispose();audio.dispose();observer.disconnect();clearInput();const geometries=new Set<THREE.BufferGeometry>(),materials=new Set<THREE.Material>();[scene,cockpitScene].forEach(root=>root.traverse(object=>{if(object instanceof THREE.Mesh||object instanceof THREE.LineSegments||object instanceof THREE.Points){geometries.add(object.geometry);for(const material of Array.isArray(object.material)?object.material:[object.material])materials.add(material);}}));geometries.forEach(g=>g.dispose());materials.forEach(m=>{const map=(m as THREE.MeshStandardMaterial).map;if(map)map.dispose();m.dispose();});cockpitCompositing.dispose();bloom.dispose();composer.dispose();renderer.dispose();},{once:true});
 // A back-forward cache restoration reinitializes resources rather than reusing a disposed renderer.
 window.addEventListener('pageshow',event=>{if(event.persisted)window.location.reload();});
}
