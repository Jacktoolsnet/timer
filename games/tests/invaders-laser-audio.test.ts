import {test} from 'node:test';
import assert from 'node:assert/strict';
import {InvadersLaserAudio} from '../src/lib/invaders-laser-audio.ts';
function fixture(){
 const created:Node[]=[];
 const param=()=>({value:0,ramps:[] as number[],setValueAtTime(n:number){this.ramps.push(n);},linearRampToValueAtTime(n:number){this.ramps.push(n);},exponentialRampToValueAtTime(n:number){this.ramps.push(n);}});
 class Node{
  kind:string;type='';buffer:unknown;onended:(()=>void)|null=null;
  frequency=param();gain=param();starts=0;stops=0;disconnected=false;
  constructor(kind:string){this.kind=kind;created.push(this);}
  connect(n:Node){return n;}disconnect(){this.disconnected=true;}start(){this.starts++;}stop(){this.stops++;}
 }
 const ctx={state:'running',currentTime:3,sampleRate:8000,createGain:()=>new Node('gain'),createBiquadFilter:()=>new Node('filter'),createOscillator:()=>new Node('osc'),createBufferSource:()=>new Node('noise'),createBuffer:()=>({getChannelData:()=>new Float32Array(640)})};
 const sound=new InvadersLaserAudio(ctx as unknown as AudioContext,new Node('output') as unknown as AudioNode);
 return {ctx,created,sound};
}
test('laser combines a swept plasma core, filtered energy edge, low discharge and short noise snap',()=>{
 const {sound,created}=fixture();assert.equal(created.length,1);sound.fire();
 const osc=created.filter(n=>n.kind==='osc');assert.deepEqual(osc.map(n=>n.type),['triangle','sawtooth','sine']);
 assert.deepEqual(osc.map(n=>n.frequency.ramps),[[960,180],[1760,280],[155,65]]);
 assert.equal(created.filter(n=>n.kind==='noise'&&n.starts===1).length,1);
 for(const gain of created.filter(n=>n.kind==='gain')){assert.equal(gain.gain.ramps[0],0);assert.ok(gain.gain.ramps[1]<=.04);assert.equal(gain.gain.ramps.at(-1),.0001);}
 sound.stop();assert.ok(created.slice(1).every(n=>n.disconnected));
});
test('completed pulses release every node, and mute/disposal stop all queued layers',()=>{
 const {sound,created}=fixture();sound.fire();
 for(const n of created.filter(n=>n.starts))n.onended?.();
 assert.ok(created.slice(1).every(n=>n.disconnected));sound.fire();sound.stop();
 assert.ok(created.slice(1).every(n=>n.disconnected));sound.dispose();const total=created.length;sound.fire();assert.equal(created.length,total);
});
test('suspended contexts stay silent and repeated firing has bounded polyphony',()=>{
 const {ctx,sound,created}=fixture();ctx.state='suspended';sound.fire();assert.equal(created.length,1);ctx.state='running';
 for(let i=0;i<30;i++)sound.fire();
 assert.equal(created.filter(n=>n.starts&&!n.disconnected).length,16);sound.dispose();assert.ok(created.slice(1).every(n=>n.disconnected));
});
