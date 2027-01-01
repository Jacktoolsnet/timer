export class FighterAudio {
 channels={sound:true,music:true};private ctx:AudioContext|null=null;private song:HTMLAudioElement|null=null;private active=false;private trackUrl='/audio/calcu-fighter/dojo.mp3';private voices=new Set<AudioScheduledSourceNode>();
 constructor(channels:{sound:boolean;music:boolean}){this.channels={...channels};}
 unlock(){if(!this.ctx&&(this.channels.sound||this.channels.music))try{this.ctx=new AudioContext();}catch{}if(this.ctx?.state==='suspended')void this.ctx.resume().catch(()=>{});}
 stopEffects(){for(const source of this.voices)try{source.stop();}catch{/* Already ended. */}this.voices.clear();}
 setActive(active:boolean){this.active=active;if(active&&this.channels.music){if(!this.song){this.song=new Audio(this.trackUrl);this.song.loop=true;this.song.volume=.32;this.song.preload='none';}void this.song.play().catch(()=>{});}else this.song?.pause();if(!active)this.stopEffects();}
 setTrack(path:string){if(path===this.trackUrl)return;this.song?.pause();this.song?.removeAttribute('src');this.song=null;this.trackUrl=path;if(this.active)this.setActive(true);}
 set(channel:'sound'|'music',enabled:boolean){this.channels[channel]=enabled;if(channel==='sound'&&!enabled)this.stopEffects();this.setActive(this.active);}
 private context(){if(!this.channels.sound)return null;this.unlock();return this.ctx?.state==='running'&&this.voices.size<24?this.ctx:null;}
 private track(source:AudioScheduledSourceNode,nodes:AudioNode[]){this.voices.add(source);source.onended=()=>{this.voices.delete(source);source.disconnect();for(const node of nodes)node.disconnect();};}
 private tone(c:AudioContext,freq:number,delay=0,duration=.14,volume=.07){
  const now=c.currentTime+delay,o=c.createOscillator(),g=c.createGain();o.type='sine';o.frequency.setValueAtTime(freq,now);o.frequency.exponentialRampToValueAtTime(Math.max(30,freq*.45),now+duration);g.gain.setValueAtTime(0,now);g.gain.linearRampToValueAtTime(volume,now+.006);g.gain.exponentialRampToValueAtTime(.0001,now+duration);o.connect(g);g.connect(c.destination);this.track(o,[g]);o.start(now);o.stop(now+duration);
 }
 private noise(c:AudioContext,duration:number,from:number,to:number,volume:number,type:BiquadFilterType='bandpass'){
  const n=Math.floor(c.sampleRate*duration),buffer=c.createBuffer(1,n,c.sampleRate),data=buffer.getChannelData(0);for(let i=0;i<n;i++)data[i]=(Math.random()*2-1)*Math.pow(1-i/n,1.8);
  const source=c.createBufferSource(),filter=c.createBiquadFilter(),gain=c.createGain(),now=c.currentTime;source.buffer=buffer;filter.type=type;filter.Q.value=.75;filter.frequency.setValueAtTime(from,now);filter.frequency.exponentialRampToValueAtTime(to,now+duration);gain.gain.setValueAtTime(0,now);gain.gain.linearRampToValueAtTime(volume,now+.008);gain.gain.exponentialRampToValueAtTime(.0001,now+duration);source.connect(filter);filter.connect(gain);gain.connect(c.destination);this.track(source,[filter,gain]);source.start();
 }
 /** Called when the visual animation crosses an event, never scheduled across
  * a future pause. Soft glove/mat impacts, not bone-crunching or pain sounds. */
 fight(kind:'swing'|'impact'|'block'|'land'|'bag',heavy:boolean,variant:number){
  const c=this.context();if(!c)return;const flavor=(variant%5)/5;
  if(kind==='bag'){this.tone(c,(heavy?105:150)+(variant%3)*15,0,heavy?.19:.14,heavy?.085:.075);this.noise(c,heavy?.18:.13,heavy?560:750,130,heavy?.10:.08,'lowpass');this.noise(c,.045,1600,600,.025);return;}
  if(kind==='block'){this.noise(c,.095,2100,700,.095);this.tone(c,470,0,.085,.055);return;}
  if(kind==='land'){this.noise(c,.22,480,100,.12,'lowpass');this.tone(c,90,0,.2,.1);return;}
  if(kind==='swing'){this.noise(c,heavy?.19:.13,heavy?1500:2300+flavor*500,350,heavy?.12:.08);return;}
  this.tone(c,heavy?125:180+flavor*55,0,heavy?.19:.12,heavy?.12:.09);
  this.noise(c,.11,heavy?650:1100,200,heavy?.12:.09,'lowpass');this.noise(c,.045,2600,900,.045);
 }
 cue(kind:'tap'|'count'|'go'|'correct'|'miss'|'win'|'draw'){
  const c=this.context();if(!c)return;
  if(kind==='correct'){this.tone(c,660,0,.1,.036);this.tone(c,990,.07,.17,.036);return;}
  if(kind==='miss'){this.tone(c,330,0,.12,.028);this.tone(c,220,.065,.16,.028);return;}
  if(kind==='win'){this.tone(c,523,0,.3);this.tone(c,659,.14,.3);this.tone(c,784,.28,.5);return;}
  if(kind==='draw'){this.tone(c,440,0,.3);this.tone(c,660,.15,.4);return;}
  this.tone(c,kind==='go'?880:kind==='count'?440:640,0,kind==='go'?.3:.1,kind==='tap'?.035:.065);
 }
 dispose(){this.stopEffects();this.song?.pause();this.song?.removeAttribute('src');void this.ctx?.close().catch(()=>{});}
}
