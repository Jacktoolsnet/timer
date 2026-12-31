import {clickGameSetting,closeGameSettings} from './game-settings';
import {test,expect} from './fixtures';
test('sound and music default on, start on user gesture and remain independent',async({page})=>{
 test.setTimeout(90000);
 await page.addInitScript(()=>{
  const contexts:AudioContext[]=[];Object.defineProperty(window,'__raceAudioContexts',{value:contexts});
  const Native=window.AudioContext;
  Object.defineProperty(window,'AudioContext',{value:class extends Native{constructor(options?:AudioContextOptions){super(options);contexts.push(this);}}});
 });
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 const states=()=>page.evaluate(()=>(window as unknown as {__raceAudioContexts:AudioContext[]}).__raceAudioContexts.map(context=>context.state));
 await page.goto('/en/jacktools-racer/');await expect(page.locator('#race-shell')).toHaveAttribute('data-state','ready',{timeout:30000});
 expect(await states()).toEqual([]);
 const music=page.locator('#race-music'),sound=page.locator('#race-sound');
 for(const button of [sound,music]){await expect(button).toBeEnabled();await expect(button).toBeChecked();}
 // Defaults are selected, but no audio context exists until Start.
 await closeGameSettings(page);await page.locator('#race-start').click();await expect.poll(states).toEqual(['running']);
 // All settings are in the pause menu; toggling them must not resume gameplay.
 await page.locator('#race-pause').click();await expect.poll(states).toEqual(['suspended']);
 await clickGameSetting(page,'#race-music');await expect(music).not.toBeChecked();
 await clickGameSetting(page,'#race-sound');await expect(sound).not.toBeChecked();
 await clickGameSetting(page,'#race-sound');await expect(sound).toBeChecked();await expect(music).not.toBeChecked();
 await clickGameSetting(page,'#race-music');await expect(music).toBeChecked();
 await clickGameSetting(page,'#race-sound');await expect(sound).not.toBeChecked();
 await expect(page.locator('#race-shell')).toHaveAttribute('data-state','paused');
 await expect.poll(states).toEqual(['suspended']);
 await closeGameSettings(page);await page.locator('#race-start').click();await expect.poll(states).toEqual(['running']);
 await expect(page.locator('#race-stage')).toBeFocused();await expect(music).toBeHidden();
 await page.locator('#race-pause').click();await clickGameSetting(page,'#race-music');await clickGameSetting(page,'#race-sound');
 await expect(sound).toBeChecked();await expect(music).not.toBeChecked();
 await closeGameSettings(page);await page.locator('#race-start').click();await expect.poll(states).toEqual(['running']);
 await page.locator('.race-heading a[href="/en/"]').focus();await expect.poll(states).toEqual(['suspended']);expect(errors).toEqual([]);
});
test('unsupported audio fails gracefully without preventing driving',async({page})=>{
 await page.addInitScript(()=>Object.defineProperty(window,'AudioContext',{value:class{constructor(){throw new Error('No audio');}}}));
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('/de/jacktools-racer/');await expect(page.locator('#race-shell')).toHaveAttribute('data-state','ready',{timeout:30000});
 await closeGameSettings(page);await page.locator('#race-start').click();await expect(page.locator('#race-status')).toContainText('Audio ist');
 await expect(page.locator('#race-sound')).not.toBeChecked();
 await expect(page.locator('#race-music')).not.toBeChecked();
 await expect(page.locator('#race-shell')).toHaveAttribute('data-state','running',{timeout:30000});
 await page.locator('#race-pause').click();await clickGameSetting(page,'#race-sound');
 await expect(page.locator('#race-sound')).not.toBeChecked();expect(errors).toEqual([]);
});

test('music produces audio, can be muted separately, and the electric motor stays audible',async({page})=>{
 test.setTimeout(90000);
 await page.addInitScript(()=>{
  const Native=window.AudioContext;
  Object.defineProperty(window,'AudioContext',{value:class extends Native{
   createDynamicsCompressor(){
    const compressor=super.createDynamicsCompressor(),meter=this.createAnalyser();meter.fftSize=2048;
    compressor.connect(meter);Object.defineProperty(window,'__raceAudioMeter',{value:meter,configurable:true});return compressor;
   }
  }});
 });
 const level=()=>page.evaluate(()=>{
  const meter=(window as unknown as {__raceAudioMeter:AnalyserNode}).__raceAudioMeter;
  const samples=new Float32Array(meter.fftSize);meter.getFloatTimeDomainData(samples);
  return Math.sqrt(samples.reduce((sum,x)=>sum+x*x,0)/samples.length);
 });
 await page.goto('/en/jacktools-racer/');await expect(page.locator('#race-shell')).toHaveAttribute('data-state','ready',{timeout:30000});
 await clickGameSetting(page,'#race-sound');await closeGameSettings(page);await page.locator('#race-start').click();
 await expect(page.locator('#race-shell')).toHaveAttribute('data-state','running',{timeout:30000});
 await expect(page.locator('#race-sound')).not.toBeChecked();
 await expect.poll(level,{timeout:15000}).toBeGreaterThan(.002);
 await page.locator('#race-pause').click();
 await clickGameSetting(page,'#race-sound');await clickGameSetting(page,'#race-music');await closeGameSettings(page);await page.locator('#race-start').click();
 await expect.poll(level,{timeout:15000}).toBeLessThan(.0001);
 await page.keyboard.down('ArrowUp');
 await expect.poll(level,{timeout:15000}).toBeGreaterThan(.0005);
 await page.keyboard.up('ArrowUp');
});

test('boost whoosh sounds once per pad and never replays muted or paused boosts',async({page})=>{
 await page.addInitScript(()=>{
  const Native=window.AudioContext;
  Object.defineProperty(window,'AudioContext',{value:class extends Native{
   createDynamicsCompressor(){
    const node=super.createDynamicsCompressor(),meter=this.createAnalyser();
    node.connect(meter);Object.defineProperty(window,'__boostMeter',{value:meter,configurable:true});return node;
   }
  }});
 });
 await page.goto('/en/');await page.mouse.click(1,1);
 const result=await page.evaluate(async()=>{
  const audioPath='/src/lib/race-audio.ts',enginePath='/src/lib/race-engine.ts';
  const {RaceAudio}=await import(audioPath),{createRace,emptyControls}=await import(enginePath);
  const audio=new RaceAudio();await audio.setEnabled(true);audio.setPlaying(true);
  const meter=(window as unknown as {__boostMeter:AnalyserNode}).__boostMeter,ctx=meter.context as AudioContext;
  await ctx.resume();
  // Headless audio devices can report "running" before their first render quantum.
  for(let i=0;i<100&&ctx.currentTime<.15;i++)await new Promise(r=>setTimeout(r,25));
  let voices=0;const original=ctx.createBufferSource.bind(ctx);
  ctx.createBufferSource=()=>{voices++;return original();};
  const race=createRace(),input=emptyControls();
  audio.update(race,input);race.boostCount=1;audio.update(race,input);
  const triggered=voices;
  for(let i=0;i<5;i++)audio.update(race,input);
  const repeated=voices;
  let peak=0;
  const level=()=>{const data=new Float32Array(meter.fftSize);meter.getFloatTimeDomainData(data);return Math.sqrt(data.reduce((sum,n)=>sum+n*n,0)/data.length);};
  for(let i=0;i<25;i++){await new Promise(r=>setTimeout(r,30));peak=Math.max(peak,level());}
  await new Promise(r=>setTimeout(r,1100));const tail=level();
  await audio.setEnabled(false);race.boostCount=2;audio.update(race,input);
  await audio.setEnabled(true);audio.update(race,input);const afterMuted=voices;
  audio.setPlaying(false);race.boostCount=3;audio.update(race,input);
  audio.setPlaying(true);await ctx.resume();audio.update(race,input);const afterPause=voices;
  race.boostCount=0;audio.update(race,input);race.boostCount=1;audio.update(race,input);
  const afterRestart=voices;audio.dispose();
  return {triggered,repeated,peak,tail,afterMuted,afterPause,afterRestart};
 });
 expect(result.triggered).toBe(1);expect(result.repeated).toBe(1);
 expect(result.peak).toBeGreaterThan(.001);expect(result.tail).toBeLessThan(.0001);
 expect(result.afterMuted).toBe(1);expect(result.afterPause).toBe(1);expect(result.afterRestart).toBe(2);
});
