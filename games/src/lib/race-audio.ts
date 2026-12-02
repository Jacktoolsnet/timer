import {biomeAt,biomeBlend} from './race-course.ts';
import {insideTunnel} from './biome-scenery.ts';
import {MAX_SPEED,type Race,type Controls} from './race-engine.ts';
import {ArcadeMusic} from './arcade-music.ts';

/** Warm synthetic propulsion, not a simulation of an audible electric motor. */
export const MOTOR_PARTIALS=[{type:'triangle',ratio:1,level:.65},{type:'sine',ratio:1.5,level:.25},{type:'sine',ratio:2,level:.12}] as const;
export function electricMotor(speed:number,gas:boolean,brake:boolean){
 const pace=Math.max(0,Math.min(1,speed/MAX_SPEED));
 return {pitch:85+pace*95,cutoff:360+pace*220,
  volume:pace<.003?0:(.065+pace*.025)*(gas?1:brake?.12:.22),
  regen:brake&&pace>.05?pace*.012:0};
}
/** Soft counter-thrust air and low synthetic body; never tyre squeal. */
export function reverseThrust(speed:number,pressure:number){
 const finite=(n:number)=>Number.isFinite(n)?n:0;
 const pace=Math.max(0,Math.min(1.3,finite(speed)/MAX_SPEED));
 const level=Math.max(0,Math.min(1,finite(pressure)))*Math.max(0,Math.min(1,(finite(speed)-.25)/4));
 return {air:level*(.09+pace*.21),body:level*(.025+pace*.045),pitch:48+pace*72,cutoff:280+pace*760};
}
/** C-major reward flourish, compatible with the A-minor synthwave soundtrack. */
export const CHECKPOINT_CHIME=[
 {midi:72,at:0,duration:.28,level:.24},
 {midi:76,at:.1,duration:.3,level:.24},
 {midi:79,at:.2,duration:.32,level:.24},
 {midi:84,at:.32,duration:.7,level:.24},
 {midi:60,at:.32,duration:.78,level:.12},
 {midi:67,at:.32,duration:.72,level:.08},
 {midi:76,at:.32,duration:.68,level:.08},
] as const;
export const BOOST_WHOOSH={duration:.85,attack:.045,peak:.48,low:220,high:2200} as const;
/** Small synthesiser, created only after an audio channel is explicitly enabled. No downloads. */
export class RaceAudio{
 private ctx:AudioContext|null=null;
 private master:GainNode|null=null;
 private effects:GainNode|null=null;
 private engine:OscillatorNode[]=[];
 private engineGain:GainNode|null=null;
 private wind:GainNode|null=null;
 private regen:GainNode|null=null;
 private regenTone:OscillatorNode|null=null;
 private brakeAir:GainNode|null=null;
 private brakeFilter:BiquadFilterNode|null=null;
 private brakeBand:BiquadFilterNode|null=null;
 private engineFilter:BiquadFilterNode|null=null;
 private music:ArcadeMusic|null=null;
 private musicEnabled=false;
 private skid:GainNode|null=null;
 private sources:AudioScheduledSourceNode[]=[];
 private enabled=false;
 private playing=false;
 private disposed=false;
 private noise:AudioBuffer|null=null;
 private lastBoost=0;
 private lastTimePad=0;
 private lastRepairPad=0;
 private lastDraft=0;
 private sea:GainNode|null=null;
 private tunnelWet:GainNode|null=null;
 private lastImpact=0;
 private lastHit=-1;
 private warningSecond:number|null=null;
 private warningVoice:{osc:OscillatorNode;gain:GainNode}|null=null;
 onUnavailable:(()=>void)|null=null;
 constructor(defaults:{sound?:boolean;music?:boolean}={}){
  this.enabled=defaults.sound??false;this.musicEnabled=defaults.music??false;
 }
 get channels(){return {sound:this.enabled,music:this.musicEnabled};}
 async setEnabled(enabled:boolean):Promise<boolean>{await this.configure('sound',enabled);return this.enabled;}
 async setMusicEnabled(enabled:boolean):Promise<boolean>{await this.configure('music',enabled);return this.musicEnabled;}
 private async configure(channel:'sound'|'music',enabled:boolean){
  if(this.disposed)return;
  if(channel==='sound'){this.enabled=enabled;if(!enabled)this.stopWarning();}else this.musicEnabled=enabled;
  try{if(this.enabled||this.musicEnabled)this.init();await this.sync();}catch{this.disable();}
 }
 private disable(){this.enabled=false;this.musicEnabled=false;this.music?.setEnabled(false);if(this.effects&&this.ctx)this.effects.gain.setValueAtTime(0,this.ctx.currentTime);this.silence();this.onUnavailable?.();}
 setPlaying(playing:boolean){
  this.playing=playing;
  if(!playing){this.silence();return;}
  if(this.enabled||this.musicEnabled){
   // The first explicit Start/Resume gesture creates and resumes the context.
   try{this.init();void this.sync().catch(()=>this.disable());}catch{this.disable();}
  }
 }
 private async sync(){
  if(!this.enabled)this.clearBrake();
  if(this.ctx&&this.effects){this.effects.gain.cancelScheduledValues(this.ctx.currentTime);this.effects.gain.setValueAtTime(this.enabled?1:0,this.ctx.currentTime);}
  if(this.ctx&&this.tunnelWet&&!this.enabled){this.tunnelWet.gain.cancelScheduledValues(this.ctx.currentTime);this.tunnelWet.gain.setValueAtTime(0,this.ctx.currentTime);}
  this.music?.setEnabled(this.musicEnabled);
  if(!this.ctx||!(this.enabled||this.musicEnabled)||!this.playing||this.disposed){this.silence();return;}
  await this.ctx.resume();
  if(!(this.enabled||this.musicEnabled)||!this.playing||this.disposed){this.silence();return;}
  this.master!.gain.setTargetAtTime(.22,this.ctx.currentTime,.04);
  this.music?.setPlaying(true);
 }
 private silence(){
  this.stopWarning();
  this.clearBrake();
  this.music?.setPlaying(false);
  if(!this.ctx||!this.master)return;
  this.master.gain.cancelScheduledValues(this.ctx.currentTime);this.master.gain.setValueAtTime(0,this.ctx.currentTime);
  if(this.ctx.state==='running')void this.ctx.suspend().catch(()=>{});
 }
 private clearBrake(){
  if(!this.ctx)return;
  for(const gain of [this.regen,this.brakeAir])if(gain){gain.gain.cancelScheduledValues(this.ctx.currentTime);gain.gain.setValueAtTime(0,this.ctx.currentTime);}
 }
 private init(){
  if(this.ctx||this.disposed)return;
  const ctx=this.ctx=new AudioContext();const master=this.master=ctx.createGain();master.gain.value=0;
  const limiter=ctx.createDynamicsCompressor();limiter.threshold.value=-18;limiter.ratio.value=6;master.connect(limiter);limiter.connect(ctx.destination);
  this.effects=ctx.createGain();this.effects.gain.value=this.enabled?1:0;this.effects.connect(master);
  const echo=ctx.createDelay(.5),damp=ctx.createBiquadFilter(),feedback=ctx.createGain();echo.delayTime.value=.13;damp.type='lowpass';damp.frequency.value=1400;feedback.gain.value=.2;this.tunnelWet=ctx.createGain();this.tunnelWet.gain.value=0;this.effects.connect(echo);echo.connect(damp);damp.connect(this.tunnelWet);this.tunnelWet.connect(master);damp.connect(feedback);feedback.connect(echo);
  this.engineFilter=ctx.createBiquadFilter();this.engineFilter.type='lowpass';this.engineFilter.frequency.value=360;this.engineFilter.Q.value=.5;this.engineFilter.connect(this.effects);
  this.engineGain=ctx.createGain();this.engineGain.gain.value=0;this.engineGain.connect(this.engineFilter);
  for(const {type,ratio,level} of MOTOR_PARTIALS){
   const oscillator=ctx.createOscillator(),partial=ctx.createGain();oscillator.type=type;oscillator.frequency.value=85*ratio;
   partial.gain.value=level;oscillator.connect(partial);partial.connect(this.engineGain);oscillator.start();this.engine.push(oscillator);this.sources.push(oscillator);
  }
  const buffer=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate),data=buffer.getChannelData(0);let seed=42;
  for(let i=0;i<data.length;i++){seed=(Math.imul(seed,1664525)+1013904223)|0;data[i]=seed/2147483648;}
  this.noise=buffer;
  const ocean=ctx.createBufferSource(),oceanFilter=ctx.createBiquadFilter();ocean.buffer=buffer;ocean.loop=true;oceanFilter.type='lowpass';oceanFilter.frequency.value=300;this.sea=ctx.createGain();this.sea.gain.value=0;ocean.connect(oceanFilter);oceanFilter.connect(this.sea);this.sea.connect(this.effects);ocean.start();this.sources.push(ocean);
  this.music=new ArcadeMusic(ctx,master,buffer);this.music.setEnabled(this.musicEnabled);
  this.regen=ctx.createGain();this.regen.gain.value=0;this.regen.connect(this.effects);
  const regenOsc=this.regenTone=ctx.createOscillator();regenOsc.type='sine';regenOsc.frequency.value=80;regenOsc.connect(this.regen);regenOsc.start();this.sources.push(regenOsc);
  // One reusable filtered-noise bed. Continuous braking never creates repeated
  // whoosh voices; speed/pedal changes smoothly lower its pitch and intensity.
  const brakeNoise=ctx.createBufferSource();brakeNoise.buffer=buffer;brakeNoise.loop=true;
  this.brakeBand=ctx.createBiquadFilter();this.brakeBand.type='bandpass';this.brakeBand.Q.value=.45;this.brakeBand.frequency.value=300;
  this.brakeFilter=ctx.createBiquadFilter();this.brakeFilter.type='lowpass';this.brakeFilter.frequency.value=500;this.brakeFilter.Q.value=.35;
  this.brakeAir=ctx.createGain();this.brakeAir.gain.value=0;
  brakeNoise.connect(this.brakeBand);this.brakeBand.connect(this.brakeFilter);this.brakeFilter.connect(this.brakeAir);this.brakeAir.connect(this.effects);
  brakeNoise.start();this.sources.push(brakeNoise);
  for(const kind of ['wind','skid'] as const){
   const source=ctx.createBufferSource();source.buffer=buffer;source.loop=true;
   const filter=ctx.createBiquadFilter();filter.type=kind==='wind'?'lowpass':'bandpass';filter.frequency.value=kind==='wind'?650:1700;filter.Q.value=kind==='wind'?.7:2;
   const gain=ctx.createGain();gain.gain.value=0;source.connect(filter);filter.connect(gain);gain.connect(this.effects);source.start();this.sources.push(source);this[kind]=gain;
  }
 }
 update(race:Race,input:Controls,musicLandscape?:string){
  // Consume the event even while muted: enabling effects later must not replay it.
  const timePad=race.timePadCount>this.lastTimePad,repairPad=race.repairPadCount>this.lastRepairPad;this.lastTimePad=race.timePadCount;this.lastRepairPad=race.repairPadCount;
  const boosted=race.boostCount>this.lastBoost;this.lastBoost=race.boostCount;
  const draft=race.draft.count>this.lastDraft;this.lastDraft=race.draft.count;
  this.music?.setLandscape(musicLandscape??biomeAt(race.distance,race.courseSeed));
  const ctx=this.ctx;if(!ctx||!this.enabled||!this.playing||ctx.state!=='running'){this.lastImpact=race.impact;return;}
  if(timePad)this.padReward('time');if(repairPad)this.padReward('repair');
  if(boosted)this.boostWhoosh();else if(draft)this.boostWhoosh(.45);
  const coast=biomeBlend(race.distance,race.courseSeed).reduce((sum,p)=>sum+(p.biome==='coast'?p.weight:0),0);
  this.sea?.gain.setTargetAtTime(coast*.035*(.75+.25*Math.sin(race.elapsed*.65)),ctx.currentTime,.7);
  this.tunnelWet?.gain.setTargetAtTime(insideTunnel(race.distance,race.courseSeed)?.17:0,ctx.currentTime,.3);
  const requestedBrake=race.reversing?(input.throttle??Number(input.gas)):(input.braking??Number(input.brake));
  const pressure=Number.isFinite(requestedBrake)?Math.max(0,Math.min(1,requestedBrake)):0;
  const now=ctx.currentTime,motor=electricMotor(race.speed,(race.reversing?input.brake:input.gas)&&pressure===0,pressure>0),brake=reverseThrust(race.speed,pressure);
  this.engine.forEach((osc,i)=>osc.frequency.setTargetAtTime(motor.pitch*MOTOR_PARTIALS[i].ratio,now,.25));
  this.engineGain!.gain.setTargetAtTime(motor.volume,now,.18);
  this.engineFilter!.frequency.setTargetAtTime(motor.cutoff,now,.25);
  this.regenTone!.frequency.setTargetAtTime(brake.pitch,now,.08);
  this.regen!.gain.setTargetAtTime(brake.body,now,.06);
  this.brakeBand!.frequency.setTargetAtTime(brake.cutoff*.55,now,.06);
  this.brakeFilter!.frequency.setTargetAtTime(brake.cutoff,now,.06);
  this.brakeAir!.gain.setTargetAtTime(brake.air,now,pressure>0?.045:.09);
  this.wind!.gain.setTargetAtTime((race.speed/MAX_SPEED)**2*.2,now,.12);
  this.skid!.gain.setTargetAtTime(race.rail?Math.min(1,race.speed/12)*.22:pressure>0?0:Math.abs(race.steering)*Math.min(1,Math.max(0,race.speed-35)/(MAX_SPEED-35))*.08,now,.04);
  if(race.impact>this.lastImpact+.12&&now-this.lastHit>.2){this.lastHit=now;this.hit(race.impact);}
  this.lastImpact=race.impact;
 }
 /** One short beep per remaining second, never a queued timer or catch-up burst. */
 timeWarning(timeLeft:number,active:boolean){
  if(!active||!Number.isFinite(timeLeft)||timeLeft<=0||timeLeft>10){this.warningSecond=null;this.stopWarning();return;}
  const second=Math.ceil(timeLeft);
  if(second!==this.warningSecond){this.warningSecond=second;this.cue('warning');}
 }
 private stopWarning(){
  const voice=this.warningVoice;this.warningVoice=null;if(!voice||!this.ctx)return;
  voice.gain.gain.cancelScheduledValues(this.ctx.currentTime);voice.gain.gain.setValueAtTime(0,this.ctx.currentTime);
  try{voice.osc.stop();}catch{}voice.osc.disconnect();voice.gain.disconnect();
 }
 /** Short non-flashing gameplay cues, only on the effects channel. */
 cue(kind:'countdown'|'go'|'checkpoint'|'warning'){
  const ctx=this.ctx;if(!ctx||!this.enabled||!this.playing||ctx.state!=='running')return;
  if(kind==='checkpoint'){this.checkpointReward();return;}
  if(kind==='warning')this.stopWarning();
  const now=ctx.currentTime,duration=kind==='countdown'?.1:kind==='warning'?.12:.3;
  const osc=ctx.createOscillator(),gain=ctx.createGain();osc.type='sine';
  osc.frequency.setValueAtTime(kind==='countdown'?440:kind==='go'?880:660,now);
  gain.gain.setValueAtTime(0,now);gain.gain.linearRampToValueAtTime(kind==='warning'?.14:.22,now+.01);gain.gain.exponentialRampToValueAtTime(.0001,now+duration);
  osc.connect(gain);gain.connect(this.effects!);osc.start();osc.stop(now+duration+.02);this.sources.push(osc);
  if(kind==='warning')this.warningVoice={osc,gain};
  osc.onended=()=>{if(this.warningVoice?.osc===osc)this.warningVoice=null;osc.disconnect();gain.disconnect();this.sources=this.sources.filter(source=>source!==osc);};
 }
 /** Distinct gentle rewards: a rising clock bell and a lower resolving repair chord. */
 private padReward(kind:'time'|'repair'){
  const ctx=this.ctx!,now=ctx.currentTime;
  const notes=kind==='time'?[76,81,84]:[57,64,69];
  notes.forEach((midi,i)=>{
   const at=now+i*(kind==='time'?.09:.055),osc=ctx.createOscillator(),gain=ctx.createGain();
   osc.type=kind==='time'?'sine':'triangle';osc.frequency.value=440*2**((midi-69)/12);
   gain.gain.setValueAtTime(0,at);gain.gain.linearRampToValueAtTime(.14,at+.018);gain.gain.exponentialRampToValueAtTime(.0001,at+.5);
   osc.connect(gain);gain.connect(this.effects!);osc.start(at);osc.stop(at+.54);this.sources.push(osc);
   osc.onended=()=>{osc.disconnect();gain.disconnect();this.sources=this.sources.filter(source=>source!==osc);};
  });
 }
 /** Soft, ascending layered bells with a warm resolving chord, not a sharp beep. */
 private checkpointReward(){
  const ctx=this.ctx!,now=ctx.currentTime;
  for(const note of CHECKPOINT_CHIME){
   const at=now+note.at,osc=ctx.createOscillator(),gain=ctx.createGain(),filter=ctx.createBiquadFilter();
   osc.type=note.midi>=72?'triangle':'sine';osc.frequency.value=440*2**((note.midi-69)/12);
   filter.type='lowpass';filter.frequency.value=2200;filter.Q.value=.35;
   gain.gain.setValueAtTime(0,at);gain.gain.linearRampToValueAtTime(note.level,at+.018);
   gain.gain.exponentialRampToValueAtTime(.0001,at+note.duration);
   osc.connect(filter);filter.connect(gain);gain.connect(this.effects!);
   osc.start(at);osc.stop(at+note.duration+.03);this.sources.push(osc);
   osc.onended=()=>{osc.disconnect();filter.disconnect();gain.disconnect();this.sources=this.sources.filter(source=>source!==osc);};
  }
 }
 /** Filtered air sweep plus a low synthetic lift, never a high-pitched whistle. */
 private boostWhoosh(level=1){
  const ctx=this.ctx!,now=ctx.currentTime,{duration,attack,peak,low,high}=BOOST_WHOOSH;
  const air=ctx.createBufferSource(),band=ctx.createBiquadFilter(),soften=ctx.createBiquadFilter(),gain=ctx.createGain();
  air.buffer=this.noise;
  band.type='bandpass';band.Q.value=.65;
  band.frequency.setValueAtTime(low,now);band.frequency.exponentialRampToValueAtTime(high,now+.3);
  band.frequency.exponentialRampToValueAtTime(700,now+duration);
  soften.type='lowpass';soften.frequency.value=2800;soften.Q.value=.4;
  gain.gain.setValueAtTime(0,now);gain.gain.linearRampToValueAtTime(peak*level,now+attack);
  gain.gain.linearRampToValueAtTime(peak*.8*level,now+.24);gain.gain.exponentialRampToValueAtTime(.0001,now+duration);
  air.connect(band);band.connect(soften);soften.connect(gain);gain.connect(this.effects!);
  air.start(now);air.stop(now+duration+.03);this.sources.push(air);
  air.onended=()=>{air.disconnect();band.disconnect();soften.disconnect();gain.disconnect();this.sources=this.sources.filter(source=>source!==air);};
  const lift=ctx.createOscillator(),body=ctx.createGain();lift.type='sine';
  lift.frequency.setValueAtTime(90,now);lift.frequency.exponentialRampToValueAtTime(210,now+.32);lift.frequency.exponentialRampToValueAtTime(125,now+duration);
  body.gain.setValueAtTime(0,now);body.gain.linearRampToValueAtTime(.14*level,now+.07);body.gain.exponentialRampToValueAtTime(.0001,now+duration);
  lift.connect(body);body.connect(this.effects!);lift.start(now);lift.stop(now+duration+.03);this.sources.push(lift);
  lift.onended=()=>{lift.disconnect();body.disconnect();this.sources=this.sources.filter(source=>source!==lift);};
 }
 private hit(strength:number){
  const ctx=this.ctx!,osc=ctx.createOscillator(),gain=ctx.createGain(),now=ctx.currentTime;
  osc.type='triangle';osc.frequency.setValueAtTime(135,now);osc.frequency.exponentialRampToValueAtTime(28,now+.2);
  gain.gain.setValueAtTime(.6*strength,now);gain.gain.exponentialRampToValueAtTime(.001,now+.23);
  osc.connect(gain);gain.connect(this.effects!);osc.start();osc.stop(now+.24);this.sources.push(osc);
  osc.onended=()=>{osc.disconnect();gain.disconnect();this.sources=this.sources.filter(source=>source!==osc);};
 }
 dispose(){this.music?.dispose();this.disposed=true;this.enabled=false;this.musicEnabled=false;this.silence();for(const source of this.sources){try{source.stop();}catch{}source.disconnect();}this.sources=[];if(this.ctx)void this.ctx.close().catch(()=>{});}
}
