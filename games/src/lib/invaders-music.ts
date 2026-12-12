import {INVADERS_STEP,invadersArrangement,invadersScore} from './invaders-music-score.ts';
/** Small look-ahead synth: no assets, networking, autoplay or dependency on FPS. */
export class InvadersMusic{
 private bus:GainNode;
 private filter:BiquadFilterNode;
 private echo:DelayNode;
 private feedback:GainNode;
 private wet:GainNode;
 private noise:AudioBuffer;
 private sources=new Map<AudioScheduledSourceNode,AudioNode[]>();
 private timer:ReturnType<typeof setInterval>|null=null;
 private next=0;
 private step=0;
 private enabled=true;
 private playing=false;
 private disposed=false;
 private tension=.15;
 private cleared=false;
 private ctx:AudioContext;
 constructor(ctx:AudioContext,output:AudioNode){
  this.ctx=ctx;this.bus=ctx.createGain();this.bus.gain.value=.28;
  this.filter=ctx.createBiquadFilter();this.filter.type='lowpass';this.filter.frequency.value=3000;
  this.bus.connect(this.filter);this.filter.connect(output);
  this.echo=ctx.createDelay(1);this.echo.delayTime.value=INVADERS_STEP*3;
  this.feedback=ctx.createGain();this.feedback.gain.value=.22;
  this.wet=ctx.createGain();this.wet.gain.value=.13;
  this.echo.connect(this.feedback);this.feedback.connect(this.echo);this.echo.connect(this.wet);this.wet.connect(this.bus);
  this.noise=ctx.createBuffer(1,ctx.sampleRate*.25,ctx.sampleRate);
  const data=this.noise.getChannelData(0);let seed=173;
  for(let i=0;i<data.length;i++){seed=(Math.imul(seed,1664525)+1013904223)|0;data[i]=seed/2147483648;}
 }
 setEnabled(value:boolean){this.enabled=value;this.sync();}
 setPlaying(value:boolean){this.playing=value;this.sync();}
 setTension(value:number,cleared=false){this.tension=Math.max(0,Math.min(1,Number.isFinite(value)?value:0));this.cleared=cleared;}
 restart(){this.cancel();this.step=0;this.sync();}
 private cancel(){
  if(this.timer!==null)clearInterval(this.timer);this.timer=null;this.next=0;
  for(const [source,nodes] of this.sources){source.onended=null;try{source.stop();}catch{}source.disconnect();for(const n of nodes)n.disconnect();}this.sources.clear();
  // Mute delay tails too, including when effects keep the shared context alive.
  this.bus.gain.setTargetAtTime(0,this.ctx.currentTime,.015);
 }
 private sync(){
  if(this.disposed)return;
  if(!this.enabled||!this.playing){this.cancel();return;}
  if(this.timer!==null)return;
  this.bus.gain.setTargetAtTime(.28,this.ctx.currentTime,.08);
  this.pump();this.timer=setInterval(()=>this.pump(),25);
 }
 private track(source:AudioScheduledSourceNode,nodes:AudioNode[],at:number,duration:number){
  this.sources.set(source,nodes);source.onended=()=>{this.sources.delete(source);source.disconnect();for(const node of nodes)node.disconnect();};source.start(at);source.stop(at+duration);
 }
 private note(pitch:number,at:number,duration:number,level:number,type:OscillatorType='triangle',echo=false){
  const osc=this.ctx.createOscillator(),gain=this.ctx.createGain(),filter=this.ctx.createBiquadFilter();
  osc.type=type;osc.frequency.value=440*2**((pitch-69)/12);filter.type='lowpass';filter.frequency.value=type==='sawtooth'?650:2600;
  gain.gain.setValueAtTime(0,at);gain.gain.linearRampToValueAtTime(level,at+.018);gain.gain.exponentialRampToValueAtTime(.0001,at+duration);
  osc.connect(filter);filter.connect(gain);gain.connect(this.bus);if(echo)gain.connect(this.echo);this.track(osc,[gain,filter],at,duration+.02);
 }
 private drum(kind:'kick'|'snare'|'hat',at:number){
  const gain=this.ctx.createGain(),duration=kind==='kick'?.2:kind==='snare'?.13:.045;
  gain.connect(this.bus);gain.gain.setValueAtTime(0,at);gain.gain.linearRampToValueAtTime(kind==='kick'?.55:kind==='snare'?.19:.06,at+.003);gain.gain.exponentialRampToValueAtTime(.0001,at+duration);
  if(kind==='kick'){
   const osc=this.ctx.createOscillator();osc.frequency.setValueAtTime(125,at);osc.frequency.exponentialRampToValueAtTime(43,at+.15);osc.connect(gain);this.track(osc,[gain],at,duration+.02);
  }else{
   const noise=this.ctx.createBufferSource(),filter=this.ctx.createBiquadFilter();noise.buffer=this.noise;filter.type='highpass';filter.frequency.value=kind==='snare'?1400:6800;noise.connect(filter);filter.connect(gain);this.track(noise,[filter,gain],at,duration+.02);
  }
 }
 private layer(theme:number,step:number,at:number,level:number){
  if(level<=0)return;const s=invadersScore(step,theme,this.tension,this.cleared);
  if(s.bass!==null)this.note(s.bass,at,INVADERS_STEP*1.7,.32*level,'sawtooth');
  if(s.arp!==null)this.note(s.arp,at,INVADERS_STEP*2,.09*level,'triangle',true);
  if(s.lead!==null)this.note(s.lead,at,INVADERS_STEP*5,.07*level,'triangle',true);
  if(step%16===0)for(const interval of this.cleared?[12,12+(s.root===38?3:4),19,24]:[12,12+(s.root===38?3:4),19])this.note(s.root+interval,at,INVADERS_STEP*15,.035*level,'sine',true);
 }
 private pump(){
  if(this.ctx.state!=='running')return;const now=this.ctx.currentTime;
  if(this.next<now)this.next=now+.03; // Never replay a throttled tab's backlog.
  while(this.next<now+.12){
   const {theme,previous,mix}=invadersArrangement(this.step),s=invadersScore(this.step,theme,this.tension,this.cleared),at=this.next;
   if(s.kick)this.drum('kick',at);if(s.snare)this.drum('snare',at);if(s.hat)this.drum('hat',at);
   this.layer(theme,this.step,at,mix);if(previous!==null&&mix<1)this.layer(previous,this.step,at,1-mix);
   this.filter.frequency.setTargetAtTime(this.cleared?2000:2600+this.tension*2000,at,.7);
   this.step++;this.next+=INVADERS_STEP;
  }
 }
 dispose(){if(this.disposed)return;this.cancel();this.disposed=true;for(const node of [this.bus,this.filter,this.echo,this.feedback,this.wet])node.disconnect();}
}
