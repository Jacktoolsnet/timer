import {test} from 'node:test';
import assert from 'node:assert/strict';
import {INVADERS_THEMES,INVADERS_PHRASE,INVADERS_STEP,invadersScore,invadersArrangement,invadersTension} from '../src/lib/invaders-music-score.ts';
import {InvadersMusic} from '../src/lib/invaders-music.ts';

test('six original motifs are distinct, periodic, bounded and D-minor compatible',()=>{
 assert.equal(INVADERS_THEMES.length,6);
 assert.equal(new Set(INVADERS_THEMES.map(x=>x.hook.join())).size,6);
 assert.equal(new Set(INVADERS_THEMES.map(x=>x.bass.join())).size,6);
 assert.ok(INVADERS_PHRASE*INVADERS_STEP>30);
 for(let t=0;t<6;t++)for(let s=0;s<256;s++){
  const note=invadersScore(s,t,.9);assert.deepEqual(note,invadersScore(s+256,t,.9));
  for(const p of [note.bass,note.arp,note.lead])if(p!==null){assert.ok(p>=30&&p<=74);assert.ok([0,2,4,5,7,9,10].includes(p%12),`${p}`);}
 }
});
test('phrase-aligned handovers visit all motifs without repeats and retain one harmony',()=>{
 const played=[];
 for(let phrase=0;phrase<18;phrase++){
  const a=invadersArrangement(phrase*256);played.push(a.theme);
  if(phrase){assert.notEqual(a.theme,a.previous);assert.equal(a.mix,0);}
  for(let s=0;s<33;s++){
   const mix=invadersArrangement(phrase*256+s);assert.ok(mix.mix>=0&&mix.mix<=1);
   if(mix.previous!==null)assert.equal(invadersScore(s,mix.theme,.5).root,invadersScore(s,mix.previous,.5).root);
  }
  assert.equal(invadersArrangement(phrase*256+32).mix,1);
 }
 for(let i=0;i<18;i+=6)assert.equal(new Set(played.slice(i,i+6)).size,6);
});
test('danger adds musical density without changing tempo; wave-clear releases percussion',()=>{
 const normal=invadersTension(1,3,32,-8),danger=invadersTension(5,1,3,12);
 assert.ok(danger>normal);assert.ok(danger<=1);
 const count=(energy:number)=>Array.from({length:256},(_,s)=>invadersScore(s,0,energy)).reduce((n,s)=>n+Number(s.bass!==null)+Number(s.arp!==null)+Number(s.hat),0);
 assert.ok(count(danger)>count(normal));
 const hats=(energy:number)=>Array.from({length:16},(_,s)=>invadersScore(s,0,energy)).filter(n=>n.hat).length;
 assert.equal(hats(.1),0);assert.equal(hats(.5),4);assert.equal(hats(1),8);
 for(let s=0;s<256;s++){const n=invadersScore(s,0,1,true);assert.equal(n.kick||n.snare||n.hat,false);assert.equal(n.bass,null);assert.equal(n.lead,null);}
});
function context(){
 const created:FakeNode[]=[];
 class FakeNode{
  onended:(()=>void)|null=null;disconnected=false;stops=0;starts=0;type='';buffer:unknown;
  gain=param();frequency=param();Q=param();delayTime=param();
  connect(n:FakeNode){return n;}disconnect(){this.disconnected=true;}
  start(){this.starts++;}stop(){this.stops++;}
 }
 function param(){return {value:0,setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){},setTargetAtTime(){}};}
 const make=()=>{const n=new FakeNode();created.push(n);return n;};
 const ctx={currentTime:0,state:'running',sampleRate:8000,createGain:make,createBiquadFilter:make,createDelay:make,createOscillator:make,createBufferSource:make,createBuffer:()=>({getChannelData:()=>new Float32Array(2000)})};
 return {ctx,created,output:make()};
}
test('music starts only when playing, cancels queued sources on mute/pause, and cleans every node',t=>{
 t.mock.timers.enable({apis:['setInterval']});
 const {ctx,created,output}=context(),music=new InvadersMusic(ctx as unknown as AudioContext,output as unknown as AudioNode);
 assert.equal(created.filter(n=>n.starts).length,0);
 music.setPlaying(true);assert.ok(created.some(n=>n.starts));
 const first=created.filter(n=>n.starts);music.setEnabled(false);
 assert.ok(first.every(n=>n.disconnected&&n.stops===2));
 const total=created.length;ctx.currentTime+=1;t.mock.timers.tick(1000);assert.equal(created.length,total);
 music.setEnabled(true);for(let i=0;i<8;i++){ctx.currentTime+=INVADERS_STEP;t.mock.timers.tick(25);}assert.ok(created.length>total);music.setPlaying(false);
 const paused=created.length;ctx.currentTime+=1;t.mock.timers.tick(1000);assert.equal(created.length,paused);
 music.setPlaying(true);music.restart();music.dispose();music.dispose();
 assert.ok(created.slice(1).every(n=>n.disconnected));
 const disposed=created.length;t.mock.timers.tick(1000);music.setPlaying(true);assert.equal(created.length,disposed);
});
test('a suspended context schedules no notes and a delayed scheduler does not replay a backlog',t=>{
 t.mock.timers.enable({apis:['setInterval']});
 const {ctx,created,output}=context();ctx.state='suspended';
 const music=new InvadersMusic(ctx as unknown as AudioContext,output as unknown as AudioNode);music.setPlaying(true);
 assert.equal(created.filter(n=>n.starts).length,0);
 ctx.state='running';ctx.currentTime=100;t.mock.timers.tick(25);
 assert.ok(created.filter(n=>n.starts).length<20);assert.ok(created.some(n=>n.starts));music.dispose();
});
