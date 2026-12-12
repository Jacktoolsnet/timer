/** Layered ion pulse: a bright energy snap, descending plasma body and low
 * discharge. Short filtered tails leave room for music and repeated firing. */
export class InvadersLaserAudio{
 private ctx:AudioContext;
 private output:AudioNode;
 private noise:AudioBuffer;
 private voices=new Set<()=>void>();
 private disposed=false;
 constructor(ctx:AudioContext,output:AudioNode){
  this.ctx=ctx;this.output=output;
  this.noise=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.08),ctx.sampleRate);
  const data=this.noise.getChannelData(0);let seed=731;
  for(let i=0;i<data.length;i++){seed=(Math.imul(seed,1664525)+1013904223)|0;data[i]=seed/2147483648;}
 }
 fire(){
  if(this.disposed||this.ctx.state!=='running')return;
  // Defensive cap even if multiple shots are requested by a future weapon.
  if(this.voices.size>=4)this.voices.values().next().value?.();
  const ctx=this.ctx,at=ctx.currentTime,sources=new Set<AudioScheduledSourceNode>(),nodes:AudioNode[]=[];
  const cleanup=()=>{this.voices.delete(cleanup);for(const source of sources){source.onended=null;try{source.stop();}catch{}source.disconnect();}sources.clear();for(const node of nodes)node.disconnect();};
  this.voices.add(cleanup);
  const attach=(source:AudioScheduledSourceNode,duration:number,level:number,cutoff:number)=>{
   const gain=ctx.createGain(),filter=ctx.createBiquadFilter();filter.type='lowpass';filter.frequency.setValueAtTime(cutoff,at);filter.frequency.exponentialRampToValueAtTime(Math.max(200,cutoff*.35),at+duration);
   gain.gain.setValueAtTime(0,at);gain.gain.linearRampToValueAtTime(level,at+.004);gain.gain.exponentialRampToValueAtTime(.0001,at+duration);
   source.connect(filter);filter.connect(gain);gain.connect(this.output);nodes.push(filter,gain);sources.add(source);
   source.onended=()=>{sources.delete(source);source.disconnect();if(!sources.size)cleanup();};source.start(at);source.stop(at+duration+.01);
  };
  for(const [type,from,to,duration,level,cutoff] of [
   ['triangle',960,180,.19,.04,3200],
   ['sawtooth',1760,280,.115,.018,2600],
   ['sine',155,65,.14,.018,650],
  ] as const){
   const osc=ctx.createOscillator();osc.type=type;osc.frequency.setValueAtTime(from,at);osc.frequency.exponentialRampToValueAtTime(to,at+duration);attach(osc,duration,level,cutoff);
  }
  const snap=ctx.createBufferSource();snap.buffer=this.noise;attach(snap,.045,.012,4600);
 }
 stop(){for(const cancel of this.voices)cancel();}
 dispose(){this.stop();this.disposed=true;}
}
