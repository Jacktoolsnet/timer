import {newInvaders,stepInvaders,beginWave,stationHealth,basis,dot,mul,ACK_KEY,ORBIT_RADIUS,STATION_RADIUS} from '../lib/invaders-engine';
import {createInvadersScene} from '../lib/invaders-scene';
import {createRaceTouchpad} from '../lib/race-touchpad';
import {invadersCopy} from '../lib/invaders-copy';
import type {Language} from '../lib/i18n';
const t=invadersCopy[document.documentElement.lang as Language]??invadersCopy.en;
const el=<E extends HTMLElement=HTMLElement>(id:string)=>document.querySelector<E>('#invaders-'+id)!;
const shell=el('shell'),stage=el('stage'),canvas=el<HTMLCanvasElement>('canvas'),overlay=el('overlay'),entry=el<HTMLDialogElement>('entry'),form=el<HTMLFormElement>('entry-form');
let run=newInvaders(),running=false,failed=false,previous=0,accumulator=0,accepted=false,firePointer:number|null=null,heldFire=false,source='screen',countdownUntil=0,countdownNumber=-1;
const keys=new Set<string>(),checks=[...form.querySelectorAll<HTMLInputElement>('input[type=checkbox]')],confirm=el<HTMLButtonElement>('confirm');
const checked=(id:string)=>el<HTMLInputElement>(id).checked;
let scene:ReturnType<typeof createInvadersScene>|undefined;
const pad=createRaceTouchpad(el('pad'),()=>running&&!countdownUntil&&run.phase==='combat'&&source==='screen'&&!entry.open,()=>stage.focus({preventScroll:true}));
function clear(){keys.clear();pad.reset();heldFire=false;const id=firePointer;firePointer=null;if(id!==null&&el('fire').hasPointerCapture(id))el('fire').releasePointerCapture(id);el('fire').dataset.held='false';}
function changeSource(next:string){if(source!==next)clear();source=next;shell.dataset.controls=next;}
let audio:AudioContext|undefined;
function unlock(){if(!checked('sound'))return;try{audio??=new AudioContext();void audio.resume().catch(()=>{});}catch{/* Silent play remains available. */}}
function tone(freq:number,duration:number,type:OscillatorType='triangle',delay=0){if(!audio||audio.state!=='running'||!checked('sound'))return;const o=audio.createOscillator(),g=audio.createGain(),at=audio.currentTime+delay;o.type=type;o.frequency.setValueAtTime(freq,at);o.frequency.exponentialRampToValueAtTime(Math.max(45,freq*.35),at+duration);g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(.07,at+.005);g.gain.exponentialRampToValueAtTime(.0001,at+duration);o.connect(g).connect(audio.destination);o.start(at);o.stop(at+duration+.01);o.onended=()=>{o.disconnect();g.disconnect();};}
function menu(){el('title').textContent=failed?'WebGL':run.phase==='gameover'?t.finished:run.phase==='ready'?t.ready:t.paused;el('body').textContent=failed?t.error:run.phase==='gameover'?(run.reason==='station'?t.stationLost:t.turretLost):t.intro;el('start').textContent=(run.phase==='gameover'?t.restart:run.phase==='ready'?t.start:t.resume)+' →';el('restart').hidden=run.phase==='ready'||run.phase==='gameover';el('result').hidden=run.phase!=='gameover';el('result').textContent=`${t.wave} ${run.wave} · ${t.kills}: ${run.kills} · ${t.score}: ${run.score}`;overlay.hidden=false;}
function hideCountdown(){countdownUntil=0;countdownNumber=-1;el('countdown').hidden=true;}
function pause(){hideCountdown();if(!running){clear();return;}running=false;clear();previous=0;accumulator=0;shell.dataset.state=run.phase==='gameover'?'gameover':'paused';void audio?.suspend().catch(()=>{});menu();el('start').focus({preventScroll:true});}
function start(){if(failed||running)return;if(!accepted){entry.showModal();return;}if(run.phase==='gameover')run=newInvaders();if(run.phase==='ready')beginWave(run);running=true;clear();previous=0;accumulator=0;overlay.hidden=true;shell.dataset.state='countdown';countdownUntil=performance.now()+3000;countdownNumber=-1;el('phase').textContent=t.getReady;el('countdown-number').textContent='3';el('countdown').hidden=false;stage.focus({preventScroll:true});unlock();}
function forget(){accepted=false;try{localStorage.removeItem(ACK_KEY);}catch{}checks.forEach(c=>c.checked=false);confirm.disabled=true;el('revoke').hidden=true;pause();if(!entry.open)entry.showModal();}
try{accepted=localStorage.getItem(ACK_KEY)==='accepted-v1';}catch{}
checks.forEach(c=>c.checked=accepted);confirm.disabled=!accepted;
form.addEventListener('change',()=>{confirm.disabled=!checks.every(c=>c.checked);if(accepted&&!checks.every(c=>c.checked)){const selection=checks.map(c=>c.checked);forget();checks.forEach((c,i)=>c.checked=selection[i]);}});
form.addEventListener('submit',e=>{e.preventDefault();if(!checks.every(c=>c.checked))return;accepted=true;try{localStorage.setItem(ACK_KEY,'accepted-v1');}catch{}entry.close();el('start').focus({preventScroll:true});});
entry.addEventListener('cancel',e=>e.preventDefault());entry.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();}},true);
el('revoke').addEventListener('click',forget);el('review').addEventListener('click',()=>{pause();el('revoke').hidden=!accepted;entry.showModal();});
document.addEventListener('entry-confirmation-cleared',forget);window.addEventListener('storage',e=>{if((e.key===ACK_KEY||e.key===null)&&accepted){try{if(localStorage.getItem(ACK_KEY)!=='accepted-v1')forget();}catch{forget();}}});
el('start').addEventListener('click',start);el('restart').addEventListener('click',()=>{pause();run=newInvaders();start();});el('pause').addEventListener('click',pause);
el('fullscreen').addEventListener('click',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await shell.requestFullscreen();}catch{/* Fullscreen is optional. */}});
document.addEventListener('fullscreenchange',()=>el('fullscreen').setAttribute('aria-pressed',String(document.fullscreenElement===shell)));
el('sound').addEventListener('change',()=>{if(!checked('sound'))void audio?.suspend().catch(()=>{});});
document.addEventListener('keydown',e=>{
 if(entry.open||!shell.contains(document.activeElement)||e.isComposing||e.altKey||e.ctrlKey||e.metaKey)return;
 if((e.target as HTMLElement).closest('input,textarea,select'))return;
 if(e.code==='KeyP'){e.preventDefault();if(!e.repeat){if(running)pause();else start();}return;}
 if((e.target as HTMLElement).closest('a,button'))return;
 if(running&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space'].includes(e.code)){e.preventDefault();if(countdownUntil)return;changeSource('keyboard');keys.add(e.code);}
});
document.addEventListener('keyup',e=>keys.delete(e.code));
stage.addEventListener('pointerdown',e=>{if((e.pointerType==='touch'||e.pointerType==='pen')&&running)changeSource('screen');},true);
el('fire').addEventListener('pointerdown',e=>{if(!running||countdownUntil||run.phase!=='combat'||firePointer!==null||e.pointerType==='mouse'&&e.button!==0)return;e.preventDefault();firePointer=e.pointerId;el('fire').setPointerCapture(e.pointerId);heldFire=true;el('fire').dataset.held='true';stage.focus({preventScroll:true});unlock();});
for(const event of ['pointerup','pointercancel','lostpointercapture'])el('fire').addEventListener(event,e=>{if((e as PointerEvent).pointerId===firePointer){const id=firePointer;firePointer=null;heldFire=false;el('fire').dataset.held='false';if(id!==null&&el('fire').hasPointerCapture(id))el('fire').releasePointerCapture(id);}});
el('fire').addEventListener('contextmenu',e=>e.preventDefault());window.addEventListener('blur',pause);window.addEventListener('resize',()=>{clear();});document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});shell.addEventListener('focusout',e=>{if(running&&e.relatedTarget instanceof Node&&!shell.contains(e.relatedTarget))pause();});
const radar=el<HTMLCanvasElement>('radar').getContext('2d')!,map=el<HTMLCanvasElement>('map').getContext('2d')!;
function maps(){
 radar.clearRect(0,0,400,350);const x=200,y=170,r=144;radar.strokeStyle='#4ccada66';radar.lineWidth=2;
 radar.beginPath();radar.arc(x,y,r,0,Math.PI*2);radar.stroke();for(const q of [.32,.66]){radar.beginPath();radar.ellipse(x,y,r*q,r,0,0,Math.PI*2);radar.stroke();radar.beginPath();radar.ellipse(x,y,r,r*q,0,0,Math.PI*2);radar.stroke();}
 const range=ORBIT_RADIUS+110,b=basis(run.n),project=(p:{x:number;y:number;z:number})=>({x:x+(dot(p,b.right)*.9+dot(p,run.n)*.25)*r/range,y:y+(-dot(p,b.up)*.9+dot(p,run.n)*.22)*r/range});
 radar.fillStyle='#74879b';for(const rock of run.rocks)if(rock.hp>0){const p=project(rock.p);radar.fillRect(p.x-1,p.y-1,2,2);}
 radar.fillStyle='#21677e99';radar.beginPath();radar.arc(x,y,r*STATION_RADIUS/range,0,Math.PI*2);radar.fill();radar.strokeStyle='#60e3f2';radar.beginPath();radar.ellipse(x,y,32,14,0,0,Math.PI*2);radar.stroke();
 for(const enemy of run.enemies){const p=project(enemy.p);radar.fillStyle=enemy.heavy?'#ffc271':'#ff699f';radar.beginPath();radar.moveTo(p.x,p.y-6);radar.lineTo(p.x+5,p.y+5);radar.lineTo(p.x-5,p.y+5);radar.closePath();radar.fill();}
 for(const turret of run.turrets){const p=project(turret.p);radar.fillStyle=turret.target!==null?'#acffbd':'#4b8c81';radar.fillRect(p.x-2,p.y-2,4,4);}
 const pilot=project(mul(run.n,ORBIT_RADIUS));radar.fillStyle='#e3ffff';radar.beginPath();radar.arc(pilot.x,pilot.y,5,0,Math.PI*2);radar.fill();
 map.clearRect(0,0,400,280);const cx=200,cy=137,radius=105;
 for(let i=0;i<6;i++){map.beginPath();map.moveTo(cx,cy);map.arc(cx,cy,radius,i*Math.PI/3-.5,(i+1)*Math.PI/3-.5);map.closePath();map.fillStyle=run.station[i]>65?'#216375':run.station[i]>30?'#b57c32':'#a32a4e';map.fill();map.strokeStyle='#7edce1';map.lineWidth=2;map.stroke();}
 map.strokeStyle='#5de8fb';map.lineWidth=3;map.beginPath();map.ellipse(cx,cy,34,radius,0,0,Math.PI*2);map.stroke();map.beginPath();map.ellipse(cx,cy,radius,34,0,0,Math.PI*2);map.stroke();map.fillStyle='#a5faff';map.beginPath();map.arc(cx,cy,10,0,Math.PI*2);map.fill();
}
function hud(){const health=stationHealth(run);el('wave').textContent=String(Math.max(1,run.wave)).padStart(2,'0');el('score').textContent=String(run.score);el('turret-map').style.setProperty('--ship-color',run.hull<35?'#ff739e':run.hull<65?'#ffc078':'#7ef3ff');el('shield-aura').style.opacity=String(.15+run.shield/50*.75);el('station').textContent=Math.ceil(health)+'%';el('hull').textContent=Math.ceil(run.hull)+'%';el('shield').textContent=Math.ceil(run.shield*2)+'%';for(const [id,value] of [['station',health],['hull',run.hull],['shield',run.shield*2]] as const){el<HTMLMeterElement>(id+'-meter').value=value;el(id+'-meter').style.setProperty('--bar',value<30?'#ff7b99':value<60?'#ffbd68':'#69e8ef');}el('phase').textContent=run.phase==='transit'?t.transit:run.phase==='combat'?t.combat:t.prototype;el('radar').setAttribute('aria-label',`${t.radar}: ${run.enemies.length}`);shell.dataset.wave=String(run.wave);shell.dataset.shots=String(run.shotCount);shell.dataset.kills=String(run.kills);shell.dataset.yaw=String(run.yaw);shell.dataset.pitch=String(run.pitch);maps();}
function fatal(){failed=true;pause();shell.dataset.state='error';menu();el<HTMLButtonElement>('start').disabled=true;overlay.hidden=false;}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fatal();});
try{
 scene=createInvadersScene(canvas,stage);el<HTMLButtonElement>('start').disabled=false;shell.dataset.state='ready';hud();scene.draw(run);
 scene.renderer.setAnimationLoop((now:number)=>{
  if(!running||failed){previous=0;return;}
  if(countdownUntil){
   const remaining=Math.max(0,Math.ceil((countdownUntil-now)/1000));
   if(remaining!==countdownNumber){countdownNumber=remaining;el('countdown-number').textContent=String(remaining);el('countdown').dataset.step=String(remaining);tone(remaining?360:820,remaining?.09:.18);}
   if(!remaining){hideCountdown();clear();shell.dataset.state=run.phase;}previous=now;accumulator=0;scene!.draw(run);return;
  }
  const dt=previous?Math.min(.1,(now-previous)/1000):0;previous=now;accumulator+=dt;
  const touch=pad.read(),input={x:keys.has('ArrowLeft')||keys.has('ArrowRight')?Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft')):touch?.steer??0,y:keys.has('ArrowUp')||keys.has('ArrowDown')?Number(keys.has('ArrowUp'))-Number(keys.has('ArrowDown')):(touch?.throttle??0)-(touch?.braking??0),fire:keys.has('Space')||heldFire||checked('auto'),assist:checked('assist')};
  const shots=run.shotCount,hits=run.hitCount,kills=run.kills,support=run.supportShots,wavePhase=run.phase;
  while(accumulator>=1/60){stepInvaders(run,input,1/60);accumulator-=1/60;if(run.phase==='gameover'){pause();break;}}
  if(run.supportShots>support)tone(170,.08);if(run.shotCount>shots)tone(650,.1);if(run.hitCount>hits)tone(90,.22,'sawtooth');if(run.kills>kills)tone(280,.18);if(wavePhase==='transit'&&run.phase==='combat'){tone(523,.16);tone(659,.16,'triangle',.1);tone(784,.22,'triangle',.2);}
  if(running)shell.dataset.state=run.phase;scene!.draw(run);hud();
 });
}catch(error){console.error('JackInvaders renderer:',error);fatal();}
if(!accepted)entry.showModal();
window.addEventListener('pagehide',()=>{running=false;hideCountdown();clear();pad.dispose();scene?.dispose();void audio?.close().catch(()=>{});},{once:true});window.addEventListener('pageshow',e=>{if(e.persisted)window.location.reload();});
