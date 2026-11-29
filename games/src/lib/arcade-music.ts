/** Original procedural synthwave score, 128 BPM, A minor. No samples or network requests. */
export const MUSIC_BPM=128;
export const SIXTEENTH=60/MUSIC_BPM/4;
const roots=[45,41,48,43]; // Am – F – C – G
const lead=[76,79,81,79,76,72,74,76,79,76,74,72,71,74,76,79];
export function musicStep(step:number){
 const bar=Math.floor(step/16)%16,beat=step%16,root=roots[Math.floor(bar/2)%4];
 return {bar,beat,root,kick:beat%4===0,snare:beat===4||beat===12,hat:beat%2===0||bar%4===3,
  bass:[0,3,6,8,10,14].includes(beat)?root-12:null,
  arp:beat%2===0?root+[12,19,24,19,root===45?15:16,19,24,26][beat/2]:null,
  lead:bar>=8&&beat%2===0?lead[((bar-8)*8+beat/2)%lead.length]:null};
}
const hz=(midi:number)=>440*2**((midi-69)/12);
export class ArcadeMusic{
 private bus:GainNode;
 private toneFilter:BiquadFilterNode;
 private landscape='neon';
 private echo:DelayNode;
 private timer:ReturnType<typeof setInterval>|null=null;
 private sources=new Set<AudioScheduledSourceNode>();
 private next=0;
 private step=0;
 private enabled=true;
 private playing=false;
 private disposed=false;
 private ctx:AudioContext;
 private noise:AudioBuffer;
 constructor(ctx:AudioContext,output:AudioNode,noise:AudioBuffer){
  this.ctx=ctx;this.noise=noise;
  this.bus=ctx.createGain();this.bus.gain.value=.6;this.toneFilter=ctx.createBiquadFilter();this.toneFilter.type='lowpass';this.toneFilter.frequency.value=6500;this.bus.connect(this.toneFilter);this.toneFilter.connect(output);
  this.echo=ctx.createDelay(1);this.echo.delayTime.value=60/MUSIC_BPM*.75;
  const feedback=ctx.createGain(),wet=ctx.createGain();feedback.gain.value=.28;wet.gain.value=.17;
  this.echo.connect(feedback);feedback.connect(this.echo);this.echo.connect(wet);wet.connect(this.bus);
 }
 setLandscape(biome:string){if(this.landscape===biome)return;this.landscape=biome;this.toneFilter.frequency.setTargetAtTime(biome==='forest'?2000:biome==='tunnel'?2800:biome==='coast'?3800:6500,this.ctx.currentTime,1.8);}
 setEnabled(enabled:boolean){this.enabled=enabled;this.bus.gain.setTargetAtTime(enabled?.6:0,this.ctx.currentTime,.025);this.sync();}
 setPlaying(playing:boolean){this.playing=playing;this.sync();}
 private sync(){
  if(this.disposed)return;
  if(!this.enabled||!this.playing){if(this.timer!==null)clearInterval(this.timer);this.timer=null;return;}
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
 private pump(){
  if(this.ctx.state!=='running')return;
  const now=this.ctx.currentTime;
  // Never try to replay a backlog after a throttled tab or a long mute.
  if(this.next<now)this.next=now+.03;
  while(this.next<now+.12){
   const s=musicStep(this.step),time=this.next;
   if(s.kick)this.drum('kick',time);if(s.snare)this.drum('snare',time);if(s.hat&&(this.landscape!=='forest'||s.beat%4===0))this.drum('hat',time);
   if(s.bass!==null)this.tone(s.bass,time,SIXTEENTH*1.65,.35,'sawtooth',440);
   if(s.arp!==null)this.tone(s.arp,time,SIXTEENTH*1.6,.07,'triangle',3600,true);
   if(s.lead!==null&&this.landscape!=='forest'&&this.landscape!=='tunnel')this.tone(s.lead,time,SIXTEENTH*2.5,.06,'sawtooth',1900,true);
   if(s.beat===0){
    const third=s.root===45?3:4;
    for(const interval of [12,12+third,19])this.tone(s.root+interval,time,SIXTEENTH*14,.035,'triangle',1400,true);
   }
   this.step=(this.step+1)%256;this.next+=SIXTEENTH;
  }
 }
 dispose(){this.disposed=true;if(this.timer!==null)clearInterval(this.timer);this.timer=null;for(const source of this.sources){try{source.stop();}catch{}source.disconnect();}this.sources.clear();this.bus.disconnect();this.echo.disconnect();this.toneFilter.disconnect();}
}
