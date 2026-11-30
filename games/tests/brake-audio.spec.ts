import {test,expect} from './fixtures';
test('counter-thrust braking follows pedal/speed, stays off the squeal bus, and clears on release, mute, pause and stop',async({page})=>{
 const errors:string[]=[];page.on('pageerror',error=>errors.push(error.message));
 await page.goto('/en/');await page.mouse.click(1,1);
 const result=await page.evaluate(async()=>{
  const audioPath='/src/lib/race-audio.ts',enginePath='/src/lib/race-engine.ts';
  const {RaceAudio}=await import(audioPath),{createRace,emptyControls}=await import(enginePath);
  const audio=new RaceAudio();await audio.setEnabled(true);audio.setPlaying(true);
  const internals=audio as unknown as {ctx:AudioContext;regen:GainNode;brakeAir:GainNode;regenTone:OscillatorNode;brakeFilter:BiquadFilterNode;skid:GainNode;sources:AudioScheduledSourceNode[]};
  const ctx=internals.ctx;await ctx.resume();
  const meter=ctx.createAnalyser();meter.fftSize=2048;internals.regen.connect(meter);internals.brakeAir.connect(meter);
  const wait=(ms:number)=>new Promise(resolve=>setTimeout(resolve,ms));
  for(let i=0;i<100&&ctx.currentTime<.15;i++)await wait(25);
  const level=()=>{const data=new Float32Array(meter.fftSize);meter.getFloatTimeDomainData(data);return Math.sqrt(data.reduce((sum,n)=>sum+n*n,0)/data.length);};
  const race=createRace();race.speed=80;race.steering=1;
  // Analog pressure is authoritative even when the boolean brake flag is false.
  audio.update(race,{...emptyControls(),braking:.5});await wait(350);const half=level();
  const before=internals.sources.length;
  for(let i=0;i<40;i++)audio.update(race,{...emptyControls(),braking:1});
  await wait(350);const full=level(),after=internals.sources.length,skid=internals.skid.gain.value;
  const highPitch=internals.regenTone.frequency.value,highCutoff=internals.brakeFilter.frequency.value;
  race.speed=30;audio.update(race,{...emptyControls(),brake:true});await wait(350);
  const lowPitch=internals.regenTone.frequency.value,lowCutoff=internals.brakeFilter.frequency.value;
  race.steering=0;audio.update(race,emptyControls());await wait(850);const released=level();
  await audio.setMusicEnabled(true);audio.update(race,{...emptyControls(),brake:true});await wait(200);
  await audio.setEnabled(false);await wait(80);const muted=level(),channels=audio.channels,musicContext=ctx.state;
  await audio.setEnabled(true);race.speed=0;audio.update(race,{...emptyControls(),brake:true});await wait(100);const stopped=level();
  race.speed=60;audio.update(race,{...emptyControls(),brake:true});await wait(200);audio.setPlaying(false);
  await wait(50);const pausedState=ctx.state;
  // Render a muted block solely to inspect the cleared brake bus, not resume the game.
  await ctx.resume();await wait(80);const paused=level();
  audio.setPlaying(true);race.speed=0;audio.update(race,emptyControls());await wait(100);const resumed=level();
  audio.dispose();return {half,full,before,after,skid,highPitch,lowPitch,highCutoff,lowCutoff,released,muted,channels,musicContext,stopped,pausedState,paused,resumed};
 });
 expect(result.half).toBeGreaterThan(.005);expect(result.full).toBeGreaterThan(result.half*1.4);
 expect(result.after).toBe(result.before);expect(result.skid).toBe(0);
 expect(result.lowPitch).toBeLessThan(result.highPitch);expect(result.lowCutoff).toBeLessThan(result.highCutoff);
 for(const level of [result.released,result.muted,result.stopped,result.paused,result.resumed])expect(level).toBeLessThan(.0001);
 expect(result.channels).toEqual({sound:false,music:true});expect(result.musicContext).toBe('running');expect(result.pausedState).toBe('suspended');
 expect(errors).toEqual([]);
});
