import {test} from 'node:test';
import assert from 'node:assert/strict';
import {RobbyResultAudio,ROBBY_RESULT_NOTES,robbyResultMenuReady} from '../src/lib/robby-result.ts';
function fixture(){
 const created:Node[]=[];let idle=0;
 const param=()=>({values:[] as number[],setValueAtTime(n:number){this.values.push(n);},linearRampToValueAtTime(n:number){this.values.push(n);},exponentialRampToValueAtTime(n:number){this.values.push(n);}});
 class Node{
  type='';frequency=param();gain=param();onended:(()=>void)|null=null;startAt=0;stopAt=0;disconnected=false;
  kind:string;constructor(kind:string){this.kind=kind;created.push(this);}
  connect(n:Node){return n;}disconnect(){this.disconnected=true;}start(at:number){this.startAt=at;}stop(at=0){this.stopAt=at;}
 }
 const ctx={state:'running',currentTime:3,createOscillator:()=>new Node('osc'),createGain:()=>new Node('gain')};
 const cue=new RobbyResultAudio(ctx as unknown as AudioContext,new Node('output') as unknown as AudioNode,()=>idle++);
 return {ctx,cue,created,idle:()=>idle};
}
test('end cue is a quiet three-note descending phrase with a soft attack and tail',()=>{
 const {cue,created}=fixture();cue.play();assert.equal(cue.active,true);
 const voices=created.filter(n=>n.kind==='osc');assert.equal(voices.length,3);
 assert.deepEqual(voices.map(n=>n.type),['triangle','triangle','triangle']);
 assert.deepEqual(voices.map(n=>n.frequency.values[0]),ROBBY_RESULT_NOTES.map(n=>n.frequency));
 assert.ok(ROBBY_RESULT_NOTES.every((n,i)=>!i||n.frequency<ROBBY_RESULT_NOTES[i-1].frequency));
 for(const [i,voice] of voices.entries()){assert.equal(voice.startAt,3+ROBBY_RESULT_NOTES[i].at);assert.ok(voice.stopAt>voice.startAt);}
 for(const gain of created.filter(n=>n.kind==='gain'))assert.deepEqual(gain.gain.values,[.0001, gain.gain.values[1],.0001]);
 assert.ok(created.filter(n=>n.kind==='gain').every(n=>n.gain.values[1]<=.05));
 cue.dispose();
});
test('menu audio stays active until every note has ended, then releases all nodes once',()=>{
 const {cue,created,idle}=fixture();cue.play();const voices=created.filter(n=>n.kind==='osc');
 voices[0].onended?.();voices[1].onended?.();assert.equal(cue.active,true);assert.equal(idle(),0);
 voices[2].onended?.();assert.equal(cue.active,false);assert.equal(idle(),1);
 assert.ok(created.slice(1).every(n=>n.disconnected));cue.stop();assert.equal(idle(),1);
});
test('mute, replay and disposal cancel scheduled notes without leaking voices',()=>{
 const {cue,created,ctx,idle}=fixture();ctx.state='suspended';cue.play();assert.equal(created.length,1);
 ctx.state='running';cue.play();cue.play();assert.equal(created.filter(n=>n.kind==='osc'&&!n.disconnected).length,3);
 cue.stop();assert.equal(cue.active,false);assert.ok(created.slice(1).every(n=>n.disconnected));assert.equal(idle(),2);
 cue.dispose();const count=created.length;cue.play();assert.equal(created.length,count);
});
test('result prelude is short, non-blocking and respects reduced motion',()=>{
 assert.equal(robbyResultMenuReady(.43),false);assert.equal(robbyResultMenuReady(.44),true);
 assert.equal(robbyResultMenuReady(.11,true),false);assert.equal(robbyResultMenuReady(.12,true),true);
 for(const invalid of [-1,NaN,Infinity])assert.equal(robbyResultMenuReady(invalid),false);
});
