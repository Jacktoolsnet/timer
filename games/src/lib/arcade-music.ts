import {MusicSequence,scoreStep,SOUNDTRACKS,SIXTEENTH,MUSIC_BPM,TRANSITION_STEPS,type TrackIndex} from './music-score.ts';
export {MUSIC_BPM,SIXTEENTH} from './music-score.ts';
/** Compatibility: the original Starting Grid arrangement remains unchanged. */
export const musicStep=(step:number)=>scoreStep(step);
const hz=(midi:number)=>440*2**((midi-69)/12);
export class ArcadeMusic{
 private bus:GainNode;
 private toneFilter:BiquadFilterNode;
 private landscape='neon';
 private echo:DelayNode;
 private timer:ReturnType<typeof setInterval>|null=null;
 private sources=new Set<AudioScheduledSourceNode>();
 private next=0;
 private sequence:MusicSequence;
 private feedback:GainNode;
 private wet:GainNode;
 private enabled=true;
 private playing=false;
 private disposed=false;
 private ctx:AudioContext;
 private noise:AudioBuffer;
 constructor(ctx:AudioContext,output:AudioNode,noise:AudioBuffer){
  this.ctx=ctx;this.noise=noise;this.sequence=new MusicSequence(Math.floor(Math.random()*0x100000000));
  this.bus=ctx.createGain();this.bus.gain.value=.6;this.toneFilter=ctx.createBiquadFilter();this.toneFilter.type='lowpass';this.toneFilter.frequency.value=6500;this.bus.connect(this.toneFilter);this.toneFilter.connect(output);
  this.echo=ctx.createDelay(1);this.echo.delayTime.value=60/MUSIC_BPM*.75;
  const feedback=this.feedback=ctx.createGain(),wet=this.wet=ctx.createGain();feedback.gain.value=.28;wet.gain.value=.17;
  this.echo.connect(feedback);feedback.connect(this.echo);this.echo.connect(wet);wet.connect(this.bus);
 }
 setLandscape(biome:string){if(this.landscape===biome)return;this.landscape=biome;this.toneFilter.frequency.setTargetAtTime(biome==='forest'?2000:biome==='tunnel'?2800:biome==='coast'?3800:6500,this.ctx.currentTime,1.8);}
 setEnabled(enabled:boolean){this.enabled=enabled;this.bus.gain.setTargetAtTime(enabled?.6:0,this.ctx.currentTime,.025);this.sync();}
 setPlaying(playing:boolean){this.playing=playing;this.sync();}
 private sync(){
  if(this.disposed)return;
  if(!this.enabled||!this.playing){
   if(this.timer!==null)clearInterval(this.timer);this.timer=null;
   // Cancel the look-ahead queue as well as sounding tails. No notes can escape
   // a mute or a pause, even when effects keep the AudioContext running.
   for(const source of this.sources){try{source.stop();}catch{}source.disconnect();}this.sources.clear();this.next=0;
   return;
  }
  if(this.timer!==null)return;
  this.pump();this.timer=setInterval(()=>this.pump(),25);
 }
 private track(source:AudioScheduledSourceNode,nodes:AudioNode[],start:number,duration:number){
  this.sources.add(source);source.onended=()=>{this.sources.delete(source);source.disconnect();for(const node of nodes)node.disconnect();};
  source.start(start);source.stop(start+duration);
 }
 private tone(note:number,time:number,duration:number,volume:number,type:OscillatorType,cutoff:number,echo=false){
  const osc=this.ctx.createOscillator(),gain=this.ctx.createGain(),filter=this.ctx.createBiquadFilter();
  osc.type=type;osc.frequency.value=hz(note);filter.type='lowpass';filter.frequency.value=cutoff;filter.Q.value=.65;
  gain.gain.setValueAtTime(0,time);gain.gain.linearRampToValueAtTime(volume,time+.012);
  gain.gain.exponentialRampToValueAtTime(.0001,time+duration);
  osc.connect(filter);filter.connect(gain);gain.connect(this.bus);if(echo)gain.connect(this.echo);
  this.track(osc,[gain,filter],time,duration+.025);
 }
 private drum(kind:'kick'|'snare'|'hat',time:number){
  const gain=this.ctx.createGain();gain.connect(this.bus);
  if(kind==='kick'){
   const osc=this.ctx.createOscillator();osc.type='sine';osc.frequency.setValueAtTime(145,time);osc.frequency.exponentialRampToValueAtTime(43,time+.14);
   gain.gain.setValueAtTime(0,time);gain.gain.linearRampToValueAtTime(.85,time+.003);gain.gain.exponentialRampToValueAtTime(.0001,time+.23);
   osc.connect(gain);this.track(osc,[gain],time,.25);
  }else{
   const source=this.ctx.createBufferSource(),filter=this.ctx.createBiquadFilter();source.buffer=this.noise;
   filter.type='highpass';filter.frequency.value=kind==='hat'?7500:1500;
   const duration=kind==='hat'?.065:.16;
   gain.gain.setValueAtTime(0,time);gain.gain.linearRampToValueAtTime(kind==='hat'?.12:.3,time+.002);gain.gain.exponentialRampToValueAtTime(.0001,time+duration);
   source.connect(filter);filter.connect(gain);this.track(source,[filter,gain],time,duration+.01);
   if(kind==='snare')this.tone(50,time,.1,.15,'triangle',2500);
  }
 }
 private layers(index:TrackIndex,step:number,time:number,level:number,bridge:boolean,outgoing=false){
  if(level<=0)return;
  const s=scoreStep(step,index,bridge),track=SOUNDTRACKS[index];level*=track.level;
  if(s.bass!==null)this.tone(s.bass,time,SIXTEENTH*1.65,.35*level,'sawtooth',440);
  if(s.arp!==null)this.tone(s.arp,time,SIXTEENTH*1.6,.07*level,'triangle',index===2?1800:3600,true);
  const melody=outgoing?Math.max(0,1-this.sequence.mix*2):1;
  if(s.lead!==null&&melody>0)this.tone(s.lead,time,SIXTEENTH*(index===4?4:2.5),.06*level*melody,track.voice,track.cutoff,true);
  if(s.beat===0){
   const third=[45,40].includes(s.root)?3:4;
   for(const interval of [12,12+third,19])this.tone(s.root+interval,time,SIXTEENTH*14,.035*level,'triangle',1400,true);
  }
 }
 private pump(){
  if(this.ctx.state!=='running')return;
  const now=this.ctx.currentTime;
  // Never try to replay a backlog after a throttled tab or a long mute.
  if(this.next<now)this.next=now+.03;
  while(this.next<now+.12){
   const time=this.next,seq=this.sequence,mix=seq.mix,bridge=seq.previous!==null;
   const s=scoreStep(seq.position,seq.current,bridge),track=SOUNDTRACKS[seq.current];
   // One drum bus holds the pulse while pitched layers hand over. All bridge
   // voices share Am, so different chord progressions never fight at a join.
   if(s.kick)this.drum('kick',time);if(s.snare)this.drum('snare',time);if(s.hat)this.drum('hat',time);
   this.layers(seq.current,seq.position,time,bridge?mix:1,bridge);
   if(seq.previous!==null)this.layers(seq.previous,16*16-TRANSITION_STEPS+seq.position,time,1-mix,true,true);
   if(s.beat===0&&bridge&&seq.position===0)this.tone(81,time,SIXTEENTH*12,.025,'sine',1500,true);
   // Moderate per-composition tone differences, never a hard filter switch.
   this.toneFilter.frequency.setTargetAtTime(this.landscape==='forest'?2400:this.landscape==='tunnel'?3000:track.energy<.8?4200:6500,time,.8);
   seq.advance(this.landscape);this.next+=SIXTEENTH;
  }
 }
 dispose(){this.disposed=true;if(this.timer!==null)clearInterval(this.timer);this.timer=null;for(const source of this.sources){try{source.stop();}catch{}source.disconnect();}this.sources.clear();this.bus.disconnect();this.echo.disconnect();this.feedback.disconnect();this.wet.disconnect();this.toneFilter.disconnect();}
}
