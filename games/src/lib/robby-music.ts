/** Original gentle puzzle score: warm pads, soft bass and small clockwork bells.
 * Synthesized locally; no recordings, downloads or third-party music services. */
export const ROBBY_MUSIC_BPM=92;
export const ROBBY_MUSIC_STEP=60/ROBBY_MUSIC_BPM/2;
const harmony=[
 {root:48,notes:[60,64,67,71]}, {root:45,notes:[57,60,64,67]},
 {root:41,notes:[53,57,60,64]}, {root:43,notes:[55,59,62,69]},
] as const;
const melodies=[
 [2,null,1,0,null,1,3,null,2,1,null,0,1,null,2,null],
 [1,2,null,3,2,null,0,null,1,null,2,1,null,0,2,null],
] as const;
export function robbyMusicScore(step:number){
 const s=((Math.floor(step)%128)+128)%128,beat=s%16,variation=Math.floor(s/64);
 const chord=harmony[Math.floor(s/16)%4],melody=melodies[variation][Math.floor((s%64)/4)];
 return {
  bass:beat===0||beat===8?chord.root:null,
  pad:beat===0?chord.notes.slice(0,3):[],
  arp:beat%2===0&&beat!==0?chord.notes[(beat/2+variation)%4]:null,
  lead:s%4===0&&melody!==null?chord.notes[melody]+12:null,
 };
}
export class RobbyMusic{
 private ctx:AudioContext;
 private bus:GainNode;
 private filter:BiquadFilterNode;
 private voices=new Map<OscillatorNode,AudioNode[]>();
 private timer:ReturnType<typeof setInterval>|null=null;
 private next=0;
 private step=0;
 private enabled=true;
 private playing=false;
 private disposed=false;
 constructor(ctx:AudioContext,output:AudioNode){
  this.ctx=ctx;this.bus=ctx.createGain();this.bus.gain.value=.32;
  this.filter=ctx.createBiquadFilter();this.filter.type='lowpass';this.filter.frequency.value=2400;this.filter.Q.value=.5;
  this.bus.connect(this.filter);this.filter.connect(output);
 }
 setEnabled(enabled:boolean){if(this.disposed)return;this.enabled=enabled;this.sync();}
 setPlaying(playing:boolean){if(this.disposed)return;this.playing=playing;this.sync();}
 private cancel(){
  if(this.timer!==null)clearInterval(this.timer);this.timer=null;this.next=0;
  for(const [source,nodes] of this.voices){source.onended=null;try{source.stop();}catch{/* Already ended. */}source.disconnect();for(const node of nodes)node.disconnect();}
  this.voices.clear();
 }
 private sync(){
  if(!this.enabled||!this.playing){this.cancel();return;}
  if(this.timer!==null)return;this.pump();this.timer=setInterval(()=>this.pump(),25);
 }
 private note(midi:number,at:number,duration:number,volume:number,type:OscillatorType,attack=.025){
  const osc=this.ctx.createOscillator(),gain=this.ctx.createGain();osc.type=type;osc.frequency.value=440*2**((midi-69)/12);
  gain.gain.setValueAtTime(0,at);gain.gain.linearRampToValueAtTime(volume,at+attack);
  gain.gain.exponentialRampToValueAtTime(.0001,at+duration);
  osc.connect(gain);gain.connect(this.bus);this.voices.set(osc,[gain]);
  osc.onended=()=>{this.voices.delete(osc);osc.disconnect();gain.disconnect();};osc.start(at);osc.stop(at+duration+.025);
 }
 private pump(){
  if(this.ctx.state!=='running')return;const now=this.ctx.currentTime;
  if(this.next<now)this.next=now+.035;
  while(this.next<now+.12){
   const s=robbyMusicScore(this.step),at=this.next;
   if(s.bass!==null)this.note(s.bass,at,ROBBY_MUSIC_STEP*5,.10,'sine',.04);
   for(const note of s.pad)this.note(note,at,ROBBY_MUSIC_STEP*15,.025,'triangle',.28);
   if(s.arp!==null)this.note(s.arp,at,ROBBY_MUSIC_STEP*1.7,.038,'sine');
   if(s.lead!==null){this.note(s.lead,at,ROBBY_MUSIC_STEP*3,.065,'sine',.012);this.note(s.lead+12,at,.16,.008,'sine',.008);}
   this.step++;this.next+=ROBBY_MUSIC_STEP;
  }
 }
 dispose(){if(this.disposed)return;this.cancel();this.disposed=true;this.bus.disconnect();this.filter.disconnect();}
}
