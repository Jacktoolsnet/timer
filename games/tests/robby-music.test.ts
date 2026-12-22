import {test} from 'node:test';
import assert from 'node:assert/strict';
import {RobbyMusic,robbyMusicScore,ROBBY_MUSIC_STEP} from '../src/lib/robby-music.ts';

test('original workshop score varies gently and loops harmonically after two phrases',()=>{
 assert.ok(ROBBY_MUSIC_STEP*128>40);
 const notes=new Set<number>();let rests=0;
 for(let s=0;s<128;s++){
  const score=robbyMusicScore(s);assert.deepEqual(score,robbyMusicScore(s+128));
  for(const n of [score.bass,score.arp,score.lead,...score.pad])if(n!==null){assert.ok(n>=41&&n<=83);assert.ok([0,2,4,5,7,9,11].includes(n%12));notes.add(n);}
  if(score.lead===null)rests++;
 }
 assert.ok(notes.size>12);assert.ok(rests>90);assert.notDeepEqual(robbyMusicScore(0),robbyMusicScore(64));
});
function context(){
 function param(){return {value:0,setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}};}
 class Node{
  starts=0;stops=0;disconnected=false;onended:(()=>void)|null=null;type='';
  gain=param();frequency=param();Q=param();
  connect(n:Node){return n;}disconnect(){this.disconnected=true;}start(){this.starts++;}stop(){this.stops++;}
 }
 const nodes:Node[]=[];const make=()=>{const n=new Node();nodes.push(n);return n;};
 const ctx={currentTime:0,state:'running',createGain:make,createBiquadFilter:make,createOscillator:make};
 return {ctx,nodes,output:make()};
}
test('music starts only during play, immediately cancels queued notes on mute and pause, and disposes safely',t=>{
 t.mock.timers.enable({apis:['setInterval']});
 const {ctx,nodes,output}=context(),music=new RobbyMusic(ctx as unknown as AudioContext,output as unknown as AudioNode);
 assert.equal(nodes.filter(n=>n.starts).length,0);music.setPlaying(true);assert.ok(nodes.some(n=>n.starts));
 const voices=nodes.filter(n=>n.starts);music.setEnabled(false);assert.ok(voices.every(n=>n.stops===2&&n.disconnected));
 let count=nodes.length;ctx.currentTime+=2;t.mock.timers.tick(1000);assert.equal(nodes.length,count);
 music.setEnabled(true);ctx.currentTime+=ROBBY_MUSIC_STEP*2;t.mock.timers.tick(25);assert.ok(nodes.length>count);music.setPlaying(false);
 count=nodes.length;ctx.currentTime+=2;t.mock.timers.tick(1000);assert.equal(nodes.length,count);
 music.setEnabled(true);assert.equal(nodes.length,count,'enabling in a paused menu must stay silent');
 music.setPlaying(true);music.dispose();music.dispose();assert.ok(nodes.slice(1).every(n=>n.disconnected));
 count=nodes.length;music.setEnabled(true);music.setPlaying(true);t.mock.timers.tick(1000);assert.equal(nodes.length,count);
});
test('suspended contexts and long tab sleeps never replay a backlog',t=>{
 t.mock.timers.enable({apis:['setInterval']});const {ctx,nodes,output}=context();ctx.state='suspended';
 const music=new RobbyMusic(ctx as unknown as AudioContext,output as unknown as AudioNode);music.setPlaying(true);
 assert.equal(nodes.filter(n=>n.starts).length,0);ctx.currentTime=300;ctx.state='running';t.mock.timers.tick(25);
 assert.ok(nodes.filter(n=>n.starts).length<=6);music.dispose();
});
