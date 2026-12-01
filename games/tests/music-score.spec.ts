import {test,expect} from './fixtures';
test('all six production scores and the real handover render audible, finite audio with bounded voices',async({page})=>{
 test.setTimeout(120000);
 await page.route('**/music-render-fixture/',r=>r.fulfill({contentType:'text/html',body:`<!doctype html><html><body><script type="module">
 import {ArcadeMusic} from '/src/lib/arcade-music.ts';import {TRACK_STEPS,SIXTEENTH} from '/src/lib/music-score.ts';
 window.renderScore=async(index,transition=false)=>{
  const sampleRate=22050,duration=transition?12:4,ctx=new OfflineAudioContext(1,sampleRate*duration,sampleRate),noise=ctx.createBuffer(1,sampleRate,sampleRate);
  let seed=42;const data=noise.getChannelData(0);for(let i=0;i<data.length;i++){seed=(Math.imul(seed,1664525)+1013904223)|0;data[i]=seed/2147483648;}
  // Fixture-only clock drives the actual production look-ahead scheduler into an
  // offline context. No global access to the live game's transport is added.
  let now=0;const clock=new Proxy(ctx,{get(target,key){if(key==='state')return 'running';if(key==='currentTime')return now;const value=Reflect.get(target,key,target);return typeof value==='function'?value.bind(target):value;}});
  const music=new ArcadeMusic(clock,ctx.destination,noise);music.sequence.current=index;music.sequence.position=transition?TRACK_STEPS-16:128;music.setLandscape('coast');
  let peakVoices=0;for(now=0;now<duration-.15;now+=.05){music.pump();peakVoices=Math.max(peakVoices,music.sources.size);}
  const sequence={current:music.sequence.current,previous:music.sequence.previous,position:music.sequence.position};
  const audio=await ctx.startRendering(),wave=audio.getChannelData(0),windows=[];let peak=0,sum=0,finite=true;
  for(let i=0;i<wave.length;i++){const value=wave[i];finite&&=Number.isFinite(value);peak=Math.max(peak,Math.abs(value));sum+=value*value;}
  for(let i=sampleRate/4;i<wave.length-sampleRate/2;i+=sampleRate/4){let power=0;for(let j=0;j<sampleRate/4;j++)power+=wave[Math.floor(i+j)]**2;windows.push(Math.sqrt(power/(sampleRate/4)));}
  music.dispose();return {peak,rms:Math.sqrt(sum/wave.length),finite,windows,peakVoices,sequence};
 };document.body.dataset.ready='true';
 </script></body></html>`}));
 await page.goto('/music-render-fixture/');await expect(page.locator('body')).toHaveAttribute('data-ready','true');
 const fingerprints:number[]=[];
 for(let index=0;index<6;index++){
  const result=await page.evaluate(i=>((window as any).renderScore)(i),index);
  expect(result.finite).toBe(true);expect(result.rms).toBeGreaterThan(.015);expect(result.peak).toBeLessThan(1);
  expect(result.windows.every((rms:number)=>rms>.002)).toBe(true);expect(result.peakVoices).toBeLessThan(700);fingerprints.push(result.rms);
 }
 expect(new Set(fingerprints.map(v=>v.toFixed(5))).size).toBe(6);
 const handover=await page.evaluate(()=>((window as any).renderScore)(0,true));
 expect(handover.sequence.current).toBe(4);expect(handover.sequence.previous).toBe(null);
 expect(handover.finite).toBe(true);expect(handover.peak).toBeLessThan(1);expect(handover.windows.every((rms:number)=>rms>.002)).toBe(true);
});
