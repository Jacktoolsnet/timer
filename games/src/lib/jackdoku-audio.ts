import type {DokuBackgroundId} from './jackdoku-backgrounds.ts';
import {DOKU_MUSIC_URL,DOKU_MUSIC_TRACKS,dokuMusicForBackground,type DokuMusicTrack} from './jackdoku-music.ts';
export {DOKU_MUSIC_URL} from './jackdoku-music.ts';
export interface DokuAudioChannels {sound:boolean;music:boolean}
export type DokuCue='select'|'place'|'note'|'erase'|'undo'|'hint'|'good'|'conflict'|'win';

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
 private sourceGains=new Map<AudioBufferSourceNode,GainNode>();
 private background:DokuBackgroundId='none';
 private track:DokuMusicTrack=DOKU_MUSIC_TRACKS[0];
 private musicVersion=0;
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
 get musicTrack(){return this.track.id;}

 /** A fresh puzzle/session chooses again; an ordinary pause never does. */
 beginGame(background:DokuBackgroundId){
  if(this.disposed)return;
  this.background=background;this.selectTrack(dokuMusicForBackground(background),true);
 }
 setBackground(background:DokuBackgroundId){
  if(this.disposed||background===this.background)return;
  this.background=background;this.selectTrack(dokuMusicForBackground(background));
 }
 private selectTrack(track:DokuMusicTrack,restart=false){
  const changed=track.id!==this.track.id;
  if(!changed&&!restart)return;
  this.stopAllMusic(changed?.45:.12);this.offset=0;
  if(changed){
   this.musicVersion++;this.abort?.abort();this.abort=null;this.loading=null;
   this.buffer=null;this.musicFailed=false;this.track=track;
  }
  if(this.active&&this.music&&this.ctx?.state==='running')this.prepareMusic();
 }

 async unlock():Promise<boolean>{
  if(this.disposed||(!this.sound&&!this.music))return false;
  this.cancelIdle();
  try{
   if(!this.ctx){
    this.ctx=new AudioContext();
    this.effects=this.ctx.createGain();this.effects.gain.value=this.sound ? .55 : 0;this.effects.connect(this.ctx.destination);
    this.musicGain=this.ctx.createGain();this.musicGain.gain.value=1;this.musicGain.connect(this.ctx.destination);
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
  else {this.stopAllMusic();this.stopEffects();this.scheduleIdle();}
 }
 setChannels(channels:DokuAudioChannels){
  if(this.disposed)return;
  this.sound=channels.sound;this.music=channels.music;
  if(this.effects&&this.ctx){
   this.effects.gain.cancelScheduledValues(this.ctx.currentTime);
   this.effects.gain.setTargetAtTime(this.sound ? .55 : 0,this.ctx.currentTime,.008);
  }
  if(!this.sound)this.stopEffects();
  if(!this.music)this.stopAllMusic();
  if(this.active&&(this.sound||this.music))void this.unlock();else this.scheduleIdle();
 }

 private prepareMusic(){
  if(this.buffer){this.startMusic();return;}
  if(this.loading||this.musicFailed||!this.ctx)return;
  const ctx=this.ctx,version=this.musicVersion,track=this.track,abort=new AbortController();this.abort=abort;
  const stale=()=>this.disposed||version!==this.musicVersion||abort.signal.aborted;
  const load=async(url:string)=>{
   const response=await fetch(url,{signal:abort.signal});
   if(!response.ok)throw new Error('Music unavailable');
   const bytes=await response.arrayBuffer();if(stale())return null;
   const buffer=await ctx.decodeAudioData(bytes);return stale()?null:buffer;
  };
  this.loading=(async()=>{
   let buffer:AudioBuffer|null;
   try{buffer=await load(track.url);}catch(error){
    if(stale())return;
    if(track.url===DOKU_MUSIC_URL)throw error;
    buffer=await load(DOKU_MUSIC_URL); // A missing theme must not silence an otherwise playable game.
   }
   if(stale()||!buffer)return;this.buffer=buffer;
   if(this.active&&this.music)this.startMusic();
  })().catch(()=>{if(!stale())this.musicFailed=true;}).finally(()=>{if(version===this.musicVersion){this.loading=null;this.abort=null;}});
 }
 private startMusic(){
  const ctx=this.ctx,buffer=this.buffer,gain=this.musicGain;
  if(!ctx||!buffer||!gain||this.source||!this.active||!this.music||this.disposed||ctx.state!=='running')return;
  // Keep only the selected decoded buffer and a bounded number of short fading tails.
  for(const old of [...this.sources].slice(0,Math.max(0,this.sources.size-2))){try{old.stop();}catch{}this.releaseSource(old);}
  const source=ctx.createBufferSource(),voiceGain=ctx.createGain();source.buffer=buffer;source.loop=true;source.connect(voiceGain);voiceGain.connect(gain);
  this.sourceGains.set(source,voiceGain);
  this.source=source;this.sources.add(source);this.startedAt=ctx.currentTime;
  source.onended=()=>this.releaseSource(source);
  voiceGain.gain.setValueAtTime(0,ctx.currentTime);voiceGain.gain.linearRampToValueAtTime(.45,ctx.currentTime+.8);
  source.start(0,this.offset%buffer.duration);
 }
 private releaseSource(source:AudioBufferSourceNode){source.disconnect();this.sourceGains.get(source)?.disconnect();this.sourceGains.delete(source);this.sources.delete(source);}
 private fadeSource(source:AudioBufferSourceNode,fade:number){
  const now=this.ctx!.currentTime,gain=this.sourceGains.get(source)?.gain;
  if(gain){gain.cancelScheduledValues(now);gain.setValueAtTime(gain.value,now);gain.linearRampToValueAtTime(0,now+fade);}
  try{source.stop(now+fade);}catch{/* Already ended. */}
 }
 private stopMusic(fade=.12){
  if(!this.source||!this.ctx||!this.musicGain)return;
  const now=this.ctx.currentTime,source=this.source;this.source=null;
  this.offset=this.buffer?(this.offset+Math.max(0,now-this.startedAt))%this.buffer.duration:0;
  this.fadeSource(source,fade);
 }
 private stopAllMusic(fade=.12){const current=this.source;this.stopMusic(fade);for(const source of this.sources)if(source!==current)this.fadeSource(source,fade);}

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
  this.active=false;this.stopAllMusic(0);this.stopEffects();this.disposed=true;this.musicVersion++;this.cancelIdle();this.abort?.abort();
  for(const source of this.sources){try{source.stop();}catch{/* Already ended. */}this.releaseSource(source);}
  this.sources.clear();this.effects?.disconnect();this.musicGain?.disconnect();
  if(this.ctx)void this.ctx.close().catch(()=>{});
 }
}
