import test from 'node:test';
import assert from 'node:assert/strict';
import {FighterAudio} from '../src/lib/calcu-fighter-audio.ts';
test('combat voices respect the sound switch, and pause/dispose cancel even future scheduled tones',t=>{
 const native=globalThis.AudioContext,nodes:Voice[]=[];
 const parameter=()=>({value:0,setValueAtTime(value:number){this.value=value;},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}});
 class Voice{
  frequency=parameter();gain=parameter();Q=parameter();onended:(()=>void)|null=null;stopped=false;
  connect(){}disconnect(){}start(){}stop(at?:number){if(at===undefined){this.stopped=true;this.onended?.();}}
 }
 class Context{
  state='running';currentTime=0;sampleRate=8000;destination={};
  createOscillator(){const n=new Voice();nodes.push(n);return n;}
  createBufferSource(){const n=new Voice();nodes.push(n);return n;}
  createGain(){return new Voice();}createBiquadFilter(){return new Voice();}
  createBuffer(_channels:number,length:number){return {getChannelData:()=>new Float32Array(length)};}
  close(){return Promise.resolve();}
 }
 globalThis.AudioContext=Context as unknown as typeof AudioContext;t.after(()=>{globalThis.AudioContext=native;});
 const audio=new FighterAudio({sound:false,music:false});audio.fight('impact',true,1);assert.equal(nodes.length,0);
 audio.set('sound',true);audio.fight('swing',false,2);audio.fight('impact',true,2);assert.equal(nodes.length,4);assert.ok(nodes.every(n=>!n.stopped));
 audio.set('sound',false);assert.ok(nodes.every(n=>n.stopped));audio.fight('impact',true,1);assert.equal(nodes.length,4);
 audio.set('sound',true);audio.cue('win');assert.equal(nodes.length,7);audio.setActive(false);assert.ok(nodes.every(n=>n.stopped));
 const feedback=nodes.length;audio.cue('correct');assert.deepEqual(nodes.slice(feedback).map(n=>n.frequency.value),[660,990]);audio.cue('miss');assert.deepEqual(nodes.slice(feedback+2).map(n=>n.frequency.value),[330,220]);
 const strikes=nodes.length;audio.fight('bag',false,0);audio.fight('bag',true,0);assert.equal(nodes[strikes].frequency.value,150);assert.equal(nodes[strikes+3].frequency.value,105);
 audio.fight('block',false,0);audio.fight('land',true,0);audio.fight('bag',false,0);audio.fight('impact',false,5);audio.dispose();assert.ok(nodes.every(n=>n.stopped));
});
