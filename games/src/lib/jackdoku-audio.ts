export interface DokuAudioChannels {sound:boolean;music:boolean}
export type DokuCue='select'|'place'|'note'|'erase'|'undo'|'hint'|'good'|'conflict'|'win';
export const DOKU_MUSIC_URL='/audio/jackdoku-calm.mp3';

/** Local, gesture-unlocked audio. No context or download is created by the constructor. */
export class JackDokuAudio {
 private ctx:AudioContext|null=null;
 private effects:GainNode|null=null;
 private musicGain:GainNode|null=null;
 private buffer:AudioBuffer|null=null;
 private loading:Promise<void>|null=null;
 private abort:AbortController|null=null;
 private musicFailed=false;
 private source:AudioBufferSourceNode|null=null;
 private sources=new Set<AudioBufferSourceNode>();
 private voices=new Set<OscillatorNode>();
 private active=false;
 private disposed=false;
 private offset=0;
 private startedAt=0;
 private generation=0;
 private lastCue=-Infinity;
 private idleTimer:ReturnType<typeof setTimeout>|null=null;
 private sound:boolean;
 private music:boolean;

 constructor(channels:Partial<DokuAudioChannels>={}){
  this.sound=channels.sound??true;this.music=channels.music??true;
 }
 get channels():DokuAudioChannels{return {sound:this.sound,music:this.music};}

 async unlock():Promise<boolean>{
  if(this.disposed||(!this.sound&&!this.music))return false;
  this.cancelIdle();
  try{
   if(!this.ctx){
    this.ctx=new AudioContext();
    this.effects=this.ctx.createGain();this.effects.gain.value=this.sound ? .55 : 0;this.effects.connect(this.ctx.destination);
    this.musicGain=this.ctx.createGain();this.musicGain.gain.value=0;this.musicGain.connect(this.ctx.destination);
   }
   if(this.ctx.state!=='running')await this.ctx.resume();
   if(this.disposed||this.ctx.state!=='running')return false;
   if(this.active&&this.music)this.prepareMusic();
   return true;
  }catch{return false;} // A denied autoplay request must never prevent playing.
 }

 setActive(active:boolean){
  if(this.disposed)return;
  this.active=active;
  if(active&&(this.sound||this.music))void this.unlock();
  else {this.stopMusic();this.stopEffects();this.scheduleIdle();}
 }
 setChannels(channels:DokuAudioChannels){
  if(this.disposed)return;
  this.sound=channels.sound;this.music=channels.music;
  if(this.effects&&this.ctx){
   this.effects.gain.cancelScheduledValues(this.ctx.currentTime);
   this.effects.gain.setTargetAtTime(this.sound ? .55 : 0,this.ctx.currentTime,.008);
  }
  if(!this.sound)this.stopEffects();
  if(!this.music)this.stopMusic();
  if(this.active&&(this.sound||this.music))void this.unlock();else this.scheduleIdle();
 }

 private prepareMusic(){
  if(this.buffer){this.startMusic();return;}
  if(this.loading||this.musicFailed||!this.ctx)return;
  const ctx=this.ctx;this.abort=new AbortController();
  this.loading=(async()=>{
   const response=await fetch(DOKU_MUSIC_URL,{signal:this.abort!.signal});
   if(!response.ok)throw new Error('Music unavailable');
   const bytes=await response.arrayBuffer();
   if(this.disposed)return;
   this.buffer=await ctx.decodeAudioData(bytes);
   if(!this.disposed&&this.active&&this.music)this.startMusic();
  })().catch(()=>{this.musicFailed=true;}).finally(()=>{this.loading=null;});
 }
 private startMusic(){
  const ctx=this.ctx,buffer=this.buffer,gain=this.musicGain;
  if(!ctx||!buffer||!gain||this.source||!this.active||!this.music||this.disposed||ctx.state!=='running')return;
  const source=ctx.createBufferSource();source.buffer=buffer;source.loop=true;source.connect(gain);
  this.source=source;this.sources.add(source);this.startedAt=ctx.currentTime;
  source.onended=()=>{source.disconnect();this.sources.delete(source);};
  gain.gain.cancelScheduledValues(ctx.currentTime);gain.gain.setValueAtTime(0,ctx.currentTime);
  gain.gain.linearRampToValueAtTime(.45,ctx.currentTime+.6);
  source.start(0,this.offset%buffer.duration);
 }
 private stopMusic(fade=.12){
  if(!this.source||!this.ctx||!this.musicGain)return;
  const now=this.ctx.currentTime,source=this.source;this.source=null;
  this.offset=this.buffer?(this.offset+Math.max(0,now-this.startedAt))%this.buffer.duration:0;
  const gain=this.musicGain.gain;gain.cancelScheduledValues(now);gain.setValueAtTime(gain.value,now);gain.linearRampToValueAtTime(0,now+fade);
  try{source.stop(now+fade);}catch{/* Already ended. */}
 }

 /** Short UI effects, never an indication that an entry matches the hidden solution. */
 async cue(kind:DokuCue,value=0):Promise<void>{
  if(!this.sound||this.disposed)return;
  const generation=this.generation;
  if(!await this.unlock()||!this.sound||this.disposed||generation!==this.generation)return;
  const ctx=this.ctx!;
  // Each confirmed field selection deserves feedback, even if the device's
  // audio clock has only just resumed. Input already deduplicates touch clicks;
  // the voice cap still bounds bursts. Keep the general effect rate limit.
  if((kind!=='win'&&kind!=='select'&&ctx.currentTime-this.lastCue<.035)||this.voices.size>=16)return;
  if(kind!=='select')this.lastCue=ctx.currentTime;
  const tone=(frequency:number,at=0,duration=.12,level=.09,end=frequency)=>{
   if(this.voices.size>=16)return;
   const osc=ctx.createOscillator(),gain=ctx.createGain(),start=ctx.currentTime+at;
   this.voices.add(osc);osc.type='sine';osc.frequency.setValueAtTime(frequency,start);osc.frequency.exponentialRampToValueAtTime(end,start+duration);
   gain.gain.setValueAtTime(0,start);gain.gain.linearRampToValueAtTime(level,start+.008);gain.gain.exponentialRampToValueAtTime(.0001,start+duration);
   osc.connect(gain);gain.connect(this.effects!);
   osc.onended=()=>{osc.disconnect();gain.disconnect();this.voices.delete(osc);};
   osc.start(start);osc.stop(start+duration+.01);
  };
  switch(kind){
   case 'select':tone(540,0,.075,.075,640);break;
   case 'place':tone(440+Math.max(0,Math.min(9,value))*18,0,.16,.11);tone(880+value*36,.015,.1,.025);break;
   case 'note':tone(660,0,.07,.055);break;
   case 'erase':tone(430,0,.11,.08,230);break;
   case 'undo':tone(510,0,.11,.075,340);break;
   case 'hint':tone(520,0,.16,.075);tone(650,.11,.2,.075);break;
   case 'good':tone(523.25,0,.15,.08);tone(659.25,.1,.22,.08);break;
   case 'conflict':tone(190,0,.14,.08,160);tone(190,.16,.14,.06,160);break;
   case 'win':for(const [i,f] of [392,493.88,587.33,783.99].entries())tone(f,i*.14,.55,.09);break;
  }
  if(!this.active)this.scheduleIdle();
 }
 private stopEffects(){
  this.generation++;
  for(const voice of this.voices){try{voice.stop();}catch{/* Already ended. */}voice.disconnect();}
  this.voices.clear();
 }
 private cancelIdle(){if(this.idleTimer!==null){clearTimeout(this.idleTimer);this.idleTimer=null;}}
 private scheduleIdle(){
  this.cancelIdle();
  if(!this.ctx||this.disposed)return;
  this.idleTimer=setTimeout(()=>{
   this.idleTimer=null;
   if((!this.active||(!this.sound&&!this.music))&&!this.voices.size&&!this.sources.size&&this.ctx?.state==='running')void this.ctx.suspend().catch(()=>{});
  },1500);
 }
 dispose(){
  if(this.disposed)return;
  this.active=false;this.stopMusic(0);this.stopEffects();this.disposed=true;this.cancelIdle();this.abort?.abort();
  for(const source of this.sources){try{source.stop();}catch{/* Already ended. */}source.disconnect();}
  this.sources.clear();this.effects?.disconnect();this.musicGain?.disconnect();
  if(this.ctx)void this.ctx.close().catch(()=>{});
 }
}
