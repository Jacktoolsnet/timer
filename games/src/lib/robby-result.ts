/** Gentle local end-of-run cue; no samples, timers or external requests. */
export const ROBBY_RESULT_NOTES=[
 {at:0,frequency:329.63,duration:.30,volume:.045},
 {at:.16,frequency:261.63,duration:.32,volume:.045},
 {at:.33,frequency:220,duration:.50,volume:.05},
] as const;
export function robbyResultMenuReady(seconds:number,reduced=false){
 return Number.isFinite(seconds)&&seconds>=(reduced?.12:.44);
}
export class RobbyResultAudio{
 private voices=new Set<()=>void>();
 private disposed=false;
 private ctx:AudioContext;
 private output:AudioNode;
 private onIdle:()=>void;
 constructor(ctx:AudioContext,output:AudioNode,onIdle:()=>void=()=>{}){this.ctx=ctx;this.output=output;this.onIdle=onIdle;}
 get active(){return this.voices.size>0;}
 play(){
  if(this.disposed||this.ctx.state!=='running')return;
  this.stop();const now=this.ctx.currentTime;
  for(const note of ROBBY_RESULT_NOTES){
   const osc=this.ctx.createOscillator(),gain=this.ctx.createGain(),at=now+note.at;
   osc.type='triangle';osc.frequency.setValueAtTime(note.frequency,at);
   gain.gain.setValueAtTime(.0001,at);gain.gain.linearRampToValueAtTime(note.volume,at+.035);
   gain.gain.exponentialRampToValueAtTime(.0001,at+note.duration);
   osc.connect(gain);gain.connect(this.output);
   const cleanup=()=>{
    if(!this.voices.delete(cleanup))return;
    osc.onended=null;try{osc.stop();}catch{}osc.disconnect();gain.disconnect();
    if(!this.active)this.onIdle();
   };
   this.voices.add(cleanup);osc.onended=cleanup;osc.start(at);osc.stop(at+note.duration+.01);
  }
 }
 stop(){for(const cancel of this.voices)cancel();}
 dispose(){this.stop();this.disposed=true;}
}
