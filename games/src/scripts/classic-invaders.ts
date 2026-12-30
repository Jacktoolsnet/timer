import {connectGameExit,gameExitOpen} from '../lib/game-viewport';
import {connectGameAudioSettings} from '../lib/game-audio-settings';
import {POWER_KINDS,timedPower} from '../lib/invaders-powerups';
import {waveStartCue} from '../lib/invaders-wave-flow';
import {specialWave} from '../lib/invaders-special-waves';
import {invadersSpecialCopy} from '../lib/invaders-special-copy';
import {drawInvadersLives} from '../lib/invaders-lives';
import {invadersPowerCopy} from '../lib/invaders-power-copy';
import {createInvadersDamage} from '../lib/invaders-damage';
import {createInvadersLeaderboardMenu} from './invaders-leaderboard-menu';
import {invadersBoardCopy} from '../lib/invaders-board-copy';
import {invadersFinalResult} from '../lib/invaders-leaderboard';
import {InvadersLaserAudio} from '../lib/invaders-laser-audio';
import {InvadersMusic} from '../lib/invaders-music';
import {invadersTension} from '../lib/invaders-music-score';
import {newClassic,startClassic,stepClassic,formationInterval,type ClassicInput} from '../lib/classic-invaders-engine';
import {createClassicScene} from '../lib/classic-invaders-scene';
import {classicCopy} from '../lib/classic-invaders-copy';
import {invadersCopy} from '../lib/invaders-copy';
import {ACK_KEY,invadersConfirmationStore} from '../lib/invaders-storage';
import {createRaceEntry} from '../lib/race-entry';
import {createRaceTouchpad} from '../lib/race-touchpad';
import type {Language} from '../lib/i18n';
const lang=document.documentElement.lang as Language,c=classicCopy[lang]??classicCopy.en,t=invadersCopy[lang]??invadersCopy.en;
const specialCopy=invadersSpecialCopy[lang]??invadersSpecialCopy.en;
const powerCopy=invadersPowerCopy[lang]??invadersPowerCopy.en;
const el=<E extends HTMLElement=HTMLElement>(id:string)=>document.querySelector<E>('#classic-'+id)!;
const gate=<E extends HTMLElement=HTMLElement>(id:string)=>document.querySelector<E>('#invaders-'+id)!;
const shell=el('shell'),stage=el('stage'),overlay=el('overlay'),canvas=el<HTMLCanvasElement>('canvas'),entry=gate<HTMLDialogElement>('entry');
let ending=false,endingTimer:ReturnType<typeof setTimeout>|undefined;
let run=newClassic(),running=false,failed=false,previous=0,accumulator=0,countdownUntil=0,countdownNumber=-1,source='screen',firePointer:number|null=null,heldFire=false;
const leaderboard=createInvadersLeaderboardMenu(shell,invadersBoardCopy(lang));
const damage=createInvadersDamage(el('damage'));
const keys=new Set<string>(),checked=(id:string)=>el<HTMLInputElement>(id).checked;
let scene:ReturnType<typeof createClassicScene>|undefined;
const pad=createRaceTouchpad(el('pad'),()=>running&&!countdownUntil&&run.phase==='playing'&&source==='screen'&&!entry.open,()=>stage.focus({preventScroll:true}));
function clear(){keys.clear();pad.reset();heldFire=false;const id=firePointer;firePointer=null;if(id!==null&&el('fire').hasPointerCapture(id))el('fire').releasePointerCapture(id);el('fire').dataset.held='false';}
function changeSource(next:string){if(source!==next)clear();source=next;shell.dataset.controls=next;}
let audio:AudioContext|undefined,music:InvadersMusic|undefined,laser:InvadersLaserAudio|undefined;const nodes=new Set<OscillatorNode>();
function syncMusic(){const playing=running&&!countdownUntil&&!failed;music?.setEnabled(checked('music'));music?.setPlaying(playing);shell.dataset.music=playing&&checked('music')?'playing':'silent';}
function unlock(){if(!checked('sound')&&!checked('music'))return;try{audio??=new AudioContext();music??=new InvadersMusic(audio,audio.destination);laser??=new InvadersLaserAudio(audio,audio.destination);void audio.resume().catch(()=>{});syncMusic();}catch{/* Silent play still works. */}}
function silenceEffects(){laser?.stop();for(const o of nodes){try{o.stop();}catch{}o.disconnect();}nodes.clear();}
function silence(){silenceEffects();music?.setPlaying(false);shell.dataset.music='silent';void audio?.suspend().catch(()=>{});}
function tone(freq:number,duration:number,type:OscillatorType='triangle',delay=0,volume=.05){
 if(!audio||audio.state!=='running'||!checked('sound'))return;const o=audio.createOscillator(),g=audio.createGain(),at=audio.currentTime+delay;o.type=type;o.frequency.setValueAtTime(freq,at);o.frequency.exponentialRampToValueAtTime(Math.max(45,freq*.55),at+duration);g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(volume,at+.006);g.gain.exponentialRampToValueAtTime(.0001,at+duration);o.connect(g).connect(audio.destination);nodes.add(o);o.start(at);o.stop(at+duration+.01);o.onended=()=>{nodes.delete(o);o.disconnect();g.disconnect();};
}
let announcedRun=run,announcedWave=0,waveCueCount=0;
function announceWave(){
 if(announcedRun!==run){announcedRun=run;announcedWave=0;waveCueCount=0;}
 if(announcedWave===run.wave)return;
 announcedWave=run.wave;waveCueCount++;shell.dataset.waveCueCount=String(waveCueCount);
 for(const note of waveStartCue(run.wave))tone(note.frequency,note.duration,'sine',note.delay,note.volume);
}
function hideCountdown(){countdownUntil=0;countdownNumber=-1;el('countdown').hidden=true;}
function menu(){el('wave-banner').hidden=true;el('title').textContent=failed?'WebGL':run.phase==='gameover'?t.finished:run.phase==='ready'?c.ready:t.paused;el('body').textContent=failed?t.error:run.phase==='gameover'?(run.reason==='invasion'?c.invasion:c.lost):c.pitch;el('start').querySelector('[data-label]')!.textContent=run.phase==='gameover'?t.restart:run.phase==='ready'?c.start:t.resume;el('restart').hidden=run.phase==='ready'||run.phase==='gameover';el('result').hidden=run.phase!=='gameover';el('result-support').hidden=run.phase!=='gameover';el('final-score').textContent=String(run.score);el('final-wave').textContent=String(run.wave);el('final-kills').textContent=String(run.kills);overlay.hidden=false;}
function completeEnding(){if(!ending)return;ending=false;clearTimeout(endingTimer);endingTimer=undefined;damage.stopTransient();shell.dataset.state=failed?'error':'gameover';menu();el('start').focus({preventScroll:true});const result=invadersFinalResult(run);if(result&&confirmations.accepted&&!failed)leaderboard.finish(result);}
function beginEnding(){running=false;ending=true;clear();hideCountdown();previous=accumulator=0;silence();overlay.hidden=true;shell.dataset.state='ending';damage.draw(run);endingTimer=setTimeout(completeEnding,damage.endDelay);}
function pause(){if(ending){completeEnding();return;}damage.stopTransient();hideCountdown();if(!running){clear();return;}running=false;clear();previous=accumulator=0;silence();shell.dataset.state=run.phase==='gameover'?'gameover':'paused';menu();el('start').focus({preventScroll:true});}
function start(){if(failed||running||ending||gameExitOpen())return;if(!confirmations.accepted){confirmations.request(()=>el('start').focus({preventScroll:true}));return;}if(run.phase==='gameover'){run=newClassic();music?.restart();scene?.draw(run);}if(run.phase==='ready')leaderboard.start(run.seed);startClassic(run);running=true;clear();previous=accumulator=0;overlay.hidden=true;el('wave-banner').hidden=true;shell.dataset.state='countdown';el('count').textContent='3';countdownNumber=-1;countdownUntil=-1;el('countdown').hidden=false;hud();stage.focus({preventScroll:true});unlock();}
// Use the same gate as Racer; keep the existing, separate Invaders marker.
connectGameExit(shell,{hasProgress:()=>!failed&&run.phase!=='ready'&&run.phase!=='gameover',pause});
const confirmations=createRaceEntry(entry,()=>{leaderboard.cancel();pause();clear();},{storageKey:ACK_KEY,store:invadersConfirmationStore,ids:{confirm:'invaders-confirm',revoke:'invaders-revoke',status:'invaders-entry-save-status'}});
el('review').addEventListener('click',()=>{pause();confirmations.review(()=>el('review').focus({preventScroll:true}));});
el('start').addEventListener('click',start);el('restart').addEventListener('click',()=>{pause();run=newClassic();music?.restart();scene?.draw(run);start();});el('pause').addEventListener('click',pause);
for(const id of ['sound','music'])el(id).addEventListener('change',()=>{if(!checked('sound'))silenceEffects();syncMusic();if(running&&(checked('sound')||checked('music')))unlock();else if(!checked('sound')&&!checked('music'))void audio?.suspend().catch(()=>{});});
const audioSettings=connectGameAudioSettings(shell,{
 controls:{sound:el<HTMLInputElement>('sound'),music:el<HTMLInputElement>('music')},
 canOpen:()=>!failed&&!ending&&confirmations.accepted&&!entry.open,
 isRunning:()=>running,pause,resume:()=>{if(run.phase!=='ready'&&run.phase!=='gameover')start();},
});
async function toggleFullscreen(){try{if(document.fullscreenElement===shell)await document.exitFullscreen();else await shell.requestFullscreen();}catch{/* Unsupported fullscreen must not interrupt play. */}finally{if(running)stage.focus({preventScroll:true});}}
for(const id of ['fullscreen','hud-fullscreen'])el(id).addEventListener('click',toggleFullscreen);
function syncFullscreen(){const active=document.fullscreenElement===shell,label=active?t.exitFullscreen:t.fullscreen;for(const id of ['fullscreen','hud-fullscreen']){const button=el(id);button.setAttribute('aria-pressed',String(active));button.setAttribute('aria-label',label);button.title=label;const text=button.querySelector('[data-label]');if(text)text.textContent=label;}}
document.addEventListener('fullscreenchange',syncFullscreen);syncFullscreen();
document.addEventListener('keydown',e=>{
 if(audioSettings.open)return;
 if(ending||entry.open||leaderboard.isPreviewOpen()||!shell.contains(document.activeElement)||e.isComposing||e.altKey||e.ctrlKey||e.metaKey||(e.target as HTMLElement).closest('input,textarea,select'))return;
 if(e.code==='KeyP'){e.preventDefault();if(!e.repeat){if(running)pause();else start();}return;}
 if((e.target as HTMLElement).closest('a,button'))return;
 if(running&&['ArrowLeft','ArrowRight','KeyA','KeyD','Space'].includes(e.code)){e.preventDefault();if(countdownUntil)return;changeSource('keyboard');keys.add(e.code);}
});document.addEventListener('keyup',e=>keys.delete(e.code));
stage.addEventListener('pointerdown',e=>{if(running&&(e.pointerType==='touch'||e.pointerType==='pen'))changeSource('screen');},true);
el('fire').addEventListener('pointerdown',e=>{if(!running||countdownUntil||run.phase!=='playing'||firePointer!==null||e.pointerType==='mouse'&&e.button!==0)return;e.preventDefault();firePointer=e.pointerId;el('fire').setPointerCapture(e.pointerId);heldFire=true;el('fire').dataset.held='true';stage.focus({preventScroll:true});});
for(const type of ['pointerup','pointercancel','lostpointercapture'])el('fire').addEventListener(type,e=>{if((e as PointerEvent).pointerId===firePointer){const id=firePointer;firePointer=null;heldFire=false;el('fire').dataset.held='false';if(id!==null&&el('fire').hasPointerCapture(id))el('fire').releasePointerCapture(id);}});el('fire').addEventListener('contextmenu',e=>e.preventDefault());
window.addEventListener('blur',pause);window.addEventListener('resize',clear);document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});shell.addEventListener('focusout',e=>{if(running&&e.relatedTarget instanceof Node&&!shell.contains(e.relatedTarget))pause();});
let shownSummary:typeof run.waveSummary=null;
function hud(){
 for(const kind of POWER_KINDS){const badge=shell.querySelector<HTMLElement>('[data-power='+kind+']')!;const remaining=timedPower(run,kind);badge.hidden=kind==='shield'?!run.powerShield:kind==='repair'?!(run.powerNotice>0&&run.lastPower==='repair'):remaining<=0;badge.querySelector('[data-power-time]')!.textContent=remaining>0?Math.ceil(remaining)+' '+powerCopy.seconds:'';}
 const supply=run.pickups[0];el('supply').hidden=!supply;el('supply').textContent=supply?powerCopy.incoming+': '+powerCopy[supply.kind]+' ↓':'';
 const notice=run.shieldPulse>0?powerCopy.blocked:run.powerNotice>0&&run.lastPower?powerCopy.collected+': '+powerCopy[run.lastPower]:'';
 el('power-notice').hidden=!notice;if(el('power-notice').textContent!==notice)el('power-notice').textContent=notice;
 shell.dataset.powerShield=String(run.powerShield);shell.dataset.doubleTime=String(run.doubleTime);shell.dataset.powerCollected=String(run.powerCollected);shell.dataset.shieldBlocks=String(run.shieldBlocks);shell.dataset.repairs=String(run.repairs);shell.dataset.rapidTime=String(run.rapidTime);shell.dataset.laserTime=String(run.laserTime);shell.dataset.splitTime=String(run.splitTime);shell.dataset.laserActive=String(run.laserActive);
 damage.draw(run);el('score').textContent=String(run.score).padStart(6,'0');el('wave').textContent=String(run.wave).padStart(2,'0');drawInvadersLives(el('lives'),run,{lives:c.lives,protectedLife:powerCopy.protectedLife});el('enemies').textContent=String(run.aliens.length);const chief=run.aliens.find(a=>a.commander);const encounter=specialWave(run.wave);shell.dataset.specialWave=encounter;shell.dataset.commandHp=String(chief?.hp??0);el('status').textContent=run.phase==='wave-clear'?c.next:chief?`${specialCopy.command} · ${specialCopy.core}: ${chief.hp}`:encounter==='pincer'?specialCopy.pincer:run.aliens.length<=4?c.last:c.mode;el('status').dataset.danger=String(run.aliens.length<=4||run.aliens.some(a=>a.z>7));el('wave-banner').hidden=run.phase!=='wave-clear'||!running||!!countdownUntil;el('wave-bonus').textContent='+'+run.wave*100;
 const recap=run.waveSummary;if(recap&&recap!==shownSummary){shownSummary=recap;el('recap-wave').textContent=String(recap.wave);el('wave-points').textContent=String(recap.points);el('wave-accuracy').textContent=recap.accuracy+' %';el('wave-intercepted').textContent=String(recap.intercepted);el('next-wave').textContent=String(recap.wave+1);}
 for(const [key,value] of Object.entries({time:run.time,x:run.x,wave:run.wave,lives:run.lives,shots:run.shots,kills:run.kills,beat:run.beat,enemies:run.aliens.length,interval:formationInterval(run)}))shell.dataset[key]=String(value);
}
function fatal(){failed=true;pause();shell.dataset.state='error';menu();el<HTMLButtonElement>('start').disabled=true;overlay.hidden=false;}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fatal();});
try{
 scene=createClassicScene(canvas,stage);scene.draw(run);hud();shell.dataset.state='ready';el<HTMLButtonElement>('start').disabled=false;
 scene.renderer.setAnimationLoop((now:number)=>{
  if(!running||failed){previous=0;return;}
  if(countdownUntil){if(countdownUntil<0)countdownUntil=now+3000;const left=Math.max(0,Math.ceil((countdownUntil-now)/1000));if(left!==countdownNumber){countdownNumber=left;el('count').textContent=String(left);tone(left?340:760,left?.09:.18);}if(!left){hideCountdown();clear();shell.dataset.state=run.phase;syncMusic();if(run.phase==='playing')announceWave();}previous=now;accumulator=0;return;}
  const dt=previous?Math.min(.1,(now-previous)/1000):0;previous=now;accumulator+=dt;
  const touch=pad.read(),left=keys.has('ArrowLeft')||keys.has('KeyA'),right=keys.has('ArrowRight')||keys.has('KeyD'),input:ClassicInput={move:left||right?Number(right)-Number(left):touch?.steer??0,fire:keys.has('Space')||heldFire||checked('auto')};
  const before={power:run.powerCollected,blocks:run.shieldBlocks,beat:run.beat,shots:run.shots,hits:run.hits,kills:run.kills,shields:run.shieldHits,ufo:run.ufoKills,phase:run.phase,wave:run.wave,intercepted:run.waveStats.intercepted};
  while(accumulator>=1/60){stepClassic(run,input,1/60);accumulator-=1/60;if(run.phase==='gameover'){beginEnding();break;}}
  if(running){if(run.wave!==before.wave)announceWave();if(run.powerCollected>before.power){tone(660,.1,'sine',0,.055);tone(880,.13,'sine',.09,.055);tone(1100,.18,'sine',.18,.045);}if(run.waveStats.intercepted>before.intercepted){tone(950,.07,'sine',0,.025);tone(480,.12,'sine',.025,.02);}if(run.shieldBlocks>before.blocks){tone(360,.2,'sine',0,.06);tone(180,.2,'triangle',.04,.04);}if(run.beat>before.beat)tone([110,98,87,98][run.beat%4],.075,'triangle',0,.035);if(run.shots>before.shots&&checked('sound')){if(run.laserActive)tone(165,.14,'sine',0,.025);else laser?.fire();}if(run.kills>before.kills)tone(230,.11);if(run.hits>before.hits)tone(72,.3,'sawtooth');if(run.shieldHits>before.shields)tone(140,.04,'triangle',0,.02);if(run.ufoKills>before.ufo||run.phase==='wave-clear'&&before.phase!=='wave-clear'){tone(523,.15);tone(659,.15,'triangle',.1);tone(784,.22,'triangle',.2);}shell.dataset.state=run.phase;}
  music?.setTension(invadersTension(run.wave,run.lives,run.aliens.length,Math.max(-18,...run.aliens.map(a=>a.z))),run.phase==='wave-clear');scene!.draw(run);hud();
 });
}catch(error){console.error('JackInvaders Classic renderer:',error);fatal();}
confirmations.request(()=>el('start').focus({preventScroll:true}));window.addEventListener('pagehide',()=>{running=false;ending=false;clearTimeout(endingTimer);hideCountdown();clear();damage.dispose();pad.dispose();leaderboard.dispose();scene?.dispose();silence();music?.dispose();laser?.dispose();void audio?.close().catch(()=>{});},{once:true});window.addEventListener('pageshow',e=>{if(e.persisted)window.location.reload();});
