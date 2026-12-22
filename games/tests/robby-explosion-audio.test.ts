import {test} from 'node:test';
import assert from 'node:assert/strict';
import {RobbyExplosionAudio} from '../src/lib/robby-explosion-audio.ts';
function fixture(){
 const created:Node[]=[];
 const param=()=>({value:0,ramps:[] as number[],setValueAtTime(n:number){this.ramps.push(n);},linearRampToValueAtTime(n:number){this.ramps.push(n);},exponentialRampToValueAtTime(n:number){this.ramps.push(n);}});
 class Node{
  kind:string;type='';buffer:unknown;onended:(()=>void)|null=null;
  frequency=param();gain=param();ends=0;starts=0;stops=0;disconnected=false;
  constructor(kind:string){this.kind=kind;created.push(this);}
  connect(n:Node){return n;}disconnect(){this.disconnected=true;}start(){this.starts++;}stop(at=0){this.stops++;this.ends=at;}
 }
 const ctx={state:'running',currentTime:3,sampleRate:8000,createGain:()=>new Node('gain'),createBiquadFilter:()=>new Node('filter'),createOscillator:()=>new Node('osc'),createBufferSource:()=>new Node('noise'),createBuffer:()=>({getChannelData:()=>new Float32Array(6400)})};
 const sound=new RobbyExplosionAudio(ctx as unknown as AudioContext,new Node('output') as unknown as AudioNode);
 return {ctx,created,sound};
}
test('energy explosion combines a bright crack, descending plasma sweep, bass and filtered discharge',()=>{
 const {sound,created}=fixture();assert.equal(created.length,1);sound.explode();
 const osc=created.filter(n=>n.kind==='osc');assert.deepEqual(osc.map(n=>n.type),['triangle','sawtooth','sine']);
 assert.deepEqual(osc.map(n=>n.frequency.ramps),[[2400,160],[1200,85],[180,48]]);
 assert.ok(Math.max(...osc.map(n=>n.ends))-3>=.78);
 assert.equal(created.filter(n=>n.kind==='noise'&&n.starts===1).length,1);
 for(const gain of created.filter(n=>n.kind==='gain')){assert.equal(gain.gain.ramps[0],0);assert.ok(gain.gain.ramps[1]<=.11);assert.equal(gain.gain.ramps.at(-1),.0001);}
 sound.stop();assert.ok(created.slice(1).every(n=>n.disconnected));
});
test('completed pulses release every node, and mute/disposal stop all queued layers',()=>{
 const {sound,created}=fixture();sound.explode();
 for(const n of created.filter(n=>n.starts))n.onended?.();
 assert.ok(created.slice(1).every(n=>n.disconnected));sound.explode();sound.stop();
 assert.ok(created.slice(1).every(n=>n.disconnected));sound.dispose();const total=created.length;sound.explode();assert.equal(created.length,total);
});
test('suspended contexts stay silent and repeated firing has bounded polyphony',()=>{
 const {ctx,sound,created}=fixture();ctx.state='suspended';sound.explode();assert.equal(created.length,1);ctx.state='running';
 for(let i=0;i<30;i++)sound.explode();
 assert.equal(created.filter(n=>n.starts&&!n.disconnected).length,8);sound.dispose();assert.ok(created.slice(1).every(n=>n.disconnected));
});

test('the idle callback waits for the entire discharge, allowing a menu to keep the blast audible',()=>{
 const {ctx,created}=fixture();let idle=0;
 const sound=new RobbyExplosionAudio(ctx as unknown as AudioContext,created[0] as unknown as AudioNode,()=>idle++);
 assert.equal(sound.active,false);sound.explode();assert.equal(sound.active,true);
 const layers=created.filter(n=>n.starts);
 for(const source of layers.slice(0,-1)){source.onended?.();assert.equal(idle,0);assert.equal(sound.active,true);}
 layers.at(-1)!.onended?.();assert.equal(idle,1);assert.equal(sound.active,false);
 sound.stop();sound.dispose();assert.equal(idle,1);
});
test('stopping an active blast immediately disconnects all layers and notifies idle only once',()=>{
 const {ctx,created}=fixture();let idle=0;
 const sound=new RobbyExplosionAudio(ctx as unknown as AudioContext,created[0] as unknown as AudioNode,()=>idle++);
 sound.explode();sound.stop();assert.equal(sound.active,false);assert.equal(idle,1);
 assert.ok(created.slice(1).every(n=>n.disconnected));sound.stop();assert.equal(idle,1);
});
