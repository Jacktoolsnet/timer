import {test,expect} from '@playwright/test';
test('sound and music are independent opt-in channels and both pause with the game',async({page})=>{
 test.setTimeout(90000);
 await page.addInitScript(()=>{
  const contexts:AudioContext[]=[];Object.defineProperty(window,'__raceAudioContexts',{value:contexts});
  const Native=window.AudioContext;
  Object.defineProperty(window,'AudioContext',{value:class extends Native{constructor(options?:AudioContextOptions){super(options);contexts.push(this);}}});
 });
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 const states=()=>page.evaluate(()=>(window as unknown as {__raceAudioContexts:AudioContext[]}).__raceAudioContexts.map(context=>context.state));
 await page.goto('/en/neon-racer/');await expect(page.locator('#race-shell')).toHaveAttribute('data-state','ready',{timeout:30000});
 expect(await states()).toEqual([]);
 const music=page.locator('#race-music'),sound=page.locator('#race-sound');
 for(const button of [sound,music]){await expect(button).toBeEnabled();await expect(button).toHaveAttribute('aria-pressed','false');}
 // Music can create the audio context all by itself, without enabling effects.
 await music.click();await expect(music).toHaveAttribute('aria-pressed','true');await expect(sound).toHaveAttribute('aria-pressed','false');
 await expect.poll(states).toEqual(['suspended']);
 await page.locator('#race-start').click();await expect.poll(states).toEqual(['running']);
 // All settings are in the pause menu; toggling them must not resume gameplay.
 await page.locator('#race-pause').click();await expect.poll(states).toEqual(['suspended']);
 await music.click();await expect(music).toHaveAttribute('aria-pressed','false');
 await sound.click();await expect(sound).toHaveAttribute('aria-pressed','true');await expect(music).toHaveAttribute('aria-pressed','false');
 await music.click();await expect(music).toHaveAttribute('aria-pressed','true');
 await sound.click();await expect(sound).toHaveAttribute('aria-pressed','false');
 await expect(page.locator('#race-shell')).toHaveAttribute('data-state','paused');
 await expect.poll(states).toEqual(['suspended']);await expect(sound).toBeFocused();
 await page.locator('#race-start').click();await expect.poll(states).toEqual(['running']);
 await expect(page.locator('#race-stage')).toBeFocused();await expect(music).toBeHidden();
 await page.locator('#race-pause').click();await music.click();await sound.click();
 await expect(sound).toHaveAttribute('aria-pressed','true');await expect(music).toHaveAttribute('aria-pressed','false');
 await page.locator('#race-start').click();await expect.poll(states).toEqual(['running']);
 await page.locator('.race-heading a').focus();await expect.poll(states).toEqual(['suspended']);expect(errors).toEqual([]);
});
test('unsupported audio fails gracefully without preventing driving',async({page})=>{
 await page.addInitScript(()=>Object.defineProperty(window,'AudioContext',{value:class{constructor(){throw new Error('No audio');}}}));
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('/de/neon-racer/');await expect(page.locator('#race-shell')).toHaveAttribute('data-state','ready',{timeout:30000});
 await page.locator('#race-sound').click();await expect(page.locator('#race-status')).toContainText('Audio ist');
 await expect(page.locator('#race-sound')).toHaveAttribute('aria-pressed','false');
 await page.locator('#race-music').click();await expect(page.locator('#race-music')).toHaveAttribute('aria-pressed','false');await expect(page.locator('#race-music')).toBeEnabled();
 await page.locator('#race-start').click();await expect(page.locator('#race-shell')).toHaveAttribute('data-state','running');expect(errors).toEqual([]);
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
 await page.goto('/en/neon-racer/');await expect(page.locator('#race-shell')).toHaveAttribute('data-state','ready',{timeout:30000});
 await page.locator('#race-music').click();await page.locator('#race-start').click();
 await expect(page.locator('#race-shell')).toHaveAttribute('data-state','running',{timeout:30000});
 await expect(page.locator('#race-sound')).toHaveAttribute('aria-pressed','false');
 await expect.poll(level,{timeout:15000}).toBeGreaterThan(.002);
 await page.locator('#race-pause').click();
 await page.locator('#race-sound').click();await page.locator('#race-music').click();await page.locator('#race-start').click();
 await expect.poll(level,{timeout:15000}).toBeLessThan(.0001);
 await page.keyboard.down('ArrowUp');
 await expect.poll(level,{timeout:15000}).toBeGreaterThan(.0005);
 await page.keyboard.up('ArrowUp');
});
