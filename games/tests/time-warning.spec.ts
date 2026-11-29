import {test,expect} from '@playwright/test';
test('low-time beeps repeat without bursts and stop on checkpoint, pause, finish and effects mute',async({page})=>{
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));await page.goto('/en/');await page.mouse.click(1,1);
 const result=await page.evaluate(async()=>{
  const path='/src/lib/race-audio.ts',{RaceAudio}=await import(path),audio=new RaceAudio();await audio.setEnabled(true);audio.setPlaying(true);
  const internals=audio as unknown as {ctx:AudioContext;warningVoice:{osc:OscillatorNode;gain:GainNode}|null};await internals.ctx.resume();
  let voices=0;const original=internals.ctx.createOscillator.bind(internals.ctx);internals.ctx.createOscillator=()=>{voices++;return original();};const counts:number[]=[];
  audio.timeWarning(10,true);counts.push(voices);
  // Inspect scheduled AudioParam values after the audio thread has processed a block.
  await new Promise(r=>setTimeout(r,25));const pitch=internals.warningVoice!.osc.frequency.value;const audible=internals.warningVoice!.gain.gain.value>0;
  audio.timeWarning(9.4,true);counts.push(voices);audio.timeWarning(9,true);counts.push(voices);audio.timeWarning(5.2,true);counts.push(voices);
  audio.timeWarning(20,true);const checkpoint=internals.warningVoice===null;
  audio.timeWarning(5,true);counts.push(voices);audio.setPlaying(false);audio.timeWarning(5,false);const paused=internals.warningVoice===null;
  audio.setPlaying(true);await internals.ctx.resume();audio.timeWarning(4,true);counts.push(voices);
  await audio.setEnabled(false);audio.timeWarning(3,true);counts.push(voices);await audio.setEnabled(true);audio.timeWarning(3,true);counts.push(voices);audio.timeWarning(2,true);counts.push(voices);
  await audio.setMusicEnabled(true);await audio.setEnabled(false);const independent=!audio.channels.sound&&audio.channels.music&&internals.ctx.state==='running'&&internals.warningVoice===null;
  audio.timeWarning(2,false);const finished=internals.warningVoice===null;audio.dispose();return {counts,pitch,audible,checkpoint,paused,independent,finished};
 });
 expect(result.counts).toEqual([1,1,2,3,4,5,5,5,6]);expect(result.pitch).toBe(660);expect(result.audible).toBe(true);
 for(const key of ['checkpoint','paused','independent','finished'] as const)expect(result[key]).toBe(true);expect(errors).toEqual([]);
});
